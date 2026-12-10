// Konfiguracja Metro: obsługa expo-sqlite w wersji web (podgląd w przeglądarce).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('wasm');

// SQLite w przeglądarce potrzebuje SharedArrayBuffer, a ten – izolacji origin.
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;
