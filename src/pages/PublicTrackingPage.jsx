import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatMoney, formatDate, STATUS_MAP } from '../utils/formatters';
import { API_BASE_URL, resolveAssetUrl } from '../api/client';
import { useTheme } from '../context/ThemeContext';

export default function PublicTrackingPage() {
  const { isLight, toggleTheme } = useTheme();
  const [searchParams] = useSearchParams();
  const [plate, setPlate] = useState(searchParams.get('plate') || '');
  const [code, setCode] = useState(searchParams.get('code') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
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
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const performSearch = useCallback(async (searchPlate, searchCode) => {
    const p = String(searchPlate || '').trim().toUpperCase();
    const c = String(searchCode || '').trim().toUpperCase();
    if (!p || !c) return;

    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `${API_BASE_URL}/public/track?plate=${encodeURIComponent(p)}&code=${encodeURIComponent(c)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setError(data?.error || 'No se encontró la orden');
      } else {
        setResult(data);
      }
    } catch {
      setError('No se pudo conectar con el servidor del taller');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const p = (searchParams.get('plate') || '').trim().toUpperCase();
    const c = (searchParams.get('code') || '').trim().toUpperCase();
    if (!p || !c) return undefined;

    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/public/track?plate=${encodeURIComponent(p)}&code=${encodeURIComponent(c)}`
        );
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setResult(null);
          setError(data?.error || 'No se encontró la orden');
        } else {
          setError('');
          setResult(data);
        }
      } catch {
        if (active) setError('No se pudo conectar con el servidor del taller');
      }
    })();

    return () => {
      active = false;
    };
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    performSearch(plate, code);
  };

  const statusInfo = result ? STATUS_MAP[result.order.status] || { label: result.order.status, icon: 'fa-wrench' } : null;
  const currency = result?.workshop?.currency || '$';

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,var(--nx-card)_0%,var(--nx-bg)_100%)] text-gray-100 p-3 sm:p-8 overflow-x-hidden">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-black/40 border border-dark-border rounded-xl flex items-center justify-center overflow-hidden p-1.5">
              <img
                src={
                  result?.workshop?.logoUrl || branding.logoUrl
                    ? resolveAssetUrl(result?.workshop?.logoUrl || branding.logoUrl)
                    : '/assets/img/next-store.svg'
                }
                alt="NexStore"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white">
                {result?.workshop?.name || branding.name || (
                  <>
                    NEX<span className="text-[#ed1c2b]">STORE</span> — Seguimiento
                  </>
                )}
              </h1>
              <p className="text-xs text-gray-400">Consulta el estado en tiempo real de tu motocicleta</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 rounded-lg bg-white/5 border border-dark-border text-gray-300 hover:text-brand-400 flex items-center justify-center cursor-pointer"
              title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
            >
              <i className={`fa-solid ${isLight ? 'fa-moon' : 'fa-sun'} text-xs`}></i>
            </button>
            <Link
              to="/login"
              className="text-xs font-semibold text-gray-300 hover:text-brand-400 bg-white/5 border border-dark-border px-3.5 py-2 rounded-lg transition-colors"
            >
              <i className="fa-solid fa-right-to-bracket mr-1.5"></i> Acceso Personal
            </Link>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Placa de la Moto</label>
            <input
              type="text"
              className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-sm font-bold uppercase focus:outline-none focus:border-brand-500"
              placeholder="Ej: XYZ-78E"
              value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase())}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Código de Orden</label>
            <input
              type="text"
              className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-sm font-mono uppercase focus:outline-none focus:border-brand-500"
              placeholder="Ej: MF-1001"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              required
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold text-sm hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Buscando...' : 'Consultar Estado'}
            </button>
          </div>
        </form>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-4 text-sm mb-6">
            <i className="fa-solid fa-circle-exclamation mr-2"></i> {error}
          </div>
        )}

        {result && (
          <div className="bg-dark-card border border-dark-border rounded-xl p-5 sm:p-6 space-y-5 animate-in fade-in duration-300">
            <div className="flex items-center justify-between flex-wrap gap-3 pb-4 border-b border-dark-border">
              <div>
                <span className="text-xs text-brand-500 font-bold uppercase tracking-wider">
                  Orden #{result.order.orderNumber} · Código {result.order.trackingCode}
                </span>
                <h2 className="text-lg font-black text-white mt-0.5">
                  {result.vehicle.plate} — {result.vehicle.brand} {result.vehicle.model}
                </h2>
                <p className="text-xs text-gray-400">
                  Mecánico asignado: {result.order.mechanicName || 'Taller'} · Ingreso: {formatDate(result.order.entryDate)}
                </p>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-brand-500/15 border border-brand-500/30 text-brand-400 text-xs font-black uppercase flex items-center gap-2">
                <i className={`fa-solid ${statusInfo.icon}`}></i>
                {statusInfo.label}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white/[0.02] border border-dark-border rounded-lg p-3.5">
                <span className="text-[11px] text-gray-400 block">Presupuesto Total</span>
                <strong className="text-lg font-black text-brand-400">
                  {formatMoney(result.order.totalAmount, currency)}
                </strong>
              </div>
              <div className="bg-white/[0.02] border border-dark-border rounded-lg p-3.5">
                <span className="text-[11px] text-gray-400 block">Abonado</span>
                <strong className="text-lg font-black text-emerald-400">
                  {formatMoney(result.order.paidAmount, currency)}
                </strong>
              </div>
              <div className="bg-white/[0.02] border border-dark-border rounded-lg p-3.5">
                <span className="text-[11px] text-gray-400 block">Saldo Pendiente</span>
                <strong className="text-lg font-black text-white">
                  {formatMoney(Math.max(0, result.order.totalAmount - result.order.paidAmount), currency)}
                </strong>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300 mb-2">
                Detalle de Trabajos y Repuestos
              </h3>
              <div className="bg-black/30 rounded-lg border border-dark-border overflow-hidden">
                <div className="sm:hidden divide-y divide-white/5">
                  {(result.order.items || []).map((i, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="text-white font-medium truncate">{i.name}</p>
                        <p className="text-[11px] text-gray-400">Cant: {i.qty}</p>
                      </div>
                      <span className="font-bold text-brand-400 shrink-0">{formatMoney(i.qty * i.price, currency)}</span>
                    </div>
                  ))}
                </div>
                <table className="hidden sm:table w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-gray-400">
                      <th className="px-4 py-2">Ítem</th>
                      <th className="px-4 py-2">Cant.</th>
                      <th className="px-4 py-2 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(result.order.items || []).map((i, idx) => (
                      <tr key={idx} className="border-b border-white/5 text-gray-200">
                        <td className="px-4 py-2">{i.name}</td>
                        <td className="px-4 py-2">{i.qty}</td>
                        <td className="px-4 py-2 text-right font-bold text-brand-400">
                          {formatMoney(i.qty * i.price, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {result.order.photos?.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300 mb-2">
                  Evidencia Fotográfica del Taller
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {result.order.photos.map((ph) => (
                    <div key={ph.id} className="bg-black/30 border border-dark-border rounded-lg overflow-hidden">
                      <img src={resolveAssetUrl(ph.url)} alt={ph.caption || 'Foto orden'} className="w-full h-32 object-cover" />
                      {ph.caption && <p className="text-[11px] text-gray-300 p-2 truncate">{ph.caption}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.order.logs?.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300 mb-2">
                  Historial de Progreso
                </h3>
                <div className="space-y-2">
                  {result.order.logs.map((log) => (
                    <div key={log.id} className="flex items-center justify-between text-xs bg-white/[0.02] border border-white/5 rounded-lg px-3 py-2">
                      <span className="text-gray-200">{log.note || log.toStatus}</span>
                      <span className="text-gray-500 text-[11px]">{formatDate(log.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.workshop && (
              <div className="pt-3 border-t border-dark-border text-xs text-gray-400 flex flex-wrap justify-between gap-2">
                <span>{result.workshop.name} · {result.workshop.address}</span>
                <span>Tel: {result.workshop.phone}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

