import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import PublicTrackingPage from './pages/PublicTrackingPage';
import AppLayout from './components/layout/AppLayout';

// Views
import DashboardView from './components/dashboard/DashboardView';
import OrdersView from './components/orders/OrdersView';
import PosView from './components/pos/PosView';
import CashRegisterView from './components/cash/CashRegisterView';
import HistoryView from './components/history/HistoryView';
import MechanicsView from './components/mechanics/MechanicsView';
import InventoryView from './components/inventory/InventoryView';
import ClientsView from './components/clients/ClientsView';
import SettingsView from './components/settings/SettingsView';
import ReportsView from './components/reports/ReportsView';

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/seguimiento" element={<PublicTrackingPage />} />

      {/* Protected System Routes (All authenticated roles) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardView />} />
          <Route path="/orders" element={<OrdersView />} />
          <Route path="/inventory" element={<InventoryView />} />
          <Route path="/clients" element={<ClientsView />} />

          {/* Reception & Admin */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'recepcion']} />}>
            <Route path="/pos" element={<PosView />} />
            <Route path="/cash-register" element={<CashRegisterView />} />
            <Route path="/history" element={<HistoryView />} />
            <Route path="/mechanics" element={<MechanicsView />} />
          </Route>

          {/* Admin Only */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/reports" element={<ReportsView />} />
            <Route path="/settings" element={<SettingsView />} />
          </Route>
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
