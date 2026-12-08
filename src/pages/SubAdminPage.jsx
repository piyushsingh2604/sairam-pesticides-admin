import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Edit2, Plus, Trash2, Upload } from 'lucide-react';
import DataTable from '../components/DataTable';
import { ALL_SCREENS, ALL_SCREEN_KEYS } from '../constants/screens';
import { db, getSecondaryAuth } from '../firebase/config';
import {
  deleteRecord,
  subscribeCollection,
  updateRecord,
  uploadImageFile,
} from '../firebase/firestoreService';

export function SubAdminListPage() {
  const [staffList, setStaffList] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    return subscribeCollection('staff', setStaffList);
  }, []);

  const toggleStatus = async (row) => {
    const next = row.status === 'Active' ? 'Inactive' : 'Active';
    await updateRecord('staff', row.id, { status: next });
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete staff "${row.name}"?`)) return;
    await deleteRecord('staff', row.id);
  };

  const columns = [
    {
      header: 'Image',
      searchable: false,
      render: (row) => (
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: '50%',
            background: '#0f172a',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            fontWeight: 700,
          }}
        >
          {row.imageUrl ? (
            <img src={row.imageUrl} alt={row.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            (row.name || 'S')[0].toUpperCase()
          )}
        </div>
      ),
    },
    { header: 'Name', accessor: 'name', render: (r) => <span style={{ fontWeight: 600 }}>{r.name}</span> },
    { header: 'Email', accessor: 'email' },
    { header: 'Role', accessor: 'role', render: (r) => <span className="status-pill status-info">{r.role || 'Sub-Admin'}</span> },
    {
      header: 'Status',
      render: (row) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={row.status === 'Active'}
            onChange={() => toggleStatus(row)}
          />
          <span className="toggle-slider" />
        </label>
      ),
    },
    {
      header: 'Permissions',
      searchable: false,
      render: (row) => {
        const perms = row.permissions || [];
        const labels = perms
          .slice(0, 3)
          .map((k) => ALL_SCREENS.find((s) => s.key === k)?.sidebarLabel || k);
        return (
          <span style={{ fontSize: 12, color: '#334155' }}>
            {labels.join(', ')}
            {perms.length > 3 ? ` +${perms.length - 3} more` : ''}
          </span>
        );
      },
    },
    {
      header: 'Action',
      searchable: false,
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className="btn-icon"
            title="Edit Staff"
            onClick={() => navigate(`/subadmin/edit/${row.id}`)}
          >
            <Edit2 size={14} color="#17467d" />
          </button>
          <button
            className="btn-icon"
            title="Delete Staff"
            onClick={() => handleDelete(row)}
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
        <h1 className="page-title">Sub Admin &amp; Staff</h1>
        <div className="breadcrumb-text">Dashboard / SubAdmin</div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h3 className="dash-card-title">Sub Admin / Staff Management</h3>
          <button className="btn btn-primary" onClick={() => navigate('/subadmin/create')}>
            <Plus size={15} /> Add Staff
          </button>
        </div>
        <div className="dash-card-body">
          <DataTable columns={columns} data={staffList} searchPlaceholder="Search staff..." />
        </div>
      </div>
    </div>
  );
}

export function SubAdminFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Sub-Admin');
  const [status, setStatus] = useState('Active');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [permissions, setPermissions] = useState(['home']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    getDoc(doc(db, 'staff', id)).then((snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setName(d.name || '');
        setEmail(d.email || '');
        setMobile(d.mobile || '');
        setRole(d.role || 'Sub-Admin');
        setStatus(d.status || 'Active');
        setImageUrl(d.imageUrl || '');
        setPermissions(Array.isArray(d.permissions) ? d.permissions : []);
      }
    });
  }, [id, isEdit]);

  const togglePermission = (key) => {
    setPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !mobile.trim()) {
      setError('Name, Email, and Mobile are required.');
      return;
    }
    if (!isEdit && (!password || password.length < 6)) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSaving(true);
    try {
      let finalImageUrl = imageUrl;
      if (imageFile) {
        finalImageUrl = await uploadImageFile(imageFile, 'staff');
      }

      if (isEdit) {
        await updateRecord('staff', id, {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          mobile: mobile.trim(),
          role,
          status,
          imageUrl: finalImageUrl,
          permissions,
        });
      } else {
        const secAuth = getSecondaryAuth();
        const cred = await createUserWithEmailAndPassword(
          secAuth,
          email.trim().toLowerCase(),
          password
        );
        await secAuth.signOut();

        await setDoc(doc(db, 'staff', cred.user.uid), {
          uid: cred.user.uid,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          mobile: mobile.trim(),
          role,
          status,
          imageUrl: finalImageUrl,
          permissions,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      navigate('/subadmin');
    } catch (err) {
      setError(err.message || 'Failed to save staff member');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-title-row">
        <h1 className="page-title">{isEdit ? 'Edit Staff / Sub-Admin' : 'Add Staff'}</h1>
        <div className="breadcrumb-text">Dashboard / SubAdmin / {isEdit ? 'Edit' : 'Add Staff'}</div>
      </div>

      <form onSubmit={handleSubmit} className="dash-card">
        <div className="dash-card-body">
          {error && (
            <div
              style={{
                background: '#fee2e2',
                color: '#b91c1c',
                padding: '10px 14px',
                borderRadius: 8,
                marginBottom: 16,
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: 28,
            }}
          >
            {/* Left Column: Staff Details */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 20 }}>
                <div
                  style={{
                    width: 82,
                    height: 82,
                    borderRadius: '50%',
                    background: '#0f172a',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 28,
                    fontWeight: 700,
                    overflow: 'hidden',
                  }}
                >
                  {imageFile ? (
                    <img
                      src={URL.createObjectURL(imageFile)}
                      alt="Preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : imageUrl ? (
                    <img src={imageUrl} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    (name || 'S')[0].toUpperCase()
                  )}
                </div>
                <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
                  <Upload size={15} /> Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter staff name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="staff@sairampesticides.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isEdit}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">
                    {isEdit ? 'New Password (optional)' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder={isEdit ? 'Leave blank to keep' : 'Min 6 characters'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required={!isEdit}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Mobile *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="10-digit mobile"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    className="form-control"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Sub-Admin">Sub-Admin</option>
                    <option value="Staff">Staff</option>
                    <option value="Dispatch Manager">Dispatch Manager</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Update Status</label>
                  <select
                    className="form-control"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Right Column: Screen Permissions Table */}
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 13.5 }}>
                  Screen Permissions ({permissions.length}/{ALL_SCREENS.length} selected)
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    onClick={() => setPermissions(ALL_SCREEN_KEYS)}
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    className="btn btn-light btn-sm"
                    onClick={() => setPermissions([])}
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div
                className="table-responsive"
                style={{ maxHeight: 460, overflowY: 'auto' }}
              >
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 65 }}>S.NO</th>
                      <th>SCREEN NAME</th>
                      <th style={{ width: 110, textAlign: 'center' }}>PERMISSIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ALL_SCREENS.map((scr, idx) => (
                      <tr
                        key={scr.key}
                        onClick={() => togglePermission(scr.key)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>{idx + 1}</td>
                        <td style={{ fontWeight: 600 }}>{scr.label.toUpperCase()}</td>
                        <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            style={{ width: 16, height: 16, cursor: 'pointer' }}
                            checked={permissions.includes(scr.key)}
                            onChange={() => togglePermission(scr.key)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
              marginTop: 20,
              paddingTop: 16,
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <button
              type="button"
              className="btn btn-light"
              onClick={() => navigate('/subadmin')}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ minWidth: 160 }}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Submit'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
