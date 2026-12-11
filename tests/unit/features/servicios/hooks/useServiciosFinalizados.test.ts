import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useServiciosFinalizados } from "@/features/servicios/hooks/useServiciosFinalizados";
import type { ServiciosScreenAction } from "@/features/servicios/utils/serviciosScreenState";

const mocks = vi.hoisted(() => ({
  addListener: vi.fn(),
  cajaInfo: { id_caja: "caja-1" } as { id_caja: string } | null,
  listar: vi.fn(),
  servicioATimer: vi.fn((servicio: { id_servicio: number }) => ({
    id: String(servicio.id_servicio),
  })),
}));

vi.mock("expo-router", async () => {
  const { useEffect } = await import("react");
  return {
    useFocusEffect: (callback: () => void | (() => void)) =>
      useEffect(callback, [callback]),
  };
});

vi.mock("@/services/servicios", () => ({
  serviciosService: { listar: mocks.listar },
  servicioATimer: mocks.servicioATimer,
}));

vi.mock("@/store/cajaAbiertaStore", () => ({
  useCajaAbiertaStore: Object.assign(vi.fn(), {
    getState: () => ({ cajaInfo: mocks.cajaInfo }),
  }),
}));

vi.mock("@/utils/eventBus", () => ({
  eventBus: { addListener: mocks.addListener },
}));

vi.mock("@/utils/toast-lazy", () => ({ showToast: vi.fn() }));
vi.mock("@/utils/logger", () => ({ default: { captureException: vi.fn() } }));

describe("useServiciosFinalizados", () => {
  const setup = (
    overrides: Partial<Parameters<typeof useServiciosFinalizados>[0]> = {},
  ) => {
    const dispatch = vi.fn<(action: ServiciosScreenAction) => void>();
    const refreshTimers = vi.fn().mockResolvedValue(undefined);
    const refrescarCaja = vi.fn().mockResolvedValue(true);
    const isFocused = { current: true };
    const options = {
      activeTab: "activos" as const,
      cajaIdActual: "caja-1",
      dispatch,
      esCajero: true,
      finalizadosPage: 0,
      hasMoreFinalizados: true,
      isFocused,
      loadingFinalizados: false,
      loadingMoreFinalizados: false,
      refreshTimers,
      refrescarCaja,
      ...overrides,
    };

    return {
      ...renderHook(() => useServiciosFinalizados(options)),
      dispatch,
      refreshTimers,
      refrescarCaja,
      isFocused,
    };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cajaInfo = { id_caja: "caja-1" };
    mocks.addListener.mockReturnValue({ remove: vi.fn() });
  });

  it("carga la página de finalizados asociada a la caja actual", async () => {
    const servicio = { id_servicio: 7 };
    mocks.listar.mockResolvedValue({
      success: true,
      items: [servicio],
      total: 101,
    });
    const { dispatch, refrescarCaja } = setup({ activeTab: "finalizados" });

    await waitFor(() => expect(mocks.listar).toHaveBeenCalledOnce());

    expect(refrescarCaja).toHaveBeenCalledOnce();
    expect(mocks.listar).toHaveBeenCalledWith({
      all: true,
      limit: 100,
      page: 1,
      caja_id: "caja-1",
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "SET_FINALIZADOS_PAGE",
      payload: { items: [{ id: "7" }], page: 1, hasMore: true },
    });
  });

  it("vacía finalizados y evita consultar si no hay caja abierta", async () => {
    mocks.cajaInfo = null;
    const { result, dispatch } = setup();

    await act(async () => {
      await result.current.fetchFinalizados();
    });

    expect(mocks.listar).not.toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalledWith({
      type: "SET_FINALIZADOS_PAGE",
      payload: { items: [], page: 1, hasMore: false },
    });
  });

  it("no solicita más páginas si no hay resultados siguientes", async () => {
    const { result } = setup({ hasMoreFinalizados: false });

    act(() => result.current.cargarMasFinalizados());

    expect(mocks.listar).not.toHaveBeenCalled();
  });

  it("solicita la página siguiente cuando quedan resultados", async () => {
    mocks.listar.mockResolvedValue({ success: true, items: [], total: 250 });
    const { result } = setup({ finalizadosPage: 1 });

    act(() => result.current.cargarMasFinalizados());

    await waitFor(() => expect(mocks.listar).toHaveBeenCalledOnce());
    expect(mocks.listar).toHaveBeenCalledWith({
      all: true,
      limit: 100,
      page: 2,
      caja_id: "caja-1",
    });
  });

  it("actualiza los servicios activos al enfocar esa pestaña", async () => {
    const { dispatch, refreshTimers } = setup();

    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledWith({
        type: "SET_LOADING_ACTIVOS",
        payload: false,
      }),
    );

    expect(refreshTimers).toHaveBeenCalledOnce();
    expect(dispatch).toHaveBeenCalledWith({
      type: "SET_LOADING_ACTIVOS",
      payload: true,
    });
  });
});