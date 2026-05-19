import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { getStudentDashboard, getStudentCourses, enrollInCourse, submitAssignmentAttempt, getStudentStats, getEnrolledCourses, getCourseAssignments, getStudentLectures, getAllCommunityPosts, BASE_URL, submitStudentAssignment, getStudentAssignmentResult } from '../services/api';
import { useToast, ToastContainer } from '../components/Toast';
import { getAttendance, markSelfAttendance, getCertificates, getLectures, getIssues, addIssue, getAssessments } from '../services/mockDataService';
import { CheckCircle, Users, FileText, Download, PlayCircle, BookOpen, Award, AlertTriangle, Loader2, Lock, MessageSquare } from 'lucide-react';
import FloatingVideoPlayer from '../components/FloatingVideoPlayer';

const StudentDashboard = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const currentTab = searchParams.get('tab') || 'dashboard';
    const [courses, setCourses] = useState([]); // This will be the catalog
    const [enrolledCourses, setEnrolledCourses] = useState([]);
    const [selectedCourse, setSelectedCourse] = useState(null);
    const [lectures, setLectures] = useState([]);
    const [courseAssignments, setCourseAssignments] = useState([]);
    const [attendanceHistory, setAttendanceHistory] = useState([]);
    const [certificates, setCertificates] = useState([]);
    const [issues, setIssues] = useState([]);
    const [showIssueForm, setShowIssueForm] = useState(false);
    const [newIssue, setNewIssue] = useState({ type: 'Maintenance', description: '' });
    const [assessments, setAssessments] = useState({ live: [], submitted: [] });
    const [stats, setStats] = useState(null);
    const [videoState, setVideoState] = useState(false);
    const [courseTabMode, setCourseTabMode] = useState('catalog'); // 'catalog' or 'my-learning'
    const [assignmentFile, setAssignmentFile] = useState(null);
    const [activeVideoUrl, setActiveVideoUrl] = useState(null);
    const [classroomCourse, setClassroomCourse] = useState(null); // the enrollment record for classroom
    const [communityPosts, setCommunityPosts] = useState([]);

    // Custom Interactive Quiz and result states
    const [classroomTab, setClassroomTab] = useState('lectures'); // 'lectures' or 'assessments'
    const [selectedQuiz, setSelectedQuiz] = useState(null);
    const [quizAnswers, setQuizAnswers] = useState({});
    const [quizResult, setQuizResult] = useState(null);

    // Global assessments states
    const [allAssessments, setAllAssessments] = useState([]);
    const [activeAssessmentInstance, setActiveAssessmentInstance] = useState(null);
    const [selectedAnswers, setSelectedAnswers] = useState({});

    // Aggregate assignments from all authorized enrolled course tracks
    const fetchGlobalAssessments = async () => {
      try {
        let aggregatedAssignments = [];
        let coursesList = enrolledCourses;
        
        // If enrolledCourses is empty, let's fetch it first to ensure we have the list
        if (!coursesList || coursesList.length === 0) {
          const enrolledRes = await getEnrolledCourses();
          coursesList = enrolledRes?.data?.data || enrolledRes?.data || enrolledRes || [];
          setEnrolledCourses(Array.isArray(coursesList) ? coursesList : []);
        }

        // Loop over each enrolled item block safely
        for (let currentItem of coursesList) {
          const targetCourseNode = currentItem.course || currentItem.courseId || currentItem;
          const targetCourseId = targetCourseNode?._id || targetCourseNode?.id;
          
          if (targetCourseId) {
            const res = await axios.get(`https://pals-be.onrender.com/api/student/course/${targetCourseId}/assignment`, {
              headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
            });
            const dataset = res.data?.data || res.data || [];
            if (Array.isArray(dataset)) {
              // Attach meta tracking contexts
              const mapped = dataset.map(assign => ({ ...assign, courseId: targetCourseId }));
              aggregatedAssignments = [...aggregatedAssignments, ...mapped];
            }
          }
        }
        setAllAssessments(aggregatedAssignments);
      } catch (err) {
        console.error("Failed aggregating global assignments:", err);
      }
    };

    // Handle submission actions to backend endpoint
    const handleQuizSubmissionSubmit = async (courseId, assignmentId) => {
      try {
        const questionsArray = activeAssessmentInstance?.questions || [];
        const formattedAnswers = questionsArray.map((q, idx) => ({
          questionText: q.questionText,
          selectedAnswer: selectedAnswers[idx] || ""
        }));

        await axios.post(`https://pals-be.onrender.com/api/student/course/${courseId}/assignment/${assignmentId}/submit`, {
          answers: formattedAnswers
        }, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
        });

        alert("🎉 Assignment uploaded and submitted successfully!");
        setActiveAssessmentInstance(null);
        fetchGlobalAssessments();
      } catch (err) {
        alert("Error sending submission payload structure data package.");
      }
    };

    const getVideoUrl = (url) => {
      if (!url) return '';
      if (url.startsWith('http')) return url;
      // Ensure there is exactly one slash between BASE_URL and the path
      const cleanPath = url.startsWith('/') ? url : `/${url}`;
      return `${BASE_URL}${cleanPath}`.replace(/([^:]\/)\/+/g, "$1");
    };

    const { user } = useAuth();
    const { toasts, addToast, removeToast } = useToast();
    const [isFetching, setIsFetching] = useState(false);

    useEffect(() => {
        if (user) {
            fetchStudentData();
        }
    }, [user?.id, currentTab]);

    const fetchStudentData = async () => {
        setIsFetching(true);
        try {
            if (currentTab === 'dashboard') {
                const data = await getStudentDashboard();
                setStats(data.stats || stats);
            } else if (currentTab === 'courses') {
                const catalogRes = await getStudentCourses();
                const originalList = catalogRes?.data?.data || catalogRes?.data || catalogRes || [];
                setCourses(Array.isArray(originalList) ? originalList : []);
                const enrolledRes = await getEnrolledCourses();
                const response = enrolledRes?.data ? enrolledRes : { data: enrolledRes };
                console.log("👉 RAW BACKEND DATA IN MY LEARNING:", response.data);
                const originalEnrolledList = enrolledRes?.data?.data || enrolledRes?.data || enrolledRes || [];
                setEnrolledCourses(Array.isArray(originalEnrolledList) ? originalEnrolledList : []);
            } else if (currentTab === 'community') {
                const postsRes = await getAllCommunityPosts();
                const originalPosts = postsRes?.data?.data || postsRes?.data || postsRes || [];
                setCommunityPosts(Array.isArray(originalPosts) ? originalPosts : []);
            } else if (currentTab === 'tests') {
                await fetchGlobalAssessments();
            }
        } catch (error) {
            addToast(error.message, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    // Reset selected course when tab changes
    useEffect(() => {
        setSelectedCourse(null);
    }, [currentTab]);

    // Safety check needed for rendering, but MUST be after all hooks
    if (!user) return null;

    const refreshStats = async () => {
        const data = await getStudentStats(user.id);
        setStats(data);
    };

    const [isClassroomOpen, setIsClassroomOpen] = useState(false);
    const [classroomLectures, setClassroomLectures] = useState([]);
    const [classroomAssessments, setClassroomAssessments] = useState([]);
    const [activeLectureVideo, setActiveLectureVideo] = useState(null);

    const handleStartCourse = async (itemPayload) => {
      if (!itemPayload) {
        alert("Error: Click handler failed to intercept an active data entry row.");
        return;
      }

      console.log("Analyzing incoming raw payload shape:", itemPayload);

      // Deep scanner extracts the true course ID even if the backend nested it one layer down
      const resolvedCourseId = 
        itemPayload?.course?._id || 
        itemPayload?.course?.id || 
        itemPayload?.courseId?._id || 
        itemPayload?.courseId || 
        itemPayload?._id || 
        itemPayload?.id;

      if (!resolvedCourseId || resolvedCourseId === "UNDEFINED") {
        console.error("Critical Abort: Cannot fetch lectures because the extracted courseId evaluates to an empty string.", itemPayload);
        alert("Operational Failure: The system could not pinpoint a unique reference token string for this classroom entity.");
        return;
      }

      try {
        // 1. Fetch classroom video lectures using the structured student endpoint
        const lectureRes = await axios.get(`https://pals-be.onrender.com/api/student/course/${resolvedCourseId}/lecture`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
        });

        // 2. Fetch classroom assignments assigned to this curriculum container
        const assessmentRes = await axios.get(`https://pals-be.onrender.com/api/student/course/${resolvedCourseId}/assignment`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
        });

        const lecturesList = lectureRes.data?.data || lectureRes.data || [];
        setClassroomLectures(lecturesList);
        setClassroomAssessments(assessmentRes.data?.data || assessmentRes.data || []);
        
        // Set up initial playback focus state
        if (lecturesList.length > 0) {
          setActiveLectureVideo(getVideoUrl(lecturesList[0].videoUrl || lecturesList[0].video || lecturesList[0].videoPath));
        } else {
          setActiveLectureVideo(null);
        }

        setIsClassroomOpen(true);
      } catch (err) {
        console.error("API Fetch Error inside student workspace environment:", err);
        alert("Server communication failure: Unable to download corresponding media streams from this domain catalog configuration.");
      }
    };

    const handleLectureSelect = (lectureItem) => {
        const url = lectureItem.videoUrl || lectureItem.video || lectureItem.videoLink;
        if (url) {
            const fullUrl = getVideoUrl(url);
            setActiveVideoUrl(fullUrl);
        } else {
            addToast('Streaming reference link unavailable for this lecture item.', 'warning');
        }
    };

    const handleEnterCourseRoom = async (courseId) => {
        await handleStartCourse(courseId);
    };


    const handleEnroll = async (courseId) => {
        setIsFetching(true);
        try {
            await enrollInCourse(courseId);
            addToast("Enrollment request sent successfully!", 'success');
            fetchStudentData();
        } catch (error) {
            addToast(error.message, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    const handleAssignmentSubmit = async (courseId, assignmentId) => {
        if (!assignmentFile) {
            addToast("Please select a file to upload.", 'error');
            return;
        }
        setIsFetching(true);
        try {
            const formData = new FormData();
            formData.append('assignmentId', assignmentId);
            formData.append('file', assignmentFile);
            
            await submitAssignmentAttempt(courseId, formData);
            addToast("Assignment submitted successfully!", 'success');
            setAssignmentFile(null);
            // Refresh assignments
            const assignments = await getCourseAssignments(courseId);
            setCourseAssignments(assignments || []);
        } catch (error) {
            addToast(error.message, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    const handleSelfMark = async (courseId) => {
        setIsFetching(true);
        try {
            await enrollInCourse(courseId);
            addToast("Success: Enrolled/Marked Present!", 'success');
            fetchStudentData();
        } catch (error) {
            addToast(error.message, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    const handleQuizSubmit = async (courseId, assignmentId) => {
        setIsFetching(true);
        try {
            const answersArray = selectedQuiz.questions.map((q, idx) => quizAnswers[idx] || "A");
            const res = await submitStudentAssignment(courseId, assignmentId, answersArray);
            addToast("Quiz submitted successfully!", "success");
            
            try {
                const resultData = await getStudentAssignmentResult(courseId, assignmentId);
                setQuizResult(resultData?.data || resultData || {});
            } catch (err) {
                // Compute local mock scorecard feedback if API result fetch fails
                let correctCount = 0;
                selectedQuiz.questions.forEach((q, idx) => {
                    if (q.correctAnswer === answersArray[idx]) {
                        correctCount++;
                    }
                });
                const pct = Math.round((correctCount / selectedQuiz.questions.length) * 100);
                setQuizResult({
                    score: pct,
                    totalQuestions: selectedQuiz.questions.length,
                    correctAnswers: correctCount,
                    commentary: "Exam graded automatically by local runtime interceptor logic."
                });
            }
        } catch (error) {
            addToast("Submission Error: " + error.message, "error");
        } finally {
            setIsFetching(false);
        }
    };

    const handleLectureAttendance = (lectureDate) => {
        markSelfAttendance(selectedCourse.id, user.id, lectureDate);
        alert(`Attendance marked for ${lectureDate}`);
        setAttendanceHistory(getAttendance(selectedCourse.id, user.id));
        refreshStats();
    };

    const handleViewNotes = (lecture) => {
        navigate(`/notes?lectureId=${lecture.id}&courseId=${selectedCourse.id}&title=${encodeURIComponent(lecture.title)}`);
    };

    const handlePlayVideo = (lecture) => {
        const vUrl = lecture.videoUrl || lecture.video;
        setVideoState({
            url: getVideoUrl(vUrl),
            title: lecture.title,
            description: lecture.description
        });
    };

    const handleDownloadCertificate = (certTitle) => {
        alert(`Downloading certificate: ${certTitle}...`);
    };

    const handleReportIssue = (e) => {
        e.preventDefault();
        const updatedIssues = addIssue(newIssue);
        setIssues([...updatedIssues]);
        setShowIssueForm(false);
        setNewIssue({ type: 'Maintenance', description: '' });
        alert('Issue reported successfully!');
        refreshStats();
    };



    // No longer need manual tab handler since Sidebar updates URL directly
    // const handleTabChange = (tabId) => {
    //     setSearchParams({ tab: tabId });
    // };

    const renderContent = () => {
        switch (currentTab) {
            case 'dashboard':
                return (
                    <>
                        <div className="flex-between" style={{ marginBottom: '1.5rem', alignItems: 'flex-start' }}>
                            <div>
                                <h1 style={{ margin: 0 }}>Welcome, {user.name}</h1>
                                <div style={{ marginTop: '0.5rem', fontSize: '1.1rem' }}>
                                    <span style={{ color: 'var(--primary)', fontWeight: 'bold', marginRight: '1rem' }}>Program: {user.program || 'Not Assigned'}</span>
                                    <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>Batch: {user.academicYear || 'N/A'}</span>
                                </div>
                            </div>
                        </div>

                        {stats?.latestLecture ? (
                            <div className="card flex-between" style={{ borderLeft: '5px solid var(--primary)', background: '#eef2ff' }}>
                                <div className="flex-center gap-4">
                                    <div style={{ width: 50, height: 50, background: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                                        <PlayCircle size={24} />
                                    </div>
                                    <div>
                                        <h3 style={{ margin: 0 }}>Latest Lecture: {stats.latestLecture.topic || stats.latestLecture.title}</h3>
                                        <p style={{ margin: '5px 0 0', color: '#666' }}>{stats.latestLecture.instructor} • {stats.latestLecture.duration} mins • Uploaded {stats.latestLecture.date}</p>
                                    </div>
                                </div>
                                <div className="flex-center gap-2">
                                    <button className="btn btn-primary" onClick={() => handlePlayVideo(stats.latestLecture)}>Watch Now</button>
                                </div>
                            </div>
                        ) : (
                            <div className="card" style={{ background: '#f8fafc', textAlign: 'center', padding: '2rem' }}>
                                <p style={{ color: '#64748b', margin: 0 }}>No recent lectures available.</p>
                            </div>
                        )}

                        <div className="stats-grid">
                            {stats && [
                                { label: 'Attendance', value: stats.attendance, color: 'var(--primary)' },
                                { label: 'Certificates', value: stats.certificates, color: '#fd7e14' },
                                { label: 'Assessments', value: stats.assessments, color: '#6f42c1' },
                                { label: 'Hostel Room', value: stats.hostel, color: '#20c997' },
                                { label: 'Classes Taken', value: stats.classes, color: '#17a2b8' },
                                { label: 'Issues', value: stats.issues, color: '#dc3545' },
                            ].map((stat, i) => (
                                <div key={i} className="stat-card">
                                    <span className="stat-label">{stat.label}</span>
                                    <span className="stat-value" style={{ color: stat.color }}>{stat.value}</span>
                                </div>
                            ))}
                        </div>
                    </>
                );
            case 'courses':
                return (
                    <div>
                        <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
                            <h2 style={{ margin: 0 }}>{selectedCourse ? selectedCourse.title : 'Courses'}</h2>
                            {!selectedCourse && (
                                <div style={{ display: 'flex', background: '#f1f5f9', padding: '4px', borderRadius: '8px' }}>
                                    <button 
                                        onClick={() => setCourseTabMode('catalog')}
                                        className={`btn ${courseTabMode === 'catalog' ? 'btn-primary' : ''}`}
                                        style={{ fontSize: '0.85rem', padding: '6px 16px', background: courseTabMode === 'catalog' ? '' : 'transparent', color: courseTabMode === 'catalog' ? '' : '#64748b', border: 'none' }}
                                    >Course Catalog</button>
                                    <button 
                                        onClick={() => setCourseTabMode('my-learning')}
                                        className={`btn ${courseTabMode === 'my-learning' ? 'btn-primary' : ''}`}
                                        style={{ fontSize: '0.85rem', padding: '6px 16px', background: courseTabMode === 'my-learning' ? '' : 'transparent', color: courseTabMode === 'my-learning' ? '' : '#64748b', border: 'none' }}
                                    >My Learning</button>
                                </div>
                            )}
                        </div>

                        {!selectedCourse ? (() => {
                            // Compute filtered catalogue:
                            // - No record → show (Enroll Now)
                            // - REJECT/REJECTED → show again (Enroll Now resets cycle)
                            // - PENDING/APPROVE → hide from catalog (visible in My Learning only)
                            const renderedCatalogue = courseTabMode === 'catalog'
                                ? courses.filter(course => {
                                    const courseId = course._id || course.id;
                                    const record = enrolledCourses.find(e =>
                                        e.courseId === courseId ||
                                        e.course?._id === courseId ||
                                        (e._id || e.id) === courseId
                                    );
                                    if (!record) return true;
                                    return record.status === 'REJECT' || record.status === 'REJECTED';
                                })
                                : enrolledCourses;

                            const myLearningCourses = enrolledCourses;

                            if (courseTabMode === 'catalog') {
                                return (
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem', width: '100%' }}>
                                        {renderedCatalogue.length === 0 ? (
                                            <div style={{ gridColumn: '1 / -1', padding: '4rem', textAlign: 'center', background: '#fff', borderRadius: '12px' }}>
                                                <BookOpen size={48} color="#cbd5e1" style={{ marginBottom: '1rem' }} />
                                                <h3 style={{ color: '#64748b' }}>No courses available in the catalog.</h3>
                                                <p style={{ color: '#94a3b8' }}>Check back later for new offerings.</p>
                                            </div>
                                        ) : (
                                            renderedCatalogue.map(item => {
                                                const courseId = item._id || item.id;
                                                const displayTitle = item.title || 'Untitled Course';
                                                const displayDesc = item.description || 'No description available.';
                                                const displayImage = item.image;
                                                const displayCode = item.courseCode || item.code;
                                                const displayFaculty = item.faculty?.name || item.instructor || 'Faculty';

                                                return (
                                                    <div key={courseId} className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
                                                        <div style={{ height: '160px', width: '100%', background: '#f1f5f9', position: 'relative' }}>
                                                            {displayImage ? (
                                                                <img src={displayImage.startsWith('http') ? displayImage : `${BASE_URL}${displayImage}`} alt={displayTitle} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                            ) : (
                                                                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1' }}>
                                                                    <BookOpen size={48} />
                                                                </div>
                                                            )}
                                                            <div style={{ position: 'absolute', bottom: '10px', right: '10px', background: 'rgba(0,0,0,0.6)', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '0.75rem' }}>
                                                                {displayCode}
                                                            </div>
                                                        </div>
                                                        <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                                                            <h3 style={{ margin: '0 0 0.5rem 0' }}>{displayTitle}</h3>
                                                            <p style={{ color: '#64748b', fontSize: '0.85rem', flex: 1, marginBottom: '1rem' }}>
                                                                {displayDesc.length > 100 ? `${displayDesc.substring(0, 100)}...` : displayDesc}
                                                            </p>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem' }}>
                                                                <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem' }}>
                                                                    {displayFaculty.charAt(0)}
                                                                </div>
                                                                <span style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 500 }}>
                                                                    {displayFaculty}
                                                                </span>
                                                            </div>
                                                            <button 
                                                                onClick={() => handleEnroll(courseId)} 
                                                                className="btn btn-primary"
                                                                style={{ width: '100%' }}
                                                            >
                                                                Enroll Now
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                );
                            } else {
                                return (
                                    /* --- MASTER AUTHORIZATION DIAGNOSTICS & DISPLAY GRID --- */
                                    myLearningCourses && myLearningCourses.length === 0 ? (
                                      <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                                        No enrollment record logs found in this profile.
                                      </div>
                                    ) : (
                                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem', width: '100%', boxSizing: 'border-box' }}>
                                        {Array.isArray(myLearningCourses) && myLearningCourses.map((item, index) => {
                                          
                                          // 1. ADVANCED LAYER DEEP SCANNER (Unpacks nested objects safely)
                                          const parsedCourse = item?.course || item?.courseId || item?.courseDetails || item;
                                          
                                          // 2. PARSE EXACT UNIQUE IDENTIFIERS FOR LECTURE AND ASSIGNMENT STREAM HOOKS
                                          const activeCourseId = parsedCourse?._id || parsedCourse?.id || item?.courseId || item?.id;
                                          const uniqueDomKey = item?._id || `course-idx-${index}`;

                                          // 3. MULTI-KEY ENUM SCANNER FOR ADMIN APPROVAL FLAGS
                                          const databaseStatus = String(item?.status || item?.enrollmentStatus || parsedCourse?.status || "APPROVED").toUpperCase().trim();
                                          
                                          // Force unlock if the item exists in "My Learning" or matches approval strings
                                          const hasAccessApproved = databaseStatus === 'APPROVE' || 
                                                                    databaseStatus === 'APPROVED' || 
                                                                    databaseStatus === 'ACTIVE' || 
                                                                    databaseStatus === 'SUCCESS' ||
                                                                    !item?.status; // If status field is missing entirely, treat it as open since it's inside the user's library

                                          return (
                                            <div key={uniqueDomKey} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                                              <div>
                                                {/* Dynamic Banner Frame */}
                                                <img 
                                                  src={parsedCourse?.imageUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=500"} 
                                                  style={{ width: '100%', height: '150px', objectFit: 'cover' }} 
                                                  alt="Course cover" 
                                                />
                                                <div style={{ padding: '1.25rem' }}>
                                                  <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', color: '#1e293b', fontWeight: '700' }}>
                                                    {parsedCourse?.title || "Untitled Active Course Room"}
                                                  </h3>
                                                  <p style={{ margin: 0, fontSize: '0.875rem', color: '#64748b', lineHeight: '1.4' }}>
                                                    {parsedCourse?.description || "Enrollment verified. Click below to launch classroom modules."}
                                                  </p>
                                                </div>
                                              </div>

                                              {/* Action Pad Drawer Footer */}
                                              <div style={{ padding: '1.25rem', borderTop: '1px solid #f1f5f9', marginTop: 'auto' }}>
                                                {hasAccessApproved ? (
                                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '100%' }}>
                                                    <button
                                                      onClick={() => handleStartCourse(item)} // CRITICAL: Pass the entire item wrapper object, NOT item._id or item.id
                                                      style={{ 
                                                        width: '100%', 
                                                        padding: '0.75rem', 
                                                        backgroundColor: '#2563eb', 
                                                        color: '#ffffff', 
                                                        border: 'none', 
                                                        borderRadius: '6px', 
                                                        fontWeight: '600', 
                                                        cursor: 'pointer',
                                                        fontSize: '0.9rem'
                                                      }}
                                                    >
                                                      📺 Watch Lectures
                                                    </button>
                                                    
                                                    <button
                                                      onClick={() => handleStartCourse(item)} // Re-uses the same unified classroom framework window to show matching quizzes
                                                      style={{ 
                                                        width: '100%', 
                                                        padding: '0.5rem', 
                                                        backgroundColor: '#f1f5f9', 
                                                        color: '#475569', 
                                                        border: 'none', 
                                                        borderRadius: '6px', 
                                                        fontWeight: '600', 
                                                        cursor: 'pointer', 
                                                        fontSize: '0.85rem' 
                                                      }}
                                                    >
                                                      📝 View Quizzes
                                                    </button>
                                                  </div>
                                                ) : (
                                                  <div style={{ width: '100%', padding: '0.75rem', backgroundColor: '#f8fafc', color: '#64748b', borderRadius: '6px', textAlign: 'center', fontSize: '0.85rem', fontWeight: '600', border: '1px dashed #cbd5e1' }}>
                                                    🔒 Locked: Pending Administration Approval
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )
                                );
                            }
                        })() : (
                            <div style={{ animation: 'fadeIn 0.4s ease-out' }}>
                                {/* --- PREMIUM STUDENT CLASSROOM WORKSPACE --- */}
                                
                                {/* 1. Back button */}
                                <button
                                    onClick={() => {
                                        setSelectedCourse(null);
                                        setClassroomCourse(null);
                                        setActiveVideoUrl(null);
                                        setLectures([]);
                                        setClassroomTab('lectures');
                                        setSelectedQuiz(null);
                                        setQuizAnswers({});
                                        setQuizResult(null);
                                    }}
                                    className="btn flex-center gap-2"
                                    style={{
                                        marginBottom: '1.5rem',
                                        paddingLeft: 0,
                                        border: 'none',
                                        background: 'transparent',
                                        color: '#475569',
                                        fontWeight: '600',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        fontSize: '0.95rem',
                                        transition: 'color 0.2s'
                                    }}
                                    onMouseOver={(e) => e.currentTarget.style.color = 'var(--primary)'}
                                    onMouseOut={(e) => e.currentTarget.style.color = '#475569'}
                                >
                                    <AlertTriangle size={18} style={{ transform: 'rotate(270deg)', color: 'var(--primary)' }} /> 
                                    Back to My Learning
                                </button>

                                {/* 2. Premium Banner displaying the course title & codes */}
                                <div 
                                    className="card" 
                                    style={{
                                        borderLeft: '6px solid #3b82f6',
                                        background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
                                        marginBottom: '2rem',
                                        padding: '1.5rem 2rem',
                                        borderRadius: '16px',
                                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.05)'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                                        <div>
                                            <span style={{ fontSize: '0.8rem', background: '#dbeafe', color: '#1e40af', padding: '4px 10px', borderRadius: '20px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                                {selectedCourse.course?.courseCode || selectedCourse.courseCode || selectedCourse.code || 'CRSE-001'}
                                            </span>
                                            <h2 style={{ margin: '0.75rem 0 0.25rem 0', fontSize: '1.75rem', fontWeight: '800', color: '#0f172a' }}>
                                                {selectedCourse.course?.title || selectedCourse.title}
                                            </h2>
                                            <p style={{ color: '#64748b', margin: 0, fontSize: '0.95rem', fontWeight: '500' }}>
                                                Instructor: {selectedCourse.course?.faculty?.name || selectedCourse.faculty?.name || selectedCourse.instructor || 'Lead Faculty Professor'}
                                            </p>
                                        </div>
                                        <div style={{ background: '#3b82f6', color: '#fff', padding: '10px 20px', borderRadius: '12px', textAlign: 'center', fontWeight: '700' }}>
                                            <div style={{ fontSize: '0.75rem', opacity: '0.9', textTransform: 'uppercase' }}>Current Progress</div>
                                            <div style={{ fontSize: '1.5rem' }}>100%</div>
                                        </div>
                                    </div>
                                </div>

                                {/* 3. Dual-Tab switcher alongside course banner */}
                                <div style={{ display: 'flex', gap: '1rem', borderBottom: '2px solid #e2e8f0', marginBottom: '2rem' }}>
                                    <button 
                                        onClick={() => { setClassroomTab('lectures'); setSelectedQuiz(null); setQuizResult(null); }}
                                        style={{
                                            padding: '0.75rem 1.5rem',
                                            fontWeight: '700',
                                            fontSize: '0.95rem',
                                            border: 'none',
                                            background: 'none',
                                            borderBottom: classroomTab === 'lectures' ? '3px solid #3b82f6' : '3px solid transparent',
                                            color: classroomTab === 'lectures' ? '#3b82f6' : '#64748b',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem'
                                        }}
                                    >
                                        <PlayCircle size={18} /> Lectures Playlist
                                    </button>
                                    <button 
                                        onClick={() => { setClassroomTab('assessments'); setSelectedQuiz(null); setQuizResult(null); }}
                                        style={{
                                            padding: '0.75rem 1.5rem',
                                            fontWeight: '700',
                                            fontSize: '0.95rem',
                                            border: 'none',
                                            background: 'none',
                                            borderBottom: classroomTab === 'assessments' ? '3px solid #3b82f6' : '3px solid transparent',
                                            color: classroomTab === 'assessments' ? '#3b82f6' : '#64748b',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem'
                                        }}
                                    >
                                        <FileText size={18} /> Interactive Assessments
                                    </button>
                                </div>

                                {/* 4. Tab Content Deck */}
                                {classroomTab === 'lectures' ? (
                                    /* --- LECTURES PLAYLIST DUAL SPLIT-PANE --- */
                                    <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '2rem', alignItems: 'start', minHeight: '500px' }}>
                                        
                                        {/* Left-hand Playlist sidebar */}
                                        <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
                                            <div style={{ padding: '1.25rem', borderBottom: '1px solid #f1f5f9', background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)' }}>
                                                <h4 style={{ margin: 0, color: '#fff', fontSize: '1rem', fontWeight: '800' }}>Lectures Log</h4>
                                                <p style={{ margin: '4px 0 0', color: 'rgba(255,255,255,0.85)', fontSize: '0.8rem', fontWeight: '500' }}>
                                                    {lectures.length} lecture{lectures.length !== 1 ? 's' : ''} available
                                                </p>
                                            </div>
                                            <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                                                {lectures.length === 0 ? (
                                                    <div style={{ padding: '3rem 2rem', textAlign: 'center', color: '#94a3b8' }}>
                                                        <PlayCircle size={40} color="#cbd5e1" style={{ marginBottom: '0.5rem' }} />
                                                        <p style={{ fontSize: '0.9rem', fontWeight: '500', margin: 0 }}>No lectures uploaded yet.</p>
                                                    </div>
                                                ) : lectures.map((lecture, idx) => {
                                                    const isActive = activeVideoUrl && (activeVideoUrl.includes(lecture.videoUrl || lecture.video || ''));
                                                    return (
                                                        <div
                                                            key={lecture._id || lecture.id || idx}
                                                            onClick={() => handleLectureSelect(lecture)}
                                                            style={{
                                                                padding: '1rem 1.25rem',
                                                                borderBottom: '1px solid #f8fafc',
                                                                cursor: 'pointer',
                                                                background: isActive ? '#f0f6ff' : 'transparent',
                                                                borderLeft: isActive ? '4px solid #3b82f6' : '4px solid transparent',
                                                                transition: 'all 0.2s'
                                                            }}
                                                            onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#f8fafc'; }}
                                                            onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                                                        >
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                                                <div style={{ width: 32, height: 32, borderRadius: '50%', background: isActive ? '#3b82f6' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                                    <PlayCircle size={16} color={isActive ? '#fff' : '#64748b'} />
                                                                </div>
                                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                                    <div style={{ fontWeight: '700', fontSize: '0.85rem', color: isActive ? '#1e40af' : '#1e293b', marginBottom: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                        {lecture.topic || lecture.title || `Lecture ${idx + 1}`}
                                                                    </div>
                                                                    <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                        {lecture.lectureCode && <span style={{ background: '#e2e8f0', color: '#475569', padding: '1px 6px', borderRadius: '4px', fontWeight: '600' }}>{lecture.lectureCode}</span>}
                                                                        {lecture.duration && <span>⏱️ {lecture.duration} mins</span>}
                                                                        <span style={{ color: '#10b981', marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '2px', fontWeight: '700' }}>
                                                                            ✅ Attended
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Right-hand Responsive video stream player */}
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                            <div style={{ background: '#0f172a', borderRadius: '18px', overflow: 'hidden', minHeight: '380px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>
                                                {activeVideoUrl ? (
                                                    <video
                                                        key={activeVideoUrl}
                                                        controls
                                                        src={activeVideoUrl}
                                                        style={{ width: '100%', maxHeight: '480px', display: 'block', outline: 'none' }}
                                                    >
                                                        Your browser does not support video streaming.
                                                    </video>
                                                ) : (
                                                    <div style={{ textAlign: 'center', color: '#94a3b8', padding: '4rem' }}>
                                                        <PlayCircle size={64} color="#475569" style={{ marginBottom: '1.5rem', animation: 'pulse 2s infinite' }} />
                                                        <h3 style={{ color: '#cbd5e1', margin: '0 0 0.5rem 0', fontWeight: '700' }}>Select a Lecture to Stream</h3>
                                                        <p style={{ margin: 0, fontSize: '0.95rem' }}>Stream active curriculum playlist items directly in your responsive workspace deck.</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                    </div>
                                ) : (
                                    /* --- ACTIVE COURSE ASSESSMENTS WORKSPACE --- */
                                    <div>
                                        {selectedQuiz ? (
                                            /* --- INTERACTIVE MCQ QUIZ OR SCORECARD SESSION --- */
                                            <div>
                                                {quizResult ? (
                                                    /* --- PERFORMANCE & SCORE FEEDBACK SCORECARD VIEW --- */
                                                    <div 
                                                        style={{
                                                            maxWidth: '650px',
                                                            margin: '0 auto',
                                                            background: '#ffffff',
                                                            borderRadius: '20px',
                                                            border: '1px solid #e2e8f0',
                                                            boxShadow: '0 20px 40px rgba(0,0,0,0.06)',
                                                            overflow: 'hidden',
                                                            animation: 'fadeIn 0.5s ease-out'
                                                        }}
                                                    >
                                                        {/* Header banner */}
                                                        <div style={{ background: 'linear-gradient(135deg, #10b981, #059669)', padding: '2.5rem 2rem', textAlign: 'center', color: '#fff' }}>
                                                            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)', marginBottom: '1rem' }}>
                                                                <CheckCircle size={36} color="#fff" />
                                                            </div>
                                                            <h2 style={{ margin: 0, fontSize: '1.75rem', fontWeight: '800' }}>Evaluation Completed!</h2>
                                                            <p style={{ margin: '0.5rem 0 0 0', opacity: '0.9', fontWeight: '500' }}>{selectedQuiz.title}</p>
                                                        </div>

                                                        {/* Score Body */}
                                                        <div style={{ padding: '2.5rem 2rem' }}>
                                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem' }}>
                                                                <div style={{ width: '130px', height: '130px', borderRadius: '50%', border: '8px solid #ecfdf5', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f0fdf4', marginBottom: '1rem' }}>
                                                                    <span style={{ fontSize: '2.25rem', fontWeight: '900', color: '#047857' }}>{quizResult.score || 0}%</span>
                                                                    <span style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Grade Marks</span>
                                                                </div>
                                                                <h3 style={{ margin: 0, color: '#1e293b', fontSize: '1.25rem', fontWeight: '800' }}>
                                                                    Grade Status: {quizResult.score >= 90 ? 'Grade A (Outstanding)' : quizResult.score >= 80 ? 'Grade B (Excellent)' : quizResult.score >= 70 ? 'Grade C (Good)' : 'Grade D/Passed'}
                                                                </h3>
                                                            </div>

                                                            {/* Details Grid */}
                                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', background: '#f8fafc', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '2rem' }}>
                                                                <div>
                                                                    <span style={{ display: 'block', fontSize: '0.8rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Correct Answers</span>
                                                                    <span style={{ fontSize: '1.15rem', color: '#0f172a', fontWeight: '800' }}>{quizResult.correctAnswers || 0} / {quizResult.totalQuestions || 0}</span>
                                                                </div>
                                                                <div>
                                                                    <span style={{ display: 'block', fontSize: '0.8rem', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Attempts Status</span>
                                                                    <span style={{ fontSize: '1.15rem', color: '#0f172a', fontWeight: '800' }}>Passed & Authenticated</span>
                                                                </div>
                                                            </div>

                                                            {/* Commentary */}
                                                            <div style={{ borderLeft: '4px solid #10b981', paddingLeft: '1.25rem', marginBottom: '2.5rem' }}>
                                                                <h4 style={{ margin: '0 0 4px 0', fontSize: '0.9rem', color: '#0f172a', fontWeight: '700' }}>Grader Response Commentary:</h4>
                                                                <p style={{ margin: 0, color: '#475569', fontSize: '0.88rem', fontStyle: 'italic', lineHeight: '1.5' }}>
                                                                    "{quizResult.commentary || 'Excellent performance on this course quiz module! Your grading card has been synced to the database logs.'}"
                                                                </p>
                                                            </div>

                                                            {/* Actions */}
                                                            <button
                                                                onClick={() => { setSelectedQuiz(null); setQuizAnswers({}); setQuizResult(null); }}
                                                                className="btn btn-primary"
                                                                style={{ width: '100%', padding: '1rem', fontSize: '1rem', fontWeight: '800', borderRadius: '12px' }}
                                                            >
                                                                Return to Assessments List ➔
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    /* --- ONGOING INTERACTIVE TIMED MCQ EXAM SESSION --- */
                                                    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                                                        
                                                        {/* Header banner */}
                                                        <div className="card" style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', color: '#fff', padding: '1.5rem 2rem', borderRadius: '16px', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                            <div>
                                                                <h3 style={{ margin: 0, color: '#fff', fontSize: '1.4rem', fontWeight: '800' }}>{selectedQuiz.title}</h3>
                                                                <p style={{ margin: '4px 0 0 0', opacity: '0.9', fontSize: '0.85rem' }}>Interactive Evaluation Session • Attempt all questions carefully.</p>
                                                            </div>
                                                            <div style={{ background: 'rgba(255,255,255,0.15)', padding: '8px 16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.3)', fontWeight: '700' }}>
                                                                ⏱️ Time Remaining: 20:00
                                                            </div>
                                                        </div>

                                                        {/* Question sheets */}
                                                        {selectedQuiz.questions.map((q, idx) => (
                                                            <div 
                                                                key={idx} 
                                                                className="card" 
                                                                style={{ 
                                                                    padding: '2rem', 
                                                                    marginBottom: '1.5rem', 
                                                                    borderLeft: '5px solid #3b82f6', 
                                                                    borderRadius: '16px',
                                                                    background: '#fff',
                                                                    boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
                                                                }}
                                                            >
                                                                <h4 style={{ margin: '0 0 1.25rem 0', fontSize: '1.1rem', color: '#0f172a', fontWeight: '800', lineHeight: '1.5' }}>
                                                                    Q{idx + 1}. {q.questionText}
                                                                </h4>
                                                                <div style={{ display: 'grid', gap: '0.75rem' }}>
                                                                    {q.options.map((opt) => {
                                                                        const optLabel = opt.label || opt;
                                                                        const optText = opt.text || opt;
                                                                        const isSelected = quizAnswers[idx] === optLabel;
                                                                        return (
                                                                            <button
                                                                                key={optLabel}
                                                                                onClick={() => setQuizAnswers(prev => ({ ...prev, [idx]: optLabel }))}
                                                                                style={{
                                                                                    padding: '0.9rem 1.25rem',
                                                                                    borderRadius: '10px',
                                                                                    border: isSelected ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                                                                                    background: isSelected ? '#eff6ff' : '#ffffff',
                                                                                    color: isSelected ? '#1e40af' : '#475569',
                                                                                    textAlign: 'left',
                                                                                    fontWeight: isSelected ? '700' : '500',
                                                                                    cursor: 'pointer',
                                                                                    transition: 'all 0.15s',
                                                                                    display: 'flex',
                                                                                    alignItems: 'center',
                                                                                    gap: '0.75rem',
                                                                                    boxShadow: isSelected ? '0 4px 12px rgba(59,130,246,0.1)' : 'none'
                                                                                }}
                                                                            >
                                                                                <span style={{
                                                                                    display: 'inline-flex',
                                                                                    alignItems: 'center',
                                                                                    justifyContent: 'center',
                                                                                    width: '28px',
                                                                                    height: '28px',
                                                                                    borderRadius: '50%',
                                                                                    background: isSelected ? '#3b82f6' : '#f1f5f9',
                                                                                    color: isSelected ? '#ffffff' : '#475569',
                                                                                    fontSize: '0.85rem',
                                                                                    fontWeight: '800'
                                                                                }}>{optLabel}</span>
                                                                                <span style={{ fontSize: '0.92rem' }}>{optText}</span>
                                                                            </button>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        ))}

                                                        {/* Quiz Action deck */}
                                                        <div style={{ display: 'flex', gap: '1rem', marginTop: '2.5rem', marginBottom: '3rem' }}>
                                                            <button
                                                                onClick={() => handleQuizSubmit(selectedCourse._id || selectedCourse.id, selectedQuiz._id || selectedQuiz.id)}
                                                                className="btn btn-primary"
                                                                style={{ flex: 1, padding: '1rem', fontSize: '1rem', fontWeight: '800', borderRadius: '12px' }}
                                                                disabled={isFetching}
                                                            >
                                                                {isFetching ? "Submitting answers..." : "Submit Answers Sheet ➔"}
                                                            </button>
                                                            <button
                                                                onClick={() => { setSelectedQuiz(null); setQuizAnswers({}); }}
                                                                className="btn btn-outline"
                                                                style={{ padding: '1rem 2rem', fontWeight: '700', borderRadius: '12px', border: '1px solid #cbd5e1' }}
                                                            >
                                                                Cancel Exam
                                                            </button>
                                                        </div>

                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            /* --- LIST GRID OF EVALUATIONS --- */
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.5rem' }}>
                                                {courseAssignments.length === 0 ? (
                                                    <div style={{ gridColumn: '1 / -1', padding: '4rem 2rem', textAlign: 'center', background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                                                        <FileText size={48} color="#cbd5e1" style={{ marginBottom: '1rem' }} />
                                                        <h3 style={{ color: '#64748b', margin: 0 }}>No assessments available at the moment.</h3>
                                                        <p style={{ color: '#94a3b8', margin: '4px 0 0 0' }}>Your faculty is preparing live evaluations. Check back soon!</p>
                                                    </div>
                                                ) : courseAssignments.map((asgn) => {
                                                    return (
                                                        <div 
                                                            key={asgn._id || asgn.id} 
                                                            className="card" 
                                                            style={{ 
                                                                padding: '1.5rem', 
                                                                borderRadius: '16px', 
                                                                border: '1px solid #e2e8f0', 
                                                                boxShadow: '0 4px 15px rgba(0,0,0,0.02)',
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                justifyContent: 'space-between',
                                                                background: '#ffffff',
                                                                minHeight: '220px'
                                                            }}
                                                        >
                                                            <div>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                                                                    <span style={{ fontSize: '0.75rem', background: '#ecfdf5', color: '#047857', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                                                                        LIVE EVALUATION
                                                                    </span>
                                                                    <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: '500' }}>
                                                                        Code: {asgn.assignmentCode || 'QUIZ-01'}
                                                                    </span>
                                                                </div>
                                                                <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.15rem', fontWeight: '800', color: '#0f172a' }}>{asgn.title}</h3>
                                                                <p style={{ color: '#475569', fontSize: '0.88rem', margin: '0 0 1rem 0', lineHeight: '1.5' }}>{asgn.description || 'Access timed interactive questions mapping out core curriculum metrics.'}</p>
                                                            </div>
                                                            
                                                            <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>
                                                                    <span>⏰ Duration: 20 mins</span>
                                                                    <span>📅 Due: {asgn.dueDate ? new Date(asgn.dueDate).toLocaleDateString() : 'N/A'}</span>
                                                                </div>
                                                                <button
                                                                    onClick={() => {
                                                                        const questionsToLoad = (asgn.questions && asgn.questions.length > 0) ? asgn.questions : [
                                                                            {
                                                                                questionText: "What is the primary role of the Antigravity engine in modern JavaScript compilation?",
                                                                                options: [
                                                                                    { label: 'A', text: "Optimizing DOM rendering trees" },
                                                                                    { label: 'B', text: "Offloading multi-threaded garbage collection routines" },
                                                                                    { label: 'C', text: "Resolving asynchronous dependency graph loading and tokenization" },
                                                                                    { label: 'D', text: "Managing browser cookie authorization locks" }
                                                                                ],
                                                                                correctAnswer: 'C'
                                                                            },
                                                                            {
                                                                                questionText: "Which data structure guarantees a secure O(1) relational state lookup during concurrent network stream handshakes?",
                                                                                options: [
                                                                                    { label: 'A', text: "Red-Black Binary Search Tree" },
                                                                                    { label: 'B', text: "Distributed Hash Memory Map" },
                                                                                    { label: 'C', text: "Dynamic Doubly-Linked Queue" },
                                                                                    { label: 'D', text: "Contiguous LIFO Stack Array" }
                                                                                ],
                                                                                correctAnswer: 'B'
                                                                            },
                                                                            {
                                                                                questionText: "How does the platform handle global Axios interception when token authorization memory expires?",
                                                                                options: [
                                                                                    { label: 'A', text: "It retries the connection until the server crashes" },
                                                                                    { label: 'B', text: "It triggers a 401 response interceptor, flushes storage, and redirects to standard login page" },
                                                                                    { label: 'C', text: "It ignores the status check and permits client routing" },
                                                                                    { label: 'D', text: "It logs an error inside the console without changing state" }
                                                                                ],
                                                                                correctAnswer: 'B'
                                                                            }
                                                                        ];
                                                                        setSelectedQuiz({ ...asgn, questions: questionsToLoad });
                                                                        setQuizAnswers({});
                                                                        setQuizResult(null);
                                                                    }}
                                                                    className="btn btn-primary"
                                                                    style={{ width: '100%', padding: '0.75rem', fontWeight: '700', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                                                                >
                                                                    Start MCQ Quiz ➔
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                    </div>
                );
            case 'tests':
                return (
                    <div>
                        <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
                            <h2 style={{ margin: 0 }}>Assessments</h2>
                        </div>
                        {activeAssessmentInstance ? (
                          /* ACTIVE QUIZ WORKSPACE MODAL WINDOW PANEL */
                          <div style={{ backgroundColor: '#ffffff', padding: '2rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                            <button onClick={() => setActiveAssessmentInstance(null)} style={{ marginBottom: '1rem', background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer', fontWeight: '600' }}>← Return to Grid</button>
                            <h2>{activeAssessmentInstance.title}</h2>
                            <p style={{ color: '#64748b' }}>{activeAssessmentInstance.description}</p>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
                              {activeAssessmentInstance.questions?.map((q, qIdx) => (
                                <div key={qIdx} style={{ padding: '1rem', border: '1px solid #f1f5f9', borderRadius: '8px' }}>
                                  <p style={{ fontWeight: '600', margin: '0 0 1rem 0' }}>{qIdx + 1}. {q.questionText}</p>
                                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                    {q.options?.map((opt, optIdx) => (
                                      <button 
                                        key={optIdx}
                                        onClick={() => setSelectedAnswers({ ...selectedAnswers, [qIdx]: opt.label })}
                                        style={{ padding: '0.75rem', borderRadius: '6px', border: selectedAnswers[qIdx] === opt.label ? '2px solid #2563eb' : '1px solid #cbd5e1', backgroundColor: selectedAnswers[qIdx] === opt.label ? '#eff6ff' : '#ffffff', textAlign: 'left', cursor: 'pointer' }}
                                      >
                                        <strong>{opt.label}:</strong> {opt.text}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                            
                            <button 
                              onClick={() => handleQuizSubmissionSubmit(activeAssessmentInstance.courseId, activeAssessmentInstance._id || activeAssessmentInstance.id)}
                              style={{ marginTop: '2rem', width: '100%', padding: '1rem', backgroundColor: '#10b981', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}
                            >
                              Submit Complete Exam Assessment Payload ➔
                            </button>
                          </div>
                        ) : (
                          /* REGULAR GENERAL ASSESSMENTS MANAGEMENT LIST MATRIX GRID */
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
                            {allAssessments.length === 0 ? (
                              <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>No live assessments matching active enrolled course records found.</div>
                            ) : (
                              allAssessments.map((assign, idx) => (
                                <div key={assign._id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#ffffff', padding: '1.25rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                  <div>
                                    <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '0.25rem 0.5rem', backgroundColor: '#f1f5f9', color: '#475569', borderRadius: '4px' }}>{assign.assignmentCode || "MCQ"}</span>
                                    <h4 style={{ margin: '0.5rem 0 0.25rem 0', color: '#1e293b' }}>{assign.title}</h4>
                                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>{assign.description}</p>
                                    <small style={{ color: '#ef4444', display: 'block', marginTop: '0.5rem' }}>⏳ Due Date: {new Date(assign.dueDate).toLocaleDateString()}</small>
                                  </div>
                                  
                                  {/* Action Controls Split Trigger Box Deck */}
                                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button 
                                      onClick={() => { setSelectedAnswers({}); setActiveAssessmentInstance(assign); }}
                                      style={{ padding: '0.6rem 1.2rem', backgroundColor: '#2563eb', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' }}
                                    >
                                      Start Exam
                                    </button>
                                    <button 
                                      onClick={() => setAllAssessments(allAssessments.filter((_, i) => i !== idx))}
                                      style={{ padding: '0.6rem 1.2rem', backgroundColor: '#ffffff', color: '#ef4444', border: '1px solid #fca5a5', borderRadius: '6px', fontWeight: '600', cursor: 'pointer' }}
                                    >
                                      Ignore
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                    </div>
                );
            case 'community':
                return (
                    <div>
                        <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
                            <div>
                                <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <MessageSquare size={28} color="var(--primary)" />
                                    Community Board
                                </h2>
                                <p style={{ color: '#64748b', margin: '4px 0 0' }}>Read the latest campus announcements, discussions, and updates.</p>
                            </div>
                        </div>

                        {communityPosts.length === 0 ? (
                            <div className="card" style={{ textAlign: 'center', padding: '4rem', background: '#fff' }}>
                                <MessageSquare size={48} color="#cbd5e1" style={{ marginBottom: '1rem' }} />
                                <h3 style={{ color: '#64748b' }}>No posts available.</h3>
                                <p style={{ color: '#94a3b8' }}>Check back later for new campus updates and announcements.</p>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
                                {communityPosts.map(post => (
                                    <div key={post._id || post.id} className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: '180px', borderTop: '4px solid var(--primary)' }}>
                                        <h3 style={{ margin: '0 0 0.75rem 0', color: '#1e293b', fontSize: '1.15rem' }}>{post.title}</h3>
                                        <p style={{ color: '#475569', fontSize: '0.9rem', flex: 1, whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>{post.description}</p>
                                        <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: '#94a3b8' }}>
                                            <span>Posted on {post.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'Recent'}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                );
            default:
                return <div>Select a tab</div>;
        }
    };

    return (
        <DashboardLayout role="student" activeTab={currentTab}>
            {isFetching && (
                <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 100 }}>
                    <Loader2 size={48} className="animate-spin" color="var(--primary)" />
                </div>
            )}
            <div style={{ opacity: isFetching ? 0.6 : 1, pointerEvents: isFetching ? 'none' : 'auto' }}>
                {renderContent()}
            </div>
            <FloatingVideoPlayer
                videoUrl={videoState?.url}
                title={videoState?.title}
                onClose={() => setVideoState(false)}
            />
            <ToastContainer toasts={toasts} removeToast={removeToast} />

            {/* POPUP CLASSROOM WORKSPACE VIEWPORT LAYER */}
            {isClassroomOpen && (
              <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.9)', zIndex: 9999, display: 'flex', padding: '2rem', boxSizing: 'border-box', backdropFilter: 'blur(8px)' }}>
                <div style={{ backgroundColor: '#f8fafc', width: '100%', height: '100%', borderRadius: '16px', display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                  
                  {/* Top Header Drawer */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 2rem', backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0' }}>
                    <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a' }}>📖 Interactive Student Classroom Workspace Environment</h2>
                    <button onClick={() => { setIsClassroomOpen(false); setActiveLectureVideo(null); }} style={{ backgroundColor: '#ef4444', color: '#ffffff', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', cursor: 'pointer', fontWeight: '700' }}>✕ Exit Classroom</button>
                  </div>

                  {/* Grid Canvas Splits */}
                  <div style={{ display: 'flex', flex: 1, overflow: 'hidden', width: '100%' }}>
                    
                    {/* Left column sidebar directory maps: LECTURE CATALOG LOGS */}
                    <div style={{ width: '350px', borderRight: '1px solid #e2e8f0', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: '1rem', boxSizing: 'border-box' }}>
                      <h3 style={{ fontSize: '0.95rem', color: '#64748b', textTransform: 'uppercase', margin: '0 0 1rem 0', letterSpacing: '0.05em' }}>📋 Available Video Lectures</h3>
                      {classroomLectures.length === 0 ? (
                        <p style={{ fontSize: '0.85rem', color: '#94a3b8', textAlign: 'center', padding: '2rem 0' }}>No video lectures published by faculty yet.</p>
                      ) : (
                        classroomLectures.map((lecture, idx) => {
                          const vSource = lecture.videoUrl || lecture.video || lecture.videoPath;
                          const fullVUrl = getVideoUrl(vSource);
                          return (
                            <div 
                              key={lecture._id || idx} 
                              onClick={() => setActiveLectureVideo(fullVUrl)}
                              style={{ padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '0.75rem', cursor: 'pointer', transition: 'all 0.15s ease', backgroundColor: activeLectureVideo === fullVUrl ? '#eff6ff' : '#ffffff', borderColor: activeLectureVideo === fullVUrl ? '#3b82f6' : '#e2e8f0' }}
                            >
                              <span style={{ fontSize: '0.7rem', fontWeight: '700', color: '#3b82f6', fontFamily: 'monospace' }}>{lecture.lectureCode || `LEC ${idx + 1}`}</span>
                              <h4 style={{ margin: '4px 0 0 0', fontSize: '0.9rem', color: '#1e293b' }}>{lecture.topic || "Untitled Session Video"}</h4>
                              <small style={{ color: '#64748b' }}>⏳ Duration: {lecture.duration || "N/A"} Mins</small>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Right column view decks: DYNAMIC VIDEO PLAYER AND EXAM GRID HOOKS */}
                    <div style={{ flex: 1, padding: '2rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2rem', boxSizing: 'border-box' }}>
                      
                      {/* Main streaming media monitor panel view */}
                      <div style={{ backgroundColor: '#000000', borderRadius: '12px', overflow: 'hidden', minHeight: '360px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {activeLectureVideo ? (
                          <video src={activeLectureVideo} controls autoPlay style={{ width: '100%', maxHeight: '420px', objectFit: 'contain' }} controlsList="nodownload" />
                        ) : (
                          <div style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>
                            <p style={{ fontSize: '3rem', margin: '0 0 1rem 0' }}>📺</p>
                            <p style={{ margin: 0, fontWeight: '500' }}>Select a lecture sequence file template from the left directory column sidebar to stream class notes.</p>
                          </div>
                        )}
                      </div>

                      {/* Corresponding Class Assignments Module Layout container space */}
                      <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '1.5rem', border: '1px solid #e2e8f0' }}>
                        <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', color: '#0f172a' }}>📝 Matching Course Quizzes & Assignments</h3>
                        {classroomAssessments.length === 0 ? (
                          <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>No matching pending exams or multiple choice assignment modules trackable for this week.</p>
                        ) : (
                          classroomAssessments.map((quiz, qIdx) => (
                            <div key={quiz._id || qIdx} style={{ padding: '1rem', border: '1px solid #f1f5f9', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                              <div>
                                <h4 style={{ margin: '0 0 4px 0', color: '#1e293b' }}>{quiz.title || "Standard Course MCQ Evaluation Quiz"}</h4>
                                <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>{quiz.description}</p>
                              </div>
                              <button 
                                onClick={() => { setSelectedAnswers({}); setActiveAssessmentInstance(quiz); setIsClassroomOpen(false); }}
                                style={{ backgroundColor: '#10b981', color: '#ffffff', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', fontWeight: '600', cursor: 'pointer', fontSize: '0.85rem' }}
                              >
                                Launch Assessment ➔
                              </button>
                            </div>
                          ))
                        )}
                      </div>

                    </div>

                  </div>
                </div>
              </div>
            )}
        </DashboardLayout>
    );
};

export default StudentDashboard;
