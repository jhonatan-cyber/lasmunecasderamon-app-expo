const path = require('path');
const http = require('http');
const https = require('https');
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

const config = getSentryExpoConfig(__dirname, { includeWebReplay: false });
const API_PROXY_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL?.trim()
  || 'https://dashboard.xn--lasmuecasderamon-bub.com';
const forcedTslibPath = path.resolve(__dirname, 'node_modules/tslib/tslib.es6.js');
const expoSqlitePolyfill = path.resolve(__dirname, 'polyfills/expo-sqlite.js');
const assetRegistryShim = path.resolve(__dirname, 'polyfills/react-native-web-asset-registry.js');

const isExpoGo = process.env.EXPO_GO === '1';

if (process.platform === 'win32') {
  config.cacheStores = config.cacheStores.map(
    store => new store.constructor({ root: path.join(__dirname, '.expo', 'metro-cache') }),
  );
}

config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules || {}),
  tslib: forcedTslibPath,
};

config.cacheVersion = `${config.cacheVersion ?? 'expo'}-${isExpoGo ? 'expo-go' : 'native'}`;

if (process.platform === 'win32') {
  config.watchFolders = [__dirname];
}

const originalEnhanceMiddleware = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (metroMiddleware, server) => {
  const middleware = originalEnhanceMiddleware
    ? originalEnhanceMiddleware(metroMiddleware, server)
    : metroMiddleware;

  return (req, res, next) => {
    const requestUrl = new URL(req.url || '/', 'http://localhost');
    if (requestUrl.pathname !== '/api' && !requestUrl.pathname.startsWith('/api/')) {
      return middleware(req, res, next);
    }

    const upstreamUrl = new URL(
      `${requestUrl.pathname}${requestUrl.search}`,
      API_PROXY_BASE_URL,
    );
    const transport = upstreamUrl.protocol === 'https:' ? https : http;
    const proxyRequest = transport.request(
      upstreamUrl,
      {
        method: req.method,
        headers: { ...req.headers, host: upstreamUrl.host },
      },
      (proxyResponse) => {
        res.writeHead(proxyResponse.statusCode || 502, proxyResponse.headers);
        proxyResponse.pipe(res);
      },
    );

    proxyRequest.on('error', () => {
      if (res.headersSent) return res.destroy();
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'No se pudo conectar con el backend configurado.' }));
    });
    req.pipe(proxyRequest);
  };
};

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'tslib' || moduleName === 'tslib/modules/index.js') {
    return { type: 'sourceFile', filePath: forcedTslibPath };
  }
  if (moduleName === 'expo-sqlite' && (isExpoGo || platform === 'web')) {
    return { type: 'sourceFile', filePath: expoSqlitePolyfill };
  }

if (
    platform === 'web' &&
    (moduleName === 'react-native-web/dist/exports/AssetRegistry' ||
      moduleName === '@react-native/assets-registry/registry')
  ) {
    return { type: 'sourceFile', filePath: assetRegistryShim };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
