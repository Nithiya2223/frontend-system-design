// service-worker-offline.js (a service worker file, served from your site root): precache the app shell, serve it offline.
const SHELL = 'shell-v3';                                              // change the version when the shell changes
const FILES = ['/', '/app.4f1c9a.js', '/app.7be201.css', '/offline.html'];

self.addEventListener('install', (event) => event.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES))));
self.addEventListener('activate', (event) => event.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== SHELL).map((k) => caches.delete(k))))));   // remove old versions

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {                                      // pages: network first, fall back to the cached shell, then to an offline page
    event.respondWith(fetch(req).catch(async () => (await caches.match('/')) || caches.match('/offline.html')));
    return;
  }
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));      // hashed assets: cache first
});
// Register it from the page: if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
