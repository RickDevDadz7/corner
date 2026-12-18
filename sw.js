// Service worker: app funciona offline. Mude VERSION a cada publicação.
const VERSION = 'ronin-v3.73.4';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'js/app.js', 'js/calc.js', 'js/data.js', 'js/sports.js', 'js/techniques.js', 'js/cloud.js', 'js/sync.js', 'js/rig.js', 'js/scan.js', 'js/menu.js', 'js/foods-taco.js', 'js/routine.js', 'js/exanim.js', 'js/periodize.js', 'js/health.js', 'js/schedule.js', 'js/tour.js', 'js/why.js', 'js/i18n.js', 'js/i18n/en.js', 'js/i18n/es.js', 'js/rtimer.js', 'js/mobility.js', 'js/theme.js', 'js/gps.js', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'vendor/fonts/dela-gothic-one-kanji-400.woff2', 'vendor/fonts/dela-gothic-one-latin-400.woff2', 'vendor/fonts/dela-gothic-one-latin-ext-400.woff2', 'vendor/fonts/fonts.css', 'vendor/fonts/zen-kaku-gothic-new-kanji-400.woff2', 'vendor/fonts/zen-kaku-gothic-new-kanji-500.woff2', 'vendor/fonts/zen-kaku-gothic-new-kanji-700.woff2', 'vendor/fonts/zen-kaku-gothic-new-kanji-900.woff2', 'vendor/fonts/zen-kaku-gothic-new-latin-400.woff2', 'vendor/fonts/zen-kaku-gothic-new-latin-500.woff2', 'vendor/fonts/zen-kaku-gothic-new-latin-700.woff2', 'vendor/fonts/zen-kaku-gothic-new-latin-900.woff2', 'vendor/fonts/zen-kaku-gothic-new-latin-ext-400.woff2', 'vendor/fonts/zen-kaku-gothic-new-latin-ext-500.woff2', 'vendor/fonts/zen-kaku-gothic-new-latin-ext-700.woff2', 'vendor/fonts/zen-kaku-gothic-new-latin-ext-900.woff2',
  'icons/icon-192.png', 'img/tairen/smile.webp', 'img/tairen/thinking.webp', 'img/tairen/thumbs.webp', 'img/tairen/pointing.webp', 'img/tairen/laugh.webp', 'img/tairen/celebrate.webp', 'img/tairen/water.webp', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // API da IA passa direto
  e.respondWith(
    // no-cache: sempre confere com o servidor (ETag), então versão nova chega na hora, sem esperar o cache de 10 min do GitHub Pages
    (e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request, { cache: 'no-cache' })).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
