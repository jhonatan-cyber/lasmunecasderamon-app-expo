

type SentryModule = typeof import('@sentry/react-native');

let _sentryPromise: Promise<SentryModule> | null = null;
let _sentryModule: SentryModule | null = null;

function loadSentry(): Promise<SentryModule> {
  if (_sentryModule) return Promise.resolve(_sentryModule);
  if (!_sentryPromise) {
    _sentryPromise = import('@sentry/react-native').then((mod) => {
      _sentryModule = mod;
      return mod;
    });
  }
  return _sentryPromise;
}

let _sentryEnabled = false;

export function isSentryEnabled(): boolean {
  return _sentryEnabled;
}

export async function initSentry(options?: {
  dsn?: string;
  tracesSampleRate?: number;
}) {
  const dsn = options?.dsn ?? process.env.EXPO_PUBLIC_SENTRY_DSN;

if (!dsn || _sentryEnabled) return;
  const Sentry = await loadSentry();
  Sentry.init({
    dsn,
    environment: __DEV__ ? 'development' : 'production',
    sendDefaultPii: false,

    beforeBreadcrumb: (breadcrumb) => breadcrumb.category === 'console' ? null : breadcrumb,

tracesSampleRate: options?.tracesSampleRate ?? 0,
    profilesSampleRate: 0,

enableAutoSessionTracking: false,

maxBreadcrumbs: 50,

attachScreenshot: false,
    attachViewHierarchy: false,
  });
  _sentryEnabled = true;
}

export async function addBreadcrumb(breadcrumb: {
  message?: string;
  category?: string;
  level?: import('@sentry/react-native').SeverityLevel;
  data?: Record<string, any>;
}) {
  if (!_sentryEnabled) return;
  try {
    const Sentry = await loadSentry();
    Sentry.addBreadcrumb(breadcrumb);
  } catch {

  }
}

export async function captureException(error: any) {
  if (!_sentryEnabled) return;
  try {
    const Sentry = await loadSentry();
    if (error instanceof Error) {
      Sentry.captureException(error);
    } else {
      Sentry.captureMessage(JSON.stringify(_formatPayload(error)));
    }
  } catch {

  }
}

export async function captureMessage(message: string) {
  if (!_sentryEnabled) return;
  try {
    const Sentry = await loadSentry();
    Sentry.captureMessage(message);
  } catch {

  }
}

function _formatPayload(payload: any): any {
  if (!payload) return {};
  if (typeof payload === 'object') {
    try {
      return JSON.parse(JSON.stringify(payload, (_, v) => (v instanceof Error ? v.message : v)));
    } catch {
      return String(payload);
    }
  }
  return payload;
}
