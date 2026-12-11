import type { SaleOption } from '@/hooks/utils/saleChoice';

export interface BarStockItem {
  id: string;
  producto_id: string;
  producto_nombre: string;
  categoria_nombre?: string | null;
  producto_foto?: string | null;
  nombre: string;
  codigo_barras: string | null;
  precio_venta: number;
  comision: number;
  opciones_venta?: SaleOption[] | string | null;
  ml_shot?: number | null;
  ml_shot_anfitriona?: number | null;
  stock: number;
  stock_bar?: number;
  botellas_vacias_shots?: number;
  botellas_abiertas?: {
    id: string;
    codigo: string;
    codigo_barras: string | null;
    ml_restante: number;
  }[];
  botellas_por_devolver?: {
    id: string;
    codigo: string;
    codigo_barras: string | null;
    ml_restante: number;
  }[];
  ml_abierta?: number;
  ml_servidos?: number;
}

export interface BarTransfer {
  id: string;
  estado: string;
  producto_nombre: string;
  presentacion_nombre: string;
  cantidad: number;
  fecha_crea: string;
  usuario_nombre: string;
  precio_venta: number;
  comision: number;
  opciones_venta?: SaleOption[] | string | null;
  ml_shot?: number | null;
  ml_shot_anfitriona?: number | null;
  producto_id?: string | null;
  categoria_nombre?: string | null;
  aceptado_nombre?: string | null;
  aceptado_por?: string | null;
  fecha_aceptacion?: string | null;
}

export interface BarMovement {
  id: string;
  tipo: string;
  estado?: string;
  cantidad: number;
  ml?: number | null;
  precio_venta: number | null;
  comision: number | null;
  fecha_crea: string;
  producto_nombre: string | null;
  presentacion_nombre: string | null;
  usuario_nombre: string | null;
  usuario_nick: string | null;
  producto_id?: string | null;
  presentacion_id?: string | null;
  producto_foto?: string | null;
  codigo_barras?: string | null;
  categoria_nombre?: string | null;
  aceptado_nombre?: string | null;
  aceptado_por?: string | null;
  fecha_aceptacion?: string | null;
  referencia?: string | null;
  opciones_venta?: SaleOption[] | string | null;
  ml_shot?: number | null;
  ml_shot_anfitriona?: number | null;
}