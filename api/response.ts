import {
  attachHttpDetails,
  ForbiddenError,
  InvalidResponseError,
  NetworkError,
  TimeoutError,
  UnauthorizedError,
} from './errors';

const abortError = (): Error =>
  Object.assign(new Error('Petición abortada'), { name: 'AbortError' });

export async function readResponseBody(
  response: Response,
  clientAborted: () => boolean,
): Promise<any> {
  if (response.status === 204) return {};
  return response.json().catch((error: unknown) => {
    if ((error as Error)?.name === 'AbortError') throw error;
    if (clientAborted()) throw abortError();
    if (response.ok) throw new InvalidResponseError();
    return {};
  });
}

export function httpError(response: Response, data: any): Error {
  const serverMessage = data?.message || data?.error || `Error ${response.status}`;
  return attachHttpDetails(new Error(serverMessage), {
    status: response.status,
    body: data,
    retryAfter: response.headers.get('Retry-After') ?? undefined,
  });
}

export function unauthorizedError(data: any): UnauthorizedError {
  return new UnauthorizedError(
    data?.error || data?.message || 'Sesión inválida o expirada',
  );
}

export function forbiddenError(response: Response, data: any): ForbiddenError {
  const serverMessage = data?.message || data?.error || 'Sin permiso para esta acción';
  return attachHttpDetails(new ForbiddenError(serverMessage), {
    status: response.status,
    body: data,
  });
}

export function normalizeRequestError(err: any): Error {
  if (err?.name === 'AbortError') return new TimeoutError();

  if (
    err instanceof UnauthorizedError ||
    err instanceof TimeoutError ||
    err instanceof NetworkError
  )
    return err;

  if (!err.type || err.type === 'fetch-failed') {
    if (err.message && !err.message.toLowerCase().includes('fetch')) {
      return err;
    }
    return new NetworkError();
  }

  return err;
}
