# 🏍️ MotoFix Pro — Sistema Full Stack de Gestión para Talleres de Motocicletas

![React](https://img.shields.io/badge/React-19.3-blue?logo=react&style=flat-square)
![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?logo=tailwindcss&style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=nodedotjs&style=flat-square)
![MySQL](https://img.shields.io/badge/MySQL-Knex_Migrations-4479A1?logo=mysql&style=flat-square)

**MotoFix Pro** es una plataforma Full Stack profesional para la administración integral de talleres mecánicos de motocicletas y venta de repuestos.

Construida con **React 19**, **Vite 8**, **Tailwind CSS v4** en el frontend y un backend REST con **Node.js + Express 5 + MySQL (XAMPP en local / Railway en la nube)**, migraciones versionadas con **Knex**, autenticación **JWT**, control de acceso por roles, **Kardex de inventario**, **arqueo de caja**, **comisiones de mecánicos** y **portal público de seguimiento** para clientes.

---

## ✨ Funcionalidades y Módulos

### 1. 📊 Dashboard General & KPIs en Vivo (`/dashboard`)
- **Métricas en tiempo real:** Órdenes activas, listas para entrega, alertas de stock mínimo, ingresos del día (órdenes + mostrador), semana, mes, total histórico y mejor mecánico del mes.
- **Control por rol:** Los usuarios con rol `mecanico` ven únicamente indicadores operativos (sin cifras financieras ni ingresos).
- **Gráfica de estados (`StatusChart`)**, monitor de bajo stock y feed de actividad reciente.

### 2. 🔧 Órdenes de Trabajo Avanzadas (`/orders`)
- **Recepción integral:** Cliente (cédula, nombre, teléfono), motocicleta (placa, marca, modelo, kilometraje, combustible) y checklist físico (casco, espejos, rayones, luces, aceite).
- **Validación automática de stock:** Impide agregar repuestos sin existencias suficientes al crear o editar la orden.
- **Flujo de cotización y aprobación:** Estados de aprobación (`aprobada` / `pendiente` / `rechazada`) y garantía configurable en días.
- **Evidencia fotográfica:** Subida de fotos por etapa (`recepcion`, `diagnostico`, `entrega`) con compresión automática en cliente y almacenamiento en disco (`/uploads/orders/...`).
- **Abonos y pagos parciales:** Registro de anticipos vinculados a la sesión de caja abierta, calculando automáticamente el saldo pendiente.
- **Bitácora de estados (`work_order_logs`):** Trazabilidad cronológica de cambios de estado, notas y usuario responsable.
- **Reingreso por garantía:** Generación de orden de garantía vinculada a la orden original (`parent_order_id`).
- **Notificaciones WhatsApp y código de seguimiento:** Código único (`MF-XXXX`) para compartir con el cliente el enlace directo al portal público.

### 3. 🌐 Portal Público de Seguimiento para Clientes (`/seguimiento`)
- Ruta pública sin inicio de sesión (`/seguimiento?plate=...&code=...`) accesible también desde la pantalla de login.
- Muestra estado actual, presupuesto, abonado, saldo pendiente, detalle de repuestos/servicios, fotografías del taller, historial de progreso y datos/logo del taller.

### 4. 💳 Punto de Venta & Cobro POS (`/pos`)
- **Cobro de órdenes de taller:** Descuenta automáticamente los abonos previos y cobra únicamente el saldo pendiente, descargando el stock de repuestos y registrando el movimiento en el Kardex.
- **Venta directa de mostrador:** Carrito rápido con búsqueda predictiva y **soporte para lector de código de barras** (`Enter` agrega el repuesto directamente al carrito).
- **Anulación segura:** Permite anular ventas directas u órdenes cobradas devolviendo automáticamente los repuestos al inventario y registrando la devolución en Kardex.
- **Impresión de tickets térmicos:** Comprobantes formateados con el **logotipo configurable del taller**.

### 5. 🏦 Caja, Arqueo de Turnos y Gastos Operativos (`/cash-register`)
- **Apertura y cierre de caja:** Base inicial en efectivo, conteo físico al cierre y cálculo automático de diferencia (sobrante / faltante).
- **Desglose por método de pago:** Efectivo, Nequi / Transferencia y Tarjeta.
- **Gastos operativos / Egresos:** Registro de salidas de dinero por categoría (Insumos, Servicios Públicos, Arriendo, Herramientas, Nómina, etc.) descontadas automáticamente del efectivo esperado en caja.
- **Historial de turnos y arqueos.**

### 6. 📦 Inventario, Kardex, Proveedores & Compras (`/inventory`)
- **Catálogo de repuestos y tarifario de mano de obra:** Códigos de referencia, categorías, stock mínimo, precio costo (visible solo para `admin`) y precio de venta.
- **Ajustes rápidos de stock:** Entradas o salidas manuales con motivo registrado.
- **Kardex de movimientos (`inventory_movements`):** Trazabilidad completa de compras, salidas por orden, ventas POS, devoluciones por anulación y ajustes manuales.
- **Proveedores & Compras:** Registro de proveedores y facturas de compra que incrementan stock, actualizan `cost_price` y escriben en el Kardex dentro de una transacción MySQL.

### 7. 🛵 Clientes, Motos y Recordatorios de Mantenimiento (`/clients`)
- Creación y edición directa de clientes y vinculación de múltiples motocicletas por cliente.
- **Hoja de vida por placa:** Historial completo de órdenes, fallas, mecánicos y kilometrajes.
- **Próximos mantenimientos:** Alertas automáticas calculadas al entregar órdenes (`nextServiceKm` / `nextServiceDate`) con botón directo de recordatorio por WhatsApp.

### 8. 👨‍🔧 Mecánicos y Comisiones (`/mechanics`)
- Gestión de técnicos con especialidad y **porcentaje de comisión configurable sobre mano de obra** (`commissionRate`).

### 9. 📈 Reportes, Utilidad Neta Real y Comisiones (`/reports`) *(Solo Admin)*
- Filtros rápidos (Hoy, Ayer, 7/15/30 días, Este mes, Mes anterior) y rango personalizado.
- **Rentabilidad real:** Ingresos brutos, **costo de repuestos vendidos** (snapshot histórico), **utilidad bruta**, **gastos operativos**, **comisiones de mecánicos** y **utilidad neta real**.
- **Tabla de liquidación de comisiones por mecánico.**
- Rankings Top 5 de repuestos y servicios, exportación a **Excel (CSV)** e impresión/PDF.

### 10. 🔐 Roles, Usuarios y Branding del Taller (`/settings`) *(Solo Admin)*
- **Roles de acceso:**
  - `admin`: Control total (costos, utilidades, reportes, usuarios, eliminación, configuración y backups).
  - `recepcion`: Órdenes, POS, caja, gastos, inventario (sin ver costos ni eliminar), clientes, historial y mecánicos.
  - `mecanico`: Órdenes asignadas, fotos, seguimiento técnico, disponibilidad de inventario (sin costos) y clientes.
- **Gestión de usuarios:** Creación, activación/desactivación y vinculación a perfil de mecánico. El registro público se bloquea automáticamente una vez existe el primer usuario administrador.
- **Logotipo del taller configurable:** Subida y vista previa en PNG/JPG/WEBP con aplicación automática en login, sidebar, topbar, tickets impresos y portal `/seguimiento`.
- **Respaldos JSON, restauración y exportaciones CSV** (inventario, tarifario, órdenes, ventas y clientes).

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Frontend** | React 19.3, Vite 8.4, Tailwind CSS v4, React Router DOM 7, Chart.js 4 |
| **Backend** | Node.js, Express 5.2, JWT (`jsonwebtoken`), `bcryptjs`, CORS |
| **Base de Datos** | MySQL / MariaDB (XAMPP en local · Railway MySQL en producción) |
| **Migraciones & SQL** | Knex 3.3 + `mysql2` 3.26 (13 migraciones incrementales + seeds) |
| **Despliegue** | Vercel (Frontend) + Railway (Backend + MySQL + Volume `/app/uploads`) |

---

## 📂 Estructura del Proyecto

```text
MOTOFIX FULL STACK/
├── Moto Fix - Backend/              # API REST Node.js + Express + Knex + MySQL
│   ├── scripts/ensureDb.js          # Crea motofix_db si no existe
│   ├── src/
│   │   ├── config/db.js             # Instancia Knex
│   │   ├── db/migrations/           # 13 migraciones versionadas MySQL
│   │   ├── db/seeds/                # Seed inicial (admin + datos demo)
│   │   ├── middleware/auth.js       # Verificación JWT y requireRoles()
│   │   ├── routes/                  # auth, users, data, settings, mechanics, inventory,
│   │   │                            # services, clients, suppliers, purchases,
│   │   │                            # cashRegister, reports, workOrders, sales, public
│   │   ├── services/                # bootstrapService, kardexService, cashService
│   │   └── utils/mappers.js         # Mapeo snake_case <-> camelCase
│   ├── tests/api.test.js            # Suite de pruebas automatizadas (node --test)
│   └── knexfile.js                  # Config development / production (MYSQL_URL / DB_*)
│
└── MotoFix - Front end/             # SPA React + Vite + Tailwind v4
    ├── src/
    │   ├── api/client.js            # Cliente fetch + JWT + resolveAssetUrl()
    │   ├── components/
    │   │   ├── auth/                # AuthOverlay + ProtectedRoute por roles
    │   │   ├── cash/                # CashRegisterView (caja y gastos)
    │   │   ├── clients/             # Directorio, motos, recordatorios y hoja de vida
    │   │   ├── dashboard/           # KPIs, gráficas y actividad reciente
    │   │   ├── history/             # Historial de entregadas y ventas directas
    │   │   ├── inventory/           # Repuestos, tarifario, Kardex, compras y proveedores
    │   │   ├── layout/              # AppLayout, Sidebar y Topbar
    │   │   ├── mechanics/           # Mecánicos y % comisión
    │   │   ├── modals/              # NewOrderModal y OrderDetailModal
    │   │   ├── orders/              # Órdenes activas
    │   │   ├── pos/                 # POS órdenes (con abonos) y venta directa (código barras)
    │   │   ├── print/               # Tickets térmicos con logotipo
    │   │   ├── reports/             # Reportes, utilidad neta y comisiones
    │   │   └── settings/            # Configuración, logo, backups, CSV y UsersManagementPanel
    │   ├── context/                 # AuthContext, DataContext, ModalContext, ToastContext
    │   ├── pages/                   # LoginPage y PublicTrackingPage (/seguimiento)
    │   └── utils/                   # exporter.js, formatters.js, whatsapp.js, initialData.js
    └── vercel.json                  # Rewrites SPA para React Router en Vercel
```

---

## 🚀 Instalación y Ejecución Local (XAMPP + Node.js)

### Prerrequisitos
- **Node.js** v18+
- **XAMPP** (con el servicio **MySQL** encendido; puerto configurado en `.env`, ej. `3307` o `3306`)

### 1. Configurar y levantar el Backend
```powershell
cd "e:\Development\MOTOFIX FULL STACK\Moto Fix - Backend"
npm install
copy .env.example .env
# Ajusta DB_PORT (3307 o 3306 según tu XAMPP) y JWT_SECRET en .env
npm run db:setup
npm run dev
```
- `npm run db:setup` crea la base de datos `motofix_db`, ejecuta las 13 migraciones y carga el seed inicial (`admin@motofix.com` / `admin123`).
- El backend quedará escuchando en `http://localhost:3000`.
- Para correr las pruebas automatizadas del backend:
  ```powershell
  npm test
  ```

### 2. Configurar y levantar el Frontend
```powershell
cd "e:\Development\MOTOFIX FULL STACK\MotoFix - Front end"
npm install
copy .env.example .env
# En desarrollo con proxy de Vite usa VITE_API_URL=/api
npm run dev
```
Abre `http://localhost:5173`.

---

## ☁️ Despliegue en Producción (Railway + Vercel)

1. **Backend + MySQL en Railway:**
   - Crea un proyecto en Railway con servicio **MySQL** + servicio conectado a tu repo de Backend.
   - Variables: `NODE_ENV=production`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `MYSQL_URL=${{MySQL.MYSQL_URL}}`, `CORS_ORIGIN=https://tu-app.vercel.app`.
   - Start Command: `npm run start:prod` (aplica migraciones automáticamente antes de arrancar).
   - Agrega un **Volume** en `/app/uploads` para conservar logotipo y fotos.
2. **Frontend en Vercel:**
   - Conecta tu repo de Frontend (Framework: `Vite`, Build: `npm run build`, Output: `dist`).
   - Variable de entorno: `VITE_API_URL=https://tu-backend.up.railway.app/api`.
   - Si la BD está recién migrada sin seed, usa la pestaña **"Crear Cuenta Admin"** en el login para crear el primer usuario administrador.

---

## 📄 Licencia
Desarrollado por **ArkTech** para la gestión integral de talleres de motocicletas y almacenes de repuestos.
