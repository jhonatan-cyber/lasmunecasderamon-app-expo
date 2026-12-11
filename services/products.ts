import { apiClientSafe } from '@/api/client-safe';

export const productsService = {
  getByCategory: (categoryId: string | number) =>
    apiClientSafe(`/products?category_id=${categoryId}`),

tiers: <T = unknown>(id: string | number, signal?: AbortSignal) =>
    apiClientSafe<T>(
      `/products/${encodeURIComponent(String(id))}/tiers?configurados=1`,
      { signal },
    ),

searchForSale: <T = unknown>(term: string, signal?: AbortSignal) =>
    apiClientSafe<T>(`/products?for_sale=1&term=${encodeURIComponent(term)}`, {
      signal,
    }),

byCategory: <T = unknown>(
    categoryId: string | number,
    forSale = false,
    signal?: AbortSignal,
  ) =>
    apiClientSafe<T>(
      forSale
        ? `/products?for_sale=1&category_id=${categoryId}`
        : `/products?category_id=${categoryId}`,
      { signal },
    ),

forSale: (signal?: AbortSignal) =>
    apiClientSafe('/products?for_sale=1', { signal }),

forSaleByCategory: (categoryId: string | number, signal?: AbortSignal) =>
    apiClientSafe(
      `/products?for_sale=1&category_id=${encodeURIComponent(String(categoryId))}`,
      { signal },
    ),

forCover: (signal?: AbortSignal) =>
    apiClientSafe('/products/for-sale?solo_cover=true', { signal }),
};
