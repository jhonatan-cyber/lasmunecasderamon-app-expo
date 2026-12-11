import { act, renderHook } from "@testing-library/react";
import { useReducer, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { useSaleCart } from "@/features/ventas/hooks/useSaleCart";
import type { SaleTier } from "@/features/ventas/types/saleTier";
import {
  initialVentaState,
  ventaReducer,
} from "@/features/ventas/utils/nuevaVentaReducer";
import type { VentaState } from "@/features/ventas/types/nueva-venta";

const product = {
  id: "presentation-1",
  presentacion_id: "presentation-1",
  producto_id: "product-1",
  nombre: "Bebida",
  name: "Bebida",
  precio: 10000,
  price: 10000,
  comision: 0,
  commission: 0,
  stock_bar: 5,
  opciones_venta: [
    { tipo: "botella", precio: 10000, comision: 0, en_venta: true },
    { tipo: "shot", precio: 2500, comision: 0, en_venta: true },
  ],
};

type SaleCartTestOptions = {
  state?: Partial<VentaState>;
  servicioId?: string;
  servicioAnfitrionas?: string[];
  getSaleTiers?: (productId: string) => Promise<SaleTier[]>;
};

function useSaleCartForTest({
  state: stateOverrides = {},
  servicioId,
  servicioAnfitrionas: initialServicioAnfitrionas = [],
  getSaleTiers = async () => [],
}: SaleCartTestOptions = {}) {
  const [state, dispatch] = useReducer(ventaReducer, {
    ...initialVentaState,
    ...stateOverrides,
  });
  const [servicioAnfitrionas, setServicioAnfitrionas] = useState(
    initialServicioAnfitrionas,
  );
  const cartActions = useSaleCart({
    state,
    dispatch,
    servicioId,
    servicioAnfitrionas,
    setServicioAnfitrionas,
    getSaleTiers,
  });

  return { ...cartActions, state, servicioAnfitrionas };
}

describe("useSaleCart", () => {
  it("respeta el stock reservado al agregar una cantidad solicitada", async () => {
    const { result } = renderHook(() =>
      useSaleCartForTest({
        state: {
          cart: [{ ...product, quantity: 1, stock_bar: 2 }],
        },
      }),
    );

    await act(async () => {
      await result.current.handlePressAddProduct(
        { ...product, stock_bar: 2 },
        "botella",
        3,
      );
    });

    expect(result.current.state.cart).toHaveLength(1);
    expect(result.current.state.cart[0].quantity).toBe(2);
  });

  it("aplica la modalidad seleccionada antes de agregar el producto", async () => {
    const { result } = renderHook(() => useSaleCartForTest());

    act(() => {
      result.current.handleSetSaleChoice("presentation-1", "shot");
    });
    await act(async () => {
      await result.current.handlePressAddProduct(product);
    });

    expect(result.current.state.saleChoices["presentation-1"]).toBe("shot");
    expect(result.current.state.cart[0]).toMatchObject({
      tipo_venta: "shot",
      precio: 2500,
      quantity: 1,
    });
  });

  it("usa los tiers y asigna los nombres de anfitrionas al agregar", async () => {
    const getSaleTiers = vi.fn(async () => [
      { anfitrionas: 2, precio: 24000, comision: 5000 },
    ]);
    const { result } = renderHook(() =>
      useSaleCartForTest({
        state: {
          anfitrionas: [
            { id: "h1", id_usuario: "h1", nick: "Ana" },
            { id: "h2", id_usuario: "h2", nick: "Bea" },
          ],
          modalHostessSelections: {
            "presentation-1": ["h1", "h2"],
          },
        },
        getSaleTiers,
      }),
    );

    await act(async () => {
      await result.current.addProductToCart({
        ...product,
        comision: 1000,
        commission: 1000,
        max_anfitrionas: 2,
        quantity: 1,
      });
    });

    expect(getSaleTiers).toHaveBeenCalledWith("product-1");
    expect(result.current.state.cart[0]).toMatchObject({
      precio: 24000,
      comision: 5000,
      anfitrionas: ["h1", "h2"],
      hostessNames: "Ana, Bea",
    });
  });

  it("sincroniza anfitrionas de servicio al alternar la asignación del modal", () => {
    const { result } = renderHook(() =>
      useSaleCartForTest({
        state: {
          hostessSelectionTarget: {
            productId: "presentation-1",
            isChampagne: false,
            max: 2,
          },
          modalHostessSelections: {
            "presentation-1": ["h1"],
          },
        },
        servicioId: "service-1",
        servicioAnfitrionas: ["h1"],
      }),
    );

    act(() => {
      result.current.handleToggleHostess("h2");
    });

    expect(result.current.state.modalHostessSelections["presentation-1"]).toEqual([
      "h1",
      "h2",
    ]);
    expect(result.current.servicioAnfitrionas).toEqual(["h1", "h2"]);
  });
});