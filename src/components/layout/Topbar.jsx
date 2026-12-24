import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { resolveAssetUrl } from '../../api/client';

const TITLES = {
  dashboard: {
    main: 'Dashboard del Taller',
    sub: 'Visión general y métricas en tiempo real'
  },
  orders: {
    main: 'Órdenes Activas en Taller',
    sub: 'Motos en recepción, diagnóstico, reparación o listas'
  },
  history: {
    main: 'Historial de Transacciones',
    sub: 'Motos entregadas y ventas directas'
  },
  mechanics: {
    main: 'Gestión de Mecánicos',
    sub: 'Personal técnico y asignaciones'
  },
  inventory: {
    main: 'Inventario & Tarifas',
    sub: 'Catálogo de repuestos y servicios'
  },
  clients: {
    main: 'Clientes y Motocicletas',
    sub: 'Hojas de vida por placa'
  },
  pos: {
    main: 'Punto de Venta & Cobro',
    sub: 'Facturación y caja'
  },
  'cash-register': {
    main: 'Caja & Gastos Operativos',
    sub: 'Apertura, arqueo de turno y control de egresos'
  },
  settings: {
    main: 'Configuración & Usuarios',
    sub: 'Datos del taller, roles de acceso y copias de seguridad'
  },
  reports: {
    main: 'Reportes, Utilidad & Comisiones',
    sub: 'Rentabilidad neta, costos y liquidación de mecánicos'
  }
};

const ROLE_LABELS = {
  admin: 'Administrador',
  recepcion: 'Recepción / Caja',
  mecanico: 'Mecánico'
};

const READ_NOTIF_KEY = 'nexstore_read_notifications';

function getInitialReadNotifs() {
  try {
    const raw = localStorage.getItem(READ_NOTIF_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getInitials(name, fallback = 'NS') {
  const clean = String(name || '').trim();
  if (!clean) return fallback;
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export default function Topbar({ onOpenNewOrder, onToggleMenu, isCollapsed, onToggleCollapse }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    settings,
    inventory,
    workOrders,
    currentCashSession,
    refreshAll,
    getVehicleById
  } = useData();
  const { user, role, isAdmin, canManageFinances, logout } = useAuth();
  const { openNewOrder, openOrderDetail } = useModal();
  const { isLight, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [readIds, setReadIds] = useState(getInitialReadNotifs);
  const [mountNow] = useState(() => Date.now());

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const currentTab = location.pathname.replace(/^\//, '').split('/')[0] || 'dashboard';
  const titleInfo = TITLES[currentTab] || TITLES.dashboard;
  const handleNewOrder = onOpenNewOrder || openNewOrder;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const persistReadIds = (nextIds) => {
    setReadIds(nextIds);
    try {
      localStorage.setItem(READ_NOTIF_KEY, JSON.stringify(nextIds));
    } catch {
      // ignore
    }
  };

  const allNotifications = useMemo(() => {
    const list = [];

    if (canManageFinances && !currentCashSession) {
      list.push({
        id: 'cash_closed',
        icon: 'fa-vault',
        iconCls: 'bg-brand-500/15 text-brand-500',
        title: 'Caja cerrada',
        detail: 'Abre un turno en Caja & Gastos para registrar abonos y ventas.',
        onOpen: () => navigate('/cash-register')
      });
    }

    (workOrders || []).forEach((o) => {
      if (!o) return;
      const vehicle = getVehicleById(o.vehicleId) || {};
      const plate = vehicle.plate || 'Moto';

      if (o.status === 'lista') {
        list.push({
          id: `order_ready_${o.id}`,
          icon: 'fa-circle-check',
          iconCls: 'bg-emerald-500/15 text-emerald-400',
          title: `Orden #${o.orderNumber} lista (${plate})`,
          detail: 'Lista para entrega y cobro al cliente.',
          onOpen: () => openOrderDetail(o.id)
        });
      }

      if (o.approvalStatus === 'pendiente' && o.status !== 'cancelada' && o.status !== 'entregada') {
        list.push({
          id: `order_pending_${o.id}`,
          icon: 'fa-file-signature',
          iconCls: 'bg-blue-500/15 text-blue-400',
          title: `Cotización pendiente #${o.orderNumber}`,
          detail: `${plate} espera aprobación del cliente.`,
          onOpen: () => openOrderDetail(o.id)
        });
      }

      if (o.status === 'entregada' && o.nextServiceDate) {
        const daysLeft = Math.ceil((new Date(o.nextServiceDate).getTime() - mountNow) / 86400000);
        if (daysLeft <= 15) {
          list.push({
            id: `maint_${o.id}`,
            icon: 'fa-calendar-check',
            iconCls: 'bg-purple-500/15 text-purple-400',
            title: `Mantenimiento próximo: ${plate}`,
            detail: daysLeft <= 0 ? 'Mantenimiento vencido.' : `Vence en ${daysLeft} día${daysLeft !== 1 ? 's' : ''}.`,
            onOpen: () => navigate('/clients')
          });
        }
      }
    });

    (inventory || []).forEach((p) => {
      if (p && (Number(p.stock) || 0) <= (Number(p.minStock) || 0)) {
        list.push({
          id: `low_stock_${p.id}_${p.stock}`,
          icon: 'fa-triangle-exclamation',
          iconCls: 'bg-red-500/15 text-red-400',
          title: `Stock bajo: ${p.name}`,
          detail: `Quedan ${p.stock} uds (mínimo ${p.minStock}).`,
          onOpen: () => navigate('/inventory')
        });
      }
    });

    return list;
  }, [canManageFinances, currentCashSession, workOrders, inventory, getVehicleById, mountNow, navigate, openOrderDetail]);

  const unreadNotifications = useMemo(() => {
    const readSet = new Set(readIds);
    return allNotifications.filter((n) => !readSet.has(n.id));
  }, [allNotifications, readIds]);

  const handleMarkAsRead = (id, e) => {
    e?.stopPropagation();
    if (!readIds.includes(id)) {
      persistReadIds([...readIds, id]);
    }
  };

  const handleMarkAllAsRead = () => {
    const merged = Array.from(new Set([...readIds, ...allNotifications.map((n) => n.id)]));
    persistReadIds(merged);
    showToast('Todas las notificaciones marcadas como leídas');
  };

  const handleRefreshData = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
      showToast('Datos actualizados correctamente');
      setProfileOpen(false);
    } catch {
      showToast('No se pudieron actualizar los datos', 'danger');
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    showToast('Has cerrado sesión correctamente');
    navigate('/login');
  };

  const shopDisplayName = settings?.name ? settings.name.split(' - ')[0].trim() : 'NexStore';
  const avatarInitials = getInitials(shopDisplayName || user?.name || 'NexStore', 'NS');
  const logoSrc = settings?.logoUrl ? resolveAssetUrl(settings.logoUrl) : '/assets/img/next-store.svg';

  return (
    <header className="h-[58px] sm:h-[72px] bg-dark-card/90 backdrop-blur-md border-b border-dark-border px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sticky top-0 z-[90]">
      {/* Botón Menú + Título */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          className="lg:hidden w-9 h-9 rounded-full bg-brand-500/15 border border-brand-500/30 text-brand-500 hover:bg-brand-500 hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95"
          onClick={onToggleMenu}
          aria-label="Abrir menú de navegación"
        >
          <i className="fa-solid fa-bars text-sm"></i>
        </button>

        {onToggleCollapse && (
          <button
            type="button"
            className="hidden lg:flex w-9 h-9 rounded-full bg-white/[0.04] border border-dark-border text-gray-400 hover:text-brand-500 hover:border-brand-500/40 items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Abrir menú lateral' : 'Contraer menú lateral'}
            aria-label={isCollapsed ? 'Abrir menú lateral' : 'Contraer menú lateral'}
          >
            <i className={`fa-solid ${isCollapsed ? 'fa-bars-staggered' : 'fa-outdent'} text-xs`}></i>
          </button>
        )}

        <div className="min-w-0 flex flex-col justify-center">
          <h2 className="text-base sm:text-xl font-bold text-white tracking-tight truncate leading-tight">
            {titleInfo.main}
          </h2>
          <p className="text-[11px] text-gray-400 hidden sm:block truncate leading-tight mt-0.5">
            {titleInfo.sub}
          </p>
        </div>
      </div>

      {/* Acciones derechas: [Modo Claro/Oscuro] [Notificaciones] [Nueva orden] [Perfil ⌄] */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* 1. Botón circular Modo Oscuro / Claro */}
        <button
          type="button"
          onClick={toggleTheme}
          className="w-9 h-9 rounded-full bg-white/[0.04] border border-dark-border text-gray-300 hover:text-brand-500 hover:border-brand-500/40 flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95"
          title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
          aria-label={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
        >
          <i className={`fa-solid ${isLight ? 'fa-moon' : 'fa-sun text-brand-400'} text-sm`}></i>
        </button>

        {/* 2. Botón circular Notificaciones + Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            className={`w-9 h-9 rounded-full bg-white/[0.04] border flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95 relative ${
              notifOpen
                ? 'border-brand-500 text-brand-500'
                : 'border-dark-border text-gray-300 hover:text-brand-500 hover:border-brand-500/40'
            }`}
            title="Notificaciones"
            aria-label="Notificaciones"
          >
            <i className="fa-solid fa-bell text-sm"></i>
            {unreadNotifications.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-brand-500 text-white text-[10px] font-black flex items-center justify-center border-2 border-dark-card">
                {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="fixed inset-x-3 top-[62px] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2.5 sm:w-96 bg-dark-card border border-dark-border rounded-2xl shadow-2xl overflow-hidden z-[150] animate-in fade-in zoom-in-95 duration-150">
              <div className="px-4 py-3 border-b border-dark-border flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">Notificaciones</span>
                  {unreadNotifications.length > 0 && (
                    <span className="text-[10px] font-black bg-brand-500/15 text-brand-400 px-2 py-0.5 rounded-full">
                      {unreadNotifications.length} nuevas
                    </span>
                  )}
                </div>
                {unreadNotifications.length > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    className="text-[11px] font-semibold text-brand-400 hover:underline cursor-pointer"
                  >
                    Marcar todas leídas
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-dark-border/50">
                {unreadNotifications.length === 0 ? (
                  <div className="py-10 px-4 text-center">
                    <i className="fa-solid fa-bell-slash text-2xl text-gray-500 mb-2 block"></i>
                    <p className="text-xs font-semibold text-gray-300">¡Todo al día!</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      No tienes notificaciones pendientes por revisar.
                    </p>
                  </div>
                ) : (
                  unreadNotifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        setNotifOpen(false);
                        n.onOpen?.();
                      }}
                      className="px-4 py-3 flex items-start gap-3 hover:bg-white/[0.04] transition-colors cursor-pointer"
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${n.iconCls}`}>
                        <i className={`fa-solid ${n.icon} text-xs`}></i>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white truncate">{n.title}</p>
                        <p className="text-[11px] text-gray-400 leading-snug mt-0.5">{n.detail}</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleMarkAsRead(n.id, e)}
                        className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-white text-[10px] font-bold shrink-0 cursor-pointer transition-colors"
                        title="Aceptar y marcar como leída"
                      >
                        <i className="fa-solid fa-check mr-1"></i>Leída
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* 3. Botón pill "Nueva orden" */}
        <button
          type="button"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 h-9 text-xs sm:text-sm font-bold rounded-full bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-[0_0_15px_rgba(237,28,43,0.25)] hover:brightness-110 hover:shadow-[0_0_20px_rgba(237,28,43,0.4)] transition-all cursor-pointer whitespace-nowrap shrink-0 flex-nowrap active:scale-95"
          onClick={handleNewOrder}
          title="Crear Nueva Orden de Trabajo"
        >
          <i className="fa-solid fa-plus text-xs"></i>
          <span className="hidden sm:inline">Nueva orden</span>
          <span className="sm:hidden">Orden</span>
        </button>

        {/* 4. Menú Desplegable de Perfil [NS ⌄] */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className={`flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border transition-all cursor-pointer shrink-0 active:scale-95 ${
              profileOpen
                ? 'border-brand-500 bg-brand-500/10'
                : 'border-dark-border bg-white/[0.03] hover:border-brand-500/40'
            }`}
            title="Menú de perfil y sistema"
            aria-label="Menú de perfil"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-500/25 to-brand-600/15 border border-brand-500/35 flex items-center justify-center text-[11px] font-black text-white">
              {avatarInitials}
            </div>
            <i className={`fa-solid fa-chevron-down text-[10px] text-gray-400 transition-transform ${profileOpen ? 'rotate-180' : ''}`}></i>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2.5 w-60 sm:w-64 max-w-[calc(100vw-1.5rem)] bg-dark-card border border-dark-border rounded-2xl shadow-2xl p-2 z-[150] animate-in fade-in zoom-in-95 duration-150">
              {/* Encabezado del Perfil */}
              <div className="flex items-center gap-3 px-2.5 py-2.5 mb-1 border-b border-dark-border/70">
                <div className="w-9 h-9 rounded-xl bg-black/30 border border-dark-border flex items-center justify-center overflow-hidden p-1.5 shrink-0">
                  <img src={logoSrc} alt={shopDisplayName} className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate leading-tight">
                    {shopDisplayName}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate mt-0.5">
                    {ROLE_LABELS[role] || role} · {user?.name || user?.email?.split('@')[0] || shopDisplayName}
                  </p>
                </div>
              </div>

              {/* Opciones */}
              <div className="flex flex-col gap-0.5">
                {canManageFinances && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/cash-register');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-gray-200 hover:bg-white/[0.06] transition-colors cursor-pointer text-left"
                  >
                    <i className={`fa-solid fa-wallet w-4 text-center ${currentCashSession ? 'text-emerald-400' : 'text-gray-400'}`}></i>
                    <span>{currentCashSession ? 'Caja abierta' : 'Caja cerrada'}</span>
                  </button>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-gray-200 hover:bg-white/[0.06] transition-colors cursor-pointer text-left"
                  >
                    <i className="fa-solid fa-gear w-4 text-center text-gray-400"></i>
                    <span>Configuración</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleRefreshData}
                  disabled={refreshing}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-gray-200 hover:bg-white/[0.06] transition-colors cursor-pointer text-left disabled:opacity-50"
                >
                  <i className={`fa-solid fa-arrows-rotate w-4 text-center text-gray-400 ${refreshing ? 'animate-spin text-brand-400' : ''}`}></i>
                  <span>{refreshing ? 'Actualizando...' : 'Actualizar datos'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer text-left mt-0.5"
                >
                  <i className="fa-solid fa-arrow-right-from-bracket w-4 text-center"></i>
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
