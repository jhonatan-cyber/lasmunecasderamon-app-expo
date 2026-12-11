import { describe, expect, it } from "vitest";
import type { Timer } from "@/context/types";
import {
  initialServiciosScreenState,
  serviciosScreenReducer,
} from "@/features/servicios/utils/serviciosScreenState";

const timer = (id: string): Timer => ({
  id,
  servicioId: id,
  roomId: `room-${id}`,
  roomName: `Habitación ${id}`,
  duration: 30,
  remainingTime: 20,
  isActive: true,
  isPaused: false,
  startTime: new Date("2024-01-01T00:00:00.000Z"),
  servicioCode: `SRV-${id}`,
  clienteNombre: "Ana",
  tipoTransaccion: "servicio",
});

describe("serviciosScreenReducer", () => {
  it("acumula páginas de finalizados sin repetir elementos previos", () => {
    const firstPage = serviciosScreenReducer(initialServiciosScreenState, {
      type: "SET_FINALIZADOS_PAGE",
      payload: { items: [timer("1"), timer("2")], page: 1, hasMore: true },
    });
    const secondPage = serviciosScreenReducer(firstPage, {
      type: "SET_FINALIZADOS_PAGE",
      payload: { items: [timer("2"), timer("3")], page: 2, hasMore: false },
    });

    expect(secondPage.finalizados.map((item) => item.id)).toEqual([
      "1",
      "2",
      "3",
    ]);
    expect(secondPage.finalizadosPage).toBe(2);
    expect(secondPage.hasMoreFinalizados).toBe(false);
  });

  it("limpia el detalle y el temporizador seleccionado al cerrar el modal", () => {
    const selectedTimer = timer("1");
    const openState = serviciosScreenReducer(initialServiciosScreenState, {
      type: "SET_DETAIL_MODAL",
      visible: true,
      timer: selectedTimer,
      service: { id: "service-1" },
    });
    const closedState = serviciosScreenReducer(openState, {
      type: "SET_DETAIL_MODAL",
      visible: false,
    });

    expect(openState.detailTimer).toBe(selectedTimer);
    expect(openState.selectedServiceDetail).toEqual({ id: "service-1" });
    expect(closedState.detailModalVisible).toBe(false);
    expect(closedState.detailTimer).toBeNull();
    expect(closedState.selectedServiceDetail).toBeNull();
  });
});