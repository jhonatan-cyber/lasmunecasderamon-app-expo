export interface SolicitudItemBase {
  id_unificado: string;
  fecha_orden: number;
  codigo: string;
  tipoItem: 'solicitud' | 'pedido' | 'anticipo';
  id_solicitud?: string;
  id_pedido?: string;
  id_anticipo?: string;
  id_cliente?: string | null;
  cliente_id?: string | null;
  metodo_pago?: string;
  monto?: number;
  total?: number;
  estado?: number;
  usuario?: string;
  habitacion_nombre?: string;
}

export interface PedidoItem extends SolicitudItemBase {
  tipoItem: 'pedido';
  fecha_crea?: string;
  mesero_nick?: string;
  mesero_nombre?: string;
  garzon?: string;
  propina?: number;
  subtotal?: number;
}