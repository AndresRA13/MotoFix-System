import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest, getAuthToken, setAuthToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasUsers, setHasUsers] = useState(true);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const status = await apiRequest('/auth/setup-status').catch(() => ({ hasUsers: true }));
        if (active) setHasUsers(Boolean(status?.hasUsers));

        const token = getAuthToken();
        if (!token) {
          if (active) setLoading(false);
          return;
        }

        const res = await apiRequest('/auth/me');
        if (active) {
          setUser(res.user || null);
        }
      } catch {
        setAuthToken(null);
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    verifySession();

    const handleUnauthorized = () => {
      setAuthToken(null);
      setUser(null);
    };

    window.addEventListener('motofix:unauthorized', handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('motofix:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = async (email, password) => {
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      setAuthToken(res.token);
      setUser(res.user);
      setHasUsers(true);
      return { success: true, user: res.user };
    } catch (err) {
      console.error('Login error:', err);
      return { success: false, error: err.message || 'Error al iniciar sesión' };
    }
  };

  const register = async (email, password, name) => {
    try {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, name })
      });
      setAuthToken(res.token);
      setUser(res.user);
      setHasUsers(true);
      return { success: true, user: res.user };
    } catch (err) {
      console.error('Register error:', err);
      return { success: false, error: err.message || 'Error al registrar la cuenta' };
    }
  };

  const logout = async () => {
    try {
      if (getAuthToken()) {
        await apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
      }
    } finally {
      setAuthToken(null);
      setUser(null);
    }
    return { success: true };
  };

  const role = user?.role || 'mecanico';
  const isAdmin = role === 'admin';
  const isRecepcion = role === 'recepcion';
  const isMecanico = role === 'mecanico';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        hasUsers,
        role,
        isAdmin,
        isRecepcion,
        isMecanico,
        canManageFinances: isAdmin || isRecepcion,
        canEditCatalog: isAdmin || isRecepcion,
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
