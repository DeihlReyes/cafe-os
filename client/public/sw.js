const CACHE_NAME = 'cafeos-v1';
const MENU_CACHE = 'cafeos-menu-v1';

const APP_SHELL = [
  '/',
  '/pos',
  '/tables',
  '/kitchen',
];

// Install — cache app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

// Activate — clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== MENU_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// Fetch strategy:
//   - /api/menu  → NetworkFirst, fallback to cache (offline menu browsing)
//   - _next/static → CacheFirst (immutable assets)
//   - everything else → NetworkOnly (orders must go live)
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Cache static Next.js assets
  if (url.pathname.startsWith('/_next/static')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(request).then(
          (cached) => cached ?? fetch(request).then((res) => { cache.put(request, res.clone()); return res; })
        )
      )
    );
    return;
  }

  // NetworkFirst for menu API — enables offline browsing
  if (url.pathname === '/api/menu') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          caches.open(MENU_CACHE).then((cache) => cache.put(request, clone));
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // All other requests: network only — let them fail naturally so the UI can show the offline banner
});
