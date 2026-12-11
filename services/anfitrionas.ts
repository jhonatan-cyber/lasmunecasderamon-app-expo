import { apiClientSafe } from '@/api/client-safe';

export const anfitrionasService = {
  list: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/hostesses', { signal }),

  listDisponibles: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/hostesses/available', { signal }),
};
