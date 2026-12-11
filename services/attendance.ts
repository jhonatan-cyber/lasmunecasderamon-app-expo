import { apiClientSafe } from '@/api/client-safe';

export interface AsistenciaResumen {
  id_usuario: number | string;
  nick?: string | null;
  nombre_completo?: string | null;
  rol?: string | null;
  total_asistencias: number | string;
  sueldo_total: number | string;
  aporte_total: number | string;
  descuento_total: number | string;
  total_final: number | string;
}

export interface AsistenciaStats {
  total: number;
  presentes: number;
  ausentes: number;
  porcentajeAsistencia: number;
}

export const attendanceService = {

  hoy: (signal?: AbortSignal) => apiClientSafe('/attendance/today', { signal }),

  historial: (signal?: AbortSignal) => apiClientSafe('/attendance', { signal }),

  resumen: (signal?: AbortSignal) =>
    apiClientSafe<AsistenciaResumen[]>('/attendance', { signal }),

  estadisticas: (signal?: AbortSignal) =>
    apiClientSafe<AsistenciaStats[]>('/attendance/stats', { signal }),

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
