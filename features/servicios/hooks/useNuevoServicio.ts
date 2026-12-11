import {
  anfitrionasService,
  cajaService,
  clientesService,
  roomsService,
} from "@/services";
import type { PaymentMethod } from "@/types/payment";
import { generateCode } from "@/utils/saleForm";
import {
  initialServiceState,
  serviceReducer,
} from "@/features/servicios/utils/nuevoServicioReducer";
import { type ServicePayload } from "@/features/servicios/types/nuevo-servicio";
import {
  deduplicate,
  getCardSplit,
  getIvaDecimal,
  normalizeAnfitrionas,
  normalizeClients,
  normalizeRoom,
  showToast,
} from "@/hooks/utils/cartUtils";
import type { Habitacion } from "@lasmunecasderamon/types";
import { apiList, hayCajaAbierta } from "@/hooks/utils/apiData";
import logger from "@/utils/logger";
import { serviciosService } from "@/services/servicios";
import { calcularTotalesServicio } from "@/utils/servicioTotales";
import { blockOffline } from "@/utils/offlineGuard";
import { useDebouncedEventListeners } from "@/hooks/useDebouncedEventListener";
import { REALTIME_EVENT_NAMES } from "@/utils/realtime";
import { parseDateSafe } from "@/utils/timeUtils";
import { ServiceCreateSchema } from "@lasmunecasderamon/validations";
import { useRouter } from "expo-router";
import { adjuntarBaucher } from "@/utils/baucherPicker";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useState,
  useRef,
} from "react";

const toHabitacion = (room: Record<string, unknown>): Habitacion => ({
  ...normalizeRoom(room),
  status: Number(room.status ?? room.estado ?? 0),
  price: Number(room.price ?? room.precio ?? 0),
  time: Number(room.time ?? room.tiempo ?? 0),
});

export function useNuevoServicio() {
  const router = useRouter();
  const [includedProduct, setIncludedProduct] = useState({ roomId: "", id: "" });
  const serviceKey = useRef(generateCode());
  const submittingRef = useRef(false);
  const [state, dispatch] = useReducer(serviceReducer, initialServiceState);

  const {
    clientes,
    cajaAbierta,
    selectedHostesses,
    selectedClients,
    selectedHabitacion,
    precioServicio,
    metodoPago,
    metodoPagoAdicional,
    pagosMixtos,
    balanceAmount,
    baucherFoto,
  } = state;

  const hasAnfitrionaComision =
    selectedHabitacion && (selectedHabitacion.comision_anfitriona ?? 0) > 0;

  const includedRoomId = String(selectedHabitacion?.id_habitacion || selectedHabitacion?.id || '');
  const productoIncluido = includedProduct.roomId === includedRoomId ? includedProduct.id : '';
  const setProductoIncluido = (id: string) => setIncludedProduct({ roomId: includedRoomId, id });

  useEffect(() => {
    serviceKey.current = generateCode();
  }, [
    selectedHabitacion,
    selectedHostesses,
    selectedClients,
    productoIncluido,
    precioServicio,
    metodoPago,
    pagosMixtos,
  ]);

  const maxHostesses = hasAnfitrionaComision
    ? Math.min(3, 4 - selectedClients.length)
    : 10;
  const maxClients = hasAnfitrionaComision ? 4 - selectedHostesses.length : 4;

  const numericPrecioServicio =
    parseInt(precioServicio.replace(/\./g, "")) || 0;

  const totals = useMemo(() => {
    const resultado = calcularTotalesServicio({
      precioServicioUnidad: numericPrecioServicio,
      precioHabitacion: selectedHabitacion?.precio || 0,
      tiempoHabitacion: selectedHabitacion?.tiempo || 0,
      cantidadAnfitrionas: selectedHostesses.length,
      cantidadClientes: selectedClients.length,
      comisionHabitacion: selectedHabitacion?.comision_anfitriona ?? 0,
      metodoPago,
      ivaDecimal: getIvaDecimal(),
      politica: "directo",
    });

    return {
      subTotal: resultado.precioServicio,
      iva: resultado.iva,
      total: resultado.total,
      precioHabitacionActual: resultado.precioHabitacion,
      precioServicioActual: resultado.precioServicio,
      comisionPorAnfitriona: resultado.comisionPorAnfitriona,
    };
  }, [
    numericPrecioServicio,
    selectedHostesses.length,
    selectedClients.length,
    selectedHabitacion,
    metodoPago,
  ]);

  const desgloseTarjeta = useMemo(
    () => getCardSplit(totals.total),
    [totals.total],
  );

  const selectedClientData = useMemo(() => {
    if (selectedClients.length === 0) return null;
    return clientes.find(
      (c) => String(c.id_cliente || c.id) === String(selectedClients[0]),
    );
  }, [selectedClients, clientes]);

  const fetchInitialData = useCallback(async (signal?: AbortSignal) => {
    dispatch({ type: "SET_LOADING_INITIAL", payload: true });
    try {
      const [cajaRes, anfitrionasRes, roomsRes, clientsRes] = await Promise.all(
        [
          cajaService.status(signal),
          anfitrionasService.list(signal),
          roomsService.list(undefined, signal),
          clientesService.list(signal),
        ],
      );

      const cajaAbierta = cajaRes.success && hayCajaAbierta(cajaRes.data);

      dispatch({
        type: "SET_INITIAL_DATA",
        payload: {
          cajaAbierta,
          anfitrionas: deduplicate(
            normalizeAnfitrionas(anfitrionasRes),
            "id",
          ),
          habitaciones: deduplicate(
            (roomsRes.success ? apiList(roomsRes.data) : []).map(toHabitacion),
            "id_habitacion",
          ),
          clientes: deduplicate(normalizeClients(clientsRes), "id_cliente"),
        },
      });

      if (!cajaAbierta) {
        showToast(
          "Caja Cerrada",
          "Debes abrir una caja antes de crear servicios.",
          "error",
        );
      }
    } catch (error) {
      logger.fetchError(error, { context: "NuevoServicio:fetchInitialData" });
      showToast("Error", "No se pudo cargar la información necesaria.");
    } finally {
      dispatch({ type: "SET_LOADING_INITIAL", payload: false });
    }
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    fetchInitialData(ac.signal);
    return () => ac.abort();
  }, [fetchInitialData]);

  useDebouncedEventListeners(
    [
      REALTIME_EVENT_NAMES.refreshPersonal,
      REALTIME_EVENT_NAMES.refreshRooms,
      REALTIME_EVENT_NAMES.refreshClients,
    ],
    useCallback(() => {
      void (async () => {
        try {
          const [anfitrionasRes, roomsRes, clientsRes] = await Promise.all([
            anfitrionasService.list(),
            roomsService.list(),
            clientesService.list(),
          ]);
          const patch: Record<string, unknown> = {};

          if (anfitrionasRes.success) {
            patch.anfitrionas = deduplicate(normalizeAnfitrionas(anfitrionasRes), "id");
          }
          if (roomsRes.success) {
            patch.habitaciones = deduplicate(
              apiList(roomsRes.data).map(toHabitacion),
              "id_habitacion",
            );
          }
          if (clientsRes.success) {
            patch.clientes = deduplicate(normalizeClients(clientsRes), "id_cliente");
          }

          if (Object.keys(patch).length > 0) {
            dispatch({ type: "SET_INITIAL_DATA", payload: patch });
          }
        } catch (error) {
          logger.fetchError(error, { context: "NuevoServicio:refreshLive" });
        }
      })();
    }, []),
  );

  const toggleHostess = useCallback(
    (hostessId: string | number) => {
      const isSelected = selectedHostesses.some(
        (id) => String(id) === String(hostessId),
      );
      let next: (string | number)[];

      if (isSelected) {
        next = selectedHostesses.filter(
          (id) => String(id) !== String(hostessId),
        );
      } else {
        if (selectedHostesses.length >= maxHostesses) {
          showToast("Límite", `Máximo ${maxHostesses} anfitrionas`);
          return;
        }
        next = [...selectedHostesses, hostessId];
      }

      const uniqueNext = Array.from(new Set(next.map((id) => String(id)))).map(
        (idStr) => next.find((id) => String(id) === idStr),
      );

      dispatch({
        type: "SET_SELECTED_HOSTESSES",
        payload: uniqueNext.map((id) => String(id)) as (string | number)[],
      });
    },
    [selectedHostesses, maxHostesses],
  );

  const toggleClient = useCallback(
    (clientId: string | number) => {
      const isSelected = selectedClients.some(
        (id) => String(id) === String(clientId),
      );
      let next: (string | number)[];

      if (isSelected) {
        next = selectedClients.filter((id) => String(id) !== String(clientId));
      } else {
        if (selectedClients.length >= maxClients) {
          showToast("Límite", `Máximo ${maxHostesses} anfitrionas`);
          return;
        }
        next = [...selectedClients, clientId];
      }

      const uniqueNext = Array.from(new Set(next.map((id) => String(id)))).map(
        (idStr) => next.find((id) => String(id) === idStr),
      );

      dispatch({
        type: "SET_SELECTED_CLIENTS",
        payload: uniqueNext as (string | number)[],
      });

      if (uniqueNext.length === 0) {
        dispatch({ type: "SET_METODO_PAGO", payload: "efectivo" });
      }
    },
    [selectedClients, maxClients, maxHostesses],
  );

  const handleLoadBalance = useCallback(async () => {
    const clientId = selectedClients.length > 0 ? selectedClients[0] : null;
    if (!clientId || !balanceAmount) return;

    dispatch({ type: "SET_BALANCE_SUBMITTING", payload: true });
    try {
      const amount = parseInt(balanceAmount.replace(/\./g, ""));
      const res = await clientesService.prepago({
        cliente_id: clientId,
        monto: amount,
        tipo: "CARGA",
      });

      if (res.success) {
        showToast("Éxito", "Saldo cargado correctamente", "success");
        dispatch({
          type: "UPDATE_CLIENT_SALDO",
          payload: {
            id: clientId,
            saldo: Number(
              (res.data as Record<string, unknown> | null)?.nuevo_saldo ?? 0,
            ),
          },
        });
        dispatch({
          type: "SET_MODAL_VISIBLE",
          modal: "balance",
          visible: false,
        });
        dispatch({ type: "SET_BALANCE_AMOUNT", payload: "" });
      } else {
        showToast(
          "Error",
          res.message || "No se pudo cargar el saldo",
        );
      }
    } catch {
      showToast("Error", "Error al procesar la carga de saldo");
    } finally {
      dispatch({ type: "SET_BALANCE_SUBMITTING", payload: false });
    }
  }, [selectedClients, balanceAmount]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    if (hasAnfitrionaComision && !productoIncluido) {
      showToast(
        "Producto incluido",
        "Selecciona una unidad del bar para la habitación",
      );
      return;
    }
    if (!cajaAbierta) {
      showToast("Caja Cerrada", "Abre una caja primero.");
      return;
    }

if (!blockOffline("cuenta")) return;

    const esMixto = metodoPago === "mixto" || metodoPagoAdicional === "mixto";
    if (esMixto) {
      const sumaPagos = pagosMixtos.reduce((sum, p) => sum + p.monto, 0);
      if (Math.abs(sumaPagos - totals.total) > 1) {
        showToast(
          "Monto Incorrecto",
          `La suma de los pagos ($${sumaPagos.toLocaleString()}) debe ser igual al total ($${totals.total.toLocaleString()})`,
          "error",
        );
        return;
      }
      if (pagosMixtos.length < 2) {
        showToast(
          "Métodos Insuficientes",
          "Selecciona al menos 2 métodos de pago para el método mixto",
          "error",
        );
        return;
      }
    }

    if (
      metodoPago === "prepago" ||
      (metodoPago === "mixto" &&
        pagosMixtos.some((p) => p.metodo === "prepago"))
    ) {
      const saldo = Number(selectedClientData?.saldo || 0);
      if (metodoPago === "mixto") {
        const prepagoMonto =
          pagosMixtos.find((p) => p.metodo === "prepago")?.monto || 0;
        if (prepagoMonto > saldo) {
          showToast(
            "Saldo Insuficiente",
            "El monto de prepago no puede exceder el saldo del cliente",
            "error",
          );
          return;
        }
      } else if (saldo < totals.total && !metodoPagoAdicional) {
        showToast(
          "Saldo Insuficiente",
          "El saldo del cliente no cubre el total. Selecciona un método adicional.",
          "error",
        );
        return;
      }
    }

    if (!selectedHabitacion) {
      showToast("Falta Datos", "Selecciona una habitación.");
      return;
    }
    if (selectedHostesses.length === 0) {
      showToast("Falta Datos", "Selecciona al menos una anfitriona.");
      return;
    }

const necesitaBaucher = metodoPago === "transferencia" ||
      (metodoPago === "mixto" && pagosMixtos.some((p) => p.metodo === "transferencia"));
    if (necesitaBaucher && !baucherFoto) {
      showToast("Baucher requerido", "Adjunta la foto del baucher de la transferencia.");
      return;
    }

    submittingRef.current = true;
    dispatch({ type: "SET_SUBMITTING", payload: true });
    try {
      const payload: ServicePayload = {
        codigo: generateCode(),
        cliente_id:
          selectedClients.length > 0 ? String(selectedClients[0]) : null,
        clientes: selectedClients.map((id) => String(id)),
        habitacion_id: String(
          selectedHabitacion.id_habitacion || selectedHabitacion.id,
        ),
        producto_incluido_presentacion_id: hasAnfitrionaComision
          ? productoIncluido
          : null,
        precio_habitacion: totals.precioHabitacionActual,
        precio_servicio: numericPrecioServicio,
        iva: totals.iva,
        sub_total: hasAnfitrionaComision
          ? totals.precioHabitacionActual
          : totals.subTotal,
        total: totals.total,
        tiempo: selectedHabitacion.tiempo || 0,
        fecha_crea: parseDateSafe(new Date()).toISOString(),
        metodo_pago: metodoPago,
        usuarios: selectedHostesses.map((id) => String(id)),
        baucher_foto: necesitaBaucher ? (baucherFoto ?? undefined) : undefined,
      };

      if (esMixto) {
        payload.pagos_mixtos = pagosMixtos;
        const prepagoMonto =
          pagosMixtos.find((p) => p.metodo === "prepago")?.monto || 0;
        if (prepagoMonto > 0 && metodoPago !== "mixto") {
          payload.metodo_pago = "prepago";
          payload.monto_prepago = prepagoMonto;
        }
      } else if (
        metodoPago === "prepago" &&
        Number(selectedClientData?.saldo || 0) < totals.total
      ) {
        payload.metodo_pago_adicional = metodoPagoAdicional || undefined;
      }

      const validation = ServiceCreateSchema.safeParse(payload);
      if (!validation.success) {
        const msg =
          validation.error.issues[0]?.message || "Datos del servicio inválidos";
        showToast("Error de Validación", msg);
        dispatch({ type: "SET_SUBMITTING", payload: false });
        return;
      }

      const res = await serviciosService.create(
        validation.data,
        serviceKey.current,
      );

      if (res.success) {
        showToast("Éxito", "Servicio creado correctamente", "success");
        setTimeout(() => router.replace("/cajero/servicios"), 1500);
      } else {
        showToast(
          "Error",
          (res as any).message || "No se pudo crear el servicio",
        );
      }
    } catch (error) {
      logger.captureException(error, { context: "NuevoServicio:submit" });
      showToast("Error", "Ocurrió un error al procesar el servicio.");
    } finally {
      submittingRef.current = false;
      dispatch({ type: "SET_SUBMITTING", payload: false });
    }
  }, [
    cajaAbierta,
    selectedHabitacion,
    selectedHostesses,
    selectedClients,
    totals,
    numericPrecioServicio,
    metodoPago,
    metodoPagoAdicional,
    pagosMixtos,
    selectedClientData,
    hasAnfitrionaComision,
    productoIncluido,
    baucherFoto,
    router,
  ]);

  useEffect(() => {
    const selectedClient =
      selectedClients.length === 0
        ? null
        : clientes.find(
            (c) => String(c.id_cliente || c.id) === String(selectedClients[0]),
          );
    if (!selectedClient) return;
    const saldo = Number(selectedClient.saldo || 0);
    if (saldo >= totals.total && totals.total > 0) {
      dispatch({ type: "SET_METODO_PAGO", payload: "prepago" });
    } else if (saldo > 0 && saldo < totals.total) {
      dispatch({ type: "SET_METODO_PAGO", payload: "mixto" });
      dispatch({
        type: "SET_PAGOS_MIXTOS",
        payload: [
          {
            metodo: "prepago" as PaymentMethod,
            monto: saldo,
            display: saldo > 0 ? saldo.toLocaleString("es-CL") : "",
          },
        ],
      });
    }
  }, [clientes, selectedClients, totals.total]);

  const handleMetodoPagoChange = useCallback(
    (val: PaymentMethod) => {
      dispatch({ type: "SET_METODO_PAGO", payload: val });
      if (val !== "prepago") {
        dispatch({ type: "SET_METODO_PAGO_ADICIONAL", payload: "" });
        dispatch({ type: "SET_PAGOS_MIXTOS", payload: [] });
      }
      if (val === "mixto") {
        const saldo = Number(selectedClientData?.saldo || 0);
        dispatch({
          type: "SET_PAGOS_MIXTOS",
          payload:
            saldo > 0
              ? [
                  {
                    metodo: "prepago" as PaymentMethod,
                    monto: saldo,
                    display: saldo.toLocaleString("es-CL"),
                  },
                ]
              : [],
        });
      }
    },
    [selectedClientData],
  );

  const handleAttachBaucher = useCallback(async () => {
    const dataUrl = await adjuntarBaucher("NuevoServicio:takeBaucherPhoto");
    if (dataUrl) {
      dispatch({ type: "SET_BAUCHER_FOTO", payload: dataUrl });
    }
  }, []);

  const handleRemoveBaucher = useCallback(() => {
    dispatch({ type: "SET_BAUCHER_FOTO", payload: null });
  }, []);

  return {
    productoIncluido,
    setProductoIncluido,
    state,
    dispatch,

    hasAnfitrionaComision,
    maxHostesses,
    maxClients,
    numericPrecioServicio,
    totals,
    desgloseTarjeta,
    selectedClientData,
    baucherFoto,

    toggleHostess,
    toggleClient,
    handleLoadBalance,
    handleSubmit,
    handleMetodoPagoChange,
    handleAttachBaucher,
    handleRemoveBaucher,
  };
}
