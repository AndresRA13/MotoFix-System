import React, { useState, useMemo } from 'react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useModal } from '../../context/ModalContext';
import { formatMoney, formatDate } from '../../utils/formatters';

const MOVEMENT_BADGES = {
  entrada_compra: { label: 'Compra', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  salida_orden: { label: 'Salida Orden', cls: 'bg-brand-500/15 text-brand-400 border-brand-500/30' },
  salida_venta: { label: 'Venta POS', cls: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  devolucion_orden: { label: 'Dev. Orden', cls: 'bg-purple-500/15 text-purple-400 border-purple-500/30' },
  devolucion_venta: { label: 'Dev. Venta', cls: 'bg-purple-500/15 text-purple-400 border-purple-500/30' },
  ajuste_positivo: { label: 'Ajuste (+)', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  ajuste_negativo: { label: 'Ajuste (-)', cls: 'bg-red-500/15 text-red-400 border-red-500/30' }
};

export default function InventoryView({
  onOpenAddPart,
  onOpenEditPart,
  onOpenAddService,
  onOpenEditService
}) {
  const { openNewPart, openEditPart, openNewService, openEditService } = useModal();
  const handleAddPart = onOpenAddPart || openNewPart;
  const handleEditPart = onOpenEditPart || openEditPart;
  const handleAddService = onOpenAddService || openNewService;
  const handleEditService = onOpenEditService || openEditService;

  const {
    inventory,
    services,
    suppliers,
    purchases,
    inventoryMovements,
    deletePart,
    deleteService,
    adjustPartStock,
    saveSupplier,
    deleteSupplier,
    createPurchase,
    settings
  } = useData();
  const { isAdmin, canEditCatalog } = useAuth();
  const { showToast } = useToast();

  const [subTab, setSubTab] = useState('parts'); // 'parts' | 'services' | 'kardex' | 'purchases'
  const [search, setSearch] = useState('');

  // Quick stock adjustment modal state
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustDelta, setAdjustDelta] = useState('1');
  const [adjustNote, setAdjustNote] = useState('');

  // Kardex filter
  const [kardexPartFilter, setKardexPartFilter] = useState('');

  // Supplier form
  const [supName, setSupName] = useState('');
  const [supNit, setSupNit] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');

  // Purchase form
  const [purSupplierId, setPurSupplierId] = useState('');
  const [purInvoice, setPurInvoice] = useState('');
  const [purPartId, setPurPartId] = useState('');
  const [purQty, setPurQty] = useState('1');
  const [purCost, setPurCost] = useState('');
  const [purItems, setPurItems] = useState([]);

  const currency = settings?.currency || '$';

  const partById = useMemo(() => {
    const map = {};
    for (const p of inventory) map[p.id] = p;
    return map;
  }, [inventory]);

  const supplierById = useMemo(() => {
    const map = {};
    for (const s of suppliers) map[s.id] = s;
    return map;
  }, [suppliers]);

  const filteredParts = useMemo(() => {
    const q = search.toLowerCase();
    return inventory.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [inventory, search]);

  const filteredServices = useMemo(() => {
    const q = search.toLowerCase();
    return services.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.description && s.description.toLowerCase().includes(q))
    );
  }, [services, search]);

  const filteredMovements = useMemo(() => {
    const q = search.toLowerCase();
    return (inventoryMovements || []).filter((m) => {
      if (kardexPartFilter && m.partId !== kardexPartFilter) return false;
      if (!q) return true;
      const part = partById[m.partId];
      return (
        (part && (part.name.toLowerCase().includes(q) || part.code.toLowerCase().includes(q))) ||
        (m.note && m.note.toLowerCase().includes(q))
      );
    });
  }, [inventoryMovements, kardexPartFilter, search, partById]);

  const handleDeletePart = async (id, name) => {
    if (window.confirm(`¿Estás seguro de eliminar "${name}" del inventario?`)) {
      try {
        await deletePart(id);
        showToast('Repuesto eliminado');
      } catch (err) {
        showToast(err.message || 'Error al eliminar repuesto', 'danger');
      }
    }
  };

  const handleDeleteService = async (id, name) => {
    if (window.confirm(`¿Deseas eliminar la tarifa de servicio "${name}"?`)) {
      try {
        await deleteService(id);
        showToast('Servicio eliminado');
      } catch (err) {
        showToast(err.message || 'Error al eliminar servicio', 'danger');
      }
    }
  };

  const handleAdjustStockSubmit = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const delta = parseInt(adjustDelta, 10);
    if (!delta) {
      showToast('Ingresa una cantidad distinta de cero (ej: 5 o -2)', 'danger');
      return;
    }
    try {
      await adjustPartStock(adjustTarget.id, delta, adjustNote || 'Ajuste manual');
      showToast(`Stock de "${adjustTarget.name}" actualizado (${delta > 0 ? '+' : ''}${delta})`);
      setAdjustTarget(null);
      setAdjustDelta('1');
      setAdjustNote('');
    } catch (err) {
      showToast(err.message || 'Error al ajustar stock', 'danger');
    }
  };

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    if (!supName.trim()) return;
    try {
      await saveSupplier({
        name: supName.trim(),
        nit: supNit.trim(),
        phone: supPhone.trim(),
        email: supEmail.trim()
      });
      showToast('Proveedor guardado');
      setSupName('');
      setSupNit('');
      setSupPhone('');
      setSupEmail('');
    } catch (err) {
      showToast(err.message || 'Error al guardar proveedor', 'danger');
    }
  };

  const handleAddPurchaseItem = () => {
    const part = partById[purPartId];
    if (!part) return;
    const qty = Math.max(1, parseInt(purQty, 10) || 1);
    const unitCost = purCost !== '' ? parseFloat(purCost) || 0 : part.costPrice || 0;
    setPurItems((prev) => [
      ...prev,
      { partId: part.id, code: part.code, name: part.name, qty, unitCost }
    ]);
    setPurPartId('');
    setPurQty('1');
    setPurCost('');
  };

  const handleSavePurchase = async (e) => {
    e.preventDefault();
    if (purItems.length === 0) {
      showToast('Agrega al menos un repuesto a la factura de compra', 'danger');
      return;
    }
    try {
      await createPurchase({
        supplierId: purSupplierId || null,
        invoiceNumber: purInvoice.trim(),
        items: purItems
      });
      showToast('Compra registrada e inventario actualizado en Kardex');
      setPurItems([]);
      setPurInvoice('');
      setPurSupplierId('');
    } catch (err) {
      showToast(err.message || 'Error al registrar compra', 'danger');
    }
  };

  return (
    <section className="animate-in fade-in duration-300 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${
              subTab === 'parts'
                ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold shadow-md'
                : 'bg-white/5 border border-dark-border text-gray-300 hover:bg-white/10'
            }`}
            onClick={() => setSubTab('parts')}
          >
            <i className="fa-solid fa-boxes-stacked"></i> Repuestos
          </button>
          <button
            type="button"
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${
              subTab === 'services'
                ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold shadow-md'
                : 'bg-white/5 border border-dark-border text-gray-300 hover:bg-white/10'
            }`}
            onClick={() => setSubTab('services')}
          >
            <i className="fa-solid fa-hand-holding-hand"></i> Mano de Obra
          </button>
          {canEditCatalog && (
            <>
              <button
                type="button"
                className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${
                  subTab === 'kardex'
                    ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold shadow-md'
                    : 'bg-white/5 border border-dark-border text-gray-300 hover:bg-white/10'
                }`}
                onClick={() => setSubTab('kardex')}
              >
                <i className="fa-solid fa-arrows-rotate"></i> Kardex
              </button>
              <button
                type="button"
                className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${
                  subTab === 'purchases'
                    ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold shadow-md'
                    : 'bg-white/5 border border-dark-border text-gray-300 hover:bg-white/10'
                }`}
                onClick={() => setSubTab('purchases')}
              >
                <i className="fa-solid fa-truck-field"></i> Proveedores & Compras
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-between lg:justify-end">
          <div className="relative w-full sm:w-auto sm:min-w-[240px] flex-1 max-w-sm">
            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"></i>
            <input
              type="text"
              className="w-full bg-white/[0.03] border border-dark-border rounded-lg pl-10 pr-4 py-2.5 text-gray-100 text-sm focus:outline-none focus:border-brand-500 placeholder:text-gray-500"
              placeholder="Buscar código, repuesto o servicio..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {canEditCatalog && subTab === 'parts' && (
            <button
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-[0_0_20px_rgba(237,28,43,0.25)] hover:brightness-110 transition-all cursor-pointer w-full sm:w-auto"
              onClick={handleAddPart}
            >
              <i className="fa-solid fa-plus"></i> Agregar Repuesto
            </button>
          )}
          {canEditCatalog && subTab === 'services' && (
            <button
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-[0_0_20px_rgba(237,28,43,0.25)] hover:brightness-110 transition-all cursor-pointer w-full sm:w-auto"
              onClick={handleAddService}
            >
              <i className="fa-solid fa-plus"></i> Agregar Tarifario
            </button>
          )}
        </div>
      </div>

      {subTab === 'parts' && (
        <>
          {/* Vista móvil repuestos */}
          <div className="md:hidden bg-dark-card border border-dark-border rounded-xl divide-y divide-dark-border overflow-hidden">
            {filteredParts.length === 0 ? (
              <div className="text-center py-8 px-4 text-sm text-gray-500">
                No hay repuestos registrados.
              </div>
            ) : (
              filteredParts.map((p) => {
                const isLow = p.stock <= p.minStock;
                return (
                  <div key={p.id} className="p-3 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                          <code className="bg-white/5 px-1.5 py-0.5 rounded text-brand-400 font-mono text-[10px]">{p.code}</code>
                          <span className="bg-white/5 text-gray-300 px-1.5 py-0.5 rounded text-[10px] font-semibold">{p.category}</span>
                        </div>
                        <p className="font-bold text-white text-xs sm:text-sm truncate">{p.name}</p>
                      </div>
                      {isLow ? (
                        <span className="text-red-400 font-bold inline-flex items-center gap-1 text-[10px] bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded shrink-0">
                          <i className="fa-solid fa-triangle-exclamation"></i> {p.stock}/{p.minStock}
                        </span>
                      ) : (
                        <span className="text-emerald-400 font-semibold inline-flex items-center gap-1 text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded shrink-0">
                          Stock: {p.stock}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-black text-brand-500">{formatMoney(p.sellPrice, currency)}</span>
                        {isAdmin && (
                          <span className="text-[11px] text-gray-400">Costo: {formatMoney(p.costPrice, currency)}</span>
                        )}
                      </div>
                      {canEditCatalog && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            className="w-7.5 h-7.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center cursor-pointer"
                            onClick={() => setAdjustTarget(p)}
                            title="Ajuste rápido"
                          >
                            <i className="fa-solid fa-sliders text-xs"></i>
                          </button>
                          <button
                            className="w-7.5 h-7.5 rounded-lg bg-white/5 border border-dark-border text-gray-400 hover:text-white flex items-center justify-center cursor-pointer"
                            onClick={() => handleEditPart(p.id)}
                            title="Editar"
                          >
                            <i className="fa-solid fa-pen text-xs"></i>
                          </button>
                          {isAdmin && (
                            <button
                              className="w-7.5 h-7.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center cursor-pointer"
                              onClick={() => handleDeletePart(p.id, p.name)}
                              title="Eliminar"
                            >
                              <i className="fa-solid fa-trash text-xs"></i>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Vista escritorio repuestos */}
          <div className="hidden md:block w-full overflow-x-auto bg-dark-card border border-dark-border rounded-xl">
            <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Código</th>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Nombre / Descripción</th>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Categoría</th>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Stock</th>
                {isAdmin && (
                  <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Precio Costo</th>
                )}
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Precio Venta</th>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Estado Stock</th>
                {canEditCatalog && (
                  <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Acciones</th>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredParts.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 7} className="text-center py-10 text-gray-500">
                    No hay repuestos registrados.
                  </td>
                </tr>
              ) : (
                filteredParts.map((p) => {
                  const isLow = p.stock <= p.minStock;
                  return (
                    <tr key={p.id} className="hover:bg-dark-card-hover transition-colors">
                      <td className="px-5 py-4 border-b border-white/[0.03]">
                        <code className="bg-white/5 px-2 py-0.5 rounded text-brand-400 font-mono text-xs">{p.code}</code>
                      </td>
                      <td className="px-5 py-4 border-b border-white/[0.03] font-bold text-white">{p.name}</td>
                      <td className="px-5 py-4 border-b border-white/[0.03]">
                        <span className="bg-white/5 text-gray-300 px-2.5 py-1 rounded text-xs font-semibold">{p.category}</span>
                      </td>
                      <td className="px-5 py-4 border-b border-white/[0.03] font-bold text-white">{p.stock}</td>
                      {isAdmin && (
                        <td className="px-5 py-4 border-b border-white/[0.03] text-gray-400">
                          {formatMoney(p.costPrice, currency)}
                        </td>
                      )}
                      <td className="px-5 py-4 border-b border-white/[0.03] font-bold text-brand-500">
                        {formatMoney(p.sellPrice, currency)}
                      </td>
                      <td className="px-5 py-4 border-b border-white/[0.03]">
                        {isLow ? (
                          <span className="text-red-400 font-bold inline-flex items-center gap-1.5 text-xs bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded">
                            <i className="fa-solid fa-triangle-exclamation"></i> Bajo ({p.stock}/{p.minStock})
                          </span>
                        ) : (
                          <span className="text-emerald-400 font-semibold inline-flex items-center gap-1.5 text-xs">
                            <i className="fa-solid fa-check"></i> Normal
                          </span>
                        )}
                      </td>
                      {canEditCatalog && (
                        <td className="px-5 py-4 border-b border-white/[0.03]">
                          <div className="flex items-center gap-1.5">
                            <button
                              className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 hover:bg-blue-500/25 transition-colors flex items-center justify-center cursor-pointer"
                              onClick={() => setAdjustTarget(p)}
                              title="Ajuste rápido de stock (Kardex)"
                            >
                              <i className="fa-solid fa-sliders"></i>
                            </button>
                            <button
                              className="w-8 h-8 rounded-lg bg-white/5 border border-dark-border text-gray-400 hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center cursor-pointer"
                              onClick={() => handleEditPart(p.id)}
                              title="Editar"
                            >
                              <i className="fa-solid fa-pen"></i>
                            </button>
                            {isAdmin && (
                              <button
                                className="w-8 h-8 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 transition-colors flex items-center justify-center cursor-pointer"
                                onClick={() => handleDeletePart(p.id, p.name)}
                                title="Eliminar"
                              >
                                <i className="fa-solid fa-trash"></i>
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
            </table>
          </div>
        </>
      )}

      {subTab === 'services' && (
        <>
          {/* Vista móvil servicios */}
          <div className="md:hidden bg-dark-card border border-dark-border rounded-xl divide-y divide-dark-border overflow-hidden">
            {filteredServices.length === 0 ? (
              <div className="text-center py-8 px-4 text-sm text-gray-500">
                No hay servicios registrados en tarifario.
              </div>
            ) : (
              filteredServices.map((s) => (
                <div key={s.id} className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-white text-xs sm:text-sm truncate">{s.name}</p>
                    <p className="text-[11px] text-gray-400 truncate">{s.description || 'Sin descripción'}</p>
                    <span className="font-black text-brand-500 text-xs mt-1 inline-block">{formatMoney(s.price, currency)}</span>
                  </div>
                  {canEditCatalog && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        className="w-8 h-8 rounded-lg bg-white/5 border border-dark-border text-gray-400 hover:text-white flex items-center justify-center cursor-pointer"
                        onClick={() => handleEditService(s.id)}
                        title="Editar"
                      >
                        <i className="fa-solid fa-pen text-xs"></i>
                      </button>
                      {isAdmin && (
                        <button
                          className="w-8 h-8 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center cursor-pointer"
                          onClick={() => handleDeleteService(s.id, s.name)}
                          title="Eliminar"
                        >
                          <i className="fa-solid fa-trash text-xs"></i>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block w-full overflow-x-auto bg-dark-card border border-dark-border rounded-xl">
            <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Servicio</th>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Descripción</th>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Precio Estándar</th>
                {canEditCatalog && (
                  <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-5 py-4 border-b border-dark-border">Acciones</th>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredServices.length === 0 ? (
                <tr>
                  <td colSpan={canEditCatalog ? 4 : 3} className="text-center py-10 text-gray-500">
                    No hay servicios registrados en tarifario.
                  </td>
                </tr>
              ) : (
                filteredServices.map((s) => (
                  <tr key={s.id} className="hover:bg-dark-card-hover transition-colors">
                    <td className="px-5 py-4 border-b border-white/[0.03] font-bold text-white">{s.name}</td>
                    <td className="px-5 py-4 border-b border-white/[0.03] text-gray-400 text-xs">{s.description || 'Sin descripción'}</td>
                    <td className="px-5 py-4 border-b border-white/[0.03] font-bold text-brand-500">{formatMoney(s.price, currency)}</td>
                    {canEditCatalog && (
                      <td className="px-5 py-4 border-b border-white/[0.03]">
                        <div className="flex items-center gap-1.5">
                          <button
                            className="w-8 h-8 rounded-lg bg-white/5 border border-dark-border text-gray-400 hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center cursor-pointer"
                            onClick={() => handleEditService(s.id)}
                            title="Editar"
                          >
                            <i className="fa-solid fa-pen"></i>
                          </button>
                          {isAdmin && (
                            <button
                              className="w-8 h-8 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 transition-colors flex items-center justify-center cursor-pointer"
                              onClick={() => handleDeleteService(s.id, s.name)}
                              title="Eliminar"
                            >
                              <i className="fa-solid fa-trash"></i>
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
            </table>
          </div>
        </>
      )}

      {subTab === 'kardex' && (
        <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-dark-border flex flex-wrap items-center justify-between gap-2.5">
            <h3 className="text-sm font-bold text-white">Kardex — Movimientos</h3>
            <select
              className="bg-dark-bg border border-dark-border rounded-lg px-3 py-1.5 text-xs text-gray-200 w-full sm:w-auto"
              value={kardexPartFilter}
              onChange={(e) => setKardexPartFilter(e.target.value)}
            >
              <option value="">Todos los repuestos</option>
              {inventory.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Vista móvil kardex */}
          <div className="md:hidden divide-y divide-dark-border">
            {filteredMovements.length === 0 ? (
              <div className="text-center py-8 px-4 text-xs text-gray-500">Sin movimientos registrados.</div>
            ) : (
              filteredMovements.map((m) => {
                const part = partById[m.partId];
                const badge = MOVEMENT_BADGES[m.movementType] || {
                  label: m.movementType,
                  cls: 'bg-white/10 text-gray-300 border-white/10'
                };
                return (
                  <div key={m.id} className="p-3 flex flex-col gap-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white truncate">
                        {part ? `${part.code} · ${part.name}` : m.partId}
                      </span>
                      <span className={`font-black shrink-0 ${m.qtyChange > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded border font-bold text-[10px] ${badge.cls}`}>{badge.label}</span>
                      <span className="font-mono text-[11px] text-gray-300">
                        {m.stockBefore} → <strong className="text-white">{m.stockAfter}</strong>
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-gray-400">
                      <span className="truncate">{m.note}</span>
                      <span className="shrink-0">{formatDate(m.createdAt)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-dark-border text-gray-400 bg-white/[0.02]">
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Repuesto</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3 text-center">Cant.</th>
                  <th className="px-4 py-3 text-center">Stock Ant. → Nuevo</th>
                  <th className="px-4 py-3">Detalle / Referencia</th>
                  <th className="px-4 py-3">Usuario</th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-8 text-gray-500">
                      Sin movimientos registrados.
                    </td>
                  </tr>
                ) : (
                  filteredMovements.map((m) => {
                    const part = partById[m.partId];
                    const badge = MOVEMENT_BADGES[m.movementType] || {
                      label: m.movementType,
                      cls: 'bg-white/10 text-gray-300 border-white/10'
                    };
                    return (
                      <tr key={m.id} className="border-b border-white/5 text-gray-200">
                        <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(m.createdAt)}</td>
                        <td className="px-4 py-2.5 font-semibold text-white">
                          {part ? `${part.code} · ${part.name}` : m.partId}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`px-2 py-0.5 rounded border font-bold ${badge.cls}`}>{badge.label}</span>
                        </td>
                        <td className={`px-4 py-2.5 text-center font-black ${m.qtyChange > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange}
                        </td>
                        <td className="px-4 py-2.5 text-center font-mono">
                          {m.stockBefore} → <strong className="text-white">{m.stockAfter}</strong>
                        </td>
                        <td className="px-4 py-2.5 text-gray-300">{m.note}</td>
                        <td className="px-4 py-2.5 text-gray-400">{m.createdBy || '-'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'purchases' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Registrar Compra a Proveedor */}
            <div className="bg-dark-card border border-dark-border rounded-xl p-5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                <i className="fa-solid fa-cart-flatbed text-brand-500"></i> Registrar Compra / Entrada de Stock
              </h3>
              <form onSubmit={handleSavePurchase} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Proveedor</label>
                    <select
                      className="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                      value={purSupplierId}
                      onChange={(e) => setPurSupplierId(e.target.value)}
                    >
                      <option value="">-- Proveedor General --</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">N° Factura</label>
                    <input
                      type="text"
                      className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                      placeholder="Ej: FAC-4510"
                      value={purInvoice}
                      onChange={(e) => setPurInvoice(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end pt-2 border-t border-dark-border">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Repuesto</label>
                    <select
                      className="w-full bg-dark-bg border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                      value={purPartId}
                      onChange={(e) => {
                        setPurPartId(e.target.value);
                        const p = partById[e.target.value];
                        if (p && p.costPrice) setPurCost(String(p.costPrice));
                      }}
                    >
                      <option value="">-- Seleccionar --</option>
                      {inventory.map((p) => (
                        <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Cant.</label>
                    <input
                      type="number"
                      min="1"
                      className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                      value={purQty}
                      onChange={(e) => setPurQty(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Costo Unit.</label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min="0"
                        className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-2 py-2 text-xs text-white"
                        value={purCost}
                        onChange={(e) => setPurCost(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={handleAddPurchaseItem}
                        disabled={!purPartId}
                        className="px-3 rounded-lg bg-brand-500 text-white font-bold text-xs cursor-pointer disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {purItems.length > 0 && (
                  <div className="bg-black/30 border border-dark-border rounded-lg p-3 space-y-1.5">
                    {purItems.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs text-gray-200">
                        <span>{it.name} × {it.qty}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-brand-400">{formatMoney(it.qty * it.unitCost, currency)}</span>
                          <button
                            type="button"
                            onClick={() => setPurItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-red-400 cursor-pointer"
                          >
                            <i className="fa-solid fa-xmark"></i>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold text-xs sm:text-sm cursor-pointer"
                >
                  Guardar Compra e Ingresar Stock
                </button>
              </form>
            </div>

            {/* Proveedores */}
            <div className="bg-dark-card border border-dark-border rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <i className="fa-solid fa-building text-brand-500"></i> Proveedores ({suppliers.length})
              </h3>
              <form onSubmit={handleCreateSupplier} className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="Nombre del proveedor *"
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  required
                />
                <input
                  type="text"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="NIT / RUT"
                  value={supNit}
                  onChange={(e) => setSupNit(e.target.value)}
                />
                <input
                  type="text"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="Teléfono"
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                />
                <div className="flex gap-2">
                  <input
                    type="email"
                    className="flex-1 bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-xs text-white"
                    placeholder="Email"
                    value={supEmail}
                    onChange={(e) => setSupEmail(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="px-3 rounded-lg bg-brand-500 text-white font-bold text-xs cursor-pointer"
                  >
                    Guardar
                  </button>
                </div>
              </form>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {suppliers.map((s) => (
                  <div key={s.id} className="flex items-center justify-between bg-white/[0.02] border border-white/5 rounded-lg p-2.5 text-xs">
                    <div>
                      <strong className="text-white block">{s.name}</strong>
                      <span className="text-gray-400">{s.nit || 'Sin NIT'} · {s.phone || '-'}</span>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => deleteSupplier(s.id)}
                        className="text-red-400 hover:text-red-300 cursor-pointer p-1"
                      >
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Historial de Compras */}
          <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-dark-border">
              <h3 className="text-sm font-bold text-white">Historial de Compras a Proveedores</h3>
            </div>

            {/* Vista móvil compras */}
            <div className="md:hidden divide-y divide-dark-border">
              {purchases.length === 0 ? (
                <div className="text-center py-6 px-4 text-xs text-gray-500">No hay compras registradas aún.</div>
              ) : (
                purchases.map((pur) => (
                  <div key={pur.id} className="p-3 flex flex-col gap-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-brand-400 font-bold">{pur.invoiceNumber || pur.id}</span>
                      <span className="font-bold text-emerald-400">{formatMoney(pur.totalAmount, currency)}</span>
                    </div>
                    <p className="text-white font-medium">{supplierById[pur.supplierId]?.name || 'Proveedor General'}</p>
                    <p className="text-[11px] text-gray-400 line-clamp-2">
                      {(pur.items || []).map((i) => `${i.name} (${i.qty})`).join(', ')}
                    </p>
                    <span className="text-[10px] text-gray-500">{formatDate(pur.purchaseDate)}</span>
                  </div>
                ))
              )}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-dark-border text-gray-400 bg-white/[0.02]">
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Factura</th>
                    <th className="px-4 py-3">Proveedor</th>
                    <th className="px-4 py-3">Ítems</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {purchases.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-6 text-gray-500">No hay compras registradas aún.</td>
                    </tr>
                  ) : (
                    purchases.map((pur) => (
                      <tr key={pur.id} className="border-b border-white/5 text-gray-200">
                        <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(pur.purchaseDate)}</td>
                        <td className="px-4 py-2.5 font-mono text-brand-400">{pur.invoiceNumber || pur.id}</td>
                        <td className="px-4 py-2.5">{supplierById[pur.supplierId]?.name || 'Proveedor General'}</td>
                        <td className="px-4 py-2.5 text-gray-300">
                          {(pur.items || []).map((i) => `${i.name} (${i.qty})`).join(', ')}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-emerald-400">
                          {formatMoney(pur.totalAmount, currency)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Ajuste Rápido de Stock */}
      {adjustTarget && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[1050] flex items-center justify-center p-4">
          <div className="bg-dark-card border border-dark-border rounded-xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-white">
              Ajustar Stock — {adjustTarget.name}
            </h3>
            <p className="text-xs text-gray-400">
              Stock actual: <strong className="text-brand-400">{adjustTarget.stock}</strong>. Usa números positivos para entradas o negativos para mermas/salidas.
            </p>
            <form onSubmit={handleAdjustStockSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Cantidad (+ / -)</label>
                <input
                  type="number"
                  className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Motivo del ajuste</label>
                <input
                  type="text"
                  className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                  placeholder="Ej: Conteo físico mensual / daño en bodega"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="px-4 py-2 rounded-lg bg-white/5 border border-dark-border text-xs text-gray-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-brand-500 text-white font-bold text-xs cursor-pointer"
                >
                  Aplicar Ajuste
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
