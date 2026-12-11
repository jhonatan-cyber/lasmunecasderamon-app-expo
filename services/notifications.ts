import { apiClientSafe } from '@/api/client-safe';

export const notificationsService = {

  pending: (signal?: AbortSignal) =>
    apiClientSafe('/notifications/pending', { signal }),

history: (signal?: AbortSignal) =>
    apiClientSafe('/notifications?type=history', { signal }),

  assistance: (data: Record<string, unknown>) =>
    apiClientSafe('/notifications/assistance', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  acceptAssistance: (data: Record<string, unknown>) =>
    apiClientSafe('/notifications/assistance/accept', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
