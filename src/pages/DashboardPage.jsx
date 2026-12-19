import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Database, Grid, PlusCircle, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatTimestamp, subscribeCollection } from '../firebase/firestoreService';
import { seedMasterCatalog } from '../firebase/seedCatalog';

export default function DashboardPage() {
  const { hasPermission } = useAuth();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [carts, setCarts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [amountTab, setAmountTab] = useState('Today');
  const [ordersTab, setOrdersTab] = useState('Today');
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const unsubs = [
      subscribeCollection('users', setUsers),
      subscribeCollection('products', setProducts),
      subscribeCollection('orders', setOrders),
      subscribeCollection('payments', setPayments),
      subscribeCollection('carts', setCarts),
      subscribeCollection('categories', setCategories),
    ];
    return () => unsubs.forEach((u) => u && u());
  }, []);

  const isInRange = (ts, range) => {
    if (!ts) return false;
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    if (Number.isNaN(d.getTime())) return false;
    const now = new Date();
    const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
    if (range === 'Today') {
      return d.toDateString() === now.toDateString();
    }
    if (range === 'Week') return diffDays <= 7;
    if (range === 'Month') return diffDays <= 30;
    return true;
  };

  const todayOrders = useMemo(
    () => orders.filter((o) => isInRange(o.createdAt, 'Today')),
    [orders]
  );

  const totalPaymentsAmount = useMemo(
    () =>
      payments
        .filter((p) => ['Success', 'Completed', 'PAID'].includes(p.paymentStatus))
        .reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [payments]
  );

  const rangedAmount = useMemo(() => {
    return orders
      .filter((o) => isInRange(o.createdAt, amountTab))
      .reduce((sum, o) => sum + Number(o.orderAmount || 0), 0);
  }, [orders, amountTab]);

  const rangedOrdersSummary = useMemo(() => {
    const list = orders.filter((o) => isInRange(o.createdAt, ordersTab));
    return {
      total: list.length,
      pending: list.filter((o) => (o.orderStatus || '').toUpperCase() === 'PENDING').length,
      completed: list.filter((o) => (o.orderStatus || '').toUpperCase() === 'COMPLETED').length,
    };
  }, [orders, ordersTab]);

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedMasterCatalog();
      alert('Master catalog initialized in Firestore successfully!');
    } catch (err) {
      alert(`Error initializing catalog: ${err.message}`);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div>
      <div className="page-title-row">
        <h1 className="page-title">Dashboard</h1>
        {categories.length === 0 && hasPermission('products') && (
          <button
            className="btn btn-emerald"
            onClick={handleSeedCatalog}
            disabled={seeding}
          >
            <Database size={15} />
            {seeding ? 'Initializing Catalog...' : 'Initialize Master Catalog in Firebase'}
          </button>
        )}
      </div>

      {/* Hero Command Center */}
      <div className="hero-command-center">
        <div>
          <h2 style={{ margin: '0 0 6px', fontSize: 21, fontWeight: 800 }}>
            E-commerce Admin Command Center
          </h2>
          <p style={{ margin: 0, fontSize: 13, opacity: 0.9 }}>
            Track users, orders, payments, and customer activity with live Firebase insights.
          </p>
        </div>
        <div className="hero-quick-links">
          {hasPermission('orders') && (
            <button className="hero-quick-btn" onClick={() => navigate('/orders')}>
              <ShoppingBag size={14} /> Orders
            </button>
          )}
          {hasPermission('products') && (
            <button className="hero-quick-btn" onClick={() => navigate('/products/add')}>
              <PlusCircle size={14} /> Add Product
            </button>
          )}
          {(hasPermission('category') || hasPermission('brands') || hasPermission('subcategory')) && (
            <button className="hero-quick-btn" onClick={() => navigate('/category')}>
              <Grid size={14} /> Masters
            </button>
          )}
          {hasPermission('payments') && (
            <button className="hero-quick-btn" onClick={() => navigate('/payment')}>
              <CreditCard size={14} /> Payment Transaction
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">ALL USERS</div>
          <div className="kpi-value">{users.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">PRODUCTS</div>
          <div className="kpi-value">{products.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">TOTAL ORDERS</div>
          <div className="kpi-value">{orders.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">TODAY&apos;S ORDERS</div>
          <div className="kpi-value">{todayOrders.length}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">ALL PAYMENTS</div>
          <div className="kpi-value">{formatCurrency(totalPaymentsAmount)}</div>
        </div>
      </div>

      {/* Middle Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: 18,
          marginBottom: 18,
        }}
      >
        {/* New Customers */}
        <div className="dash-card" style={{ marginBottom: 0 }}>
          <div className="dash-card-header">
            <h3 className="dash-card-title">New Customers</h3>
          </div>
          <div className="dash-card-body" style={{ padding: 12 }}>
            {users.length === 0 ? (
              <div style={{ color: '#64748b', padding: 16, textAlign: 'center' }}>
                No customers registered yet.
              </div>
            ) : (
              users.slice(0, 6).map((u) => (
                <div
                  key={u.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '9px 8px',
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      background: '#edf4ff',
                      color: '#17467d',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                    }}
                  >
                    {(u.name || 'U')[0].toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{u.name || u.shopName}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {u.shopName || '-'} · {u.mobile || '-'}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Amount & Orders Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="dash-card" style={{ marginBottom: 0 }}>
            <div className="dash-card-header">
              <h3 className="dash-card-title">Amount</h3>
              <div style={{ display: 'flex', gap: 4 }}>
                {['Today', 'Week', 'Month', 'All'].map((t) => (
                  <button
                    key={t}
                    className={`btn btn-sm ${amountTab === t ? 'btn-primary' : 'btn-light'}`}
                    onClick={() => setAmountTab(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="dash-card-body">
              <div style={{ fontSize: 28, fontWeight: 800, color: '#1b2c47' }}>
                {formatCurrency(rangedAmount)}
              </div>
            </div>
          </div>

          <div className="dash-card" style={{ marginBottom: 0 }}>
            <div className="dash-card-header">
              <h3 className="dash-card-title">Orders Summary</h3>
              <div style={{ display: 'flex', gap: 4 }}>
                {['Today', 'Week', 'Month', 'All'].map((t) => (
                  <button
                    key={t}
                    className={`btn btn-sm ${ordersTab === t ? 'btn-primary' : 'btn-light'}`}
                    onClick={() => setOrdersTab(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div
              className="dash-card-body"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, textAlign: 'center' }}
            >
              <div>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Total</div>
                <div
                  style={{
                    marginTop: 6,
                    display: 'inline-flex',
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: '#e0f2fe',
                    color: '#0369a1',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 15,
                  }}
                >
                  {rangedOrdersSummary.total}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Pending</div>
                <div
                  style={{
                    marginTop: 6,
                    display: 'inline-flex',
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: '#ffedd5',
                    color: '#9a3412',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 15,
                  }}
                >
                  {rangedOrdersSummary.pending}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Completed</div>
                <div
                  style={{
                    marginTop: 6,
                    display: 'inline-flex',
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: '#dcfce7',
                    color: '#166534',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 15,
                  }}
                >
                  {rangedOrdersSummary.completed}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Latest Cart Data */}
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Latest Cart Data</h3>
        </div>
        <div className="dash-card-body">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Product</th>
                  <th>Variant</th>
                  <th>Quantity</th>
                  <th>Created At</th>
                </tr>
              </thead>
              <tbody>
                {carts.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 20, color: '#64748b' }}>
                      No active cart items in Firebase.
                    </td>
                  </tr>
                ) : (
                  carts.slice(0, 8).map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600 }}>{c.customerName || '-'}</td>
                      <td>{c.productName || '-'}</td>
                      <td>{c.variantName || '-'}</td>
                      <td>{c.quantity || 1}</td>
                      <td>{formatTimestamp(c.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
