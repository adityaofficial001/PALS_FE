import React, { useState } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const DashboardLayout = ({ children, role, activeTab, onTabChange }) => {
    const [isSidebarOpen, setSidebarOpen] = useState(true);

    const toggleSidebar = () => setSidebarOpen(!isSidebarOpen);

    // Wrapper for onTabChange to also potentially close sidebar on mobile if we added mobile logic
    const handleTabChange = (tabId) => {
        if (onTabChange) onTabChange(tabId);
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            {/* Pass toggle function to Navbar to control sidebar */}
            <Navbar toggleSidebar={toggleSidebar} />

            <div style={{ display: 'flex', flex: 1 }}>
                <Sidebar
                    isOpen={isSidebarOpen}
                    toggle={handleTabChange}
                    role={role}
                    activeTab={activeTab}
                />

                <main
                    style={{
                        flex: 1,
                        padding: '2rem',
                        marginLeft: isSidebarOpen ? 250 : 0,
                        transition: 'margin-left 0.3s ease-in-out',
                        backgroundColor: '#f8f9fa'
                    }}
                >
                    {children}
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;
