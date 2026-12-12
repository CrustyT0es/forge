/* Forge's offline support. Network first (so a new version shows up at once),
   this device's kept copy when the network is down or too slow. Only Forge's
   own files under /forge/ are touched; the cloud (Supabase) is never cached. */
const BUILD = 'd7c90c4538cd';
const CACHE = 'forge-' + BUILD;
const FILES = ['./', 'app.js?v=' + BUILD, 'vendor/supabase.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];
const SCOPE = new URL('./', self.location).pathname;
const SLOW_MS = 5000;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(FILES.map(f => fetch(f, { cache: 'reload' }).then(r => { if (r.ok) return c.put(f, r); }).catch(() => { })));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('forge-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  const nav = req.mode === 'navigate', key = nav ? './' : req;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const net = fetch(nav ? url.origin + url.pathname : req, { cache: 'no-cache' }).then(r => {
      if (r.ok && r.type === 'basic') c.put(key, r.clone()).catch(() => { });
      return r;
    });
    const kept = () => c.match(key, { ignoreSearch: true });
    const slow = new Promise(res => setTimeout(res, SLOW_MS, 'slow'));
    try {
      const first = await Promise.race([net, slow]);
      if (first !== 'slow') {
        if (first.status >= 500) { const k = await kept(); if (k) return k; }
        return first;
      }
      const k = await kept(); if (k) return k;
      return await net;
    } catch (err) {
      const k = await kept(); if (k) return k;
      throw err;
    }
  })());
});
