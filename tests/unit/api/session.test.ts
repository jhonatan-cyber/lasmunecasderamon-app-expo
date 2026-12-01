import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { apiClient } from '@/api/request';
import { InvalidResponseError, NetworkError, TimeoutError, UnauthorizedError, httpDetailsOf } from '@/api/errors';
import logger from '@/utils/logger';
import { TokenStorage } from '@/utils/tokenStorage';

// Mock de @/api/token para mantener un token en memoria durante los tests.
// getTokenInMemory() retorna null por diseño en producción, pero los tests
// necesitan un valor controlable.
let testToken: string | null = 'viejo';

// Mock de TokenStorage ANTES de mockear @/api/token para que refreshAccessToken
// (la función real) actualice testToken cuando guarda/lee/borra tokens.
vi.mock('@/utils/tokenStorage', () => ({
  TokenStorage: {
    saveToken: vi.fn(async (t: string) => { testToken = t; }),
    getToken: vi.fn(async () => testToken ?? null),
    saveRefreshToken: vi.fn(async () => {}),
    getRefreshToken: vi.fn(async () => 'refresh'),
    removeTokens: vi.fn(async () => { testToken = null; }),
  },
}));

vi.mock('@/api/token', async importOriginal => {
  const actual = await importOriginal<typeof import('@/api/token')>();
  // Mantener los handlers reales (Sets) para que notifyUnauthorized/Forbidden/Confirmed
  // funcionen correctamente con setUnauthorizedHandler/setForbiddenHandler/setSessionConfirmedHandler.
  return {
    ...actual,
    getTokenInMemory: () => testToken,
    getTokenInMemoryAsync: () => Promise.resolve(testToken ?? null),
    ensureTokenInMemory: () => Promise.resolve(testToken ?? null),
    setTokenInMemory: (t: string | null) => { testToken = t ?? null; },
  };
});

// Importar del módulo mockeado para usar en los tests.
const { getTokenInMemory, setTokenInMemory, setUnauthorizedHandler, setSessionConfirmedHandler, refreshAccessToken } = await import('@/api/token');

vi.mock('@/api/base-url', () => ({ API_URL: 'http://dashboard.test/api' }));
vi.mock('@/api/retry', async importOriginal => ({
  ...await importOriginal<typeof import('@/api/retry')>(),
  delay: vi.fn(() => Promise.resolve()),
}));


const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
const unauthorized = vi.fn();
const confirmed = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  testToken = 'viejo';
  setTokenInMemory('viejo');
  setUnauthorizedHandler(unauthorized);
  setSessionConfirmedHandler(confirmed);
  vi.mocked(TokenStorage.getRefreshToken).mockResolvedValue('refresh');
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('peticiones con renovación de sesión', () => {
  it('reenvía con retries 0, conservando body y clave de idempotencia', async () => {
    const calls: { url: string; options: RequestInit }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, options: RequestInit) => {
      calls.push({ url, options: { ...options, headers: new Headers(options.headers) } });
      return calls.length === 1 ? json({}, 401) : calls.length === 2
        ? json({ success: true, token: 'nuevo', refreshToken: 'rotado' }) : json({ success: true, data: { id: 'pedido' } });
    }));
    const result = await apiClient('/orders', { method: 'POST', retries: 0, headers: { 'x-idempotency-key': 'intencion-1', 'x-request-id': 'req-client-1' }, body: JSON.stringify({ total: 100 }) });
    expect(result).toEqual({ success: true, data: { id: 'pedido' } });
    expect(calls.map(c => c.url)).toEqual(['http://dashboard.test/api/orders', 'http://dashboard.test/api/auth/refresh', 'http://dashboard.test/api/orders']);
    expect(new Headers(calls[0].options.headers).get('Authorization')).toBe('Bearer viejo');
    expect(new Headers(calls[2].options.headers).get('Authorization')).toBe('Bearer nuevo');
    expect(new Headers(calls[2].options.headers).get('x-idempotency-key')).toBe('intencion-1');
    expect(new Headers(calls[0].options.headers).get('x-request-id')).toBe('req-client-1');
    expect(new Headers(calls[2].options.headers).get('x-request-id')).toBe('req-client-1');
    expect(calls[2].options.body).toBe(calls[0].options.body);
    expect(TokenStorage.saveRefreshToken).toHaveBeenCalledWith('rotado');
    expect(unauthorized).not.toHaveBeenCalled();
  });

  it('mantiene aislados los request IDs de llamadas concurrentes y sus logs', async () => {
    const requestIds: (string | null)[] = [];
    const logSpy = vi.spyOn(logger, 'debug');
    let releaseFetches!: () => void;
    const bothRequestsStarted = new Promise<void>(resolve => {
      releaseFetches = resolve;
    });
    vi.stubGlobal('fetch', vi.fn(async (_url: string, options: RequestInit) => {
      requestIds.push(new Headers(options.headers).get('x-request-id'));
      if (requestIds.length === 2) releaseFetches();
      await bothRequestsStarted;
      return json({ success: true });
    }));

    await Promise.all([
      apiClient('/parallel/first', { retries: 0 }),
      apiClient('/parallel/second', { retries: 0 }),
    ]);

    const requestLogIds = logSpy.mock.calls
      .filter(([message]) => message === 'API request')
      .map(([, meta]) => meta?.requestId);
    const tokenLogIds = logSpy.mock.calls
      .filter(([message]) => message === 'API token loaded')
      .map(([, meta]) => meta?.requestId);
    const completionLogIds = logSpy.mock.calls
      .filter(([message]) => message === 'API call')
      .map(([, meta]) => meta?.requestId);

    expect(requestIds).toHaveLength(2);
    expect(requestIds.every(Boolean)).toBe(true);
    expect(new Set(requestIds).size).toBe(2);
    expect(new Set(requestLogIds)).toEqual(new Set(requestIds));
    expect(new Set(tokenLogIds)).toEqual(new Set(requestIds));
    expect(new Set(completionLogIds)).toEqual(new Set(requestIds));
  });

  it('limita la renovación a una cuando la petición vuelve a responder 401', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({}, 401))
      .mockResolvedValueOnce(json({ success: true, token: 'nuevo' })).mockResolvedValueOnce(json({}, 401));
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiClient('/orders', { retries: 0 })).rejects.toBeInstanceOf(UnauthorizedError);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(unauthorized).toHaveBeenCalledOnce();
  });

  it('un refresh 503 conserva la sesión y no llama al cierre de sesión', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(json({}, 401)).mockResolvedValueOnce(json({}, 503)));
    await expect(apiClient('/orders', { retries: 0 })).rejects.toBeInstanceOf(NetworkError);
    expect(TokenStorage.removeTokens).not.toHaveBeenCalled();
    expect(getTokenInMemory()).toBe('viejo');
    expect(unauthorized).not.toHaveBeenCalled();
  });

  it('puede renovar en otro intento tras un refresh temporalmente fallido', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({}, 401)).mockResolvedValueOnce(json({}, 503))
      .mockResolvedValueOnce(json({}, 401)).mockResolvedValueOnce(json({ success: true, token: 'nuevo' }))
      .mockResolvedValueOnce(json({ success: true }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiClient('/orders', { retries: 1 })).resolves.toEqual({ success: true });
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(unauthorized).not.toHaveBeenCalled();
  });

  it('no intenta renovar un login rechazado', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({}, 401));
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiClient('/auth/login', { method: 'POST', retries: 0 })).rejects.toBeInstanceOf(UnauthorizedError);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('conserva Retry-After cuando el login responde 429', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ message: 'Demasiadas solicitudes' }),
      { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '45' } },
    )));

    const error = await apiClient('/auth/login', { method: 'POST', retries: 0 }).catch(e => e);

    expect(httpDetailsOf(error)).toMatchObject({ status: 429, retryAfter: '45' });
  });

  it('rechaza HTML 200 sin confirmar la sesión', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>Error</html>')));
    await expect(apiClient('/sales', { retries: 0 })).rejects.toBeInstanceOf(InvalidResponseError);
    expect(confirmed).not.toHaveBeenCalled();
  });

  it('reporta tiempo agotado cuando el cuerpo llega cortado por el timeout', async () => {
    // En React Native el abort a mitad del cuerpo no llega como AbortError: el
    // texto queda incompleto y el parseo falla. El motivo real es el tiempo.
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url: string, options: RequestInit) => new Promise(resolve => {
      options.signal?.addEventListener('abort', () => resolve(new Response('{"success":tru', { status: 200 })), { once: true });
    })));
    const pending = expect(apiClient('/users/1/biometric', { method: 'PUT', retries: 0 }))
      .rejects.toBeInstanceOf(TimeoutError);
    await vi.advanceTimersByTimeAsync(10000);
    await pending;
  });

  it('acepta respuestas 204 sin cuerpo', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(apiClient('/orders', { retries: 0 })).resolves.toEqual({});
  });
});

describe('renovación y almacenamiento', () => {
  it.each([401, 403])('invalida tokens únicamente ante rechazo de sesión %s', async status => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({}, status)));
    expect(await refreshAccessToken()).toBe(false);
    expect(TokenStorage.removeTokens).toHaveBeenCalledOnce();
    expect(getTokenInMemory()).toBeNull();
  });

  it.each([429, 500, 503])('conserva tokens ante HTTP %s', async status => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({}, status)));
    await expect(refreshAccessToken()).rejects.toBeInstanceOf(NetworkError);
    expect(TokenStorage.removeTokens).not.toHaveBeenCalled();
    expect(getTokenInMemory()).toBe('viejo');
  });

  it('conserva tokens ante una respuesta de renovación inválida', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ success: true, token: 123 })));
    await expect(refreshAccessToken()).rejects.toBeInstanceOf(InvalidResponseError);
    expect(TokenStorage.removeTokens).not.toHaveBeenCalled();
  });

  it('comparte una renovación entre llamadas concurrentes', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ success: true, token: 'nuevo', refreshToken: 'rotado' }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await Promise.all([refreshAccessToken(), refreshAccessToken()])).toEqual([true, true]);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('limita el tiempo de renovación y conserva tokens al agotarlo', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(new DOMException('Abortado', 'AbortError')), { once: true });
    })));
    const pending = expect(refreshAccessToken()).rejects.toBeInstanceOf(TimeoutError);
    await vi.advanceTimersByTimeAsync(10000);
    await pending;
    expect(TokenStorage.removeTokens).not.toHaveBeenCalled();
  });
});

describe('respuesta 403 (autenticado pero sin permiso)', () => {
  it('no renueva token, no borra sesión y adjunta el status', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ success: false, message: 'Sin permiso' }, 403));
    vi.stubGlobal('fetch', fetchMock);
    const error = await apiClient('/admin/panel', { retries: 0 }).catch(e => e);
    expect(httpDetailsOf(error)?.status).toBe(403);
    expect(httpDetailsOf(error)).toEqual({ status: 403, body: { success: false, message: 'Sin permiso' } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(TokenStorage.removeTokens).not.toHaveBeenCalled();
    expect(getTokenInMemory()).toBe('viejo');
    expect(unauthorized).not.toHaveBeenCalled();
  });
});

describe('clave de idempotencia global', () => {
  it('envía x-idempotency-key estable entre reintentos', async () => {
    const seen: (string | null)[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url: string, options: RequestInit) => {
      seen.push(new Headers(options.headers).get('x-idempotency-key'));
      return seen.length === 1 ? json({}, 500) : json({ success: true });
    }));
    await expect(apiClient('/orders', {
      method: 'POST', retries: 1, body: JSON.stringify({ total: 100 }),
    })).resolves.toEqual({ success: true });
    expect(seen).toHaveLength(2);
    expect(seen[0]).toBeTruthy();
    expect(seen[1]).toBe(seen[0]);
  });

  it('respeta una clave ya puesta (la del outbox manda)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ success: true }));
    vi.stubGlobal('fetch', fetchMock);
    await apiClient('/orders', {
      method: 'POST', retries: 0,
      headers: { 'x-idempotency-key': 'intent-1' },
      body: JSON.stringify({ total: 100 }),
    });
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('x-idempotency-key')).toBe('intent-1');
  });

  it('no la pone en GET', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ success: true }));
    vi.stubGlobal('fetch', fetchMock);
    await apiClient('/orders', { retries: 0 });
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('x-idempotency-key')).toBeNull();
  });
});
