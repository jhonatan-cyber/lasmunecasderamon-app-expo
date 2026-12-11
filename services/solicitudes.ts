import { apiClientSafe } from '@/api/client-safe';

export const solicitudesService = {
  list: <T = unknown>(estado = 0, signal?: AbortSignal) =>
    apiClientSafe<T>(`/service-requests?estado=${estado}`, { signal }),

  create: (data: Record<string, unknown>) =>
    apiClientSafe('/service-requests', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  aprobar: (id: string | number, data?: Record<string, unknown>) =>
    apiClientSafe(`/service-requests/${id}/approve`, {
      method: 'PATCH',
      ...(data ? { body: JSON.stringify(data) } : {}),
    }),

  rechazar: (id: string | number, motivo?: string) =>
    apiClientSafe(`/service-requests/${id}/reject`, {
      method: 'PATCH',
      ...(motivo ? { body: JSON.stringify({ motivo_rechazo: motivo }) } : {}),
    }),

  pendingCount: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/service-requests/pending-count', { signal }),
};
