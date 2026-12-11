import type { PedidoItem, SolicitudItemBase } from '@/types/solicitudes';

export type PendingAutoOpen = { id: string; type: string } | null;

export interface SolicitudSolicitud extends SolicitudItemBase {
  tipoItem: 'solicitud';
  fecha_solicitud?: string;
  habitacion_nombre?: string;
  solicitado_por_nombre?: string;
}

export interface AnticipoItem extends SolicitudItemBase {
  tipoItem: 'anticipo';
  fecha_crea?: string;
  fecha_mod?: string;

  fecha_entrega?: string | null;
  motivo?: string;
}

export type SolicitudItem = SolicitudSolicitud | PedidoItem | AnticipoItem;

export interface UseSolicitudesActionsParams {
  solicitudes: SolicitudItem[];
  cajaAbierta: boolean;
  fetchSolicitudes: (isManual?: boolean) => Promise<void>;
  removeSolicitudLocally: (id: string, tipo: "pedido" | "solicitud" | "anticipo") => void;
  pendingAutoOpen: PendingAutoOpen;
  setPendingAutoOpen: (value: PendingAutoOpen) => void;
  openId?: string | string[];
  queryType?: string | string[];
}

export type AlertType = "info" | "success" | "warning" | "danger";

export interface AlertConfig {
  visible: boolean;
  title: string;
  message: string;
  type: AlertType;
  onConfirm?: () => void;
}
