import { apiClientSafe } from '@/api/client-safe';

export const attendanceService = {

  hoy: (signal?: AbortSignal) => apiClientSafe('/attendance/today', { signal }),

historial: (signal?: AbortSignal) => apiClientSafe('/attendance', { signal }),

porFecha: (fecha: string, signal?: AbortSignal) =>
    apiClientSafe(`/attendance?date=${encodeURIComponent(fecha)}`, { signal }),

fechasConActividad: (startDate: string, endDate: string, signal?: AbortSignal) =>
    apiClientSafe(
      `/attendance/dates?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`,
      { signal },
    ),

mine: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/attendance/user?tipo=detalle', { signal }),

mineSummary: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/attendance/user', { signal }),

  userDetail: (startDate: string, endDate: string) =>
    apiClientSafe(`/attendance/user?tipo=detalle&startDate=${startDate}&endDate=${endDate}`),

  register: (data: Record<string, unknown>) =>
    apiClientSafe('/attendance/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
