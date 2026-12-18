// Offline support: try the network first (3 s), fall back to the saved copy. Fonts are kept after the first load.
const C = "gym-v3", FONTS = "gym-fonts-v1", FILES = ["./", "index.html", "programs.json", "version.json", "icon-180.png", "manifest.json"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C && n !== FONTS).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONTS).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res && (res.ok || res.type === "opaque")) c.put(r, res.clone()); return res; }))));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(C);
    try {
      const res = await Promise.race([fetch(r, { cache: "no-cache" }), new Promise((_, no) => setTimeout(no, 3000))]);
      if (res && res.ok) cache.put(r, res.clone());
      return res;
    } catch (err) { return (await cache.match(r, { ignoreSearch: true })) || (await cache.match("index.html")) || Response.error(); }
  })());
});
