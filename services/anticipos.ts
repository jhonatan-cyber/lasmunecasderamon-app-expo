import { apiClientSafe } from '@/api/client-safe';

export const anticiposService = {
  list: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/advances', { signal }),

  update: (id: string | number, data: Record<string, unknown>) =>
    apiClientSafe(`/advances/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  solicitudes: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/advances/requests', { signal }),

  createSolicitud: (data: Record<string, unknown>) =>
    apiClientSafe('/advances/requests', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getUserAnticipos: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/advances/user', { signal }),

  getMaximo: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/advances/max', { signal }),
};
