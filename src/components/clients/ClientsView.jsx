import React, { useState, useMemo } from 'react';
import PlateBadge from '../common/PlateBadge';
import MotorcycleModelPicker from '../common/MotorcycleModelPicker';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import { sendMaintenanceInvitationWhatsApp } from '../../utils/whatsapp';

export default function ClientsView({ onOpenVehicleHistory }) {
  const { openVehicleHistory } = useModal();
  const handleOpenHistory = onOpenVehicleHistory || openVehicleHistory;

  const {
    clients,
    vehicles,
    workOrders,
    saveClient,
    saveVehicle,
    getClientById,
    getVehicleById,
    settings
  } = useData();
  const { canEditCatalog } = useAuth();
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState('directory'); // 'directory' | 'reminders'
  const [search, setSearch] = useState('');
  const [mountNow] = useState(() => Date.now());

  // Client modal state
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [cName, setCName] = useState('');
  const [cDoc, setCDoc] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');

  // Vehicle modal state
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [vClientId, setVClientId] = useState('');
  const [vPlate, setVPlate] = useState('');
  const [vBrand, setVBrand] = useState('');
  const [vModel, setVModel] = useState('');
  const [vCylinder, setVCylinder] = useState('');
  const [vYear, setVYear] = useState('');
  const [vColor, setVColor] = useState('');
  const [vKm, setVKm] = useState('0');

  const filteredClients = useMemo(() => {
    const q = search.toLowerCase();
    return clients.filter((c) => {
      const cVehicles = vehicles.filter((v) => v.clientId === c.id);
      const hasMatchingPlate = cVehicles.some(
        (v) => v.plate && v.plate.toLowerCase().includes(q)
      );

      return (
        c.name.toLowerCase().includes(q) ||
        (c.document && c.document.includes(q)) ||
        hasMatchingPlate
      );
    });
  }, [clients, vehicles, search]);

  const maintenanceReminders = useMemo(() => {
    const latestByVehicle = {};
    for (const o of workOrders) {
      if (!o || o.status !== 'entregada' || !o.nextServiceDate) continue;
      const prev = latestByVehicle[o.vehicleId];
      if (!prev || new Date(o.deliveryDate || o.entryDate) > new Date(prev.deliveryDate || prev.entryDate)) {
        latestByVehicle[o.vehicleId] = o;
      }
    }

    return Object.values(latestByVehicle)
      .map((o) => {
        const vehicle = getVehicleById(o.vehicleId) || {};
        const client = getClientById(o.clientId) || {};
        const daysLeft = Math.ceil((new Date(o.nextServiceDate).getTime() - mountNow) / 86400000);
        return { order: o, vehicle, client, daysLeft };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [workOrders, getVehicleById, getClientById, mountNow]);

  const openClientModal = (client = null) => {
    setEditingClient(client);
    setCName(client?.name || '');
    setCDoc(client?.document || '');
    setCPhone(client?.phone || '');
    setCEmail(client?.email || '');
    setClientModalOpen(true);
  };

  const handleSaveClient = async (e) => {
    e.preventDefault();
    if (!cName.trim()) return;
    try {
      await saveClient({
        id: editingClient?.id,
        name: cName.trim(),
        document: cDoc.trim(),
        phone: cPhone.trim(),
        email: cEmail.trim()
      });
      showToast(editingClient ? 'Cliente actualizado' : 'Cliente registrado');
      setClientModalOpen(false);
    } catch (err) {
      showToast(err.message || 'Error al guardar cliente', 'danger');
    }
  };

  const openAddVehicleModal = (clientId) => {
    setVClientId(clientId);
    setVPlate('');
    setVBrand('');
    setVModel('');
    setVCylinder('');
    setVYear('');
    setVColor('');
    setVKm('0');
    setVehicleModalOpen(true);
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();
    if (!vPlate.trim()) return;
    try {
      await saveVehicle({
        clientId: vClientId,
        plate: vPlate.trim().toUpperCase(),
        brand: vBrand.trim(),
        model: vModel.trim(),
        cylinder: vCylinder.trim(),
        year: vYear.trim(),
        color: vColor.trim(),
        km: parseInt(vKm, 10) || 0
      });
      showToast('Motocicleta vinculada al cliente');
      setVehicleModalOpen(false);
    } catch (err) {
      showToast(err.message || 'Error al guardar motocicleta', 'danger');
    }
  };

  const handleInviteWhatsApp = (client) => {
    const ok = sendMaintenanceInvitationWhatsApp({
      client,
      vehicles,
      settings,
      onNoPhone: () => showToast('⚠️ Este cliente no tiene un teléfono registrado')
    });
    if (ok) {
      showToast(`Abriendo WhatsApp para invitar a ${client.name || 'el cliente'}`);
    }
  };

  return (
    <section className="animate-in fade-in duration-300 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            className={`px-3.5 py-2 text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${
              viewMode === 'directory'
                ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold shadow-md'
                : 'bg-white/5 border border-dark-border text-gray-300 hover:bg-white/10'
            }`}
            onClick={() => setViewMode('directory')}
          >
            <i className="fa-solid fa-address-book mr-1.5"></i> Directorio ({clients.length})
          </button>
          <button
            type="button"
            className={`px-3.5 py-2 text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${
              viewMode === 'reminders'
                ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white font-bold shadow-md'
                : 'bg-white/5 border border-dark-border text-gray-300 hover:bg-white/10'
            }`}
            onClick={() => setViewMode('reminders')}
          >
            <i className="fa-solid fa-bell mr-1.5"></i> Próximos Mantenimientos ({maintenanceReminders.length})
          </button>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative w-full sm:w-auto sm:min-w-[260px]">
            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"></i>
            <input
              type="text"
              className="w-full bg-white/[0.03] border border-dark-border rounded-lg pl-10 pr-4 py-2.5 text-gray-100 text-sm focus:outline-none focus:border-brand-500 placeholder:text-gray-500"
              placeholder="Buscar cliente o placa de moto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {canEditCatalog && (
            <button
              type="button"
              onClick={() => openClientModal(null)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-lg bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-md hover:brightness-110 transition-all cursor-pointer"
            >
              <i className="fa-solid fa-user-plus"></i> Nuevo Cliente
            </button>
          )}
        </div>
      </div>

      {viewMode === 'directory' ? (
        <>
          {/* Vista móvil directorio clientes */}
          <div className="md:hidden bg-dark-card border border-dark-border rounded-xl divide-y divide-dark-border overflow-hidden">
            {filteredClients.length === 0 ? (
              <div className="text-center py-8 px-4 text-sm text-gray-500">
                No hay clientes registrados.
              </div>
            ) : (
              filteredClients.map((c) => {
                const cVehicles = vehicles.filter((v) => v.clientId === c.id);
                return (
                  <div key={c.id} className="p-3 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-white text-sm truncate">{c.name}</p>
                        <p className="text-[11px] text-gray-400">
                          {c.phone || '-'} {c.document ? `· C.C: ${c.document}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold shrink-0 cursor-pointer"
                        onClick={() => handleInviteWhatsApp(c)}
                      >
                        <i className="fa-brands fa-whatsapp"></i> Invitar
                      </button>
                    </div>

                    {cVehicles.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {cVehicles.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => handleOpenHistory(v.id)}
                            className="inline-flex items-center gap-1.5 bg-white/[0.03] border border-dark-border rounded-lg px-2 py-1 text-[11px] text-gray-200 cursor-pointer"
                          >
                            <PlateBadge plate={v.plate} />
                            <span className="truncate max-w-[120px]">{v.brand} {v.model}</span>
                            <i className="fa-solid fa-book-open text-brand-500 text-[10px]"></i>
                          </button>
                        ))}
                      </div>
                    )}

                    {canEditCatalog && (
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => openClientModal(c)}
                          className="px-2.5 py-1 rounded-lg bg-white/5 border border-dark-border text-gray-300 text-[11px] cursor-pointer"
                        >
                          <i className="fa-solid fa-pen mr-1"></i> Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => openAddVehicleModal(c.id)}
                          className="px-2.5 py-1 rounded-lg bg-brand-500/15 border border-brand-500/30 text-brand-400 text-[11px] font-bold cursor-pointer"
                        >
                          + Moto
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block w-full overflow-x-auto bg-dark-card border border-dark-border rounded-xl">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-3.5 py-3.5 border-b border-dark-border whitespace-nowrap">
                  Cliente / Documento
                </th>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-3.5 py-3.5 border-b border-dark-border whitespace-nowrap">
                  Teléfono / Contacto
                </th>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-3.5 py-3.5 border-b border-dark-border whitespace-nowrap">
                  Motocicletas Vinculadas
                </th>
                <th className="bg-white/[0.02] text-gray-400 font-bold uppercase text-xs tracking-wider px-3.5 py-3.5 border-b border-dark-border whitespace-nowrap text-right">
                  Gestión & Fidelización
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-10 text-gray-500">
                    No hay clientes registrados.
                  </td>
                </tr>
              ) : (
                filteredClients.map((c) => {
                  const cVehicles = vehicles.filter((v) => v.clientId === c.id);

                  return (
                    <tr key={c.id} className="hover:bg-dark-card-hover transition-colors">
                      <td className="px-3.5 py-3 border-b border-white/[0.03]">
                        <span className="font-bold text-white block text-xs sm:text-sm truncate max-w-[170px] xl:max-w-[220px]" title={c.name}>
                          {c.name}
                        </span>
                        {c.document && (
                          <code className="text-[10px] text-gray-400 font-mono mt-0.5 inline-block">
                            C.C: {c.document}
                          </code>
                        )}
                      </td>

                      <td className="px-3.5 py-3 border-b border-white/[0.03] whitespace-nowrap">
                        <span className="text-xs text-gray-300 font-medium flex items-center gap-1.5">
                          <i className="fa-solid fa-phone text-brand-500/70 text-[10px]"></i>
                          <span>{c.phone || '-'}</span>
                        </span>
                      </td>

                      <td className="px-3.5 py-3 border-b border-white/[0.03]">
                        {cVehicles.length === 0 ? (
                          <small className="text-gray-500 text-xs">Sin moto registrada</small>
                        ) : (
                          <div className="flex flex-col gap-1.5">
                            {cVehicles.map((v) => (
                              <div key={v.id} className="flex items-center gap-2 flex-wrap">
                                <PlateBadge plate={v.plate} />
                                <span className="text-gray-300 text-xs font-semibold">
                                  {v.brand} {v.model}
                                </span>
                                {(v.year || v.color) && (
                                  <span className="text-gray-500 text-[10px]">
                                    ({[v.year, v.color].filter(Boolean).join(' - ')})
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="px-3.5 py-3 border-b border-white/[0.03] text-right">
                        <div className="flex items-center justify-end gap-2 flex-wrap">
                          {canEditCatalog && (
                            <>
                              <button
                                type="button"
                                onClick={() => openClientModal(c)}
                                className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-dark-border text-gray-300 hover:text-white text-xs cursor-pointer"
                                title="Editar cliente"
                              >
                                <i className="fa-solid fa-pen"></i>
                              </button>
                              <button
                                type="button"
                                onClick={() => openAddVehicleModal(c.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-brand-500/15 border border-brand-500/30 text-brand-400 hover:bg-brand-500 hover:text-white text-xs font-bold cursor-pointer"
                                title="Vincular moto nueva a este cliente"
                              >
                                + Moto
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-black text-xs font-bold transition-all cursor-pointer"
                            onClick={() => handleInviteWhatsApp(c)}
                          >
                            <i className="fa-brands fa-whatsapp text-sm"></i>
                            <span>Invitar</span>
                          </button>

                          {cVehicles.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 border border-dark-border text-gray-300 hover:text-white hover:bg-white/10 text-xs font-semibold transition-all cursor-pointer"
                              onClick={() => handleOpenHistory(v.id)}
                              title={`Ver hoja de vida de ${v.plate}`}
                            >
                              <i className="fa-solid fa-book-open text-brand-500 text-[11px]"></i>
                              <span>{v.plate}</span>
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          {/* Vista móvil recordatorios */}
          <div className="md:hidden bg-dark-card border border-dark-border rounded-xl divide-y divide-dark-border overflow-hidden">
            {maintenanceReminders.length === 0 ? (
              <div className="text-center py-8 px-4 text-sm text-gray-500">
                No hay recordatorios programados aún.
              </div>
            ) : (
              maintenanceReminders.map(({ order, vehicle, client, daysLeft }) => (
                <div key={order.id} className="p-3 flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <PlateBadge plate={vehicle.plate} />
                      <span className="text-white font-semibold truncate">{vehicle.brand} {vehicle.model}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        daysLeft <= 0
                          ? 'bg-red-500/15 text-red-400'
                          : daysLeft <= 15
                          ? 'bg-brand-500/15 text-brand-400'
                          : 'bg-emerald-500/15 text-emerald-400'
                      }`}
                    >
                      {daysLeft <= 0 ? 'Vencido' : `En ${daysLeft}d`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-gray-400">
                    <span className="truncate">{client.name || 'N/A'} · {order.nextServiceKm ? `${order.nextServiceKm.toLocaleString('es-CO')} km` : '-'}</span>
                    <button
                      type="button"
                      onClick={() => handleInviteWhatsApp(client)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold shrink-0 cursor-pointer"
                    >
                      <i className="fa-brands fa-whatsapp"></i> Recordar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block w-full overflow-x-auto bg-dark-card border border-dark-border rounded-xl">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-dark-border bg-white/[0.02] text-gray-400 uppercase text-xs">
                <th className="px-4 py-3.5">Moto</th>
                <th className="px-4 py-3.5">Cliente</th>
                <th className="px-4 py-3.5">Próx. Servicio (KM)</th>
                <th className="px-4 py-3.5">Fecha Estimada</th>
                <th className="px-4 py-3.5">Estado</th>
                <th className="px-4 py-3.5 text-right">Recordatorio</th>
              </tr>
            </thead>
            <tbody>
              {maintenanceReminders.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-10 text-gray-500">
                    No hay recordatorios programados aún (se generan automáticamente al entregar órdenes).
                  </td>
                </tr>
              ) : (
                maintenanceReminders.map(({ order, vehicle, client, daysLeft }) => (
                  <tr key={order.id} className="border-b border-white/[0.03] hover:bg-dark-card-hover">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <PlateBadge plate={vehicle.plate} />
                        <span className="text-white font-semibold">{vehicle.brand} {vehicle.model}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-200">{client.name || 'N/A'} ({client.phone || '-'})</td>
                    <td className="px-4 py-3 font-mono text-brand-400">
                      {order.nextServiceKm ? `${order.nextServiceKm.toLocaleString('es-CO')} km` : '-'}
                    </td>
                    <td className="px-4 py-3 text-gray-300">{formatDate(order.nextServiceDate)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          daysLeft <= 0
                            ? 'bg-red-500/15 text-red-400'
                            : daysLeft <= 15
                            ? 'bg-brand-500/15 text-brand-400'
                            : 'bg-emerald-500/15 text-emerald-400'
                        }`}
                      >
                        {daysLeft <= 0 ? 'Vencido' : `En ${daysLeft} días`}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleInviteWhatsApp(client)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-black text-xs font-bold cursor-pointer"
                      >
                        <i className="fa-brands fa-whatsapp"></i> Recordar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal Cliente */}
      {clientModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[1050] flex items-center justify-center p-4">
          <div className="bg-dark-card border border-dark-border rounded-xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-white">
              {editingClient ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
            </h3>
            <form onSubmit={handleSaveClient} className="space-y-3">
              <input
                type="text"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                placeholder="Nombre completo *"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                required
              />
              <input
                type="text"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                placeholder="Cédula / Documento"
                value={cDoc}
                onChange={(e) => setCDoc(e.target.value)}
              />
              <input
                type="text"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                placeholder="Teléfono / WhatsApp"
                value={cPhone}
                onChange={(e) => setCPhone(e.target.value)}
              />
              <input
                type="email"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                placeholder="Correo electrónico"
                value={cEmail}
                onChange={(e) => setCEmail(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setClientModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-white/5 border border-dark-border text-xs text-gray-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-brand-500 text-white font-bold text-xs cursor-pointer"
                >
                  Guardar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Vehículo */}
      {vehicleModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[1050] flex items-center justify-center p-4">
          <div className="bg-dark-card border border-dark-border rounded-xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-white">Vincular Motocicleta</h3>
            <form onSubmit={handleSaveVehicle} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                  Buscar Moto en Catálogo (auto-completa marca, modelo y cilindraje)
                </label>
                <MotorcycleModelPicker
                  value={`${vBrand} ${vModel}`.trim()}
                  vehicles={vehicles}
                  onChangeText={(text) => {
                    const parts = text.split(' ');
                    setVBrand(parts[0] || '');
                    setVModel(parts.slice(1).join(' '));
                  }}
                  onSelect={(item) => {
                    setVBrand(item.brand);
                    setVModel(item.model);
                    if (item.cylinder) setVCylinder(item.cylinder);
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white uppercase font-bold"
                  placeholder="Placa *"
                  value={vPlate}
                  onChange={(e) => setVPlate(e.target.value.toUpperCase())}
                  required
                />
                <input
                  type="number"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                  placeholder="Kilometraje"
                  value={vKm}
                  onChange={(e) => setVKm(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                  placeholder="Marca (Ej: Yamaha)"
                  value={vBrand}
                  onChange={(e) => setVBrand(e.target.value)}
                />
                <input
                  type="text"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                  placeholder="Modelo (Ej: FZ 250)"
                  value={vModel}
                  onChange={(e) => setVModel(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                  placeholder="Cilindraje"
                  value={vCylinder}
                  onChange={(e) => setVCylinder(e.target.value)}
                />
                <input
                  type="text"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                  placeholder="Año"
                  value={vYear}
                  onChange={(e) => setVYear(e.target.value)}
                />
                <input
                  type="text"
                  className="bg-white/[0.03] border border-dark-border rounded-lg px-3 py-2 text-sm text-white"
                  placeholder="Color"
                  value={vColor}
                  onChange={(e) => setVColor(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVehicleModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-white/5 border border-dark-border text-xs text-gray-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-brand-500 text-white font-bold text-xs cursor-pointer"
                >
                  Guardar Moto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
