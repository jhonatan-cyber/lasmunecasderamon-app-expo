import { describe, expect, it } from "vitest";
import type { Timer } from "@/context/types";
import {
  filterCompletedServices,
  getActiveServices,
} from "@/features/servicios/utils/serviciosLista";

const timer = (overrides: Partial<Timer> = {}): Timer => ({
  id: "1",
  servicioId: "1",
  roomId: "room-1",
  roomName: "Habitación Ámbar",
  duration: 30,
  remainingTime: 20,
  isActive: true,
  isPaused: false,
  startTime: new Date("2024-01-01T00:00:00.000Z"),
  servicioCode: "SRV-1",
  clienteNombre: "Ana",
  tipoTransaccion: "servicio",
  ...overrides,
});

describe("serviciosLista", () => {
  it("oculta servicios originales reemplazados y conserva temporales activos", () => {
    const original = timer({ id: "original", servicioId: "10" });
    const temporal = timer({
      id: "temporal",
      servicioId: "20",
      es_temporal: true,
      servicio_original_id: "10",
    });
    const otro = timer({ id: "otro", servicioId: "30" });
    const venta = timer({ id: "venta", tipoTransaccion: "venta" });

    expect(getActiveServices([original, temporal, otro, venta])).toEqual([
      temporal,
      otro,
    ]);
  });

  it("busca servicios finalizados sin distinguir acentos ni mayúsculas", () => {
    const roomMatch = timer({ id: "room", roomName: "Habitación Ámbar" });
    const codeMatch = timer({
      id: "code",
      roomName: "Suite",
      servicioCode: "BAR-42",
    });
    const hostMatch = timer({ id: "host", roomName: "Suite", anfitrionas: "María" });
    const clientMatch = timer({ id: "client", roomName: "Suite", clienteNombre: "José" });
    const noMatch = timer({ id: "other", roomName: "Suite" });
    const services = [roomMatch, codeMatch, hostMatch, clientMatch, noMatch];

    expect(filterCompletedServices(services, "  AMBAR ")).toEqual([roomMatch]);
    expect(filterCompletedServices(services, "bar-42")).toEqual([codeMatch]);
    expect(filterCompletedServices(services, "maria")).toEqual([hostMatch]);
    expect(filterCompletedServices(services, "jose")).toEqual([clientMatch]);
    expect(filterCompletedServices(services, " ")).toBe(services);
  });
});