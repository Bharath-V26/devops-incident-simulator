/* ════════════════════════════════════════════════
   OPSBREAKER — PWA GLUE
   Registers the service worker and flushes queued progress
   when connectivity returns.
   ════════════════════════════════════════════════ */

'use strict';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('sw.js')
      .catch((err) => console.warn('SW registration failed', err));
  });
}

// When the network comes back, push any progress that couldn't sync while offline.
window.addEventListener('online', () => {
  if (typeof Api !== 'undefined' && Api.isLoggedIn() && typeof Sync !== 'undefined') {
    Sync.pushNow();
    if (typeof Toast !== 'undefined') Toast.show('Back online — syncing progress…', 'info');
  }
});

window.addEventListener('offline', () => {
  if (typeof Toast !== 'undefined') Toast.show('Offline — progress is saved on this device', 'info');
});
