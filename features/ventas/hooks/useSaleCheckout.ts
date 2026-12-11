import { useCallback, type Dispatch } from "react";
import {
  calculatePrepagoDestinos,
  clearCartDraft,
  enqueueSaleToOutbox,
  validateSaleBeforeSubmit,
} from "@/features/ventas/utils/saleValidation";
import { buildSalePayload } from "@/features/ventas/utils/salePayload";
import { blockOffline } from "@/utils/offlineGuard";
import { showToast } from "@/hooks/utils/cartUtils";
import logger from "@/utils/logger";
import type { SaleTier } from "@/features/ventas/types/saleTier";
import type { VentaAction, VentaState } from "@/features/ventas/types/nueva-venta";

type SaleDestination = "servicios" | "ventas";

type UseSaleCheckoutOptions = {
  state: VentaState;
  dispatch: Dispatch<VentaAction>;
  servicioId?: string;
  servicioListo: boolean;
  servicioAnfitrionas: string[];
  servicioAnfitrionasIniciales: string[];
  totals: {
    subtotal: number;
    tip: number;
    total: number;
    recargoAcompanamiento: number;
  };
  hasCommissionItem: boolean;
  acompanamientoTope: number;
  getSaleTiers: (productId: string) => Promise<SaleTier[]>;
  refreshVentas: () => void;
  navigate: (destination: SaleDestination) => void;
};

export function useSaleCheckout({
  state,
  dispatch,
  servicioId,
  servicioListo,
  servicioAnfitrionas,
  servicioAnfitrionasIniciales,
  totals,
  hasCommissionItem,
  acompanamientoTope,
  getSaleTiers,
  refreshVentas,
  navigate,
}: UseSaleCheckoutOptions) {
  const {
    cajaAbierta,
    cart,
    selectedCliente,
    selectedSegundoCliente,
    selectedHabitacion,
    metodoPago,
    pagosMixtos,
    selectedTime,
  } = state;

  const handleSubmit = useCallback(
    async (baucherFoto?: string | null) => {
      const error = await validateSaleBeforeSubmit({
        servicioId,
        servicioListo,
        cajaAbierta,
        cart,
        metodoPago,
        pagosMixtos,
        totals,
        selectedCliente,
        selectedSegundoCliente,
        baucherFoto,
        getSaleTiers,
      });
      if (error) {
        const title =
          error === "Caja cerrada"
            ? "Error"
            : error === "Carrito vacío"
              ? "Error"
              : error.includes("prepago")
                ? "Error"
                : error.includes("baucher")
                  ? "Falta el baucher"
                  : error.includes("acompañamiento")
                    ? "Falta acompañamiento"
                    : error.includes("champaña")
                      ? "Champaña sin configurar"
                      : "Error";
        return showToast(title, error);
      }

      if (metodoPago === "prepago" && !blockOffline("prepago")) return;

      let prepagoDestinos: { cliente_id: string; monto: number }[] = [];
      if (metodoPago === "prepago") {
        const result = calculatePrepagoDestinos(
          selectedCliente,
          selectedSegundoCliente,
          totals.total,
        );
        if (result.error) {
          return showToast("Saldo insuficiente", result.error);
        }
        prepagoDestinos = result.destinos;
      }

      dispatch({ type: "SET_SUBMITTING", payload: true });
      try {
        const payload = buildSalePayload({
          servicioId,
          servicioAnfitrionas:
            servicioId &&
            [...servicioAnfitrionas].sort().join(",") !==
              [...servicioAnfitrionasIniciales].sort().join(",")
              ? servicioAnfitrionas
              : undefined,
          cart,
          selectedCliente,
          selectedHabitacion,
          metodoPago,
          pagosMixtos,
          totals,
          selectedTime,
          hasCommissionItem,
          baucherFoto,
          prepagoDestinos,
          acompanamientoTope,
        });

        const result = await enqueueSaleToOutbox(payload, cart, totals);

        if (result.status !== "fallida") {
          await clearCartDraft(servicioId);
        }
        if (result.status === "aplicada") {
          dispatch({ type: "SET_CART", payload: [] });
          showToast("Éxito", "Venta realizada", "success");
          refreshVentas();
          navigate(servicioId ? "servicios" : "ventas");
          return;
        }

        if (result.status === "fallida") {
          showToast("Error", result.lastError || "Error al vender");
          return;
        }

        dispatch({ type: "SET_CART", payload: [] });
        showToast(
          "Venta guardada en el dispositivo",
          "Se enviará automáticamente cuando vuelva la conexión",
          "info",
        );
        refreshVentas();
        navigate("ventas");
      } catch (error) {
        logger.captureException(error, { context: "NuevaVenta:processVenta" });
        showToast("Error", "Error de conexión");
      } finally {
        dispatch({ type: "SET_SUBMITTING", payload: false });
      }
    },
    [
      acompanamientoTope,
      cajaAbierta,
      cart,
      dispatch,
      getSaleTiers,
      hasCommissionItem,
      metodoPago,
      navigate,
      pagosMixtos,
      refreshVentas,
      selectedCliente,
      selectedHabitacion,
      selectedSegundoCliente,
      selectedTime,
      servicioAnfitrionas,
      servicioAnfitrionasIniciales,
      servicioId,
      servicioListo,
      totals,
    ],
  );

  return { handleSubmit };
}