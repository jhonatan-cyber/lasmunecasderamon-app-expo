import { useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { eventBus } from "@/utils/eventBus";
import { showToast as showToastLazy } from '@/utils/toast-lazy';
import { ventasService } from "@/services";
import {
  getMirror,
  MIRROR_KEYS,
  MIRROR_MAX_AGE_MS,
  OfflineCacheMissError,
} from "@/services/mirror";
import { blockOffline } from "@/utils/offlineGuard";
import { useConnectivity } from "@/hooks/useConnectivity";
import {
  extractVentasPayload,
  getVentaId as resolveVentaId,
} from "@/features/ventas/utils/ventasList";
import { fetchVentaDetailWithMirror } from "@/features/ventas/utils/ventaDetailMirror";
import {
  initialVentasState,
  ventasReducer,
  type VentaResumen,
  type AlertConfig,
} from "@/types/ventas";
import { useTimerActions } from "@/context/TimerContext";
import { REALTIME_EVENT_NAMES } from "@/utils/realtime";
import logger from "@/utils/logger";
import { useStableCallback } from "@/hooks/useStableCallback";
import { useCajaAbiertaStore } from "@/store/cajaAbiertaStore";
import { formatAmountInput, parseNumericAmount } from "@/utils/saleForm";

const initialVentasLoadedRef = { current: false };

export const useVentasScreen = () => {
  const { refreshTimers } = useTimerActions();
  const { isOffline } = useConnectivity();
  const cajaInfo = useCajaAbiertaStore((state) => state.cajaInfo);
  const currentCajaId = cajaInfo?.id_caja ?? null;
  const previousCajaIdRef = useRef(currentCajaId);
  const params = useLocalSearchParams();

  const [fromCache, setFromCache] = useState(false);
  const initialTab: "historial" | "proceso" =
    (params.tab as any) === "proceso" ? "proceso" : "historial";
  const [state, dispatch] = useReducer(ventasReducer, initialVentasState, () => ({
    ...initialVentasState,
    loading: !initialVentasLoadedRef.current,
    activeTab: initialTab,
  }));
  const dataRef = useRef<string>("");

  const showToast = useCallback(
    (title: string, message: string, type: "success" | "error" = "error") => {
      showToastLazy({
        type,
        text1: title,
        text2: message,
        visibilityTime: 4000,
      });
    },
    [],
  );

  const fetchVentas = useCallback(async (isManual = false, signal?: AbortSignal) => {
    try {
      if (!isManual && !initialVentasLoadedRef.current)
        dispatch({ type: "SET_LOADING", payload: true });
      if (isManual) dispatch({ type: "SET_LOADING_SALES", payload: true });
      if (!currentCajaId) {
        setFromCache(false);
        dataRef.current = JSON.stringify({ sales: [], resumen: null });
        dispatch({ type: "SET_VENTAS", payload: [] });
        dispatch({ type: "SET_RESUMEN", payload: null });
        return;
      }

      const timestamp = Date.now();
      const cajaId = String(currentCajaId);
      const params = new URLSearchParams({ caja_id: cajaId, _t: String(timestamp) });

const [salesResult, resumenResult] = await Promise.all([
        getMirror().readThroughDetailed(
          `${MIRROR_KEYS.salesList}.${cajaId}`,
          () => ventasService.list(`limit=50&${params.toString()}`, signal),
          { maxAgeMs: MIRROR_MAX_AGE_MS.dinero },
        ),
        getMirror()
          .readThroughDetailed(
            `${MIRROR_KEYS.salesSummary}.${cajaId}`,
            () => ventasService.resumen(params.toString(), signal),
            { maxAgeMs: MIRROR_MAX_AGE_MS.dinero },
          )
          .catch(() => null),
      ]);
      if (signal?.aborted) return;

      setFromCache(salesResult.fromCache || Boolean(resumenResult?.fromCache));

      const resSales = salesResult.data;
      const resResumen = resumenResult?.data ?? { success: false, data: null };

      const salesPayload = extractVentasPayload(resSales.data);
      const newData = { sales: salesPayload, resumen: resResumen.data };
      const serialized = JSON.stringify(newData);
      const hasChanges = dataRef.current !== serialized;
      dataRef.current = serialized;

      if (resSales.success) {
        dispatch({ type: "SET_VENTAS", payload: salesPayload });
      }
      if (resResumen.success) {
        dispatch({ type: "SET_RESUMEN", payload: resResumen.data as VentaResumen | null });
      }

      if (isManual) {
        showToastLazy({
          type: hasChanges ? "success" : "info",
          text1: hasChanges ? "Éxito" : "Información",
          text2: hasChanges ? "Datos actualizados" : "Sin cambios en los datos",
          visibilityTime: 3000,
        });
      }
      dispatch({ type: "SET_ALERT_CONFIG", payload: { visible: false, title: "", message: "", type: "info", showCancel: true } });
    } catch (error) {
      if (signal?.aborted) return;
      logger.fetchError(error, { context: "Ventas:fetchData" });
      if (isManual) {
        showToastLazy({
          type: "error",
          text1: "Error",
          text2: "No se pudo actualizar",
          visibilityTime: 3000,
        });
      }
    } finally {
      if (!signal?.aborted) {
        initialVentasLoadedRef.current = true;
        dispatch({ type: "SET_LOADING", payload: false });
        dispatch({ type: "SET_LOADING_SALES", payload: false });
        dispatch({ type: "SET_REFRESHING", payload: false });
      }
    }
  }, [currentCajaId]);

  useEffect(() => {
    if (previousCajaIdRef.current === currentCajaId) return;
    previousCajaIdRef.current = currentCajaId;
    dataRef.current = "";
    setFromCache(false);
    dispatch({ type: "SET_VENTAS", payload: [] });
    dispatch({ type: "SET_RESUMEN", payload: null });
  }, [currentCajaId]);

  useFocusEffect(
    useCallback(() => {
      const ac = new AbortController();
      fetchVentas(false, ac.signal);
      refreshTimers();
      return () => {
        ac.abort();
      };
    }, [fetchVentas, refreshTimers]),
  );

  useEffect(() => {
    const subscription = eventBus.addListener(
      REALTIME_EVENT_NAMES.refreshSales,
      (data?: any) => {
        logger.debug("[VentasScreen] refresh_sales received", data);
        fetchVentas();
        refreshTimers();
      },
    );
    return () => subscription.remove();
  }, [fetchVentas, refreshTimers]);

  const onRefresh = useCallback(() => {
    dispatch({ type: "SET_REFRESHING", payload: true });
    fetchVentas(true);
    refreshTimers();
  }, [fetchVentas, refreshTimers]);

  const getVentaId = useCallback(
    (venta: any) => resolveVentaId(venta),
    [],
  );

const formatMontoInput = formatAmountInput;
  const parseMontoInput = parseNumericAmount;

  const handleOpenActionSheet = useCallback((venta: any) => {
    dispatch({ type: "SET_ACTIVE_VENTA", payload: venta });
    dispatch({ type: "SET_ACTION_SHEET_VISIBLE", payload: true });
  }, []);

  const openAnulacionModal = useCallback(() => {
    if (!state.activeVenta) return;
    dispatch({ type: "SET_ACTION_SHEET_VISIBLE", payload: false });
    dispatch({ type: "SET_MOTIVO_ANULACION", payload: "" });
    dispatch({
      type: "SET_MONTO_ANULACION",
      payload: formatMontoInput(
        String(Math.round(Number(state.activeVenta.total || 0))),
      ),
    });
    dispatch({ type: "SET_ANULACION_MODAL_VISIBLE", payload: true });
  }, [state.activeVenta]);

  const closeAnulacionModal = useCallback(() => {
    if (state.anulandoVenta) return;
    dispatch({ type: "RESET_ANULACION" });
  }, [state.anulandoVenta]);

  const handleVerDetalles = useCallback(
    async (id: number | string) => {
      dispatch({ type: "SET_ACTION_SHEET_VISIBLE", payload: false });
      dispatch({ type: "SET_LOADING_DETAIL", payload: true });
      dispatch({ type: "SET_MODAL_VISIBLE", payload: true });
      try {

const detail = await fetchVentaDetailWithMirror(id);
        dispatch({ type: "SET_SELECTED_VENTA", payload: detail });
      } catch (error: any) {
        showToast(
          "Error",
          error instanceof OfflineCacheMissError
            ? "Sin conexión y sin detalle guardado de esta venta."
            : error?.message || "Error al cargar detalles",
        );
        dispatch({ type: "SET_MODAL_VISIBLE", payload: false });
      } finally {
        dispatch({ type: "SET_LOADING_DETAIL", payload: false });
      }
    },
    [showToast],
  );

  const handleFinalizarVenta = useCallback(
    (venta: any) => {

      if (!blockOffline("temporizador", () => !isOffline)) return;

      const alertConfig: AlertConfig = {
        visible: true,
        title: "Finalizar Venta",
        message:
          "¿Estás seguro de que deseas finalizar esta venta? Esto liberará la habitación y detendrá el temporizador.",
        type: "danger",
        onConfirm: async () => {
          try {
            const ventaId = getVentaId(venta);
            const res = await ventasService.actualizarEstado(ventaId, 1);

            if (res.success || (res && !res.error)) {
              dispatch({ type: "ALERT_DISMISS" });
              showToastLazy({
                type: "success",
                text1: "Venta Finalizada",
                text2: "La venta ha finalizado con éxito.",
              });
              fetchVentas();
              refreshTimers();
            } else {
              dispatch({ type: "ALERT_DISMISS" });
              showToast(
                "Error",
                res.message || res.error || "No se pudo finalizar la venta",
              );
            }
          } catch {
            dispatch({ type: "ALERT_DISMISS" });
            showToast(
              "Error",
              "Error al procesar la finalización de la venta",
            );
          }
        },
      };
      dispatch({ type: "SET_ALERT_CONFIG", payload: alertConfig });
    },
    [fetchVentas, getVentaId, refreshTimers, showToast, isOffline],
  );

  const handleAnularVenta = useCallback(async () => {
    if (!state.activeVenta) return;
    if (!blockOffline("anulacion", () => !isOffline)) return;
    const ventaId = getVentaId(state.activeVenta);
    const monto = parseMontoInput(state.montoAnulacion);
    const motivo = state.motivoAnulacion.trim();

    if (!ventaId) {
      showToast("Error", "No se pudo identificar la venta.");
      return;
    }

    if (!monto || monto <= 0) {
      showToast("Error", "Debes ingresar un monto mayor a 0.");
      return;
    }

    if (monto > Number(state.activeVenta.total || 0)) {
      showToast(
        "Error",
        "El monto no puede ser mayor al total de la venta.",
      );
      return;
    }

    if (!motivo) {
      showToast("Error", "Debes ingresar el motivo de la anulación.");
      return;
    }

    try {
      dispatch({ type: "SET_ANULANDO_VENTA", payload: true });
      const res = await ventasService.cancelar({ ventaId, motivo, monto });
      if (res.success || !res.error) {
        dispatch({ type: "RESET_ANULACION" });
        showToast(
          "Solicitud Enviada",
          "La anulación ha sido solicitada al administrador por WhatsApp.",
          "success",
        );
        fetchVentas();
      } else {
        showToast(
          "Error",
          res.message || res.error || "No se pudo solicitar la anulación",
        );
      }
    } catch {
      showToast("Error", "Error al procesar la solicitud de anulación");
    } finally {
      dispatch({ type: "SET_ANULANDO_VENTA", payload: false });
    }
  }, [
    state.activeVenta,
    state.montoAnulacion,
    state.motivoAnulacion,
    fetchVentas,
    getVentaId,
    showToast,
    isOffline,
  ]);

  const setActiveTab = useStableCallback((tab: "historial" | "proceso") =>
    dispatch({ type: "SET_ACTIVE_TAB", payload: tab }),
  );
  const setActionSheetVisible = useStableCallback((visible: boolean) =>
    dispatch({ type: "SET_ACTION_SHEET_VISIBLE", payload: visible }),
  );
  const setModalVisible = useStableCallback((visible: boolean) =>
    dispatch({ type: "SET_MODAL_VISIBLE", payload: visible }),
  );
  const setSelectedVenta = useStableCallback((venta: any | null) =>
    dispatch({ type: "SET_SELECTED_VENTA", payload: venta }),
  );
  const setAnulacionModalVisible = useStableCallback((visible: boolean) =>
    dispatch({ type: "SET_ANULACION_MODAL_VISIBLE", payload: visible }),
  );
  const setMotivoAnulacion = useStableCallback((motivo: string) =>
    dispatch({ type: "SET_MOTIVO_ANULACION", payload: motivo }),
  );
  const setMontoAnulacion = useStableCallback((monto: string) =>
    dispatch({ type: "SET_MONTO_ANULACION", payload: monto }),
  );
  const setAlertConfig = useStableCallback(
    (config: AlertConfig | ((prev: AlertConfig) => AlertConfig)) =>
      dispatch({
        type: "SET_ALERT_CONFIG",
        payload: typeof config === "function" ? config(state.alertConfig) : config,
      }),
  );
  const setRefreshing = useStableCallback((refreshing: boolean) =>
    dispatch({ type: "SET_REFRESHING", payload: refreshing }),
  );

  return {
    loading: state.loading,
    refreshing: state.refreshing,
    isOffline,
    fromCache,
    ventas: state.ventas,
    ventasList: React.useMemo(() => {
      const all = Array.isArray(state.ventas) ? state.ventas : [];

      if (currentCajaId) {
        return all.filter((v) => String(v.caja_id || '') === String(currentCajaId));
      }
      return [];
    }, [state.ventas, currentCajaId]),
    resumen: state.resumen,
    loadingSales: state.loadingSales,
    selectedVenta: state.selectedVenta,
    loadingDetail: state.loadingDetail,
    modalVisible: state.modalVisible,
    actionSheetVisible: state.actionSheetVisible,
    activeVenta: state.activeVenta,
    anulacionModalVisible: state.anulacionModalVisible,
    motivoAnulacion: state.motivoAnulacion,
    montoAnulacion: state.montoAnulacion,
    anulandoVenta: state.anulandoVenta,
    activeTab: state.activeTab,
    alertConfig: state.alertConfig,
    onRefresh,
    setActiveTab,
    setActionSheetVisible,
    setModalVisible,
    setSelectedVenta,
    setAnulacionModalVisible,
    setMotivoAnulacion,
    setMontoAnulacion,
    setAlertConfig,
    setRefreshing,
    handleOpenActionSheet,
    handleVerDetalles,
    handleFinalizarVenta,
    handleAnularVenta,
    openAnulacionModal,
    closeAnulacionModal,
    getVentaId,
    formatMontoInput,
    parseMontoInput,
    refreshVentas: fetchVentas,
  };
};
