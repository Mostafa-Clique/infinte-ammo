// Offline cache for the installed app. Bump VERSION on every release so phones pick up the new build.
const VERSION = 'infinite-ammo-__BUILD__';
// Voice recordings live in their own cache that survives releases: their file names carry a hash of the audio.
const VOICES = 'infinite-ammo-vo-1';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest']).then(() => c.add('./vr/').catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== VOICES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first for the page (fresh builds win), cache first for hashed assets, fonts and art.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate';
  const path = new URL(req.url).pathname;
  if (path.includes('/vo/')) {
    if (path.endsWith('.m4a')) {
      e.respondWith(caches.open(VOICES).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok && res.status === 200) c.put(req, res.clone()); return res; }))));
    } else {
      // The list of recordings: fresh when online, cached for offline play.
      e.respondWith(fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VOICES).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.open(VOICES).then((c) => c.match(req)).then((r) => r || Response.error())));
    }
    return;
  }
  e.respondWith(
    isPage
      ? fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req).then((r) => r || caches.match(new URL(req.url).pathname.includes('/vr') ? './vr/' : './index.html')).then((r) => r || Response.error()))
      : caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; })),
  );
});
