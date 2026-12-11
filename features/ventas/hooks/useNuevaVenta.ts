import { recargoAcompanamientoDeProducto } from "@/hooks/utils/recargoAcompanamiento";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  clientesService,
  serviciosService,
} from "@/services";
import { useConfigValue } from "@/hooks/useConfigValue";
import {
  calcularPropina,
  calcularTotalVenta,
} from "@lasmunecasderamon/sale-totals";
import { useSalesActions } from "@/context/SalesContext";
import {
  showToast,
  isChampagneProduct,
  setSaleServiceLevels,
} from "@/hooks/utils/cartUtils";
import logger from "@/utils/logger";
import { parseServiceSnapshot } from "@/hooks/utils/apiData";
import { useVentaSearch } from "@/hooks/useVentaSearch";
import { useVentaTiers } from "@/features/ventas/hooks/useVentaTiers";
import { useSaleCatalog } from "@/features/ventas/hooks/useSaleCatalog";
import { useSaleCart } from "@/features/ventas/hooks/useSaleCart";
import { useSaleCheckout } from "@/features/ventas/hooks/useSaleCheckout";
import {
  ventaReducer,
  initialVentaState,
} from "@/features/ventas/utils/nuevaVentaReducer";

export function useNuevaVenta() {
  const router = useRouter();
  const params = useLocalSearchParams<{ servicio_id?: string }>();
  const servicioId =
    typeof params.servicio_id === "string" ? params.servicio_id : undefined;
  const [servicioCargadoId, setServicioCargadoId] = useState("");
  const servicioListo = servicioCargadoId === servicioId;
  const [servicioNombre, setServicioNombre] = useState("");
  const [servicioAnfitrionasIniciales, setServicioAnfitrionasIniciales] =
    useState<string[]>([]);
  const [servicioAnfitrionas, setServicioAnfitrionas] = useState<string[]>([]);
  const { refreshVentas } = useSalesActions();
  const [state, dispatch] = useReducer(ventaReducer, initialVentaState);
  useEffect(() => {
    if (!servicioId) return;
    const controller = new AbortController();
    serviciosService
      .raw(encodeURIComponent(servicioId), controller.signal)
      .then((res) => {
        const snapshot = parseServiceSnapshot(res.data);
        if (
          !res.success ||
          !snapshot.success ||
          ![2, 3].includes(Number(snapshot.data.estado))
        )
          throw new Error("El servicio ya no está activo");
        const s = snapshot.data;
        const habitacionId = s.habitacion_id ?? "";
        dispatch({
          type: "SET_SELECTED_HABITACION",
          payload: {
            id: habitacionId,
            id_habitacion: habitacionId,
            nombre: String(s.habitacion_nombre || s.habitacion_numero || "Habitación"),
            precio: 0,
            tiempo: 0,
            estado: 2,
          },
        });
        if (s.cliente_id)
          dispatch({
            type: "SET_SELECTED_CLIENTE",
            payload: {
              id: s.cliente_id,
              id_cliente: s.cliente_id,
              nombre: s.cliente_nombre || "Cliente del servicio",
              saldo: 0,
              deuda: 0,
            },
          });
        setServicioNombre(
          String(s.habitacion_nombre || s.habitacion_numero || "Habitación"),
        );
        const ids = [
          ...new Set<string>(
            String(s.anfitrionas_ids || "")
              .split(",")
              .map((id) => id.trim())
              .filter(Boolean),
          ),
        ];
        setServicioAnfitrionasIniciales(ids);
        setServicioAnfitrionas(ids);
        setServicioCargadoId(servicioId);
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          showToast("Servicio", err.message || "No se pudo cargar el servicio");
      });
    return () => controller.abort();
  }, [servicioId]);
  const {
    cajaAbierta,
    cart,
    selectedCliente,
    selectedSegundoCliente,
    selectedHabitacion,
    metodoPago,
    pagosMixtos,
    enableTip,
    selectedTime,
    loadingAmount,
    loadingTargetClient,
    loadMetodoPago,
  } = state;

  const propinaPct = Number(
    useConfigValue("facturacion", "propina_venta", "10"),
  );
  const simpleHasta = Number(
    useConfigValue("comisiones", "umbral_simple_hasta", "10000"),
  );
  const anfitrionaDesde = Number(
    useConfigValue("comisiones", "umbral_anfitriona_desde", "20000"),
  );
  const habitacionDesde = Number(
    useConfigValue("comisiones", "umbral_habitacion_desde", "30000"),
  );

const acompanamientoTope = Number(
    useConfigValue("comisiones", "tope_precio_acompañamiento", "0"),
  );

  useEffect(() => {
    setSaleServiceLevels({
      simpleHasta,
      hostessDesde: anfitrionaDesde,
      habitacionDesde,
    });
  }, [simpleHasta, anfitrionaDesde, habitacionDesde]);

  const totals = useMemo(() => {
    const subtotal = cart.reduce(
      (acc, item) =>
        acc + (item.precio || item.price || 0) * (item.quantity || 1),
      0,
    );

const recargoAcompanamiento = cart.reduce(
      (acc, item) =>
        acc +
        recargoAcompanamientoDeProducto(item, acompanamientoTope) *
          Number(item.quantity || 1),
      0,
    );
    const subtotalConRecargo = subtotal + recargoAcompanamiento;
    const tip = calcularPropina(subtotalConRecargo, propinaPct, enableTip);
    const total = calcularTotalVenta({
      subtotal: subtotalConRecargo,
      propina: tip,
    });
    return { subtotal: subtotalConRecargo, tip, total, recargoAcompanamiento };
  }, [cart, enableTip, propinaPct, acompanamientoTope]);

  const hasCommissionItem = useMemo(() => {
    return (
      !servicioId &&
      cart.some((item) => {
        const price = Number(item.precio ?? item.price ?? 0);
        return (
          isChampagneProduct(item) ||
          (price >= habitacionDesde && price >= anfitrionaDesde)
        );
      })
    );
  }, [cart, habitacionDesde, anfitrionaDesde, servicioId]);

  const {
    fromCache,
    fetchInitialData,
    onRefresh,
    refreshCajaStatus,
  } = useSaleCatalog(dispatch);
  const { getSaleTiers } = useVentaTiers();
  const {
    handleOpenCategory,
    addProductToCart,
    handleSetSaleChoice,
    handlePressAddProduct,
    saleChoices,
    removeFromCart,
    updateQuantity,
    handleToggleHostess,
  } = useSaleCart({
    state,
    dispatch,
    servicioId,
    servicioAnfitrionas,
    setServicioAnfitrionas,
    getSaleTiers,
  });
  const navigateToSale = useCallback(
    (destination: "servicios" | "ventas") => {
      router.replace(
        destination === "servicios" ? "/cajero/servicios" : "/cajero/ventas",
      );
    },
    [router],
  );
  const { handleSubmit } = useSaleCheckout({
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
    navigate: navigateToSale,
  });

  const handleLoadPrepago = useCallback(async () => {
    if (
      !loadingTargetClient ||
      !loadingAmount ||
      isNaN(Number(loadingAmount)) ||
      Number(loadingAmount) <= 0
    ) {
      showToast("Error", "Ingrese un monto válido");
      return;
    }

    dispatch({ type: "SET_LOAD_SUBMITTING", payload: true });
    try {
      const res = await clientesService.prepago({
        cliente_id: String(
          loadingTargetClient.id_cliente || loadingTargetClient.id,
        ),
        monto: Number(loadingAmount),
        tipo: "CARGA",
        metodo_pago: loadMetodoPago,
        motivo: "Carga de saldo prepago (App)",
      });

      if (res.success) {
        showToast("Éxito", "Saldo cargado correctamente", "success");
        dispatch({ type: "SET_LOAD_MODAL", visible: false });
        fetchInitialData(true);
        if (
          selectedCliente &&
          String(selectedCliente.id_cliente || selectedCliente.id) ===
            String(loadingTargetClient.id_cliente || loadingTargetClient.id)
        ) {
          dispatch({
            type: "SET_SELECTED_CLIENTE",
            payload: {
              ...selectedCliente,
              saldo: Number(selectedCliente.saldo || 0) + Number(loadingAmount),
            },
          });
        }
      } else {
        showToast("Error", res.message || "Error al cargar saldo");
      }
    } catch (error) {
      logger.captureException(error, { context: "NuevaVenta:submitVenta" });
      showToast("Error", "Error de conexión");
    } finally {
      dispatch({ type: "SET_LOAD_SUBMITTING", payload: false });
    }
  }, [
    loadingTargetClient,
    loadingAmount,
    loadMetodoPago,
    selectedCliente,
    fetchInitialData,
  ]);

  const {
    searchProducto,
    setSearchProducto,
    searchResults,
    searchLoading,
    handleSearchNow,
    handleClearSearch,
  } = useVentaSearch();

  return {
    servicioId,
    servicioNombre,
    servicioAnfitrionas: [
      ...new Set([...servicioAnfitrionasIniciales, ...servicioAnfitrionas]),
    ],
    state,
    dispatch,
    totals,
    hasCommissionItem,
    fromCache,
    isTablet: false,
    fetchInitialData,
    onRefresh,
    refreshCajaStatus,
    handleLoadPrepago,
    handleOpenCategory,
    handlePressAddProduct,
    addProductToCart,
    handleSetSaleChoice,
    saleChoices,
    removeFromCart,
    updateQuantity,
    handleSubmit,
    handleToggleHostess,
    searchProducto,
    setSearchProducto,
    searchResults,
    searchLoading,
    handleSearchNow,
    handleClearSearch,
  };
}