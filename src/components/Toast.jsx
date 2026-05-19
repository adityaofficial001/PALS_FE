import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';

const icons = {
  success: <CheckCircle size={18} color="#16a34a" />,
  error: <XCircle size={18} color="#dc2626" />,
  info: <Info size={18} color="#2563eb" />,
};

const colors = {
  success: { bg: '#f0fdf4', border: '#86efac', text: '#15803d' },
  error: { bg: '#fef2f2', border: '#fca5a5', text: '#b91c1c' },
  info: { bg: '#eff6ff', border: '#93c5fd', text: '#1d4ed8' },
};

export const ToastContainer = ({ toasts, removeToast }) => (
  <div style={{
    position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
    display: 'flex', flexDirection: 'column', gap: 10
  }}>
    {toasts.map(t => (
      <Toast key={t.id} toast={t} onClose={() => removeToast(t.id)} />
    ))}
  </div>
);

const Toast = ({ toast, onClose }) => {
  const [visible, setVisible] = useState(false);
  const c = colors[toast.type] || colors.info;

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300);
    }, 3500);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '12px 16px', borderRadius: 10,
      background: c.bg, border: `1px solid ${c.border}`,
      color: c.text, minWidth: 280, maxWidth: 380,
      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
      transform: visible ? 'translateX(0)' : 'translateX(120%)',
      opacity: visible ? 1 : 0,
      transition: 'transform 0.3s ease, opacity 0.3s ease',
      fontSize: '0.875rem', fontWeight: 500,
    }}>
      {icons[toast.type]}
      <span style={{ flex: 1 }}>{toast.message}</span>
      <X size={14} style={{ cursor: 'pointer', opacity: 0.6 }} onClick={onClose} />
    </div>
  );
};

// Hook to use toasts
export const useToast = () => {
  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return { toasts, addToast, removeToast };
};

export default Toast;
