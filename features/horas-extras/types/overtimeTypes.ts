export interface OvertimeRecord {
  id_hora_extra: number;
  usuario_id: string;
  usuario: string;
  usuario_foto?: string | null;
  fecha_crea: string;
  fecha_mod: string | null;
  hora: number;
  monto: number;
  total: number;
  estado: number;
}

export interface HoraExtra {
  id_hora_extra: number;
  fecha_crea: string;
  fecha_mod: string | null;
  hora: string;
  monto: number;
  total: number;
  estado: number;
  fecha_formatted?: string;
}
