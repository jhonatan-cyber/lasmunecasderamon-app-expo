import { apiClientSafe } from '@/api/client-safe';

export const ordersService = {
  list: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/orders', { signal }),

mine: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/orders/user', { signal }),

  detail: <T = unknown>(id: string | number, signal?: AbortSignal) =>
    apiClientSafe<T>(`/orders/detail?id=${encodeURIComponent(String(id))}`, { signal }),

  update: (id: string | number, data: Record<string, unknown>) =>
    apiClientSafe(`/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};
