// Oyunun butun dosyalarini telefona kaydeder; ikinci acilistan sonra internet gerekmez.
// SURUM, araclar\play-yap.ps1 tarafindan dosya iceriginden uretilir: icerik degisince yeni surum iner.
const SURUM = '47ef4e668e', ON = 'sahilyolu-', AD = ON + SURUM;
const LISTE = ['./', 'js/core.js', 'js/doku.js', 'js/path.js', 'js/specs.js', 'js/physics.js', 'js/car.js', 'js/cars.js', 'js/world.js', 'js/traffic.js', 'js/audio.js', 'js/post.js', 'js/yaris.js', 'js/dokunmatik.js', 'js/main.js', 'js/uygulama.js', 'gizlilik.html', 'manifest.json', 'ikon/ikon-192.png', 'ikon/ikon-512.png', 'ikon/ikon-maske-512.png', 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(AD).then(c => c.addAll(LISTE.map(u => new Request(u, { cache: 'no-cache' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(a => a.startsWith(ON) && a !== AD).map(a => caches.delete(a)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(AD).then(c => c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' })).then(r => r || fetch(e.request)));
});
