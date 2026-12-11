import { useCallback, useEffect, useRef, type Dispatch, type MutableRefObject } from "react";
import { useFocusEffect } from "expo-router";
import { servicioATimer, serviciosService } from "@/services/servicios";
import { useCajaAbiertaStore } from "@/store/cajaAbiertaStore";
import { eventBus } from "@/utils/eventBus";
import logger from "@/utils/logger";
import { showToast as showToastLazy } from "@/utils/toast-lazy";
import type { ServiciosScreenAction } from "@/features/servicios/utils/serviciosScreenState";

const SERVICIOS_POR_PAGINA = 100;

type UseServiciosFinalizadosOptions = {
  activeTab: "activos" | "finalizados";
  cajaIdActual: string | number | null;
  dispatch: Dispatch<ServiciosScreenAction>;
  esCajero: boolean;
  finalizadosPage: number;
  hasMoreFinalizados: boolean;
  isFocused: MutableRefObject<boolean>;
  loadingFinalizados: boolean;
  loadingMoreFinalizados: boolean;
  refreshTimers: () => Promise<void>;
  refrescarCaja: () => Promise<boolean>;
};

export function useServiciosFinalizados({
  activeTab,
  cajaIdActual,
  dispatch,
  esCajero,
  finalizadosPage,
  hasMoreFinalizados,
  isFocused,
  loadingFinalizados,
  loadingMoreFinalizados,
  refreshTimers,
  refrescarCaja,
}: UseServiciosFinalizadosOptions) {
  const cajaIdPrevio = useRef(cajaIdActual);

  const cargarPaginaFinalizados = useCallback(
    async (page: number, isManual = false) => {
      const primera = page <= 1;
      dispatch({
        type: primera
          ? "SET_LOADING_FINALIZADOS"
          : "SET_LOADING_MORE_FINALIZADOS",
        payload: true,
      });
      try {
        let cajaId: string | number | null = null;
        if (esCajero) {
          await refrescarCaja();
          cajaId = useCajaAbiertaStore.getState().cajaInfo?.id_caja ?? null;
          if (!cajaId) {
            dispatch({
              type: "SET_FINALIZADOS_PAGE",
              payload: { items: [], page: 1, hasMore: false },
            });
            return;
          }
        }
        const res = await serviciosService.listar({
          all: true,
          limit: SERVICIOS_POR_PAGINA,
          page,
          ...(cajaId ? { caja_id: String(cajaId) } : {}),
        });
        if (!res.success) {
          if (isManual) {
            showToastLazy({
              type: "error",
              text1: "Error",
              text2: res.message,
            });
          }
          return;
        }

        dispatch({
          type: "SET_FINALIZADOS_PAGE",
          payload: {
            items: res.items.map(servicioATimer),
            page,
            hasMore: page * SERVICIOS_POR_PAGINA < res.total,
          },
        });
        if (isManual) showToastLazy({ type: "success", text1: "Actualizado" });
      } catch (error) {
        logger.captureException(error, { context: "Servicios:fetchData" });
      } finally {
        dispatch({ type: "SET_LOADING_FINALIZADOS", payload: false });
        dispatch({ type: "SET_LOADING_MORE_FINALIZADOS", payload: false });
      }
    },
    [dispatch, esCajero, refrescarCaja],
  );

  const fetchFinalizados = useCallback(
    (isManual = false) => cargarPaginaFinalizados(1, isManual),
    [cargarPaginaFinalizados],
  );

  const cargarMasFinalizados = useCallback(() => {
    if (!hasMoreFinalizados || loadingFinalizados || loadingMoreFinalizados)
      return;
    void cargarPaginaFinalizados(finalizadosPage + 1);
  }, [
    hasMoreFinalizados,
    loadingFinalizados,
    loadingMoreFinalizados,
    finalizadosPage,
    cargarPaginaFinalizados,
  ]);

  useEffect(() => {
    const anterior = cajaIdPrevio.current;
    cajaIdPrevio.current = cajaIdActual;
    if (anterior === cajaIdActual) return;
    if (!esCajero || activeTab !== "finalizados" || !isFocused.current) return;
    fetchFinalizados();
  }, [cajaIdActual, esCajero, activeTab, fetchFinalizados, isFocused]);

  useFocusEffect(
    useCallback(() => {
      isFocused.current = true;
      if (activeTab === "finalizados") {
        fetchFinalizados();
      } else {
        dispatch({ type: "SET_LOADING_ACTIVOS", payload: true });
        refreshTimers().finally(() =>
          dispatch({ type: "SET_LOADING_ACTIVOS", payload: false }),
        );
      }
      return () => {
        isFocused.current = false;
      };
    }, [activeTab, dispatch, fetchFinalizados, refreshTimers, isFocused]),
  );

  useEffect(() => {
    const sub = eventBus.addListener("refresh_sales", () => {
      if (!isFocused.current) return;
      refreshTimers();
      if (activeTab === "finalizados") fetchFinalizados();
    });
    return () => sub.remove();
  }, [refreshTimers, fetchFinalizados, activeTab, isFocused]);

  const onRefresh = useCallback(async () => {
    dispatch({ type: "SET_REFRESHING", payload: true });
    if (activeTab === "activos") await refreshTimers();
    else await fetchFinalizados(true);
    dispatch({ type: "SET_REFRESHING", payload: false });
  }, [activeTab, dispatch, refreshTimers, fetchFinalizados]);

  return { cargarMasFinalizados, fetchFinalizados, onRefresh };
}