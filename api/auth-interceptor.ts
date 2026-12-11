import logger from '@/utils/logger';

import {
  ensureTokenInMemory,
  getTokenInMemoryAsync,
  refreshAccessToken,
} from './token';

const ENDPOINTS_SIN_RENOVACION = ['/auth/refresh', '/auth/login'];

export async function applyAuthHeaders(
  headers: Headers,
  requestId: string,
): Promise<void> {
  const tokenInMemory = await ensureTokenInMemory();

  if (tokenInMemory) {
    headers.set('Authorization', `Bearer ${tokenInMemory}`);
    logger.debug('API token loaded', { hasToken: true, requestId });
  } else {
    logger.debug('API token loaded', { hasToken: false, requestId });
  }
}

export async function renewSession(
  headers: Headers,
  endpoint: string,
  alreadyRetried: boolean,
): Promise<boolean> {
  if (alreadyRetried) return false;
  if (ENDPOINTS_SIN_RENOVACION.some((ruta) => endpoint.includes(ruta))) return false;

  const currentToken = await getTokenInMemoryAsync();

  const refreshed =
    (currentToken && headers.get('Authorization') !== `Bearer ${currentToken}`) ||
    (await refreshAccessToken());

  if (!refreshed) return false;

  const newToken = await getTokenInMemoryAsync();
  headers.set('Authorization', `Bearer ${newToken}`);
  return true;
}
