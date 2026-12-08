import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { Bell, LogOut, Menu, User, X } from 'lucide-react';
import { ALL_SCREENS, SCREEN_SECTIONS } from '../constants/screens';
import { useAuth } from '../context/AuthContext';
import { subscribeCollection } from '../firebase/firestoreService';

export default function Layout() {
  const { staffProfile, hasPermission, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);

  useEffect(() => {
    if (!hasPermission('orders')) return;
    const unsub = subscribeCollection('orders', (orders) => {
      const pending = orders.filter(
        (o) => (o.orderStatus || '').toUpperCase() === 'PENDING'
      ).length;
      setPendingOrdersCount(pending);
    });
    return () => unsub();
  }, [staffProfile]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = (staffProfile?.name || 'SR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="app-shell">
      {/* Top Header */}
      <header className="main-header">
        <div
          className="logo-block"
          onClick={() => {
            if (hasPermission('home')) navigate('/home');
          }}
        >
          <svg width="26" height="26" viewBox="0 0 36 36" fill="none">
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
          <span>SaiRam</span>
        </div>

        <div className="navbar-bar">
          <button
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle Menu"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <div className="header-right">
            {hasPermission('notifications') && (
              <button
                className="bell-btn"
                onClick={() => navigate('/notification')}
                title="Notifications"
              >
                <Bell size={19} />
                {pendingOrdersCount > 0 && <span className="bell-dot" />}
              </button>
            )}

            <div style={{ position: 'relative' }}>
              <button
                className="user-menu-trigger"
                onClick={() => setUserMenuOpen((v) => !v)}
              >
                <div className="user-avatar-circle">
                  {staffProfile?.imageUrl ? (
                    <img src={staffProfile.imageUrl} alt={staffProfile.name} />
                  ) : (
                    initials
                  )}
                </div>
                <span style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {staffProfile?.name || 'Admin'}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    background: '#edf4ff',
                    color: '#17467d',
                    padding: '2px 6px',
                    borderRadius: 6,
                    fontWeight: 700,
                  }}
                >
                  {staffProfile?.role || 'Staff'}
                </span>
              </button>

              {userMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '110%',
                    width: 210,
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
                    padding: 8,
                    zIndex: 1200,
                  }}
                >
                  <div style={{ padding: '8px 10px', borderBottom: '1px solid #f1f5f9' }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{staffProfile?.name}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{staffProfile?.email}</div>
                  </div>
                  <button
                    onClick={handleLogout}
                    style={{
                      width: '100%',
                      marginTop: 6,
                      padding: '8px 10px',
                      border: 'none',
                      background: '#fee2e2',
                      color: '#b91c1c',
                      borderRadius: 6,
                      fontWeight: 600,
                      fontSize: 12.5,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                    }}
                  >
                    <LogOut size={15} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Left Sidebar - Strictly filtered by user permissions */}
      <aside className={`main-sidebar ${sidebarOpen ? 'open' : ''}`}>
        {SCREEN_SECTIONS.map((section) => {
          const permittedItems = ALL_SCREENS.filter(
            (s) => s.section === section.id && hasPermission(s.key)
          );
          if (permittedItems.length === 0) return null;

          return (
            <div key={section.id}>
              {section.label && (
                <div className="sidebar-section-header">{section.label}</div>
              )}
              {permittedItems.map((screen) => {
                const IconComp = Icons[screen.icon] || User;
                return (
                  <NavLink
                    key={screen.key}
                    to={screen.path}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `sidebar-item ${isActive ? 'active' : ''}`
                    }
                  >
                    <div className="sidebar-item-left">
                      <IconComp size={15} strokeWidth={2} />
                      <span>{screen.sidebarLabel}</span>
                    </div>
                    {screen.showPendingBadge && pendingOrdersCount > 0 && (
                      <span className="sidebar-badge-danger">{pendingOrdersCount}</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </aside>

      {/* Main Content */}
      <div className="content-wrapper">
        <main className="page-content">
          <Outlet />
        </main>
        <footer className="main-footer">
          <span>Copyright © 2026 SaiRam Pesticides. All rights reserved.</span>
          <span>SaiRam Pesticides Admin Portal</span>
        </footer>
      </div>
    </div>
  );
}
