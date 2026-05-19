import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { getFacultyDashboard, getFacultyCourses, createFacultyCourse, submitLectureLog, createAssignment, getAllCommunityPosts, createCommunityPost, getFacultyAssignments, getFacultySubmissions, getFacultyLectures } from '../services/api';
import { useToast, ToastContainer } from '../components/Toast';
import { getBatches, getPendingDrafts, getAssessments, getBatchCourses, getCourseResources, addResource, getBatchStudents } from '../services/mockDataService';
import { Upload, Users, BookOpen, FileText, AlertCircle, Clock, CheckCircle, PlusCircle, Image as ImageIcon, Send, User, Edit, Save, Trash, ArrowLeft, PlayCircle, ChevronRight, Loader2 } from 'lucide-react';

const FacultyDashboard = () => {
    const [searchParams] = useSearchParams();
    const currentTab = searchParams.get('tab') || 'dashboard';
    const { user } = useAuth();
    const { toasts, addToast, removeToast } = useToast();
    const [isFetching, setIsFetching] = useState(false);
    const [stats, setStats] = useState({
        totalStudents: 0,
        totalBatches: 0,
        coursesAssigned: 0,
        issues: 0,
        pendingDrafts: 0,
        activeAssessments: 0
    });
    const [batches, setBatches] = useState([]);
    const [courses, setCourses] = useState([]);
    const [drafts, setDrafts] = useState([]);

    // Batch Drill-down State
    const [activeBatch, setActiveBatch] = useState(null);
    const [activeBatchCourse, setActiveBatchCourse] = useState(null);

    // Community State
    const [communityPosts, setCommunityPosts] = useState([]);
    const [postTitle, setPostTitle] = useState('');
    const [postDesc, setPostDesc] = useState('');
    const [isSubmittingPost, setIsSubmittingPost] = useState(false);

    // Courses State
    const [showDraftForm, setShowDraftForm] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterBatch, setFilterBatch] = useState('All');
    const [filterStatus, setFilterStatus] = useState('All');
    const [newCourse, setNewCourse] = useState({
        title: '',
        code: '',
        description: '',
        image: null
    });
    const [selectedLectureCourse, setSelectedLectureCourse] = useState('');
    const [lectureForm, setLectureForm] = useState({
        topic: '',
        lectureCode: '',
        duration: '',
        date: '',
        file: null
    });
    const [showLectureUploadForm, setShowLectureUploadForm] = useState(false);

    const [uploadProgress, setUploadProgress] = useState(0);

    // Assessment State
    const [viewMode, setViewMode] = useState('list'); // 'list', 'create', 'grade'
    const [assessments, setAssessments] = useState([]);
    const [currentAssessment, setCurrentAssessment] = useState({
        title: "", duration: "", batches: [], questions: [], status: "DRAFT"
    });

    // Faculty Course Workspace custom states
    const [activeCourseWorkspace, setActiveCourseWorkspace] = useState(null);
    const [workspaceTab, setWorkspaceTab] = useState('lectures'); // 'lectures' or 'assessments'
    const [workspaceLectures, setWorkspaceLectures] = useState([]);
    const [workspaceAssignments, setWorkspaceAssignments] = useState([]);
    const [assignmentSubmissions, setAssignmentSubmissions] = useState([]);
    const [selectedAssignmentForReview, setSelectedAssignmentForReview] = useState(null);

    // Add lecture modal form state
    const [showAddLectureModal, setShowAddLectureModal] = useState(false);
    const [addLectureForm, setAddLectureForm] = useState({
        lectureCode: '',
        topic: '',
        date: '',
        duration: '',
        file: null
    });

    // Add assessment form state
    const [showAddAssessmentModal, setShowAddAssessmentModal] = useState(false);
    const [newAssessment, setNewAssessment] = useState({
        assignmentCode: '',
        title: '',
        description: '',
        dueDate: '',
        questions: []
    });

    // Live API metrics state
    const [dashboardStats, setDashboardStats] = useState({
        totalLectures: 0,
        totalAssessments: 0,
        pendingApprovalsCount: 0
    });
    const [isLoadingStats, setIsLoadingStats] = useState(true);

    const [selectedPreviewVideo, setSelectedPreviewVideo] = useState(null);
    const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

    // Fetch live faculty dashboard metrics on mount
    useEffect(() => {
        const fetchFacultyMetrics = async () => {
            try {
                setIsLoadingStats(true);
                const response = await axios.get("https://pals-be.onrender.com/api/faculty/dashboard", {
                    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
                });
                const data = response.data?.data || response.data || {};
                setDashboardStats({
                    totalLectures: data.totalLectures || data.lecturesCount || 0,
                    totalAssessments: data.totalAssessments || data.assignmentsCount || data.assessmentsCount || 0,
                    pendingApprovalsCount: data.pendingApprovalsCount || data.myPendingCount || 0
                });
            } catch (error) {
                console.error("Error retrieving faculty dashboard analytics panel data:", error);
            } finally {
                setIsLoadingStats(false);
            }
        };
        fetchFacultyMetrics();
    }, []);

    const handleOpenVideoPreview = (videoUrl) => {
        if (!videoUrl) {
            alert("Notice: No video file path or URL stream is available for this lecture log.");
            return;
        }
        setSelectedPreviewVideo(videoUrl);
        setIsVideoModalOpen(true);
    };

    const fetchWorkspaceData = async (courseId) => {
        setIsFetching(true);
        try {
            const courseLectures = await getFacultyLectures(courseId);
            setWorkspaceLectures(Array.isArray(courseLectures) ? courseLectures : courseLectures?.data || []);

            const courseAssignments = await getFacultyAssignments(courseId);
            setWorkspaceAssignments(Array.isArray(courseAssignments) ? courseAssignments : courseAssignments?.data || []);
        } catch (error) {
            console.error(error);
        } finally {
            setIsFetching(false);
        }
    };

    const fetchAssignmentSubmissions = async (assignmentId) => {
        setIsFetching(true);
        try {
            const res = await getFacultySubmissions(assignmentId);
            setAssignmentSubmissions(res?.data || res || []);
        } catch (error) {
            addToast('Failed to load submissions: ' + error.message, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    const handleAddLecture = async (e) => {
        e.preventDefault();
        if (!activeCourseWorkspace) return;
        const courseId = activeCourseWorkspace._id || activeCourseWorkspace.id;
        
        const formData = new FormData();
        formData.append('lectureCode', addLectureForm.lectureCode);
        formData.append('topic', addLectureForm.topic);
        formData.append('date', addLectureForm.date);
        formData.append('duration', Number(addLectureForm.duration));
        formData.append('course', courseId);
        if (addLectureForm.file) {
            formData.append('video', addLectureForm.file);
        }
        
        setIsFetching(true);
        try {
            await submitLectureLog(courseId, formData);
            addToast('Lecture logged successfully!', 'success');
            setShowAddLectureModal(false);
            setAddLectureForm({ lectureCode: '', topic: '', date: '', duration: '', file: null });
            fetchWorkspaceData(courseId);
        } catch (error) {
            addToast(error.message, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    const handleAddAssignment = async (e) => {
        e.preventDefault();
        if (!activeCourseWorkspace) return;
        const courseId = activeCourseWorkspace._id || activeCourseWorkspace.id;

        const payload = {
            assignmentCode: newAssessment.assignmentCode,
            title: newAssessment.title,
            description: newAssessment.description,
            dueDate: new Date(newAssessment.dueDate).toISOString(),
            questions: newAssessment.questions.map(q => ({
                questionText: q.questionText,
                options: q.options.map(o => ({ label: o.label, text: o.text })),
                correctAnswer: q.correctAnswer
            }))
        };

        setIsFetching(true);
        try {
            await createAssignment(courseId, payload);
            addToast('Assessment created successfully!', 'success');
            setShowAddAssessmentModal(false);
            setNewAssessment({ assignmentCode: '', title: '', description: '', dueDate: '', questions: [] });
            fetchWorkspaceData(courseId);
        } catch (error) {
            addToast(error.message, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchDashboardData();
        }
    }, [user, currentTab]);

    const fetchDashboardData = async () => {
        setIsFetching(true);
        try {
            if (currentTab === 'dashboard') {
                const data = await getFacultyDashboard();
                setStats(data?.stats || stats);
                setDrafts(data?.pendingDrafts || []);
                const coursesRes = await getFacultyCourses();
                // Handle both direct array and nested structure
                const coursesData = coursesRes?.data?.data || coursesRes?.data || coursesRes;
                setCourses(Array.isArray(coursesData) ? coursesData : []);
            } else if (currentTab === 'courses') {
                const coursesRes = await getFacultyCourses();
                const coursesData = coursesRes?.data?.data || coursesRes?.data || coursesRes;
                setCourses(Array.isArray(coursesData) ? coursesData : []);

            } else if (currentTab === 'community') {
                fetchCommunityPosts();
            }
            // Add other tab fetching as needed
        } catch (error) {
            addToast(error.message, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    if (!user) return null;

    const fetchCommunityPosts = async () => {
        setIsFetching(true);
        try {
            const res = await getAllCommunityPosts();
            const data = res?.data?.data || res?.data || res || [];
            setCommunityPosts(Array.isArray(data) ? data : []);
        } catch (err) {
            addToast('Failed to load community posts: ' + err.message, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    const handleCreatePost = async (e) => {
        e.preventDefault();
        if (!postTitle.trim() || !postDesc.trim()) return;
        setIsSubmittingPost(true);
        try {
            await createCommunityPost({ title: postTitle, description: postDesc });
            addToast('Community post created successfully!', 'success');
            setPostTitle('');
            setPostDesc('');
            fetchCommunityPosts();
        } catch (err) {
            addToast('Failed to create post: ' + err.message, 'error');
        } finally {
            setIsSubmittingPost(false);
        }
    };

    const handleSaveCourse = async (status) => {
        setIsFetching(true);
        try {
            const formData = new FormData();
            formData.append('title', newCourse.title);
            formData.append('courseCode', newCourse.code);
            formData.append('description', newCourse.description);
            formData.append('status', status === 'DRAFT' ? 'DRAFT' : 'PENDING');
            if (newCourse.image) {
                formData.append('image', newCourse.image);
            }

            await createFacultyCourse(formData);
            addToast(status === 'PENDING' ? "Course submitted for approval!" : "Course saved as draft!", 'success');
            setShowDraftForm(false);
            setNewCourse({ title: '', code: '', description: '', image: null });
            fetchDashboardData();
        } catch (error) {
            if (error.message.includes('401') || error.message.toLowerCase().includes('unauthorized')) {
                addToast('Course code already registered', 'error');
            } else {
                addToast(error.message, 'error');
            }
        } finally {
            setIsFetching(false);
        }
    };

    const handleSaveAssessment = async (status) => {
        if (!activeBatchCourse?.id) return;
        setIsFetching(true);
        try {
            const totalMarks = currentAssessment.questions.reduce((sum, q) => sum + (parseInt(q.marks) || 0), 0);
            const assessmentData = { ...currentAssessment, status, totalMarks };
            await createAssignment(activeBatchCourse.id, assessmentData);
            addToast(status === 'APPROVE' ? "Assessment is now LIVE!" : "Assessment saved as draft.", 'success');
            setViewMode('list');
            fetchDashboardData();
        } catch (error) {
            addToast(error.message, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    const handleLectureUploadSubmit = async (e) => {
        e.preventDefault();
        
        // 1. Find the selected course and check status
        const course = courses.find(c => (c._id || c.id) === selectedLectureCourse);
        if (!course || course.status !== 'APPROVE') {
            addToast('Lectures can only be uploaded to approved courses.', 'error');
            return;
        }

        if (!selectedLectureCourse || !lectureForm.file) {
            addToast('Please select a course and a video file.', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('lectureCode', lectureForm.lectureCode);
        formData.append('topic', lectureForm.topic);
        formData.append('date', lectureForm.date);
        formData.append('duration', Number(lectureForm.duration));
        formData.append('course', selectedLectureCourse);
        formData.append('video', lectureForm.file);

        try {
            setIsFetching(true);
            setUploadProgress(10); // Start progress
            
            // Simulating progress steps since fetch doesn't support upload progress events
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => (prev < 90 ? prev + 5 : prev));
            }, 500);

            await submitLectureLog(selectedLectureCourse, formData);
            
            clearInterval(progressInterval);
            setUploadProgress(100);
            
            addToast(`Lecture "${lectureForm.topic || lectureForm.file.name}" uploaded successfully!`, 'success');
            setLectureForm({ topic: '', lectureCode: '', duration: '', date: '', file: null });
            setShowLectureUploadForm(false);
            setSelectedLectureCourse('');
            setUploadProgress(0);
            fetchDashboardData();
        } catch (error) {
            addToast(error.message, 'error');
            setUploadProgress(0);
        } finally {
            setIsFetching(false);
        }
    };

    const renderContent = () => {
        const safeCourses = Array.isArray(courses) ? courses : [];
        switch (currentTab) {
            case 'dashboard':
                return (
                    <>
                        <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
                            <div>
                                <h1 style={{ margin: 0 }}>Welcome, {user.role === 'Faculty' ? 'Prof. ' : ''}{user.name}</h1>
                                <p style={{ color: '#666', marginTop: '0.5rem' }}>{user.department || 'Department of Academics'}</p>
                            </div>
                        </div>

                        {/* Log Lecture Card */}
                        <div className="card flex-between" style={{ borderLeft: '5px solid var(--primary)', background: '#eef2ff', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                            <div className="flex-center gap-4">
                                <div style={{ width: 50, height: 50, background: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                                    <Upload size={24} />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0 }}>Log a Lecture</h3>
                                    <p style={{ margin: '5px 0 0', color: '#666' }}>Upload recorded lectures to an approved course.</p>
                                </div>
                            </div>
                            <div style={{ width: '100%' }}>
                                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: showLectureUploadForm ? '1.5rem' : 0 }}>
                                    <select 
                                        className="input-field" 
                                        value={selectedLectureCourse} 
                                        onChange={(e) => {
                                            setSelectedLectureCourse(e.target.value);
                                            if (e.target.value) setShowLectureUploadForm(true);
                                        }}
                                        style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid #ccc', minWidth: '250px' }}
                                    >
                                        <option value="">Select an Approved Course to Upload Lecture</option>
                                        {safeCourses.filter(c => c.status === 'APPROVE').length === 0 ? (
                                            <option disabled>No approved courses available.</option>
                                        ) : safeCourses.filter(c => c.status === 'APPROVE').map(c => (
                                            <option key={c._id || c.id} value={c._id || c.id}>{c.title} ({c.code || c.courseCode})</option>
                                        ))}
                                    </select>
                                    
                                    {!showLectureUploadForm && (
                                        <button 
                                            className="btn btn-primary flex-center gap-2"
                                            onClick={() => {
                                                if (!selectedLectureCourse) {
                                                    addToast('Please select a course first.', 'info');
                                                } else {
                                                    setShowLectureUploadForm(true);
                                                }
                                            }}
                                            style={{ margin: 0 }}
                                        >
                                            <PlusCircle size={20} /> Upload New Lecture
                                        </button>
                                    )}
                                </div>

                                {showLectureUploadForm && selectedLectureCourse && (
                                    <form onSubmit={handleLectureUploadSubmit} className="card" style={{ background: '#fff', border: '1px solid #e2e8f0', padding: '1.5rem', marginTop: '1rem' }}>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>Topic</label>
                                                <input 
                                                    type="text" 
                                                    required 
                                                    placeholder="e.g. Intro to React Hooks"
                                                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #ddd' }}
                                                    value={lectureForm.topic}
                                                    onChange={e => setLectureForm({...lectureForm, topic: e.target.value})}
                                                />
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>Lecture Code</label>
                                                <input 
                                                    type="text" 
                                                    required 
                                                    placeholder="e.g. LEC-001"
                                                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #ddd' }}
                                                    value={lectureForm.lectureCode}
                                                    onChange={e => setLectureForm({...lectureForm, lectureCode: e.target.value})}
                                                />
                                            </div>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>Date</label>
                                                <input 
                                                    type="date" 
                                                    required 
                                                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #ddd' }}
                                                    value={lectureForm.date}
                                                    onChange={e => setLectureForm({...lectureForm, date: e.target.value})}
                                                />
                                            </div>
                                            <div>
                                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>Duration (minutes)</label>
                                                <input 
                                                    type="number" 
                                                    required 
                                                    placeholder="e.g. 60"
                                                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #ddd' }}
                                                    value={lectureForm.duration}
                                                    onChange={e => setLectureForm({...lectureForm, duration: e.target.value})}
                                                />
                                            </div>
                                        </div>
                                        <div style={{ marginBottom: '1.5rem' }}>
                                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>Video File</label>
                                            <input 
                                                type="file" 
                                                required 
                                                accept="video/*"
                                                onChange={e => setLectureForm({...lectureForm, file: e.target.files[0]})}
                                                style={{ width: '100%', padding: '0.5rem', background: '#f8fafc', borderRadius: '6px', border: '1px dashed #cbd5e1' }}
                                            />
                                        </div>
                                        <div className="flex-center gap-2" style={{ justifyContent: 'flex-end' }}>
                                            <button type="button" className="btn btn-outline" onClick={() => {
                                                setShowLectureUploadForm(false);
                                                setSelectedLectureCourse('');
                                                setUploadProgress(0);
                                            }}>Cancel</button>
                                            <button type="submit" className="btn btn-primary" disabled={isFetching}>
                                                {isFetching ? <Loader2 size={18} className="animate-spin" /> : 'Confirm Upload'}
                                            </button>
                                        </div>
                                        {uploadProgress > 0 && (
                                            <div style={{ marginTop: '1rem' }}>
                                                <div style={{ width: '100%', height: '8px', background: '#eee', borderRadius: '4px', overflow: 'hidden' }}>
                                                    <div style={{ width: `${uploadProgress}%`, height: '100%', background: 'var(--primary)', transition: 'width 0.3s ease' }}></div>
                                                </div>
                                                <p style={{ fontSize: '0.8rem', textAlign: 'right', marginTop: '4px', color: '#666' }}>{uploadProgress}% Uploaded</p>
                                            </div>
                                        )}
                                    </form>
                                )}
                            </div>
                        </div>

                        {/* --- LIVE METRICS SUMMARY ROW --- */}
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                          gap: '1.5rem',
                          width: '100%',
                          marginBottom: '2rem',
                          boxSizing: 'border-box'
                        }}>
                          
                          {/* Card 1: Total Uploaded Lectures */}
                          <div style={{
                            backgroundColor: '#ffffff',
                            padding: '1.5rem',
                            borderRadius: '12px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
                          }}>
                            <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>
                              📺 Uploaded Lectures
                            </div>
                            <div style={{ fontSize: '2.25rem', fontWeight: '700', color: '#1e293b', marginTop: '0.5rem' }}>
                              {isLoadingStats ? "..." : dashboardStats.totalLectures}
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#10b981', marginTop: '0.25rem', fontWeight: '500' }}>
                              ✓ Syncing Live with Course Catalog
                            </div>
                          </div>

                          {/* Card 2: Total Uploaded Assessments */}
                          <div style={{
                            backgroundColor: '#ffffff',
                            padding: '1.5rem',
                            borderRadius: '12px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
                          }}>
                            <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>
                              📝 Total Assessments
                            </div>
                            <div style={{ fontSize: '2.25rem', fontWeight: '700', color: '#1e293b', marginTop: '0.5rem' }}>
                              {isLoadingStats ? "..." : dashboardStats.totalAssessments}
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#2563eb', marginTop: '0.25rem', fontWeight: '500' }}>
                              ✍ Active Live Student Assignments
                            </div>
                          </div>

                          {/* Card 3: Personal Pending Approvals */}
                          <div style={{
                            backgroundColor: '#ffffff',
                            padding: '1.5rem',
                            borderRadius: '12px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                            position: 'relative',
                            overflow: 'hidden'
                          }}>
                            {/* Visual indicator differentiating this card as a temporary staging status block */}
                            <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', backgroundColor: '#f59e0b' }} />
                            <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>
                              ⏳ Approvals Pending
                            </div>
                            <div style={{ fontSize: '2.25rem', fontWeight: '700', color: '#d97706', marginTop: '0.5rem' }}>
                              {isLoadingStats ? "..." : dashboardStats.pendingApprovalsCount}
                            </div>
                            <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.25rem', fontWeight: '500' }}>
                              ⚙️ Lectures & courses awaiting admin verify
                            </div>
                          </div>

                        </div>

                        {/* Recent Activity / Pending Drafts */}
                        <h3 style={{ marginTop: '2rem', marginBottom: '1rem' }}>Pending Drafts for Approval</h3>
                        <div style={{ display: 'grid', gap: '1rem' }}>
                            {drafts.length === 0 ? (
                                <div className="card" style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>No pending requests</div>
                            ) : drafts.map(draft => (
                                <div key={draft.id} className="card flex-between">
                                    <div className="flex-center gap-3">
                                        <div style={{ padding: '8px', background: '#f8f9fa', borderRadius: '8px' }}>
                                            {draft.type === 'Note' ? <FileText size={20} color="#666" /> : <Clock size={20} color="#666" />}
                                        </div>
                                        <div>
                                            <h4 style={{ margin: 0 }}>{draft.title}</h4>
                                            <p style={{ margin: '5px 0 0', fontSize: '0.85rem', color: '#666' }}>{draft.type} • {draft.date}</p>
                                        </div>
                                    </div>
                                    <button className="btn btn-outline" style={{ fontSize: '0.85rem' }}>Edit Draft</button>
                                </div>
                            ))}
                        </div>
                    </>
                );
            case 'batches':
                if (activeBatch && activeBatchCourse) {
                    // Level 3: Course Resources
                    const resources = getCourseResources(activeBatchCourse.id);
                    return (
                        <div>
                            <button onClick={() => setActiveBatchCourse(null)} className="btn btn-outline flex-center gap-2" style={{ marginBottom: '1rem', border: 'none', paddingLeft: 0 }}>
                                <ArrowLeft size={18} /> Back to {activeBatch.name}
                            </button>
                            <h2 style={{ marginBottom: '0.5rem' }}>{activeBatchCourse.title}</h2>
                            <p style={{ color: '#666', marginBottom: '2rem' }}>{activeBatchCourse.code} • {activeBatch.name}</p>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                                {/* Upload Section */}
                                <div className="card">
                                    <h3 style={{ marginBottom: '1.5rem' }}>Upload Content</h3>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Upload Lecture Video</label>
                                            <input
                                                type="file"
                                                id="course-lecture-upload"
                                                accept="video/*"
                                                disabled={activeBatchCourse.status !== 'APPROVE'}
                                                style={{ display: 'none' }}
                                                onChange={async (e) => {
                                                    const file = e.target.files[0];
                                                    if (file) {
                                                        await handleLectureUpload(file);
                                                    }
                                                }}
                                            />
                                            <label htmlFor="course-lecture-upload" className="btn btn-primary flex-center gap-2" style={{ cursor: activeBatchCourse.status === 'APPROVE' ? 'pointer' : 'not-allowed', justifyContent: 'center', width: '100%', opacity: activeBatchCourse.status === 'APPROVE' ? 1 : 0.65, pointerEvents: activeBatchCourse.status === 'APPROVE' ? 'auto' : 'none' }}>
                                                <Upload size={20} /> Choose Video File
                                            </label>
                                            {activeBatchCourse.status !== 'APPROVE' && <p style={{ marginTop: '0.75rem', color: '#d97706', fontSize: '0.9rem' }}>Pending Admin Approval</p>}
                                        </div>
                                        <div style={{ borderTop: '1px solid #eee', paddingTop: '1rem' }}>
                                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Upload Notes (PDF/Doc)</label>
                                            <input
                                                type="file"
                                                id="course-note-upload"
                                                accept=".pdf,.doc,.docx"
                                                style={{ display: 'none' }}
                                                onChange={(e) => {
                                                    if (e.target.files[0]) {
                                                        const res = { courseId: activeBatchCourse.id, type: "Note", title: e.target.files[0].name, url: "#" };
                                                        addResource(res);
                                                        alert(`Note "${e.target.files[0].name}" uploaded!`);
                                                    }
                                                }}
                                            />
                                            <label htmlFor="course-note-upload" className="btn btn-outline flex-center gap-2" style={{ cursor: 'pointer', justifyContent: 'center', width: '100%' }}>
                                                <FileText size={20} /> Choose Document
                                            </label>
                                        </div>
                                    </div>
                                </div>

                                {/* Resources List */}
                                <div>
                                    <h3 style={{ marginBottom: '1.5rem' }}>Course Resources</h3>
                                    <div style={{ display: 'grid', gap: '1rem' }}>
                                        {resources.length === 0 ? <p style={{ color: '#666' }}>No resources uploaded yet.</p> : resources.map(res => (
                                            <div key={res.id} className="card flex-between" style={{ padding: '1rem' }}>
                                                <div className="flex-center gap-3">
                                                    <div style={{ padding: '8px', background: '#f8f9fa', borderRadius: '8px' }}>
                                                        {res.type === 'Lecture' ? <PlayCircle size={20} color="var(--primary)" /> : <FileText size={20} color="#fd7e14" />}
                                                    </div>
                                                    <div>
                                                        <h4 style={{ margin: 0 }}>{res.title}</h4>
                                                        <small style={{ color: '#999' }}>{res.date} • {res.type}</small>
                                                    </div>
                                                </div>
                                                <button className="btn btn-outline" style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}>View</button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                }

                if (activeBatch) {
                    // Level 2: Batch Courses
                    const batchCourses = getBatchCourses(activeBatch.name);
                    return (
                        <div>
                            <button onClick={() => setActiveBatch(null)} className="btn btn-outline flex-center gap-2" style={{ marginBottom: '1rem', border: 'none', paddingLeft: 0 }}>
                                <ArrowLeft size={18} /> Back to Batches
                            </button>
                            <h2 style={{ marginBottom: '1.5rem' }}>Courses for {activeBatch.name}</h2>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
                                {batchCourses.length === 0 ? <p>No courses assigned to this batch.</p> : batchCourses.map(course => (
                                    <div key={course.id} className="card">
                                        <h3 style={{ marginBottom: '0.5rem' }}>{course.title}</h3>
                                        <p style={{ color: '#666', marginBottom: '1rem' }}>{course.code}</p>
                                        <button onClick={() => setActiveBatchCourse(course)} className="btn btn-primary flex-center gap-2" style={{ width: '100%' }}>
                                            View Course <ChevronRight size={18} />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            {/* Student List Section */}
                            <div>
                                <h3 style={{ marginBottom: '1.5rem' }}>Enrolled Students</h3>
                                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead style={{ background: '#f8f9fa', borderBottom: '1px solid #eee' }}>
                                            <tr>
                                                <th style={{ padding: '1rem', textAlign: 'left' }}>Name</th>
                                                <th style={{ padding: '1rem', textAlign: 'left' }}>Roll No</th>
                                                <th style={{ padding: '1rem', textAlign: 'left' }}>Email</th>
                                                <th style={{ padding: '1rem', textAlign: 'left' }}>Status</th>
                                                <th style={{ padding: '1rem', textAlign: 'right' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {getBatchStudents(activeBatch.name).length === 0 ? (
                                                <tr>
                                                    <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>No students found in this batch.</td>
                                                </tr>
                                            ) : (
                                                getBatchStudents(activeBatch.name).map(student => (
                                                    <tr key={student.id} style={{ borderBottom: '1px solid #eee' }}>
                                                        <td style={{ padding: '1rem' }}>
                                                            <div className="flex-center gap-2" style={{ justifyContent: 'flex-start' }}>
                                                                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#e0e7ff', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                                                                    {student.name.charAt(0)}
                                                                </div>
                                                                {student.name}
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '1rem', fontFamily: 'monospace' }}>{student.rollNo}</td>
                                                        <td style={{ padding: '1rem' }}>{student.email}</td>
                                                        <td style={{ padding: '1rem' }}>
                                                            <span style={{
                                                                padding: '4px 8px', borderRadius: '12px', fontSize: '0.8rem',
                                                                background: student.status === 'Active' ? '#dcfce7' : '#fee2e2',
                                                                color: student.status === 'Active' ? '#166534' : '#991b1b'
                                                            }}>
                                                                {student.status}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '1rem', textAlign: 'right' }}>
                                                            <button className="btn btn-outline" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>View Profile</button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    );
                }

                // Level 1: Batches List
                return (
                    <div>
                        <h2 style={{ marginBottom: '1.5rem' }}>My Batches</h2>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                            {batches.map(batch => (
                                <div key={batch.id} className="card">
                                    <h3 style={{ marginBottom: '1rem' }}>{batch.name}</h3>
                                    <p style={{ color: '#666' }}>Total Students: {batch.students}</p>
                                    <button onClick={() => setActiveBatch(batch)} className="btn btn-outline" style={{ width: '100%', marginTop: '1rem' }}>View Batch</button>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'courses':
                if (safeCourses.length === 0 && !showDraftForm) return (
                    <div>
                        <div className="flex-between" style={{ marginBottom: '1.5rem', alignItems: 'flex-start' }}>
                            <div>
                                <h2 style={{ margin: 0 }}>Assigned Courses</h2>
                            </div>
                            <button onClick={() => setShowDraftForm(true)} className="btn btn-primary flex-center gap-2">
                                <PlusCircle size={18} /> Create New Course
                            </button>
                        </div>
                        <div className="flex-1 p-8" style={{ textAlign: 'center', background: '#fff', borderRadius: '12px', padding: '4rem' }}>
                            <BookOpen size={48} color="#cbd5e1" style={{ marginBottom: '1rem' }} />
                            <h3 style={{ color: '#64748b' }}>No courses found.</h3>
                            <p style={{ color: '#94a3b8' }}>Create your first course to get started with content delivery.</p>
                        </div>
                    </div>
                );
                
                if (isFetching && !safeCourses.length) {
                    return (
                        <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
                            <Loader2 size={28} style={{ marginBottom: '1rem' }} />
                            <p>Loading courses...</p>
                        </div>
                    );
                }

                console.log('Faculty courses response:', safeCourses);
                const filteredCourses = safeCourses.filter(course => {
                    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) || (course.code || course.courseCode || '').toLowerCase().includes(searchTerm.toLowerCase());
                    const matchesBatch = filterBatch === 'All' || (course.batches && course.batches.includes(filterBatch));
                    const matchesStatus = filterStatus === 'All' || course.status === filterStatus;
                    return matchesSearch && matchesBatch && matchesStatus;
                });

                if (showDraftForm) {
                    return (
                        <div className="card">
                            <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
                                <h2>Create New Course</h2>
                                <button onClick={() => setShowDraftForm(false)} className="btn btn-outline">Cancel</button>
                            </div>
                            <form onSubmit={(e) => {
                                e.preventDefault();
                                handleSaveCourse('DRAFT');
                            }}>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem' }}>Course Title</label>
                                    <input
                                        type="text"
                                        required
                                        style={{ width: '100%', padding: '0.6rem', boxSizing: 'border-box' }}
                                        value={newCourse.title}
                                        onChange={e => setNewCourse({ ...newCourse, title: e.target.value })}
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem' }}>Course Code</label>
                                    <input
                                        type="text"
                                        required
                                        style={{ width: '100%', padding: '0.6rem', boxSizing: 'border-box' }}
                                        value={newCourse.code}
                                        onChange={e => setNewCourse({ ...newCourse, code: e.target.value })}
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem' }}>Description</label>
                                    <textarea
                                        required
                                        style={{ width: '100%', padding: '0.6rem', boxSizing: 'border-box', minHeight: '80px', border: '1px solid #ddd', borderRadius: '4px' }}
                                        value={newCourse.description}
                                        onChange={e => setNewCourse({ ...newCourse, description: e.target.value })}
                                    />
                                </div>
                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem' }}>Course Image</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={e => setNewCourse({ ...newCourse, image: e.target.files[0] })}
                                        style={{ width: '100%', padding: '0.6rem', boxSizing: 'border-box', border: '1px solid #ddd', borderRadius: '4px' }}
                                    />
                                </div>

                                <div className="flex-center gap-2" style={{ justifyContent: 'flex-end', marginTop: '2rem' }}>
                                    <button type="button" onClick={() => handleSaveCourse('DRAFT')} className="btn btn-outline">
                                        <Save size={18} style={{ marginRight: '5px' }} /> Save as Draft
                                    </button>
                                    <button type="button" onClick={() => handleSaveCourse('PENDING')} className="btn btn-primary">
                                        <Send size={18} style={{ marginRight: '5px' }} /> Request Approval
                                    </button>
                                </div>
                            </form>
                        </div>
                    );
                }

                if (activeCourseWorkspace) {
                    const courseId = activeCourseWorkspace._id || activeCourseWorkspace.id;
                    return (
                        <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', width: '100%' }}>
                            <button
                                onClick={() => {
                                    setActiveCourseWorkspace(null);
                                    setSelectedAssignmentForReview(null);
                                    setAssignmentSubmissions([]);
                                }}
                                className="btn btn-outline flex-center gap-2"
                                style={{ marginBottom: '1.5rem', border: 'none', paddingLeft: 0, background: 'transparent', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                            >
                                <ArrowLeft size={18} /> Back to Courses
                            </button>

                            {/* Course Banner / Details */}
                            <div style={{ background: '#fff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', marginBottom: '1.5rem' }}>
                                <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                                    <img
                                        src={activeCourseWorkspace.imageUrl || "/fallback-course-banner.png"}
                                        className="course-card-banner"
                                        style={{ width: '240px', height: '140px', objectFit: 'cover', borderRadius: '8px' }}
                                        alt="Course Banner"
                                    />
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <h1 style={{ margin: 0, fontSize: '1.8rem', color: '#1e293b' }}>{activeCourseWorkspace.title}</h1>
                                            <span style={{ fontSize: '0.8rem', padding: '4px 10px', background: '#d4edda', color: '#155724', borderRadius: '12px', fontWeight: 'bold' }}>Live</span>
                                        </div>
                                        <p style={{ color: '#64748b', margin: '0.5rem 0 1rem 0', fontSize: '1rem', lineHeight: '1.5' }}>{activeCourseWorkspace.description}</p>
                                        <span style={{ display: 'inline-block', fontSize: '0.8rem', padding: '0.3rem 0.6rem', backgroundColor: '#f1f5f9', color: '#475569', borderRadius: '4px', fontWeight: '600' }}>
                                            Code: {activeCourseWorkspace.code || activeCourseWorkspace.courseCode}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Dual Tab Switcher */}
                            <div style={{ display: 'flex', borderBottom: '2px solid #e2e8f0', marginBottom: '1.5rem', gap: '1rem' }}>
                                <button
                                    onClick={() => setWorkspaceTab('lectures')}
                                    style={{
                                        padding: '0.75rem 1.25rem',
                                        background: 'none',
                                        border: 'none',
                                        borderBottom: workspaceTab === 'lectures' ? '3px solid #2563eb' : '3px solid transparent',
                                        color: workspaceTab === 'lectures' ? '#2563eb' : '#64748b',
                                        fontWeight: '700',
                                        fontSize: '1rem',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Lectures Log
                                </button>
                                <button
                                    onClick={() => setWorkspaceTab('assessments')}
                                    style={{
                                        padding: '0.75rem 1.25rem',
                                        background: 'none',
                                        border: 'none',
                                        borderBottom: workspaceTab === 'assessments' ? '3px solid #2563eb' : '3px solid transparent',
                                        color: workspaceTab === 'assessments' ? '#2563eb' : '#64748b',
                                        fontWeight: '700',
                                        fontSize: '1rem',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Assessments Workspace
                                </button>
                            </div>

                            {/* TAB CONTENT AREA */}
                            {workspaceTab === 'lectures' ? (
                                <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', width: '100%' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                        <h3 style={{ margin: 0, color: '#1e293b' }}>Lectures Log</h3>
                                        <button
                                            onClick={() => setShowAddLectureModal(true)}
                                            style={{ padding: '0.6rem 1.2rem', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                        >
                                            <PlusCircle size={18} /> Add Lecture
                                        </button>
                                    </div>

                                    {/* Add Lecture Modal */}
                                    {showAddLectureModal && (
                                        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
                                            <div style={{ background: '#fff', borderRadius: '12px', padding: '2rem', width: '500px', maxWidth: '90%', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
                                                <h3 style={{ margin: '0 0 1.5rem 0', color: '#1e293b' }}>Add Lecture</h3>
                                                <form onSubmit={handleAddLecture} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                    <div>
                                                        <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Lecture Code</label>
                                                        <input type="text" placeholder="e.g. LEC-01" required value={addLectureForm.lectureCode} onChange={e => setAddLectureForm({...addLectureForm, lectureCode: e.target.value})} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', boxSizing: 'border-box' }} />
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Topic</label>
                                                        <input type="text" placeholder="e.g. Intro to Arrays" required value={addLectureForm.topic} onChange={e => setAddLectureForm({...addLectureForm, topic: e.target.value})} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', boxSizing: 'border-box' }} />
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Date</label>
                                                        <input type="date" required value={addLectureForm.date} onChange={e => setAddLectureForm({...addLectureForm, date: e.target.value})} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', boxSizing: 'border-box' }} />
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Duration (minutes)</label>
                                                        <input type="number" required value={addLectureForm.duration} onChange={e => setAddLectureForm({...addLectureForm, duration: e.target.value})} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', boxSizing: 'border-box' }} />
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Course Reference</label>
                                                        <input type="text" disabled value={`${activeCourseWorkspace.title} (${activeCourseWorkspace.code || activeCourseWorkspace.courseCode})`} style={{ width: '100%', padding: '0.6rem', border: '1px solid #e2e8f0', borderRadius: '6px', backgroundColor: '#f8fafc', color: '#64748b', boxSizing: 'border-box' }} />
                                                    </div>
                                                    <div>
                                                        <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Lecture Video File</label>
                                                        <input type="file" accept="video/*" required onChange={e => setAddLectureForm({...addLectureForm, file: e.target.files[0]})} style={{ width: '100%', padding: '0.5rem', background: '#f8fafc', borderRadius: '6px', border: '1px dashed #cbd5e1', boxSizing: 'border-box' }} />
                                                    </div>
                                                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                                                        <button type="button" onClick={() => setShowAddLectureModal(false)} className="btn btn-outline">Cancel</button>
                                                        <button type="submit" className="btn btn-primary">Save Lecture</button>
                                                    </div>
                                                </form>
                                            </div>
                                        </div>
                                    )}

                                    {/* Lectures list */}
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
                                        {workspaceLectures.length === 0 ? (
                                            <p style={{ color: '#64748b', padding: '2rem', textAlign: 'center', gridColumn: '1 / -1' }}>No lectures uploaded for this course yet.</p>
                                        ) : (
                                            workspaceLectures.map((lec, idx) => (
                                                <div 
                                                  key={lec._id || lec.id || idx}
                                                  className="lecture-banner-trigger"
                                                  onClick={() => handleOpenVideoPreview(lec.videoUrl || lec.video || lec.videoPath)}
                                                  style={{ 
                                                    cursor: 'pointer', 
                                                    position: 'relative',
                                                    borderRadius: '8px',
                                                    overflow: 'hidden',
                                                    border: '1px solid #e2e8f0',
                                                    transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                                                  }}
                                                  onMouseOver={(e) => {
                                                    e.currentTarget.style.transform = 'translateY(-2px)';
                                                    e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
                                                  }}
                                                  onMouseOut={(e) => {
                                                    e.currentTarget.style.transform = 'translateY(0)';
                                                    e.currentTarget.style.boxShadow = 'none';
                                                  }}
                                                >
                                                  {/* Visual indicator overlaid on the banner to signal clickability */}
                                                  <div style={{
                                                    position: 'absolute',
                                                    top: 0, left: 0, right: 0, bottom: 0,
                                                    backgroundColor: 'rgba(15, 23, 42, 0.4)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: '#ffffff',
                                                    fontSize: '2rem',
                                                    opacity: 0,
                                                    transition: 'opacity 0.2s ease'
                                                  }}
                                                  onMouseOver={(e) => e.currentTarget.style.opacity = 1}
                                                  onMouseOut={(e) => e.currentTarget.style.opacity = 0}
                                                  >
                                                    ▶ Play Preview
                                                  </div>
                                                  
                                                  {/* Lecture Thumbnail / Banner Image */}
                                                  <img 
                                                    src={activeCourseWorkspace?.imageUrl || "/fallback-course-banner.png"} 
                                                    style={{ width: '100%', height: '140px', objectFit: 'cover' }} 
                                                    alt="Lecture playback preview clip"
                                                  />
                                                  <div style={{ padding: '0.75rem', backgroundColor: '#ffffff' }}>
                                                    <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#2563eb', fontFamily: 'monospace' }}>
                                                      {lec.lectureCode || "LEC"}
                                                    </span>
                                                    <h4 style={{ margin: '4px 0 0 0', fontSize: '0.95rem', color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                      {lec.topic || "Untitled Lecture Clip"}
                                                    </h4>
                                                  </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', width: '100%' }}>
                                    <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '1rem', marginBottom: '1rem' }}>
                                        <button
                                            onClick={() => { setSelectedAssignmentForReview(null); setAssignmentSubmissions([]); }}
                                            style={{
                                                padding: '0.5rem 1rem',
                                                backgroundColor: !selectedAssignmentForReview ? '#2563eb' : '#fff',
                                                color: !selectedAssignmentForReview ? '#fff' : '#475569',
                                                border: '1px solid #cbd5e1',
                                                borderRadius: '6px',
                                                fontWeight: '600',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            Active Assessments
                                        </button>
                                        {selectedAssignmentForReview && (
                                            <button
                                                style={{
                                                    padding: '0.5rem 1rem',
                                                    backgroundColor: '#2563eb',
                                                    color: '#fff',
                                                    border: '1px solid #2563eb',
                                                    borderRadius: '6px',
                                                    fontWeight: '600',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                Review: {selectedAssignmentForReview.title}
                                            </button>
                                        )}
                                    </div>

                                    {!selectedAssignmentForReview ? (
                                        <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', width: '100%' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                                <h3 style={{ margin: 0, color: '#1e293b' }}>Course Assessments</h3>
                                                <button
                                                    onClick={() => {
                                                        setNewAssessment({
                                                            assignmentCode: 'MCQ-' + Math.floor(Math.random() * 1000),
                                                            title: '',
                                                            description: '',
                                                            dueDate: '',
                                                            questions: []
                                                        });
                                                        setShowAddAssessmentModal(true);
                                                    }}
                                                    style={{ padding: '0.6rem 1.2rem', backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                                                >
                                                    <PlusCircle size={18} /> Add Assessment
                                                </button>
                                            </div>

                                            {/* Add Assessment Modal */}
                                            {showAddAssessmentModal && (
                                                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
                                                    <div style={{ background: '#fff', borderRadius: '12px', padding: '2rem', width: '600px', maxWidth: '95%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
                                                        <h3 style={{ margin: '0 0 1.5rem 0', color: '#1e293b' }}>Add Assessment</h3>
                                                        <form onSubmit={handleAddAssignment} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                            <div>
                                                                <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Assessment Code</label>
                                                                <input type="text" required value={newAssessment.assignmentCode} onChange={e => setNewAssessment({...newAssessment, assignmentCode: e.target.value})} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', boxSizing: 'border-box' }} />
                                                            </div>
                                                            <div>
                                                                <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Title</label>
                                                                <input type="text" placeholder="e.g. Algebra Quiz 1" required value={newAssessment.title} onChange={e => setNewAssessment({...newAssessment, title: e.target.value})} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', boxSizing: 'border-box' }} />
                                                            </div>
                                                            <div>
                                                                <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Description</label>
                                                                <textarea placeholder="e.g. Basic algebraic formulas" required value={newAssessment.description} onChange={e => setNewAssessment({...newAssessment, description: e.target.value})} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', boxSizing: 'border-box', minHeight: '60px' }} />
                                                            </div>
                                                            <div>
                                                                <label style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Due Date</label>
                                                                <input type="datetime-local" required value={newAssessment.dueDate} onChange={e => setNewAssessment({...newAssessment, dueDate: e.target.value})} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e1', borderRadius: '6px', boxSizing: 'border-box' }} />
                                                            </div>

                                                            {/* Questions array builder */}
                                                            <div style={{ marginTop: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                                                                <h4 style={{ margin: '0 0 1rem 0', color: '#1e293b' }}>Questions Matrix</h4>
                                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                                    {newAssessment.questions.map((q, idx) => (
                                                                        <div key={idx} style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                                                                <span style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#2563eb' }}>Question #{idx + 1}</span>
                                                                                <button type="button" onClick={() => {
                                                                                    const updated = newAssessment.questions.filter((_, i) => i !== idx);
                                                                                    setNewAssessment({...newAssessment, questions: updated});
                                                                                }} style={{ border: 'none', background: 'transparent', color: '#ef4444', fontWeight: 'bold', cursor: 'pointer' }}>Remove</button>
                                                                            </div>
                                                                            <input type="text" required placeholder="Question Text" value={q.questionText} onChange={e => {
                                                                                const updated = [...newAssessment.questions];
                                                                                updated[idx].questionText = e.target.value;
                                                                                setNewAssessment({...newAssessment, questions: updated});
                                                                            }} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '4px', boxSizing: 'border-box', marginBottom: '0.5rem' }} />

                                                                            {/* Options */}
                                                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                                                                {q.options.map((opt, oIdx) => (
                                                                                    <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                                                                        <span style={{ fontWeight: 'bold', color: '#475569' }}>{opt.label}:</span>
                                                                                        <input type="text" required placeholder={`Option ${opt.label}`} value={opt.text} onChange={e => {
                                                                                            const updated = [...newAssessment.questions];
                                                                                            updated[idx].options[oIdx].text = e.target.value;
                                                                                            setNewAssessment({...newAssessment, questions: updated});
                                                                                        }} style={{ width: '100%', padding: '0.4rem', border: '1px solid #cbd5e1', borderRadius: '4px', boxSizing: 'border-box' }} />
                                                                                    </div>
                                                                                ))}
                                                                            </div>

                                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                                                <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Correct Option:</span>
                                                                                <select value={q.correctAnswer} onChange={e => {
                                                                                    const updated = [...newAssessment.questions];
                                                                                    updated[idx].correctAnswer = e.target.value;
                                                                                    setNewAssessment({...newAssessment, questions: updated});
                                                                                }} style={{ padding: '0.4rem', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                                                                                    <option value="A">A</option>
                                                                                    <option value="B">B</option>
                                                                                    <option value="C">C</option>
                                                                                    <option value="D">D</option>
                                                                                </select>
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </div>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setNewAssessment({
                                                                            ...newAssessment,
                                                                            questions: [...newAssessment.questions, {
                                                                                questionText: '',
                                                                                options: [
                                                                                    { label: 'A', text: '' },
                                                                                    { label: 'B', text: '' },
                                                                                    { label: 'C', text: '' },
                                                                                    { label: 'D', text: '' }
                                                                                ],
                                                                                correctAnswer: 'A'
                                                                            }]
                                                                        });
                                                                    }}
                                                                    style={{ marginTop: '0.8rem', padding: '0.5rem 1rem', background: '#f1f5f9', border: '1px dashed #cbd5e1', color: '#475569', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                                                                >
                                                                    + Add Question
                                                                </button>
                                                            </div>

                                                            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                                                                <button type="button" onClick={() => setShowAddAssessmentModal(false)} className="btn btn-outline">Cancel</button>
                                                                <button type="submit" className="btn btn-primary">Create Assessment</button>
                                                            </div>
                                                        </form>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Assessments List */}
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                {workspaceAssignments.length === 0 ? (
                                                    <p style={{ color: '#64748b', padding: '2rem', textAlign: 'center' }}>No assessments created for this course yet.</p>
                                                ) : (
                                                    workspaceAssignments.map(asm => (
                                                        <div key={asm._id || asm.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxSizing: 'border-box' }}>
                                                            <div>
                                                                <h4 style={{ margin: '0 0 0.5rem 0', color: '#1e293b', fontSize: '1.2rem', fontWeight: '700' }}>{asm.title}</h4>
                                                                <p style={{ color: '#64748b', margin: '0 0 0.8rem 0', fontSize: '0.9rem' }}>{asm.description}</p>
                                                                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#475569' }}>
                                                                    <span>🔑 Code: {asm.assignmentCode || 'N/A'}</span>
                                                                    <span>📅 Due Date: {asm.dueDate ? new Date(asm.dueDate).toLocaleString() : 'N/A'}</span>
                                                                </div>
                                                            </div>
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedAssignmentForReview(asm);
                                                                    fetchAssignmentSubmissions(asm._id || asm.id);
                                                                }}
                                                                style={{ padding: '0.5rem 1rem', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', color: '#475569' }}
                                                            >
                                                                Review Student Submissions
                                                            </button>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    ) : (
                                        <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', width: '100%', background: '#fff', borderRadius: '12px', padding: '1.5rem', border: '1px solid #e2e8f0' }}>
                                            <h3 style={{ margin: '0 0 1rem 0', color: '#1e293b' }}>Student Submissions</h3>
                                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                                <thead>
                                                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                                        <th style={{ padding: '0.8rem', textAlign: 'left', fontSize: '0.85rem', color: '#475569' }}>Student ID / Email</th>
                                                        <th style={{ padding: '0.8rem', textAlign: 'center', fontSize: '0.85rem', color: '#475569' }}>Submission State</th>
                                                        <th style={{ padding: '0.8rem', textAlign: 'center', fontSize: '0.85rem', color: '#475569' }}>Answers Checked</th>
                                                        <th style={{ padding: '0.8rem', textAlign: 'right', fontSize: '0.85rem', color: '#475569' }}>Total Score</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {assignmentSubmissions.length === 0 ? (
                                                        <tr>
                                                            <td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>No student attempts submitted yet for this assessment.</td>
                                                        </tr>
                                                    ) : (
                                                        assignmentSubmissions.map((sub, idx) => (
                                                            <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                                <td style={{ padding: '0.8rem', color: '#1e293b', fontWeight: '600' }}>{sub.student?.email || sub.studentId || 'Student'}</td>
                                                                <td style={{ padding: '0.8rem', textAlign: 'center' }}>
                                                                    <span style={{ display: 'inline-block', padding: '3px 8px', background: '#dcfce7', color: '#15803d', borderRadius: '12px', fontSize: '0.8rem', fontWeight: '600' }}>
                                                                        {sub.status || 'SUBMITTED'}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: '0.8rem', textAlign: 'center', color: '#64748b' }}>{sub.answers?.length || 0} Questions Checked</td>
                                                                <td style={{ padding: '0.8rem', textAlign: 'right', color: '#2563eb', fontWeight: 'bold' }}>{sub.score !== undefined ? sub.score : 'N/A'}</td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                }

                return (
                    <div style={{ boxSizing: 'border-box', display: 'flex', flexDirection: 'column', width: '100%' }}>
                        <div className="flex-between" style={{ marginBottom: '1.5rem', alignItems: 'flex-start' }}>
                            <div>
                                <h2 style={{ margin: 0 }}>Assigned Courses</h2>
                                <p style={{ color: '#666', marginTop: '5px' }}>Manage your curriculum and track approvals.</p>
                            </div>
                            <button onClick={() => setShowDraftForm(true)} className="btn btn-primary flex-center gap-2">
                                <PlusCircle size={18} /> Create New Course
                            </button>
                        </div>

                        {/* Search and Filters */}
                        <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem' }}>
                            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                                <div style={{ flex: 2, minWidth: '200px' }}>
                                    <input
                                        type="text"
                                        placeholder="Search courses..."
                                        value={searchTerm}
                                        onChange={e => setSearchTerm(e.target.value)}
                                        style={{ width: '100%', padding: '0.6rem', borderRadius: '4px', border: '1px solid #ddd' }}
                                    />
                                </div>
                                <div style={{ flex: 1, minWidth: '150px' }}>
                                    <select
                                        value={filterBatch}
                                        onChange={e => setFilterBatch(e.target.value)}
                                        style={{ width: '100%', padding: '0.6rem', borderRadius: '4px', border: '1px solid #ddd' }}
                                    >
                                        <option value="All">All Batches</option>
                                        <option value="2023-27 CSE A">2023-27 CSE A</option>
                                        <option value="2023-27 CSE B">2023-27 CSE B</option>
                                        <option value="2024-28 CSE A">2024-28 CSE A</option>
                                    </select>
                                </div>
                                <div style={{ flex: 1, minWidth: '150px' }}>
                                    <select
                                        value={filterStatus}
                                        onChange={e => setFilterStatus(e.target.value)}
                                        style={{ width: '100%', padding: '0.6rem', borderRadius: '4px', border: '1px solid #ddd' }}
                                    >
                                        <option value="All">All Status</option>
                                        <option value="APPROVE">Approved</option>
                                        <option value="PENDING">Pending Approval</option>
                                        <option value="DRAFT">Draft</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Course List */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem', width: '100%' }}>
                            {filteredCourses.length === 0 ? (
                                <p style={{ textAlign: 'center', color: '#666', padding: '2rem', gridColumn: '1 / -1' }}>No matching courses found.</p>
                            ) : (
                                filteredCourses.map(course => {
                                    const isApproved = course.status === 'APPROVE';
                                    return (
                                        <div
                                            key={course.id || course._id}
                                            onClick={() => {
                                                if (isApproved) {
                                                    setActiveCourseWorkspace(course);
                                                    setWorkspaceTab('lectures');
                                                    fetchWorkspaceData(course._id || course.id);
                                                } else {
                                                    addToast("This course is currently awaiting Admin Approval or is a Draft.", "info");
                                                }
                                            }}
                                            style={{
                                                boxSizing: 'border-box',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                justifyContent: 'space-between',
                                                minHeight: '380px',
                                                background: '#fff',
                                                border: `1px solid #e2e8f0`,
                                                borderRadius: '12px',
                                                overflow: 'hidden',
                                                boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
                                                cursor: isApproved ? 'pointer' : 'default',
                                                position: 'relative'
                                            }}
                                        >
                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                {(() => {
                                                  // 1. SAFELY RESOLVE THE CORRECT DATA NODE LEVEL
                                                  const coreCourseNode = course.course || course.courseId || course;

                                                  // 2. SCAN FOR MULTIPLE POSSIBLE DATABASE IMAGE KEY NAMES
                                                  const resolvedImageUrl = 
                                                    coreCourseNode?.imageUrl || 
                                                    coreCourseNode?.image || 
                                                    course.imageUrl || 
                                                    course.image || 
                                                    "/placeholder-course.png"; // High-quality fallback asset if image truly doesn't exist

                                                  return (
                                                    <div 
                                                      className="faculty-course-image-wrapper" 
                                                      style={{ 
                                                        width: '100%', 
                                                        height: '180px', 
                                                        overflow: 'hidden', 
                                                        backgroundColor: '#f1f5f9',
                                                        borderRadius: '8px 8px 0 0',
                                                        borderBottom: '1px solid #e2e8f0',
                                                        position: 'relative'
                                                      }}
                                                    >
                                                      <img 
                                                        src={resolvedImageUrl} 
                                                        alt={coreCourseNode?.title || "Course Banner"} 
                                                        style={{
                                                          width: '100%',
                                                          height: '100%',
                                                          objectFit: 'cover',
                                                          display: 'block'
                                                        }}
                                                        onError={(e) => {
                                                          // If the URL from the console is broken or returns a 404, fallback gracefully without crashing
                                                          e.currentTarget.src = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500&auto=format&fit=crop&q=60";
                                                        }}
                                                      />
                                                      
                                                      {/* Optional Badge showing Course Code if available */}
                                                      {coreCourseNode?.courseCode && (
                                                        <span style={{
                                                          position: 'absolute',
                                                          top: '12px',
                                                          left: '12px',
                                                          backgroundColor: 'rgba(15, 23, 42, 0.75)',
                                                          color: '#ffffff',
                                                          padding: '4px 8px',
                                                          borderRadius: '4px',
                                                          fontSize: '0.75rem',
                                                          fontWeight: '600',
                                                          backdropFilter: 'blur(4px)'
                                                        }}>
                                                          {coreCourseNode.courseCode}
                                                        </span>
                                                      )}
                                                    </div>
                                                  );
                                                })()}
                                                <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                                        <span style={{
                                                            fontSize: '0.75rem', padding: '3px 8px', borderRadius: '10px',
                                                            background: course.status === 'APPROVE' ? '#d4edda' : course.status === 'PENDING' ? '#fff3cd' : '#e2e3e5',
                                                            color: course.status === 'APPROVE' ? '#155724' : course.status === 'PENDING' ? '#856404' : '#383d41',
                                                            fontWeight: 'bold'
                                                        }}>
                                                            {course.status === 'APPROVE' ? 'Live' : course.status === 'PENDING' ? 'Pending Approval' : 'Draft'}
                                                        </span>
                                                        <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#64748b' }}>
                                                            {course.code || course.courseCode}
                                                        </span>
                                                    </div>
                                                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', color: '#1e293b', fontWeight: '700' }}>{course.title}</h3>
                                                    <p style={{ color: '#64748b', fontSize: '0.85rem', margin: 0, lineHeight: '1.4' }}>{course.description}</p>
                                                </div>
                                            </div>

                                            <div style={{ padding: '1rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                                                {isApproved ? (
                                                    <span style={{ color: '#2563eb', fontWeight: '700', fontSize: '0.9rem' }}>Open Classroom Workspace ➔</span>
                                                ) : (
                                                    <span style={{ color: '#d97706', fontSize: '0.85rem', fontWeight: '600' }}>🔒 Awaiting Approval</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                );
            case 'assessments':
                const filteredAssessments = assessments.filter(a => {
                    const matchesSearch = a.title.toLowerCase().includes(searchTerm.toLowerCase());
                    const matchesBatch = filterBatch === 'All' || (a.batches && a.batches.includes(filterBatch));
                    const matchesStatus = filterStatus === 'All' || a.status === filterStatus;
                    return matchesSearch && matchesBatch && matchesStatus;
                }).sort((a, b) => new Date(b.date) - new Date(a.date));

                if (viewMode === 'create') {
                    return (
                        <div className="card">
                            <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
                                <h2>{currentAssessment.status === 'APPROVE' ? 'View Assessment' : 'Create New Assessment'}</h2>
                                <button onClick={() => setViewMode('list')} className="btn btn-outline">Cancel</button>
                            </div>
                            <form onSubmit={(e) => { e.preventDefault(); }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                    <input type="text" placeholder="Assessment Title" className="input-field" value={currentAssessment.title} onChange={e => setCurrentAssessment({ ...currentAssessment, title: e.target.value })} disabled={currentAssessment.status === 'APPROVE'} required />
                                    <input type="number" placeholder="Duration (mins)" className="input-field" value={currentAssessment.duration} onChange={e => setCurrentAssessment({ ...currentAssessment, duration: e.target.value })} disabled={currentAssessment.status === 'APPROVE'} required />
                                </div>

                                <div style={{ marginBottom: '1rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem' }}>Select Batches</label>
                                    <select multiple className="input-field" disabled={currentAssessment.status === 'APPROVE'} onChange={e => {
                                        const opts = [...e.target.selectedOptions].map(o => o.value);
                                        setCurrentAssessment({ ...currentAssessment, batches: opts });
                                    }}>
                                        <option value="2023-27 CSE A">2023-27 CSE A</option>
                                        <option value="2023-27 CSE B">2023-27 CSE B</option>
                                    </select>
                                </div>

                                {/* Questions Builder */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '2rem' }}>
                                    {currentAssessment.questions.map((q, qIndex) => (
                                        <div key={q.id} className="card" style={{ background: '#f8f9fa', position: 'relative' }}>
                                            <div className="flex-between" style={{ alignItems: 'flex-start', marginBottom: '1rem' }}>
                                                <input
                                                    type="text"
                                                    placeholder="Question Text"
                                                    style={{ flex: 1, padding: '0.8rem', border: 'none', borderBottom: '1px solid #ddd', background: 'transparent', fontSize: '1.1rem' }}
                                                    value={q.text}
                                                    onChange={e => {
                                                        const newQ = [...currentAssessment.questions];
                                                        newQ[qIndex].text = e.target.value;
                                                        setCurrentAssessment({ ...currentAssessment, questions: newQ });
                                                    }}
                                                    disabled={currentAssessment.status === 'APPROVE'}
                                                />
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <input
                                                        type="number"
                                                        placeholder="Marks"
                                                        style={{ width: '60px', padding: '0.5rem', fontWeight: 'bold', color: 'blue', textAlign: 'center', border: '1px solid #ddd', borderRadius: '4px' }}
                                                        value={q.marks}
                                                        onChange={(e) => {
                                                            const newQuestions = [...currentAssessment.questions];
                                                            newQuestions[qIndex] = {
                                                                ...newQuestions[qIndex],
                                                                marks: parseInt(e.target.value, 10) || 0
                                                            };
                                                            setCurrentAssessment({ ...currentAssessment, questions: newQuestions });
                                                        }}
                                                        disabled={currentAssessment.status === 'APPROVE'}
                                                    />
                                                    {currentAssessment.status !== 'APPROVE' && (
                                                        <button onClick={() => {
                                                            const newQ = currentAssessment.questions.filter((_, i) => i !== qIndex);
                                                            setCurrentAssessment({ ...currentAssessment, questions: newQ });
                                                        }} className="btn btn-outline" style={{ color: 'red', border: 'none' }}>
                                                            <Trash size={18} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Options for Radio */}
                                            {q.type === 'radio' && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginLeft: '1rem' }}>
                                                    {q.options.map((opt, oIndex) => (
                                                        <div key={oIndex} className="flex-center gap-2" style={{ justifyContent: 'flex-start' }}>
                                                            <div style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid #ccc' }}></div>
                                                            <input
                                                                type="text"
                                                                placeholder={`Option ${oIndex + 1}`}
                                                                value={opt}
                                                                onChange={(e) => {
                                                                    const newQuestions = [...currentAssessment.questions];
                                                                    newQuestions[qIndex] = {
                                                                        ...newQuestions[qIndex],
                                                                        options: newQuestions[qIndex].options.map((option, idx) => idx === oIndex ? e.target.value : option)
                                                                    };
                                                                    setCurrentAssessment({ ...currentAssessment, questions: newQuestions });
                                                                }}
                                                                disabled={currentAssessment.status === 'APPROVE'}
                                                                style={{ border: 'none', borderBottom: '1px solid #eee', background: 'transparent', width: '80%' }}
                                                            />
                                                            {currentAssessment.status !== 'APPROVE' && (
                                                                <button onClick={() => {
                                                                    const newQuestions = [...currentAssessment.questions];
                                                                    newQuestions[qIndex] = {
                                                                        ...newQuestions[qIndex],
                                                                        options: newQuestions[qIndex].options.filter((_, idx) => idx !== oIndex)
                                                                    };
                                                                    setCurrentAssessment({ ...currentAssessment, questions: newQuestions });
                                                                }} style={{ background: 'none', border: 'none', color: '#999', cursor: 'pointer' }}>x</button>
                                                            )}
                                                        </div>
                                                    ))}
                                                    {currentAssessment.status !== 'APPROVE' && (
                                                        <button onClick={() => {
                                                            const newQuestions = [...currentAssessment.questions];
                                                            newQuestions[qIndex] = {
                                                                ...newQuestions[qIndex],
                                                                options: [...newQuestions[qIndex].options, ""]
                                                            };
                                                            setCurrentAssessment({ ...currentAssessment, questions: newQuestions });
                                                        }} style={{ color: 'var(--primary)', background: 'none', border: 'none', textAlign: 'left', width: 'fit-content', cursor: 'pointer', marginTop: '5px' }}>
                                                            + Add Option
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                {
                                    currentAssessment.status !== 'APPROVE' && (
                                        <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center' }}>
                                            <button onClick={() => {
                                                setCurrentAssessment({
                                                    ...currentAssessment,
                                                    questions: [...currentAssessment.questions, { id: Date.now(), text: "", type: "radio", options: ["Option 1"], marks: 5 }]
                                                });
                                            }} className="btn btn-outline flex-center gap-2" style={{ borderStyle: 'dashed' }}>
                                                <PlusCircle size={20} /> Add Question
                                            </button>
                                        </div>
                                    )
                                }

                                <div className="flex-center gap-2" style={{ justifyContent: 'flex-end', marginTop: '2rem', borderTop: '1px solid #eee', paddingTop: '1rem' }}>
                                    {currentAssessment.status !== 'APPROVE' && (
                                        <>
                                            <button onClick={() => handleSaveAssessment('DRAFT')} className="btn btn-outline"><Save size={18} /> Save as Draft</button>
                                            <button onClick={() => handleSaveAssessment('APPROVE')} className="btn btn-primary"><Send size={18} /> Post Live</button>
                                        </>
                                    )}
                                </div>
                            </form >
                        </div >
                    );
                }

                return (
                    <div>
                        <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
                            <h2 style={{ margin: 0 }}>Assessments</h2>
                            <button onClick={() => {
                                setCurrentAssessment({ title: "", duration: "", batches: [], questions: [], status: "DRAFT" });
                                setViewMode('create');
                            }} className="btn btn-primary flex-center gap-2"><PlusCircle size={18} /> Create New</button>
                        </div>

                        {/* Search and Filters */}
                        <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem' }}>
                            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                                <div style={{ flex: 2, minWidth: '200px' }}>
                                    <input type="text" placeholder="Search assessments..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="input-field" />
                                </div>
                                <div style={{ flex: 1, minWidth: '150px' }}>
                                    <select value={filterBatch} onChange={e => setFilterBatch(e.target.value)} className="input-field">
                                        <option value="All">All Batches</option>
                                        <option value="2023-27 CSE A">2023-27 CSE A</option>
                                    </select>
                                </div>
                                <div style={{ flex: 1, minWidth: '150px' }}>
                                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input-field">
                                        <option value="All">All Status</option>
                                        <option value="APPROVE">Live Now</option>
                                        <option value="DRAFT">Draft</option>
                                        <option value="ENDED">Ended</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gap: '1rem' }}>
                            {filteredAssessments.length === 0 ? <p style={{ textAlign: 'center', color: '#666' }}>No assessments found.</p> : filteredAssessments.map(a => (
                                <div key={a.id} className="card">
                                    <div className="flex-between">
                                        <div>
                                            <div className="flex-center gap-2" style={{ justifyContent: 'flex-start', marginBottom: '0.5rem' }}>
                                                <h3 style={{ margin: 0 }}>{a.title}</h3>
                                                <span style={{
                                                    fontSize: '0.75rem', padding: '2px 8px', borderRadius: '10px',
                                                    background: a.status === 'APPROVE' ? '#d4edda' : a.status === 'DRAFT' ? '#e2e3e5' : '#f8d7da',
                                                    color: a.status === 'APPROVE' ? '#155724' : a.status === 'DRAFT' ? '#383d41' : '#721c24'
                                                }}>{a.status === 'APPROVE' ? 'Live' : a.status}</span>
                                            </div>
                                            <p style={{ color: '#666', margin: 0 }}>
                                                {a.date} • {a.duration} mins • {a.totalMarks || 0} Marks
                                            </p>
                                            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                                                {a.batches && a.batches.map(b => (
                                                    <span key={b} style={{ background: '#f0f0f0', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem' }}>{b}</span>
                                                ))}
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            {a.status === 'DRAFT' ? (
                                                <button onClick={() => { setCurrentAssessment(a); setViewMode('create'); }} className="btn btn-outline" style={{ fontSize: '0.9rem' }}>Edit</button>
                                            ) : (
                                                <button onClick={() => { alert("Viewing responses not implemented in this demo step"); }} className="btn btn-primary" style={{ fontSize: '0.9rem' }}>View Responses</button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'community':
                return (
                    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                        <div style={{ marginBottom: '2rem' }}>
                            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#1e293b' }}>Community Hub</h2>
                            <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>Read campus announcements and publish new post notifications.</p>
                        </div>

                        {/* Create Post Form */}
                        <div style={{ background: '#fff', borderRadius: 14, padding: '1.5rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', marginBottom: '2rem' }}>
                            <h3 style={{ margin: '0 0 1rem', fontSize: '1.1rem', fontWeight: 600, color: '#1e293b' }}>Publish Announcement</h3>
                            <form onSubmit={handleCreatePost} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <div>
                                    <input 
                                        type="text" 
                                        placeholder="Post Title" 
                                        value={postTitle} 
                                        onChange={(e) => setPostTitle(e.target.value)} 
                                        required 
                                        style={{ width: '100%', padding: '0.65rem 0.9rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.9rem', boxSizing: 'border-box' }} 
                                    />
                                </div>
                                <div>
                                    <textarea 
                                        placeholder="Write something to share with the college..." 
                                        value={postDesc} 
                                        onChange={(e) => setPostDesc(e.target.value)} 
                                        required 
                                        style={{ width: '100%', padding: '0.65rem 0.9rem', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.9rem', minHeight: '100px', resize: 'vertical', boxSizing: 'border-box' }} 
                                    />
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                    <button type="submit" disabled={isSubmittingPost || !postTitle.trim() || !postDesc.trim()}
                                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,#6366f1,#4f46e5)', color: '#fff', fontWeight: 600, fontSize: '0.85rem', opacity: (!postTitle.trim() || !postDesc.trim()) ? 0.6 : 1 }}>
                                        <Send size={16} /> Publish Post
                                    </button>
                                </div>
                            </form>
                        </div>

                        {/* Community Feed */}
                        <div style={{ display: 'grid', gap: '1.5rem' }}>
                            {communityPosts.length === 0 ? (
                                <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                                    <h3 style={{ color: '#1e293b', margin: 0 }}>No announcements yet</h3>
                                    <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: 6 }}>Be the first to share an updates with students and staff!</p>
                                </div>
                            ) : (
                                communityPosts.map(post => (
                                    <div key={post._id || post.id} style={{ background: '#fff', borderRadius: 14, padding: '1.5rem', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', borderLeft: '4px solid #6366f1' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1rem' }}>
                                            <div style={{ width: 38, height: 38, borderRadius: '50%', background: '#e0e7ff', color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.9rem' }}>
                                                {(post.author?.name || 'A')[0]}
                                            </div>
                                            <div>
                                                <h4 style={{ margin: 0, color: '#1e293b', fontSize: '0.95rem', fontWeight: 700 }}>{post.title}</h4>
                                                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                                                    By {post.author?.name || 'Campus'} • {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'Recent'}
                                                </span>
                                            </div>
                                        </div>
                                        <p style={{ margin: 0, color: '#475569', fontSize: '0.9rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                                            {post.description}
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                );
            case 'department':
                return (
                    <div>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <h1 style={{ margin: 0 }}>Department Request</h1>
                            <p style={{ color: '#666', marginTop: '0.5rem' }}>Submit a department affiliation request for admin approval.</p>
                        </div>
                        <div className="card" style={{ maxWidth: 560 }}>
                            {deptSuccess && (
                                <div style={{ background: '#dcfce7', color: '#16a34a', borderRadius: 10, padding: '0.85rem 1rem', marginBottom: '1.25rem', fontWeight: 600, fontSize: '0.9rem' }}>
                                    ✓ {deptSuccess}
                                </div>
                            )}
                            <form onSubmit={handleDeptSubmit}>
                                <div style={{ marginBottom: '1.25rem' }}>
                                    <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem', fontSize: '0.875rem', color: '#374151' }}>Department Code *</label>
                                    <select
                                        value={deptForm.deptCode}
                                        onChange={e => setDeptForm(f => ({ ...f, deptCode: e.target.value }))}
                                        style={{ width: '100%', padding: '0.65rem 0.9rem', borderRadius: 8, border: '1px solid #d1d5db', fontSize: '0.9rem', background: '#fff' }}
                                        required
                                    >
                                        <option value="">Select Department Code</option>
                                        {['BTECH', 'MCA', 'BCA', 'BSC', 'MBA', 'BBA', 'BCOM'].map(code => (
                                            <option key={code} value={code}>{code}</option>
                                        ))}
                                    </select>
                                </div>
                                <div style={{ marginBottom: '1.5rem' }}>
                                    <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem', fontSize: '0.875rem', color: '#374151' }}>Department Name *</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Computer Science and Engineering"
                                        value={deptForm.deptName}
                                        onChange={e => setDeptForm(f => ({ ...f, deptName: e.target.value }))}
                                        style={{ width: '100%', padding: '0.65rem 0.9rem', borderRadius: 8, border: '1px solid #d1d5db', fontSize: '0.9rem', boxSizing: 'border-box' }}
                                        required
                                    />
                                </div>
                                <div style={{ background: '#f8fafc', borderRadius: 8, padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.82rem', color: '#64748b' }}>
                                    <strong>Note:</strong> This request will be sent with status <code style={{ background: '#fef3c7', color: '#d97706', padding: '1px 5px', borderRadius: 4 }}>PENDING</code> and must be approved by an Admin.
                                </div>
                                <button
                                    type="submit"
                                    disabled={isDeptSubmitting}
                                    className="btn btn-primary flex-center gap-2"
                                    style={{ width: '100%', justifyContent: 'center' }}
                                >
                                    {isDeptSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                                    {isDeptSubmitting ? 'Submitting...' : 'Submit Department Request'}
                                </button>
                            </form>
                        </div>
                    </div>
                );
            default:
                return <div>Select a tab</div>;
        }
    };

    return (
        <DashboardLayout role="faculty" activeTab={currentTab}>
            {isFetching && (
                <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 100 }}>
                    <Loader2 size={48} className="animate-spin" color="var(--primary)" />
                </div>
            )}
            <div style={{ opacity: isFetching ? 0.6 : 1, pointerEvents: isFetching ? 'none' : 'auto' }}>
                {renderContent()}
            </div>
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            
            {isVideoModalOpen && selectedPreviewVideo && (
              <div 
                className="video-player-backdrop-modal"
                style={{
                  position: 'fixed',
                  top: 0, left: 0, right: 0, bottom: 0,
                  backgroundColor: 'rgba(15, 23, 42, 0.85)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 9999,
                  padding: '1.5rem',
                  backdropFilter: 'blur(8px)'
                }}
                onClick={() => {
                  // Clicking the dark empty space closes the player safely
                  setIsVideoModalOpen(false);
                  setSelectedPreviewVideo(null);
                }}
              >
                <div 
                  className="video-player-container-deck"
                  style={{
                    backgroundColor: '#0f172a',
                    borderRadius: '16px',
                    width: '100%',
                    maxWidth: '840px',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                    overflow: 'hidden',
                    position: 'relative',
                    border: '1px solid #334155'
                  }}
                  onClick={(e) => e.stopPropagation()} // Stop modal from closing when clicking inside the player bounds
                >
                  {/* Top Bar Header controls */}
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    padding: '1rem 1.5rem', 
                    backgroundColor: '#1e293b',
                    borderBottom: '1px solid #334155'
                  }}>
                    <h3 style={{ margin: 0, color: '#f8fafc', fontSize: '1.1rem', fontWeight: '600' }}>
                      📺 Lecture Video Player Preview Workspace
                    </h3>
                    <button 
                      onClick={() => {
                        setIsVideoModalOpen(false);
                        setSelectedPreviewVideo(null);
                      }}
                      style={{
                        backgroundColor: '#ef4444',
                        color: '#ffffff',
                        border: 'none',
                        padding: '0.4rem 0.8rem',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        transition: 'background-color 0.15s ease'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#dc2626'}
                      onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
                    >
                      ✕ Close Player
                    </button>
                  </div>

                  {/* Core Media Interface Engine */}
                  <div style={{ position: 'relative', width: '100%', backgroundColor: '#000000', display: 'flex' }}>
                    <video 
                      src={selectedPreviewVideo}
                      controls
                      autoPlay
                      style={{
                        width: '100%',
                        maxHeight: '480px',
                        objectFit: 'contain',
                        display: 'block'
                      }}
                      controlsList="nodownload" // Optional extra security flag protection rule
                      onError={(e) => {
                        alert("Video Stream Error: The backend video file path cannot be processed or streamed successfully by your browser engine.");
                        setIsVideoModalOpen(false);
                      }}
                    />
                  </div>
                  
                  {/* Footer Interface Instructions Display */}
                  <div style={{ padding: '0.75rem 1.5rem', backgroundColor: '#1e293b', textAlign: 'center', fontSize: '0.8rem', color: '#94a3b8' }}>
                    💡 Use the timeline scrubbing slider to skip chapters, use the speed selection gear to fast-forward, or hit spacebar to play/pause media streams.
                  </div>
                </div>
              </div>
            )}
        </DashboardLayout>
    );
};

export default FacultyDashboard;
