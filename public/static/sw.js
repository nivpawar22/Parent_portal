// SuperKids India – Service Worker
const CACHE = 'superkids-v1';

const STATIC_ASSETS = [
  '/',
  '/static/style.css',
  '/static/data.js',
  '/static/app.js',
  '/static/admin.js',
  '/static/management.js',
  '/static/parent.js',
  '/static/school-logo.png',
  '/static/logo.svg',
  '/static/manifest.json',
];

// Install: cache all local assets
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll(STATIC_ASSETS).catch(() => {})
    )
  );
});

// Activate: remove old caches
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: cache-first for local assets, network-first for CDN
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);
  const isLocal = url.origin === self.location.origin;

  if (isLocal) {
    // Cache-first strategy for local files
    e.respondWith(
      caches.match(e.request).then((cached) => {
        if (cached) return cached;
        return fetch(e.request).then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE).then((cache) => cache.put(e.request, clone));
          }
          return response;
        }).catch(() => {
          // Offline fallback: return cached root page
          if (e.request.destination === 'document') {
            return caches.match('/');
          }
        });
      })
    );
  }
  // CDN resources (Tailwind, FontAwesome, Chart.js) — let browser handle normally
});
