import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, Loader2, Eye, EyeOff, CheckCircle } from 'lucide-react';

const Signup = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'STUDENT',
    academicYear: '', // Will be converted to Number on submit
    number: ''
  });

  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { signup } = useAuth();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validate = () => {
    if (!formData.name?.trim()) return "Full Name is required.";
    if (!formData.email?.trim()) return "Email is required.";
    if (!formData.password || formData.password.length < 8) return "Password must be at least 8 characters.";

    const num = formData.number?.trim() || "";
    if (!num || !/^\d+$/.test(num)) return "A valid numeric Mobile Number is required.";

    if (formData.role === 'STUDENT' && !formData.academicYear) return "Please select an Academic Year.";
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      // 1. Clean payload construction with explicit data types
      const yearStr = String(formData.academicYear || "2024").split('-')[0];
      let finalYear = parseInt(yearStr, 10);
      if (isNaN(finalYear)) finalYear = 2024; // fallback

      const payload = {
        name: String(formData.name).trim(),
        email: String(formData.email).trim(),
        password: String(formData.password),
        number: String(formData.number).trim(),
        academicYear: String(finalYear),
        role: String(formData.role).toUpperCase()
      };

      await signup(payload);

      setSuccessMessage("Registration successful! Redirecting to login...");
      setFormData({ name: '', email: '', password: '', role: 'STUDENT', academicYear: '', number: '' });
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      // Catching the "bad req" or other server errors
      setError(err.message || "Server rejected the request. Check if the email already exists.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={containerStyle}>
      <div style={{ width: '100%', maxWidth: 540 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={logoBadgeStyle}><GraduationCap size={30} color="white" /></div>
          <h1 style={{ color: '#fff', fontSize: '2rem', fontWeight: 800, margin: 0 }}>PALS</h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', margin: '0.4rem 0 0', fontSize: '0.9rem' }}>
            Platform for Academic Learning & Support
          </p>
        </div>

        {/* Form Card */}
        <div style={cardStyle}>
          <h2 style={{ color: '#fff', fontSize: '1.25rem', fontWeight: 700, margin: '0 0 1.5rem' }}>Create an Account</h2>

          {error && <div style={errorAlertStyle}>{error}</div>}
          {successMessage && <div style={successAlertStyle}><CheckCircle size={18} /> {successMessage}</div>}

          {!successMessage && (
            <form onSubmit={handleSubmit}>
              <div className="auth-grid" style={gridStyle}>
                <input name="name" value={formData.name} onChange={handleChange} placeholder="Full Name" style={inputStyle} />
                <input name="number" value={formData.number} onChange={handleChange} placeholder="Mobile Number" style={inputStyle} />
              </div>

              <input name="email" value={formData.email} onChange={handleChange} placeholder="Email Address" style={{ ...inputStyle, marginBottom: '1rem' }} />

              <div style={{ position: 'relative', marginBottom: '1rem' }}>
                <input type={showPass ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} placeholder="Password (min 8 characters)" style={{ ...inputStyle, paddingRight: '2.75rem' }} />
                <button type="button" onClick={() => setShowPass(!showPass)} style={eyeButtonStyle}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ color: '#94a3b8', display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Role</label>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  {['STUDENT', 'FACULTY'].map((r) => (
                    <label key={r} style={{ color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input type="radio" name="role" value={r} checked={formData.role === r} onChange={handleChange} />
                      {r.charAt(0) + r.slice(1).toLowerCase()}
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <select name="academicYear" value={formData.academicYear} onChange={handleChange} style={inputStyle}>
                  <option value="">Select Academic Year</option>
                  <option value="2023">2023</option>
                  <option value="2024">2024</option>
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                  <option value="2027">2027</option>
                </select>
              </div>

              <button type="submit" disabled={loading} style={buttonStyle}>
                {loading ? <Loader2 className="animate-spin" size={20} /> : 'Create Account'}
              </button>

              <div style={{ marginTop: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.875rem' }}>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  style={{ background: 'none', border: 'none', color: '#c4b5fd', fontWeight: 600, cursor: 'pointer', padding: 0, outline: 'none' }}
                >
                  Sign in
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
      <style>{`
        input::placeholder { color: rgba(255,255,255,0.4); }
        input:focus, select:focus { border-color: rgba(99,102,241,0.7) !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.16); }
        select option { color: #0f172a; background: #fff; }
      `}</style>
    </div>
  );
};

// --- Styles ---
const containerStyle = {
  minHeight: '100vh',
  background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem 1rem',
  fontFamily: "'Inter', -apple-system, sans-serif"
};
const cardStyle = {
  background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, padding: '2rem',
  boxShadow: '0 20px 60px rgba(0,0,0,0.35)'
};
const logoBadgeStyle = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 60, height: 60, borderRadius: 16,
  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 8px 24px rgba(99,102,241,0.4)', marginBottom: '1rem'
};
const gridStyle = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' };
const inputStyle = {
  width: '100%', padding: '0.8rem 0.9rem', borderRadius: 10, background: 'rgba(255,255,255,0.07)', color: '#fff',
  border: '1px solid rgba(255,255,255,0.14)', outline: 'none', boxSizing: 'border-box', fontSize: '0.95rem'
};
const buttonStyle = {
  width: '100%', padding: '0.9rem', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', borderRadius: 10,
  border: 'none', fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 15px rgba(99,102,241,0.4)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
};
const eyeButtonStyle = { position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' };
const errorAlertStyle = { background: 'rgba(239, 68, 68, 0.1)', color: '#f87171', padding: '0.75rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.875rem', border: '1px solid rgba(239, 68, 68, 0.2)' };
const successAlertStyle = { background: 'rgba(16, 185, 129, 0.1)', color: '#34d399', padding: '0.75rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.875rem', border: '1px solid rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', gap: '0.5rem' };

export default Signup;
