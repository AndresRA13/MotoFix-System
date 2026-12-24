import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useModal } from '../../context/ModalContext';

// Modals
import NewOrderModal from '../modals/NewOrderModal';
import OrderDetailModal from '../modals/OrderDetailModal';
import MechanicModal from '../mechanics/MechanicModal';
import PartModal from '../inventory/PartModal';
import ServiceModal from '../inventory/ServiceModal';
import VehicleHistoryModal from '../clients/VehicleHistoryModal';

// Print
import PrintContainer from '../print/PrintContainer';

const SIDEBAR_COLLAPSED_KEY = 'nexstore_sidebar_collapsed';

export default function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Evitar scroll del fondo cuando el cajón móvil esté abierto
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const {
    orderModal,
    closeOrderModal,
    openNewMechanic,

    detailModal,
    closeOrderDetail,

    mechanicModal,
    closeMechanicModal,

    partModal,
    closePartModal,

    serviceModal,
    closeServiceModal,

    historyModal,
    closeVehicleHistory,

    printJob,
    triggerPrint
  } = useModal();

  return (
    <div className="min-h-screen bg-dark-bg text-gray-100 font-sans flex overflow-x-hidden">
      {/* Menú lateral abrible en escritorio / cajón deslizable en móvil */}
      <Sidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleCollapse}
      />

      {/* Área principal adaptativa al ancho del sidebar */}
      <main
        className={`flex-1 ml-0 flex flex-col min-w-0 max-w-full overflow-x-hidden transition-all duration-300 ${
          isCollapsed ? 'lg:ml-[76px]' : 'lg:ml-[264px]'
        }`}
      >
        <Topbar
          onToggleMenu={() => setMobileMenuOpen(true)}
          isCollapsed={isCollapsed}
          onToggleCollapse={toggleCollapse}
        />

        <div className="p-2.5 sm:p-5 lg:p-8 flex-1 min-w-0">
          <Outlet />
        </div>
      </main>

      {/* Modales globales */}
      <NewOrderModal
        isOpen={orderModal.isOpen}
        onClose={closeOrderModal}
        editingOrderId={orderModal.editingOrderId}
        onOpenQuickMechanic={openNewMechanic}
      />

      <OrderDetailModal
        isOpen={detailModal.isOpen}
        onClose={closeOrderDetail}
        orderId={detailModal.orderId}
        onPrintOrder={(order) => triggerPrint('order', order)}
      />

      <MechanicModal
        isOpen={mechanicModal.isOpen}
        onClose={closeMechanicModal}
        editingMechanicId={mechanicModal.editingMechanicId}
      />

      <PartModal
        isOpen={partModal.isOpen}
        onClose={closePartModal}
        editingPartId={partModal.editingPartId}
      />

      <ServiceModal
        isOpen={serviceModal.isOpen}
        onClose={closeServiceModal}
        editingServiceId={serviceModal.editingServiceId}
      />

      <VehicleHistoryModal
        isOpen={historyModal.isOpen}
        onClose={closeVehicleHistory}
        vehicleId={historyModal.vehicleId}
      />

      {/* Vista de impresión para tickets */}
      <PrintContainer printJob={printJob} />
    </div>
  );
}
