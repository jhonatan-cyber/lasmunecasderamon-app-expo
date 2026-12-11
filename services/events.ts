import { apiClientSafe } from '@/api/client-safe';

export const eventsService = {

  getUserEvents: <T = unknown>(params?: string) =>
    apiClientSafe<T>(`/events/user${params ? `?${params}` : ''}`),

  stats: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/events/stats', { signal }),

  detail: <T = unknown>(id: string | number, type: string) =>
    apiClientSafe<T>(`/events/detail/${id}?type=${type}`),
};
