import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cajaService, ventasService } from '@/services';
import type { ClosedCajaItem, VentasStatusFilter, Venta, VentaDetail } from '@/types/ventas';
import { fetchVentaDetailWithMirror } from '@/features/ventas/utils/ventaDetailMirror';
import { OfflineCacheMissError } from '@/services/mirror';
import { eventBus } from '@/utils/eventBus';
import logger from '@/utils/logger';
import { REALTIME_EVENT_NAMES } from '@/utils/realtime';
import { showToast as showToastLazy } from '@/utils/toast-lazy';
import {
  extractVentasPayload,
  extractVentasTotal,
  getVentaId,
} from '@/features/ventas/utils/ventasList';

export const HISTORIAL_VENTAS_PAGE_SIZE = 50;

interface UseHistorialVentasOptions {
  enabled?: boolean;
  active?: boolean;
  statusFilter?: VentasStatusFilter;
  selectedCajaId?: string | null;
}

function mergeUniqueVentas(prev: Venta[], incoming: Venta[]): Venta[] {
  const seen = new Set(
    prev
      .map((venta) => getVentaId(venta))
      .filter((id): id is string => id !== null),
  );
  const appended: Venta[] = [];
  for (const venta of incoming) {
    const key = getVentaId(venta);
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    appended.push(venta);
  }
  return [...prev, ...appended];
}

function extractClosedCajas(data: unknown): ClosedCajaItem[] {
  const rows = Array.isArray(data)
    ? data
    : Array.isArray((data as { data?: unknown } | null | undefined)?.data)
      ? ((data as { data: unknown[] }).data)
      : [];
  return rows
    .filter(
      (caja: any): caja is ClosedCajaItem =>
        Boolean(caja?.id_caja) && Number(caja?.estado) === 0,
    )
    .map((caja: any) => ({
      id_caja: String(caja.id_caja),
      fecha_apertura: caja.fecha_apertura,
      fecha_cierre: caja.fecha_cierre ?? null,
      cajero_nombre: caja.cajero_nombre ?? null,
      venta: caja.venta ?? null,
      monto_cierre: caja.monto_cierre ?? null,
      estado: Number(caja.estado),
    }));
}

export function useHistorialVentas({
  enabled = true,
  active = true,
  statusFilter = 'all',
  selectedCajaId = null,
}: UseHistorialVentasOptions = {}) {
  const [closedCajas, setClosedCajas] = useState<ClosedCajaItem[]>([]);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(Boolean(enabled && active));
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [selectedVenta, setSelectedVenta] = useState<VentaDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const isFocused = useRef(false);
  const ventasCountRef = useRef(0);

  useEffect(() => {
    ventasCountRef.current = ventas.length;
  }, [ventas.length]);

  const fetchClosedCajas = useCallback(
    async (signal?: AbortSignal) => {
      if (!enabled) return;
      try {
        const res = await cajaService.sessions(signal);
        if (signal?.aborted) return;
        if (res.success) {
          setClosedCajas(extractClosedCajas(res.data));
        }
      } catch (err: any) {
        if (signal?.aborted || err?.name === 'AbortError') return;
        logger.fetchError(err, { context: 'HistorialVentas:fetchClosedCajas' });
      }
    },
    [enabled],
  );

  const fetchPage = useCallback(
    async (
      targetPage: number,
      {
        isManual = false,
        signal,
      }: { isManual?: boolean; signal?: AbortSignal } = {},
    ) => {
      if (!enabled || !active) {
        setLoading(false);
        return;
      }

      const isFirstPage = targetPage <= 1;
      if (isFirstPage && !isManual && ventasCountRef.current === 0) {
        setLoading(true);
      }
      if (!isFirstPage) {
        setLoadingMore(true);
      }

      try {
        setError('');
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(HISTORIAL_VENTAS_PAGE_SIZE),
          _t: String(Date.now()),
        });
        if (statusFilter !== 'all') {
          params.set('estado', statusFilter);
        }
        if (selectedCajaId) {
          params.set('caja_id', selectedCajaId);
        }

        const res = await ventasService.list(params.toString(), signal);
        if (signal?.aborted) return;

        if (!res.success) {
          throw new Error(
            res.message || 'No se pudo cargar el historial de ventas',
          );
        }

        const items = extractVentasPayload(res.data);
        const serverTotal = extractVentasTotal(res.data, items.length);

        setVentas((prev) =>
          isFirstPage ? items : mergeUniqueVentas(prev, items),
        );
        setTotal(serverTotal);
        setPage(targetPage);
        setHasMore(
          targetPage * HISTORIAL_VENTAS_PAGE_SIZE < serverTotal &&
            items.length > 0,
        );

        if (isManual) {
          showToastLazy({
            type: 'success',
            text1: 'Historial actualizado',
            visibilityTime: 2500,
          });
        }
      } catch (err: any) {
        if (signal?.aborted || err?.name === 'AbortError') return;
        logger.fetchError(err, { context: 'HistorialVentas:fetchPage' });
        const message = err?.message || 'Error al cargar el historial de ventas';
        if (isFirstPage && ventasCountRef.current === 0) {
          setError(message);
        } else {
          showToastLazy({
            type: 'error',
            text1: 'Error',
            text2: message,
            visibilityTime: 3000,
          });
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [enabled, active, statusFilter, selectedCajaId],
  );

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      const ac = new AbortController();
      void fetchClosedCajas(ac.signal);
      return () => ac.abort();
    }, [enabled, fetchClosedCajas]),
  );

  useFocusEffect(
    useCallback(() => {
      isFocused.current = true;
      if (!enabled || !active) {
        setLoading(false);
        return () => {
          isFocused.current = false;
        };
      }
      const ac = new AbortController();
      void fetchPage(1, { signal: ac.signal });
      return () => {
        isFocused.current = false;
        ac.abort();
      };
    }, [enabled, active, fetchPage]),
  );

  useEffect(() => {
    const subscription = eventBus.addListener(
      REALTIME_EVENT_NAMES.refreshSales,
      () => {
        if (!enabled || !isFocused.current) return;
        void fetchClosedCajas();
        if (active) void fetchPage(1);
      },
    );
    return () => subscription.remove();
  }, [enabled, active, fetchClosedCajas, fetchPage]);

  const onRefresh = useCallback(() => {
    if (!enabled || !active) return;
    setRefreshing(true);
    void Promise.all([
      fetchClosedCajas(),
      fetchPage(1, { isManual: true }),
    ]);
  }, [enabled, active, fetchClosedCajas, fetchPage]);

  const loadMore = useCallback(() => {
    if (!enabled || !active || !hasMore || loading || loadingMore || refreshing) {
      return;
    }
    void fetchPage(page + 1);
  }, [enabled, active, hasMore, loading, loadingMore, refreshing, page, fetchPage]);

  const handleVerDetalles = useCallback(async (id: number | string) => {
    setLoadingDetail(true);
    setModalVisible(true);
    try {
      const detail = await fetchVentaDetailWithMirror(id);
      setSelectedVenta(detail);
    } catch (err: any) {
      showToastLazy({
        type: 'error',
        text1: 'Error',
        text2:
          err instanceof OfflineCacheMissError
            ? 'Sin conexión y sin detalle guardado de esta venta.'
            : err?.message || 'Error al cargar detalles',
        visibilityTime: 4000,
      });
      setModalVisible(false);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const retry = useCallback(() => {
    setLoading(true);
    void fetchClosedCajas();
    void fetchPage(1);
  }, [fetchClosedCajas, fetchPage]);

  return {
    closedCajas,
    ventas,
    total,
    hasMore,
    loading,
    refreshing,
    loadingMore,
    error,
    selectedVenta,
    loadingDetail,
    modalVisible,
    setModalVisible,
    onRefresh,
    loadMore,
    retry,
    handleVerDetalles,
    getVentaId,
  };
}
