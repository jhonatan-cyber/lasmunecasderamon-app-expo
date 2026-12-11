import type { ApiRes } from "@/types/api";
import { createQueueId } from "@/utils/ids";
import logger from "@/utils/logger";
import { API_URL } from "./base-url";
import { applyAuthHeaders, renewSession } from "./auth-interceptor";
import { RetryExhaustedError } from "./errors";
import { logApiCall } from "./log";
import {
  forbiddenError,
  httpError,
  normalizeRequestError,
  readResponseBody,
  unauthorizedError,
} from "./response";
import {
  DEFAULT_TIMEOUT_MS,
  RETRY_HTTP_DELAY_MS,
  defaultRetryCount,
  delay,
  retryBackoffMs,
  shouldRetry,
} from "./retry";
import {
  notifyForbidden,
  notifySessionConfirmed,
  notifyUnauthorized
} from "./token";

function combineSignals(
  externalSignal: AbortSignal | null | undefined,
  internalController: AbortController,
): { signal: AbortSignal; cleanup: () => void } {
  if (!externalSignal) {
    return { signal: internalController.signal, cleanup: () => {} };
  }

if (externalSignal.aborted) {
    internalController.abort();
    return { signal: internalController.signal, cleanup: () => {} };
  }

  const onExternalAbort = () => internalController.abort();

  externalSignal.addEventListener('abort', onExternalAbort, { once: true });

  return {
    signal: internalController.signal,
    cleanup: () => {
      externalSignal.removeEventListener('abort', onExternalAbort);
    },
  };
}

const METODOS_CON_CUERPO = ["POST", "PUT", "PATCH"];

const tieneCuerpo = (method?: string) =>
  METODOS_CON_CUERPO.includes(method?.toUpperCase() || "");

export const apiClient = async <T = ApiRes<unknown>>(
  endpoint: string,
  options: RequestInit & { timeout?: number; retries?: number } = {},
): Promise<T> => {
  const defaultRetries = defaultRetryCount();
  const {
    timeout: customTimeout,
    retries: maxRetries = defaultRetries,
    ...fetchOptions
  } = options;
  const url = `${API_URL}${endpoint}`;
  const headers = new Headers(fetchOptions.headers || {});
  const requestId = headers.get("x-request-id") || `req_${createQueueId()}`;
  headers.set("x-request-id", requestId);
  logger.debug("API request", { url, endpoint, requestId });
  const isFormData =
    fetchOptions.body &&
    typeof fetchOptions.body === "object" &&
    typeof (fetchOptions.body as any).append === "function";

  if (!headers.has("Content-Type") && !isFormData) {
    headers.set("Content-Type", "application/json");
  }

  await applyAuthHeaders(headers, requestId);

if (tieneCuerpo(fetchOptions.method) && !isFormData && !headers.has("x-idempotency-key")) {
    headers.set("x-idempotency-key", createQueueId());
  }

  const config: RequestInit = {
    ...fetchOptions,
    body: fetchOptions.body,
    headers,
  };

  let lastError: any = null;
  let sessionRetried = false;
  const startTime = Date.now();

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      customTimeout ?? DEFAULT_TIMEOUT_MS,
    );

const { signal: combinedSignal, cleanup: cleanupSignals } = combineSignals(
      (config as any).signal,
      controller,
    );

    try {
      const response = await fetch(url, {
        ...config,
        signal: combinedSignal,
      });
      const data = await readResponseBody(response, () => controller.signal.aborted);

      const durationMs = Date.now() - startTime;
      clearTimeout(timeoutId);
      cleanupSignals();

      if (response.status === 401) {
        const refreshed = await renewSession(headers, endpoint, sessionRetried);

        if (refreshed) {
          sessionRetried = true;
          config.headers = headers;
          logApiCall(requestId, endpoint, attempt, maxRetries, response.status, undefined, durationMs);

          attempt--;
          continue;
        }

        notifyUnauthorized();
        logApiCall(
          requestId,
          endpoint,
          attempt,
          maxRetries,
          response.status,
          undefined,
          durationMs,
        );
        throw unauthorizedError(data);
      }

      if (response.status === 403) {

logApiCall(requestId, endpoint, attempt, maxRetries, response.status, undefined, durationMs);
        notifyForbidden();
        throw forbiddenError(response, data);
      }

      if (!response.ok) {
        if (!shouldRetry(null, response.status) || attempt === maxRetries) {
          logApiCall(
            requestId,
            endpoint,
            attempt,
            maxRetries,
            response.status,
            undefined,
            durationMs,
          );
          throw httpError(response, data);
        }
        lastError = new Error(
          data.error || data.message || "Error en la petición API",
        );
        logApiCall(
          requestId,
          endpoint,
          attempt,
          maxRetries,
          response.status,
          lastError,
          durationMs,
        );
        if (attempt < maxRetries) {
          await delay(RETRY_HTTP_DELAY_MS);
          continue;
        }
      }

      logApiCall(
        requestId,
        endpoint,
        attempt,
        maxRetries,
        response.status,
        undefined,
        durationMs,
      );

notifySessionConfirmed();
      return data as T;
    } catch (err: any) {
      clearTimeout(timeoutId);
      cleanupSignals();
      const durationMs = Date.now() - startTime;
      lastError = err;

      if (!shouldRetry(err) || attempt === maxRetries) {
        logApiCall(requestId, endpoint, attempt, maxRetries, undefined, err, durationMs);
        throw normalizeRequestError(err);
      }

      logApiCall(requestId, endpoint, attempt, maxRetries, undefined, err, durationMs);
      if (attempt < maxRetries) {
        await delay(retryBackoffMs(attempt));
      }
    }
  }

  throw lastError || new RetryExhaustedError();
};
