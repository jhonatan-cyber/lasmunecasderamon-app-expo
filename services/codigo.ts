import { apiClientSafe } from '@/api/client-safe';

export const codigoService = {

  actual: (options?: { signal?: AbortSignal; headers?: Record<string, string> }) =>
    apiClientSafe('/code/current', options),
};
