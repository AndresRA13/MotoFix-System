import React, { useState, useEffect } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';

export default function MechanicModal({ isOpen, onClose, editingMechanicId }) {
  const { mechanics, saveMechanic } = useData();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [commissionRate, setCommissionRate] = useState(40);

  useEffect(() => {
    if (!isOpen) return;

    if (editingMechanicId) {
      const m = mechanics.find((item) => item.id === editingMechanicId);
      if (m) {
        setName(m.name || '');
        setPhone(m.phone || '');
        setSpecialty(m.specialty || '');
        setCommissionRate(m.commissionRate ?? 40);
        return;
      }
    }

    setName('');
    setPhone('');
    setSpecialty('');
    setCommissionRate(40);
  }, [isOpen, editingMechanicId, mechanics]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Ingresa el nombre del mecánico', 'danger');
      return;
    }

    try {
      await saveMechanic({
        id: editingMechanicId || undefined,
        name: name.trim(),
        phone: phone.trim(),
        specialty: specialty.trim(),
        commissionRate: Math.min(100, Math.max(0, parseFloat(commissionRate) || 0))
      });

      showToast(`Mecánico ${name} guardado correctamente`);
      onClose();
    } catch (err) {
      showToast(err.message || 'Error al guardar mecánico', 'danger');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[1000] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-dark-card border border-dark-border rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-5 px-6 border-b border-dark-border flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <i className={`fa-solid ${editingMechanicId ? 'fa-pen' : 'fa-user-gear'} text-amber-500`}></i>{' '}
            {editingMechanicId ? 'Editar Mecánico' : 'Registrar Nuevo Mecánico'}
          </h3>
          <button
            className="text-gray-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
            onClick={onClose}
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                <i className="fa-solid fa-user text-amber-500 mr-1.5"></i> Nombre del Mecánico / Técnico
              </label>
              <input
                type="text"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-gray-100 text-sm focus:outline-none focus:border-amber-500 placeholder:text-gray-500"
                placeholder="Ej: Pedro Gómez"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                <i className="fa-solid fa-phone text-amber-500 mr-1.5"></i> Teléfono / WhatsApp
              </label>
              <input
                type="text"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-gray-100 text-sm focus:outline-none focus:border-amber-500 placeholder:text-gray-500"
                placeholder="Ej: 312 987 6543"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                <i className="fa-solid fa-wrench text-amber-500 mr-1.5"></i> Especialidad o Área
              </label>
              <input
                type="text"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-gray-100 text-sm focus:outline-none focus:border-amber-500 placeholder:text-gray-500"
                placeholder="Ej: Motores 4T, Inyección Electrónica, Frenos"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                <i className="fa-solid fa-percent text-amber-500 mr-1.5"></i> Comisión sobre Mano de Obra (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                className="w-full bg-white/[0.03] border border-dark-border rounded-lg px-3.5 py-2.5 text-gray-100 text-sm focus:outline-none focus:border-amber-500"
                value={commissionRate}
                onChange={(e) => setCommissionRate(e.target.value)}
              />
            </div>
          </div>

          <div className="p-4 px-6 border-t border-dark-border flex items-center justify-end gap-3 bg-black/20">
            <button
              type="button"
              className="px-4 py-2 rounded-lg bg-white/5 border border-dark-border text-gray-300 hover:bg-white/10 text-sm font-semibold transition-all cursor-pointer"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 text-black font-bold text-sm shadow-md hover:brightness-110 transition-all cursor-pointer flex items-center gap-2"
            >
              <i className="fa-solid fa-floppy-disk"></i> Guardar Mecánico
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
