// ISLT PWA service worker — simple cache-first for shell, network for videos
const CACHE = 'islt-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './logo.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);

  // Never cache video/stream traffic or Google Drive
  if (url.hostname.includes('drive.google.com') ||
      url.hostname.includes('youtube.com') ||
      url.hostname.includes('facebook.com')) {
    return;
  }

  // Cache-first for same-origin, network-fallback
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(req).then(cached =>
        cached || fetch(req).then(resp => {
          if (resp && resp.ok && req.method === 'GET') {
            const copy = resp.clone();
            caches.open(CACHE).then(c => c.put(req, copy));
          }
          return resp;
        }).catch(() => cached)
      )
    );
  }
});
