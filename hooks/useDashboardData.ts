import {
  anticiposService,
  authService,
  barService,
  cajaService,
  eventsService,
  serviciosService,
  solicitudesService,
  usersService,
} from '@/services';
import {
  useDebouncedEventListener,
  useDebouncedEventListeners,
} from '@/hooks/useDebouncedEventListener';
import { useAuthStore } from '@/store/authStore';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import type {
  ApiRes,
  DashboardEvent,
  DashboardStats,
  UserRole,
  ActiveService,
} from '@/types/api';
import { showToast } from '@/utils/toast-lazy';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import type { EnvaseResumen } from '@/features/bar/types/envases';
import {
  emitRefreshRequests,
  REALTIME_EVENT_NAMES,
  shouldInvalidateDashboardFromSse,
} from '@/utils/realtime';

import logger from '@/utils/logger';

interface UserStatusData {
  status: number;
  estado_servicio: number;
  user: { id: string; nick: string; name: string; role: string; foto: string };
}

interface PendingCountData {
  count: number;
  serviciosCount: number;
  pedidosCount: number;
}

interface ServicioRaw {
  estado: number;
  asignacion_activa?: boolean;
  [key: string]: unknown;
}

interface CashStatusData {
  hasOpenCaja: boolean;
}

interface MeStatsData {
  stats: {
    montoAnticipoMaximo: number;
    montoAsistencia?: number;
    montoComisiones?: number;
    montoPropinas?: number;
    montoHorasExtras?: number;
    montoGratificaciones?: number;
    montoAnticipos?: number;
    totalAsistencias?: number;
    totalPropinas?: number;
    serviciosCompletados?: number;
    serviciosEnCurso?: number;
  };
}

interface AdvancesMaxData {
  monto_asistencia?: number;
  monto_comisiones?: number;
  monto_propinas?: number;
  monto_maximo?: number;
  tiene_solicitud_pendiente?: boolean;
  efectivo_en_caja?: number;
}

export interface DashboardData {
  events: DashboardEvent[];
  stats: DashboardStats;
  userStatus: number;
  activeService: ActiveService | null;
  pendingCount: number;

  pendingOrders?: number;

  pendingRequests?: number;

  pendingTransfers?: number;

  pendingAdvances?: number;
  payoutTotal: number;
  payoutBreakdown?: {
    montoAsistencia: number;
    montoComisiones: number;
    montoPropinas: number;
    montoHorasExtras: number;
    montoGratificaciones: number;
    montoAnticipos: number;
    totalAsistencias: number;
    serviciosCompletados: number;
  };
  containerSummary?: EnvaseResumen | null;
}

const initialStats: DashboardStats = {
  weeklyIncome: [],
  badges: [],
  totalEarnings: 0,
  svcCount: 0,
};

export function useDashboardData(role: UserRole) {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const esAdmin = useIsAdmin();
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [hasNewAlert, setHasNewAlert] = useState(false);

  const {
    data,
    isLoading: loading,
    isFetching: refreshing,
    error,
    refetch,
  } = useQuery({

queryKey: ['dashboard', role, userId, esAdmin ? 'admin' : 'user'],
    enabled: Boolean(userId),
    queryFn: async () => {
      const endpoints = [
        eventsService.getUserEvents<DashboardEvent[]>(),
        authService.me(),
        usersService.status(),
        usersService.meStats<MeStatsData>(),
        anticiposService.getMaximo<AdvancesMaxData>(),
      ];

const EVENTS_INDEX = 0;
      const ME_INDEX = 1;
      const STATUS_INDEX = 2;
      const ME_STATS_INDEX = 3;
      const ADVANCES_MAX_INDEX = 4;

      const ROLE_SPECIFIC_START = 5;

      if (role === 'anfitriona') {
        endpoints.push(eventsService.stats<DashboardStats>());
        endpoints.push(serviciosService.userServices<ServicioRaw[]>());
      } else if (role === 'garzon') {
        endpoints.push(eventsService.stats<DashboardStats>());
        endpoints.push(cajaService.status<CashStatusData>());
        endpoints.push(solicitudesService.pendingCount<PendingCountData>());
      } else if (role === 'cajero') {
        endpoints.push(cajaService.stats<Record<string, unknown>>());
        endpoints.push(solicitudesService.pendingCount<PendingCountData>());

if (esAdmin) endpoints.push(anticiposService.list<unknown>());
      } else if (role === 'barman') {
        endpoints.push(eventsService.stats<DashboardStats>());
        endpoints.push(barService.stock<Record<string, unknown>>());
        endpoints.push(barService.pendingTransfers<unknown[]>());
        endpoints.push(barService.containerSummary<EnvaseResumen>());
      }

      const results = await Promise.all(
        endpoints.map((p) =>
          p.catch((e) => {
            logger.fetchError(e, { context: 'useDashboardData' });
            return { success: false, data: null };
          }),
        ),
      );

      const eventsRes = results[EVENTS_INDEX];
      const meRes = results[ME_INDEX];
      const statusRes = results[STATUS_INDEX];
      const meStatsRes = results[ME_STATS_INDEX];
      const advancesMaxRes = results[ADVANCES_MAX_INDEX];

      let roleStats = null;
      let extraData: Record<string, unknown> = {};
      let roleSpecificIndex = ROLE_SPECIFIC_START;

      if (eventsRes.success) {
        const meData = (meRes as ApiRes<{ user: Record<string, unknown> }>)
          .data;
        const statusData = (statusRes as ApiRes<UserStatusData>).data;

        if (role === 'anfitriona') {
          const eventsStatsRes = results[roleSpecificIndex] as ApiRes<DashboardStats>;
          roleStats = eventsStatsRes.data;
          const serviciosRes = results[roleSpecificIndex + 1] as ApiRes<ServicioRaw[]>;
          extraData.activeService = serviciosRes.success
            ? (serviciosRes.data.find(
                (s) => Number(s.estado) === 2 && s.asignacion_activa !== false,
              ) ?? null)
            : null;
        } else if (role === 'garzon') {
          const eventsStatsRes = results[roleSpecificIndex] as ApiRes<DashboardStats>;
          roleStats = eventsStatsRes.data;
          const cashRes = results[roleSpecificIndex + 1] as ApiRes<CashStatusData>;
          extraData.hasOpenCaja = cashRes.success
            ? cashRes.data.hasOpenCaja
            : true;
          const pendingData = (results[roleSpecificIndex + 2] as ApiRes<PendingCountData>).data;
          extraData.pendingOrders = pendingData?.pedidosCount || 0;
          extraData.pendingRequests = pendingData?.serviciosCount || 0;
        } else if (role === 'cajero') {
          roleStats = results[roleSpecificIndex];
          const pendingData = (results[roleSpecificIndex + 1] as ApiRes<PendingCountData>).data;
          extraData.pendingCount = pendingData?.count || 0;
          extraData.pendingOrders = pendingData?.pedidosCount || 0;
          extraData.pendingRequests = pendingData?.serviciosCount || 0;
          if (esAdmin) {
            const advancesPayload = (results[roleSpecificIndex + 2] as ApiRes<unknown>)?.data;
            const advances = Array.isArray(advancesPayload)
              ? advancesPayload
              : Array.isArray((advancesPayload as { data?: unknown[] })?.data)
                ? ((advancesPayload as { data: unknown[] }).data as any[])
                : [];

            extraData.pendingAdvances = advances.filter(
              (item) => Number(item?.estado) === 2,
            ).length;
          }
        } else if (role === 'barman') {
          const eventsStatsRes = results[roleSpecificIndex] as ApiRes<DashboardStats>;
          roleStats = eventsStatsRes.data;
          extraData.barStock = (results[roleSpecificIndex + 1] as ApiRes<unknown>)?.data ?? null;
          const transfers = (results[roleSpecificIndex + 2] as ApiRes<unknown>)?.data;
          extraData.pendingTransfers = Array.isArray(transfers) ? transfers.length : 0;
          extraData.containerSummary =
            (results[roleSpecificIndex + 3] as ApiRes<EnvaseResumen>)?.data ?? null;
        }

        if (meData?.user) {
          useAuthStore
            .getState()
            .updateProfile(meData.user as any, { localOnly: true });
        }

const advancesData = (advancesMaxRes as ApiRes<AdvancesMaxData>).data;
        const advancesMontoAsistencia = advancesData?.monto_asistencia;
        const advancesMontoComisiones = advancesData?.monto_comisiones;
        const advancesMontoPropinas = advancesData?.monto_propinas;
        const advancesMontoMaximo = advancesData?.monto_maximo;

        const meStats = (meStatsRes as ApiRes<MeStatsData>).data?.stats;

const montoAsistencia = advancesMontoAsistencia != null
          ? Number(advancesMontoAsistencia)
          : Number(meStats?.montoAsistencia || 0);
        const montoComisiones = advancesMontoComisiones != null
          ? Number(advancesMontoComisiones)
          : Number(meStats?.montoComisiones || 0);
        const montoPropinas = advancesMontoPropinas != null
          ? Number(advancesMontoPropinas)
          : Number(meStats?.montoPropinas || 0);

        return {
          events: eventsRes.data || [],
          stats: roleStats || initialStats,
          userStatus: statusData?.status || 1,
          payoutTotal: advancesMontoMaximo != null
            ? Number(advancesMontoMaximo)
            : Number(meStats?.montoAnticipoMaximo || 0),
          payoutBreakdown: {
            montoAsistencia,
            montoComisiones,
            montoPropinas,
            montoHorasExtras: Number(meStats?.montoHorasExtras || 0),
            montoGratificaciones: Number(meStats?.montoGratificaciones || 0),
            montoAnticipos: Number(meStats?.montoAnticipos || 0),
            totalAsistencias: Number(meStats?.totalAsistencias || 0),
            serviciosCompletados: Number(meStats?.serviciosCompletados || 0),
          },
          ...extraData,
        } as DashboardData;
      }
      throw new Error('Failed to fetch dashboard central data');
    },
    staleTime: 1000 * 60 * 5,
  });

  const invalidateDashboard = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['dashboard', role] });
  }, [queryClient, role]);

  useDebouncedEventListener(
    REALTIME_EVENT_NAMES.refreshRequests,
    invalidateDashboard,
    500,
  );

  useDebouncedEventListeners(
    [
      REALTIME_EVENT_NAMES.refreshBar,
      REALTIME_EVENT_NAMES.refreshProducts,
      REALTIME_EVENT_NAMES.refreshCategories,
      REALTIME_EVENT_NAMES.refreshRooms,
      REALTIME_EVENT_NAMES.refreshPersonal,
      REALTIME_EVENT_NAMES.refreshClients,
    ],
    invalidateDashboard,
    500,
  );

  useDebouncedEventListener(
    REALTIME_EVENT_NAMES.sseEvent,
    (payload: any) => {
      logger.debug('[SSE Event received]:', {
        arg0: payload?.type,
        arg1: payload?.data,
      });
      if (shouldInvalidateDashboardFromSse(payload?.type)) {
        invalidateDashboard();
        if (
          payload.type === 'new_order' ||
          payload.type === 'new_service_request'
        ) {
          logger.debug('[SSE] Emitiendo refresh_requests para:', {
            arg0: payload.type,
            arg1: payload.data?.id,
          });
          emitRefreshRequests(payload);
        }
      }
    },
    500,
  );

  const onRefresh = useCallback(async () => {
    try {
      await refetch({ throwOnError: true });
      showToast({
        type: 'success',
        text1: 'Éxito',
        text2: 'Datos actualizados',
      });
    } catch {
      showToast({ type: 'error', text1: 'Error', text2: 'Fallo al refrescar' });
    }
  }, [refetch]);

  return {
    loading,
    refreshing,
    error: data ? null : error,
    events: data?.events || [],
    stats: data?.stats || initialStats,
    userStatus: data?.userStatus || 1,
    activeService: data?.activeService || null,
    pendingCount: data?.pendingCount || 0,
    pendingOrders: data?.pendingOrders || 0,
    pendingRequests: data?.pendingRequests || 0,
    pendingTransfers: data?.pendingTransfers || 0,
    pendingAdvances: data?.pendingAdvances || 0,
    payoutTotal: data?.payoutTotal || 0,
    payoutBreakdown: data?.payoutBreakdown,
    containerSummary: data?.containerSummary ?? null,
    hasNewAlert,
    selectedDates,
    onRefresh,
    setSelectedDates,
    setHasNewAlert,
    fetchData: refetch,
  };
}
