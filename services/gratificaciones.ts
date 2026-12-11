import { apiClientSafe } from '@/api/client-safe';

export const gratificacionesService = {
  me: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/gratifications/me', { signal }),

list: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/gratifications', { signal }),

  create: (payload: Record<string, unknown>) =>
    apiClientSafe('/gratifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
