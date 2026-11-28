import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(() => {
    const saved = localStorage.getItem('gym_admin_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('gym_auth_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        try {
          const res = await api.getMe();
          if (res.success && res.admin) {
            setAdmin(res.admin);
            localStorage.setItem('gym_admin_user', JSON.stringify(res.admin));
          }
        } catch (err) {
          console.warn('Session expired or invalid token:', err.message);
          logout();
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, [token]);

  const login = async (username, password, age) => {
    const data = await api.login({ username, password, age });
    if (data.success && data.token) {
      localStorage.setItem('gym_auth_token', data.token);
      localStorage.setItem('gym_admin_user', JSON.stringify(data.admin));
      setToken(data.token);
      setAdmin(data.admin);
      return data;
    }
    throw new Error(data.message || 'Login failed.');
  };

  const logout = () => {
    localStorage.removeItem('gym_auth_token');
    localStorage.removeItem('gym_admin_user');
    setToken(null);
    setAdmin(null);
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        token,
        isAuthenticated: !!token,
        login,
        logout,
        loading,
      }}
    >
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
