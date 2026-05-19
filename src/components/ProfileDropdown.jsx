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
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <User size={20} />
                </div>
                <span>{user.name} ({user.role})</span>
                <ChevronDown size={14} />
            </button>

            {isOpen && (
                <div
                    style={{
                        position: 'absolute',
                        top: '100%',
                        right: 0,
                        background: 'white',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        borderRadius: 8,
                        width: 200,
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
