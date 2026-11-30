export const BASE_URL = 'http://localhost:4000';

const getHeaders = () => {
    const token = localStorage.getItem('pals_token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
};

const handleResponse = async (response) => {
    let data;
    try {
        data = await response.json();
    } catch (err) {
        const text = await response.text().catch(() => '');
        if (!response.ok) throw new Error(text || `Error: ${response.status}`);
        return text;
    }

    if (response.status === 401 && localStorage.getItem('pals_token')) {
        console.warn("Authentication Token has Expired. Evicting active terminal authorization layers...");
        localStorage.clear();
        alert("Your credentials have expired. Please log in again.");
        window.location.href = "/login?session=expired";
        throw new Error(data.message || "Authentication Token has Expired.");
    }

    if (!response.ok) {
        throw new Error(data.message || data.error || `Error: ${response.status}`);
    }
    return data;
};

// Auth APIs
export const signup = async (userData, retries = 2) => {
    console.log('Sending data:', userData);

    const payload = {
        name: userData.name,
        email: userData.email,
        password: userData.password,
        number: String(userData.number),
        academicYear: String(userData.academicYear),
        role: userData.role?.toUpperCase()
    };

    try {
        const response = await fetch(`${BASE_URL}/api/auth/signup`, {
            method: 'POST',
            mode: 'cors',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(payload),
        });
        console.log('Response:', response);
        return await handleResponse(response);
    } catch (error) {
        if (retries > 0 && (error instanceof TypeError || error.message.includes('fetch') || error.message.includes('Network'))) {
            console.log(`Fetch failed (possible sleep mode). Retrying... (${retries} left)`);
            await new Promise(res => setTimeout(res, 2000));
            return signup(userData, retries - 1);
        }
        console.error('Signup fetch error:', error);
        throw error;
    }
};

export const signin = async (credentials) => {
    const response = await fetch(`${BASE_URL}/api/auth/signin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
    });
    const data = await handleResponse(response);
    if (data.token) {
        localStorage.setItem('pals_token', data.token);
    }
    return data;
};

// Faculty APIs
export const getFacultyDashboard = () =>
    fetch(`${BASE_URL}/api/faculty/dashboard`, { headers: getHeaders() }).then(handleResponse);

export const getFacultyCourses = () =>
    fetch(`${BASE_URL}/api/faculty/course`, { headers: getHeaders() }).then(handleResponse);

export const createFacultyCourse = (courseData) => {
    const headers = getHeaders();
    let body;
    if (courseData instanceof FormData) {
        delete headers['Content-Type'];
        body = courseData;
    } else {
        body = JSON.stringify(courseData);
    }
    return fetch(`${BASE_URL}/api/faculty/course`, {
        method: 'POST',
        headers,
        body,
    }).then(handleResponse);
};



export const submitLectureLog = (courseId, lectureData) => {
    const headers = getHeaders();
    let body = lectureData;

    if (lectureData instanceof FormData) {
        delete headers['Content-Type'];
    } else {
        body = JSON.stringify(lectureData);
    }

    return fetch(`${BASE_URL}/api/faculty/course/${courseId}/Lecture`, {
        method: 'POST',
        headers,
        body,
    }).then(handleResponse);
};

export const getLectureHistory = () =>
    fetch(`${BASE_URL}/api/faculty/lecture`, { headers: getHeaders() }).then(handleResponse);

export const createAssignment = (courseId, assignmentData) =>
    fetch(`${BASE_URL}/api/faculty/course/${courseId}/assignment`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(assignmentData),
    }).then(handleResponse);

// Student APIs
export const getStudentStats = (userId) =>
    fetch(`${BASE_URL}/api/student/dashboard`, { headers: getHeaders() }).then(handleResponse).then(data => data.stats);

export const getStudentDashboard = () =>
    fetch(`${BASE_URL}/api/student/dashboard`, { headers: getHeaders() }).then(handleResponse);

export const getStudentCourses = () =>
    fetch(`${BASE_URL}/api/student/course`, { headers: getHeaders() }).then(handleResponse);

export const enrollInCourse = (courseId) =>
    fetch(`${BASE_URL}/api/student/course/${courseId}/apply`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ courseId }),
    }).then(handleResponse);

export const getEnrolledCourses = () =>
    fetch(`${BASE_URL}/api/student/course/enroll`, { headers: getHeaders() }).then(handleResponse);

export const getCourseAssignments = (courseId) =>
    fetch(`${BASE_URL}/api/student/course/${courseId}/assignment`, { headers: getHeaders() }).then(handleResponse);

export const getStudentLectures = (courseId) =>
    fetch(`${BASE_URL}/api/student/course/${courseId}/lecture`, { headers: getHeaders() }).then(handleResponse);

export const submitAssignmentAttempt = (courseId, attemptData) => {
    const headers = getHeaders();
    let body;
    if (attemptData instanceof FormData) {
        delete headers['Content-Type'];
        body = attemptData;
    } else {
        body = JSON.stringify(attemptData);
    }
    return fetch(`${BASE_URL}/api/student/course/${courseId}/assignment`, {
        method: 'POST',
        headers,
        body,
    }).then(handleResponse);
};

// Admin APIs
// Fetches ALL users from the backend (active, pending, etc.)
export const getAllUsers = () =>
    fetch(`${BASE_URL}/api/admin/getuser`, { headers: getHeaders() }).then(handleResponse);

export const getAuditLogs = () =>
    fetch(`${BASE_URL}/api/admin/audit`, { headers: getHeaders() }).then(handleResponse).catch(() => []);

export const updateUserStatus = (userId, status) =>
    fetch(`${BASE_URL}/api/admin/${userId}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ status }),
    }).then(handleResponse);

export const deleteUser = (userId) =>
    fetch(`${BASE_URL}/api/users/${userId}`, {
        method: 'DELETE',
        headers: getHeaders(),
    }).then(handleResponse);


// Fetch all course requests (new dedicated endpoint)
export const getCourseRequests = () =>
    fetch(`${BASE_URL}/api/admin/getcourse`, { headers: getHeaders() }).then(handleResponse);

// Keep legacy names as aliases for backwards compatibility
export const getAdminCourses = getCourseRequests;

export const updateCourseStatus = (courseId, status) =>
    fetch(`${BASE_URL}/api/admin/course/${courseId}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ status }),
    }).then(handleResponse);

export const getStudentRequests = () =>
    fetch(`${BASE_URL}/api/admin/course/getstudent`, { headers: getHeaders() }).then(handleResponse);

export const updateStudentRequestStatus = (studentCourseId, status) =>
    fetch(`${BASE_URL}/api/admin/course/student/${studentCourseId}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ status }),
    }).then(handleResponse);

// Community Board APIs
export const getAllCommunityPosts = () =>
    fetch(`${BASE_URL}/api/community/getallpost`, { headers: getHeaders() }).then(handleResponse);

export const createCommunityPost = (postData) =>
    fetch(`${BASE_URL}/api/community/createnotes`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(postData),
    }).then(handleResponse);

export const updateCommunityPost = (postId, postData) =>
    fetch(`${BASE_URL}/api/community/updatepost/${postId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(postData),
    }).then(handleResponse);

export const deleteCommunityPost = (postId) =>
    fetch(`${BASE_URL}/api/community/deletepost/${postId}`, {
        method: 'DELETE',
        headers: getHeaders(),
    }).then(handleResponse);

export const getFacultyAssignments = (courseId) =>
    fetch(`${BASE_URL}/api/faculty/course/${courseId}/assignment`, { headers: getHeaders() }).then(handleResponse);

export const getFacultySubmissions = (assignmentId) =>
    fetch(`${BASE_URL}/api/faculty/assignment/${assignmentId}/submissions`, { headers: getHeaders() }).then(handleResponse);

export const getFacultyLectures = (courseId) =>
    fetch(`${BASE_URL}/api/faculty/course/${courseId}/lecture`, { headers: getHeaders() })
        .then(handleResponse)
        .catch(async () => {
            const allLectures = await getLectureHistory();
            const data = allLectures?.data?.data || allLectures?.data || allLectures || [];
            return data.filter(l => {
                const cId = l.course?._id || l.course;
                return cId === courseId;
            });
        });

export const submitStudentAssignment = (courseId, assignmentId, answers) =>
    fetch(`${BASE_URL}/api/student/course/${courseId}/assignment/${assignmentId}/submit`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ answers }),
    }).then(handleResponse);

export const getStudentAssignmentResult = (courseId, assignmentId) =>
    fetch(`${BASE_URL}/api/student/course/${courseId}/assignment/${assignmentId}/my-result`, { headers: getHeaders() }).then(handleResponse);


