import { vi } from 'vitest';
import { PROD_API_BASE_URL } from '@lasmunecasderamon/config';

(globalThis as Record<string, unknown>).__DEV__ = true;

const dashboardUrl = (process.env.DASHBOARD_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
process.env.EXPO_PUBLIC_API_BASE_URL = dashboardUrl;

/**
 * `api/base-url.ts` resuelve la URL de la API por origen cuando la plataforma es
 * web (es lo que evita CORS en el navegador). Este arnés corre en node, donde no
 * hay `window`: sin este emulado la resolución caería en PROD_API_BASE_URL y las
 * pruebas hablarían con producción. Con el origen emulado, `DASHBOARD_URL` es la
 * URL real del dashboard contra el que se prueba.
 */
(globalThis as Record<string, unknown>).window = {
    location: { origin: dashboardUrl },
};

// El arnés escribe sondas de idempotencia en el servidor: nunca contra producción.
if (new URL(dashboardUrl).hostname === new URL(PROD_API_BASE_URL).hostname) {
    throw new Error(
        `El arnés de integración no puede correr contra producción (${dashboardUrl}).`,
    );
}

vi.mock('expo-constants', () => ({
    default: { expoConfig: null, manifest: null, sessionId: 'integration', installationId: 'test' },
}));

vi.mock('expo-network', () => ({
    getNetworkStateAsync: vi.fn(() =>
        Promise.resolve({ isConnected: true, isInternetReachable: true, type: 'WIFI' })
    ),
    addNetworkStateListener: vi.fn(() => ({ remove: vi.fn() })),
    NetworkStateType: { NONE: 'NONE', WIFI: 'WIFI', CELLULAR: 'CELLULAR' },
}));

vi.mock('expo-sqlite', () => ({
    openDatabaseSync: vi.fn(() => ({
        execSync: vi.fn(),
        runSync: vi.fn(),
        getFirstSync: vi.fn(() => null),
        getAllSync: vi.fn(() => []),
        withTransactionSync: vi.fn(),
    })),
}));

vi.mock('react-native', () => ({
    Platform: { OS: 'web', select: (obj: any) => obj?.web ?? obj?.default },
}));

vi.mock('expo-local-authentication', () => ({
    hasHardwareAsync: vi.fn(() => Promise.resolve(false)),
    isEnrolledAsync: vi.fn(() => Promise.resolve(false)),
    supportedAuthenticationTypesAsync: vi.fn(() => Promise.resolve([])),
    authenticateAsync: vi.fn(() => Promise.resolve({ success: false })),
    AuthenticationType: {
        FINGERPRINT: 1,
        FACIAL_RECOGNITION: 2,
        IRIS: 3,
    },
}));

const secureStore: Record<string, string> = {};
vi.mock('expo-secure-store', () => ({
    setItemAsync: vi.fn((key: string, value: string) => {
        secureStore[key] = value;
        return Promise.resolve();
    }),
    getItemAsync: vi.fn((key: string) => Promise.resolve(secureStore[key] ?? null)),
    deleteItemAsync: vi.fn((key: string) => {
        delete secureStore[key];
        return Promise.resolve();
    }),
}));

const asyncStore: Record<string, string> = {};
vi.mock('@react-native-async-storage/async-storage', () => ({
    default: {
        getItem: vi.fn((key: string) => Promise.resolve(asyncStore[key] ?? null)),
        setItem: vi.fn((key: string, value: string) => {
            asyncStore[key] = value;
            return Promise.resolve();
        }),
        removeItem: vi.fn((key: string) => {
            delete asyncStore[key];
            return Promise.resolve();
        }),
        clear: vi.fn(() => {
            Object.keys(asyncStore).forEach(key => delete asyncStore[key]);
            return Promise.resolve();
        }),
    },
}));

vi.mock('@/utils/sentry', () => ({
    addBreadcrumb: vi.fn(),
    captureException: vi.fn(),
    captureMessage: vi.fn(),
    initSentry: vi.fn(),
}));
