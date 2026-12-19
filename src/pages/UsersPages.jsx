import { useEffect, useMemo, useRef, useState } from 'react';
import { Edit2, Eye, FileSpreadsheet, FileText, MapPin, Trash2, X } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import DataTable from '../components/DataTable';
import {
  deleteRecord,
  formatTimestamp,
  subscribeCollection,
  updateRecord,
} from '../firebase/firestoreService';

export function UsersPage() {
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);

  const [filterName, setFilterName] = useState('');
  const [filterMobile, setFilterMobile] = useState('');
  const [filterState, setFilterState] = useState('All');
  const [filterDistrict, setFilterDistrict] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [mapOpen, setMapOpen] = useState(false);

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
  });

  const [viewUser, setViewUser] = useState(null);

  useEffect(() => {
    const u1 = subscribeCollection('users', setUsers);
    const u2 = subscribeCollection('orders', setOrders);
    return () => {
      u1();
      u2();
    };
  }, []);

  const stateOptions = useMemo(() => {
    const s = new Set(users.map((u) => (u.state || '').trim()).filter(Boolean));
    return ['All', ...Array.from(s).sort()];
  }, [users]);

  const districtOptions = useMemo(() => {
    const s = new Set(
      users
        .filter((u) => filterState === 'All' || (u.state || '').trim() === filterState)
        .map((u) => (u.district || u.city || '').trim())
        .filter(Boolean)
    );
    return ['All', ...Array.from(s).sort()];
  }, [users, filterState]);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (
        filterName &&
        !`${u.name || ''} ${u.shopName || ''}`.toLowerCase().includes(filterName.toLowerCase())
      )
        return false;
      if (filterMobile && !(u.mobile || '').includes(filterMobile)) return false;
      if (filterState !== 'All' && (u.state || '').trim() !== filterState) return false;
      if (filterDistrict !== 'All' && (u.district || u.city || '').trim() !== filterDistrict) return false;
      if (filterStatus !== 'All' && u.status !== filterStatus) return false;
      return true;
    });
  }, [users, filterName, filterMobile, filterState, filterDistrict, filterStatus]);

  const exportExcel = () => {
    const rows = filtered.map((u, idx) => ({
      'S.No': idx + 1,
      Name: u.name || '',
      'Shop Name': u.shopName || '',
      Mobile: u.mobile || '',
      Address: `${u.address || ''}, ${u.pincode || ''}`,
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
    if (!editing) return;
    const payload = {
      ...form,
      verifyStatus: editing.verifyStatus || 'Verified',
      status: editing.status || 'Active',
    };
    await updateRecord('users', editing.id, payload);
    setUserModal(false);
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
      header: 'District / State',
      accessor: (r) => `${r.district || r.city || ''} ${r.state || ''}`,
      render: (r) => {
        const dist = r.district || r.city || '';
        const st = r.state || '';
        const txt = [dist, st].filter(Boolean).join(', ');
        return (
          <div>
            <div>{txt || '-'}</div>
            {r.latitude != null && r.longitude != null && (
              <span className="status-pill status-verified" style={{ fontSize: 10 }}>GPS Pinned</span>
            )}
          </div>
        );
      },
    },
    {
      header: 'Address',
      accessor: 'address',
      render: (r) => `${r.address || '-'} ${r.pincode ? `, ${r.pincode}` : ''}`,
    },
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
              });
              setUserModal(true);
            }}
          >
            <Edit2 size={14} color="#17467d" />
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
        <h1 className="page-title">User Management</h1>
        <div className="breadcrumb-text">
          Dashboard / Users
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header purple-gradient">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-light btn-sm" onClick={exportExcel}>
              <FileSpreadsheet size={14} /> Excel
            </button>
            <button className="btn btn-light btn-sm" onClick={exportPDF}>
              <FileText size={14} /> PDF
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h3 className="dash-card-title" style={{ margin: 0 }}>Users List</h3>
            <button className="btn btn-light btn-sm" onClick={() => setMapOpen(true)}>
              <MapPin size={14} /> Dealer Map ({filtered.filter((u) => u.latitude != null && u.longitude != null).length})
            </button>
          </div>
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
              <label className="form-label">State</label>
              <select
                className="form-control"
                value={filterState}
                onChange={(e) => {
                  setFilterState(e.target.value);
                  setFilterDistrict('All');
                }}
              >
                {stateOptions.map((s) => (
                  <option key={s} value={s}>{s === 'All' ? 'All States' : s}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">District</label>
              <select className="form-control" value={filterDistrict} onChange={(e) => setFilterDistrict(e.target.value)}>
                {districtOptions.map((d) => (
                  <option key={d} value={d}>{d === 'All' ? 'All Districts' : d}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="All">All</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <DataTable columns={columns} data={filtered} initialPageSize={25} />
        </div>
      </div>

      {userModal && (
        <div className="modal-backdrop" onClick={() => setUserModal(false)}>
          <div className="modal-box modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit User</h3>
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

      {mapOpen && (
        <DealerMapModal users={filtered} onClose={() => setMapOpen(false)} />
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
              <p><strong>District / State:</strong> {viewUser.district || viewUser.city || '-'}, {viewUser.state || '-'}</p>
              <p><strong>Address:</strong> {viewUser.address}, {viewUser.city}, {viewUser.state} - {viewUser.pincode}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DealerMapModal({ users, onClose }) {
  const mapRef = useRef(null);
  const pinned = useMemo(
    () =>
      users
        .map((u) => ({
          ...u,
          lat: Number(u.latitude),
          lng: Number(u.longitude),
        }))
        .filter((u) => Number.isFinite(u.lat) && Number.isFinite(u.lng) && u.latitude != null && u.longitude != null),
    [users]
  );

  useEffect(() => {
    if (!mapRef.current) return;
    const center =
      pinned.length > 0
        ? [
            pinned.reduce((s, u) => s + u.lat, 0) / pinned.length,
            pinned.reduce((s, u) => s + u.lng, 0) / pinned.length,
          ]
        : [22.9734, 78.6569];
    const map = L.map(mapRef.current).setView(center, pinned.length === 1 ? 11 : 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    pinned.forEach((u) => {
      const dist = u.district || u.city || '-';
      const st = u.state || '-';
      L.circleMarker([u.lat, u.lng], {
        radius: 8,
        color: '#004B32',
        weight: 2,
        fillColor: '#dc2626',
        fillOpacity: 0.9,
      })
        .addTo(map)
        .bindPopup(
          `<strong>${u.name || 'Dealer'}</strong><br/>${u.shopName || ''}<br/>Mobile: ${u.mobile || '-'}<br/>${dist}, ${st}`
        );
    });

    return () => map.remove();
  }, [pinned]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box modal-lg" style={{ maxWidth: 920, width: '94vw' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            Dealer Coverage Map ({pinned.length} Pinned / {users.length} Filtered Users)
          </h3>
          <button className="btn-icon" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="modal-body" style={{ padding: 0 }}>
          <div ref={mapRef} style={{ width: '100%', height: 480 }} />
        </div>
      </div>
    </div>
  );
}
