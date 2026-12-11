import { apiClientSafe } from '@/api/client-safe';

export const categoriesService = {
  list: () =>
    apiClientSafe('/categories'),

listForSale: (signal?: AbortSignal) =>
    apiClientSafe('/categories?for_sale=1', { signal }),
};
