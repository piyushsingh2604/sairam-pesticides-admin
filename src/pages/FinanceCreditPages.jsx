import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye } from 'lucide-react';
import DataTable from '../components/DataTable';
import {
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
