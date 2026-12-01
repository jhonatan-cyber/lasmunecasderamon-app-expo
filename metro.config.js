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

// Expo Go y web no traen el módulo nativo de expo-sqlite: ahí se sirve el
// polyfill en memoria. Dev client y builds nativos resuelven el módulo real,
// del que depende el espejo offline. `EXPO_GO=1` lo pone
// scripts/start-dev-clean-env.js al arrancar con `--go`.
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

// Cada modo arma su propio grafo de módulos; evita reutilizar resoluciones
// cacheadas del otro bundle para expo-sqlite.
config.cacheVersion = `${config.cacheVersion ?? 'expo'}-${isExpoGo ? 'expo-go' : 'native'}`;

// En Windows, cuando el proyecto está en una unidad que no es C:, Metro
// puede no detectar cambios de archivos correctamente. Forzar watchFolders
// para que observe el directorio del proyecto explícitamente.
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
  // RN 0.88 dejó de publicar @react-native/assets-registry, pero el build web
  // de react-native-svg sigue importando `@react-native/assets-registry/registry`.
  // El shim reexpone el registro de RNW con ese nombre. Desde RNW 0.21.4 la
  // ruta `dist/exports/AssetRegistry` volvió a existir, pero se aliasa igual
  // para no depender de rutas internas de RNW.
  // Ver polyfills/react-native-web-asset-registry.js.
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
