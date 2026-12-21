/* OpenTowers service worker: cache the app shell so the game works fully offline.
   Placeholder art outside this scope is never cached or redistributed.
   Network-first so a new deploy reaches installed players on next load,
   with the cache as the offline fallback. */
const CACHE = "opentowers-v7";
const SHELL = ["./", "index.html", "styles.css?v=7", "app.js?v=7", "logic.js?v=7", "art.js?v=7",
  "data/roster.js?v=7", "manifest.webmanifest", "assets/env-dungeon.webp", "assets/env-forest.webp",
  "assets/env-sky.webp", "assets/env-volcano.webp", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (!url.href.startsWith(self.registration.scope)) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() =>
      caches.match(e.request, { ignoreSearch: true })
        .then(hit => hit || caches.match("index.html")))
  );
});
