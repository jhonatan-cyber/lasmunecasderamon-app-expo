import { API_URL } from "./base-url";
import { TokenStorage } from "@/utils/tokenStorage";
import logger from "@/utils/logger";
import { attachHttpDetails, InvalidResponseError, NetworkError, TimeoutError } from './errors';

let onUnauthorizedHandlers: Set<() => void> = new Set();
let onForbiddenHandlers: Set<() => void> = new Set();
let onSessionConfirmedHandlers: Set<() => void> = new Set();
let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

export function setTokenInMemory(_token: string | null) {

}

export async function getTokenInMemoryAsync(): Promise<string | null> {

  return TokenStorage.getToken();
}

export function getTokenInMemory(): string | null {

return null;
}

export async function ensureTokenInMemory(): Promise<string | null> {

return TokenStorage.getToken();
}

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorizedHandlers.add(handler);

  return () => onUnauthorizedHandlers.delete(handler);
}

export function notifyUnauthorized() {
  onUnauthorizedHandlers.forEach(h => h());
}

export function setForbiddenHandler(handler: () => void) {
  onForbiddenHandlers.add(handler);
  return () => onForbiddenHandlers.delete(handler);
}

export function notifyForbidden() {
  onForbiddenHandlers.forEach(h => h());
}

export function setSessionConfirmedHandler(handler: () => void) {
  onSessionConfirmedHandlers.add(handler);
  return () => onSessionConfirmedHandlers.delete(handler);
}

export function notifySessionConfirmed() {
  onSessionConfirmedHandlers.forEach(h => h());
}

export async function refreshAccessToken(): Promise<boolean> {

  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const storedRefreshToken = await TokenStorage.getRefreshToken();
      if (!storedRefreshToken) {

logger.debug('[refreshAccessToken] No hay refresh token almacenado');
        return false;
      }

      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-refresh-token': storedRefreshToken
        }
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {

logger.debug('[refreshAccessToken] Sesión no renovable', {
            status: response.status
          });
          await TokenStorage.removeTokens();
          return false;
        }
        throw attachHttpDetails(new NetworkError('No se pudo renovar la sesión. Intenta nuevamente.'), {
          status: response.status, body: null
        });
      }

      const data = await response.json();
      if (data?.success === true && typeof data.token === 'string' && data.token.length > 0) {

await TokenStorage.saveToken(data.token);

if (data.refreshToken) {
          await TokenStorage.saveRefreshToken(data.refreshToken);
        }

        logger.info('[refreshAccessToken] Token renovado exitosamente');
        return true;
      }

      logger.warn('[refreshAccessToken] Respuesta inválida del servidor');
      throw new InvalidResponseError('El servidor devolvió una respuesta inválida al renovar la sesión.');
    } catch (error) {
      logger.captureException(error, {
        context: 'refreshAccessToken'
      });
      if ((error as Error)?.name === 'AbortError') throw new TimeoutError();
      if (error instanceof SyntaxError) throw new InvalidResponseError();
      if (error instanceof TypeError) throw new NetworkError();
      throw error;
    } finally {
      clearTimeout(timeoutId);
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}
