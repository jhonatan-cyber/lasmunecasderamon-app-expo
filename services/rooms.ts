import { apiClientSafe } from '@/api/client-safe';

export const roomsService = {
  list: <T = unknown>(params?: string, signal?: AbortSignal) =>
    apiClientSafe<T>(`/rooms${params ? `?${params}` : ''}`, { signal }),
};
