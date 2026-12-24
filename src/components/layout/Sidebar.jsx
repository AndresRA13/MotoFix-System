import React from 'react';
import { NavLink } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { resolveAssetUrl } from '../../api/client';

export default function Sidebar({ isOpen, onClose, isCollapsed = false, onToggleCollapse }) {
  const { getDashboardMetrics, settings } = useData();
  const { user, role } = useAuth();
  const metrics = getDashboardMetrics();

  // En móvil el drawer siempre se muestra expandido para facilitar lectura táctil
  const compact = isCollapsed && !isOpen;

  const navItems = [
    { section: 'Operación Taller' },
    { id: 'dashboard', path: '/dashboard', label: 'Dashboard', icon: 'fa-chart-pie', roles: ['admin', 'recepcion', 'mecanico'] },
    {
      id: 'orders',
      path: '/orders',
      label: 'Órdenes Activas',
      icon: 'fa-wrench',
      badge: metrics.activeOrdersCount,
      roles: ['admin', 'recepcion', 'mecanico']
    },
    { id: 'pos', path: '/pos', label: 'Cobro & POS', icon: 'fa-file-invoice-dollar', roles: ['admin', 'recepcion'] },
    { id: 'cash-register', path: '/cash-register', label: 'Caja & Gastos', icon: 'fa-vault', roles: ['admin', 'recepcion'] },
    { id: 'history', path: '/history', label: 'Historial Entregadas', icon: 'fa-box-archive', roles: ['admin', 'recepcion'] },

    { section: 'Gestión' },
    { id: 'mechanics', path: '/mechanics', label: 'Mecánicos', icon: 'fa-user-gear', roles: ['admin', 'recepcion'] },
    { id: 'inventory', path: '/inventory', label: 'Inventario & Tarifas', icon: 'fa-boxes-stacked', roles: ['admin', 'recepcion', 'mecanico'] },
    { id: 'clients', path: '/clients', label: 'Clientes & Motos', icon: 'fa-address-book', roles: ['admin', 'recepcion', 'mecanico'] },

    { section: 'Sistema' },
    { id: 'reports', path: '/reports', label: 'Reportes & Utilidad', icon: 'fa-chart-line', roles: ['admin'] },
    { id: 'settings', path: '/settings', label: 'Configuración & Usuarios', icon: 'fa-sliders', roles: ['admin'] }
  ].filter((item, idx, arr) => {
    if (!item.section) return !item.roles || item.roles.includes(role);
    const nextNonSection = arr.slice(idx + 1).find((n) => !n.section);
    return nextNonSection && (!nextNonSection.roles || nextNonSection.roles.includes(role));
  });

  return (
    <>
      {/* Backdrop con desenfoque para móvil/tablet */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[998] lg:hidden animate-in fade-in duration-200"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Rail / Menú lateral abrible */}
      <aside
        className={`bg-dark-sidebar border-r border-dark-border flex flex-col fixed top-0 bottom-0 left-0 z-[999] transition-all duration-300 ease-out lg:translate-x-0 ${
          compact ? 'w-[280px] lg:w-[76px]' : 'w-[280px] lg:w-[264px]'
        } ${
          isOpen ? 'translate-x-0 shadow-[0_0_50px_rgba(0,0,0,0.8)]' : '-translate-x-full'
        }`}
      >
        {/* Botón flotante abrible en el borde derecho (solo escritorio) */}
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex absolute -right-3 top-6 w-6 h-6 rounded-full bg-dark-card border border-dark-border text-gray-400 hover:text-brand-500 hover:border-brand-500/50 items-center justify-center shadow-md transition-all cursor-pointer z-20"
            title={compact ? 'Expandir barra lateral' : 'Contraer barra lateral'}
            aria-label={compact ? 'Expandir barra lateral' : 'Contraer barra lateral'}
          >
            <i className={`fa-solid ${compact ? 'fa-chevron-right' : 'fa-chevron-left'} text-[10px]`}></i>
          </button>
        )}

        {/* Encabezado del Menú / Logo */}
        <div
          className={`flex items-center border-b border-dark-border/70 transition-all ${
            compact ? 'p-4 justify-center' : 'p-5 justify-between'
          }`}
        >
          <div className={`flex items-center min-w-0 ${compact ? 'justify-center' : 'gap-3'}`}>
            <button
              type="button"
              onClick={onToggleCollapse}
              className="w-10 h-10 bg-black/40 border border-dark-border rounded-xl flex items-center justify-center overflow-hidden shrink-0 p-1.5 hover:border-brand-500/50 transition-colors cursor-pointer"
              title={compact ? 'Abrir menú' : 'NexStore'}
            >
              <img
                src={settings?.logoUrl ? resolveAssetUrl(settings.logoUrl) : '/assets/img/next-store.svg'}
                alt={settings?.name || 'NexStore'}
                className="w-full h-full object-contain"
              />
            </button>

            {!compact && (
              <div className="min-w-0">
                <h1 className="text-lg font-black tracking-tight text-white leading-tight">
                  NEX<span className="text-[#ed1c2b]">STORE</span>
                </h1>
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold truncate">
                  {settings?.name || 'Taller & Repuestos'}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            className="lg:hidden w-8 h-8 rounded-full bg-white/5 border border-dark-border text-gray-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
            onClick={onClose}
            aria-label="Cerrar menú"
          >
            <i className="fa-solid fa-xmark text-base"></i>
          </button>
        </div>

        {/* Lista de Vistas de Navegación */}
        <nav
          className={`flex-1 flex flex-col overflow-y-auto overflow-x-hidden ${
            compact ? 'p-2.5 items-center gap-2 pt-5' : 'p-3 gap-1'
          }`}
        >
          {navItems.map((item, idx) => {
            if (item.section) {
              if (compact) {
                return idx === 0 ? null : (
                  <div key={idx} className="w-7 h-px bg-dark-border/70 my-1 shrink-0" />
                );
              }
              return (
                <div
                  key={idx}
                  className="text-[10px] uppercase tracking-wider text-gray-500 font-extrabold px-3 pt-3 pb-1"
                >
                  {item.section}
                </div>
              );
            }

            return (
              <NavLink
                key={item.id}
                to={item.path}
                onClick={onClose}
                title={compact ? item.label : undefined}
                className={({ isActive }) =>
                  compact
                    ? `w-11 h-11 rounded-full flex items-center justify-center relative transition-all shrink-0 cursor-pointer group ${
                        isActive
                          ? 'bg-brand-500 text-white shadow-[0_4px_14px_rgba(237,28,43,0.35)]'
                          : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`
                    : `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all w-full text-left relative cursor-pointer ${
                        isActive
                          ? "text-brand-500 bg-brand-500/15 font-bold before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:bg-brand-500 before:rounded-r before:shadow-[0_0_10px_#ed1c2b]"
                          : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`
                }
              >
                <i className={`fa-solid ${item.icon} ${compact ? 'text-[15px]' : 'text-base w-5 text-center shrink-0'}`}></i>

                {!compact && <span className="truncate">{item.label}</span>}

                {typeof item.badge === 'number' && (
                  compact ? (
                    item.badge > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-500 text-white text-[10px] font-black flex items-center justify-center border-2 border-dark-sidebar shadow-sm">
                        {item.badge}
                      </span>
                    )
                  ) : (
                    <span className="ml-auto bg-brand-500 text-white text-xs font-black px-2 py-0.5 rounded-full shrink-0">
                      {item.badge}
                    </span>
                  )
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Pie del Menú / Perfil limpio */}
        {user && (
          <div
            className={`border-t border-dark-border/60 flex flex-col ${
              compact ? 'p-3 items-center' : 'p-3'
            }`}
          >
            {compact ? (
              <div
                className="w-10 h-10 rounded-full bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-brand-500 font-bold text-xs uppercase relative"
                title={`${user.name || user.email} (${role})`}
              >
                {user.email ? user.email.charAt(0).toUpperCase() : <i className="fa-solid fa-user text-xs"></i>}
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-dark-sidebar"></span>
              </div>
            ) : (
              <div className="flex items-center gap-3 px-2.5 py-2 rounded-xl">
                <div className="w-9 h-9 rounded-full bg-brand-500/15 border border-brand-500/30 flex items-center justify-center shrink-0 text-brand-500 font-black text-xs uppercase relative">
                  {user.email ? user.email.charAt(0).toUpperCase() : <i className="fa-solid fa-user text-xs"></i>}
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-dark-sidebar"></span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-white leading-tight">
                    {user.name || (user.email ? user.email.split('@')[0] : 'Administrador')}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate leading-tight mt-0.5">
                    {user.email || role}
                  </p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-400 shrink-0">
                  {role}
                </span>
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
