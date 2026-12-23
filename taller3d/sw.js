// Generado por scripts/sw.mjs: no editar a mano
const CACHE = 'despiece-8f592566e029';
const FILES = ["./","app.webmanifest","css/app.css","img/hatch.webp","img/icon-192.png","img/icon-512.png","img/icon-mask.png","img/moto150.webp","img/moto250.webp","img/mototaxi.webp","img/pickup.webp","img/sedan.webp","img/suv.webp","js/car.js","js/data-codes.js","js/data-moto.js","js/data-parts.js","js/data-symptoms.js","js/engine.js","js/kit.js","js/moto.js","js/scene.js","js/store.js","js/ui.js","js/vehicles.js","vendor/fonts/barlow-latin-400-normal.woff2","vendor/fonts/barlow-latin-500-normal.woff2","vendor/fonts/barlow-latin-600-normal.woff2","vendor/fonts/barlow-semi-condensed-latin-500-normal.woff2","vendor/fonts/barlow-semi-condensed-latin-600-normal.woff2","vendor/three/controls/OrbitControls.js","vendor/three/geometries/RoundedBoxGeometry.js","vendor/three/three.core.min.js","vendor/three/three.module.min.js","vendor/three/utils/BufferGeometryUtils.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('despiece-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Todo sale de la misma copia para no mezclar versiones; la nueva se descarga aparte y entra en la siguiente visita
  if (e.request.mode === 'navigate') e.respondWith(caches.open(CACHE).then(c => c.match('./')).then(r => r || fetch(e.request)));
  else e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
