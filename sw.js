// Guarda solo los archivos de la web para que abra sin conexión. Nunca toca datos de Google.
const C = 'mis-gastos-v9', F = ['./', 'styles.css', 'config.js', 'llama.js', 'animales.js', 'minka.js', 'sonidos.js', 'logos/bcp.svg', 'logos/yape.svg', 'logos/scotiabank.svg', 'google.js', 'app.js', 'figtree.woff2', 'manifest.webmanifest', 'icons/icon-192.png', 'privacidad.html'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mis-gastos-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Siempre pregunta a la web si hay algo nuevo (sin la copia de 10 minutos del navegador).
  // Si no hay conexión, o tarda más de 4 segundos, usa lo guardado.
  const key = u.origin + u.pathname, saved = () => caches.match(key);
  const net = fetch(key, { cache: 'no-cache' }).then(async r => { if (r.ok) { const k = r.clone(); await (await caches.open(C)).put(key, k); } return r; });
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise(f => setTimeout(f, 4000)).then(saved);
  e.respondWith(Promise.race([net, slow.then(r => r || net)]).catch(async () => (await saved()) || Response.error()));
});
