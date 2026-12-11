export interface Propina {
  id_detalle_propina: string;
  propina_id: string;
  usuario_id: string;
  monto: number;
  fecha_crea: string;
  estado: number;
  propina_fecha_crea: string | null;
  codigo_venta: string | null;
  venta_id?: string;
  venta_estado?: number;
  total_tip_monto?: number;
  total_participants?: number;
}

export interface SaleDetail {
  codigo: string;
  fecha_crea: string;
  cliente_nombre: string | null;
  metodo_pago: string;
  total: number;
  propina: number;
  detalles: any[];
  garzon_nombre?: string | null;
  cajero_nombre?: string | null;
  habitacion_nombre?: string | null;
  tiempo?: number;
  usuarios?: any[];
}