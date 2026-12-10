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
async function keepVoices(req, res) {
  try {
    const c = await caches.open(VOICES);
    const list = await res.clone().json();
    await c.put(req, res);
    const files = new Set(Object.values(list.clips || {}).map((x) => x.f));
    if (!files.size) return;
    for (const k of await c.keys()) {
      const name = new URL(k.url).pathname.split('/').pop();
      if (name.endsWith('.m4a') && !files.has(name)) await c.delete(k);
    }
  } catch { /* storage full or a bad list: keep what is there */ }
}
// Network first for the page (fresh builds win), cache first for hashed assets, fonts and art.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate';
  const path = new URL(req.url).pathname;
  if (path.includes('/vo/')) {
    if (path.endsWith('.m4a')) {
      e.respondWith(caches.open(VOICES).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok && res.status === 200) c.put(req, res.clone()).catch(() => {}); return res; }))));
    } else {
      // The list of recordings: fresh when online, cached for offline play.
      // A fresh list also drops recordings it no longer names (re-recorded or cut lines).
      e.respondWith(fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); e.waitUntil(keepVoices(req, copy)); } return res; })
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
