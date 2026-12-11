export interface Pedido {
  id: string;
  id_pedido: string;
  codigo: string;
  cliente_nombre?: string | null;
  mesero_nombre?: string | null;
  mesero_nick?: string | null;
  nicks?: string | null;
  subtotal?: number;
  total: number;
  propina?: number;
  estado: number;
  fecha_crea?: string;
  metodo_pago?: string | null;
  baucher_foto?: string | null;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  status: number;
  total_products: number;
  display_order: number;
}

export interface Client {
  id: string;
  id_cliente?: string;
  name: string;
  nombre?: string;
  lastName: string;
  apellido?: string;
}