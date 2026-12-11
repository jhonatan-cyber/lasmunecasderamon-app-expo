export interface PendingContainer {
  id: string;
  codigo: string;
  codigo_barras: string | null;
  producto_nombre: string | null;
  presentacion_nombre: string | null;
  compra_folio: string | null;
  fecha_devolucion: string | null;
  pendiente_confirmacion: boolean;
  usuario_nombre: string | null;
  usuario_nick: string | null;
}

export interface BatchComparison {
  codigo: string | null;
  sku: string | null;
  existe: boolean;
  ok: boolean;
  mensaje: string;
  producto: string | null;
  presentacion: string | null;
}