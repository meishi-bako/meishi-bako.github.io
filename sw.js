// 画面をこの端末に残して、すぐ開けるようにする（build.js が版の番号を入れる）
// 名刺のデータやサーバーとのやり取りは、ここでは扱わない
const PRE = 'meishi-bako-', CACHE = PRE + '0659ba593e09';
const SHELL = ['index.html', 'app.js', 'style.css', 'manifest.webmanifest', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-192.png', 'icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => { if (!self.registration.active) return self.skipWaiting(); }));  // 初めてのときはすぐ使う
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PRE) && k !== CACHE).map((k) => caches.delete(k)))));
});
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  const key = r.mode === 'navigate' ? 'index.html' : r;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true })).then((m) => m || fetch(r)));
});
