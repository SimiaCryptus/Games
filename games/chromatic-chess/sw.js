const CACHE_NAME = 'chromatic-chess-v1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './tokens.css',
  './theme-boot.js',
  './app.webmanifest',
  './favicon.svg',
  './wasm/chromatic_wasm.wasm',
  './audio/soundtrack.tartlet',
  './vendor/tartlet-player.mjs',
  './src/main.js',
  './src/multiplayer.js',
  './src/urlSettings.js',
  './src/difficultySync.js',
  './src/difficultyConfig.js',
  './src/ai/worker.js',
  './src/ai/engineClient.js',
  './src/game/variants.js',
  './src/game/genomes.js',
  './src/color/themeSync.js',
  './src/audio/audioSync.js',
  './src/audio/sfxEngine.js',
  './src/audio/audioManager.js',
  './src/render/pieceIcons2d.js',
  './src/render/view2d.js',
  './src/render/view3d.js',
  './src/render/pieceGeometry.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request)),
  );
});
