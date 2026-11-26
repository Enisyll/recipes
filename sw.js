// Keeps the app working without internet.
// After uploading a new index.html, change VERSION (e.g. recipes-v2) so phones pick it up sooner.
const VERSION = 'recipes-v1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => Promise.all(FILES.map(file => cache.add(file).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== VERSION).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Answer from the cache at once and refresh the cache in the background.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const update = caches.open(VERSION).then(cache => fetch(request).then(response => {
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  }));
  event.respondWith(caches.open(VERSION).then(async cache => {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) {
      event.waitUntil(update.catch(() => {}));
      return cached;
    }
    try {
      return await update;
    } catch (error) {
      const page = request.mode === 'navigate' ? await cache.match('./index.html') : null;
      return page || Response.error();
    }
  }));
});
