/* ════════════════════════════════════════════════
   OPSBREAKER — SERVICE WORKER
   App-shell offline cache. Static assets are cache-first;
   /api is always network (never cached); navigations fall
   back to the cached shell when offline.
   Bump CACHE_VERSION whenever precached assets change.
   ════════════════════════════════════════════════ */

'use strict';

const CACHE_VERSION = 'opsbreaker-v1';

// App shell — everything needed to boot the game offline.
const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  // CSS
  'css/main.css',
  'css/terminal.css',
  'css/dashboard.css',
  'css/modals.css',
  'css/landing.css',
  // Data
  'js/data/filesystem.js',
  'js/data/incidents.js',
  'js/data/levels.js',
  'js/data/skilltree.js',
  'js/data/achievements.js',
  'js/data/guest-quiz.js',
  // Core
  'js/core/api.js',
  'js/core/state.js',
  'js/core/sync.js',
  'js/core/terminal.js',
  'js/core/commands.js',
  'js/core/incidents.js',
  'js/core/network-map.js',
  'js/core/pwa.js',
  // UI
  'js/ui/hud.js',
  'js/ui/toast.js',
  'js/ui/modals.js',
  'js/ui/skilltree.js',
  'js/ui/dashboard.js',
  'js/ui/roadmap.js',
  'js/ui/auth.js',
  'js/ui/landing.js',
  'js/ui/boot.js',
  'js/main.js',
  // Icons
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      // Don't let one missing asset abort the whole precache.
      Promise.allSettled(PRECACHE.map((url) => cache.add(url))),
    ).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return; // never cache mutations

  const url = new URL(req.url);

  // Cross-origin (Google Identity, avatars, CDNs) — pass through, don't cache.
  if (url.origin !== self.location.origin) return;

  // API — always hit the network (auth/progress must never be served stale).
  if (url.pathname.startsWith('/api/')) return;

  // Navigations — network first, fall back to the cached app shell offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('index.html').then((r) => r || caches.match('./'))),
    );
    return;
  }

  // Static assets — cache first, then network (and cache the result).
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    }),
  );
});
