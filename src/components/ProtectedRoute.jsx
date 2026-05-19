import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_HOME = {
  faculty: '/faculty-dashboard',
  student: '/student-dashboard',
  admin: '/admin/dashboard',
  coordinator: '/coordinator/dashboard',
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
 
  if (isLoading) return null; // Or a loader component

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const role = (user.role || '').toLowerCase();

  if (allowedRoles && !allowedRoles.includes(role)) {
    // Redirect to the user's own home dashboard
    return <Navigate to={ROLE_HOME[role] || '/login'} replace />;
  }

  return children;
};

export default ProtectedRoute;
