import { useEffect, useMemo, useState } from 'react';
import { CreditCard, Edit2, Eye, FileSpreadsheet, FileText, Plus, Trash2, X } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import DataTable from '../components/DataTable';
import {
  addRecord,
  deleteRecord,
  formatCurrency,
  formatTimestamp,
  subscribeCollection,
  updateRecord,
} from '../firebase/firestoreService';

export function UsersPage({ creditOnly = false }) {
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);

  const [filterName, setFilterName] = useState('');
  const [filterMobile, setFilterMobile] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [minLimit, setMinLimit] = useState('');
  const [maxLimit, setMaxLimit] = useState('');

  const [userModal, setUserModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    shopName: '',
    mobile: '',
    email: '',
    address: '',
    state: '',
    city: '',
    pincode: '',
    creditLimit: 0,
  });

  const [creditModal, setCreditModal] = useState(null);
  const [newCreditLimit, setNewCreditLimit] = useState('');
  const [viewUser, setViewUser] = useState(null);

  useEffect(() => {
    const u1 = subscribeCollection('users', setUsers);
    const u2 = subscribeCollection('orders', setOrders);
    return () => {
      u1();
      u2();
    };
  }, []);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (creditOnly && Number(u.creditLimit || 0) <= 0) return false;
      if (
        filterName &&
        !`${u.name || ''} ${u.shopName || ''}`.toLowerCase().includes(filterName.toLowerCase())
      )
        return false;
      if (filterMobile && !(u.mobile || '').includes(filterMobile)) return false;
      if (filterStatus !== 'All' && u.status !== filterStatus) return false;
      if (minLimit && Number(u.creditLimit || 0) < Number(minLimit)) return false;
      if (maxLimit && Number(u.creditLimit || 0) > Number(maxLimit)) return false;
      return true;
    });
  }, [users, creditOnly, filterName, filterMobile, filterStatus, minLimit, maxLimit]);

  const exportExcel = () => {
    const rows = filtered.map((u, idx) => ({
      'S.No': idx + 1,
      Name: u.name || '',
      'Shop Name': u.shopName || '',
      Mobile: u.mobile || '',
      Address: `${u.address || ''}, ${u.pincode || ''}`,
      'Credit Limit': u.creditLimit || 0,
      Status: u.status || 'Active',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Users');
    XLSX.writeFile(wb, 'sairam_users.xlsx');
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text('SaiRam Pesticides - Users Report', 14, 16);
    autoTable(doc, {
      startY: 22,
      head: [['S.No', 'Name', 'Shop Name', 'Mobile', 'Verify Status', 'Status']],
      body: filtered.map((u, idx) => [
        idx + 1,
        u.name || '-',
        u.shopName || '-',
        u.mobile || '-',
        u.verifyStatus || 'Verified',
        u.status || 'Active',
      ]),
    });
    doc.save('sairam_users.pdf');
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      creditLimit: Number(form.creditLimit || 0),
      usedCredit: editing?.usedCredit || 0,
      paidAmount: editing?.paidAmount || 0,
      advanceBalance: editing?.advanceBalance || 0,
      verifyStatus: editing?.verifyStatus || 'Verified',
      status: editing?.status || 'Active',
    };
    if (editing) await updateRecord('users', editing.id, payload);
    else await addRecord('users', payload);
    setUserModal(false);
  };

  const handleSaveCreditLimit = async (e) => {
    e.preventDefault();
    if (!creditModal) return;
    await updateRecord('users', creditModal.id, {
      creditLimit: Number(newCreditLimit || 0),
    });
    setCreditModal(null);
  };

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    {
      header: 'Name',
      accessor: (r) => `${r.name || ''} ${r.shopName || ''}`,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 700 }}>{r.name || '-'}</div>
          <div style={{ fontSize: 11.5, color: '#64748b' }}>{r.shopName || '-'}</div>
        </div>
      ),
    },
    { header: 'Phone No', accessor: 'mobile' },
    ...(creditOnly
      ? [
          {
            header: 'Credit Limit',
            render: (r) => (
              <span className="status-pill status-info">{formatCurrency(r.creditLimit)}</span>
            ),
          },
          {
            header: 'Used Credit',
            render: (r) => (
              <span className="status-pill status-danger">{formatCurrency(r.usedCredit)}</span>
            ),
          },
          {
            header: 'Available Credit',
            render: (r) => {
              const avail = Math.max(0, Number(r.creditLimit || 0) - Number(r.usedCredit || 0));
              return <span className="status-pill status-success">{formatCurrency(avail)}</span>;
            },
          },
          {
            header: 'Paid Amount',
            render: (r) => formatCurrency(r.paidAmount),
          },
        ]
      : [
          {
            header: 'Verify Status',
            render: (r) => (
              <button
                className={`status-pill ${
                  r.verifyStatus === 'Verified' ? 'status-verified' : 'status-pending'
                }`}
                style={{ border: 'none', cursor: 'pointer' }}
                onClick={() =>
                  updateRecord('users', r.id, {
                    verifyStatus: r.verifyStatus === 'Verified' ? 'Unverified' : 'Verified',
                  })
                }
              >
                {r.verifyStatus || 'Verified'}
              </button>
            ),
          },
          {
            header: 'Address',
            accessor: 'address',
            render: (r) => `${r.address || '-'} ${r.pincode ? `, ${r.pincode}` : ''}`,
          },
        ]),
    {
      header: 'Orders',
      searchable: false,
      render: (r) => (
        <span
          style={{
            display: 'inline-flex',
            width: 28,
            height: 28,
            borderRadius: '50%',
            background: '#1d4ed8',
            color: '#fff',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: 12,
          }}
        >
          {orders.filter((o) => o.userId === r.id || o.customerMobile === r.mobile).length}
        </span>
      ),
    },
    {
      header: 'Status',
      render: (r) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={r.status === 'Active'}
            onChange={() =>
              updateRecord('users', r.id, {
                status: r.status === 'Active' ? 'Inactive' : 'Active',
              })
            }
          />
          <span className="toggle-slider" />
        </label>
      ),
    },
    { header: 'Register Date', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
    {
      header: 'Action',
      searchable: false,
      render: (r) => (
        <div style={{ display: 'flex', gap: 5 }}>
          <button className="btn-icon" title="View" onClick={() => setViewUser(r)}>
            <Eye size={14} color="#0369a1" />
          </button>
          <button
            className="btn-icon"
            title="Edit"
            onClick={() => {
              setEditing(r);
              setForm({
                name: r.name || '',
                shopName: r.shopName || '',
                mobile: r.mobile || '',
                email: r.email || '',
                address: r.address || '',
                state: r.state || '',
                city: r.city || '',
                pincode: r.pincode || '',
                creditLimit: r.creditLimit || 0,
              });
              setUserModal(true);
            }}
          >
            <Edit2 size={14} color="#17467d" />
          </button>
          <button
            className="btn-icon"
            title="Credit Limit"
            onClick={() => {
              setCreditModal(r);
              setNewCreditLimit(String(r.creditLimit || 0));
            }}
          >
            <CreditCard size={14} color="#16a34a" />
          </button>
          <button
            className="btn-icon"
            title="Delete"
            onClick={() => window.confirm(`Delete user "${r.name}"?`) && deleteRecord('users', r.id)}
          >
            <Trash2 size={14} color="#dc2626" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-row">
        <h1 className="page-title">{creditOnly ? 'Credit Users Management' : 'User Management'}</h1>
        <div className="breadcrumb-text">
          Dashboard / {creditOnly ? 'Credit Users' : 'Users'}
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header purple-gradient">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {!creditOnly && (
              <button
                className="btn btn-light btn-sm"
                onClick={() => {
                  setEditing(null);
                  setForm({
                    name: '',
                    shopName: '',
                    mobile: '',
                    email: '',
                    address: '',
                    state: '',
                    city: '',
                    pincode: '',
                    creditLimit: 0,
                  });
                  setUserModal(true);
                }}
              >
                <Plus size={14} /> Add New User
              </button>
            )}
            <button className="btn btn-light btn-sm" onClick={exportExcel}>
              <FileSpreadsheet size={14} /> Excel
            </button>
            <button className="btn btn-light btn-sm" onClick={exportPDF}>
              <FileText size={14} /> PDF
            </button>
          </div>
          <h3 className="dash-card-title">
            {creditOnly ? 'Credit Users Management' : 'Users List'}
          </h3>
        </div>

        <div className="dash-card-body">
          <div className="filter-grid">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-control" placeholder="Search name" value={filterName} onChange={(e) => setFilterName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Mobile Number</label>
              <input className="form-control" placeholder="Search mobile" value={filterMobile} onChange={(e) => setFilterMobile(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="All">All</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            {creditOnly && (
              <>
                <div className="form-group">
                  <label className="form-label">Min Credit Limit</label>
                  <input type="number" className="form-control" value={minLimit} onChange={(e) => setMinLimit(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Credit Limit</label>
                  <input type="number" className="form-control" value={maxLimit} onChange={(e) => setMaxLimit(e.target.value)} />
                </div>
              </>
            )}
          </div>

          <DataTable columns={columns} data={filtered} initialPageSize={25} />
        </div>
      </div>

      {userModal && (
        <div className="modal-backdrop" onClick={() => setUserModal(false)}>
          <div className="modal-box modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? 'Edit User' : 'Add New User'}</h3>
              <button className="btn-icon" onClick={() => setUserModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveUser}>
              <div className="modal-body">
                <div className="filter-grid">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Shop / Firm Name *</label>
                    <input className="form-control" value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mobile Number *</label>
                    <input className="form-control" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address</label>
                    <input className="form-control" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input className="form-control" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input className="form-control" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pincode</label>
                    <input className="form-control" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Credit Limit (₹)</label>
                    <input type="number" className="form-control" value={form.creditLimit} onChange={(e) => setForm({ ...form, creditLimit: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light" onClick={() => setUserModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save User</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {creditModal && (
        <div className="modal-backdrop" onClick={() => setCreditModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Assign Credit Limit - {creditModal.name}</h3>
              <button className="btn-icon" onClick={() => setCreditModal(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveCreditLimit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Credit Limit (₹)</label>
                  <input type="number" className="form-control" value={newCreditLimit} onChange={(e) => setNewCreditLimit(e.target.value)} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light" onClick={() => setCreditModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-green">Update Credit Limit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewUser && (
        <div className="modal-backdrop" onClick={() => setViewUser(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Customer Profile</h3>
              <button className="btn-icon" onClick={() => setViewUser(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <p><strong>Name:</strong> {viewUser.name}</p>
              <p><strong>Shop Name:</strong> {viewUser.shopName}</p>
              <p><strong>Mobile:</strong> {viewUser.mobile}</p>
              <p><strong>Email:</strong> {viewUser.email || '-'}</p>
              <p><strong>Address:</strong> {viewUser.address}, {viewUser.city}, {viewUser.state} - {viewUser.pincode}</p>
              <p><strong>Credit Limit:</strong> {formatCurrency(viewUser.creditLimit)}</p>
              <p><strong>Used Credit:</strong> {formatCurrency(viewUser.usedCredit)}</p>
              <p><strong>Advance Balance:</strong> {formatCurrency(viewUser.advanceBalance)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
