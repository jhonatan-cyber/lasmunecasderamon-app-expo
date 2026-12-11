import { apiClient } from './request';
import type { ApiRes } from '@/types/api';

export async function apiClientSafe<TData = unknown>(
  endpoint: string,
  options?: RequestInit & { timeout?: number; retries?: number },
): Promise<ApiRes<TData>> {
  return apiClient<ApiRes<TData>>(endpoint, options);
}
