import logger from '@/utils/logger';

import { API_URL } from './base-url';

export function logApiCall(
  requestId: string,
  endpoint: string,
  attempt: number,
  maxRetries: number,
  status?: number,
  error?: any,
  durationMs?: number,
): void {
  const logEntry = {
    requestId,
    endpoint,
    url: `${API_URL}${endpoint}`,
    attempt: attempt + 1,
    maxRetries: maxRetries + 1,
    status,
    error: error
      ? {
          message: error.message,
          code: error.code,
          name: error.name,
          type: error.type,
          stack: error.stack,
        }
      : undefined,
    durationMs,
  };

  logger.debug('API call', logEntry);
}
