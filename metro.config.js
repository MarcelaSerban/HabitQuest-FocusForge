const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Pe web, expo-sqlite folosește un fișier .wasm: îi spunem lui Metro să-l încarce.
config.resolver.assetExts.push('wasm');

// SQLite pe web are nevoie de aceste anteturi (SharedArrayBuffer).
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;
