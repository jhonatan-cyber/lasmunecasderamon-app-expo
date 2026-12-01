import { eventBus } from '@/utils/eventBus';

export const REALTIME_EVENT_NAMES = {
  sseEvent: "sse_event",
  refreshRequests: "refresh_requests",
  refreshSales: "refresh_sales",
  refreshAnticipos: "refresh_anticipos",
  refreshCuentas: "refresh_cuentas",
  refreshBar: "refresh_bar",
  refreshEntradas: "refresh_entradas",
  refreshCategories: "refresh_categories",
  refreshGratificaciones: "refresh_gratificaciones",
  refreshRooms: "refresh_rooms",
  refreshPersonal: "refresh_personal",
  refreshClients: "refresh_clients",
  refreshProducts: "refresh_products",
} as const;

export type RealtimePayload = {
  type?: string;
  data?: any;
  [key: string]: any;
};

// Listas alineadas con el catálogo único del dashboard:
// lasemasderamon-dashboard/lib/api/sseEvents.ts (SSE_EVENTS).
const DASHBOARD_REFRESH_EVENTS = new Set([
  "new_order",
  "new_service_request",
  "order_updated",
  "order_deleted",
  "service_request_processed",
  "service_request_deleted",
  "service_changed",
  "room_available",
  "resource_updated",
]);

const SALE_REFRESH_EVENTS = new Set([
  "updateSales",
  "sale_cancelled",
]);

const REQUEST_REFRESH_EVENTS = new Set([
  "new_order",
  "new_service_request",
  "new_anticipo_request",
  "anticipo_processed",
  "ANTICIPO_PROCESSED",
  "anticipo_delivered",
  "order_deleted",
  "order_updated",
  "service_request_processed",
  "service_request_deleted",
  "anulacion_processed",
]);

const CONTROL_EVENTS = new Set(["connected", "ping"]);

export const isSseControlEvent = (type?: string | null) => {
  if (!type) return false;
  return CONTROL_EVENTS.has(type);
};

export const shouldInvalidateDashboardFromSse = (type?: string | null) => {
  if (!type) return false;
  return DASHBOARD_REFRESH_EVENTS.has(type);
};

export const shouldRefreshSalesFromSse = (type?: string | null) => {
  if (!type) return false;
  return SALE_REFRESH_EVENTS.has(type);
};

export const shouldRefreshRequestsFromSse = (type?: string | null) => {
  if (!type) return false;
  return REQUEST_REFRESH_EVENTS.has(type);
};

export const emitRealtimeEvent = (
  eventName: keyof typeof REALTIME_EVENT_NAMES,
  payload?: RealtimePayload,
) => {
  eventBus.emit(REALTIME_EVENT_NAMES[eventName], payload);
};

export const emitSseEvent = (payload: RealtimePayload) => {
  emitRealtimeEvent("sseEvent", payload);
};

export const emitRefreshRequests = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshRequests", payload);
};

export const emitRefreshSales = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshSales", payload);
};

export const emitRefreshAnticipos = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshAnticipos", payload);
};

export const emitRefreshCuentas = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshCuentas", payload);
};

export const emitRefreshBar = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshBar", payload);
};

export const emitRefreshEntradas = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshEntradas", payload);
};

export const emitRefreshCategories = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshCategories", payload);
};

export const emitRefreshGratificaciones = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshGratificaciones", payload);
};

export const emitRefreshRooms = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshRooms", payload);
};

export const emitRefreshPersonal = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshPersonal", payload);
};

export const emitRefreshClients = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshClients", payload);
};

export const emitRefreshProducts = (payload?: RealtimePayload) => {
  emitRealtimeEvent("refreshProducts", payload);
};

export const MOBILE_RESOURCE_MODULES = [
  "roles", "users", "sales", "products", "clients", "finances", "reports", "settings", "orders",
  "advances", "commissions", "payroll", "rooms", "attendance", "overtime", "tips",
  "gratificaciones", "accounts", "categories", "returns", "dashboard", "private_rooms", "entradas",
  "quinchos",
] as const;

type MobileResourceModule = (typeof MOBILE_RESOURCE_MODULES)[number];

const RESOURCE_UPDATED_MODULES: Record<
  MobileResourceModule,
  readonly (keyof typeof REALTIME_EVENT_NAMES)[]
> = {
  roles: ["refreshPersonal"],
  users: ["refreshPersonal", "refreshCuentas"],
  sales: ["refreshRooms", "refreshSales"],
  products: ["refreshProducts", "refreshCategories", "refreshBar"],
  clients: ["refreshClients"],
  finances: ["refreshAnticipos", "refreshCuentas"],
  reports: ["refreshSales"],
  settings: [],
  orders: ["refreshRequests"],
  advances: ["refreshAnticipos"],
  commissions: ["refreshSales"],
  payroll: ["refreshAnticipos", "refreshGratificaciones"],
  rooms: ["refreshRooms", "refreshCuentas"],
  attendance: ["refreshPersonal"],
  overtime: ["refreshAnticipos"],
  tips: ["refreshSales"],
  gratificaciones: ["refreshGratificaciones"],
  accounts: ["refreshRooms", "refreshCuentas"],
  categories: ["refreshCategories"],
  returns: ["refreshClients", "refreshEntradas"],
  dashboard: [],
  private_rooms: ["refreshRooms", "refreshCuentas"],
  entradas: ["refreshEntradas"],
  quinchos: ["refreshClients", "refreshCuentas"],
};

export const reconcileRealtimeState = () => {
  for (const [name, event] of Object.entries(REALTIME_EVENT_NAMES)) {
    if (name.startsWith("refresh")) eventBus.emit(event);
  }
};

export const emitResourceUpdatedEvents = (
  module?: string | null,
  payload?: RealtimePayload,
) => {
  if (!module) return;
  const moduleName = module.toLowerCase();
  if (moduleName === "hostesses") {
    emitRealtimeEvent("refreshPersonal", payload);
    return;
  }
  const events = RESOURCE_UPDATED_MODULES[moduleName as MobileResourceModule];
  if (!events) {
    reconcileRealtimeState();
    return;
  }
  events.forEach((event) => emitRealtimeEvent(event, payload));
};
