import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Settings, ChevronDown } from 'lucide-react';

const ProfileDropdown = ({ user, onLogout }) => {
    const [isOpen, setIsOpen] = useState(false);
    const navigate = useNavigate();

    return (
        <div className="relative" style={{ position: 'relative' }}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="btn flex-center gap-2"
                style={{ background: 'none', border: 'none' }}
            >
                <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
                    <User size={16} />
                </div>
                <span className="nav-user-name">{user.name}</span>
                <ChevronDown size={14} />
            </button>

            {isOpen && (
                <div
                    style={{
                        position: 'absolute',
                        top: '100%',
                        right: 0,
                        background: 'white',
                        boxShadow: '0 16px 40px rgba(15,23,42,0.12)',
                        borderRadius: 14,
                        border: '1px solid #eef2f7',
                        width: 230,
                        zIndex: 100,
                        marginTop: '0.5rem',
                        overflow: 'hidden'
                    }}
                >
                    <div style={{ padding: '1rem', borderBottom: '1px solid #eee' }}>
                        <strong>{user.name}</strong>
                        <div style={{ fontSize: '0.85rem', color: '#666' }}>{user.email}</div>
                    </div>
                    <button
                        onClick={() => navigate('/settings')}
                        className="btn"
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', borderRadius: 0, textAlign: 'left', background: 'white' }}
                    >
                        <Settings size={16} /> Settings
                    </button>
                    <button
                        onClick={onLogout}
                        className="btn"
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', borderRadius: 0, textAlign: 'left', background: 'white', color: '#dc3545' }}
                    >
                        <LogOut size={16} /> Logout
                    </button>
                </div>
            )}
        </div>
    );
};

export default ProfileDropdown;
