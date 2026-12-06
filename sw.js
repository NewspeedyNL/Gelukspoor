const CACHE = "gelukspoor-4f76e3839f";
const FILES = ["./", "index.html", "app.html", "app.js", "kern/kaart.js", "kern/kaart.css", "kern/basis.css", "kern/store.js", "kern/util.js", "kern/teller.js", "kern/doneer.js", "kern/comfort.js", "kern/i18n.js", "kern/taal-en.js", "kern/hulp.js", "taal/start.js", "taal/en.js", "taal/en-kaarten.js", "store.js", "logic.js", "uitleg.js", "cards.js", "engine.js", "dagboek.js", "vragenlijst.js", "vragenlijst.html", "privacy.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/logo.svg", "icons/apple-touch-icon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// netwerk eerst (updates), cache als je offline bent
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
