import React, { useState, useRef, useEffect } from 'react';
import { X, Minimize2, Maximize2, Play, Pause, Volume2, VolumeX } from 'lucide-react';

const FloatingVideoPlayer = ({ videoUrl, onClose, title }) => {
    const [isMinimized, setIsMinimized] = useState(false);
    const [isMaximized, setIsMaximized] = useState(false);
    const [position, setPosition] = useState({ x: window.innerWidth - 340, y: window.innerHeight - 200 }); // Default bottom-right
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const playerRef = useRef(null);

    useEffect(() => {
        if (!videoUrl) return; // Add check inside effect if needed, but hook order is key

        const handleMouseMove = (e) => {
            if (isDragging && !isMaximized) {
                setPosition({
                    x: e.clientX - dragOffset.x,
                    y: e.clientY - dragOffset.y
                });
            }
        };
        const handleMouseUp = () => setIsDragging(false);

        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, dragOffset, isMaximized, videoUrl]);

    if (!videoUrl) return null; // Move return to here

    const handleMouseDown = (e) => {
        if (isMaximized) return; // Disable drag in full screen
        setIsDragging(true);
        // Calculate offset from the top-left of the player
        if (playerRef.current) {
            const rect = playerRef.current.getBoundingClientRect();
            setDragOffset({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            });
        }
    };

    const toggleMinimize = () => {
        setIsMinimized(!isMinimized);
        setIsMaximized(false);
    };

    const toggleMaximize = () => {
        setIsMaximized(!isMaximized);
        setIsMinimized(false);
    };

    // Styles calculation
    let style = {
        position: 'fixed',
        zIndex: 1000,
        backgroundColor: 'black',
        borderRadius: isMaximized ? '0' : '12px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        border: isMaximized ? 'none' : '1px solid #333',
        transition: isDragging ? 'none' : 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
    };

    if (isMaximized) {
        style = { ...style, top: 0, left: 0, width: '100vw', height: '100vh' };
    } else if (isMinimized) {
        // Stick to corners or keep drag position? 
        // prompt says "minimised screen must be draggable". 
        // So we use 'position' but with smaller dimensions.
        style = { ...style, left: position.x, top: position.y, width: '300px', height: '170px' };
    } else {
        // Normal Floating
        style = { ...style, left: position.x, top: position.y, width: '600px', height: '340px' };
    }

    return (
        <div ref={playerRef} style={style}>
            {/* Header / Controls Overlay */}
            <div
                onMouseDown={handleMouseDown}
                style={{
                    padding: '10px',
                    background: 'rgba(0,0,0,0.7)',
                    color: 'white',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    position: 'absolute',
                    top: 0,
                    width: '100%',
                    zIndex: 2,
                    boxSizing: 'border-box',
                    cursor: isMaximized ? 'default' : 'move'
                }}
            >
                <span style={{ fontSize: '0.9rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '70%' }}>
                    {title || "Lecture Video"}
                </span>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={toggleMaximize} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                        {isMaximized ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                    </button>
                    <button onClick={toggleMinimize} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                        <Minimize2 size={18} style={{ transform: 'rotate(90deg)' }} />
                        {/* Visual distinction for minimze to dock vs restore size */}
                    </button>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                        <X size={18} />
                    </button>
                </div>
            </div>

            {/* Video Content Area */}
            <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }}>
                <div style={{ color: 'white', textAlign: 'center' }}>
                    {/* Placeholder for actual video */}
                    <Play size={48} style={{ opacity: 0.5 }} />
                    <p style={{ marginTop: '1rem', color: '#aaa' }}>Playing: {title}</p>
                    <div style={{
                        height: '4px', width: '60%', background: '#444', margin: '1rem auto', borderRadius: '2px', position: 'relative'
                    }}>
                        <div style={{
                            height: '100%', width: '45%', background: 'var(--primary, #0056b3)', borderRadius: '2px',
                            animation: 'progress 30s linear infinite'
                        }}></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FloatingVideoPlayer;
