import React, { useState } from 'react';
import DashboardLayout from '../components/DashboardLayout';
import { Save, User, Lock, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Settings = () => {
    const { user } = useAuth();
    const role = user ? user.role : 'student';

    const [formData, setFormData] = useState({
        profilePic: '',
        mobile: '9876543210',
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Validation logic here
        if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
            alert("Passwords do not match!");
            return;
        }
        alert("Settings updated successfully!");
    };

    return (
        <DashboardLayout role={role}>
            <h1 style={{ marginBottom: '2rem' }}>Account Settings</h1>

            <div className="card" style={{ maxWidth: '600px', padding: '2rem' }}>
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    <div>
                        <h3 className="flex-center gap-2" style={{ justifyContent: 'flex-start', marginBottom: '1rem' }}>
                            <User size={20} /> Profile Picture
                        </h3>
                        <input
                            type="text"
                            name="profilePic"
                            value={formData.profilePic}
                            onChange={handleChange}
                            placeholder="Enter Image URL"
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid #ddd', boxSizing: 'border-box' }}
                        />
                    </div>

                    <div>
                        <h3 className="flex-center gap-2" style={{ justifyContent: 'flex-start', marginBottom: '1rem' }}>
                            <Phone size={20} /> Contact Information
                        </h3>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Mobile Number</label>
                        <input
                            type="tel"
                            name="mobile"
                            value={formData.mobile}
                            onChange={handleChange}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid #ddd', boxSizing: 'border-box' }}
                        />
                    </div>

                    <div style={{ borderTop: '1px solid #eee', paddingTop: '1.5rem' }}>
                        <h3 className="flex-center gap-2" style={{ justifyContent: 'flex-start', marginBottom: '1rem' }}>
                            <Lock size={20} /> Change Password
                        </h3>
                        <div style={{ display: 'grid', gap: '1rem' }}>
                            <input
                                type="password"
                                name="currentPassword"
                                value={formData.currentPassword}
                                onChange={handleChange}
                                placeholder="Current Password"
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid #ddd', boxSizing: 'border-box' }}
                            />
                            <input
                                type="password"
                                name="newPassword"
                                value={formData.newPassword}
                                onChange={handleChange}
                                placeholder="New Password"
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid #ddd', boxSizing: 'border-box' }}
                            />
                            <input
                                type="password"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                placeholder="Confirm New Password"
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid #ddd', boxSizing: 'border-box' }}
                            />
                        </div>
                    </div>

                    <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="submit" className="btn btn-primary flex-center gap-2">
                            <Save size={18} /> Save Changes
                        </button>
                    </div>
                </form>
            </div>


        </DashboardLayout>
    );
};

export default Settings;
