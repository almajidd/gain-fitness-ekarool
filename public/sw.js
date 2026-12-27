// Gain Fitness app — offline support. Pages: network first, assets: cache first. API is never cached.
const CACHE = 'gain-fitness-v8';
const CORE = ['./', 'index.html', 'workout.html', 'admin.html', 'css/style.css', 'js/config.js', 'js/common.js', 'js/home.js',
  'assets/logo.jpg', 'assets/icon-192.png', 'assets/icon-512.png', 'manifest.json'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.includes('/api/')) return;
  const sameOrigin = url.origin === location.origin;
  if (req.mode === 'navigate' || (sameOrigin && /\.(html|js|css)$/.test(url.pathname))) {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then((r) => r || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});
