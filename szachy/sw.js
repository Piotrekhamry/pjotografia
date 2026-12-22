// Żywe szachy – service worker: najpierw sieć (najnowsza wersja), bez zasięgu – z pamięci
const SHELL = 'szachy-shell-v1';
const FILES = ['./', './index.html', './core.js', './figury.js', './scena.js', './gra.js', './lib/three.min.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
const FONTS = /^fonts\.(googleapis|gstatic)\.com$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('szachy-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || (url.origin !== location.origin && !FONTS.test(url.hostname))) return;
  e.respondWith(fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(SHELL).then(c => c.put(req, copy))); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true })
    .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
