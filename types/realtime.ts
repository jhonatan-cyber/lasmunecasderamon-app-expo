
export interface TimerRawData {
  servicioId: string;
  roomId: string;
  roomName: string;
  duration: number;
  remainingTime?: number;
  isPaused?: number | boolean;
  estado?: number;
  startTime: string;
  codigo?: string;
  cliente_id?: string;
  clienteNombre?: string;
  tipoTransaccion?: "servicio" | "venta" | "cuenta";
  anfitrionas?: string;
  precio_servicio?: number;
  precio_habitacion?: number;
  iva?: number;
  total?: number;
  metodo_pago?: string;
  waiter_name?: string;
  waiter_foto?: string;
  solicitante_name?: string;
  solicitante_foto?: string;
  habitacion_comision?: number;
  anfitrionas_ids?: string | string[];
  anfitrionas_fotos?: string[];
  created_at?: string;
  total_usuarios?: number;
  comision_individual?: number;
  total_comision?: number;
  servicioOriginalId?: string | number;
  es_temporal?: number | boolean;
  isTemporary?: boolean;
  newStartTime?: string;
  habitacion_numero?: string;
  habitacion_id?: string;
}

export interface SSEPayload {
  type: string;
  data?: Record<string, unknown>;
}
