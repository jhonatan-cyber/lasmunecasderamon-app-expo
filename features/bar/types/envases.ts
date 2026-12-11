export interface EnvaseUnidad {
  id: string;
  codigo: string;
  codigo_barras: string | null;
  estado: string;
  ml_merma: number;
  fecha_devolucion: string | null;
  fecha_confirmacion: string | null;
  producto_nombre: string | null;
  presentacion_nombre: string | null;
  compra_folio: string | null;
}

export interface EnvaseDevolucion extends EnvaseUnidad {
  usuario_nombre: string | null;
  usuario_apellido: string | null;
  usuario_nick: string | null;
  confirmado_nombre: string | null;
  confirmado_apellido: string | null;
  confirmado_nick: string | null;
  pendiente_confirmacion: boolean;
}

export interface EnvaseResultado {
  ok: boolean;
  motivo?: string;
  mensaje: string;
  unidad: EnvaseUnidad | null;
}

export interface EnvaseEscaneo {
  id: string;
  codigo: string;
  ok: boolean;
  motivo: string | null;
  mensaje: string;
  hora: string;
}

export interface EnvaseResumen {
  pendientes: number;
  vencidos: number;
  umbral_horas?: number;
}

export interface EnvaseVeredicto {
  ok: boolean;
  texto: string;
}

export interface EnvaseResultadoLote {
  codigo: string;
  ok: boolean;
  texto: string;
}