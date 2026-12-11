import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { solicitudesService } from '@/services';
import {
  REALTIME_EVENT_NAMES,
  shouldRefreshRequestsFromSse,
  type RealtimePayload,
} from '@/utils/realtime';
import {
  useDebouncedEventListener,
} from '@/hooks/useDebouncedEventListener';

const QUERY_KEY = ['pending-solicitudes-count'] as const;

export function usePendingSolicitudesCount(enabled = true): number {
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await solicitudesService.pendingCount<{ count?: number }>();
      return res.success ? Number(res.data?.count || 0) : 0;
    },
    enabled,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  }, [queryClient]);

  useDebouncedEventListener(
    REALTIME_EVENT_NAMES.refreshRequests,
    invalidate,
    300,
    enabled,
  );

  useDebouncedEventListener<RealtimePayload>(
    REALTIME_EVENT_NAMES.sseEvent,
    (payload) => {
      if (shouldRefreshRequestsFromSse(payload?.type)) invalidate();
    },
    300,
    enabled,
  );

  useFocusEffect(
    useCallback(() => {
      if (enabled) invalidate();
    }, [enabled, invalidate]),
  );

  return data ?? 0;
}
