// Service worker: app-shell precache + offline serving of saved books and
// the installed Piper voice. Bump SHELL_VERSION whenever shell files change.
const SHELL_VERSION = 'v3';
const SHELL_CACHE = `offline-library-shell-${SHELL_VERSION}`;
const KEEP = new Set([SHELL_CACHE, 'offline-library-books-v1', 'offline-library-tts-v1', 'offline-library-ocr-v1']);

const SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './tts.js',
  './piper-worker.js',
  './pdf-import.js',
  './vendor/pdfjs/pdf.min.mjs',
  './vendor/pdfjs/pdf.worker.min.mjs',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-512.png',
  './library/manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('offline-library-') && !KEEP.has(key)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Catalog: network first so new books appear, cache as fallback.
  if (url.pathname.endsWith('/library/manifest.json')) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) (await caches.open(SHELL_CACHE)).put(req, res.clone());
        return res;
      } catch {
        return (await caches.match(req)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch {
      if (req.mode === 'navigate') return (await caches.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
