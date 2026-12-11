import { apiClientSafe } from '@/api/client-safe';

export interface CompraDetalle {
  id: number | string;
  producto_nombre?: string;
  presentacion_nombre?: string;
  cantidad: number;
  precio_compra: number;
  subtotal: number;
  fecha_vencimiento?: string | null;
}

export interface Compra {
  id: number | string;
  folio: string;
  total: number;
  proveedor?: string | null;
  telefono?: string | null;
  observaciones?: string | null;
  metodo_pago?: string | null;
  usuario_nombre?: string | null;
  fecha_crea: string;
  detalles: CompraDetalle[];
}

export interface CompraStockGroup {
  cantidad: number;
  codigos: string[];
}

export interface CompraResumenStock {
  vencidas: CompraStockGroup;
  por_vencer: CompraStockGroup;
  buen_estado: CompraStockGroup;
}

export interface CompraCatalogItem {
  id: string;
  producto_id: string;
  producto_nombre: string;
  categoria_nombre?: string | null;
  codigo_barras?: string | null;
  nombre: string;
  foto: string;
  precio_compra: number;
  stock: number;
  resumen_stock?: CompraResumenStock;
}

export interface OrdenReposicion {
  id: string;
  producto_id: string;
  presentacion_id: string;
  producto: string;
  presentacion: string;
  stock_bodega: number;
  stock_bar: number;
  stock_actual: number;
  stock_minimo: number;
  stock_maximo: number;
  cantidad: number;
  precio_compra: number;
  unidades_vencidas: number;
}

export interface CompraDetalleCreate {
  producto_id: string;
  presentacion_id: string;
  cantidad: number;
  precio_compra: number;
  fecha_elaboracion?: string | null;
  duracion_meses?: number | null;
  fecha_vencimiento?: string | null;
}

export interface CompraCreatePayload {
  detalles: CompraDetalleCreate[];
  proveedor?: string | null;
  telefono?: string | null;
  observaciones?: string | null;
  metodo_pago: 'efectivo' | 'tarjeta' | 'transferencia';
}

export interface CompraCodigoGenerado {
  id: string | number;
  codigo: string;
  codigo_barras?: string | null;
  producto_id: string;
  producto_nombre: string;
  presentacion_id: string;
  presentacion_nombre: string;
  compra_folio: string;
}

export interface CompraRegistrada extends Compra {
  codigos_generados?: CompraCodigoGenerado[];
}

export const comprasService = {
  list: (signal?: AbortSignal) => apiClientSafe<Compra[]>('/purchases', { signal }),

  catalog: (signal?: AbortSignal) =>
    apiClientSafe<CompraCatalogItem[]>('/purchases/catalog', { signal }),

  replenishment: (signal?: AbortSignal) =>
    apiClientSafe<OrdenReposicion[]>('/purchases/replenishment', { signal }),

  create: (payload: CompraCreatePayload, idempotencyKey?: string) =>
    apiClientSafe<CompraRegistrada>('/purchases', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: idempotencyKey ? { 'x-idempotency-key': idempotencyKey } : undefined,
    }),
};
