import { apiClientSafe } from '@/api/client-safe';
import type { CajaInfo } from '@/types/caja';

export interface OpenCajaPayload {
  monto_apertura: number;
  usuario_id_apertura: string | number;
}

export interface SolicitudCierreCajaPayload {
  id_caja: string | number;
  motivo?: string;
}

export interface SolicitudCierreCajaRes {
  estado: 'cerrada' | 'pendiente';
  token: string | null;
  monto_cierre_calculado: number;
  saldo_clientes_descontado: number;
  caja: CajaInfo | null;
}

export interface ReenvioAvisoCierreRes {
  ultimo_aviso_en: string | null;

  esperar_segundos: number;
}

export interface RetiroCajaPayload {
  id_caja: string | number;
  monto: number;
  motivo: string;
  usuario_id: string | number;
}

export const cajaService = {

  sessions: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/cashregister', { signal }),

  status: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/cashregister/status', { signal }),

  open: (data: OpenCajaPayload) =>
    apiClientSafe('/cashregister', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

solicitarCierre: (data: SolicitudCierreCajaPayload) =>
    apiClientSafe<SolicitudCierreCajaRes>('/cashregister/closing', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

reenviarAvisoCierre: (data: SolicitudCierreCajaPayload) =>
    apiClientSafe<ReenvioAvisoCierreRes>('/cashregister/closing/resend', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  resumen: (signal?: AbortSignal) =>
    apiClientSafe('/cashregister?resumen=1', { signal }),

  retiros: (data: RetiroCajaPayload) =>
    apiClientSafe('/cashregister/withdrawals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  stats: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/cash-register/stats', { signal }),
};
