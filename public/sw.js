const CACHE_NAME = 'lumadraw-__LUMADRAW_SW_BUILD__';
const PRECACHE_URLS = __LUMADRAW_SW_PRECACHE__;

function getScopePaths() {
  const scope = new URL(self.registration ? self.registration.scope : './', self.location.href);
  return {
    rootPath: scope.pathname,
    indexPath: new URL('index.html', scope).pathname,
    swPath: new URL('sw.js', scope).pathname,
    manifestPath: new URL('manifest.webmanifest', scope).pathname,
    healthPath: new URL('healthz', scope).pathname,
  };
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('lumadraw-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const paths = getScopePaths();
  if (url.pathname === paths.healthPath) return;

  // Network-first for page navigations so app updates always take effect when online,
  // with cached index.html fallback when venue Wi-Fi drops.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(paths.indexPath, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(paths.indexPath).then((cached) => cached || caches.match(paths.rootPath))
        )
    );
    return;
  }

  // Same-origin assets: cache-first with background population for lazy chunks.
  if (url.origin === self.location.origin) {
    if (url.pathname === paths.swPath || url.pathname === paths.manifestPath) return;
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // Google Fonts: stale-while-revalidate so ballroom displays stay styled offline.
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
