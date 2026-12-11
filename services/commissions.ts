import { apiClientSafe } from '@/api/client-safe';

export const commissionsService = {
  user: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/commissions/user', { signal }),

userDetail: <T = unknown>(signal?: AbortSignal) =>
    apiClientSafe<T>('/commissions/user?tipo=detalle', { signal }),
};
