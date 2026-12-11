import { apiClientSafe } from '@/api/client-safe';

export const kioskService = {

  devices: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/kiosk/devices', { signal }),

activate: (nombre: string) =>
    apiClientSafe('/kiosk/session', {
      method: 'POST',
      body: JSON.stringify({ nombre: nombre.trim() }),
    }),

revoke: (id: string) =>
    apiClientSafe(`/kiosk/devices/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
