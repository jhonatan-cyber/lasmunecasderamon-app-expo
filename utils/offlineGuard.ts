import { connectivity } from '@/services/connectivity';
import { showToast } from '@/utils/toast-lazy';

export const OFFLINE_BLOCKED_ACTIONS = {
  caja: {
    title: 'Sin conexión',
    message: 'Abrir, cerrar la caja o registrar un retiro necesita el servidor.',
  },
  prepago: {
    title: 'Sin conexión',
    message: 'Una venta con prepago necesita el servidor para descontar el saldo del cliente.',
  },
  temporizador: {
    title: 'Sin conexión',
    message: 'Finalizar un temporizador necesita el servidor.',
  },
  anulacion: {
    title: 'Sin conexión',
    message: 'Solicitar una anulación necesita el servidor.',
  },
  cuenta: {
    title: 'Sin conexión',
    message: 'Crear o modificar una cuenta necesita el servidor.',
  },
  transferencia: {
    title: 'Sin conexión',
    message: 'Aceptar o rechazar una transferencia necesita el servidor.',
  },
  envase: {
    title: 'Sin conexión',
    message: 'Verificar un envase necesita el servidor.',
  },
  solicitud: {
    title: 'Sin conexión',
    message: 'Resolver o facturar una solicitud necesita el servidor.',
  },
  servicio: {
    title: 'Sin conexión',
    message: 'Modificar un servicio necesita el servidor.',
  },
} as const;

export type OfflineBlockedAction = keyof typeof OFFLINE_BLOCKED_ACTIONS;

export function blockOffline(
  action: OfflineBlockedAction,
  isOnline: () => boolean = () => !connectivity.isOffline(),
): boolean {
  if (isOnline()) return true;

  const { title, message } = OFFLINE_BLOCKED_ACTIONS[action];
  showToast({ type: 'error', text1: title, text2: message, visibilityTime: 4000 });
  return false;
}
