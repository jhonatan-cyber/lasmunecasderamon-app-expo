import type { CompraCatalogItem } from '@/services/compras';
import { formatThousands } from '@/utils/format';

export type Paso = 1 | 2 | 3;
export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia';

export interface LineaCompra {
  presentacion_id: string;
  producto_id: string;
  producto_nombre: string;
  presentacion_nombre: string;
  foto: string;
  cantidad: string;
  precio_compra: string;
  fecha_elaboracion: string;
  duracion_meses: string;
  fecha_vencimiento: string;
}

export type CampoLinea =
  | 'cantidad'
  | 'precio_compra'
  | 'fecha_elaboracion'
  | 'duracion_meses'
  | 'fecha_vencimiento';

export type CampoFecha = 'fecha_elaboracion' | 'fecha_vencimiento';

export const SIN_CATEGORIA = 'Sin categoría';
export const PASOS = ['Productos', 'Detalles', 'Confirmar'];

export const construirLinea = (
  item: CompraCatalogItem,
  cantidad = 1,
): LineaCompra => ({
  presentacion_id: item.id,
  producto_id: item.producto_id,
  producto_nombre: item.producto_nombre,
  presentacion_nombre: item.nombre,
  foto: item.foto,
  cantidad: formatThousands(String(cantidad)),
  precio_compra: formatThousands(String(item.precio_compra ?? 0)),
  fecha_elaboracion: '',
  duracion_meses: '',
  fecha_vencimiento: '',
});
