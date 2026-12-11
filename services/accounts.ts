import { apiClientSafe } from '@/api/client-safe';

export const accountsService = {

  create: (payload: unknown) =>
    apiClientSafe('/accounts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
