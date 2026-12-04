// Service Worker für Boo Bastion.
// Alles zuerst aus dem Netz (neue Versionen kommen sofort an), ohne Netz aus dem Speicher.
// Ausnahme: gebaute Dateien mit Hash im Namen (assets/index-abc123.js) zuerst aus dem Speicher.
const CACHE = 'boobastion-v2';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(CORE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // Nur gebaute Dateien mit Hash im Namen ändern sich nie: die zuerst aus dem Speicher.
  const hashed = /\/assets\/[^/]+-[\w-]{8,}\.(js|css)$/.test(new URL(req.url).pathname);
  if (!hashed) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((r) => r || (req.mode === 'navigate' ? caches.match('./') : r)),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
