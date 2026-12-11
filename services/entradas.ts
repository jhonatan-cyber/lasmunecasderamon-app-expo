import { apiClientSafe } from '@/api/client-safe';

import type { MetodoPagoEntrada } from '@/types/payment';

export type { MetodoPagoEntrada };
export type EstadoCover = 'pendiente' | 'entregada' | 'anulada';

export type AnulacionOrigen = 'manual' | 'cierre';

export interface EntradaCliente {
  id: string;
  grupo_registro_id: string | null;
  cliente_nombre: string | null;
  monto_entrada: number;
  monto_bebida_adicional: number;
  metodo_pago: MetodoPagoEntrada;

  baucher_foto: string | null;

  caja_id: string | null;
  venta_id: string | null;

  bebida_cover: string | null;

  acompanamiento_bebida: string | null;
  productos_cover: string | null;
  cantidad_productos_cover: number;
  fecha: string;

  hora: string;
  registrado_por_nombre: string;
  cover_estado: EstadoCover;

  anulacion_origen: AnulacionOrigen | null;
  cover_entregada_at: string | null;
  cover_entregada_por_nombre: string | null;
}

export interface RegistroEntradaPayload {
  cliente_nombre: string;
  cantidad_entradas: number;
  metodo_pago: MetodoPagoEntrada;

  baucher_foto?: string;

  fecha: string;

  hora: string;

  monto_entrada: number;
}

export interface EntradaPendiente {
  id: string;
  grupo_registro_id: string | null;
  cliente_nombre: string | null;
  monto_entrada: number;
  metodo_pago: MetodoPagoEntrada;
  fecha: string;

  hora: string;
  caja_id: string;
  registrado_por_nombre: string;
}

export interface EntregaEntradaPayload {
  presentacion_id: string;

tipo_entrega?: 'corte' | 'botella';

  acompanamiento_presentacion_id?: string | null;

acompanamientos?: { presentacion_id: string; unidades: number }[] | null;

monto_adicional?: number;
}

export interface ResultadoEntrega {
  entradaId: string;
  tipo: 'cover' | 'upgrade';
  presentacionId: string;

  precio: number;

  montoEntrada: number;

  montoCobrarBarra: number;
  ventaId: string | null;
  cajaId: string;
}

export interface RegistroEntradaResultado {
  ids: string[];
  id: string;
  grupo_registro_id: string;
  caja_id: string;
  monto_entrada: number;
  monto_total: number;
  cantidad_entradas: number;
}

export interface UnidadEntregaCover {
  presentacion_id: string;
  tipo_entrega: 'corte' | 'botella';
  acompanamientos: { presentacion_id: string; unidades: number }[] | null;
  producto_nombre?: string;
  presentacion_nombre?: string;
}

export interface EntregaGrupoPayload {
  entrada_ids: string[];
  monto_adicional: number;
  unidades: UnidadEntregaCover[];
}

export interface ResultadoEntregaGrupo {
  entradas: number;
  productos: number;
  montoEntrada: number;
  montoCobrarBarra: number;
  presupuesto: number;
}

export interface SolicitudEntregaCoversPayload extends EntregaGrupoPayload {
  grupo_registro_id: string | null;
  cliente_nombre: string | null;

  monto_total: number;
}

export const entradasService = {

  listar: (fecha?: string) =>
    apiClientSafe<EntradaCliente[]>(
      fecha ? `/tickets?fecha=${encodeURIComponent(fecha)}` : '/tickets',
    ),

registrar: (payload: RegistroEntradaPayload) =>
    apiClientSafe<RegistroEntradaResultado>('/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

pendientes: (fecha?: string) =>
    apiClientSafe<EntradaPendiente[]>(
      fecha ? `/tickets/pendientes?fecha=${encodeURIComponent(fecha)}` : '/tickets/pendientes',
    ),

anular: (entradaId: string) =>
    apiClientSafe<{ entradaId: string; monto: number }>(
      `/tickets/${encodeURIComponent(entradaId)}/anular`,
      { method: 'POST' },
    ),

entregar: (entradaId: string, payload: EntregaEntradaPayload) =>
    apiClientSafe<ResultadoEntrega>(`/tickets/${encodeURIComponent(entradaId)}/entregar`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  entregarGrupo: (payload: EntregaGrupoPayload) =>
    apiClientSafe<ResultadoEntregaGrupo>('/tickets/entregar-grupo', {
      method: 'POST',
      retries: 0,
      body: JSON.stringify(payload),
    }),

  solicitarEntregaCovers: (payload: SolicitudEntregaCoversPayload) =>
    apiClientSafe<{ id: string }>('/tickets/cover-solicitudes', {
      method: 'POST',
      retries: 0,
      body: JSON.stringify(payload),
    }),

  listarSolicitudesCovers: (estado = 'pendiente') =>
    apiClientSafe<any[]>(`/tickets/cover-solicitudes?estado=${encodeURIComponent(estado)}`),

  aprobarSolicitudCovers: (id: string) =>
    apiClientSafe<{ entradas: number; productos: number }>(
      `/tickets/cover-solicitudes/${encodeURIComponent(id)}/approve`,
      { method: 'PATCH' },
    ),

  rechazarSolicitudCovers: (id: string, motivo: string) =>
    apiClientSafe<unknown>(`/tickets/cover-solicitudes/${encodeURIComponent(id)}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ motivo }),
    }),
};
