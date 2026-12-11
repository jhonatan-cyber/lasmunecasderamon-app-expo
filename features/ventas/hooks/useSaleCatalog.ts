import { useCallback, useEffect, useState, type Dispatch } from "react";
import {
  anfitrionasService,
  cajaService,
  categoriesService,
  clientesService,
  roomsService,
} from "@/services";
import {
  normalizeAnfitrionas,
  normalizeClients,
  normalizeRoom,
  showToast,
} from "@/hooks/utils/cartUtils";
import logger from "@/utils/logger";
import type { Categoria } from "@lasmunecasderamon/types";
import {
  apiList,
  cajaAbiertaSiInformada,
  hayCajaAbierta,
} from "@/hooks/utils/apiData";
import { useDebouncedEventListeners } from "@/hooks/useDebouncedEventListener";
import { REALTIME_EVENT_NAMES } from "@/utils/realtime";
import { getMirror, MIRROR_KEYS, MIRROR_MAX_AGE_MS } from "@/services/mirror";
import type {
  VentaAction,
  VentaState,
} from "@/features/ventas/types/nueva-venta";

const filterSaleCategories = (categories: unknown): Categoria[] => {
  return apiList(categories).flatMap((category) => {
    const status = Number(category.status ?? category.estado ?? 0);
    const total = Number(
      category.total_products ?? category.productCount ?? 0,
    );
    const id = Number(category.id);
    const name = category.name ?? category.nombre;

    if (
      status !== 1 ||
      total <= 0 ||
      !Number.isFinite(id) ||
      typeof name !== "string"
    ) {
      return [];
    }

    return [{ id, name, status }];
  });
};

export function useSaleCatalog(dispatch: Dispatch<VentaAction>) {
  const [fromCache, setFromCache] = useState(false);

  const readThroughMirror = useCallback(
    <T>(key: string, fetcher: () => Promise<T>, maxAgeMs: number) => {
      return getMirror().readThroughDetailed<T>(key, fetcher, { maxAgeMs });
    },
    [],
  );

  const fetchInitialData = useCallback(
    async (isRefreshing = false, signal?: AbortSignal) => {
      if (!isRefreshing)
        dispatch({ type: "SET_LOADING_INITIAL", payload: true });
      try {
        const [cajaRes, anfitrionasRes, roomsRes, clientsRes, categoriesRes] =
          await Promise.allSettled([
            readThroughMirror(
              MIRROR_KEYS.cashregisterStatus,
              () => cajaService.status(signal),
              MIRROR_MAX_AGE_MS.dinero,
            ),
            readThroughMirror(
              MIRROR_KEYS.anfitrionas,
              () => anfitrionasService.list(signal),
              MIRROR_MAX_AGE_MS.catalogo,
            ),
            readThroughMirror(
              MIRROR_KEYS.rooms,
              () => roomsService.list(undefined, signal),
              MIRROR_MAX_AGE_MS.catalogo,
            ),
            readThroughMirror(
              MIRROR_KEYS.clients,
              () => clientesService.list(signal),
              MIRROR_MAX_AGE_MS.catalogo,
            ),
            readThroughMirror(
              MIRROR_KEYS.saleCategories,
              () => categoriesService.listForSale(signal),
              MIRROR_MAX_AGE_MS.catalogo,
            ),
          ]);

        setFromCache(
          [cajaRes, anfitrionasRes, roomsRes, clientsRes, categoriesRes].some(
            (resultado) =>
              resultado.status === "fulfilled" && resultado.value.fromCache,
          ),
        );

        const caja = cajaRes.status === "fulfilled" ? cajaRes.value.data : null;
        const anfitrionasVal =
          anfitrionasRes.status === "fulfilled"
            ? anfitrionasRes.value.data
            : null;
        const rooms =
          roomsRes.status === "fulfilled" ? roomsRes.value.data : null;
        const clients =
          clientsRes.status === "fulfilled" ? clientsRes.value.data : null;
        const categories =
          categoriesRes.status === "fulfilled"
            ? categoriesRes.value.data
            : null;

        const fetchedData: Partial<VentaState> = {
          cajaAbierta:
            cajaRes.status === "fulfilled"
              ? Boolean(caja?.success) && hayCajaAbierta(caja?.data)
              : null,
          anfitrionas: normalizeAnfitrionas(anfitrionasVal),
          habitaciones: (rooms?.success ? apiList(rooms.data) : []).map(
            normalizeRoom,
          ),
          categories: filterSaleCategories(
            categories?.success ? categories.data : [],
          ),
          clientes: normalizeClients(clients),
        };

        dispatch({ type: "SET_INITIAL_DATA", payload: fetchedData });
      } catch (error) {
        logger.captureException(error, { context: "NuevaVenta:processVenta" });
        showToast("Error", "No se pudo cargar la información.");
      } finally {
        dispatch({ type: "SET_LOADING_INITIAL", payload: false });
        dispatch({ type: "SET_REFRESHING", payload: false });
      }
    },
    [dispatch, readThroughMirror],
  );

  useEffect(() => {
    const ac = new AbortController();
    queueMicrotask(() => {
      if (!ac.signal.aborted) void fetchInitialData(false, ac.signal);
    });
    return () => ac.abort();
  }, [fetchInitialData]);

  useDebouncedEventListeners(
    [
      REALTIME_EVENT_NAMES.refreshCategories,
      REALTIME_EVENT_NAMES.refreshProducts,
      REALTIME_EVENT_NAMES.refreshPersonal,
      REALTIME_EVENT_NAMES.refreshRooms,
      REALTIME_EVENT_NAMES.refreshClients,
    ],
    useCallback(() => {
      void (async () => {
        try {
          const [categoriesRes, anfitrionasRes, roomsRes, clientsRes] =
            await Promise.all([
              categoriesService.listForSale(),
              anfitrionasService.list(),
              roomsService.list(),
              clientesService.list(),
            ]);

          const patch: Partial<VentaState> = {};
          if (categoriesRes.success) {
            patch.categories = filterSaleCategories(categoriesRes.data);
          }
          if (anfitrionasRes.success) {
            patch.anfitrionas = normalizeAnfitrionas(anfitrionasRes);
          }
          if (roomsRes.success) {
            patch.habitaciones = apiList(roomsRes.data).map(normalizeRoom);
          }
          if (clientsRes.success) {
            patch.clientes = normalizeClients(clientsRes);
          }

          if (Object.keys(patch).length > 0) {
            dispatch({ type: "SET_INITIAL_DATA", payload: patch });
          }
        } catch (error) {
          logger.fetchError(error, { context: "NuevaVenta:refreshLive" });
        }
      })();
    }, [dispatch]),
  );

  const onRefresh = useCallback(() => {
    dispatch({ type: "SET_REFRESHING", payload: true });
    fetchInitialData(true);
  }, [dispatch, fetchInitialData]);

  const refreshCajaStatus = useCallback(async () => {
    try {
      const result = await readThroughMirror(
        MIRROR_KEYS.cashregisterStatus,
        () => cajaService.status(),
        MIRROR_MAX_AGE_MS.dinero,
      );
      const res = result.data;
      const hasOpenCaja = res.success ? cajaAbiertaSiInformada(res.data) : null;
      if (hasOpenCaja !== null) {
        dispatch({
          type: "SET_INITIAL_DATA",
          payload: { cajaAbierta: hasOpenCaja },
        });
      }
    } catch (error) {
      logger.fetchError(error, { context: "NuevaVenta:refreshCajaStatus" });
    }
  }, [dispatch, readThroughMirror]);

  return { fromCache, fetchInitialData, onRefresh, refreshCajaStatus };
}