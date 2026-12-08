import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { Eye, FileText, Plus, Trash2, Truck, X } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import DataTable from '../components/DataTable';
import { db } from '../firebase/config';
import {
  addRecord,
  deleteRecord,
  formatCurrency,
  formatTimestamp,
  subscribeCollection,
  updateRecord,
} from '../firebase/firestoreService';

const ORDER_STATUSES = [
  'Pending',
  'Received by the store',
  'Confirmed by the store',
  'Challan Generated',
  'Order Dispatched',
  'Completed',
  'Cancelled',
];

function statusPillClass(status = '') {
  const s = status.toUpperCase();
  if (s === 'PENDING') return 'status-pending';
  if (s === 'CANCELLED' || s === 'FAILED') return 'status-cancelled';
  if (s === 'CHALLAN GENERATED') return 'status-challan';
  return 'status-completed';
}

export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const navigate = useNavigate();

  const [showFilters, setShowFilters] = useState(true);
  const [fJobId, setFJobId] = useState('');
  const [fMobile, setFMobile] = useState('');
  const [fStatus, setFStatus] = useState('All');
  const [fPayMode, setFPayMode] = useState('All');

  const [newOrderModal, setNewOrderModal] = useState(false);
  const [selUserId, setSelUserId] = useState('');
  const [selProductId, setSelProductId] = useState('');
  const [selQty, setSelQty] = useState(1);
  const [selPayMode, setSelPayMode] = useState('ONLINE');

  useEffect(() => {
    const u1 = subscribeCollection('orders', setOrders);
    const u2 = subscribeCollection('users', setUsers);
    const u3 = subscribeCollection('products', setProducts);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (fJobId && !(o.orderJobId || '').toLowerCase().includes(fJobId.toLowerCase())) return false;
      if (fMobile && !(o.customerMobile || '').includes(fMobile)) return false;
      if (fStatus !== 'All' && (o.orderStatus || '').toUpperCase() !== fStatus.toUpperCase()) return false;
      if (fPayMode !== 'All' && (o.paymentMode || '').toUpperCase() !== fPayMode.toUpperCase()) return false;
      return true;
    });
  }, [orders, fJobId, fMobile, fStatus, fPayMode]);

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    const user = users.find((u) => u.id === selUserId);
    const prod = products.find((p) => p.id === selProductId);
    if (!user || !prod) return;

    const variant = prod.variants?.[0] || { variantName: 'Standard', price: 0, packQty: 1, weight: '1' };
    const unitPrice = Number(variant.price || 0);
    const total = unitPrice * Number(selQty || 1);
    const jobId = `SR${new Date().getFullYear().toString().slice(-2)}${Math.floor(1000 + Math.random() * 9000)}`;

    await addRecord('orders', {
      orderJobId: jobId,
      userId: user.id,
      customerName: user.name || user.shopName,
      shopName: user.shopName || '',
      customerMobile: user.mobile || '',
      customerEmail: user.email || '',
      deliveryAddress: {
        address: user.address || '',
        state: user.state || '',
        city: user.city || '',
        pincode: user.pincode || '',
      },
      paymentMode: selPayMode,
      paymentStatus: selPayMode === 'CREDIT' ? 'By Credit' : selPayMode === 'COD' ? 'Pending' : 'Payment Received',
      orderStatus: 'Pending',
      orderAmount: total,
      receivedAmount: selPayMode === 'ONLINE' ? total : 0,
      discount: 0,
      taxAmount: 0,
      deliveryCharges: 0,
      isCreditOrder: selPayMode === 'CREDIT',
      items: [
        {
          productId: prod.id,
          productName: prod.nameEn,
          variantName: variant.variantName,
          imageUrl: prod.imageUrl || '',
          quantity: Number(selQty || 1),
          packQty: variant.packQty || 1,
          weight: variant.weight || '1',
          unitPrice,
          totalAmount: total,
        },
      ],
      receipts: [],
      trackingUpdates: [],
      discussions: [],
    });

    setNewOrderModal(false);
  };

  const downloadPDF = () => {
    const pdf = new jsPDF();
    pdf.text('SaiRam Pesticides - Orders Report', 14, 16);
    autoTable(pdf, {
      startY: 22,
      head: [['S.No', 'Order', 'User', 'Amount', 'Payment Mode', 'Order Status']],
      body: filtered.map((o, idx) => [
        idx + 1,
        o.orderJobId || o.id,
        o.customerName || '-',
        o.orderAmount || 0,
        o.paymentMode || '-',
        o.orderStatus || 'Pending',
      ]),
    });
    pdf.save('sairam_orders.pdf');
  };

  const columns = [
    { header: 'S No.', searchable: false, render: (_, i) => i + 1 },
    {
      header: 'Order',
      accessor: 'orderJobId',
      render: (r) => (
        <button
          style={{ background: 'none', border: 'none', color: '#1b6ba6', fontWeight: 700, cursor: 'pointer', padding: 0 }}
          onClick={() => navigate(`/orders/show/${r.id}`)}
        >
          {r.orderJobId || r.id.slice(0, 8)}
        </button>
      ),
    },
    { header: 'User', accessor: 'customerName', render: (r) => <strong>{r.customerName}</strong> },
    { header: 'Order Amount', render: (r) => <span style={{ color: '#16a34a', fontWeight: 700 }}>{formatCurrency(r.orderAmount)}</span> },
    { header: 'Received Amount', render: (r) => formatCurrency(r.receivedAmount) },
    {
      header: 'Delivery Address',
      searchable: false,
      render: (r) => (
        <div style={{ fontSize: 11.5, maxWidth: 200 }}>
          <div>{r.deliveryAddress?.address || '-'}</div>
          <div>State: {r.deliveryAddress?.state || '-'} | City: {r.deliveryAddress?.city || '-'}</div>
          <div>Pincode: {r.deliveryAddress?.pincode || '-'}</div>
        </div>
      ),
    },
    { header: 'Payment Mode', render: (r) => <span className="status-pill status-info">{r.paymentMode || 'ONLINE'}</span> },
    {
      header: 'Payment Status',
      render: (r) => (
        <span className={`status-pill ${r.paymentStatus === 'Payment Received' ? 'status-completed' : 'status-pending'}`}>
          {r.paymentStatus || 'Pending'}
        </span>
      ),
    },
    {
      header: 'Order Status',
      render: (r) => <span className={`status-pill ${statusPillClass(r.orderStatus)}`}>{r.orderStatus || 'Pending'}</span>,
    },
    {
      header: 'Change Status',
      searchable: false,
      render: (r) => (
        <select
          className="form-control"
          style={{ minWidth: 150, padding: '4px 8px', fontSize: 12 }}
          value={r.orderStatus || 'Pending'}
          onChange={(e) => updateRecord('orders', r.id, { orderStatus: e.target.value })}
        >
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
      ),
    },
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
      <div className="page-title-row">
        <h1 className="page-title">Orders</h1>
        <div className="breadcrumb-text">Dashboard / Orders</div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header blue-gradient">
          <div>
            <h3 className="dash-card-title">Orders Management</h3>
            <div style={{ fontSize: 12, opacity: 0.9 }}>
              Monitor orders, update statuses, and track payments in one workflow.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-light btn-sm" onClick={() => setNewOrderModal(true)}>
              <Plus size={14} /> New Order
            </button>
            <button className="btn btn-light btn-sm" onClick={downloadPDF}>
              <FileText size={14} /> Download PDF
            </button>
          </div>
        </div>

        <div className="dash-card-body">
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">VISIBLE ORDERS</div>
              <div className="kpi-value">{filtered.length}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">PENDING</div>
              <div className="kpi-value">
                {filtered.filter((o) => (o.orderStatus || '').toUpperCase() === 'PENDING').length}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">COMPLETED</div>
              <div className="kpi-value">
                {filtered.filter((o) => (o.orderStatus || '').toUpperCase() === 'COMPLETED').length}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">CANCELLED</div>
              <div className="kpi-value">
                {filtered.filter((o) => (o.orderStatus || '').toUpperCase() === 'CANCELLED').length}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <strong>Filter Orders</strong>
            <button className="btn btn-light btn-sm" onClick={() => setShowFilters((v) => !v)}>
              {showFilters ? 'Hide' : 'Show'}
            </button>
          </div>

          {showFilters && (
            <div className="filter-grid">
              <div className="form-group">
                <label className="form-label">ORDER JOB ID</label>
                <input className="form-control" placeholder="Enter Job ID" value={fJobId} onChange={(e) => setFJobId(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">CUSTOMER MOBILE</label>
                <input className="form-control" placeholder="Enter mobile number" value={fMobile} onChange={(e) => setFMobile(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">ORDER STATUS</label>
                <select className="form-control" value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
                  <option value="All">All</option>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">PAYMENT MODE</label>
                <select className="form-control" value={fPayMode} onChange={(e) => setFPayMode(e.target.value)}>
                  <option value="All">All</option>
                  <option value="ONLINE">ONLINE</option>
                  <option value="BANK">BANK</option>
                  <option value="COD">COD</option>
                  <option value="CREDIT">CREDIT</option>
                </select>
              </div>
            </div>
          )}

          <DataTable columns={columns} data={filtered} />
        </div>
      </div>

      {newOrderModal && (
        <div className="modal-backdrop" onClick={() => setNewOrderModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Order</h3>
              <button className="btn-icon" onClick={() => setNewOrderModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateOrder}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Select Customer *</label>
                  <select className="form-control" value={selUserId} onChange={(e) => setSelUserId(e.target.value)} required>
                    <option value="">Choose Customer</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name} ({u.mobile})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Select Product *</label>
                  <select className="form-control" value={selProductId} onChange={(e) => setSelProductId(e.target.value)} required>
                    <option value="">Choose Product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameEn} - ₹{p.variants?.[0]?.price || 0}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity *</label>
                  <input type="number" min="1" className="form-control" value={selQty} onChange={(e) => setSelQty(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Mode</label>
                  <select className="form-control" value={selPayMode} onChange={(e) => setSelPayMode(e.target.value)}>
                    <option value="ONLINE">ONLINE (UPI / Razorpay)</option>
                    <option value="BANK">BANK DEPOSIT</option>
                    <option value="COD">CASH ON DELIVERY</option>
                    <option value="CREDIT">CREDIT ORDER</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-light" onClick={() => setNewOrderModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Place Order</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [discussionMsg, setDiscussionMsg] = useState('');
  const [receiptAmount, setReceiptAmount] = useState('');
  const [receiptRef, setReceiptRef] = useState('');
  const [weightKg, setWeightKg] = useState('10');
  const [calcCharge, setCalcCharge] = useState(null);

  useEffect(() => {
    return onSnapshot(doc(db, 'orders', id), (snap) => {
      if (snap.exists()) setOrder({ id: snap.id, ...snap.data() });
    });
  }, [id]);

  if (!order) {
    return <div className="dash-card"><div className="dash-card-body">Loading order details...</div></div>;
  }

  const pendingAmount = Math.max(0, Number(order.orderAmount || 0) - Number(order.receivedAmount || 0));

  const addPaymentReceipt = async (e) => {
    e.preventDefault();
    const amt = Number(receiptAmount || 0);
    if (amt <= 0) return;
    const newReceipts = [
      ...(order.receipts || []),
      {
        receivedOn: new Date().toLocaleString('en-IN'),
        amount: amt,
        component: order.paymentMode || 'ONLINE',
        reference: receiptRef || '-',
        recordedBy: 'Admin',
      },
    ];
    const newReceived = Number(order.receivedAmount || 0) + amt;
    await updateRecord('orders', order.id, {
      receipts: newReceipts,
      receivedAmount: newReceived,
      paymentStatus: newReceived >= Number(order.orderAmount || 0) ? 'Payment Received' : 'Partial',
    });
    setReceiptAmount('');
    setReceiptRef('');
  };

  const addDiscussion = async (e) => {
    e.preventDefault();
    if (!discussionMsg.trim()) return;
    await updateRecord('orders', order.id, {
      discussions: [
        ...(order.discussions || []),
        { message: discussionMsg.trim(), date: new Date().toLocaleString('en-IN'), by: 'Admin' },
      ],
    });
    setDiscussionMsg('');
  };

  const downloadInvoice = () => {
    const pdf = new jsPDF();
    pdf.setFontSize(16);
    pdf.text(`SaiRam Pesticides - Tax Invoice`, 14, 18);
    pdf.setFontSize(11);
    pdf.text(`Order ID: ${order.orderJobId || order.id}`, 14, 28);
    pdf.text(`Customer: ${order.customerName} (${order.customerMobile})`, 14, 35);
    pdf.text(`Address: ${order.deliveryAddress?.address || ''}, ${order.deliveryAddress?.city || ''} - ${order.deliveryAddress?.pincode || ''}`, 14, 42);
    autoTable(pdf, {
      startY: 50,
      head: [['S.No', 'Product', 'Variant', 'Qty', 'Unit Price', 'Total']],
      body: (order.items || []).map((it, idx) => [
        idx + 1,
        it.productName,
        it.variantName,
        it.quantity,
        it.unitPrice,
        it.totalAmount,
      ]),
    });
    pdf.save(`invoice_${order.orderJobId || order.id}.pdf`);
  };

  return (
    <div>
      <div className="page-title-row">
        <h1 className="page-title">Order Details #{order.orderJobId || order.id.slice(0, 8)}</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-light btn-sm"
            onClick={() => updateRecord('orders', order.id, { isCreditOrder: true, paymentStatus: 'By Credit' })}
          >
            Convert to Credit
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => updateRecord('orders', order.id, { orderStatus: 'Cancelled' })}
          >
            Cancel Order
          </button>
          <button className="btn btn-primary btn-sm" onClick={downloadInvoice}>
            Download Tax Invoice
          </button>
          <button className="btn btn-light btn-sm" onClick={() => navigate('/orders')}>
            Back to Orders
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
        <div className="dash-card">
          <div className="dash-card-header"><h3 className="dash-card-title">Order &amp; Financial Summary</h3></div>
          <div className="dash-card-body">
            <p><strong>Order ID:</strong> {order.orderJobId || order.id}</p>
            <p><strong>Order Status:</strong> <span className={`status-pill ${statusPillClass(order.orderStatus)}`}>{order.orderStatus}</span></p>
            <p><strong>Payment Status:</strong> {order.paymentStatus}</p>
            <p><strong>Payment Mode:</strong> {order.paymentMode}</p>
            <p><strong>Total Amount:</strong> {formatCurrency(order.orderAmount)}</p>
            <p><strong>Paid Amount:</strong> {formatCurrency(order.receivedAmount)}</p>
            <p><strong>Pending Amount:</strong> {formatCurrency(pendingAmount)}</p>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-header"><h3 className="dash-card-title">Customer &amp; Delivery Details</h3></div>
          <div className="dash-card-body">
            <p><strong>Name:</strong> {order.customerName}</p>
            <p><strong>Shop Name:</strong> {order.shopName || '-'}</p>
            <p><strong>Phone:</strong> {order.customerMobile}</p>
            <p><strong>Delivery Address:</strong> {order.deliveryAddress?.address}, {order.deliveryAddress?.city}, {order.deliveryAddress?.state} - {order.deliveryAddress?.pincode}</p>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header"><h3 className="dash-card-title">Order Products</h3></div>
        <div className="dash-card-body">
          <table className="data-table">
            <thead>
              <tr>
                <th>S.No</th>
                <th>Product Name</th>
                <th>Variant Name</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total Amount</th>
              </tr>
            </thead>
            <tbody>
              {(order.items || []).map((it, idx) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td><strong>{it.productName}</strong></td>
                  <td>{it.variantName}</td>
                  <td>{it.quantity}</td>
                  <td>{formatCurrency(it.unitPrice)}</td>
                  <td>{formatCurrency(it.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
        <div className="dash-card">
          <div className="dash-card-header"><h3 className="dash-card-title">Payment Receipts</h3></div>
          <div className="dash-card-body">
            <form onSubmit={addPaymentReceipt} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <input type="number" className="form-control" placeholder="Amount ₹" value={receiptAmount} onChange={(e) => setReceiptAmount(e.target.value)} required />
              <input className="form-control" placeholder="Ref / UTR" value={receiptRef} onChange={(e) => setReceiptRef(e.target.value)} />
              <button className="btn btn-green btn-sm" type="submit">Add</button>
            </form>
            {(order.receipts || []).map((rc, i) => (
              <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12.5 }}>
                {rc.receivedOn} — <strong>{formatCurrency(rc.amount)}</strong> ({rc.reference})
              </div>
            ))}
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-header"><h3 className="dash-card-title">BigShip Delivery Estimator</h3></div>
          <div className="dash-card-body">
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <input type="number" className="form-control" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="Weight (kg)" />
              <button
                className="btn btn-blue btn-sm"
                onClick={() => setCalcCharge(Math.max(60, Number(weightKg || 1) * 32))}
              >
                Calculate Charges
              </button>
            </div>
            {calcCharge !== null && (
              <div className="status-pill status-success">Estimated BigShip Charge: {formatCurrency(calcCharge)}</div>
            )}
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header"><h3 className="dash-card-title">Order Discussion</h3></div>
        <div className="dash-card-body">
          <form onSubmit={addDiscussion} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input className="form-control" placeholder="Add discussion note..." value={discussionMsg} onChange={(e) => setDiscussionMsg(e.target.value)} />
            <button className="btn btn-primary btn-sm" type="submit">Add Discussion</button>
          </form>
          {(order.discussions || []).map((d, i) => (
            <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12.5 }}>
              <strong>{d.by}</strong> ({d.date}): {d.message}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BigShipPage() {
  const [pincode, setPincode] = useState('');
  const [cities, setCities] = useState([]);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return subscribeCollection('masterCities', setCities);
  }, []);

  const handleCheck = (e) => {
    e.preventDefault();
    const match = cities.find((c) => String(c.pincode).trim() === pincode.trim());
    if (match && match.bigshipServiceable !== false) {
      setResult({ ok: true, msg: `Serviceable: ${match.cityName}, ${match.state} (${match.pincode})` });
    } else {
      setResult({ ok: false, msg: `Pincode ${pincode} is not listed as serviceable in Master City.` });
    }
  };

  return (
    <div>
      <div className="page-title-row">
        <h1 className="page-title">BigShip Serviceability Checker</h1>
      </div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title"><Truck size={16} /> Check Pincode Serviceability &amp; Valid Cities</h3>
        </div>
        <div className="dash-card-body">
          <form onSubmit={handleCheck} style={{ display: 'flex', gap: 10, maxWidth: 460 }}>
            <input
              className="form-control"
              placeholder="Enter 6-digit Pincode"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary">Check Serviceability</button>
          </form>
          {result && (
            <div style={{ marginTop: 14 }}>
              <span className={`status-pill ${result.ok ? 'status-success' : 'status-danger'}`}>
                {result.msg}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function DraftOrdersPage() {
  const [drafts, setDrafts] = useState([]);
  useEffect(() => subscribeCollection('draftOrders', setDrafts), []);

  const columns = [
    { header: 'ID', accessor: 'draftId', render: (r) => r.draftId || r.id.slice(0, 6) },
    { header: 'Customer', accessor: 'customerName' },
    { header: 'Mobile', accessor: 'mobile' },
    { header: 'Razorpay Order ID', accessor: 'razorpayOrderId' },
    { header: 'Amount', render: (r) => formatCurrency(r.amount) },
    { header: 'Products', render: (r) => `${r.productsCount || 1} Items` },
    { header: 'Status', render: (r) => <span className="status-pill status-pending">{r.status || 'DRAFT'}</span> },
    { header: 'Created At', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
    {
      header: 'Actions',
      searchable: false,
      render: (r) => (
        <button className="btn-icon" onClick={() => deleteRecord('draftOrders', r.id)}>
          <Trash2 size={14} color="#dc2626" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-row">
        <h1 className="page-title">Draft Orders</h1>
        <div className="breadcrumb-text">Dashboard / Draft Orders</div>
      </div>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Total</div><div className="kpi-value">{drafts.length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Pending</div><div className="kpi-value">{drafts.filter((d) => d.status === 'PENDING').length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Completed</div><div className="kpi-value">{drafts.filter((d) => d.status === 'COMPLETED').length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Failed</div><div className="kpi-value">{drafts.filter((d) => d.status === 'FAILED').length}</div></div>
      </div>
      <div className="dash-card">
        <div className="dash-card-header"><h3 className="dash-card-title">Draft Orders List</h3></div>
        <div className="dash-card-body"><DataTable columns={columns} data={drafts} /></div>
      </div>
    </div>
  );
}

export function CartManagementPage() {
  const [carts, setCarts] = useState([]);
  useEffect(() => subscribeCollection('carts', setCarts), []);

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Customer Name', accessor: 'customerName', render: (r) => <strong>{r.customerName}</strong> },
    { header: 'Email / Phone', accessor: 'mobile' },
    {
      header: 'Product Image',
      searchable: false,
      render: (r) => r.productImage ? <img src={r.productImage} alt={r.productName} style={{ width: 34, height: 34, objectFit: 'cover', borderRadius: 6 }} /> : '-',
    },
    { header: 'Product Name', accessor: 'productName' },
    { header: 'Variant', render: (r) => <span className="status-pill status-info">{r.variantName || '-'}</span> },
    { header: 'Quantity', render: (r) => <span className="status-pill status-purple">{r.quantity || 1}</span> },
    { header: 'Created At', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
    {
      header: 'Action',
      searchable: false,
      render: (r) => (
        <button className="btn-icon" onClick={() => deleteRecord('carts', r.id)}>
          <Trash2 size={14} color="#dc2626" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Cart</h1></div>
      <div className="dash-card">
        <div className="dash-card-header purple-gradient"><h3 className="dash-card-title">Cart Management</h3></div>
        <div className="dash-card-body"><DataTable columns={columns} data={carts} /></div>
      </div>
    </div>
  );
}
