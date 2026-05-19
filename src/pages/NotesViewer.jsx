import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Download } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';

const NotesViewer = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    // In a real app, we'd use these IDs to fetch the PDF URL
    // In a real app, we'd use these IDs to fetch the PDF URL
    // const lectureId = searchParams.get('lectureId');
    // const courseId = searchParams.get('courseId');
    const title = searchParams.get('title') || "Lecture Notes";

    // Mock logic: If lectureId is even, show notes. Odd, no notes (or whatever logic user prefers)
    // But earlier mock data had 'hasNotes'. Let's assume we passed 'hasNotes' via a query or we just fetch details.
    // For now, simpler: assume if we navigated here, there ARE notes, unless hardcoded to fail.

    const hasNotes = true; // Default success for demo

    return (
        <DashboardLayout role="student" activeTab="courses">
            {/* Reusing Layout to keep Sidebar context, or we could make it full page standalone */}
            <div style={{ padding: '2rem' }}>
                <button
                    onClick={() => navigate(-1)}
                    className="btn btn-outline flex-center gap-2"
                    style={{ marginBottom: '1rem' }}
                >
                    <ArrowLeft size={18} /> Back to Course
                </button>

                <div className="card" style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
                    <div className="flex-between" style={{ borderBottom: '1px solid #eee', paddingBottom: '1rem', marginBottom: '1rem' }}>
                        <div>
                            <h2 style={{ margin: 0 }}>{title}</h2>
                            <p style={{ margin: '0.5rem 0 0', color: '#666' }}>Module: React Ecosystem</p>
                        </div>
                        <button className="btn btn-primary flex-center gap-2">
                            <Download size={18} /> Download PDF
                        </button>
                    </div>

                    <div style={{ flex: 1, background: '#f8f9fa', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {hasNotes ? (
                            <div style={{ textAlign: 'center', color: '#666' }}>
                                <FileText size={64} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                                <h3>Notes Preview</h3>
                                <p>This is a placeholder for the PDF Viewer.</p>
                                <div style={{
                                    width: '600px', height: '400px', background: 'white',
                                    border: '1px solid #ddd', margin: '2rem auto',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    boxShadow: '0 5px 15px rgba(0,0,0,0.05)'
                                }}>
                                    [ PDF Content Would Render Here ]
                                </div>
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center' }}>
                                <h3>No notes uploaded yet.</h3>
                                <p>Please check back later or contact the instructor.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default NotesViewer;
