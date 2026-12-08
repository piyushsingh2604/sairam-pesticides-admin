import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, FileText, Plus, X } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import DataTable from '../components/DataTable';
import {
  addRecord,
  formatCurrency,
  formatTimestamp,
  subscribeCollection,
} from '../firebase/firestoreService';

export function PaymentTransactionsPage() {
  const [payments, setPayments] = useState([]);
  const [fMode, setFMode] = useState('All');
  const [fStatus, setFStatus] = useState('All');

  useEffect(() => subscribeCollection('payments', setPayments), []);

  const filtered = useMemo(
    () =>
      payments.filter((p) => {
        if (fMode !== 'All' && p.paymentMode !== fMode) return false;
        if (fStatus !== 'All' && p.paymentStatus !== fStatus) return false;
        return true;
      }),
    [payments, fMode, fStatus]
  );

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Transaction ID', accessor: 'transactionId' },
    { header: 'Order Job ID', accessor: 'orderJobId' },
    { header: 'Customer', accessor: 'customerName' },
    { header: 'Amount', render: (r) => formatCurrency(r.amount) },
    { header: 'Payment Mode', accessor: 'paymentMode' },
    {
      header: 'Payment Status',
      render: (r) => (
        <span className={`status-pill ${r.paymentStatus === 'Success' || r.paymentStatus === 'Completed' ? 'status-completed' : 'status-pending'}`}>
          {r.paymentStatus || 'Pending'}
        </span>
      ),
    },
    { header: 'Transaction Date', searchable: false, render: (r) => formatTimestamp(r.transactionDate || r.createdAt) },
    { header: 'Payment Reference', accessor: 'reference' },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Payment Transactions</h1></div>
      <div className="dash-card">
        <div className="dash-card-body">
          <div className="filter-grid">
            <div className="form-group">
              <label className="form-label">Payment Mode</label>
              <select className="form-control" value={fMode} onChange={(e) => setFMode(e.target.value)}>
                <option value="All">All</option>
                <option value="Online">Online</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="COD">COD</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Payment Status</label>
              <select className="form-control" value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
                <option value="All">All</option>
                <option value="Pending">Pending</option>
                <option value="Success">Success</option>
                <option value="Completed">Completed</option>
                <option value="Failed">Failed</option>
              </select>
            </div>
          </div>
          <DataTable columns={columns} data={filtered} />
        </div>
      </div>
    </div>
  );
}

export function RazorpayOrdersPage() {
  const [orders, setOrders] = useState([]);
  useEffect(() => subscribeCollection('orders', setOrders), []);
  const onlineOrders = useMemo(
    () => orders.filter((o) => (o.paymentMode || '').toUpperCase() === 'ONLINE'),
    [orders]
  );

  const columns = [
    { header: 'S No.', searchable: false, render: (_, i) => i + 1 },
    { header: 'Order ID', accessor: 'orderJobId' },
    { header: 'Receipt', render: (r) => `sairam_${r.id.slice(0, 8)}` },
    { header: 'Amount', render: (r) => formatCurrency(r.orderAmount) },
    { header: 'Paid', render: (r) => formatCurrency(r.receivedAmount) },
    {
      header: 'Status',
      render: (r) => (
        <span className={`status-pill ${Number(r.receivedAmount || 0) >= Number(r.orderAmount || 0) ? 'status-completed' : 'status-pending'}`}>
          {Number(r.receivedAmount || 0) >= Number(r.orderAmount || 0) ? 'PAID' : 'ATTEMPTED'}
        </span>
      ),
    },
    { header: 'Created At', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Razorpay Orders</h1></div>
      <div className="dash-card">
        <div className="dash-card-header"><h3 className="dash-card-title">Latest Razorpay Orders</h3></div>
        <div className="dash-card-body"><DataTable columns={columns} data={onlineOrders} /></div>
      </div>
    </div>
  );
}

export function RazorpaySettlementsPage() {
  const [settlements, setSettlements] = useState([]);
  useEffect(() => subscribeCollection('razorpaySettlements', setSettlements), []);

  const columns = [
    { header: 'S No.', searchable: false, render: (_, i) => i + 1 },
    { header: 'Settlement ID', accessor: 'settlementId' },
    { header: 'Amount', render: (r) => formatCurrency(r.amount) },
    { header: 'Fees', render: (r) => formatCurrency(r.fees) },
    { header: 'Tax', render: (r) => formatCurrency(r.tax) },
    { header: 'Status', render: (r) => <span className="status-pill status-completed">{r.status || 'PROCESSED'}</span> },
    { header: 'UTR', accessor: 'utr' },
    { header: 'Created At', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Razorpay Settlements</h1></div>
      <div className="dash-card">
        <div className="dash-card-header"><h3 className="dash-card-title">Latest Settlements</h3></div>
        <div className="dash-card-body"><DataTable columns={columns} data={settlements} /></div>
      </div>
    </div>
  );
}

export function RazorpayRefundsPage() {
  const [refunds, setRefunds] = useState([]);
  useEffect(() => subscribeCollection('razorpayRefunds', setRefunds), []);

  const columns = [
    { header: 'S No.', searchable: false, render: (_, i) => i + 1 },
    { header: 'Refund ID', accessor: 'refundId' },
    { header: 'Payment ID', accessor: 'paymentId' },
    { header: 'Order ID', accessor: 'orderId' },
    { header: 'Amount', render: (r) => formatCurrency(r.amount) },
    { header: 'Status', render: (r) => <span className="status-pill status-completed">{r.status || 'PROCESSED'}</span> },
    { header: 'Created At', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Razorpay Refunds</h1></div>
      <div className="dash-card">
        <div className="dash-card-body"><DataTable columns={columns} data={refunds} /></div>
      </div>
    </div>
  );
}

export function CreditOrdersPage() {
  const [orders, setOrders] = useState([]);
  const navigate = useNavigate();
  useEffect(() => subscribeCollection('orders', setOrders), []);
  const creditOrders = useMemo(() => orders.filter((o) => o.isCreditOrder || o.paymentMode === 'CREDIT'), [orders]);

  const columns = [
    { header: 'S No.', searchable: false, render: (_, i) => i + 1 },
    { header: 'Order', accessor: 'orderJobId' },
    { header: 'User', accessor: 'customerName' },
    { header: 'Order Amount', render: (r) => formatCurrency(r.orderAmount) },
    { header: 'Payment Status', render: (r) => <span className="status-pill status-pending">{r.paymentStatus || 'By Credit'}</span> },
    { header: 'Order Status', render: (r) => <span className="status-pill status-info">{r.orderStatus || 'Pending'}</span> },
    { header: 'Created At', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
    {
      header: 'View',
      searchable: false,
      render: (r) => (
        <button className="btn-icon" onClick={() => navigate(`/orders/show/${r.id}`)}>
          <Eye size={14} color="#17467d" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Credit Orders</h1></div>
      <div className="dash-card">
        <div className="dash-card-body"><DataTable columns={columns} data={creditOrders} /></div>
      </div>
    </div>
  );
}

export function CreditOverduePage() {
  const [users, setUsers] = useState([]);
  useEffect(() => subscribeCollection('users', setUsers), []);
  const overdueUsers = useMemo(() => users.filter((u) => Number(u.usedCredit || 0) > 0), [users]);
  const totalOverdue = overdueUsers.reduce((s, u) => s + Number(u.usedCredit || 0), 0);

  const columns = [
    { header: 'S No.', searchable: false, render: (_, i) => i + 1 },
    { header: 'Customer Name', accessor: 'name' },
    { header: 'Mobile', accessor: 'mobile' },
    { header: 'Credit Limit', render: (r) => formatCurrency(r.creditLimit) },
    { header: 'Used Credit', render: (r) => <span className="status-pill status-danger">{formatCurrency(r.usedCredit)}</span> },
    { header: 'Paid Amount', render: (r) => formatCurrency(r.paidAmount) },
    { header: 'Advance Balance', render: (r) => formatCurrency(r.advanceBalance) },
    {
      header: 'Available Credit',
      render: (r) => formatCurrency(Math.max(0, Number(r.creditLimit || 0) - Number(r.usedCredit || 0))),
    },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Credit Overdue Payments</h1></div>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Total Overdue Amount</div><div className="kpi-value">{formatCurrency(totalOverdue)}</div></div>
        <div className="kpi-card"><div className="kpi-label">Total Customers</div><div className="kpi-value">{overdueUsers.length}</div></div>
      </div>
      <div className="dash-card">
        <div className="dash-card-body"><DataTable columns={columns} data={overdueUsers} /></div>
      </div>
    </div>
  );
}

export function CreditPaymentsPaidPage() {
  const [orders, setOrders] = useState([]);
  useEffect(() => subscribeCollection('orders', setOrders), []);
  const paidCredit = useMemo(
    () => orders.filter((o) => (o.isCreditOrder || o.paymentMode === 'CREDIT') && Number(o.receivedAmount || 0) > 0),
    [orders]
  );

  const columns = [
    { header: 'S No.', searchable: false, render: (_, i) => i + 1 },
    { header: 'Order', accessor: 'orderJobId' },
    { header: 'User', accessor: 'customerName' },
    { header: 'Order Amount', render: (r) => formatCurrency(r.orderAmount) },
    { header: 'Paid Amount', render: (r) => formatCurrency(r.receivedAmount) },
    { header: 'Payment Status', render: (r) => <span className="status-pill status-completed">{r.paymentStatus}</span> },
    { header: 'Paid Date', searchable: false, render: (r) => formatTimestamp(r.updatedAt) },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Credit Payments Paid</h1></div>
      <div className="dash-card">
        <div className="dash-card-body"><DataTable columns={columns} data={paidCredit} /></div>
      </div>
    </div>
  );
}

export function LedgerPage() {
  const [entries, setEntries] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [partyName, setPartyName] = useState('');
  const [mobile, setMobile] = useState('');
  const [partyType, setPartyType] = useState('CUSTOMER');
  const [txType, setTxType] = useState('CREDIT');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => subscribeCollection('ledgerEntries', setEntries), []);

  const handleAdd = async (e) => {
    e.preventDefault();
    const amt = Number(amount || 0);
    await addRecord('ledgerEntries', {
      partyName: partyName.trim(),
      mobile: mobile.trim(),
      partyType,
      transactionType: txType,
      amount: amt,
      balance: amt,
      reference: `ADV${Date.now()}`,
      description: description.trim() || `Advance amount ${txType.toLowerCase()} by admin`,
    });
    setModalOpen(false);
    setPartyName('');
    setMobile('');
    setAmount('');
    setDescription('');
  };

  const exportReport = () => {
    const pdf = new jsPDF();
    pdf.text('SaiRam Pesticides - Ledger/Khatabook Report', 14, 16);
    autoTable(pdf, {
      startY: 22,
      head: [['#', 'Party Name', 'Mobile', 'Type', 'Tx Type', 'Amount', 'Reference']],
      body: entries.map((e, i) => [i + 1, e.partyName, e.mobile, e.partyType, e.transactionType, e.amount, e.reference]),
    });
    pdf.save('sairam_ledger.pdf');
  };

  const columns = [
    { header: '#', searchable: false, render: (_, i) => i + 1 },
    { header: 'Date', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
    { header: 'Party Name', accessor: 'partyName', render: (r) => <strong>{r.partyName}</strong> },
    { header: 'Mobile', accessor: 'mobile' },
    { header: 'Party Type', render: (r) => <span className="status-pill status-info">{r.partyType}</span> },
    {
      header: 'Transaction Type',
      render: (r) => (
        <span className={`status-pill ${r.transactionType === 'CREDIT' ? 'status-completed' : 'status-danger'}`}>
          {r.transactionType}
        </span>
      ),
    },
    {
      header: 'Amount',
      render: (r) => (
        <strong style={{ color: r.transactionType === 'CREDIT' ? '#16a34a' : '#dc2626' }}>
          {r.transactionType === 'CREDIT' ? '+' : '-'}{formatCurrency(r.amount)}
        </strong>
      ),
    },
    { header: 'Reference', accessor: 'reference' },
    { header: 'Description', accessor: 'description' },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Ledger/Khatabook</h1></div>
      <div className="dash-card">
        <div className="dash-card-header purple-gradient">
          <h3 className="dash-card-title">Ledger/Khatabook Management</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-light btn-sm" onClick={() => setModalOpen(true)}>
              <Plus size={14} /> Add Entry
            </button>
            <button className="btn btn-light btn-sm" onClick={exportReport}>
              <FileText size={14} /> Report
            </button>
          </div>
        </div>
        <div className="dash-card-body"><DataTable columns={columns} data={entries} initialPageSize={25} /></div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Ledger Entry</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Party Name *</label>
                  <input className="form-control" value={partyName} onChange={(e) => setPartyName(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Mobile</label>
                  <input className="form-control" value={mobile} onChange={(e) => setMobile(e.target.value)} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Party Type</label>
                    <select className="form-control" value={partyType} onChange={(e) => setPartyType(e.target.value)}>
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="SUPPLIER">SUPPLIER</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Transaction Type</label>
                    <select className="form-control" value={txType} onChange={(e) => setTxType(e.target.value)}>
                      <option value="CREDIT">CREDIT</option>
                      <option value="DEBIT">DEBIT</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount (₹) *</label>
                  <input type="number" className="form-control" value={amount} onChange={(e) => setAmount(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input className="form-control" value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function ReportsHubPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Reports</h1></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
        <div className="dash-card">
          <div className="dash-card-body">
            <h3 style={{ marginTop: 0 }}>Sales Report</h3>
            <p style={{ color: '#64748b', fontSize: 13 }}>
              View detailed sales reports with order statistics, revenue analysis, and performance metrics.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/reports/sales')}>
              <Eye size={14} /> VIEW REPORT
            </button>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-body">
            <h3 style={{ marginTop: 0 }}>Payment Report</h3>
            <p style={{ color: '#64748b', fontSize: 13 }}>
              Analyze payment transactions, success rates, payment methods, and financial summaries.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/reports/payment')}>
              <Eye size={14} /> VIEW REPORT
            </button>
          </div>
        </div>
        <div className="dash-card">
          <div className="dash-card-body">
            <h3 style={{ marginTop: 0 }}>User Report</h3>
            <p style={{ color: '#64748b', fontSize: 13 }}>
              Get comprehensive user statistics including registrations, verification status, and user activity.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/reports/user')}>
              <Eye size={14} /> VIEW REPORT
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SalesReportPage() {
  const [orders, setOrders] = useState([]);
  useEffect(() => subscribeCollection('orders', setOrders), []);
  const totalAmt = orders.reduce((s, o) => s + Number(o.orderAmount || 0), 0);

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Order ID', accessor: 'orderJobId' },
    { header: 'Customer', accessor: 'customerName' },
    { header: 'Mobile', accessor: 'customerMobile' },
    { header: 'Order Amount', render: (r) => formatCurrency(r.orderAmount) },
    { header: 'Status', render: (r) => <span className="status-pill status-info">{r.orderStatus}</span> },
    { header: 'Date', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Sales Report</h1></div>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Total Orders</div><div className="kpi-value">{orders.length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Total Amount</div><div className="kpi-value">{formatCurrency(totalAmt)}</div></div>
      </div>
      <div className="dash-card"><div className="dash-card-body"><DataTable columns={columns} data={orders} /></div></div>
    </div>
  );
}

export function PaymentReportPage() {
  const [payments, setPayments] = useState([]);
  useEffect(() => subscribeCollection('payments', setPayments), []);
  const totalAmt = payments.reduce((s, p) => s + Number(p.amount || 0), 0);

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Transaction ID', accessor: 'transactionId' },
    { header: 'Order ID', accessor: 'orderJobId' },
    { header: 'Customer', accessor: 'customerName' },
    { header: 'Amount', render: (r) => formatCurrency(r.amount) },
    { header: 'Payment Mode', accessor: 'paymentMode' },
    { header: 'Status', accessor: 'paymentStatus' },
    { header: 'Date', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Payment Report</h1></div>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Total Payments</div><div className="kpi-value">{payments.length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Total Amount</div><div className="kpi-value">{formatCurrency(totalAmt)}</div></div>
      </div>
      <div className="dash-card"><div className="dash-card-body"><DataTable columns={columns} data={payments} /></div></div>
    </div>
  );
}

export function UserReportPage() {
  const [users, setUsers] = useState([]);
  useEffect(() => subscribeCollection('users', setUsers), []);

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Name', accessor: 'name' },
    { header: 'Email', accessor: 'email' },
    { header: 'Mobile', accessor: 'mobile' },
    { header: 'Status', accessor: 'status' },
    { header: 'Verification', accessor: 'verifyStatus' },
    { header: 'Shop Name', accessor: 'shopName' },
    { header: 'Registration Date', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">User Report</h1></div>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Total Users</div><div className="kpi-value">{users.length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Active Users</div><div className="kpi-value">{users.filter((u) => u.status === 'Active').length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Verified Users</div><div className="kpi-value">{users.filter((u) => u.verifyStatus === 'Verified').length}</div></div>
      </div>
      <div className="dash-card"><div className="dash-card-body"><DataTable columns={columns} data={users} /></div></div>
    </div>
  );
}
