const jwt = require('jsonwebtoken');
const User = require('../models/User');

const Admin = require('../models/Admin');

const { AVAILABLE_PERMISSIONS } = require('../utils/permissions');

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      let user = await Admin.findById(decoded.id).select('-password');
      if (user) {
        // Admin gets all permissions
        user.permissions = [...AVAILABLE_PERMISSIONS];
      } else {
        user = await User.findById(decoded.id).select('-password');
        if (user && !user.permissions) {
          user.permissions = [];
        }
      }
      
      if (!user) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      req.user = user;

      next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// Role authorization middleware
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.map(r => r.toLowerCase()).includes(req.user.role.toLowerCase())) {
      return res.status(403).json({
        message: `Role (${req.user ? req.user.role : 'none'}) is not allowed to access this resource`,
      });
    }
    next();
  };
};

/**
 * Permission-based authorization middleware
 * Checks if the user is an admin OR possesses at least one of the specified permissions.
 * Usage: requirePermission('Patient Records') or requirePermission(['Clinical Visits', 'Treatment Records'])
 */
const requirePermission = (...requiredPermissions) => {
  // Flatten array in case an array was passed as single argument
  const flatRequired = requiredPermissions.flat().map(p => p.trim().toLowerCase());

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized, please log in' });
    }

    // System Admins always bypass permission restrictions
    if (req.user.role && req.user.role.toLowerCase() === 'admin') {
      return next();
    }

    const userPermissions = (req.user.permissions || []).map(p => p.trim().toLowerCase());

    // Check if user has at least one of the required permissions
    const hasAccess = flatRequired.some(reqPerm => userPermissions.includes(reqPerm));

    if (!hasAccess) {
      return res.status(403).json({
        message: `Access denied. Requires permission: ${requiredPermissions.flat().join(' or ')}`
      });
    }

    next();
  };
};

module.exports = { protect, authorizeRoles, requirePermission };

