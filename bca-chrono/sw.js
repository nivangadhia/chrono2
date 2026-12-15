/* BCA Chrono service worker: fast shell, offline fallback, no personal data. */
'use strict';

const VERSION = 'chrono-v111';
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;

const SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/design.css?v=111',
  './css/themes-special.css?v=111',
  './js/parser.js?v=111',
  './js/weather.js?v=111',
  './js/absences.js?v=111',
  './js/ai.js?v=111',
  './js/legal.js?v=111',
  './js/ics.js?v=111',
  './js/mybca.js?v=111',
  './js/notifications.js?v=111',
  './js/setup.js?v=111',
  './js/pwa.js?v=111',
  './js/app.js?v=111',
  './js/interactions.js?v=111',
  './js/liquid-glass.js?v=111',
  './js/themes-fx.js?v=111',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './favicon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL)
      .then(cache => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
      .catch(error => console.warn('Chrono shell cache incomplete', error))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== SHELL && key !== RUNTIME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function isPrivate(url) {
  return /firebase|googleapis|gstatic|mybca|supabase|formsubmit|jina\.ai|open-meteo|katex|jsdelivr|fonts\./i.test(url.hostname + url.pathname);
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin || isPrivate(url)) return;

  // Navigations: network first so deploys are picked up, shell fallback offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(SHELL).then(cache => cache.put('./index.html', copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match('./index.html').then(cached => cached || caches.match('./')))
    );
    return;
  }

  // Static assets: cache first, refresh in the background.
  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME).then(cache => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
