import React, { createContext, useState, useEffect } from 'react';
import api from '../api';
import { jwtDecode } from 'jwt-decode';
import { getRoleDefaultPermissions } from '../utils/permissions';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode(token);
        // Check if token is expired
        if (decoded.exp * 1000 < Date.now()) {
          localStorage.removeItem('token');
          setUser(null);
        } else {
          // Assuming user data is stored in localStorage along with token for simplicity
          // In a real app, you might want to fetch user details from /api/auth/me
          const storedUser = JSON.parse(localStorage.getItem('user'));
          if (storedUser) setUser(storedUser);
        }
      } catch (error) {
        localStorage.removeItem('token');
        setUser(null);
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', {
        email,
        password,
      });

      if (res.data.token) {
        localStorage.setItem('token', res.data.token);
        const userData = {
          _id: res.data._id,
          name: res.data.name,
          email: res.data.email,
          role: res.data.role,
          permissions: res.data.permissions || [],
          mustChangePassword: res.data.mustChangePassword,
        };
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
        return userData;
      }
    } catch (error) {
      throw error.response?.data?.message || 'Login failed';
    }
  };

  const hasPermission = (requiredPermission) => {
    if (!user) return false;
    if (user.role && user.role.toLowerCase() === 'admin') return true;

    // Use assigned permissions, or fall back to role defaults if none assigned
    const effectivePerms = (user.permissions && user.permissions.length > 0)
      ? user.permissions
      : getRoleDefaultPermissions(user.role);

    const userPerms = (effectivePerms || []).map(p => p.toLowerCase().trim());
    const reqList = (Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission])
      .map(p => p.toLowerCase().trim());

    return reqList.some(rp => userPerms.includes(rp));
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );

};
