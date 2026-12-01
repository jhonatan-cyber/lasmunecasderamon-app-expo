import http from 'node:http';
import https from 'node:https';
import { createRequire } from 'node:module';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PROD_API_BASE_URL } from '@lasmunecasderamon/config';

type MetroRequest = {
  url?: string;
  method?: string;
  headers: Record<string, string>;
  pipe: (destination: unknown) => void;
};

type MetroResponse = {
  headersSent: boolean;
  writeHead: (status: number, headers: Record<string, string>) => void;
  end: (body?: string) => void;
  destroy: () => void;
};

type MetroMiddleware = (request: MetroRequest, response: MetroResponse, next: () => void) => void;

type MetroConfig = {
  server: {
    enhanceMiddleware: (middleware: MetroMiddleware, server: unknown) => MetroMiddleware;
  };
};

const require = createRequire(import.meta.url);
const configPath = require.resolve('../../../metro.config.js');
const proxyRequest = { on: vi.fn() };

afterEach(() => {
  vi.restoreAllMocks();
  delete require.cache[configPath];
  vi.unstubAllEnvs();
});

describe('Metro API proxy', () => {
  it.each([
    ['configured local dashboard', 'http://localhost:3000', 'http:', 'localhost', '3000'],
    ['production dashboard by default', '', 'https:', new URL(PROD_API_BASE_URL).hostname, ''],
  ] as const)('sends web API requests to the %s', (_description, apiBaseUrl, protocol, hostname, port) => {
    vi.stubEnv('EXPO_PUBLIC_API_BASE_URL', apiBaseUrl);
    const httpRequest = vi.spyOn(http, 'request').mockReturnValue(
      proxyRequest as unknown as ReturnType<typeof http.request>,
    );
    const httpsRequest = vi.spyOn(https, 'request').mockReturnValue(
      proxyRequest as unknown as ReturnType<typeof https.request>,
    );
    delete require.cache[configPath];

    const config = require(configPath) as MetroConfig;
    const middleware = config.server.enhanceMiddleware((_request, _response, next) => next(), {});
    const request: MetroRequest = {
      url: '/api/configurations?source=expo-web',
      method: 'GET',
      headers: { authorization: 'Bearer test-token' },
      pipe: vi.fn(),
    };
    const response: MetroResponse = {
      headersSent: false,
      writeHead: vi.fn(),
      end: vi.fn(),
      destroy: vi.fn(),
    };

    middleware(request, response, vi.fn());

    const requestSpy = protocol === 'https:' ? httpsRequest : httpRequest;
    const unusedRequest = protocol === 'https:' ? httpRequest : httpsRequest;
    expect(requestSpy).toHaveBeenCalledOnce();
    expect(requestSpy.mock.calls[0][0]).toMatchObject({
      protocol,
      hostname,
      port,
      pathname: '/api/configurations',
      search: '?source=expo-web',
    });
    expect(unusedRequest).not.toHaveBeenCalled();
    expect(request.pipe).toHaveBeenCalledWith(proxyRequest);
  });
});