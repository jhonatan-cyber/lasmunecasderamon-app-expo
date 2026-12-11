import { apiClientSafe } from '@/api/client-safe';

export interface CreateClientPayload {
  name: string;
  lastName: string;
  run?: string;
  phone?: string;
}

export type UpdateClientPayload = CreateClientPayload;

export interface PrepagoPayload {
  cliente_id: string | number;
  monto: number;
  tipo: string;
  metodo_pago?: string;
  motivo?: string;
  pagos_mixtos?: { metodo: string; monto: number }[];
}

export const clientesService = {
  list: (signal?: AbortSignal) =>
    apiClientSafe('/clients', { signal }),

  getById: (id: string | number, signal?: AbortSignal) =>
    apiClientSafe(`/clients?id=${id}`, { signal }),

  create: (data: CreateClientPayload) =>
    apiClientSafe('/clients', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string | number, data: UpdateClientPayload) =>
    apiClientSafe('/clients', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string | number) =>
    apiClientSafe(`/clients?id=${id}`, {
      method: 'DELETE',
    }),

  get: <T = unknown>(clienteId: string | number, signal?: AbortSignal) =>
    apiClientSafe<T>(`/clients?id=${encodeURIComponent(String(clienteId))}`, {
      signal,
    }),

  getHistory: (clienteId: string | number, signal?: AbortSignal) =>
    apiClientSafe(`/clients/history?cliente_id=${clienteId}`, { signal }),

  prepago: (data: PrepagoPayload) =>
    apiClientSafe('/clients/prepaid', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
