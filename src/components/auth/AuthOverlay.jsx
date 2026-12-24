import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';
import { API_BASE_URL, resolveAssetUrl } from '../../api/client';

export default function AuthOverlay() {
  const navigate = useNavigate();
  const { login, register, hasUsers } = useAuth();
  const { showToast } = useToast();
  const { isLight, toggleTheme } = useTheme();
  const [isLoginTab, setIsLoginTab] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [branding, setBranding] = useState({ name: '', logoUrl: '' });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/public/branding`);
        const data = await res.json();
        if (active && res.ok && data) {
          setBranding({ name: data.name || '', logoUrl: data.logoUrl || '' });
        }
      } catch {
        // fallback to default icon
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const allowSignup = !hasUsers;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('Por favor completa todos los campos', 'danger');
      return;
    }

    setSubmitting(true);
    if (isLoginTab || !allowSignup) {
      const res = await login(email, password);
      if (res.success) {
        showToast('¡Sesión iniciada correctamente!');
        navigate('/dashboard');
      } else {
        showToast(res.error, 'danger');
      }
    } else {
      const res = await register(email, password);
      if (res.success) {
        showToast('¡Cuenta creada e ingreso exitoso!');
        navigate('/dashboard');
      } else {
        showToast(res.error, 'danger');
      }
    }
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 bg-[radial-gradient(circle_at_center,var(--nx-card)_0%,var(--nx-bg)_100%)] z-[9999] flex items-center justify-center p-4 backdrop-blur-md">
      <div className="bg-dark-card border border-dark-border rounded-xl w-full max-w-md p-6 sm:p-8 shadow-2xl flex flex-col gap-5 relative overflow-hidden before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-1 before:bg-gradient-to-r before:from-brand-500 before:to-brand-600">
        <button
          type="button"
          onClick={toggleTheme}
          className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/5 border border-dark-border text-gray-400 hover:text-brand-500 flex items-center justify-center transition-colors cursor-pointer"
          title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
        >
          <i className={`fa-solid ${isLight ? 'fa-moon' : 'fa-sun'} text-xs`}></i>
        </button>
        <div className="text-center">
          <div className="w-16 h-16 bg-black/40 border border-dark-border rounded-xl flex items-center justify-center overflow-hidden mx-auto mb-3 p-2">
            <img
              src={branding.logoUrl ? resolveAssetUrl(branding.logoUrl) : '/assets/img/next-store.svg'}
              alt={branding.name || 'NexStore'}
              className="w-full h-full object-contain"
            />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">
            NEX<span className="text-[#ed1c2b]">STORE</span>
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {branding.name || 'Sistema de Gestión de Taller & Repuestos'}
          </p>
        </div>

        {allowSignup && (
          <div className="flex bg-black/30 p-1 rounded-lg border border-dark-border gap-1">
            <button
              type="button"
              className={`flex-1 py-2 text-center text-xs font-bold rounded-md transition-all cursor-pointer ${
                isLoginTab ? 'bg-brand-500 text-white shadow-sm' : 'text-gray-400 hover:text-white'
              }`}
              onClick={() => setIsLoginTab(true)}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              className={`flex-1 py-2 text-center text-xs font-bold rounded-md transition-all cursor-pointer ${
                !isLoginTab ? 'bg-brand-500 text-white shadow-sm' : 'text-gray-400 hover:text-white'
              }`}
              onClick={() => setIsLoginTab(false)}
            >
              Crear Cuenta Admin
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
              <i className="fa-solid fa-envelope text-brand-500"></i> Correo Electrónico
            </label>
            <input
              type="email"
              className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-gray-100 text-sm focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all placeholder:text-gray-500"
              placeholder="admin@motofix.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
              <i className="fa-solid fa-key text-brand-500"></i> Contraseña
            </label>
            <input
              type="password"
              className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-gray-100 text-sm focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all placeholder:text-gray-500"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 mt-2 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold text-sm shadow-[0_0_20px_rgba(237,28,43,0.25)] hover:brightness-110 hover:shadow-[0_0_25px_rgba(237,28,43,0.4)] transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            disabled={submitting}
          >
            <i className={`fa-solid ${isLoginTab || !allowSignup ? 'fa-right-to-bracket' : 'fa-user-plus'}`}></i>
            {submitting
              ? ' Procesando...'
              : isLoginTab || !allowSignup
              ? ' INGRESAR AL SISTEMA'
              : ' CREAR CUENTA Y ENTRAR'}
          </button>
        </form>

        <div className="pt-3 border-t border-dark-border/60 flex items-center justify-between text-xs text-gray-400">
          <span>¿Eres cliente del taller?</span>
          <Link
            to="/seguimiento"
            className="text-brand-400 hover:text-brand-300 font-semibold flex items-center gap-1.5"
          >
            <i className="fa-solid fa-magnifying-glass-location"></i> Consultar estado de mi moto
          </Link>
        </div>
      </div>
    </div>
  );
}
