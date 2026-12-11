import { apiClientSafe } from '@/api/client-safe';

export const dashboardService = {
  stats: () =>
    apiClientSafe('/dashboard/composite', { method: 'GET' }),

summary: (signal?: AbortSignal) =>
    apiClientSafe('/stats/dashboard-summary', { method: 'GET', signal }),

  salesChart: (signal?: AbortSignal) =>
    apiClientSafe('/stats/sales-by-week', { method: 'GET', signal }),
};
