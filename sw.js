// Guarda solo los archivos de la web para que abra sin conexión. Nunca toca datos de Google.
const C = 'mis-gastos-v27', F = ['./', 'styles.css', 'config.js', 'logos.js', 'minka.js', 'sonidos.js', 'logos/yape.svg', 'logos/plin.svg', ...['10a', '10n', '20a', '20n', '50a', '50n', '100a', '100n', '200a', '200n', '1000'].flatMap(b => [`logos/billetes/${b}.svg`, `logos/billetes/${b}-fondo.svg`]), 'google.js', 'correo.js', 'metas.js', 'ropa-datos.js', 'llama.js', 'ropero.js', 'app.js', 'figtree.woff2', 'manifest.webmanifest', 'icons/icon-192.png', 'privacidad.html'];
// Los dibujos pesan más y casi no cambian: viven aparte y no se vuelven a bajar con cada versión. Si uno cambia, sube el número.
const A = 'quipu-arte-1', FA = ['nino', 'llama', 'cuy', 'cuye', 'boa', 'boa-llena', ...['viaje', 'casa', 'moto', 'cel', 'libros', 'colca', 'banda', 'perro'].map(n => 'meta-' + n)].map(n => `arte/${n}.webp`);
const arte = async () => { const c = await caches.open(A); for (const f of FA) if (!await c.match(f)) await c.add(new Request(f, { cache: 'reload' })).catch(() => {}); };
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => (x.startsWith('mis-gastos-') || x.startsWith('quipu-arte-')) && x !== C && x !== A).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// La página lo pide cuando ya cargó, para no demorar la apertura.
self.addEventListener('message', e => { if (e.data === 'arte') e.waitUntil(arte()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/arte/')) { e.respondWith(caches.match(u.origin + u.pathname).then(r => r || fetch(e.request).then(async n => { if (n.ok) { const k = n.clone(); e.waitUntil(caches.open(A).then(c => c.put(u.origin + u.pathname, k))); } return n; }))); return; }
  // Siempre pregunta a la web si hay algo nuevo (sin la copia de 10 minutos del navegador).
  // Si no hay conexión, o tarda más de 4 segundos, usa lo guardado.
  const key = u.origin + u.pathname, saved = () => caches.match(key);
  const net = fetch(key, { cache: 'no-cache' }).then(async r => { if (r.ok) { const k = r.clone(); await (await caches.open(C)).put(key, k); } return r; });
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise(f => setTimeout(f, 4000)).then(saved);
  e.respondWith(Promise.race([net, slow.then(r => r || net)]).catch(async () => (await saved()) || Response.error()));
});
