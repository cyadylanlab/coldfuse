// Keeps the town on the phone after the first visit. The page itself is always checked for a newer copy first; everything else is stored under its own version, so an update only fetches what changed.
const NOW = ["town.bin?v=b343c8af","people.bin?v=717e59ca","sdfA.webp?v=216eb2cb","sdfB.webp?v=bad08389","rec.webp?v=59dab923","alb.webp?v=caff03fa","nor.webp?v=851784d8","sky0.webp?v=2af7d5f2","sky1.webp?v=cd5a2214","leaf.webp?v=22e737e4","bark.webp?v=6a5616e1","bill.webp?v=896e6b22","billn.webp?v=f80e2995","ppl-cloth.webp?v=06d5f012","ppl-faceA.webp?v=432f77f8","ppl-faceB.webp?v=e772787f","ppl-hair.webp?v=e15b86df","rooms1.bin?v=7571af8b","rooms2.bin?v=ac3c3c95","rooms3.bin?v=39b6663c","rooms4.bin?v=6b9e4b1c","rooms5.bin?v=b1a5b085","rooms6.bin?v=329b3b43","homes1.bin?v=e810f6e1","homes2.bin?v=39162689","three.js?v=2583f540","snd.js?v=c870cb91","town.js?v=8febf060"], BOX = 'town';
self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const names = await caches.keys(), old = names.filter(n => n.startsWith('cold-fuse-')); await Promise.all(old.map(n => caches.delete(n)));
  const c = await caches.open(BOX), ok = new Set(NOW); for (const r of await c.keys()) { const u = new URL(r.url); if (u.search && !ok.has(u.pathname.split('/').pop() + u.search)) await c.delete(r); }
  await self.clients.claim(); if (old.length) for (const w of await self.clients.matchAll({ type: 'window' })) if (!w.url.includes('town.html')) { try { await w.navigate(w.url); } catch { } }   // the game that used to live here steps aside
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.search.startsWith('?v=')) { e.respondWith((async () => { const c = await caches.open(BOX), hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()).catch(() => { }); return r; })()); return; }
  if (e.request.mode === 'navigate') e.respondWith((async () => { const c = await caches.open(BOX), key = u.origin + u.pathname; try { const r = await fetch(e.request.url, { cache: 'no-cache' }); if (r.ok) c.put(key, r.clone()).catch(() => { }); return r; } catch (x) { return (await c.match(key)) || Response.error(); } })());
});
