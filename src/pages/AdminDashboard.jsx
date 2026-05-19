import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import { ToastContainer, useToast } from '../components/Toast';
import { Users, BookOpen, TrendingUp, ShieldCheck, CheckCircle, XCircle, UserX, UserCheck, Loader2, Eye, RotateCcw, ChevronDown, ChevronUp, Image as ImageIcon, Building2, MessageSquare, Plus, Edit3, Trash2 } from 'lucide-react';
import { getAllUsers, updateUserStatus, deleteUser, getAdminCourses, getCourseRequests, updateCourseStatus, getAuditLogs, getStudentRequests, updateStudentRequestStatus, getAllCommunityPosts, createCommunityPost, updateCommunityPost, deleteCommunityPost, BASE_URL } from '../services/api';
import { useAuth } from '../context/AuthContext';



const TABS = ['dashboard', 'users', 'courses', 'requests', 'community'];

const Badge = ({ children, type }) => {
  const map = {
    Active: ['#dcfce7', '#16a34a'], Inactive: ['#fee2e2', '#dc2626'],
    Faculty: ['#dbeafe', '#1d4ed8'], Student: ['#fce7f3', '#be185d'],
    Coordinator: ['#ccfbf1', '#0f766e'], Draft: ['#fef9c3', '#854d0e'],
    APPROVE: ['#dcfce7', '#16a34a'], PENDING: ['#fef3c7', '#d97706'], REJECTED: ['#fee2e2', '#dc2626'], REJECT: ['#fee2e2', '#dc2626'],
    info: ['#eff6ff', '#1d4ed8'], success: ['#f0fdf4', '#16a34a'],
    warning: ['#fffbeb', '#92400e'],
  };
  const key = children || type;
  const [bg, color] = map[key] || ['#f1f5f9', '#475569'];
  return <span style={{ padding: '2px 10px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 600, background: bg, color, display: 'inline-block' }}>{children}</span>;
};

const StatCard = ({ icon: Icon, label, value, color, bg }) => (
  <div style={{ background: '#fff', borderRadius: 14, padding: '1.4rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
    <div style={{ width: 46, height: 46, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={22} color={color} />
    </div>
    <div>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1e293b', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 3 }}>{label}</div>
    </div>
  </div>
);

const AdminDashboard = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { toasts, addToast, removeToast } = useToast();
  const getTab = () => new URLSearchParams(location.search).get('tab') || 'dashboard';
  const [activeTab, setActiveTab] = useState(getTab);
  const [users, setUsers] = useState([]);
  const [pendingCourses, setPendingCourses] = useState([]);

  const [audits, setAudits] = useState([]);
  const [studentRequests, setStudentRequests] = useState([]);
  const [loadingKey, setLoadingKey] = useState(null);
  const [isTableLoading, setIsTableLoading] = useState(false);
  const [actionHistory, setActionHistory] = useState([]);
  const [expandedCourse, setExpandedCourse] = useState(null);

  // Community States
  const [communityPosts, setCommunityPosts] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [postTitle, setPostTitle] = useState('');
  const [postDesc, setPostDesc] = useState('');
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);

  useEffect(() => { setActiveTab(getTab()); }, [location.search]);

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    } else if (activeTab === 'courses') {
      fetchPendingCourses();
    } else if (activeTab === 'requests') {
      fetchStudentRequests();
    } else if (activeTab === 'community') {
      fetchCommunityPosts();
    } else if (activeTab === 'dashboard') {
      fetchUsers();
      fetchPendingCourses();
    }
  }, [activeTab]);

  const fetchCommunityPosts = async () => {
    setIsTableLoading(true);
    try {
      const res = await getAllCommunityPosts();
      const data = res?.data?.data || res?.data || res || [];
      setCommunityPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      addToast('Failed to load community posts: ' + err.message, 'error');
    } finally {
      setIsTableLoading(false);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!postTitle.trim() || !postDesc.trim()) return;
    setIsSubmittingPost(true);
    try {
      await createCommunityPost({ title: postTitle, description: postDesc });
      addToast('Community post created successfully!', 'success');
      setShowCreateModal(false);
      setPostTitle('');
      setPostDesc('');
      fetchCommunityPosts();
    } catch (err) {
      addToast('Failed to create post: ' + err.message, 'error');
    } finally {
      setIsSubmittingPost(false);
    }
  };

  const handleEditPost = async (e) => {
    e.preventDefault();
    if (!editingPost) return;
    if (!postTitle.trim() || !postDesc.trim()) return;
    setIsSubmittingPost(true);
    try {
      await updateCommunityPost(editingPost._id || editingPost.id, { title: postTitle, description: postDesc });
      addToast('Community post updated successfully!', 'success');
      setShowEditModal(false);
      setEditingPost(null);
      setPostTitle('');
      setPostDesc('');
      fetchCommunityPosts();
    } catch (err) {
      addToast('Failed to update post: ' + err.message, 'error');
    } finally {
      setIsSubmittingPost(false);
    }
  };

  const openEditModal = (post) => {
    setEditingPost(post);
    setPostTitle(post.title);
    setPostDesc(post.description);
    setShowEditModal(true);
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this community post?')) return;
    setLoadingKey(`del-${postId}`);
    try {
      await deleteCommunityPost(postId);
      addToast('Community post deleted successfully!', 'success');
      fetchCommunityPosts();
    } catch (err) {
      addToast('Failed to delete post: ' + err.message, 'error');
    } finally {
      setLoadingKey(null);
    }
  };

  const fetchAudits = async () => {
    try {
      const data = await getAuditLogs();
      setAudits(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPendingCourses = async () => {
    setIsTableLoading(true);
    try {
      const res = await getCourseRequests();
      const data = res?.data || res;
      if (Array.isArray(data)) {
        setPendingCourses(data);
      }
    } catch (err) {
      addToast('Failed to load approval requests: ' + err.message, 'error');
    } finally {
      setIsTableLoading(false);
    }
  };

  const fetchStudentRequests = async () => {
    setIsTableLoading(true);
    try {
      const res = await getStudentRequests();
      const data = res?.data || res;
      if (Array.isArray(data)) {
        setStudentRequests(data);
      }
    } catch (err) {
      addToast('Failed to load student requests: ' + err.message, 'error');
    } finally {
      setIsTableLoading(false);
    }
  };



  const fetchUsers = async () => {
    try {
      const res = await getAllUsers();
      const usersData = res?.data || res;
      if (Array.isArray(usersData)) {
        setUsers(usersData);
      }
    } catch (err) {
      addToast('Failed to load users: ' + err.message, 'error');
    }
  };

  const goTab = (t) => navigate(`/admin/dashboard${t === 'dashboard' ? '' : `?tab=${t}`}`);

  const withDelay = (key, fn) => {
    setLoadingKey(key);
    setTimeout(() => { fn(); setLoadingKey(null); }, 600);
  };

  const handleApproveUser = async (id) => {
    setLoadingKey(`u${id}`);
    try {
      await updateUserStatus(id, 'APPROVE');
      // Optimistic local state update — no page refresh needed
      setUsers(prev => prev.map(u => (u._id === id || u.id === id) ? { ...u, status: 'APPROVE' } : u));
      addToast('User status updated to APPROVE successfully', 'success');
    } catch (err) {
      addToast('Failed to approve user: ' + err.message, 'error');
    } finally {
      setLoadingKey(null);
    }
  };

  const handleRejectUser = async (id) => {
    setLoadingKey(`u${id}`);
    try {
      await updateUserStatus(id, 'REJECTED');
      // Optimistic local state update — no page refresh needed
      setUsers(prev => prev.map(u => (u._id === id || u.id === id) ? { ...u, status: 'REJECTED' } : u));
      addToast('User status updated to REJECTED successfully', 'info');
    } catch (err) {
      addToast('Failed to reject user: ' + err.message, 'error');
    } finally {
      setLoadingKey(null);
    }
  };

  const handleStudentRequest = async (id, action) => {
    setLoadingKey(`sr${id}`);
    try {
      // Try 'REJECTED' or 'REJECT' depending on backend schema
      const payloadStatus = action === 'approve' ? 'APPROVE' : 'REJECTED';
      console.log("Sending payload to backend:", { status: payloadStatus });

      await updateStudentRequestStatus(id, payloadStatus);
      addToast(`Student request ${action === 'approve' ? 'Approved' : 'Rejected'} successfully`, action === 'approve' ? 'success' : 'error');
      fetchStudentRequests();
    } catch (err) {
      // This console log will read the exact error validation string from the server!
      console.error("Server validation details:", err);
      addToast(err.message || "Status validation failed.", "error");
    } finally {
      setLoadingKey(null);
    }
  };


  const handleCourse = async (id, action) => {
    const c = pendingCourses.find(x => x.id === id) || pendingCourses.find(x => x._id === id);
    setLoadingKey(`c${id}${action}`);
    try {
      await updateCourseStatus(id, action === 'approve' ? 'APPROVE' : 'REJECTED');
      setPendingCourses(p => p.filter(x => (x.id || x._id) !== id));
      setActionHistory([...actionHistory, { course: c, action }]);
      addToast(`"${c.title}" ${action === 'approve' ? 'Approved' : 'Rejected'} successfully`, action === 'approve' ? 'success' : 'error');
      fetchPendingCourses(); // Re-trigger fetch for sync
    } catch (err) {
      addToast(`Failed to ${action} course: ` + err.message, 'error');
    } finally {
      setLoadingKey(null);
    }
  };

  const handleUndo = async () => {
    const last = actionHistory[actionHistory.length - 1];
    if (!last) return;

    setLoadingKey('undo');
    try {
      await updateCourseStatus(last.course.id || last.course._id, 'PENDING');
      setPendingCourses([...pendingCourses, last.course]);
      setActionHistory(actionHistory.slice(0, -1));
      addToast(`Undid action for "${last.course.title}"`, 'info');
    } catch (err) {
      addToast(`Failed to undo action: ` + err.message, 'error');
    } finally {
      setLoadingKey(null);
    }
  };

  const thStyle = { padding: '0.8rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' };
  const tdStyle = { padding: '0.8rem 1rem', fontSize: '0.875rem', color: '#475569', borderTop: '1px solid #f1f5f9' };

  return (
    <DashboardLayout role="admin" activeTab={activeTab}>
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Tab Bar */}
      <div style={{ display: 'flex', gap: 4, marginBottom: '1.75rem', background: '#fff', padding: '0.4rem', borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', width: 'fit-content' }}>
        {TABS.map(t => (
          <button key={t} onClick={() => goTab(t)} style={{
            padding: '0.5rem 1.1rem', borderRadius: 9, border: 'none', cursor: 'pointer',
            fontSize: '0.85rem', fontWeight: 600, transition: 'all 0.2s',
            background: activeTab === t ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'transparent',
            color: activeTab === t ? '#fff' : '#64748b',
            boxShadow: activeTab === t ? '0 2px 8px rgba(99,102,241,0.4)' : 'none',
            textTransform: 'capitalize'
          }}>{t === 'dashboard' ? 'Overview' : t.replace('courses', 'Course Approvals').replace('audit', 'Audit Logs').replace('users', 'Users').replace('requests', 'Requests')}</button>
        ))}
      </div>

      {/* ── DASHBOARD OVERVIEW ── */}
      {activeTab === 'dashboard' && <>
        <div style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 700, color: '#1e293b' }}>Admin Dashboard</h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.875rem' }}>Welcome, {user?.name || 'Administrator'} · System Admin</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <StatCard icon={Users} label="Total Users" value={users.length} color="#6366f1" bg="#eef2ff" />
          <StatCard icon={TrendingUp} label="Active Students" value={users.filter(u => u.role === 'Student').length} color="#10b981" bg="#ecfdf5" />
          <StatCard icon={BookOpen} label="Pending Approvals" value={pendingCourses.length} color="#f59e0b" bg="#fffbeb" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div style={{ background: '#fff', borderRadius: 14, padding: '1.25rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <h3 style={{ margin: '0 0 1rem', fontSize: '0.95rem', fontWeight: 700 }}>Pending Approvals</h3>
            {!Array.isArray(pendingCourses) ? null : pendingCourses.length === 0 ? <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>No pending requests</p>
              : pendingCourses.map(c => (
                <div key={c._id || c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{c.title}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{c.instructor} · {c.code}</div>
                  </div>
                  <button onClick={() => goTab('courses')} style={{ fontSize: '0.75rem', color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer' }}>Review →</button>
                </div>
              ))}
          </div>
          <div style={{ background: '#fff', borderRadius: 14, padding: '1.25rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <h3 style={{ margin: '0 0 1rem', fontSize: '0.95rem', fontWeight: 700 }}>Recent Audit Events</h3>
            {audits.slice(0, 4).map(a => (
              <div key={a.id || a._id} style={{ display: 'flex', gap: 10, padding: '0.4rem 0', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', marginTop: 5, flexShrink: 0, background: a.level === 'warning' ? '#f59e0b' : a.level === 'success' ? '#10b981' : '#6366f1' }} />
                <div>
                  <div style={{ fontSize: '0.8rem', color: '#1e293b' }}>{a.action}</div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{a.user} · {a.time || new Date(a.createdAt).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </>}

      {/* ── USER MANAGEMENT ── */}
      {activeTab === 'users' && <>
        <h2 style={{ margin: '0 0 1.5rem', fontSize: '1.25rem', fontWeight: 700, color: '#1e293b' }}>User Management</h2>
        <div style={{ background: '#fff', borderRadius: 14, boxShadow: '0 2px 12px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ background: '#f8fafc' }}>
              {['Name', 'Email', 'Role', 'Number', 'Academic Year', 'Status', 'Action'].map(h => <th key={h} style={thStyle}>{h}</th>)}
            </tr></thead>
            <tbody>{(users || []).map(u => (
              <tr key={u._id || u.id}>
                <td style={tdStyle}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '0.8rem', fontWeight: 700 }}>{u.name?.[0] || 'U'}</div>
                    <strong style={{ color: '#1e293b' }}>{u.name}</strong>
                  </div>
                </td>
                <td style={tdStyle}>{u.email}</td>
                <td style={tdStyle}><Badge>{u.role}</Badge></td>
                <td style={tdStyle}>{u.number || '-'}</td>
                <td style={tdStyle}>{u.academicYear || '-'}</td>
                <td style={tdStyle}><Badge>{u.status}</Badge></td>
                <td style={tdStyle}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {u.status !== 'APPROVE' && (
                      <button onClick={() => handleApproveUser(u._id || u.id)} disabled={!!loadingKey}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, background: '#dcfce7', color: '#16a34a' }}>
                        {loadingKey === `u${u._id || u.id}` ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <UserCheck size={13} />}
                        Approve
                      </button>
                    )}
                    {u.status !== 'REJECTED' && (
                      <button onClick={() => handleRejectUser(u._id || u.id)} disabled={!!loadingKey}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, background: '#fee2e2', color: '#dc2626' }}>
                        {loadingKey === `u${u._id || u.id}` ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <UserX size={13} />}
                        Reject
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </>}


      {/* ── COURSE APPROVALS ── */}
      {activeTab === 'courses' && <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#1e293b' }}>Course Approvals</h2>
          <div style={{ display: 'flex', gap: 12 }}>
            {isTableLoading && <Loader2 size={20} className="animate-spin" color="#6366f1" />}
            {actionHistory.length > 0 && (
              <button onClick={handleUndo} disabled={!!loadingKey}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: '1px solid #e2e8f0', cursor: 'pointer', background: '#fff', color: '#64748b', fontWeight: 600, fontSize: '0.85rem' }}>
                {loadingKey === 'undo' ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <RotateCcw size={14} />} Undo Last Action
              </button>
            )}
          </div>
        </div>
        <div style={{ position: 'relative', minHeight: '200px' }}>
          {isTableLoading && pendingCourses.length === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 0', color: '#64748b' }}>
              <Loader2 size={40} className="animate-spin" color="#6366f1" style={{ marginBottom: '1rem' }} />
              <p>Fetching course approval requests...</p>
            </div>
          )}

          {!isTableLoading && pendingCourses.length === 0 ? (
            <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
              <CheckCircle size={48} color="#10b981" style={{ margin: '0 auto 1rem' }} />
              <h3 style={{ color: '#1e293b' }}>All caught up!</h3>
              <p style={{ color: '#64748b' }}>No pending course approvals.</p>
            </div>
          ) : (
            pendingCourses.map(c => {
              const cid = c.id || c._id;
              const isExpanded = expandedCourse === cid;
              return (
                <div key={cid} style={{ background: '#fff', borderRadius: 14, padding: '1.25rem 1.5rem', marginBottom: '1rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', gap: '1rem', border: c.status === 'REJECTED' ? '1px solid #fee2e2' : 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => setExpandedCourse(isExpanded ? null : cid)}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <strong style={{ color: '#1e293b', fontSize: '1.1rem' }}>{c.title}</strong>
                        <Badge>{c.status || 'Pending'}</Badge>
                        {isExpanded ? <ChevronUp size={16} color="#64748b" /> : <ChevronDown size={16} color="#64748b" />}
                      </div>
                      <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#64748b', flexWrap: 'wrap' }}>
                        <span>Code: <strong>{c.code || c.courseCode}</strong></span>
                        <span>Faculty: <strong>{c.faculty?.name || c.facultyName || 'N/A'}</strong> ({c.faculty?.email || 'N/A'})</span>
                        {c.batch && <span>Batch: <strong>{c.batch}</strong></span>}
                        <span>Submitted: <strong>{c.submitted || (c.createdAt ? new Date(c.createdAt).toLocaleDateString() : new Date().toLocaleDateString())}</strong></span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {c.status !== 'APPROVE' && (
                        <button onClick={(e) => { e.stopPropagation(); handleCourse(cid, 'approve'); }} disabled={!!loadingKey}
                          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', background: '#dcfce7', color: '#16a34a', fontWeight: 600, fontSize: '0.85rem' }}>
                          {loadingKey === `c${cid}approve` ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <CheckCircle size={14} />} Approve
                        </button>
                      )}
                      {c.status !== 'REJECTED' && (
                        <button onClick={(e) => { e.stopPropagation(); handleCourse(cid, 'reject'); }} disabled={!!loadingKey}
                          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', background: '#fee2e2', color: '#dc2626', fontWeight: 600, fontSize: '0.85rem' }}>
                          {loadingKey === `c${cid}reject` ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <XCircle size={14} />} Reject
                        </button>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '1.5rem' }}>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#475569' }}>Course Description</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: '#1e293b', lineHeight: 1.5 }}>
                          {c.description || "No detailed description provided for this course."}
                        </p>
                      </div>
                      <div style={{ width: '200px', flexShrink: 0 }}>
                        <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#475569' }}>Course Image</h4>
                        {c.image ? (
                          <img
                            src={c.image}
                            alt="Course Cover"
                            style={{ width: '100%', borderRadius: 8, border: '1px solid #e2e8f0' }}
                          />
                        ) : (
                          <div style={{ width: '100%', height: '120px', background: '#f8fafc', borderRadius: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', border: '1px dashed #cbd5e1' }}>
                            <ImageIcon size={24} style={{ marginBottom: 8 }} />
                            <span style={{ fontSize: '0.75rem' }}>No image provided</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </>}

      {/* ── STUDENT REQUESTS ── */}
      {activeTab === 'requests' && <>
        <h2 style={{ margin: '0 0 1.5rem', fontSize: '1.25rem', fontWeight: 700, color: '#1e293b' }}>Student Enrollment Requests</h2>
        <div style={{ background: '#fff', borderRadius: 14, boxShadow: '0 2px 12px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ background: '#f8fafc' }}>
              {['Student Name', 'Student Email', 'Applied Course', 'Status', 'Actions'].map(h => <th key={h} style={thStyle}>{h}</th>)}
            </tr></thead>
            <tbody>{isTableLoading ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '2rem' }}><Loader2 size={30} className="animate-spin" color="#6366f1" /></td></tr>
            ) : studentRequests.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>No pending student requests.</td></tr>
            ) : studentRequests.map(r => (
              <tr key={r._id || r.id}>
                <td style={tdStyle}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '0.8rem', fontWeight: 700 }}>{(r.student?.name || r.studentName || 'S')[0]}</div>
                    <strong style={{ color: '#1e293b' }}>{r.student?.name || r.studentName}</strong>
                  </div>
                </td>
                <td style={tdStyle}>{r.student?.email || r.studentEmail}</td>
                <td style={tdStyle}>
                  <strong>{r.course?.title || r.courseTitle}</strong>
                  <br />
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{r.course?.courseCode || r.courseCode}</span>
                </td>
                <td style={tdStyle}><Badge>{r.status}</Badge></td>
                <td style={tdStyle}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {r.status !== 'APPROVE' && (
                      <button onClick={() => handleStudentRequest(r._id || r.id, 'approve')} disabled={!!loadingKey}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, background: '#dcfce7', color: '#16a34a' }}>
                        {loadingKey === `sr${r._id || r.id}` ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <CheckCircle size={13} />}
                        Approve
                      </button>
                    )}
                    {r.status !== 'REJECTED' && r.status !== 'REJECT' && (
                      <button onClick={() => handleStudentRequest(r._id || r.id, 'reject')} disabled={!!loadingKey}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, background: '#fee2e2', color: '#dc2626' }}>
                        {loadingKey === `sr${r._id || r.id}` ? <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <XCircle size={13} />}
                        Reject
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </>}

      {/* ── COMMUNITY BOARD ── */}
      {activeTab === 'community' && <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={22} color="#6366f1" />
              Community Board
            </h2>
            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.85rem' }}>Publish new notifications, manage existing notes, and moderate campus posts.</p>
          </div>
          <button onClick={() => { setPostTitle(''); setPostDesc(''); setShowCreateModal(true); }}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', color: '#fff', fontWeight: 600, fontSize: '0.85rem', boxShadow: '0 2px 8px rgba(99,102,241,0.25)' }}>
            <Plus size={16} /> New Post
          </button>
        </div>

        <div style={{ position: 'relative', minHeight: '200px' }}>
          {isTableLoading && communityPosts.length === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 0', color: '#64748b' }}>
              <Loader2 size={40} className="animate-spin" color="#6366f1" style={{ marginBottom: '1rem' }} />
              <p>Fetching community posts...</p>
            </div>
          )}

          {!isTableLoading && communityPosts.length === 0 ? (
            <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
              <MessageSquare size={48} color="#cbd5e1" style={{ margin: '0 auto 1rem' }} />
              <h3 style={{ color: '#1e293b' }}>Board is empty</h3>
              <p style={{ color: '#64748b' }}>No posts published yet. Create one above to notify the campus!</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
              {communityPosts.map(post => {
                const postId = post._id || post.id;
                return (
                  <div key={postId} style={{ background: '#fff', borderRadius: 14, padding: '1.5rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', borderTop: '4px solid #6366f1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: '0.75rem' }}>
                      <h3 style={{ margin: 0, color: '#1e293b', fontSize: '1.1rem', fontWeight: 700 }}>{post.title}</h3>
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        <button onClick={() => openEditModal(post)} style={{ padding: '6px', borderRadius: 6, border: 'none', background: '#f1f5f9', color: '#475569', cursor: 'pointer' }} title="Edit Post">
                          <Edit3 size={14} />
                        </button>
                        <button onClick={() => handleDeletePost(postId)} disabled={loadingKey === `del-${postId}`} style={{ padding: '6px', borderRadius: 6, border: 'none', background: '#fee2e2', color: '#dc2626', cursor: 'pointer' }} title="Delete Post">
                          {loadingKey === `del-${postId}` ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                        </button>
                      </div>
                    </div>
                    <p style={{ margin: 0, color: '#475569', fontSize: '0.9rem', flex: 1, whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                      {post.description}
                    </p>
                    <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', marginTop: '1rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#94a3b8' }}>
                      <span>Posted on {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'Recent'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </>}

      {/* CREATE MODAL */}
      {showCreateModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', padding: '2rem', borderRadius: 14, width: '90%', maxWidth: '500px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
            <h3 style={{ margin: '0 0 1.5rem', color: '#1e293b', fontSize: '1.25rem' }}>Create Community Post</h3>
            <form onSubmit={handleCreatePost} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: '#475569', fontWeight: 600, marginBottom: 6 }}>Title</label>
                <input type="text" value={postTitle} onChange={(e) => setPostTitle(e.target.value)} required placeholder="Enter post title"
                  style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.9rem' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: '#475569', fontWeight: 600, marginBottom: 6 }}>Description</label>
                <textarea value={postDesc} onChange={(e) => setPostDesc(e.target.value)} required placeholder="Write post details..."
                  style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.9rem', minHeight: '120px', resize: 'vertical' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowCreateModal(false)}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', color: '#475569', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                  Cancel
                </button>
                <button type="submit" disabled={isSubmittingPost}
                  style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', color: '#fff', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                  {isSubmittingPost ? 'Publishing...' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {showEditModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', padding: '2rem', borderRadius: 14, width: '90%', maxWidth: '500px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
            <h3 style={{ margin: '0 0 1.5rem', color: '#1e293b', fontSize: '1.25rem' }}>Edit Community Post</h3>
            <form onSubmit={handleEditPost} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: '#475569', fontWeight: 600, marginBottom: 6 }}>Title</label>
                <input type="text" value={postTitle} onChange={(e) => setPostTitle(e.target.value)} required placeholder="Enter post title"
                  style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.9rem' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: '#475569', fontWeight: 600, marginBottom: 6 }}>Description</label>
                <textarea value={postDesc} onChange={(e) => setPostDesc(e.target.value)} required placeholder="Write post details..."
                  style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.9rem', minHeight: '120px', resize: 'vertical' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: '0.5rem' }}>
                <button type="button" onClick={() => { setShowEditModal(false); setEditingPost(null); }}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', color: '#475569', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                  Cancel
                </button>
                <button type="submit" disabled={isSubmittingPost}
                  style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', color: '#fff', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                  {isSubmittingPost ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </DashboardLayout>
  );
};
export default AdminDashboard;
