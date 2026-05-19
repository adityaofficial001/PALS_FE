import React, { useState, useEffect } from 'react';
import { getStudents, updateAttendance } from '../services/mockDataService';
import { X, Check, Save } from 'lucide-react';

const AttendanceModal = ({ onClose }) => {
    const [students, setStudents] = useState([]);
    const [attendanceState, setAttendanceState] = useState({}); // { studentId: "Present" | "Absent" }
    const [courseId, setCourseId] = useState(101); // Defaulting to first course for mock

    useEffect(() => {
        const allStudents = getStudents();
        setStudents(allStudents);
        // Initialize all as Present
        const initial = {};
        allStudents.forEach(s => initial[s.id] = "Present");
        setAttendanceState(initial);
    }, []);

    const toggleStatus = (id) => {
        setAttendanceState(prev => ({
            ...prev,
            [id]: prev[id] === "Present" ? "Absent" : "Present"
        }));
    };

    const handlePush = () => {
        const date = new Date().toISOString().split('T')[0];
        const newRecords = students.map(s => ({
            courseId,
            studentId: s.id,
            date,
            status: attendanceState[s.id]
        }));

        updateAttendance(newRecords);
        alert("Attendance Pushed to Students Successfully!");
        onClose();
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <div className="flex-between" style={{ marginBottom: '1.5rem' }}>
                    <h2>Attendance Manager</h2>
                    <button onClick={onClose} className="btn"><X size={20} /></button>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                    <label><strong>Course:</strong> Advanced React Patterns (CS401)</label>
                </div>

                <table className="table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.map(student => (
                            <tr key={student.id}>
                                <td>{student.rollNo}</td>
                                <td>{student.name}</td>
                                <td>
                                    <div
                                        className={`toggle-switch ${attendanceState[student.id] === "Present" ? "on" : ""}`}
                                        onClick={() => toggleStatus(student.id)}
                                    >
                                        <div className="toggle-thumb" />
                                    </div>
                                    <span style={{ marginLeft: 10, fontSize: '0.85rem' }}>{attendanceState[student.id]}</span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                    <button onClick={onClose} className="btn btn-outline">Cancel</button>
                    <button onClick={handlePush} className="btn btn-success flex-center gap-2">
                        <Save size={18} /> Submit & Push
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AttendanceModal;
