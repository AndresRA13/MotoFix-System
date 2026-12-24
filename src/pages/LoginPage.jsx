import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthOverlay from '../components/auth/AuthOverlay';
import MotoFixLoader from '../components/common/MotoFixLoader';

export default function LoginPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <MotoFixLoader
        message="Cargando NexStore..."
        subMessage="Verificando acceso y preparando el sistema"
      />
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <AuthOverlay />;
}
