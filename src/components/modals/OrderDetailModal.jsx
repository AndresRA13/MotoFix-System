import React, { useState } from 'react';
import PlateBadge from '../common/PlateBadge';
import StatusBadge from '../common/StatusBadge';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatMoney, formatDate } from '../../utils/formatters';
import { sendOrderWhatsApp } from '../../utils/whatsapp';
import { resolveAssetUrl } from '../../api/client';

function compressImageToDataUrl(file, maxWidth = 1200, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function OrderDetailModal({ isOpen, onClose, orderId, onPrintOrder }) {
  const {
    workOrders,
    getClientById,
    getVehicleById,
    cancelWorkOrder,
    deleteWorkOrder,
    updateOrderApproval,
    addOrderPayment,
    uploadOrderPhoto,
    deleteOrderPhoto,
    createWarrantyOrder,
    settings
  } = useData();
  const { isAdmin, canManageFinances } = useAuth();
  const { showToast } = useToast();

  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Efectivo');
  const [payNote, setPayNote] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoStage, setPhotoStage] = useState('recepcion');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  if (!isOpen || !orderId) return null;

  const order = workOrders.find((o) => o.id === orderId);
  if (!order) return null;

  const client = getClientById(order.clientId) || {};
  const vehicle = getVehicleById(order.vehicleId) || {};
  const currency = settings?.currency || '$';
  const paidAmount = Number(order.paidAmount) || 0;
  const pendingBalance = Math.max(0, (Number(order.totalAmount) || 0) - paidAmount);

  const handleNotifyWhatsApp = () => {
    const ok = sendOrderWhatsApp({
      order,
      client,
      vehicle,
      settings,
      onNoPhone: () => showToast('⚠️ El cliente no tiene un teléfono registrado')
    });
    if (ok) {
      showToast(`Abriendo WhatsApp para notificar a ${client.name || 'cliente'}`);
    }
  };

  const handleCopyTrackingLink = async () => {
    const code = order.trackingCode || `MF-${order.orderNumber}`;
    const url = `${window.location.origin}/seguimiento?plate=${encodeURIComponent(vehicle.plate || '')}&code=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Enlace de seguimiento copiado (${code})`);
    } catch {
      showToast(`Código: ${code} · Placa: ${vehicle.plate || ''}`);
    }
  };

  const handleApproval = async (approvalStatus) => {
    try {
      await updateOrderApproval(order.id, approvalStatus);
      showToast(`Cotización marcada como ${approvalStatus}`);
    } catch (err) {
      showToast(err.message || 'Error al actualizar aprobación', 'danger');
    }
  };

  const handleAddPayment = async (e) => {
    e.preventDefault();
    const amt = parseFloat(payAmount) || 0;
    if (amt <= 0) {
      showToast('Ingresa un monto de abono válido', 'danger');
      return;
    }
    try {
      await addOrderPayment(order.id, {
        amount: amt,
        paymentMethod: payMethod,
        note: payNote.trim() || 'Abono parcial'
      });
      showToast(`Abono de ${formatMoney(amt, currency)} registrado`);
      setPayAmount('');
      setPayNote('');
    } catch (err) {
      showToast(err.message || 'Error al registrar abono', 'danger');
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const imageBase64 = await compressImageToDataUrl(file);
      await uploadOrderPhoto(order.id, {
        imageBase64,
        caption: photoCaption.trim(),
        stage: photoStage
      });
      showToast('Foto guardada en la orden');
      setPhotoCaption('');
    } catch (err) {
      showToast(err.message || 'Error al subir foto', 'danger');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleDeletePhoto = async (photoId) => {
    if (!window.confirm('¿Eliminar esta foto de la orden?')) return;
    try {
      await deleteOrderPhoto(order.id, photoId);
      showToast('Foto eliminada');
    } catch (err) {
      showToast(err.message || 'Error al eliminar foto', 'danger');
    }
  };

  const handleWarrantyReentry = async () => {
    const reason = window.prompt(
      `Describe el motivo del reingreso por garantía para la Orden #${order.orderNumber}:`
    );
    if (!reason || !reason.trim()) return;
    try {
      const created = await createWarrantyOrder(order.id, reason.trim());
      showToast(`Orden de garantía #${created.orderNumber} creada`);
      onClose();
    } catch (err) {
      showToast(err.message || 'Error al crear orden de garantía', 'danger');
    }
  };

  const handleCancelOrder = async () => {
    const confirmCancel = window.confirm(
      `¿Estás seguro de anular la Orden #${order.orderNumber}?\n\n- Se anulará el cobro y se restará de los ingresos.\n- Los repuestos utilizados serán devueltos automáticamente al inventario.`
    );
    if (!confirmCancel) return;

    try {
      await cancelWorkOrder(order.id);
      showToast(
        `Orden #${order.orderNumber} anulada. Fondos deducidos y repuestos devueltos al stock.`,
        'info'
      );
      onClose();
    } catch (err) {
      showToast(err.message || 'Error al anular la orden', 'danger');
    }
  };

  const handleDeleteActiveOrder = async () => {
    const confirmDelete = window.confirm(
      `¿Deseas eliminar definitivamente la Orden #${order.orderNumber} del taller?\n\nEsta acción quitará la orden del listado de órdenes activas.`
    );
    if (!confirmDelete) return;

    try {
      await deleteWorkOrder(order.id);
      showToast(`Orden #${order.orderNumber} eliminada del listado activo`, 'info');
      onClose();
    } catch (err) {
      showToast(err.message || 'Error al eliminar la orden', 'danger');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[1000] flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-dark-card border border-dark-border rounded-xl w-full max-w-3xl max-h-[94vh] sm:max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-3.5 sm:p-5 sm:px-6 border-b border-dark-border flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <i className="fa-solid fa-wrench text-brand-500"></i> Orden #{order.orderNumber}
            </h3>
            {order.trackingCode && (
              <button
                type="button"
                onClick={handleCopyTrackingLink}
                className="text-[11px] font-mono font-bold bg-white/5 border border-dark-border text-brand-400 hover:bg-brand-500/15 px-2.5 py-1 rounded-lg cursor-pointer"
                title="Copiar enlace público de seguimiento para el cliente"
              >
                <i className="fa-solid fa-link mr-1"></i> {order.trackingCode}
              </button>
            )}
            {order.parentOrderId && (
              <span className="text-[11px] font-bold bg-purple-500/15 border border-purple-500/30 text-purple-300 px-2 py-0.5 rounded-full">
                Reingreso Garantía
              </span>
            )}
          </div>
          <button
            className="text-gray-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
            onClick={onClose}
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <div className="p-3.5 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-5">
          <div className="flex justify-between items-center bg-white/[0.02] p-3.5 px-4 rounded-lg border border-dark-border flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <PlateBadge plate={vehicle.plate} />
              <strong className="text-white font-bold text-sm">
                {vehicle.brand || ''} {vehicle.model || ''}
              </strong>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  order.approvalStatus === 'aprobada'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : order.approvalStatus === 'rechazada'
                    ? 'bg-red-500/10 border-red-500/30 text-red-400'
                    : 'bg-brand-500/10 border-brand-500/30 text-brand-400'
                }`}
              >
                Cotización: {order.approvalStatus || 'aprobada'}
              </span>
              <StatusBadge status={order.status} />
            </div>
          </div>

          {canManageFinances && order.approvalStatus === 'pendiente' && (
            <div className="bg-brand-500/10 border border-brand-500/30 rounded-xl p-3.5 flex items-center justify-between flex-wrap gap-3">
              <span className="text-xs text-brand-200 font-semibold">
                <i className="fa-solid fa-clock mr-1.5"></i> Esta orden está pendiente de aprobación del cliente.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleApproval('aprobada')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-black text-xs font-bold cursor-pointer"
                >
                  Aprobar Cotización
                </button>
                <button
                  type="button"
                  onClick={() => handleApproval('rechazada')}
                  className="px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 text-xs font-bold cursor-pointer"
                >
                  Rechazar
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex flex-col gap-1.5 text-gray-300">
              <p>
                <i className="fa-solid fa-user text-brand-500 mr-2"></i>
                <strong className="text-gray-400">Cliente:</strong> {client.name || 'N/A'}
              </p>
              <p>
                <i className="fa-solid fa-phone text-brand-500 mr-2"></i>
                <strong className="text-gray-400">Teléfono:</strong> {client.phone || 'N/A'}
              </p>
              <p>
                <i className="fa-solid fa-gauge text-brand-500 mr-2"></i>
                <strong className="text-gray-400">Kilometraje:</strong> {vehicle.km || 0} km
              </p>
            </div>
            <div className="flex flex-col gap-1.5 text-gray-300">
              <p>
                <i className="fa-solid fa-user-gear text-brand-500 mr-2"></i>
                <strong className="text-gray-400">Mecánico:</strong> {order.mechanicName || 'N/A'}
              </p>
              <p>
                <i className="fa-solid fa-calendar text-brand-500 mr-2"></i>
                <strong className="text-gray-400">Fecha Ingreso:</strong> {formatDate(order.entryDate)}
              </p>
              <p>
                <i className="fa-solid fa-shield-halved text-brand-500 mr-2"></i>
                <strong className="text-gray-400">Garantía:</strong> {order.warrantyDays ?? 30} días
              </p>
            </div>
          </div>

          <div className="bg-brand-500/10 border border-brand-500/20 p-3.5 px-4 rounded-lg">
            <p className="text-xs font-bold text-brand-500 uppercase tracking-wider mb-1">
              OBSERVACIONES / REPORTE:
            </p>
            <p className="text-sm text-gray-200">{order.issueDescription || 'Sin observaciones'}</p>
          </div>

          <div>
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-2.5">
              DETALLE DE REPUESTOS Y MANO DE OBRA:
            </h4>
            <div className="bg-black/30 rounded-lg border border-dark-border overflow-hidden">
              {/* Móvil detalle ítems */}
              <div className="sm:hidden divide-y divide-white/5">
                {!order.items || order.items.length === 0 ? (
                  <p className="text-center py-4 text-xs text-gray-500">Sin ítems asignados</p>
                ) : (
                  order.items.map((i, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium text-white truncate">{i.name}</p>
                        <p className="text-[11px] text-gray-400">{i.qty} × {formatMoney(i.price, currency)}</p>
                      </div>
                      <span className="font-bold text-brand-500 shrink-0">{formatMoney(i.qty * i.price, currency)}</span>
                    </div>
                  ))
                )}
              </div>
              <table className="hidden sm:table w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-gray-400 bg-white/[0.02]">
                    <th className="px-4 py-2.5">Descripción</th>
                    <th className="px-4 py-2.5">Cant.</th>
                    <th className="px-4 py-2.5">Precio</th>
                    <th className="px-4 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {!order.items || order.items.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="text-center py-4 text-gray-500">
                        Sin ítems asignados
                      </td>
                    </tr>
                  ) : (
                    order.items.map((i, idx) => (
                      <tr key={idx} className="border-b border-white/5 text-gray-200">
                        <td className="px-4 py-2.5 font-medium">{i.name}</td>
                        <td className="px-4 py-2.5">{i.qty}</td>
                        <td className="px-4 py-2.5 text-gray-400">{formatMoney(i.price, currency)}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-brand-500">
                          {formatMoney(i.qty * i.price, currency)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totales y Abonos */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-brand-500/15 border border-brand-500/30 rounded-xl p-3.5">
              <span className="text-[11px] font-bold uppercase text-gray-300 block">Total Orden</span>
              <strong className="text-lg font-black text-brand-400">{formatMoney(order.totalAmount, currency)}</strong>
            </div>
            <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3.5">
              <span className="text-[11px] font-bold uppercase text-gray-300 block">Abonado</span>
              <strong className="text-lg font-black text-emerald-400">{formatMoney(paidAmount, currency)}</strong>
            </div>
            <div className="bg-white/[0.03] border border-dark-border rounded-xl p-3.5">
              <span className="text-[11px] font-bold uppercase text-gray-300 block">Saldo Pendiente</span>
              <strong className="text-lg font-black text-white">{formatMoney(pendingBalance, currency)}</strong>
            </div>
          </div>

          {/* Registrar Abono Parcial */}
          {canManageFinances && order.status !== 'entregada' && order.status !== 'cancelada' && pendingBalance > 0 && (
            <form
              onSubmit={handleAddPayment}
              className="bg-white/[0.02] border border-dark-border rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
            >
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">Abono ({currency})</label>
                <input
                  type="number"
                  min="1"
                  max={pendingBalance}
                  className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                  placeholder={String(pendingBalance)}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">Método</label>
                <select
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="Nequi / Transferencia">Nequi / Transferencia</option>
                  <option value="Tarjeta">Tarjeta</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">Nota</label>
                <input
                  type="text"
                  className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="Anticipo repuestos"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="py-2 px-3 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500 hover:text-black text-xs font-bold cursor-pointer"
              >
                + Registrar Abono
              </button>
            </form>
          )}

          {/* Evidencia Fotográfica */}
          <div className="bg-white/[0.02] border border-dark-border rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                <i className="fa-solid fa-camera text-brand-500 mr-1.5"></i> Evidencia Fotográfica ({order.photos?.length || 0})
              </h4>
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  className="bg-dark-bg border border-dark-border rounded-lg px-2.5 py-1.5 text-xs text-gray-200"
                  value={photoStage}
                  onChange={(e) => setPhotoStage(e.target.value)}
                >
                  <option value="recepcion">Recepción</option>
                  <option value="diagnostico">Diagnóstico</option>
                  <option value="entrega">Entrega</option>
                </select>
                <input
                  type="text"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-2.5 py-1.5 text-xs text-white flex-1 sm:flex-none sm:w-40 min-w-0"
                  placeholder="Descripción breve..."
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                />
                <label className="px-3 py-1.5 rounded-lg bg-brand-500/15 border border-brand-500/30 text-brand-400 hover:bg-brand-500 hover:text-white text-xs font-bold cursor-pointer">
                  {uploadingPhoto ? 'Subiendo...' : '+ Subir Foto'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingPhoto}
                    onChange={handlePhotoUpload}
                  />
                </label>
              </div>
            </div>

            {order.photos?.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {order.photos.map((ph) => (
                  <div key={ph.id} className="relative group bg-black/30 border border-dark-border rounded-lg overflow-hidden">
                    <img src={resolveAssetUrl(ph.url)} alt={ph.caption || 'Evidencia'} className="w-full h-28 object-cover" />
                    <div className="p-2 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-gray-300 truncate">{ph.caption || ph.stage}</span>
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(ph.id)}
                        className="text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bitácora de Estados */}
          {order.logs?.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                Bitácora de Estados y Tiempos:
              </h4>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {order.logs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between text-xs bg-black/25 border border-white/5 rounded-lg px-3 py-2">
                    <span className="text-gray-200">
                      <strong className="text-brand-400">{log.toStatus}</strong> — {log.note}
                    </span>
                    <span className="text-gray-500 text-[11px]">{formatDate(log.createdAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-3 sm:p-4 sm:px-6 border-t border-dark-border flex items-center justify-between gap-2 sm:gap-3 bg-black/20 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-black text-xs font-bold transition-all cursor-pointer"
              onClick={handleNotifyWhatsApp}
            >
              <i className="fa-brands fa-whatsapp text-base"></i> WhatsApp
            </button>

            {canManageFinances && order.status === 'entregada' && (
              <>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-300 hover:bg-purple-500 hover:text-white text-xs font-bold transition-all cursor-pointer"
                  onClick={handleWarrantyReentry}
                >
                  <i className="fa-solid fa-shield-halved"></i> Reingreso Garantía
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white text-xs font-bold transition-all cursor-pointer"
                  onClick={handleCancelOrder}
                >
                  <i className="fa-solid fa-ban"></i> Anular Orden
                </button>
              </>
            )}

            {isAdmin && order.status !== 'entregada' && (
              <button
                type="button"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-white text-xs font-bold transition-all cursor-pointer"
                onClick={handleDeleteActiveOrder}
              >
                <i className="fa-solid fa-trash-can"></i> Eliminar Orden
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {order.status === 'entregada' && onPrintOrder && (
              <button
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-brand-500/15 border border-brand-500/30 text-brand-400 hover:bg-brand-500 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                onClick={() => onPrintOrder(order)}
              >
                <i className="fa-solid fa-print"></i> Imprimir Ticket
              </button>
            )}
            <button
              className="px-5 py-2 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold text-xs shadow-md hover:brightness-110 transition-all cursor-pointer"
              onClick={onClose}
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
