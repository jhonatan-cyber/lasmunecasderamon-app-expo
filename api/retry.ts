
export const DEFAULT_TIMEOUT_MS = 10000;

export const RETRY_HTTP_DELAY_MS = 500;

export const defaultRetryCount = (): number => (__DEV__ ? 1 : 3);

export const retryBackoffMs = (attempt: number): number =>
  Math.min(1000 * 2 ** attempt, 10000);

export const shouldRetry = (error: any, statusCode?: number): boolean => {
  if (statusCode === 401 || statusCode === 403) {
    return false;
  }
  if (statusCode && statusCode >= 400 && statusCode < 500) {
    return statusCode === 429;
  }
  if (statusCode && statusCode >= 500) {
    return true;
  }
  if (error?.code === "TIMEOUT" || error?.code === "NETWORK_ERROR") {
    return true;
  }
  if (
    error?.message?.toLowerCase().includes("network") ||
    error?.name === "TypeError"
  ) {
    return true;
  }
  return false;
};

export const delay = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};
