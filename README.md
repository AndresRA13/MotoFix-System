# 🏍️ NexStore — Frontend Web & PWA (React + Vite + Tailwind CSS v4)

![React](https://img.shields.io/badge/React-19.3.1-61DAFB?logo=react&style=flat-square)
![Vite](https://img.shields.io/badge/Vite-8.4.2-646CFF?logo=vite&style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3.5-38B2AC?logo=tailwindcss&style=flat-square)
![React Router](https://img.shields.io/badge/React_Router-v7.18.7-CA4245?logo=reactrouter&style=flat-square)
![PWA](https://img.shields.io/badge/PWA-Ready-ed1c2b?style=flat-square)

**NexStore Frontend** es una aplicación web SPA y **PWA instalable** diseñada a la medida para la operación diaria de talleres mecánicos de motocicletas y almacenes de repuestos. Se comunica vía HTTP/JSON con la API REST en Node.js/MySQL, soporta **modo oscuro/claro**, diseño **mobile-first** con vistas compactas para teléfonos, control de acceso por roles en rutas y componentes, impresión térmica de tickets y portal público de seguimiento para clientes.

---

## 1. Arquitectura Técnica del Frontend

```mermaid
flowchart TB
    User["Usuario / Técnico / Cliente"] --> Router["React Router DOM v7 (App.jsx)"]

    subgraph Public["Módulo Público"]
        Login["LoginPage (/login + AuthOverlay)"]
        Track["PublicTrackingPage (/seguimiento)"]
    end

    subgraph Guard["Control de Acceso y Layout"]
        PR["ProtectedRoute (JWT + Rol)"]
        Layout["AppLayout (Sidebar colapsable + Topbar + Modales)"]
    end

    subgraph Contexts["Estado Global (React Contexts)"]
        AuthCtx["AuthContext (Sesión JWT y permisos)"]
        DataCtx["DataContext (Bootstrap + CRUD + Métricas)"]
        ThemeCtx["ThemeContext (Oscuro / Claro en localStorage)"]
        ModalCtx["ModalContext (Modales globales + Impresión)"]
        ToastCtx["ToastContext (Notificaciones UI)"]
    end

    subgraph Views["Módulos Operativos"]
        Dash["DashboardView + StatusChart (Chart.js)"]
        Orders["OrdersView + NewOrderModal + OrderDetailModal"]
        Pos["PosView (Cobro orden / Venta mostrador)"]
        Cash["CashRegisterView (Apertura, egresos y arqueo)"]
        Inv["InventoryView (Repuestos, Tarifas, Kardex, Compras)"]
        Clients["ClientsView + VehicleHistoryModal"]
        Mech["MechanicsView"]
        Hist["HistoryView"]
        Rep["ReportsView (Admin: Utilidad y comisiones)"]
        Set["SettingsView + UsersManagementPanel (Admin)"]
    end

    subgraph API["Capa de Comunicación"]
        Client["api/client.js (fetch + Bearer JWT + resolveAssetUrl)"]
        Backend["Backend REST API (/api + /uploads)"]
    end

    Router --> Public
    Router --> PR
    PR --> Layout
    Layout --> Views
    Views --> Contexts
    AuthCtx --> Client
    DataCtx --> Client
    Track --> Client
    Client -->|"HTTPS / JSON + Multipart"| Backend
```

---

## 2. Flujo de Navegación, Autenticación y Roles

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario
    participant R as ProtectedRoute / AuthContext
    participant S as localStorage
    participant API as Backend (/api/auth & /api/data)
    participant UI as AppLayout / Vistas

    U->>UI: Ingresa a la aplicación
    UI-->>U: Muestra #initial-preloader (Superbike SVG)
    R->>API: GET /api/auth/setup-status
    alt No existen usuarios en MySQL
        API-->>R: { hasUsers: false }
        R-->>U: Habilita pestaña "Crear Cuenta Admin"
    else Ya existen usuarios
        R->>S: Lee "nexstore_jwt"
        alt Token presente
            R->>API: GET /api/auth/me (Bearer JWT)
            API-->>R: { user, role }
            R->>API: GET /api/data/bootstrap
            API-->>UI: Datos filtrados según rol (admin / recepcion / mecanico)
        else Sin token o expirado (401)
            R-->>U: Redirige a /login
        end
    end
```

### Matriz de Rutas y Permisos

| Ruta | Vista / Página | `admin` | `recepcion` | `mecanico` | Público |
| :--- | :--- | :---: | :---: | :---: | :---: |
| `/login` | Inicio de sesión y primer registro | ✅ | ✅ | ✅ | ✅ |
| `/seguimiento` | Portal de estado de orden por placa y código | ✅ | ✅ | ✅ | ✅ |
| `/dashboard` | KPIs, gráfica Chart.js, bajo stock y actividad | ✅ (completo) | ✅ (completo) | ✅ (sin cifras $) | ❌ |
| `/orders` | Órdenes activas, estados, fotos y abonos | ✅ | ✅ | ✅ | ❌ |
| `/inventory` | Repuestos, tarifario, Kardex y compras | ✅ (ve costos) | ✅ (sin costos) | ✅ (solo lectura) | ❌ |
| `/clients` | Clientes, motos, recordatorios y hoja de vida | ✅ | ✅ | ✅ | ❌ |
| `/pos` | Cobro de órdenes y venta directa con lector | ✅ | ✅ | ❌ | ❌ |
| `/cash-register` | Apertura/cierre de caja y gastos | ✅ | ✅ | ❌ | ❌ |
| `/history` | Historial de entregadas y ventas directas | ✅ | ✅ | ❌ | ❌ |
| `/mechanics` | Mecánicos y % de comisión | ✅ | ✅ | ❌ | ❌ |
| `/reports` | Rentabilidad neta, costos y comisiones | ✅ | ❌ | ❌ | ❌ |
| `/settings` | Datos taller, logo, backups JSON/CSV y usuarios | ✅ | ❌ | ❌ | ❌ |

---

## 3. Stack Tecnológico y Dependencias

| Paquete / Herramienta | Versión | Uso en el proyecto |
| :--- | :--- | :--- |
| `react` / `react-dom` | `^19.3.1` | Librería de interfaz de usuario |
| `vite` | `^8.4.2` | Bundler, HMR y proxy `/api` + `/uploads` en desarrollo |
| `tailwindcss` / `@tailwindcss/vite` | `^4.3.5` | Sistema de estilos utility-first, tema rojo `#ed1c2b` y modo claro/oscuro (`html.light`) |
| `react-router-dom` | `^7.18.7` | Enrutamiento SPA con protección por roles |
| `chart.js` | `^4.6.3` | Gráfica de barras por estado de orden (`StatusChart.jsx`) |
| `framer-motion` | `^15.0.2` | Transiciones de interfaz |
| `lucide-react` + FontAwesome 6.5 | `^1.91.0` | Iconografía del sistema |
| `eslint` (`react-hooks`, `react-refresh`) | `^10.17.0` | Análisis estático de código |

---

## 4. Decisiones de Diseño e Ingeniería Implementadas

- **Arquitectura Responsive Mobile-First:**
  - `AppLayout.jsx` y `Topbar.jsx` previenen desbordamiento horizontal (`overflow-x-hidden`) y ajustan menús/notificaciones al ancho de pantalla móvil.
  - Todas las vistas tabulares (`RecentOrdersTable`, `OrdersView`, `HistoryView`, `InventoryView`, `ClientsView`, `MechanicsView`, `CashRegisterView`, `ReportsView`, `UsersManagementPanel`, `NewOrderModal`, `OrderDetailModal` y `PublicTrackingPage`) renderizan **listas en tarjetas compactas en teléfonos (`md:hidden` / `sm:hidden`)** y **tablas completas en escritorio (`hidden md:block`)**.
- **Catálogo de Motocicletas con Autocompletado (`motorcycleCatalog.js` + `MotorcycleModelPicker.jsx`):**
  - Base precargada con modelos por marca, modelo y cilindraje (incluyendo alto cilindraje) combinada dinámicamente con las motos registradas en MySQL, permitiendo búsqueda directa o ingreso de modelos personalizados.
  - Autocompletado por **placa existente** al crear una nueva orden.
- **Compresión de Imágenes en Cliente:**
  - `OrderDetailModal.jsx` redimensiona y comprime evidencias fotográficas en Canvas (`maxWidth = 1200px`, JPEG `0.78`) y `SettingsView.jsx` redimensiona el logotipo (`maxSize = 512px`, PNG) antes de enviarlo al backend.
- **Sistema de Tema Dual (`ThemeContext`):**
  - Script inline en `index.html` aplica `html.light` antes del primer pintado para evitar parpadeo visual, con paleta `--nx-*` y color de marca `#ed1c2b`.
- **Preloader y Loader Animado (`MotoFixLoader.jsx` + `index.html`):**
  - Preloader SVG animado de motocicleta superbike de alto cilindraje rodando sobre pista.
- **PWA e Impresión Térmica:**
  - `public/manifest.json` con juego completo de íconos PNG (`72x72` a `512x512`) generados desde `public/assets/img/next-store.svg`.
  - Hoja `@media print` en `src/index.css` y `PrintContainer.jsx` para tickets de 80mm/A4 y exportación CSV/PDF (`utils/exporter.js`).

---

## 5. Estructura de Directorios

```text
MotoFix - Front end/
├── public/
│   ├── manifest.json                 # Manifiesto PWA (NexStore)
│   └── assets/
│       ├── img/next-store.svg        # Logotipo vectorial base
│       └── icons/                    # Íconos PWA (72px a 512px)
├── src/
│   ├── api/client.js                 # Wrapper fetch, JWT automático y resolveAssetUrl()
│   ├── components/
│   │   ├── auth/                     # AuthOverlay.jsx, ProtectedRoute.jsx
│   │   ├── cash/                     # CashRegisterView.jsx
│   │   ├── clients/                  # ClientsView.jsx, VehicleHistoryModal.jsx
│   │   ├── common/                   # MotoFixLoader, MotorcycleModelPicker, PlateBadge, StatusBadge
│   │   ├── dashboard/                # DashboardView, MetricCard, StatusChart, LowStockList, RecentOrdersTable
│   │   ├── history/                  # HistoryView.jsx
│   │   ├── inventory/                # InventoryView, PartModal, ServiceModal
│   │   ├── layout/                   # AppLayout, Sidebar, Topbar
│   │   ├── mechanics/                # MechanicsView, MechanicModal
│   │   ├── modals/                   # NewOrderModal, OrderDetailModal
│   │   ├── orders/                   # OrdersView.jsx
│   │   ├── pos/                      # PosView.jsx
│   │   ├── print/                    # PrintContainer.jsx
│   │   ├── reports/                  # ReportsView.jsx
│   │   └── settings/                 # SettingsView.jsx, UsersManagementPanel.jsx
│   ├── context/                      # AuthContext, DataContext, ModalContext, ThemeContext, ToastContext
│   ├── pages/                        # LoginPage.jsx, PublicTrackingPage.jsx
│   ├── utils/                        # exporter.js, formatters.js, initialData.js, motorcycleCatalog.js, whatsapp.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── copy-404.js                       # Copia dist/index.html -> dist/404.html para fallback SPA
├── vite.config.js                    # Proxy /api -> :3000 y chunks manuales (vendor, chart)
└── vercel.json                       # Rewrites SPA en Vercel
```

---

## 6. Configuración, Scripts y Despliegue

### Variables de Entorno (`.env`)

| Variable | Uso en Desarrollo | Uso en Producción (Vercel) |
| :--- | :--- | :--- |
| `VITE_API_URL` | `/api` (usa proxy de Vite hacia `localhost:3000`) o `http://localhost:3000/api` | `https://tu-backend.up.railway.app/api` |

### Comandos Disponibles

```bash
npm install      # Instalar dependencias
npm run dev      # Servidor de desarrollo Vite (http://localhost:5173)
npm run lint     # Validar reglas ESLint
npm run build    # Compilar producción (vite build && node copy-404.js)
npm run preview  # Previsualizar build de producción localmente
```

### Despliegue en Vercel
1. Framework Preset: **Vite** | Build Command: `npm run build` | Output Directory: `dist`.
2. Configurar variable de entorno `VITE_API_URL` apuntando a `/api` del backend desplegado.
3. El archivo `vercel.json` redirige todas las rutas SPA (`/orders`, `/seguimiento`, etc.) a `index.html`.
