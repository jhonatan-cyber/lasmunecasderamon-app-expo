import { afterEach, describe, expect, it } from "vitest";
import { eventBus } from "@/utils/eventBus";
import {
  MOBILE_RESOURCE_MODULES,
  REALTIME_EVENT_NAMES,
  emitResourceUpdatedEvents,
  reconcileRealtimeState,
  shouldInvalidateDashboardFromSse,
} from "@/utils/realtime";

const DASHBOARD_PERMISSION_MODULES = [
  "roles",
  "users",
  "sales",
  "products",
  "clients",
  "finances",
  "reports",
  "settings",
  "orders",
  "advances",
  "commissions",
  "payroll",
  "rooms",
  "attendance",
  "overtime",
  "tips",
  "gratificaciones",
  "accounts",
  "categories",
  "returns",
  "dashboard",
  "private_rooms",
  "entradas",
  "quinchos",
];

afterEach(() => eventBus.removeAllListeners());

describe("sincronización móvil de eventos genéricos", () => {
  it("registra destino para cada módulo de permisos del dashboard", () => {
    expect([...MOBILE_RESOURCE_MODULES].sort()).toEqual(
      [...DASHBOARD_PERMISSION_MODULES].sort(),
    );
  });

  it("invalida el dashboard para mutaciones genéricas", () => {
    expect(shouldInvalidateDashboardFromSse("resource_updated")).toBe(true);
  });

  it("emite las señales legadas para reconciliar pantallas activas", () => {
    const refreshEvents = Object.entries(REALTIME_EVENT_NAMES)
      .filter(([name]) => name.startsWith("refresh"))
      .map(([, event]) => event);
    const received = new Set<string>();
    for (const event of refreshEvents) {
      eventBus.addListener(event, () => received.add(event));
    }

    reconcileRealtimeState();

    expect(received).toEqual(new Set(refreshEvents));
  });

  it("reconcilia todas las pantallas ante una mutación sin módulo conocido", () => {
    const refreshEvents = Object.entries(REALTIME_EVENT_NAMES)
      .filter(([name]) => name.startsWith("refresh"))
      .map(([, event]) => event);
    const received = new Set<string>();
    for (const event of refreshEvents) {
      eventBus.addListener(event, () => received.add(event));
    }

    emitResourceUpdatedEvents("system");

    expect(received).toEqual(new Set(refreshEvents));
  });
});
