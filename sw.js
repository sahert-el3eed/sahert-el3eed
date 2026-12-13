/* Sahert El3eed - keeps the whole app on the phone after the first load */
const CACHE = 'sahert-el3eed-v4';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon-180.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('message', function (e) {
  const d = e.data;
  if (!d || d.type !== 'cache' || !d.url) return;
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.add(new Request(d.url, { cache: 'reload' })); }).catch(function () {}));
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;

  if (req.mode === 'navigate') {
    e.respondWith((async function () {
      const cache = await caches.open(CACHE);
      try {
        const fresh = await Promise.race([
          fetch(req),
          new Promise(function (_, rej) { setTimeout(function () { rej(new Error('slow')); }, 4000); })
        ]);
        if (fresh && fresh.ok) cache.put(req, fresh.clone());
        return fresh;
      } catch (err) {
        const hit = (await cache.match(req, { ignoreSearch: true })) ||
                    (await cache.match('./', { ignoreSearch: true })) ||
                    (await cache.match('./index.html', { ignoreSearch: true }));
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }

  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || fetch(req); }));
});
