// Sieć najpierw, pamięć podręczna jako zapas bez internetu.
const C = 'przesiadka-4';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'icon.svg', 'apple-touch-icon.png', 'manifest.webmanifest', ...Array.from({length: 22}, (_, i) => `auta/${i}.webp`)])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('przesiadka-') && x != C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method != 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request)));
});
