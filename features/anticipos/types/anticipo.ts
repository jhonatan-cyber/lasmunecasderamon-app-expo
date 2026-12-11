interface AnticipoFields {
  usuario_id: number | string;
  fecha_crea: string;
  fecha_mod: string | null;
  monto: number;
  estado: number | string;
  estado_texto: string;
  usuario?: string;
  motivo?: string;
  motivo_rechazo?: string;
}

export type Anticipo = AnticipoFields &
  (
    | { id_solicitud: number | string; id_anticipo?: number | string }
    | { id_anticipo: number | string; id_solicitud?: number | string }
  );

export type FiltroAnticipos =
  | 'all'
  | 'pendiente'
  | 'aprobado'
  | 'rechazado'
  | 'recibido';