import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';
import { Database, Download, Plus, Send, Trash2, Upload } from 'lucide-react';
import DataTable from '../components/DataTable';
import { db, getSecondaryAuth } from '../firebase/config';
import {
  addRecord,
  deleteRecord,
  formatTimestamp,
  subscribeCollection,
  updateRecord,
  uploadImageFile,
} from '../firebase/firestoreService';

export function NotificationsPage() {
  const [items, setItems] = useState([]);
  const navigate = useNavigate();
  useEffect(() => subscribeCollection('notifications', setItems), []);

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    {
      header: 'Image',
      searchable: false,
      render: (r) => r.imageUrl ? <img src={r.imageUrl} alt={r.title} style={{ width: 38, height: 38, borderRadius: 6, objectFit: 'cover' }} /> : '-',
    },
    { header: 'Title', accessor: 'title', render: (r) => <strong>{r.title}</strong> },
    { header: 'Message', accessor: 'message' },
    { header: 'Created At', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
    {
      header: 'Action',
      searchable: false,
      render: (r) => (
        <button className="btn-icon" onClick={() => deleteRecord('notifications', r.id)}>
          <Trash2 size={14} color="#dc2626" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Notifications</h1></div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Notifications</h3>
          <button className="btn btn-primary" onClick={() => navigate('/notification/create')}>
            <Plus size={15} /> Add New +
          </button>
        </div>
        <div className="dash-card-body"><DataTable columns={columns} data={items} /></div>
      </div>
    </div>
  );
}

export function CreateNotificationPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imageUrl = '';
      if (imageFile) imageUrl = await uploadImageFile(imageFile, 'notifications');
      await addRecord('notifications', {
        title: title.trim(),
        message: message.trim(),
        imageUrl,
        type: 'PROMOTIONS',
      });
      navigate('/notification');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Create Notification</h1></div>
      <form onSubmit={handleSubmit} className="dash-card">
        <div className="dash-card-body">
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Message *</label>
            <textarea className="form-control" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Notification Image</label>
            <input type="file" accept="image/*" className="form-control" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Sending...' : 'Submit'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ScheduledNotificationsPage() {
  const [campaigns, setCampaigns] = useState([]);
  const navigate = useNavigate();
  useEffect(() => subscribeCollection('scheduledNotifications', setCampaigns), []);

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Notification Title', accessor: 'title', render: (r) => <strong>{r.title}</strong> },
    { header: 'Target Audience', accessor: 'targetAudience' },
    { header: 'Scheduled Date', searchable: false, render: (r) => formatTimestamp(r.scheduledDate || r.createdAt) },
    {
      header: 'Status',
      render: (r) => <span className="status-pill status-completed">{r.status || 'COMPLETED'}</span>,
    },
    {
      header: 'Actions',
      searchable: false,
      render: (r) => (
        <button className="btn-icon" onClick={() => deleteRecord('scheduledNotifications', r.id)}>
          <Trash2 size={14} color="#dc2626" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Scheduled Push Notifications</h1></div>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Total Campaigns</div><div className="kpi-value">{campaigns.length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Completed</div><div className="kpi-value">{campaigns.filter((c) => c.status === 'COMPLETED').length}</div></div>
      </div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Notification Campaigns</h3>
          <button className="btn btn-green" onClick={() => navigate('/push-notifications/create')}>
            <Plus size={15} /> Create Notification
          </button>
        </div>
        <div className="dash-card-body"><DataTable columns={columns} data={campaigns} /></div>
      </div>
    </div>
  );
}

export function CreateScheduledNotificationPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [clickUrl, setClickUrl] = useState('');
  const [targetAudience, setTargetAudience] = useState('All Customers (Having Push Token)');
  const [scheduleMode, setScheduleMode] = useState('Send Now');

  const handleSubmit = async (e) => {
    e.preventDefault();
    await addRecord('scheduledNotifications', {
      title: title.trim(),
      message: message.trim(),
      clickUrl: clickUrl.trim(),
      targetAudience,
      scheduleMode,
      status: scheduleMode === 'Send Now' ? 'COMPLETED' : 'SCHEDULED',
    });
    navigate('/push-notifications');
  };

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Create Push Notification</h1></div>
      <form onSubmit={handleSubmit} className="dash-card">
        <div className="dash-card-body">
          <div className="form-group">
            <label className="form-label">Notification Title *</label>
            <input className="form-control" placeholder="e.g. Special Discount on Fertilizer!" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Notification Message *</label>
            <textarea className="form-control" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Click URL / Deep Link (Optional)</label>
            <input className="form-control" value={clickUrl} onChange={(e) => setClickUrl(e.target.value)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Target Audience *</label>
              <select className="form-control" value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)}>
                <option value="All Customers (Having Push Token)">All Customers (Having Push Token)</option>
                <option value="Credit Users Only">Credit Users Only</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Schedule Mode *</label>
              <select className="form-control" value={scheduleMode} onChange={(e) => setScheduleMode(e.target.value)}>
                <option value="Send Now">Send Now</option>
                <option value="Schedule Later">Schedule Later</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-green"><Send size={14} /> Schedule Notification</button>
        </div>
      </form>
    </div>
  );
}

export function DispatchManagersPage() {
  const [staff, setStaff] = useState([]);
  const navigate = useNavigate();
  useEffect(() => subscribeCollection('staff', setStaff), []);
  const managers = staff.filter((s) => s.role === 'Dispatch Manager');

  const columns = [
    { header: 'Name', accessor: 'name', render: (r) => <strong>{r.name}</strong> },
    { header: 'Email', accessor: 'email' },
    { header: 'Mobile', accessor: 'mobile' },
    {
      header: 'Status',
      render: (r) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={r.status === 'Active'}
            onChange={() => updateRecord('staff', r.id, { status: r.status === 'Active' ? 'Inactive' : 'Active' })}
          />
          <span className="toggle-slider" />
        </label>
      ),
    },
    {
      header: 'Action',
      searchable: false,
      render: (r) => (
        <button className="btn-icon" onClick={() => deleteRecord('staff', r.id)}>
          <Trash2 size={14} color="#dc2626" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Dispatch Managers</h1></div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Dispatch Manager Management</h3>
          <button className="btn btn-primary" onClick={() => navigate('/dispatch-manager/create')}>
            <Plus size={15} /> Add New +
          </button>
        </div>
        <div className="dash-card-body"><DataTable columns={columns} data={managers} /></div>
      </div>
    </div>
  );
}

export function CreateDispatchManagerPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const secAuth = getSecondaryAuth();
      const cred = await createUserWithEmailAndPassword(secAuth, email.trim().toLowerCase(), password);
      await secAuth.signOut();
      await setDoc(doc(db, 'staff', cred.user.uid), {
        uid: cred.user.uid,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
        role: 'Dispatch Manager',
        status: 'Active',
        permissions: ['home', 'orders', 'bigship', 'stock'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      navigate('/dispatch-manager');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Add Dispatch Manager</h1></div>
      <form onSubmit={handleSubmit} className="dash-card">
        <div className="dash-card-body" style={{ maxWidth: 520 }}>
          <div className="form-group"><label className="form-label">Full Name *</label><input className="form-control" value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="form-group"><label className="form-label">Email *</label><input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div className="form-group"><label className="form-label">Mobile *</label><input className="form-control" value={mobile} onChange={(e) => setMobile(e.target.value)} required /></div>
          <div className="form-group"><label className="form-label">Password *</label><input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Submit'}</button>
        </div>
      </form>
    </div>
  );
}

export function DatabaseBackupPage() {
  const [backups, setBackups] = useState([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => subscribeCollection('backups', setBackups), []);

  const createBackup = async () => {
    setCreating(true);
    try {
      const cols = ['users', 'products', 'categories', 'subcategories', 'brands', 'orders', 'staff', 'ledgerEntries'];
      const dump = {};
      for (const c of cols) {
        const snap = await getDocs(collection(db, c));
        dump[c] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      const json = JSON.stringify(dump, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const fileName = `sairam_backup_${new Date().toISOString().slice(0, 10)}.json`;

      await addRecord('backups', {
        fileName,
        size: `${(blob.size / 1024).toFixed(2)} KB`,
        payloadJson: json,
      });
    } finally {
      setCreating(false);
    }
  };

  const downloadBackup = (row) => {
    const blob = new Blob([row.payloadJson || '{}'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = row.fileName || 'backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns = [
    { header: 'FILE NAME', accessor: 'fileName' },
    { header: 'SIZE', accessor: 'size' },
    { header: 'MODIFIED AT', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
    {
      header: 'ACTION',
      searchable: false,
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-green btn-sm" onClick={() => downloadBackup(r)}>
            <Download size={13} /> Download
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => deleteRecord('backups', r.id)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">Database Backups</h1></div>
      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title"><Database size={16} /> Database Backups</h3>
          <button className="btn btn-green" onClick={createBackup} disabled={creating}>
            + {creating ? 'Creating...' : 'Create New Backup'}
          </button>
        </div>
        <div className="dash-card-body"><DataTable columns={columns} data={backups} /></div>
      </div>
    </div>
  );
}

export function WabCrmPage() {
  const [users, setUsers] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [title, setTitle] = useState('');
  const [templateName, setTemplateName] = useState('welcome_sairam_app');

  useEffect(() => {
    const u1 = subscribeCollection('users', setUsers);
    const u2 = subscribeCollection('wabCampaigns', setCampaigns);
    return () => {
      u1();
      u2();
    };
  }, []);

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    await addRecord('wabCampaigns', {
      title: title.trim() || `SaiRam Broadcast - ${new Date().toLocaleDateString()}`,
      targetType: 'All Active Registered Customers',
      format: 'TEMPLATE',
      deliveryTiming: 'Immediate',
      targetLimit: 'All Contacts',
      total: users.length,
      queued: users.length,
      failed: 0,
      status: 'Completed',
      templateName,
    });
    setTitle('');
  };

  const columns = [
    { header: '#', searchable: false, render: (_, i) => i + 1 },
    { header: 'TITLE', accessor: 'title', render: (r) => <strong>{r.title}</strong> },
    { header: 'TARGET CUSTOMER TYPE', accessor: 'targetType' },
    { header: 'FORMAT', accessor: 'format' },
    { header: 'PROGRESS', render: (r) => `${r.queued || 0} / ${r.total || 0}` },
    { header: 'STATUS', render: (r) => <span className="status-pill status-completed">{r.status}</span> },
    { header: 'DATE (IST)', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
  ];

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">WhatsApp CRM (WAB) Message Broadcast &amp; Audience</h1></div>
      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">TOTAL REGISTERED CUSTOMERS</div><div className="kpi-value">{users.length}</div></div>
        <div className="kpi-card"><div className="kpi-label">VERIFIED CUSTOMERS</div><div className="kpi-value">{users.filter((u) => u.verifyStatus === 'Verified').length}</div></div>
      </div>

      <form onSubmit={handleCreateCampaign} className="dash-card">
        <div className="dash-card-header" style={{ background: '#16a34a', color: '#fff' }}>
          <h3 className="dash-card-title">WhatsApp Broadcast &amp; Campaign Creator</h3>
        </div>
        <div className="dash-card-body">
          <div className="filter-grid">
            <div className="form-group">
              <label className="form-label">Campaign / Broadcast Title</label>
              <input className="form-control" placeholder="SaiRam Broadcast" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Approved Template</label>
              <input className="form-control" value={templateName} onChange={(e) => setTemplateName(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Create WAB CRM Campaign</button>
        </div>
      </form>

      <div className="dash-card">
        <div className="dash-card-header"><h3 className="dash-card-title">WhatsApp Broadcast History</h3></div>
        <div className="dash-card-body"><DataTable columns={columns} data={campaigns} /></div>
      </div>
    </div>
  );
}

export function ComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  useEffect(() => subscribeCollection('complaints', setComplaints), []);

  const columns = [
    { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
    { header: 'Subject', accessor: 'subject', render: (r) => <strong>{r.subject || '-'}</strong> },
    { header: 'Message', accessor: 'message' },
    { header: 'User ID', accessor: 'userId' },
    {
      header: 'Status',
      searchable: false,
      render: (r) => (
        <select
          className="form-control"
          style={{ minWidth: 130, padding: '4px 8px', fontSize: 12 }}
          value={r.status || 'Open'}
          onChange={(e) => updateRecord('complaints', r.id, { status: e.target.value })}
        >
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>
      ),
    },
    { header: 'Created At', searchable: false, render: (r) => formatTimestamp(r.createdAt) },
  ];

  return (
    <div>
      <div className="page-title-row">
        <h1 className="page-title">Customer Complaints</h1>
        <div className="breadcrumb-text">Dashboard / Complaints</div>
      </div>
      <div className="dash-card">
        <div className="dash-card-body">
          <DataTable columns={columns} data={complaints} />
        </div>
      </div>
    </div>
  );
}

export function WabContactImportPage() {
  const [contacts, setContacts] = useState([]);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');

  useEffect(() => subscribeCollection('wabContacts', setContacts), []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await addRecord('wabContacts', { name: name.trim(), mobile: mobile.trim(), status: 'Synced' });
    setName('');
    setMobile('');
  };

  return (
    <div>
      <div className="page-title-row"><h1 className="page-title">WAB Contact Import</h1></div>
      <div className="dash-card">
        <div className="dash-card-header"><h3 className="dash-card-title"><Upload size={16} /> Import WhatsApp Contact</h3></div>
        <div className="dash-card-body">
          <form onSubmit={handleAdd} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <input className="form-control" style={{ maxWidth: 220 }} placeholder="Customer Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <input className="form-control" style={{ maxWidth: 220 }} placeholder="Mobile Number" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
            <button type="submit" className="btn btn-primary">Add Contact</button>
          </form>
          <DataTable
            columns={[
              { header: 'S.No', searchable: false, render: (_, i) => i + 1 },
              { header: 'Name', accessor: 'name' },
              { header: 'Mobile', accessor: 'mobile' },
              { header: 'Status', render: (r) => <span className="status-pill status-completed">{r.status}</span> },
            ]}
            data={contacts}
          />
        </div>
      </div>
    </div>
  );
}
