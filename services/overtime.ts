import { apiClientSafe } from '@/api/client-safe';

export interface CreateHoraExtraPayload {
  usuario_id: string;
  hora: number;
  monto: number;
  device_date: string;
}

export const overtimeService = {
  list: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/overtime', { signal }),

byUser: <T = unknown>(userId: string, signal?: AbortSignal) =>
    apiClientSafe<T>(`/overtime?userId=${encodeURIComponent(userId)}`, {
      signal,
    }),

  user: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/overtime/user', { signal }),

  create: (data: CreateHoraExtraPayload) =>
    apiClientSafe('/overtime', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
