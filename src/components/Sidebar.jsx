import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, BookOpen, Award, FileText, Home, Users,
  ShieldCheck, Settings2, ClipboardList, Package, Building2,
  UserCog, GraduationCap, LogOut, UserCheck, MessageSquare
} from 'lucide-react';

const MENUS = {
  student: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/student-dashboard', id: 'dashboard' },
    { icon: BookOpen, label: 'Courses', path: '/student-dashboard?tab=courses', id: 'courses' },
    { icon: FileText, label: 'Assessments', path: '/student-dashboard?tab=tests', id: 'tests' },
    { icon: MessageSquare, label: 'Community', path: '/student-dashboard?tab=community', id: 'community' },
  ],
  faculty: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/faculty-dashboard', id: 'dashboard' },
    { icon: BookOpen, label: 'Courses', path: '/faculty-dashboard?tab=courses', id: 'courses' },
    { icon: MessageSquare, label: 'Community', path: '/faculty-dashboard?tab=community', id: 'community' },
  ],
  admin: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard', id: 'dashboard' },
    { icon: UserCog, label: 'User Management', path: '/admin/dashboard?tab=users', id: 'users' },
    { icon: BookOpen, label: 'Course Approvals', path: '/admin/dashboard?tab=courses', id: 'courses' },
    { icon: UserCheck, label: 'Requests', path: '/admin/dashboard?tab=requests', id: 'requests' },
    { icon: MessageSquare, label: 'Community', path: '/admin/dashboard?tab=community', id: 'community' },
  ],
  coordinator: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/coordinator/dashboard', id: 'dashboard' },
    { icon: GraduationCap, label: 'Programs & Batches', path: '/coordinator/dashboard?tab=programs', id: 'programs' },
    { icon: Users, label: 'Student Mapping', path: '/coordinator/dashboard?tab=mapping', id: 'mapping' },
    { icon: Building2, label: 'Hostel Mgmt', path: '/coordinator/dashboard?tab=hostel', id: 'hostel' },
    { icon: Package, label: 'Inventory', path: '/coordinator/dashboard?tab=inventory', id: 'inventory' },
  ],
};

const ROLE_COLORS = {
  admin: { accent: '#6366f1', light: '#eef2ff', badge: '#6366f1' },
  coordinator: { accent: '#0ea5e9', light: '#e0f2fe', badge: '#0ea5e9' },
  faculty: { accent: '#10b981', light: '#ecfdf5', badge: '#10b981' },
  student: { accent: '#f59e0b', light: '#fffbeb', badge: '#f59e0b' },
};

const ROLE_LABELS = {
  admin: 'Admin · Dean',
  coordinator: 'Coordinator',
  faculty: 'Faculty',
  student: 'Student',
};

const Sidebar = ({ isOpen, activeTab }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const role = (user?.role || 'student').toLowerCase();
  const menuItems = MENUS[role] || MENUS.student;
  const colors = ROLE_COLORS[role] || ROLE_COLORS.student;

  const handleNav = (path) => navigate(path);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{
      position: 'fixed',
      left: 0, top: 60, bottom: 0,
      width: 240,
      background: '#fff',
      borderRight: '1px solid #f0f0f0',
      transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
      transition: 'transform 0.3s ease-in-out',
      zIndex: 900,
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '2px 0 12px rgba(0,0,0,0.04)',
    }}>
      {/* Role Badge */}
      <div style={{
        margin: '1rem 0.75rem 0.5rem',
        padding: '0.6rem 0.75rem',
        background: colors.light,
        borderRadius: 10,
        display: 'flex', alignItems: 'center', gap: 8
      }}>
        <div style={{
          width: 8, height: 8, borderRadius: '50%',
          background: colors.accent, flexShrink: 0
        }} />
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: colors.accent }}>
            {ROLE_LABELS[role]}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#6b7280' }}>
            {user?.name || 'Guest'}
          </div>
        </div>
      </div>

      {/* Nav items */}
      <nav style={{ flex: 1, padding: '0.5rem 0.75rem', overflowY: 'auto' }}>
        {menuItems.map((item) => {
          const isActive = activeTab
            ? activeTab === item.id
            : (location.search === `?tab=${item.id}` ||
               (item.id === 'dashboard' && (!location.search || location.search === '')));

          return (
            <div
              key={item.id}
              onClick={() => handleNav(item.path)}
              className="sidebar-item"
              style={{
                padding: '0.7rem 0.9rem',
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '0.75rem',
                borderRadius: 9, marginBottom: 4,
                transition: 'all 0.18s',
                background: isActive ? colors.light : 'transparent',
                color: isActive ? colors.accent : '#4b5563',
                fontWeight: isActive ? 600 : 500,
                fontSize: '0.875rem',
              }}
            >
              <item.icon size={18} color={isActive ? colors.accent : '#9ca3af'} />
              <span>{item.label}</span>
              {isActive && (
                <div style={{
                  marginLeft: 'auto', width: 4, height: 20,
                  borderRadius: 2, background: colors.accent
                }} />
              )}
            </div>
          );
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding: '0.75rem', borderTop: '1px solid #f0f0f0' }}>
        <div
          onClick={handleLogout}
          style={{
            padding: '0.7rem 0.9rem', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '0.75rem',
            borderRadius: 9, color: '#ef4444', fontSize: '0.875rem',
            fontWeight: 500, transition: 'all 0.18s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <LogOut size={18} color="#ef4444" />
          <span>Sign Out</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
