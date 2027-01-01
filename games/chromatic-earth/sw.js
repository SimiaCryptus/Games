const CACHE_NAME = 'chromatic-earth-v1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './tokens.css',
  './themes.js',
  './theme-boot.js',
  './app.webmanifest',
  './favicon.svg',
  './logo.svg',
  './audio/soundtrack.tartlet',
  './vendor/tartlet-player.mjs',
  './wasm/earth_wasm.wasm',
  './packs/earth-historical.json',
  './packs/daisyworld.json',
  './src/main.js',
  './src/urlSettings.js',
  './src/difficultySync.js',
  './src/difficultyConfig.js',
  './src/sim/worker.js',
  './src/sim/simClient.js',
  './src/game/scenarios.js',
  './src/render/globe3d.js',
  './src/render/map2d.js',
  './src/ui/charts.js',
  './src/color/themeSync.js',
  './src/audio/audioManager.js',
  './src/audio/audioSync.js',
  './src/audio/sfxEngine.js',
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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then(
      (cached) =>
        cached ||
        fetch(event.request).then((resp) => {
          if (resp && resp.ok && event.request.url.startsWith(self.location.origin)) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return resp;
        }),
    ),
  );
});
