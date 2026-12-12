const CACHE_NAME = 'sekine-pwa-v1.3.0';
const APP_VER = '1.3.0';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css?v=' + APP_VER,
  './js/data.js?v=' + APP_VER,
  './js/storage.js?v=' + APP_VER,
  './js/views/home.js?v=' + APP_VER,
  './js/views/prayers.js?v=' + APP_VER,
  './js/views/quran.js?v=' + APP_VER,
  './js/views/dhikr.js?v=' + APP_VER,
  './js/views/charts.js?v=' + APP_VER,
  './js/app.js?v=' + APP_VER,
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        PRECACHE_ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => {
              if (res && res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Network-First with Offline Cache Fallback:
  // Çevrimiçiyken Android/iOS cihazlarda daima en güncel dosyaları getirir,
  // çevrimdışıyken önbellekten kesintisiz çalışır.
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return undefined;
        })
      )
  );
});
