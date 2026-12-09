import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { BASE_URL } from '../services/api';
import { ToastContainer, useToast } from '../components/Toast';
import {
  GraduationCap, ShieldCheck, Users, BookOpen,
  Loader2, ChevronRight, Eye, EyeOff
} from 'lucide-react';

// Removed QUICK_LOGINS

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, logout } = useAuth();
  const { toasts, addToast, removeToast } = useToast();

  const getRedirectPath = (role) => {
    const map = {
      faculty: '/faculty-dashboard',
      student: '/student-dashboard',
      admin: '/admin/dashboard',
      coordinator: '/coordinator/dashboard',
    };
    return map[role?.toLowerCase()] || '/student-dashboard';
  };

  const handleGoogleCredentialResponse = async (googleResponse) => {
    try {
      console.log("Google Token Received:", googleResponse.credential);
      
      const apiResponse = await axios.post(`${BASE_URL}/api/auth/google-signin`, {
        token: googleResponse.credential
      });

      const { token, user } = apiResponse.data;

      if (token) {
        // Store credentials into local client memory space
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("pals_token", token);
        localStorage.setItem("pals_user", JSON.stringify(user));
        
        // Flash success indicator 
        if (typeof addToast === "function") {
          addToast("Google Sign-In successful! Welcome back.", "success");
        } else {
          alert("Login Successful!");
        }

        // Automatically route user to their respective panel dashboard context
        window.location.href = getRedirectPath(user.role);
      }
    } catch (error) {
      console.error("Backend Google Authentication failure:", error.response?.data);
      const errorMsg = error.response?.data?.message || "Google Authentication failed at database check.";
      if (typeof addToast === "function") {
        addToast(errorMsg, "error");
      } else {
        alert(errorMsg);
      }
    }
  };

  useEffect(() => {
    // 1. Dynamic Script Loader for Google Identity Services
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;

    script.onload = () => {
      console.log("Google Identity Script Loaded Successfully.");
      
      // 2. Initialize Google client authentication container 
      window.google?.accounts?.id?.initialize({
        client_id: "1085671904621-g95m3903keclu8tagje67l7vp2irqoto.apps.googleusercontent.com",
        callback: handleGoogleCredentialResponse,
      });

      // Render Google Button using an explicit pixel integer instead of a fluid percentage string
      if (document.getElementById("googleSignInButtonDiv")) {
        window.google.accounts.id.renderButton(
          document.getElementById("googleSignInButtonDiv"),
          {
            theme: "outline",
            size: "large",
            width: 320 // Fixes the invalid 100% width console warning by using an exact structural pixel weight
          }
        );
      }
    };

    document.body.appendChild(script);
    
    // Clean up script if user navigates away from login page
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login({ email, password });
      // if (user.status && user.status !== 'APPROVE') {
      //   logout();
      //   addToast("Account not yet approved by Admin", "error");
      //   return;
      // }
      navigate(getRedirectPath(user.role));
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem', fontFamily: "'Inter', -apple-system, sans-serif"
    }}>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      {/* Background orbs */}
      <div style={{
        position: 'fixed', top: '-20%', left: '-10%',
        width: '500px', height: '500px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'fixed', bottom: '-20%', right: '-10%',
        width: '600px', height: '600px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(14,165,233,0.12) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />

      <div style={{ width: '100%', maxWidth: 480, position: 'relative', zIndex: 1 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 60, height: 60, borderRadius: 16,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            boxShadow: '0 8px 24px rgba(99,102,241,0.4)', marginBottom: '1rem'
          }}>
            <GraduationCap size={30} color="white" />
          </div>
          <h1 style={{ color: '#fff', fontSize: '2rem', fontWeight: 800, margin: 0 }}>PALS</h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', margin: '0.4rem 0 0', fontSize: '0.9rem' }}>
            Platform for Academic Learning & Support
          </p>
        </div>

        {/* Login Card */}
        <div style={{
          background: 'rgba(255,255,255,0.05)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 20, padding: '2rem',
          boxShadow: '0 20px 60px rgba(0,0,0,0.4)'
        }}>
          <h2 style={{ color: '#fff', fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem', marginTop: 0 }}>
            Sign In
          </h2>

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)',
              color: '#fca5a5', padding: '0.75rem 1rem', borderRadius: 10,
              marginBottom: '1rem', fontSize: '0.875rem'
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem', marginBottom: 6 }}>
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="your@email.com"
                style={{
                  width: '100%', padding: '0.75rem 1rem', boxSizing: 'border-box',
                  borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)',
                  background: 'rgba(255,255,255,0.07)', color: '#fff',
                  fontSize: '0.95rem', outline: 'none',
                }}
              />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem' }}>
                  Password
                </label>
                <Link to="/forgot-password" style={{ color: '#8b5cf6', fontSize: '0.85rem', textDecoration: 'none' }}>
                  Forgot Password?
                </Link>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  style={{
                    width: '100%', padding: '0.75rem 3rem 0.75rem 1rem', boxSizing: 'border-box',
                    borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)',
                    background: 'rgba(255,255,255,0.07)', color: '#fff',
                    fontSize: '0.95rem', outline: 'none',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'rgba(255,255,255,0.4)', padding: 0
                  }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '0.85rem',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                color: '#fff', border: 'none', borderRadius: 10,
                fontSize: '0.95rem', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                opacity: loading ? 0.7 : 1, transition: 'all 0.2s',
                boxShadow: '0 4px 15px rgba(99,102,241,0.4)'
              }}
            >
              {loading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : null}
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop: '1.5rem', marginBottom: '1rem', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'rgba(255,255,255,0.15)' }}></div>
              <span style={{ padding: '0 10px', color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>OR CONTINUING WITH</span>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'rgba(255,255,255,0.15)' }}></div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', marginTop: '1rem' }}>
              {/* Container hook where Google script injects the iframe button */}
              <div id="googleSignInButtonDiv" style={{ width: '320px', display: 'block' }}></div>
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem' }}>
            Don't have an account?{' '}
          </span>
          <Link to="/signup" style={{ color: '#8b5cf6', fontSize: '0.85rem', textDecoration: 'none', fontWeight: 600 }}>
            Sign Up
          </Link>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input::placeholder { color: rgba(255,255,255,0.25); }
        input:focus { border-color: rgba(99,102,241,0.6) !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.15); }
      `}</style>
    </div>
  );
};

export default Login;
