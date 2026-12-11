import { act, renderHook } from "@testing-library/react";
import { useReducer } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSaleCheckout } from "@/features/ventas/hooks/useSaleCheckout";
import {
  initialVentaState,
  ventaReducer,
} from "@/features/ventas/utils/nuevaVentaReducer";
import type { VentaState } from "@/features/ventas/types/nueva-venta";

const mocks = vi.hoisted(() => ({
  validateSaleBeforeSubmit: vi.fn(),
  calculatePrepagoDestinos: vi.fn(),
  clearCartDraft: vi.fn(),
  enqueueSaleToOutbox: vi.fn(),
  buildSalePayload: vi.fn(),
  blockOffline: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock("@/features/ventas/utils/saleValidation", () => ({
  validateSaleBeforeSubmit: mocks.validateSaleBeforeSubmit,
  calculatePrepagoDestinos: mocks.calculatePrepagoDestinos,
  clearCartDraft: mocks.clearCartDraft,
  enqueueSaleToOutbox: mocks.enqueueSaleToOutbox,
}));

vi.mock("@/features/ventas/utils/salePayload", () => ({
  buildSalePayload: mocks.buildSalePayload,
}));

vi.mock("@/utils/offlineGuard", () => ({
  blockOffline: mocks.blockOffline,
}));

vi.mock("@/hooks/utils/cartUtils", () => ({
  showToast: mocks.showToast,
}));

vi.mock("@/utils/logger", () => ({
  default: { captureException: vi.fn() },
}));

const totals = {
  subtotal: 10000,
  tip: 1000,
  total: 11000,
  recargoAcompanamiento: 0,
};

function renderSaleCheckout(
  stateOverrides: Partial<VentaState> = {},
  servicioId?: string,
) {
  const refreshVentas = vi.fn();
  const navigate = vi.fn();
  const getSaleTiers = vi.fn(async () => []);
  const initialState = {
    ...initialVentaState,
    cajaAbierta: true,
    cart: [{ id: "p1", quantity: 1, precio: 10000 }],
    metodoPago: "efectivo" as const,
    ...stateOverrides,
  };

  const hook = renderHook(() => {
    const [state, dispatch] = useReducer(ventaReducer, initialState);
    const checkout = useSaleCheckout({
      state,
      dispatch,
      servicioId,
      servicioListo: true,
      servicioAnfitrionas: [],
      servicioAnfitrionasIniciales: [],
      totals,
      hasCommissionItem: false,
      acompanamientoTope: 0,
      getSaleTiers,
      refreshVentas,
      navigate,
    });

    return { ...checkout, state };
  });

  return { ...hook, refreshVentas, navigate };
}

describe("useSaleCheckout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.validateSaleBeforeSubmit.mockResolvedValue(null);
    mocks.calculatePrepagoDestinos.mockReturnValue({ destinos: [], error: null });
    mocks.clearCartDraft.mockResolvedValue(undefined);
    mocks.enqueueSaleToOutbox.mockResolvedValue({ status: "aplicada" });
    mocks.buildSalePayload.mockReturnValue({ sale: true });
    mocks.blockOffline.mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("limpia el borrador y navega al servicio después de aplicar una venta", async () => {
    const { result, refreshVentas, navigate } = renderSaleCheckout({}, "service-1");

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mocks.buildSalePayload).toHaveBeenCalledWith(
      expect.objectContaining({ servicioId: "service-1" }),
    );
    expect(mocks.enqueueSaleToOutbox).toHaveBeenCalledWith(
      { sale: true },
      [{ id: "p1", quantity: 1, precio: 10000 }],
      totals,
    );
    expect(mocks.clearCartDraft).toHaveBeenCalledWith("service-1");
    expect(result.current.state.cart).toEqual([]);
    expect(refreshVentas).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith("servicios");
    expect(result.current.state.submitting).toBe(false);
  });

  it("mantiene el carrito y el borrador cuando el envío falla", async () => {
    mocks.enqueueSaleToOutbox.mockResolvedValue({
      status: "fallida",
      lastError: "network failed",
    });
    const { result, refreshVentas, navigate } = renderSaleCheckout();

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mocks.clearCartDraft).not.toHaveBeenCalled();
    expect(result.current.state.cart).toHaveLength(1);
    expect(refreshVentas).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(result.current.state.submitting).toBe(false);
  });

  it("limpia el carrito offline y vuelve a ventas", async () => {
    mocks.enqueueSaleToOutbox.mockResolvedValue({ status: "pendiente" });
    const { result, refreshVentas, navigate } = renderSaleCheckout({}, "service-1");

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mocks.clearCartDraft).toHaveBeenCalledWith("service-1");
    expect(result.current.state.cart).toEqual([]);
    expect(refreshVentas).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith("ventas");
    expect(mocks.showToast).toHaveBeenCalledWith(
      "Venta guardada en el dispositivo",
      "Se enviará automáticamente cuando vuelva la conexión",
      "info",
    );
  });
});