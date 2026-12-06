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
  /** Asistencias registradas hoy (ruta pública): permite saber si el usuario actual ya registró. */
  hoy: (signal?: AbortSignal) => apiClientSafe('/attendance/today', { signal }),

  resumen: (signal?: AbortSignal) =>
    apiClientSafe<AsistenciaResumen[]>('/attendance', { signal }),

  estadisticas: (signal?: AbortSignal) =>
    apiClientSafe<AsistenciaStats[]>('/attendance/stats', { signal }),

  userDetail: (startDate: string, endDate: string) =>
    apiClientSafe(`/attendance/user?tipo=detalle&startDate=${startDate}&endDate=${endDate}`),

  register: (data: Record<string, unknown>) =>
    apiClientSafe('/attendance/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
