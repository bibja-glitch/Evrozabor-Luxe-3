const CACHE_VERSION = 'evrozabor-luxe-v2';
const APP_SHELL_CACHE = `app-shell-${CACHE_VERSION}`;

// Файлы, из которых состоит "оболочка" приложения (статика, без данных)
const APP_SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL_FILES))
      .catch((err) => console.warn('SW install cache error:', err))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys
        .filter((key) => key !== APP_SHELL_CACHE)
        .map((key) => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url);

  // Обрабатываем только GET и только свои файлы (тот же источник, что и сайт).
  // Всё остальное — включая запросы к Google Apps Script за данными —
  // service worker вообще не трогает, браузер обрабатывает их как обычно.
  if (event.request.method !== 'GET') return;
  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(APP_SHELL_CACHE)
              .then((cache) => cache.put(event.request, responseClone))
              .catch((err) => console.warn('SW cache.put error:', err));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);
      return cachedResponse || fetchPromise;
    })
  );
});
