import { normalizeEmployeeRecords } from '@/utils/employeeRecords';
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { overtimeService } from '@/services';
import { showToast } from '@/utils/toast-lazy';
import * as Haptics from 'expo-haptics';
import type { HoraExtra } from '@/features/horas-extras/types/overtimeTypes';

export function useHorasExtras() {
  const [data, setData] = useState<HoraExtra[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchData = useCallback(
    async (isManual = false, signal?: AbortSignal) => {
      try {
        setError('');
        const res = await overtimeService.user(signal);
        if (signal?.aborted) return;
        if ((res as any).success) {
          setData(
            normalizeEmployeeRecords<HoraExtra>(res.data, [
              'monto',
              'total',
              'estado',
            ]),
          );
          if (isManual) {
            showToast({
              type: 'success',
              text1: 'Éxito',
              text2: 'Datos actualizados',
            });
          }
        } else {
          setError((res as any).message || 'Error al cargar horas extras');
        }
      } catch (err: any) {
        if (signal?.aborted || err?.name === 'AbortError') return;
        setError(err.message || 'Error de conexión');
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      const ac = new AbortController();
      fetchData(false, ac.signal);
      return () => ac.abort();
    }, [fetchData]),
  );

  const onRefresh = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setRefreshing(true);
    fetchData(true);
  }, [fetchData]);

  return {
    data,
    loading,
    refreshing,
    error,
    onRefresh,
    fetchData,
  };
}
