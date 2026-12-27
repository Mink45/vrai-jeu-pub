// Garde tout le jeu sur l'appareil. Changer VERSION à chaque mise à jour.
const VERSION = 'vrai-jeu-2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'three.min.js', 'logic.js', 'scene.js', 'shoot.js', 'shootview.js', 'items.js', 'farm.js', 'farmview.js', 'mount.js', 'mountview.js', 'game.js', 'lilita.woff2', 'nunito700.woff2', 'nunito800.woff2', 'icone-180.png', 'icone-192.png', 'icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('vrai-jeu-') && n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
