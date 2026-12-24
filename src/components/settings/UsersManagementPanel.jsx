import React, { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ROLE_LABELS = {
  admin: 'Administrador',
  recepcion: 'Recepción / Caja',
  mecanico: 'Mecánico'
};

export default function UsersManagementPanel() {
  const { mechanics } = useData();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('recepcion');
  const [mechanicId, setMechanicId] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      const res = await apiRequest('/users');
      setUsers(res.users || []);
    } catch (err) {
      console.error('Error loading users:', err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest('/users');
        if (active) setUsers(res.users || []);
      } catch (err) {
        console.error('Error loading users:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      showToast('Correo válido y contraseña mínimo 6 caracteres', 'danger');
      return;
    }
    try {
      await apiRequest('/users', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          mechanicId: role === 'mecanico' ? mechanicId || null : null
        })
      });
      showToast('Usuario creado correctamente');
      setName('');
      setEmail('');
      setPassword('');
      setRole('recepcion');
      setMechanicId('');
      await loadUsers();
    } catch (err) {
      showToast(err.message || 'Error al crear usuario', 'danger');
    }
  };

  const handleToggleActive = async (u) => {
    if (u.id === currentUser?.id) {
      showToast('No puedes desactivar tu propio usuario', 'danger');
      return;
    }
    try {
      await apiRequest(`/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !u.isActive })
      });
      showToast(`Usuario ${u.isActive ? 'desactivado' : 'activado'}`);
      await loadUsers();
    } catch (err) {
      showToast(err.message || 'Error al actualizar usuario', 'danger');
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`¿Eliminar definitivamente al usuario ${u.email}?`)) return;
    try {
      await apiRequest(`/users/${u.id}`, { method: 'DELETE' });
      showToast('Usuario eliminado');
      await loadUsers();
    } catch (err) {
      showToast(err.message || 'Error al eliminar usuario', 'danger');
    }
  };

  return (
    <div className="mt-6 bg-dark-card border border-dark-border rounded-xl p-4 sm:p-6">
      <div className="mb-5 pb-4 border-b border-dark-border flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <i className="fa-solid fa-users-gear text-brand-500"></i> Gestión de Usuarios y Roles
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Crea cuentas para recepcionistas/cajeros o mecánicos con permisos limitados.
          </p>
        </div>
        <span className="text-xs font-bold text-brand-400 bg-brand-500/10 border border-brand-500/25 px-3 py-1 rounded-full">
          {users.length} usuarios
        </span>
      </div>

      <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-6 gap-3 mb-6 items-end">
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">Nombre</label>
          <input
            type="text"
            className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
            placeholder="Ej: Laura Caja"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">Correo</label>
          <input
            type="email"
            className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
            placeholder="laura@motofix.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">Contraseña</label>
          <input
            type="password"
            minLength={6}
            className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">Rol</label>
          <select
            className="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="recepcion">Recepción / Caja</option>
            <option value="mecanico">Mecánico</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">Mecánico Vinculado</label>
          <select
            className="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-xs text-white disabled:opacity-40"
            value={mechanicId}
            onChange={(e) => setMechanicId(e.target.value)}
            disabled={role !== 'mecanico'}
          >
            <option value="">-- Todos / Ninguno --</option>
            {mechanics.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="py-2 px-4 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold text-xs hover:brightness-110 transition-all cursor-pointer h-[34px]"
        >
          <i className="fa-solid fa-user-plus mr-1"></i> Crear Usuario
        </button>
      </form>

      {/* Vista móvil usuarios */}
      <div className="md:hidden border border-dark-border rounded-xl divide-y divide-dark-border overflow-hidden">
        {users.map((u) => (
          <div key={u.id} className="p-3 flex flex-col gap-2 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-white truncate">{u.name}</p>
                <p className="text-[11px] text-gray-400 truncate">{u.email}</p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  u.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                }`}
              >
                {u.isActive ? 'Activo' : 'Inactivo'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="bg-brand-500/15 border border-brand-500/30 text-brand-400 px-2 py-0.5 rounded text-[10px] font-semibold">
                {ROLE_LABELS[u.role] || u.role}
              </span>
              {u.id !== currentUser?.id && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(u)}
                    className="px-2 py-1 rounded bg-white/5 border border-dark-border text-gray-300 text-[11px] cursor-pointer"
                  >
                    {u.isActive ? 'Desactivar' : 'Activar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteUser(u)}
                    className="px-2 py-1 rounded bg-red-500/15 border border-red-500/30 text-red-400 text-[11px] cursor-pointer"
                  >
                    <i className="fa-solid fa-trash"></i>
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-dark-border text-gray-400 bg-white/[0.02]">
              <th className="px-4 py-2.5">Nombre</th>
              <th className="px-4 py-2.5">Correo</th>
              <th className="px-4 py-2.5">Rol</th>
              <th className="px-4 py-2.5">Estado</th>
              <th className="px-4 py-2.5 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-white/5 text-gray-200">
                <td className="px-4 py-2.5 font-bold text-white">{u.name}</td>
                <td className="px-4 py-2.5 text-gray-300">{u.email}</td>
                <td className="px-4 py-2.5">
                  <span className="bg-brand-500/15 border border-brand-500/30 text-brand-400 px-2 py-0.5 rounded font-semibold">
                    {ROLE_LABELS[u.role] || u.role}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      u.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                    }`}
                  >
                    {u.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-center">
                  <div className="flex items-center justify-center gap-2">
                    {u.id !== currentUser?.id && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className="px-2 py-1 rounded bg-white/5 border border-dark-border text-gray-300 hover:text-white cursor-pointer"
                        >
                          {u.isActive ? 'Desactivar' : 'Activar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          className="px-2 py-1 rounded bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 cursor-pointer"
                        >
                          <i className="fa-solid fa-trash"></i>
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

