import React, { useContext } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { 
  hasManagementAccess, 
  hasClinicAccess, 
  hasInventoryAccess 
} from '../utils/permissions';

const ProtectedRoute = ({ allowedRoles, requiredPermission, requiredSection }) => {
  const { user, loading, hasPermission } = useContext(AuthContext);
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const userRole = (user.role || '').toLowerCase();

  // Superadmin always has unrestricted access
  if (userRole === 'admin') {
    return <Outlet />;
  }

  // Section-level authorization guard
  if (requiredSection === 'management') {
    if (!hasManagementAccess(user)) {
      return <Navigate to="/unauthorized" replace />;
    }
  } else if (requiredSection === 'clinic') {
    if (!hasClinicAccess(user)) {
      return <Navigate to="/unauthorized" replace />;
    }
  } else if (requiredSection === 'inventory') {
    if (!hasInventoryAccess(user)) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  // Check required granular permission if specified
  if (requiredPermission) {
    if (!hasPermission(requiredPermission)) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  // Check allowed roles if specified
  if (allowedRoles && allowedRoles.length > 0) {
    if (allowedRoles.includes('clinic_all')) {
      if (userRole === 'inventory') {
        return <Navigate to="/unauthorized" replace />;
      }
    } else {
      const normalizedAllowed = allowedRoles.map(r => r.toLowerCase());
      if (!normalizedAllowed.includes(userRole)) {
        return <Navigate to="/unauthorized" replace />;
      }
    }
  }

  return <Outlet />;
};


export default ProtectedRoute;
