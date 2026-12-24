import React from 'react';
import PlateBadge from '../common/PlateBadge';
import StatusBadge from '../common/StatusBadge';
import { formatMoney } from '../../utils/formatters';

export default function RecentOrdersTable({ orders, getVehicleById, getClientById, currency, onViewDetail }) {
  const activeOrders = orders.filter((o) => o.status !== 'entregada' && o.status !== 'cancelada');

  if (activeOrders.length === 0) {
    return (
      <div className="w-full bg-dark-card border border-dark-border rounded-xl py-8 px-4 text-center text-sm text-gray-500">
        No hay motocicletas activas en el taller actualmente.
      </div>
    );
  }

  return (
    <>
      {/* Vista móvil compacta en lista de tarjetas */}
      <div className="md:hidden bg-dark-card border border-dark-border rounded-xl divide-y divide-dark-border overflow-hidden">
        {activeOrders.map((o) => {
          const vehicle = getVehicleById(o.vehicleId) || {};
          const client = getClientById(o.clientId) || {};
          return (
            <div
              key={o.id}
              onClick={() => onViewDetail(o.id)}
              className="p-3 flex flex-col gap-2 hover:bg-dark-card-hover transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono font-black text-brand-500 text-xs bg-brand-500/10 border border-brand-500/25 px-1.5 py-0.5 rounded shrink-0">
                    #{o.orderNumber}
                  </span>
                  <PlateBadge plate={vehicle.plate} />
                </div>
                <StatusBadge status={o.status} />
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">
                    {vehicle.brand || ''} {vehicle.model || ''}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    {client.name || 'Cliente general'} · {o.mechanicName || 'Sin asignar'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-black text-brand-500 text-xs">
                    {formatMoney(o.totalAmount, currency)}
                  </span>
                  <button
                    type="button"
                    className="w-7 h-7 rounded-lg bg-white/5 border border-dark-border text-gray-400 flex items-center justify-center cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewDetail(o.id);
                    }}
                    title="Ver Detalle"
                  >
                    <i className="fa-solid fa-eye text-xs"></i>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Vista escritorio en tabla */}
      <div className="hidden md:block w-full overflow-x-auto bg-dark-card border border-dark-border rounded-xl">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">N° Orden</th>
              <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Placa / Moto</th>
              <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Cliente</th>
              <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Mecánico</th>
              <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Estado</th>
              <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Total</th>
              <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Acción</th>
            </tr>
          </thead>
          <tbody>
            {activeOrders.map((o) => {
              const vehicle = getVehicleById(o.vehicleId) || {};
              const client = getClientById(o.clientId) || {};

              return (
                <tr key={o.id} className="hover:bg-dark-card-hover transition-colors">
                  <td className="px-5 py-4 border-b border-white/[0.03] text-gray-200">
                    <strong className="font-bold text-white">#{o.orderNumber}</strong>
                  </td>
                  <td className="px-5 py-4 border-b border-white/[0.03]">
                    <PlateBadge plate={vehicle.plate} />
                    <br />
                    <small className="text-gray-400 text-xs mt-0.5 inline-block">
                      {vehicle.brand || ''} {vehicle.model || ''}
                    </small>
                  </td>
                  <td className="px-5 py-4 border-b border-white/[0.03] text-gray-200 font-medium">
                    {client.name || 'Cliente general'}
                  </td>
                  <td className="px-5 py-4 border-b border-white/[0.03] text-gray-300">
                    {o.mechanicName || 'Sin asignar'}
                  </td>
                  <td className="px-5 py-4 border-b border-white/[0.03]">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-5 py-4 border-b border-white/[0.03] font-bold text-brand-500">
                    {formatMoney(o.totalAmount, currency)}
                  </td>
                  <td className="px-5 py-4 border-b border-white/[0.03]">
                    <button
                      className="w-8 h-8 rounded-lg bg-white/5 border border-dark-border text-gray-400 hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center cursor-pointer"
                      onClick={() => onViewDetail(o.id)}
                      title="Ver Detalle"
                    >
                      <i className="fa-solid fa-eye"></i>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
