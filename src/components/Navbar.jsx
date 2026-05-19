import React, { useState } from 'react';
import { Menu, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ProfileDropdown from './ProfileDropdown';
import { getNotifications } from '../services/mockDataService';
import { useAuth } from '../context/AuthContext';

const ROLE_BADGE = {
  admin: { label: 'Admin', bg: '#ede9fe', color: '#7c3aed' },
  coordinator: { label: 'Coordinator', bg: '#ccfbf1', color: '#0f766e' },
  faculty: { label: 'Faculty', bg: '#dbeafe', color: '#1d4ed8' },
  student: { label: 'Student', bg: '#fce7f3', color: '#be185d' },
};

const Navbar = ({ toggleSidebar }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const notifications = getNotifications();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const unreadCount = notifications.filter(n => !n.read).length;
  const role = (user?.role || '').toLowerCase();
  const badge = ROLE_BADGE[role] || {};

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar" style={{ borderBottom: '1px solid #f0f4f8' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button
          onClick={toggleSidebar}
          className="btn"
          style={{ background: 'none', padding: '0.5rem', display: 'flex' }}
        >
          <Menu size={22} color="#6366f1" />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 800, fontSize: '1rem'
          }}>P</div>
          <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#1e293b', letterSpacing: '-0.02em' }}>PALS</span>
          {badge.label && (
            <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700, background: badge.bg, color: badge.color, marginLeft: 4 }}>
              {badge.label}
            </span>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        {/* Notification Bell */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', position: 'relative', padding: 4, borderRadius: 8, display: 'flex' }}
          >
            <Bell size={20} color="#64748b" />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: 0, right: 0,
                background: '#ef4444', color: 'white',
                borderRadius: '50%', width: 15, height: 15,
                fontSize: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700
              }}>{unreadCount}</span>
            )}
          </button>
          {showNotifications && (
            <div style={{
              position: 'absolute', top: '110%', right: 0,
              width: 300, background: 'white',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              borderRadius: 12, padding: '0.75rem',
              zIndex: 1000, border: '1px solid #f1f5f9'
            }}>
              <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem', fontWeight: 700, color: '#1e293b' }}>Notifications</h4>
              <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                {notifications.map(n => (
                  <div key={n.id} style={{
                    padding: '0.65rem 0.5rem', borderBottom: '1px solid #f8fafc',
                    background: n.read ? 'transparent' : '#f0f9ff', borderRadius: 6
                  }}>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: '#334155' }}>{n.text}</p>
                    <small style={{ color: '#94a3b8', fontSize: '0.72rem' }}>{n.time}</small>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {user && <ProfileDropdown user={user} onLogout={handleLogout} />}
      </div>
    </nav>
  );
};

export default Navbar;
