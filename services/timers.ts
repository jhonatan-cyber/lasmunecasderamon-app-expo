import { apiClientSafe } from '@/api/client-safe';

export const timersService = {

  active: <T = unknown>(timeout = 20000) =>
    apiClientSafe<T>('/timers/active?source=mobile', { timeout }),
};
