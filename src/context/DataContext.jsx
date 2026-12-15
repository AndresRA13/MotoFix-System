import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from './AuthContext';
import { DEFAULT_SETTINGS, DEFAULT_MECHANICS } from '../utils/initialData';

const EMPTY_STORE = {
  settings: DEFAULT_SETTINGS,
  mechanics: [],
  inventory: [],
  services: [],
  clients: [],
  vehicles: [],
  workOrders: [],
  sales: [],
  suppliers: [],
  purchases: [],
  inventoryMovements: [],
  expenses: [],
  currentCashSession: null
};

const DataContext = createContext(null);

function normalizePayload(val) {
  const cleanArray = (arr) => (Array.isArray(arr) ? arr.filter(Boolean) : []);
  return {
    settings: val?.settings || DEFAULT_SETTINGS,
    mechanics: cleanArray(val?.mechanics),
    inventory: cleanArray(val?.inventory),
    services: cleanArray(val?.services),
    clients: cleanArray(val?.clients),
    vehicles: cleanArray(val?.vehicles),
    workOrders: cleanArray(val?.workOrders),
    sales: cleanArray(val?.sales),
    suppliers: cleanArray(val?.suppliers),
    purchases: cleanArray(val?.purchases),
    inventoryMovements: cleanArray(val?.inventoryMovements),
    expenses: cleanArray(val?.expenses),
    currentCashSession: val?.currentCashSession || null
  };
}

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [data, setData] = useState(EMPTY_STORE);
  const [loadingData, setLoadingData] = useState(false);

  const refreshAll = useCallback(async () => {
    if (!user) {
      setData(EMPTY_STORE);
      return null;
    }
    setLoadingData(true);
    try {
      const payload = await apiRequest('/data/bootstrap');
      const normalized = normalizePayload(payload);
      setData(normalized);
      return normalized;
    } catch (err) {
      console.error('Error cargando datos desde el backend:', err);
      return null;
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) return undefined;

    (async () => {
      try {
        const payload = await apiRequest('/data/bootstrap');
        if (active) setData(normalizePayload(payload));
      } catch (err) {
        console.error('Error cargando datos desde el backend:', err);
      }
    })();

    return () => {
      active = false;
    };
  }, [user]);

  // Settings
  const getSettings = useCallback(() => data.settings || DEFAULT_SETTINGS, [data.settings]);

  const saveSettings = useCallback(
    async (newSettings) => {
      const mergedPayload = { ...getSettings(), ...newSettings };
      const res = await apiRequest('/settings', {
        method: 'PUT',
        body: JSON.stringify(mergedPayload)
      });
      setData((prev) => ({
        ...prev,
        settings: res.settings || mergedPayload
      }));
      return res.settings;
    },
    [getSettings]
  );

  const uploadWorkshopLogo = useCallback(async (imageBase64) => {
    const res = await apiRequest('/settings/logo', {
      method: 'POST',
      body: JSON.stringify({ imageBase64 })
    });
    setData((prev) => ({
      ...prev,
      settings: res.settings || prev.settings
    }));
    return res.settings;
  }, []);

  const removeWorkshopLogo = useCallback(async () => {
    const res = await apiRequest('/settings/logo', { method: 'DELETE' });
    setData((prev) => ({
      ...prev,
      settings: res.settings || { ...prev.settings, logoUrl: '' }
    }));
    return res.settings;
  }, []);

  // Mechanics
  const getMechanics = useCallback(
    () => (data.mechanics && data.mechanics.length > 0 ? data.mechanics : DEFAULT_MECHANICS),
    [data.mechanics]
  );

  const saveMechanic = useCallback(async (mechanic) => {
    const isEdit = Boolean(mechanic.id);
    const res = await apiRequest(isEdit ? `/mechanics/${mechanic.id}` : '/mechanics', {
      method: isEdit ? 'PUT' : 'POST',
      body: JSON.stringify(mechanic)
    });
    const saved = res.mechanic;
    setData((prev) => {
      const mechanics = [...(prev.mechanics || [])];
      const idx = mechanics.findIndex((m) => m.id === saved.id);
      if (idx !== -1) mechanics[idx] = saved;
      else mechanics.push(saved);
      return { ...prev, mechanics };
    });
    return saved;
  }, []);

  const deleteMechanic = useCallback(async (id) => {
    await apiRequest(`/mechanics/${id}`, { method: 'DELETE' });
    setData((prev) => ({
      ...prev,
      mechanics: (prev.mechanics || []).filter((m) => m.id !== id)
    }));
  }, []);

  // Inventory & Kardex
  const getInventory = useCallback(() => data.inventory || [], [data.inventory]);

  const savePart = useCallback(async (part) => {
    const isEdit = Boolean(part.id);
    const res = await apiRequest(isEdit ? `/inventory/${part.id}` : '/inventory', {
      method: isEdit ? 'PUT' : 'POST',
      body: JSON.stringify(part)
    });
    const saved = res.part;
    setData((prev) => {
      const inventory = [...(prev.inventory || [])];
      const idx = inventory.findIndex((p) => p.id === saved.id);
      if (idx !== -1) inventory[idx] = saved;
      else inventory.unshift(saved);
      return { ...prev, inventory };
    });
    return saved;
  }, []);

  const adjustPartStock = useCallback(async (partId, qtyChange, note) => {
    const res = await apiRequest(`/inventory/${partId}/adjust`, {
      method: 'POST',
      body: JSON.stringify({ qtyChange, note })
    });
    setData((prev) => {
      const inventory = [...(prev.inventory || [])];
      const idx = inventory.findIndex((p) => p.id === res.part.id);
      if (idx !== -1) inventory[idx] = res.part;
      return {
        ...prev,
        inventory,
        inventoryMovements: res.inventoryMovements || prev.inventoryMovements
      };
    });
    return res.part;
  }, []);

  const deletePart = useCallback(async (id) => {
    await apiRequest(`/inventory/${id}`, { method: 'DELETE' });
    setData((prev) => ({
      ...prev,
      inventory: (prev.inventory || []).filter((p) => p.id !== id)
    }));
  }, []);

  // Services
  const getServices = useCallback(() => data.services || [], [data.services]);

  const saveService = useCallback(async (service) => {
    const isEdit = Boolean(service.id);
    const res = await apiRequest(isEdit ? `/services/${service.id}` : '/services', {
      method: isEdit ? 'PUT' : 'POST',
      body: JSON.stringify(service)
    });
    const saved = res.service;
    setData((prev) => {
      const services = [...(prev.services || [])];
      const idx = services.findIndex((s) => s.id === saved.id);
      if (idx !== -1) services[idx] = saved;
      else services.unshift(saved);
      return { ...prev, services };
    });
    return saved;
  }, []);

  const deleteService = useCallback(async (id) => {
    await apiRequest(`/services/${id}`, { method: 'DELETE' });
    setData((prev) => ({
      ...prev,
      services: (prev.services || []).filter((s) => s.id !== id)
    }));
  }, []);

  // Clients & Vehicles
  const getClients = useCallback(() => data.clients || [], [data.clients]);
  const getVehicles = useCallback(() => data.vehicles || [], [data.vehicles]);

  const getClientById = useCallback(
    (id) => (data.clients || []).find((c) => c.id === id),
    [data.clients]
  );

  const getVehicleById = useCallback(
    (id) => (data.vehicles || []).find((v) => v.id === id),
    [data.vehicles]
  );

  const saveClient = useCallback(async (client) => {
    const isEdit = Boolean(client.id);
    const res = await apiRequest(isEdit ? `/clients/${client.id}` : '/clients', {
      method: isEdit ? 'PUT' : 'POST',
      body: JSON.stringify(client)
    });
    const saved = res.client;
    setData((prev) => {
      const clients = [...(prev.clients || [])];
      const idx = clients.findIndex((c) => c.id === saved.id);
      if (idx !== -1) clients[idx] = saved;
      else clients.push(saved);
      return { ...prev, clients };
    });
    return saved;
  }, []);

  const saveVehicle = useCallback(async (vehicle) => {
    const isEdit = Boolean(vehicle.id);
    const res = await apiRequest(
      isEdit ? `/clients/vehicles/${vehicle.id}` : '/clients/vehicles',
      {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(vehicle)
      }
    );
    const saved = res.vehicle;
    setData((prev) => {
      const vehicles = [...(prev.vehicles || [])];
      const idx = vehicles.findIndex((v) => v.id === saved.id);
      if (idx !== -1) vehicles[idx] = saved;
      else vehicles.push(saved);
      return { ...prev, vehicles };
    });
    return saved;
  }, []);

  // Work Orders
  const saveFullOrder = useCallback(async (clientData, vehicleData, orderData) => {
    const res = await apiRequest('/work-orders/full', {
      method: 'POST',
      body: JSON.stringify({
        client: clientData,
        vehicle: vehicleData,
        order: orderData
      })
    });

    const { client, vehicle, workOrder } = res;
    setData((prev) => {
      const clients = [...(prev.clients || [])];
      const cIdx = clients.findIndex((c) => c.id === client.id);
      if (cIdx !== -1) clients[cIdx] = client;
      else clients.push(client);

      const vehicles = [...(prev.vehicles || [])];
      const vIdx = vehicles.findIndex((v) => v.id === vehicle.id);
      if (vIdx !== -1) vehicles[vIdx] = vehicle;
      else vehicles.push(vehicle);

      const workOrders = [...(prev.workOrders || [])];
      const oIdx = workOrders.findIndex((o) => o.id === workOrder.id);
      if (oIdx !== -1) workOrders[oIdx] = workOrder;
      else workOrders.unshift(workOrder);

      return { ...prev, clients, vehicles, workOrders };
    });

    return workOrder;
  }, []);

  const getWorkOrders = useCallback(
    () => (data.workOrders || []).filter(Boolean),
    [data.workOrders]
  );

  const updateOrderInState = (prev, workOrder, extras = {}) => {
    const workOrders = [...(prev.workOrders || [])];
    const idx = workOrders.findIndex((o) => o.id === workOrder.id);
    if (idx !== -1) workOrders[idx] = workOrder;
    else workOrders.unshift(workOrder);
    return {
      ...prev,
      workOrders,
      inventory: extras.inventory || prev.inventory,
      inventoryMovements: extras.inventoryMovements || prev.inventoryMovements,
      currentCashSession:
        extras.currentCashSession !== undefined
          ? extras.currentCashSession
          : prev.currentCashSession
    };
  };

  const updateOrderStatus = useCallback(async (orderId, newStatus, additionalData = {}) => {
    const res = await apiRequest(`/work-orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: newStatus,
        deliveryDate: additionalData.deliveryDate,
        paymentMethod: additionalData.paymentMethod,
        note: additionalData.note
      })
    });
    setData((prev) => updateOrderInState(prev, res.workOrder, res));
    return res.workOrder;
  }, []);

  const updateOrderApproval = useCallback(async (orderId, approvalStatus) => {
    const res = await apiRequest(`/work-orders/${orderId}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus })
    });
    setData((prev) => updateOrderInState(prev, res.workOrder));
    return res.workOrder;
  }, []);

  const addOrderPayment = useCallback(async (orderId, paymentData) => {
    const res = await apiRequest(`/work-orders/${orderId}/payments`, {
      method: 'POST',
      body: JSON.stringify(paymentData)
    });
    setData((prev) => updateOrderInState(prev, res.workOrder, res));
    return res.workOrder;
  }, []);

  const uploadOrderPhoto = useCallback(async (orderId, photoData) => {
    const res = await apiRequest(`/work-orders/${orderId}/photos`, {
      method: 'POST',
      body: JSON.stringify(photoData)
    });
    setData((prev) => updateOrderInState(prev, res.workOrder));
    return res.workOrder;
  }, []);

  const deleteOrderPhoto = useCallback(async (orderId, photoId) => {
    const res = await apiRequest(`/work-orders/${orderId}/photos/${photoId}`, {
      method: 'DELETE'
    });
    setData((prev) => updateOrderInState(prev, res.workOrder));
    return res.workOrder;
  }, []);

  const createWarrantyOrder = useCallback(async (orderId, issueDescription) => {
    const res = await apiRequest(`/work-orders/${orderId}/warranty`, {
      method: 'POST',
      body: JSON.stringify({ issueDescription })
    });
    setData((prev) => updateOrderInState(prev, res.workOrder));
    return res.workOrder;
  }, []);

  const cancelWorkOrder = useCallback(async (orderId) => {
    const res = await apiRequest(`/work-orders/${orderId}/cancel`, {
      method: 'POST'
    });
    setData((prev) => updateOrderInState(prev, res.workOrder, res));
    return res.workOrder;
  }, []);

  const deleteWorkOrder = useCallback(async (orderId) => {
    await apiRequest(`/work-orders/${orderId}`, { method: 'DELETE' });
    setData((prev) => ({
      ...prev,
      workOrders: (prev.workOrders || []).filter((o) => o && o.id !== orderId)
    }));
    return true;
  }, []);

  // Direct Sales
  const getDirectSales = useCallback(
    () => (data.sales || []).filter(Boolean),
    [data.sales]
  );

  const saveDirectSale = useCallback(async (saleData) => {
    const res = await apiRequest('/sales', {
      method: 'POST',
      body: JSON.stringify(saleData)
    });
    setData((prev) => ({
      ...prev,
      sales: [res.sale, ...(prev.sales || [])],
      inventory: res.inventory || prev.inventory,
      inventoryMovements: res.inventoryMovements || prev.inventoryMovements,
      currentCashSession:
        res.currentCashSession !== undefined ? res.currentCashSession : prev.currentCashSession
    }));
    return res.sale;
  }, []);

  const cancelDirectSale = useCallback(async (saleId) => {
    const res = await apiRequest(`/sales/${saleId}/cancel`, {
      method: 'POST'
    });
    setData((prev) => {
      const sales = [...(prev.sales || [])];
      const idx = sales.findIndex((s) => s.id === res.sale.id);
      if (idx !== -1) sales[idx] = res.sale;
      return {
        ...prev,
        sales,
        inventory: res.inventory || prev.inventory,
        inventoryMovements: res.inventoryMovements || prev.inventoryMovements,
        currentCashSession:
          res.currentCashSession !== undefined ? res.currentCashSession : prev.currentCashSession
      };
    });
    return res.sale;
  }, []);

  // Suppliers & Purchases
  const saveSupplier = useCallback(async (supplier) => {
    const isEdit = Boolean(supplier.id);
    const res = await apiRequest(isEdit ? `/suppliers/${supplier.id}` : '/suppliers', {
      method: isEdit ? 'PUT' : 'POST',
      body: JSON.stringify(supplier)
    });
    const saved = res.supplier;
    setData((prev) => {
      const suppliers = [...(prev.suppliers || [])];
      const idx = suppliers.findIndex((s) => s.id === saved.id);
      if (idx !== -1) suppliers[idx] = saved;
      else suppliers.push(saved);
      return { ...prev, suppliers };
    });
    return saved;
  }, []);

  const deleteSupplier = useCallback(async (id) => {
    await apiRequest(`/suppliers/${id}`, { method: 'DELETE' });
    setData((prev) => ({
      ...prev,
      suppliers: (prev.suppliers || []).filter((s) => s.id !== id)
    }));
  }, []);

  const createPurchase = useCallback(async (purchaseData) => {
    const res = await apiRequest('/purchases', {
      method: 'POST',
      body: JSON.stringify(purchaseData)
    });
    setData((prev) => ({
      ...prev,
      purchases: [res.purchase, ...(prev.purchases || [])],
      inventory: res.inventory || prev.inventory,
      inventoryMovements: res.inventoryMovements || prev.inventoryMovements
    }));
    return res.purchase;
  }, []);

  // Cash Register & Expenses
  const openCashSession = useCallback(async (openingAmount, notes) => {
    const res = await apiRequest('/cash-register/open', {
      method: 'POST',
      body: JSON.stringify({ openingAmount, notes })
    });
    setData((prev) => ({ ...prev, currentCashSession: res.session }));
    return res.session;
  }, []);

  const closeCashSession = useCallback(async (countedCash, notes) => {
    const res = await apiRequest('/cash-register/close', {
      method: 'POST',
      body: JSON.stringify({ countedCash, notes })
    });
    setData((prev) => ({ ...prev, currentCashSession: null }));
    return res.session;
  }, []);

  const addExpense = useCallback(async (expenseData) => {
    const res = await apiRequest('/cash-register/expenses', {
      method: 'POST',
      body: JSON.stringify(expenseData)
    });
    setData((prev) => ({
      ...prev,
      expenses: [res.expense, ...(prev.expenses || [])],
      currentCashSession: res.session !== undefined ? res.session : prev.currentCashSession
    }));
    return res.expense;
  }, []);

  const deleteExpense = useCallback(async (id) => {
    const res = await apiRequest(`/cash-register/expenses/${id}`, { method: 'DELETE' });
    setData((prev) => ({
      ...prev,
      expenses: (prev.expenses || []).filter((e) => e.id !== id),
      currentCashSession: res.session !== undefined ? res.session : prev.currentCashSession
    }));
  }, []);

  const getFinancialReport = useCallback(async (from, to) => {
    return apiRequest(`/reports/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
  }, []);

  // Dashboard Metrics
  const getDashboardMetrics = useCallback(() => {
    const orders = (data.workOrders || []).filter(Boolean);
    const inventory = (data.inventory || []).filter(Boolean);
    const sales = (data.sales || []).filter(Boolean);

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(todayStart.getDate() - 6);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const getOrderEffectiveDate = (o) => o?.deliveryDate || o?.entryDate;

    const isToday = (dateStr) => {
      if (!dateStr) return false;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return false;
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
    };

    const isThisWeek = (dateStr) => {
      if (!dateStr) return false;
      const d = new Date(dateStr);
      return !isNaN(d.getTime()) && d >= weekStart;
    };

    const isThisMonth = (dateStr) => {
      if (!dateStr) return false;
      const d = new Date(dateStr);
      return !isNaN(d.getTime()) && d >= monthStart;
    };

    const activeOrders = orders.filter((o) => o && o.status !== 'entregada' && o.status !== 'cancelada');
    const readyOrders = orders.filter((o) => o && o.status === 'lista');

    const paidOrders = orders.filter((o) => o && (o.isPaid || o.status === 'entregada') && o.status !== 'cancelada');
    const workOrderRevenue = paidOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const activeSales = sales.filter((s) => s && !s.isCancelled && s.status !== 'anulada');
    const directSalesRevenue = activeSales.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
    const totalRevenue = workOrderRevenue + directSalesRevenue;

    const todayOrders = paidOrders.filter((o) => isToday(getOrderEffectiveDate(o)));
    const todayOrderRevenue = todayOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const todaySales = activeSales.filter((s) => isToday(s.date));
    const todaySalesRevenue = todaySales.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
    const todayRevenue = todayOrderRevenue + todaySalesRevenue;
    const todayOrdersCount = todayOrders.length + todaySales.length;

    const weekOrders = paidOrders.filter((o) => isThisWeek(getOrderEffectiveDate(o)));
    const weekOrderRevenue = weekOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const weekSales = activeSales.filter((s) => isThisWeek(s.date));
    const weekSalesRevenue = weekSales.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
    const weekRevenue = weekOrderRevenue + weekSalesRevenue;

    const monthOrders = paidOrders.filter((o) => isThisMonth(getOrderEffectiveDate(o)));
    const monthOrderRevenue = monthOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const monthSales = activeSales.filter((s) => isThisMonth(s.date));
    const monthSalesRevenue = monthSales.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
    const monthRevenue = monthOrderRevenue + monthSalesRevenue;

    const lowStockParts = inventory.filter((p) => p && (p.stock || 0) <= (p.minStock || 0));

    const statusCounts = {
      recibida: orders.filter((o) => o?.status === 'recibida').length,
      diagnostico: orders.filter((o) => o?.status === 'diagnostico').length,
      reparacion: orders.filter((o) => o?.status === 'reparacion').length,
      lista: orders.filter((o) => o?.status === 'lista').length,
      entregada: orders.filter((o) => o?.status === 'entregada').length,
    };

    const mechanicStats = {};
    monthOrders.forEach((o) => {
      if (o?.mechanicName) {
        mechanicStats[o.mechanicName] = (mechanicStats[o.mechanicName] || 0) + 1;
      }
    });
    const topMechanic = Object.entries(mechanicStats).sort((a, b) => b[1] - a[1])[0];

    return {
      activeOrdersCount: activeOrders.length,
      readyOrdersCount: readyOrders.length,
      totalRevenue,
      lowStockCount: lowStockParts.length,
      todayRevenue,
      todayOrdersCount,
      todayOrderRevenue,
      todaySalesRevenue,
      weekRevenue,
      weekOrdersCount: weekOrders.length + weekSales.length,
      monthRevenue,
      monthOrdersCount: monthOrders.length + monthSales.length,
      statusCounts,
      topMechanic: topMechanic ? { name: topMechanic[0], count: topMechanic[1] } : null,
      totalOrdersCount: orders.length,
      completedOrdersCount: paidOrders.length,
    };
  }, [data.workOrders, data.inventory, data.sales]);

  const resetToDemo = useCallback(async () => {
    const payload = await apiRequest('/data/reset-demo', { method: 'POST' });
    const normalized = normalizePayload(payload);
    setData(normalized);
    return normalized;
  }, []);

  const exportJSON = useCallback(() => {
    return JSON.stringify(data, null, 2);
  }, [data]);

  const importJSON = useCallback(async (jsonString) => {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed && parsed.inventory && parsed.workOrders) {
        const payload = await apiRequest('/data/import', {
          method: 'POST',
          body: JSON.stringify(parsed)
        });
        const normalized = normalizePayload(payload);
        setData(normalized);
        return true;
      }
    } catch (e) {
      console.error('Import failed', e);
    }
    return false;
  }, []);

  return (
    <DataContext.Provider
      value={{
        data,
        loadingData,
        refreshAll,
        settings: getSettings(),
        saveSettings,
        uploadWorkshopLogo,
        removeWorkshopLogo,
        mechanics: getMechanics(),
        saveMechanic,
        deleteMechanic,
        inventory: getInventory(),
        savePart,
        adjustPartStock,
        deletePart,
        services: getServices(),
        saveService,
        deleteService,
        clients: getClients(),
        vehicles: getVehicles(),
        getClientById,
        getVehicleById,
        saveClient,
        saveVehicle,
        saveFullOrder,
        workOrders: getWorkOrders(),
        updateOrderStatus,
        updateOrderApproval,
        addOrderPayment,
        uploadOrderPhoto,
        deleteOrderPhoto,
        createWarrantyOrder,
        cancelWorkOrder,
        deleteWorkOrder,
        sales: getDirectSales(),
        saveDirectSale,
        cancelDirectSale,
        suppliers: data.suppliers || [],
        saveSupplier,
        deleteSupplier,
        purchases: data.purchases || [],
        createPurchase,
        inventoryMovements: data.inventoryMovements || [],
        expenses: data.expenses || [],
        currentCashSession: data.currentCashSession,
        openCashSession,
        closeCashSession,
        addExpense,
        deleteExpense,
        getFinancialReport,
        getDashboardMetrics,
        resetToDemo,
        exportJSON,
        importJSON
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
