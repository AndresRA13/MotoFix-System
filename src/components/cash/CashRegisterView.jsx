import React, { useState, useEffect, useCallback } from 'react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../api/client';
import { formatMoney, formatDate } from '../../utils/formatters';

export default function CashRegisterView() {
  const {
    currentCashSession,
    expenses,
    openCashSession,
    closeCashSession,
    addExpense,
    deleteExpense,
    settings
  } = useData();
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const currency = settings?.currency || '$';

  const [history, setHistory] = useState([]);
  const [openingAmount, setOpeningAmount] = useState('0');
  const [openNotes, setOpenNotes] = useState('');
  const [countedCash, setCountedCash] = useState('');
  const [closeNotes, setCloseNotes] = useState('');

  // Expense form
  const [expCategory, setExpCategory] = useState('Insumos Taller');
  const [expDescription, setExpDescription] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expPaymentMethod, setExpPaymentMethod] = useState('Efectivo');

  const loadHistory = useCallback(async () => {
    try {
      const res = await apiRequest('/cash-register/history');
      setHistory(res.sessions || []);
    } catch (err) {
      console.error('Error loading cash history:', err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest('/cash-register/history');
        if (active) setHistory(res.sessions || []);
      } catch (err) {
        console.error('Error loading cash history:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleOpenCash = async (e) => {
    e.preventDefault();
    try {
      await openCashSession(parseFloat(openingAmount) || 0, openNotes);
      showToast('Caja abierta correctamente');
      setOpeningAmount('0');
      setOpenNotes('');
      await loadHistory();
    } catch (err) {
      showToast(err.message || 'Error al abrir caja', 'danger');
    }
  };

  const handleCloseCash = async (e) => {
    e.preventDefault();
    const counted = countedCash === '' ? currentCashSession?.expectedCash || 0 : parseFloat(countedCash) || 0;
    if (!window.confirm(`¿Confirmas cerrar la caja con un conteo de ${formatMoney(counted, currency)}?`)) {
      return;
    }
    try {
      const closed = await closeCashSession(counted, closeNotes);
      const diffText =
        closed.difference === 0
          ? 'Cuadre exacto'
          : closed.difference > 0
          ? `Sobrante: ${formatMoney(closed.difference, currency)}`
          : `Faltante: ${formatMoney(Math.abs(closed.difference), currency)}`;
      showToast(`Caja cerrada. ${diffText}`);
      setCountedCash('');
      setCloseNotes('');
      await loadHistory();
    } catch (err) {
      showToast(err.message || 'Error al cerrar caja', 'danger');
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    const amt = parseFloat(expAmount) || 0;
    if (!expDescription.trim() || amt <= 0) {
      showToast('Ingresa descripción y monto válido', 'danger');
      return;
    }
    try {
      await addExpense({
        category: expCategory,
        description: expDescription.trim(),
        amount: amt,
        paymentMethod: expPaymentMethod
      });
      showToast('Gasto operativo registrado');
      setExpDescription('');
      setExpAmount('');
      await loadHistory();
    } catch (err) {
      showToast(err.message || 'Error al registrar gasto', 'danger');
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('¿Eliminar este gasto operativo?')) return;
    try {
      await deleteExpense(id);
      showToast('Gasto eliminado', 'info');
      await loadHistory();
    } catch (err) {
      showToast(err.message || 'Error al eliminar gasto', 'danger');
    }
  };

  const liveDiff =
    currentCashSession && countedCash !== ''
      ? (parseFloat(countedCash) || 0) - (currentCashSession.expectedCash || 0)
      : 0;

  return (
    <section className="animate-in fade-in duration-300 space-y-6">
      {/* Estado de Caja Actual */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5 pb-4 border-b border-dark-border">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <i className="fa-solid fa-vault text-brand-500"></i> Control de Caja y Turno
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Arqueo de efectivo, transferencias, tarjetas y egresos operativos
            </p>
          </div>
          {currentCashSession ? (
            <span className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Caja Abierta ({formatDate(currentCashSession.openedAt)})
            </span>
          ) : (
            <span className="bg-red-500/15 border border-red-500/30 text-red-400 px-3 py-1 rounded-full text-xs font-bold">
              Caja Cerrada
            </span>
          )}
        </div>

        {!currentCashSession ? (
          <form onSubmit={handleOpenCash} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Base Inicial en Efectivo ({currency})
              </label>
              <input
                type="number"
                min="0"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
                value={openingAmount}
                onChange={(e) => setOpeningAmount(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">Notas de Apertura</label>
              <input
                type="text"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
                placeholder="Ej: Turno mañana"
                value={openNotes}
                onChange={(e) => setOpenNotes(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="py-2.5 px-5 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold text-sm hover:brightness-110 transition-all cursor-pointer"
            >
              <i className="fa-solid fa-lock-open mr-2"></i> Abrir Caja
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="bg-white/[0.02] border border-dark-border rounded-xl p-3.5">
                <span className="text-[11px] text-gray-400 block">Base Inicial</span>
                <strong className="text-lg font-black text-white">
                  {formatMoney(currentCashSession.openingAmount, currency)}
                </strong>
              </div>
              <div className="bg-white/[0.02] border border-dark-border rounded-xl p-3.5">
                <span className="text-[11px] text-gray-400 block">Ingresos Efectivo</span>
                <strong className="text-lg font-black text-emerald-400">
                  {formatMoney(currentCashSession.totalCash, currency)}
                </strong>
              </div>
              <div className="bg-white/[0.02] border border-dark-border rounded-xl p-3.5">
                <span className="text-[11px] text-gray-400 block">Nequi / Transfer.</span>
                <strong className="text-lg font-black text-blue-400">
                  {formatMoney(currentCashSession.totalTransfer, currency)}
                </strong>
              </div>
              <div className="bg-white/[0.02] border border-dark-border rounded-xl p-3.5">
                <span className="text-[11px] text-gray-400 block">Gastos Turno</span>
                <strong className="text-lg font-black text-red-400">
                  {formatMoney(currentCashSession.totalExpenses, currency)}
                </strong>
              </div>
              <div className="bg-brand-500/10 border border-brand-500/30 rounded-xl p-3.5">
                <span className="text-[11px] text-brand-300 font-bold block">Efectivo Esperado</span>
                <strong className="text-lg font-black text-brand-400">
                  {formatMoney(currentCashSession.expectedCash, currency)}
                </strong>
              </div>
            </div>

            <form
              onSubmit={handleCloseCash}
              className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end pt-4 border-t border-dark-border"
            >
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Efectivo Contado ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
                  placeholder={String(currentCashSession.expectedCash || 0)}
                  value={countedCash}
                  onChange={(e) => setCountedCash(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">Diferencia</label>
                <input
                  type="text"
                  readOnly
                  className={`w-full bg-black/30 border border-dark-border rounded-lg px-3.5 py-2.5 text-sm font-bold ${
                    liveDiff === 0 ? 'text-emerald-400' : liveDiff > 0 ? 'text-blue-400' : 'text-red-400'
                  }`}
                  value={
                    countedCash === ''
                      ? '-'
                      : liveDiff === 0
                      ? 'Cuadre Exacto ($ 0)'
                      : formatMoney(liveDiff, currency)
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">Observaciones Cierre</label>
                <input
                  type="text"
                  className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
                  placeholder="Novedades del turno..."
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="py-2.5 px-4 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 hover:bg-red-500 hover:text-white font-bold text-sm transition-all cursor-pointer"
              >
                <i className="fa-solid fa-lock mr-2"></i> Cerrar Caja
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Gastos Operativos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
            <i className="fa-solid fa-money-bill-transfer text-red-400"></i> Registrar Gasto / Egreso
          </h3>
          <form onSubmit={handleAddExpense} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Categoría</label>
              <select
                className="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-sm text-gray-100"
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
              >
                <option value="Insumos Taller">Insumos Taller</option>
                <option value="Servicios Públicos">Servicios Públicos</option>
                <option value="Arriendo">Arriendo</option>
                <option value="Herramientas">Herramientas</option>
                <option value="Nómina / Vales">Nómina / Vales</option>
                <option value="General">General / Otros</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Descripción</label>
              <input
                type="text"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                placeholder="Ej: Compra de desengrasante / almuerzo"
                value={expDescription}
                onChange={(e) => setExpDescription(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Monto ({currency})</label>
                <input
                  type="number"
                  min="1"
                  className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Sale de</label>
                <select
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-sm text-gray-100"
                  value={expPaymentMethod}
                  onChange={(e) => setExpPaymentMethod(e.target.value)}
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="Nequi / Transferencia">Transferencia</option>
                  <option value="Tarjeta">Tarjeta</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold text-sm hover:brightness-110 transition-all cursor-pointer"
            >
              Registrar Egreso
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-dark-card border border-dark-border rounded-xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-dark-border flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Últimos Gastos Operativos</h3>
            <span className="text-xs text-gray-400">{expenses.length} registros</span>
          </div>

          {/* Vista móvil gastos */}
          <div className="md:hidden divide-y divide-dark-border max-h-80 overflow-y-auto">
            {expenses.length === 0 ? (
              <div className="text-center py-8 px-4 text-xs text-gray-500">No hay gastos registrados.</div>
            ) : (
              expenses.map((exp) => (
                <div key={exp.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="bg-white/5 px-1.5 py-0.5 rounded text-[10px] text-gray-300">{exp.category}</span>
                      <span className="text-[10px] text-gray-500">{formatDate(exp.expenseDate)}</span>
                    </div>
                    <p className="font-medium text-white truncate">{exp.description}</p>
                    <span className="text-[10px] text-gray-400">{exp.paymentMethod}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-red-400">-{formatMoney(exp.amount, currency)}</span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        className="text-red-400 hover:text-red-300 cursor-pointer p-1"
                        title="Eliminar gasto"
                      >
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block overflow-x-auto max-h-80">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-dark-border text-gray-400 bg-white/[0.02]">
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3">Método</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                  {isAdmin && <th className="px-4 py-3 text-center">Acción</th>}
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="text-center py-8 text-gray-500">
                      No hay gastos registrados.
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp) => (
                    <tr key={exp.id} className="border-b border-white/5 text-gray-200">
                      <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(exp.expenseDate)}</td>
                      <td className="px-4 py-2.5">
                        <span className="bg-white/5 px-2 py-0.5 rounded text-gray-300">{exp.category}</span>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-white">{exp.description}</td>
                      <td className="px-4 py-2.5 text-gray-400">{exp.paymentMethod}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-red-400">
                        -{formatMoney(exp.amount, currency)}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp.id)}
                            className="text-red-400 hover:text-red-300 cursor-pointer"
                            title="Eliminar gasto"
                          >
                            <i className="fa-solid fa-trash"></i>
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Historial de Cierres de Caja */}
      <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-dark-border">
          <h3 className="text-sm font-bold text-white">Historial de Turnos y Arqueos</h3>
        </div>

        {/* Vista móvil arqueos */}
        <div className="md:hidden divide-y divide-dark-border">
          {history.length === 0 ? (
            <div className="text-center py-8 px-4 text-xs text-gray-500">Sin arqueos registrados todavía.</div>
          ) : (
            history.map((s) => (
              <div key={s.id} className="p-3 flex flex-col gap-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white truncate">{s.openedBy}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      s.status === 'abierta'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-white/10 text-gray-300'
                    }`}
                  >
                    {s.status === 'abierta' ? 'Abierta' : 'Cerrada'}
                  </span>
                </div>
                <div className="text-[11px] text-gray-400">
                  {formatDate(s.openedAt)} → {s.closedAt ? formatDate(s.closedAt) : 'En curso'}
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                  <div>
                    <span className="text-gray-500 block">Esperado</span>
                    <strong className="text-gray-200">{formatMoney(s.expectedCash, currency)}</strong>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Contado</span>
                    <strong className="text-white">{s.countedCash !== null ? formatMoney(s.countedCash, currency) : '-'}</strong>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Diferencia</span>
                    <strong className="text-brand-400">
                      {s.difference === null ? '-' : s.difference === 0 ? '$ 0' : formatMoney(s.difference, currency)}
                    </strong>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-dark-border text-gray-400 bg-white/[0.02]">
                <th className="px-4 py-3">Apertura</th>
                <th className="px-4 py-3">Cierre</th>
                <th className="px-4 py-3">Responsable</th>
                <th className="px-4 py-3 text-right">Base</th>
                <th className="px-4 py-3 text-right">Esperado</th>
                <th className="px-4 py-3 text-right">Contado</th>
                <th className="px-4 py-3 text-right">Diferencia</th>
                <th className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-8 text-gray-500">
                    Sin arqueos registrados todavía.
                  </td>
                </tr>
              ) : (
                history.map((s) => (
                  <tr key={s.id} className="border-b border-white/5 text-gray-200">
                    <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(s.openedAt)}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{s.closedAt ? formatDate(s.closedAt) : 'En curso'}</td>
                    <td className="px-4 py-2.5">{s.openedBy}</td>
                    <td className="px-4 py-2.5 text-right">{formatMoney(s.openingAmount, currency)}</td>
                    <td className="px-4 py-2.5 text-right">{formatMoney(s.expectedCash, currency)}</td>
                    <td className="px-4 py-2.5 text-right">
                      {s.countedCash !== null ? formatMoney(s.countedCash, currency) : '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold">
                      {s.difference === null
                        ? '-'
                        : s.difference === 0
                        ? '$ 0'
                        : formatMoney(s.difference, currency)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          s.status === 'abierta'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-white/10 text-gray-300'
                        }`}
                      >
                        {s.status === 'abierta' ? 'Abierta' : 'Cerrada'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

