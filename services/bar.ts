import { apiClientSafe } from '@/api/client-safe';

export const barService = {
  stock: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/bar', { signal }),

acompanamientos: (signal?: AbortSignal) =>
    apiClientSafe('/bar?acompanamientos=1', { signal }),

  movements: (limit = 100, signal?: AbortSignal) =>
    apiClientSafe(`/bar/movements?limit=${limit}`, { signal }),

  transfers: (signal?: AbortSignal) => apiClientSafe('/transfers', { signal }),

containers: (signal?: AbortSignal) => apiClientSafe('/bar/containers', { signal }),

containerSummary: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/bar/containers/summary', { signal }),

returnContainer: (codigo: string) =>
    apiClientSafe('/bar/containers', {
      method: 'POST',
      body: JSON.stringify({ codigo }),
    }),

  returnContainers: (codigos: string[]) =>
    apiClientSafe('/bar/containers', {
      method: 'POST',
      body: JSON.stringify({ codigos }),
    }),

confirmContainer: (codigo: string) =>
    apiClientSafe('/bar/containers/confirm', {
      method: 'POST',
      body: JSON.stringify({ codigo }),
    }),

  pendingTransfers: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/transfers/pending', { signal }),

  acceptTransfer: (id: string, signal?: AbortSignal) =>
    apiClientSafe(`/transfers/${id}/accept`, { method: 'POST', signal }),

  rejectTransfer: (id: string, signal?: AbortSignal) =>
    apiClientSafe('/transfers', {
      method: 'PATCH',
      body: JSON.stringify({ id, accion: 'rechazar' }),
      signal,
    }),
};
