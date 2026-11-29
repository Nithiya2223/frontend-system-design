// workbox-sw.js (service worker source, bundled by your build tool). Needs: npm install workbox-precaching workbox-routing
// workbox-strategies workbox-expiration workbox-cacheable-response workbox-background-sync. API names as in Workbox 7 (VERIFY).
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { registerRoute, NavigationRoute, setCatchHandler } from 'workbox-routing';
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

precacheAndRoute(self.__WB_MANIFEST);                    // the build tool injects the list of hashed files with their revisions
cleanupOutdatedCaches();                                 // delete caches from older Workbox precache versions

registerRoute(({ request }) => request.destination === 'image',
  new CacheFirst({ cacheName: 'images', plugins: [new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 30 * 24 * 3600 }), new CacheableResponsePlugin({ statuses: [200] })] }));
registerRoute(({ url }) => url.pathname.startsWith('/api/feed'),
  new StaleWhileRevalidate({ cacheName: 'feed', plugins: [new ExpirationPlugin({ maxEntries: 30 })] }));
registerRoute(({ url }) => url.pathname.startsWith('/api/account'),
  new NetworkFirst({ cacheName: 'account', networkTimeoutSeconds: 3 }));                // fall back to the cache if the network takes over 3 s
registerRoute(new NavigationRoute(new NetworkFirst({ cacheName: 'pages' })));
setCatchHandler(async ({ request }) => (request.destination === 'document' ? (await caches.match('/offline.html')) : Response.error()));

self.addEventListener('message', (event) => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });
