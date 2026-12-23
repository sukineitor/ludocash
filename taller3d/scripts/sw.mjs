// Genera sw.js: lista los archivos de la app y les pone una versión según su contenido.
// Ejecutar antes de cada despliegue: node taller3d/scripts/sw.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), files = ['index.html', 'app.webmanifest'];
const walk = d => { for (const e of readdirSync(root + d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (/\.(js|css|webp|png|woff2)$/.test(e.name)) files.push(p); } };
['css', 'js', 'img', 'vendor'].forEach(walk); files.sort();
const h = createHash('sha256'); for (const f of files) h.update(f).update(readFileSync(root + f));
writeFileSync(root + 'sw.js', `// Generado por scripts/sw.mjs: no editar a mano
const CACHE = 'despiece-${h.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])};
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('despiece-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Todo sale de la misma copia para no mezclar versiones; la nueva se descarga aparte y entra en la siguiente visita
  if (e.request.mode === 'navigate') e.respondWith(caches.open(CACHE).then(c => c.match('./')).then(r => r || fetch(e.request)));
  else e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
`); console.log(files.length, 'archivos');
