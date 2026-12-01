import React, { createContext, useContext, useState, useEffect } from 'react';
import { signin as apiSignin, signup as apiSignup, BASE_URL } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('pals_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
   const [token, setToken] = useState(localStorage.getItem('pals_token'));
   const [isLoading, setIsLoading] = useState(true);

   useEffect(() => {
     // Simulate an initial check for session validity if needed
     const checkAuth = async () => {
       try {
         // Optionally verify token with backend here
         setIsLoading(false);
       } catch (err) {
         logout();
         setIsLoading(false);
       }
     };
     checkAuth();
   }, []);

  const login = async (credentials) => {
    try {
      const data = await apiSignin(credentials);
      
      // if (data.user && data.user.status === 'PENDING') {
      //   throw new Error("Your account is pending approval by the Admin. Please try again later.");
      // }

      // Backend should return user object and token
      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('pals_user', JSON.stringify(data.user));
      localStorage.setItem('pals_token', data.token);
      return data.user;
    } catch (error) {
      throw error;
    }
  };

  const signup = async (userData) => {
    try {
      return await apiSignup(userData);
    } catch (error) {
      console.error('Signup error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      const currentToken = localStorage.getItem('pals_token');
      if (currentToken) {
        await fetch(`${BASE_URL}/api/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${currentToken}`
          }
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem('pals_user');
      localStorage.removeItem('pals_token');
      sessionStorage.clear();
      window.location.href = '/login';
    }
  };

  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider value={{ user, token, login, signup, logout, isAuthenticated, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
