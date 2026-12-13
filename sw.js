/* Forge's offline support. Each build's files are kept together, all or nothing, and the
   app opens from that kept copy straight away (no waiting on a weak signal). A new build
   arrives through a new worker; the page switches to it at a quiet moment.
   Only Forge's own files under /forge/ are touched; the cloud (Supabase) is never cached. */
const BUILD = '228dcc3faf1a';
const CACHE = 'forge-' + BUILD;
const CORE = ['./', 'app.js?v=' + BUILD, 'vendor/supabase.js?v=' + BUILD, 'manifest.webmanifest'];
const EXTRA = ['icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];
const SCOPE = new URL('./', self.location).pathname;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // all or nothing: if any file fails, this install fails and the old build (complete) stays
    await c.addAll(CORE.map(f => new Request(f, { cache: 'reload' })));
    await Promise.all(EXTRA.map(f => fetch(f, { cache: 'reload' }).then(r => { if (r.ok) return c.put(f, r); }).catch(() => { })));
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
  const nav = req.mode === 'navigate';
  if (nav && url.pathname !== SCOPE && url.pathname !== SCOPE + 'index.html') return;   // other pages: the network as usual
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(nav ? './' : req);   // exact address: a page only ever gets its own build's files
    if (hit) return hit;
    return fetch(req);   // not kept: the network, and nothing is stored (only an install fills the cache)
  })());
});
