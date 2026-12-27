// Outflow's service worker: keeps the app shell on the phone so it opens fast and can say it's offline.
// Purchases and sign-in always come from the server: nothing under /api is ever cached.
const SHELL = 'outflow-shell-v1';
const ASSETS = 'outflow-assets-v1';
const KEEP = [SHELL, ASSETS];
const PRECACHE = ['/', '/manifest.webmanifest', '/icon-180.png', '/icon-192.png', '/icon-512.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
/** Old hashed builds pile up in the asset cache; keep it to a sensible size. */
const MAX_ASSETS = 60;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => !KEEP.includes(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Data, sign-in and Google's callback: straight to the network, every time.
  if (sameOrigin && url.pathname.startsWith('/api')) return;

  // Pages: the newest version when online, the saved shell when not.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) caches.open(SHELL).then((cache) => cache.put('/', response.clone()));
          return response;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }

  // Built files have a hash in their name, so a saved copy is always right.
  if (sameOrigin && (url.pathname.startsWith('/assets/') || PRECACHE.includes(url.pathname))) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Fonts: use the saved copy at once and refresh it in the background.
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(ASSETS).then((cache) =>
        cache.match(request).then((saved) => {
          const fresh = fetch(request)
            .then((response) => {
              if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
              return response;
            })
            .catch(() => saved);
          return saved || fresh;
        }),
      ),
    );
  }
});

async function cacheFirst(request) {
  const saved = await caches.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(ASSETS);
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ASSETS)).map((key) => cache.delete(key)));
  }
  return response;
}
