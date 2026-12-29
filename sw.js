// Guarda solo los archivos de la web para que abra sin conexión. Nunca toca datos de Google.
const C = 'mis-gastos-v2', F = ['./', 'styles.css', 'config.js', 'llama.js', 'google.js', 'app.js', 'figtree.woff2', 'manifest.webmanifest', 'icons/icon-192.png', 'privacidad.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mis-gastos-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(u.origin + u.pathname, k)); } return r; }).catch(() => caches.match(u.origin + u.pathname).then(r => r || Response.error())));
});
