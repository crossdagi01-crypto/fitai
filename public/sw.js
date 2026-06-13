// Bumped to v2 to invalidate the old stale-while-revalidate cache that
// served outdated HTML pointing at deleted /_next/ chunks (broke hydration).
const CACHE_NAME = 'fitlife-ai-cache-v2';
const STATIC_ASSETS = [
  '/manifest.json',
  '/favicon.ico',
  '/assets/icon-192.png',
  '/assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('Failed to cache all static assets during install:', err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Skip internal next, api, auth, or dev server requests
  if (
    request.url.includes('/api/') ||
    request.url.includes('/auth/') ||
    request.url.includes('/_next/') ||
    request.url.includes('chrome-extension')
  ) {
    return;
  }

  // ── HTML document navigations: ALWAYS network-first ──────────────
  // Never serve a cached HTML document while online. A stale document
  // references old /_next/static/chunks/[hash].js files that no longer
  // exist after a rebuild, which makes hydration fail ("module factory
  // is not available") and leaves the page frozen with no client JS.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/') || caches.match(request)));
    return;
  }

  // ── Static assets: cache-first (safe — these are explicit, stable) ─
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;

      return fetch(request)
        .then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200) {
            return networkResponse;
          }
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
          return networkResponse;
        })
        .catch(() => {
          return new Response('Network error', { status: 408, statusText: 'Network Error' });
        });
    })
  );
});
