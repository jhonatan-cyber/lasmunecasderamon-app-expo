import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSaleCatalog } from "@/features/ventas/hooks/useSaleCatalog";
import type { VentaAction } from "@/features/ventas/types/nueva-venta";

const mocks = vi.hoisted(() => ({
  readThroughDetailed: vi.fn(),
  cajaStatus: vi.fn(),
  anfitrionasList: vi.fn(),
  roomsList: vi.fn(),
  clientsList: vi.fn(),
  categoriesList: vi.fn(),
}));

vi.mock("@/services", () => ({
  cajaService: { status: mocks.cajaStatus },
  anfitrionasService: { list: mocks.anfitrionasList },
  roomsService: { list: mocks.roomsList },
  clientesService: { list: mocks.clientsList },
  categoriesService: { listForSale: mocks.categoriesList },
  productsService: {},
}));

vi.mock("@/services/mirror", () => ({
  getMirror: () => ({ readThroughDetailed: mocks.readThroughDetailed }),
  MIRROR_KEYS: {
    cashregisterStatus: "cashregister",
    anfitrionas: "anfitrionas",
    rooms: "rooms",
    clients: "clients",
    saleCategories: "sale-categories",
  },
  MIRROR_MAX_AGE_MS: { dinero: 120, catalogo: 360 },
}));

vi.mock("@/hooks/useDebouncedEventListener", () => ({
  useDebouncedEventListeners: vi.fn(),
}));

vi.mock("@/utils/realtime", () => ({
  REALTIME_EVENT_NAMES: {
    refreshCategories: "refreshCategories",
    refreshProducts: "refreshProducts",
    refreshPersonal: "refreshPersonal",
    refreshRooms: "refreshRooms",
    refreshClients: "refreshClients",
  },
}));

vi.mock("@/utils/logger", () => ({
  default: { captureException: vi.fn(), fetchError: vi.fn() },
}));

const makeResponse = (data: unknown) => ({ success: true, data });

describe("useSaleCatalog", () => {
  let dispatch: ReturnType<typeof vi.fn<(action: VentaAction) => void>>;

  beforeEach(() => {
    vi.clearAllMocks();
    dispatch = vi.fn<(action: VentaAction) => void>();
    mocks.cajaStatus.mockResolvedValue(
      makeResponse({ hasOpenCaja: true }),
    );
    mocks.anfitrionasList.mockResolvedValue(makeResponse([{ id: "h1", nombre: "Ana" }]));
    mocks.roomsList.mockResolvedValue(makeResponse([{ id: "r1", nombre: "VIP" }]));
    mocks.clientsList.mockResolvedValue(makeResponse([{ id: "c1", nombre: "Cliente" }]));
    mocks.categoriesList.mockResolvedValue(
      makeResponse([
        { id: 1, name: "Bebidas", status: 1, total_products: 2 },
        { id: 2, name: "Vacía", status: 1, total_products: 0 },
      ]),
    );
    mocks.readThroughDetailed.mockImplementation(
      async (_key: string, fetcher: () => Promise<unknown>) => ({
        data: await fetcher(),
        fromCache: false,
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("normaliza los datos válidos y tolera una respuesta parcial en caché", async () => {
    mocks.categoriesList.mockRejectedValue(new Error("categories unavailable"));
    mocks.readThroughDetailed.mockImplementation(
      async (key: string, fetcher: () => Promise<unknown>) => ({
        data: await fetcher(),
        fromCache: key === "clients",
      }),
    );

    const { result } = renderHook(() => useSaleCatalog(dispatch));

    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledWith({
        type: "SET_LOADING_INITIAL",
        payload: false,
      }),
    );

    const initialDataAction = dispatch.mock.calls
      .map(([action]) => action as VentaAction)
      .find((action) => action.type === "SET_INITIAL_DATA");

    expect(initialDataAction).toEqual({
      type: "SET_INITIAL_DATA",
      payload: {
        cajaAbierta: true,
        anfitrionas: [{
          id: "h1",
          nick: "Ana",
          nombre: "Ana",
          id_usuario: undefined,
          name: undefined,
          foto: undefined,
          estado_servicio: undefined,
          status: undefined,
        }],
        habitaciones: [expect.objectContaining({ id: "r1", nombre: "VIP" })],
        categories: [],
        clientes: [{ id: "c1", nombre: "Cliente" }],
      },
    });
    expect(result.current.fromCache).toBe(true);
    expect(mocks.readThroughDetailed).toHaveBeenCalledTimes(5);
  });

  it("completa la carga inicial aunque fallen todas las lecturas", async () => {
    mocks.readThroughDetailed.mockRejectedValue(new Error("offline"));

    const { result } = renderHook(() => useSaleCatalog(dispatch));

    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledWith({
        type: "SET_REFRESHING",
        payload: false,
      }),
    );

    expect(result.current.fromCache).toBe(false);
    expect(dispatch).toHaveBeenCalledWith({
      type: "SET_LOADING_INITIAL",
      payload: true,
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "SET_LOADING_INITIAL",
      payload: false,
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "SET_INITIAL_DATA",
      payload: {
        cajaAbierta: null,
        anfitrionas: [],
        habitaciones: [],
        categories: [],
        clientes: [],
      },
    });
  });

  it("aborta las solicitudes al desmontar el hook", async () => {
    const { unmount } = renderHook(() => useSaleCatalog(dispatch));

    await waitFor(() => expect(mocks.cajaStatus).toHaveBeenCalled());
    const signal = mocks.cajaStatus.mock.calls[0][0] as AbortSignal;

    unmount();

    expect(signal.aborted).toBe(true);
  });

  it("refresca todo el catálogo y limpia el indicador de refresco", async () => {
    const { result } = renderHook(() => useSaleCatalog(dispatch));
    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledWith({
        type: "SET_LOADING_INITIAL",
        payload: false,
      }),
    );
    dispatch.mockClear();
    mocks.readThroughDetailed.mockClear();

    await act(async () => {
      await result.current.onRefresh();
    });

    expect(dispatch).toHaveBeenNthCalledWith(1, {
      type: "SET_REFRESHING",
      payload: true,
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "SET_REFRESHING",
      payload: false,
    });
    expect(mocks.readThroughDetailed).toHaveBeenCalledTimes(5);
  });

  it("refresca únicamente el estado de caja", async () => {
    const { result } = renderHook(() => useSaleCatalog(dispatch));
    await waitFor(() =>
      expect(dispatch).toHaveBeenCalledWith({
        type: "SET_LOADING_INITIAL",
        payload: false,
      }),
    );
    dispatch.mockClear();
    mocks.readThroughDetailed.mockClear();
    mocks.cajaStatus.mockClear();
    mocks.anfitrionasList.mockClear();
    mocks.roomsList.mockClear();
    mocks.clientsList.mockClear();
    mocks.categoriesList.mockClear();
    mocks.cajaStatus.mockResolvedValue(
      makeResponse({ hasOpenCaja: false }),
    );

    await act(async () => {
      await result.current.refreshCajaStatus();
    });

    expect(mocks.cajaStatus).toHaveBeenCalledTimes(1);
    expect(mocks.anfitrionasList).not.toHaveBeenCalled();
    expect(mocks.readThroughDetailed).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith({
      type: "SET_INITIAL_DATA",
      payload: { cajaAbierta: false },
    });
  });
});