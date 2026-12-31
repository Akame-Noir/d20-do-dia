const CACHE_NAME = 'd20-uesc-v5.2.3';
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/css/01-main.css',
  '/js/01-messages.js',
  '/js/02-dice3d.js',
  '/js/03-app.js',
  '/js/04-roguelike.js',
  '/assets/durandal-boss.png',
  '/assets/durandal-phase2.png',
  '/assets/tycho-boss.png',
  '/assets/tycho-phase2.png',
  '/assets/wrkncacnter-boss.png',
  '/assets/wrkncacnter-phase2.png',
  '/assets/wrkncacnter-phase3.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api/')) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
