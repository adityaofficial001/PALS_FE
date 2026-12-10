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

                <main className={`dash-main${isSidebarOpen ? '' : ' is-collapsed'}`}>
                    {children}
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;
