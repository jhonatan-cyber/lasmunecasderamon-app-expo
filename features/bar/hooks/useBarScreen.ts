import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { barService } from '@/services/bar';
import {
  getMirror,
  MIRROR_KEYS,
  MIRROR_MAX_AGE_MS,
  OfflineCacheMissError,
} from '@/services/mirror';
import { blockOffline } from '@/utils/offlineGuard';
import { eventBus } from '@/utils/eventBus';
import { REALTIME_EVENT_NAMES } from '@/utils/realtime';
import { showToast } from '@/utils/toast-lazy';
import logger from '@/utils/logger';
import type { BarMovement, BarStockItem, BarTransfer } from '@/features/bar/types/bar';

type ApiList<T> = { success?: boolean; data?: T[] | { data?: T[] } | null };

const unwrapList = <T>(res: ApiList<T>): T[] => {
  const data = res?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data as T[];
  return [];
};

export const useBarScreen = () => {
  const [stock, setStock] = useState<BarStockItem[]>([]);
  const [transfers, setTransfers] = useState<BarTransfer[]>([]);
  const [movements, setMovements] = useState<BarMovement[]>([]);
  const [transferHistory, setTransferHistory] = useState<BarTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingTransfers, setLoadingTransfers] = useState(false);
  const [loadingMovements, setLoadingMovements] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const loadedRef = useRef(false);
  const stockRequestRef = useRef(0);

  const fetchStock = useCallback(async (signal?: AbortSignal) => {
    const requestId = ++stockRequestRef.current;
    try {

const lectura = await getMirror().readThroughDetailed(
        MIRROR_KEYS.barStock,
        async () => (await barService.stock(signal)) as ApiList<BarStockItem>,
        { maxAgeMs: MIRROR_MAX_AGE_MS.operativo },
      );
      if (signal?.aborted || requestId !== stockRequestRef.current) return;
      const res = lectura.data;
      if (res?.success !== false) setStock(unwrapList<BarStockItem>(res));
    } catch (e) {
      if (signal?.aborted || requestId !== stockRequestRef.current) return;
      if (e instanceof OfflineCacheMissError) {
        setError(e.message);
        return;
      }
      logger.fetchError(e, { context: 'BarScreen:fetchStock' });
    }
  }, []);

  const fetchTransfers = useCallback(async (signal?: AbortSignal) => {
    setLoadingTransfers(true);
    try {
      const lectura = await getMirror().readThroughDetailed(
        MIRROR_KEYS.barTransfers,
        async () =>
          (await barService.pendingTransfers(signal)) as ApiList<BarTransfer>,
        { maxAgeMs: MIRROR_MAX_AGE_MS.operativo },
      );
      if (signal?.aborted) return;
      const all = unwrapList<BarTransfer>(lectura.data);
      setTransfers(all.filter((t) => t.estado === 'pendiente'));
      setError(null);
    } catch (e) {
      if (!signal?.aborted) {
        if (e instanceof OfflineCacheMissError) {
          setError(e.message);
        } else {
          logger.fetchError(e, { context: 'BarScreen:fetchTransfers' });
          setError('No se pudieron cargar las recepciones');
        }
      }
    } finally {
      if (!signal?.aborted) setLoadingTransfers(false);
    }
  }, []);

  const fetchMovements = useCallback(async (signal?: AbortSignal) => {
    setLoadingMovements(true);
    try {
      const lectura = await getMirror().readThroughDetailed(
        MIRROR_KEYS.barMovements,
        async () =>
          (await barService.movements(100, signal)) as ApiList<BarMovement>,
        { maxAgeMs: MIRROR_MAX_AGE_MS.operativo },
      );
      if (signal?.aborted) return;
      setMovements(unwrapList<BarMovement>(lectura.data));
    } catch (e) {
      if (signal?.aborted) return;
      if (e instanceof OfflineCacheMissError) return;
      logger.fetchError(e, { context: 'BarScreen:fetchMovements' });
    } finally {
      if (!signal?.aborted) setLoadingMovements(false);
    }
  }, []);

  const fetchTransferHistory = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = (await barService.transfers(signal)) as {
        success?: boolean;
        data?: { history?: BarTransfer[] };
      };
      if (signal?.aborted) return;
      if (response?.success !== false)
        setTransferHistory(response?.data?.history ?? []);
    } catch (e) {
      if (!signal?.aborted)
        logger.fetchError(e, { context: 'BarScreen:fetchTransferHistory' });
    }
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      if (!loadedRef.current) setLoading(true);
      await Promise.all([fetchStock(ac.signal), fetchTransfers(ac.signal)]);
      if (ac.signal.aborted) return;
      loadedRef.current = true;
      setLoading(false);
    })();
    return () => ac.abort();
  }, [fetchStock, fetchTransfers]);

  useEffect(() => {
    const request = new AbortController();
    const subscription = eventBus.addListener(
      REALTIME_EVENT_NAMES.refreshBar,
      (payload) => {
        logger.debug('[BarScreen] refresh_bar received', {
          type: payload?.type,
        });
        const signal = request.signal;
        void fetchStock(signal);
        const productsUpdated =
          String(
            payload?.data?.module ?? payload?.module ?? '',
          ).toLowerCase() === 'products';
        if (payload?.type === 'transfers_updated' || productsUpdated)
          void fetchTransfers(signal);

        if (productsUpdated) {
          void fetchMovements(signal);
          void fetchTransferHistory(signal);
        }
      },
    );
    return () => {
      subscription.remove();
      request.abort();
    };
  }, [fetchStock, fetchTransfers, fetchMovements, fetchTransferHistory]);

  const loadMovements = useCallback(
    (signal?: AbortSignal) => {
      if (!loadedRef.current) return;
      fetchMovements(signal);
    },
    [fetchMovements],
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      fetchStock(),
      fetchTransfers(),
      fetchMovements(),
      fetchTransferHistory(),
    ]);
    setRefreshing(false);
  }, [fetchStock, fetchTransfers, fetchMovements, fetchTransferHistory]);

  const resolver = useCallback(
    async (id: string, accion: 'aprobar' | 'rechazar') => {

if (!blockOffline('transferencia')) return false;

      setResolvingId(id);
      try {
        const res =
          accion === 'aprobar'
            ? await barService.acceptTransfer(id)
            : await barService.rejectTransfer(id);
        if ((res as { success?: boolean })?.success === false) {
          throw new Error(
            (res as { message?: string }).message ||
              'No se pudo resolver la solicitud.',
          );
        }
        showToast({
          type: 'success',
          text1:
            accion === 'aprobar'
              ? 'Transferencia aprobada'
              : 'Transferencia rechazada',
        });
        await Promise.all([
          fetchStock(),
          fetchTransfers(),
          fetchMovements(),
          fetchTransferHistory(),
        ]);
        return true;
      } catch (e) {
        showToast({
          type: 'error',
          text1: 'Error',
          text2:
            e instanceof Error ? e.message : 'No se pudo resolver la solicitud',
        });
        return false;
      } finally {
        setResolvingId(null);
      }
    },
    [fetchStock, fetchTransfers, fetchMovements, fetchTransferHistory],
  );

  const filteredStock = useMemo(() => {
    const term = search.trim().toLowerCase();
    return stock.filter((item) => {

const isAvailable =
        (item.stock_bar ?? 0) > 0 ||
        (item.ml_abierta ?? 0) > 0 ||
        (item.botellas_vacias_shots ?? 0) > 0;
      if (!isAvailable || !term) return isAvailable;
      return (
        item.producto_nombre.toLowerCase().includes(term) ||
        (item.categoria_nombre ?? '').toLowerCase().includes(term) ||
        item.nombre.toLowerCase().includes(term) ||
        (item.codigo_barras || '').toLowerCase().includes(term)
      );
    });
  }, [search, stock]);

  const totalBar = useMemo(
    () => stock.reduce((total, item) => total + (item.stock_bar ?? 0), 0),
    [stock],
  );

  return {
    stock: filteredStock,
    allStock: stock,
    transfers,
    movements,
    transferHistory,
    loading,
    refreshing,
    loadingTransfers,
    loadingMovements,
    resolvingId,
    search,
    setSearch,
    error,
    totalBar,
    onRefresh,
    resolver,
    loadMovements,
    fetchTransferHistory,
    fetchTransfers,
  };
};
