import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, authError } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/home');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #004b32 0%, #17467d 60%, #0d9388 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          background: '#ffffff',
          borderRadius: 16,
          boxShadow: '0 22px 50px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            background: '#004b32',
            padding: '24px 28px',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
            <circle
              cx="18"
              cy="18"
              r="14"
              stroke="#84cc16"
              strokeWidth="3.2"
              strokeDasharray="6 4"
            />
            <circle cx="18" cy="18" r="5" fill="#84cc16" />
          </svg>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.5px' }}>
              SaiRam Pesticides
            </div>
            <div style={{ fontSize: 12, color: '#bbf7d0' }}>
              Admin &amp; Sub-Admin Command Center
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '24px 28px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: '#e6f4ea',
              color: '#004b32',
              padding: '10px 12px',
              borderRadius: 10,
              fontWeight: 700,
              fontSize: 13.5,
              marginBottom: 18,
            }}
          >
            <ShieldCheck size={16} /> Admin &amp; Staff Sign In
          </div>

          {(error || authError) && (
            <div
              style={{
                background: '#fee2e2',
                color: '#b91c1c',
                padding: '10px 12px',
                borderRadius: 8,
                fontSize: 12.5,
                marginBottom: 14,
                fontWeight: 600,
              }}
            >
              {error || authError}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">User ID *</label>
            <div style={{ position: 'relative' }}>
              <User
                size={15}
                style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }}
              />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: 32 }}
                placeholder="e.g. sairam_admin"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password *</label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={15}
                style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }}
              />
              <input
                type="password"
                className="form-control"
                style={{ paddingLeft: 32 }}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-emerald"
            style={{ width: '100%', padding: '10px 16px', marginTop: 8, fontSize: 14 }}
            disabled={submitting}
          >
            {submitting ? 'Please wait...' : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
