// The build replaces this record with the fingerprint and same-origin shell assets.
const build = { version: 'source', urls: [] };
const cacheName = 'namsify-room-' + build.version;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(build.urls)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('namsify-') && key !== cacheName).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('range')) return;

  const route = url.pathname;
  if (request.mode === 'navigate' && /^\/(?:login\/?|signup\/?|app(?:\/.*)?)?$/.test(route)) {
    const fallback = route === '/' ? '/index.html' : '/player.html';
    event.respondWith(fetch(request).catch(() => caches.open(cacheName).then(cache => cache.match(fallback))));
  } else if (build.urls.includes(route) && !url.search) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(request)) || fetch(request)));
  }
});
