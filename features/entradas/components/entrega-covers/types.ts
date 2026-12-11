import type { EntradaPendiente } from '@/services/entradas';
import type { AcompanamientoBotellaItem } from '@/types/cart';

export interface GrupoEntrega {
  id: string;
  cliente: string;
  filas: EntradaPendiente[];

  metodo_pago?: string;

  baucher_foto?: string | null;
}

export type TipoEntregaCover = 'grupal' | 'individual';

export interface OpcionVenta {
  tipo?: string;
  precio?: number;
  precio_sin_anfitriona?: number;
  cover_habilitado?: boolean;
  acompanamiento_cliente?: boolean;
  acompanamiento?: { unidades?: number };
}

export interface Bebida {
  presentacion_id: string;
  producto_nombre: string;
  presentacion_nombre: string;
  precio_venta: number;
  precio_sin_anfitriona: number;
  stock_bar: number;
  ml_botella?: number;
  ml_shot?: number;
  categoria_nombre: string | null;
  opciones_venta: OpcionVenta[];
}

export interface Acompanamiento {
  presentacion_id: string;
  producto_nombre: string;
  presentacion_nombre: string;
  precio: number;
  stock_bar: number;
}

export type Formato = 'corte' | 'botella';

export interface LineaSeleccion {
  cantidad: number;
  reparto: AcompanamientoBotellaItem[];
}

export type Seleccion = Record<string, LineaSeleccion>;

export interface LineaEntrega extends LineaSeleccion {
  clave: string;
  bebida: Bebida;
  formato: Formato;
}

export interface RepartoInfo {
  requerido: boolean;

  unidadesPorEntrega: number;

  unidadesRequeridas: number;
  asignado: number;
  restante: number;
  opcionesCover: Acompanamiento[];
  opcionesParaAgregar: Acompanamiento[];
  maxDe: (sabor: AcompanamientoBotellaItem) => number;
  falta: boolean;
}

export interface EntregaCoversModalProps {
  visible: boolean;
  grupo: GrupoEntrega | null;
  tope: number;
  onClose: () => void;
  onEntregado: () => void | Promise<void>;
  modo?: 'entrega' | 'solicitud';
}
