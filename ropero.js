// El ropero de la llama de Inicio: qué lleva puesto, dibujarla vestida y la pantalla para cambiarla.
// Lo elegido viaja como texto corto: pelaje,colcha,lentes,aretes,gorro,zapatillas,collar. Vacío es la llama de siempre.
const ROPERO = (() => {
  const TIPOS = [['pelaje', 'Pelaje'], ['colcha', 'Colchas', 'Sin colcha'], ['lentes', 'Lentes', 'Sin lentes'], ['aretes', 'Aretes', 'Sin aretes'], ['gorro', 'Gorros', 'Sin gorro'], ['zap', 'Zapatillas', 'Sin zapatillas'], ['collar', 'Collares', 'Sin collar']];
  const BASE = 'crema,colcha-roja,,are-borla,,,', url = k => `arte/ropa/${k}.webp`, lista = k => k === 'pelaje' ? PELAJE : ROPA[k], hay = (k, id) => lista(k).some(x => x[0] === id);
  const lee = s => { const v = String(s || BASE).split(','); return Object.fromEntries(TIPOS.map(([k], i) => [k, hay(k, v[i]) ? v[i] : k === 'pelaje' ? 'crema' : ''])); };
  const texto = r => { const s = TIPOS.map(([k]) => r[k] || '').join(','); return s === BASE ? '' : s; };

  /* la de Inicio: un solo lienzo que se reusa, para que no se reinicie en cada toque */
  let cv, mini, puesta = null;
  function pet(s, img) {
    if (!cv) { cv = document.createElement('canvas'); mini = Llama(cv, url); }
    if (puesta !== s) { puesta = s; mini.viste(lee(s)).then(falta => { if (falta && puesta === s) puesta = null; }, () => { if (puesta === s) puesta = null; if (cv.isConnected) cv.replaceWith(img); }); }
    return cv;
  }

  /* la pantalla */
  let D, gran, prueba, tipo, fin; const $ = s => D.querySelector(s);
  function crea() {
    D = document.createElement('dialog'); D.id = 'ropero'; D.setAttribute('aria-labelledby', 'rtit');
    D.innerHTML = `<div class="rv"><header><button class="rx" aria-label="Salir sin guardar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2 id="rtit">Viste a tu llama</h2><button class="rs" data-a="sorpresa">Sorpréndeme</button></header><canvas role="img" aria-label="Tu llama con lo que elegiste"></canvas></div>
<div class="ra"><div class="rt" role="group" aria-label="Qué cambiar">${TIPOS.map(([k, n]) => `<button data-t="${k}">${n}</button>`).join('')}</div><div class="ri" role="group" aria-label="Opciones"></div><footer><p class="err" role="alert" hidden>No se pudo cargar. Revisa tu conexión.</p><button class="main">Listo</button></footer></div>`;
    document.body.append(D);
    D.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (b.matches('.rx')) return D.close();
      if (b.matches('.main')) { const f = fin; D.close(); return f(texto(prueba)); }
      if (d.t) { tipo = d.t; b.scrollIntoView({ inline: 'center', block: 'nearest' }); return items(); }
      if (d.a) for (const [k] of TIPOS) { const L = lista(k); let n; do n = L[Math.random() * L.length | 0][0]; while (n === prueba[k]); prueba[k] = n; }
      if (d.k != null) prueba[tipo] = d.k;
      marca(); viste();
    };
    D.addEventListener('close', () => { gran.pausa(true); mini?.pausa(false); });
  }
  const viste = () => { const e = $('.err'), v = r => { e.hidden = !r; }; gran.viste(prueba).then(v, () => v(true)); };
  const marca = () => { D.querySelectorAll('.ri button').forEach(b => b.setAttribute('aria-pressed', (prueba[tipo] || '') === b.dataset.k)); D.querySelectorAll('.rt button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tipo)); };
  function items() {
    const L = lista(tipo), no = TIPOS.find(t => t[0] === tipo)[2], c = $('.ri');
    c.innerHTML = (no ? `<button data-k=""><span class="no"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/></svg></span>${no}</button>` : '') + L.map(i => `<button data-k="${i[0]}"><canvas></canvas>${i[1]}</button>`).join('');
    c.scrollTop = 0; marca(); fotos([...c.querySelectorAll('canvas')], tipo, L);
  }
  // Una por una y con pausas, para que los toques respondan mientras se pintan.
  async function fotos(cs, t, L) { for (let n = 0; n < cs.length && cs[n].isConnected; n++) { await foto(cs[n], t, L[n]).catch(() => {}); await new Promise(f => setTimeout(f)); } }
  // Miniaturas: de los aretes y las zapatillas se muestra solo uno, para que se vea grande.
  async function foto(cv, t, [k, , x, y, w, h]) {
    const c = cv.getContext('2d');
    if (t === 'pelaje') { const i = await Llama.pelo(url, k); cv.width = 264; cv.height = 216; c.drawImage(i, 488, 15, 264, 216, 0, 0, 264, 216); return; }
    const i = await Llama.carga(url(k)), r = t === 'aretes' ? [0, 0, w * .2, h] : t === 'zap' ? [430 - x, 805 - y, 128, 136] : [0, 0, w, h], s = 264 / Math.max(r[2], r[3]);
    cv.width = r[2] * s; cv.height = r[3] * s;
    if (t === 'zap') { c.beginPath(); [[425, 780], ...(k === 'zap-oro' ? [[508, 780], [518, 860], [560, 898]] : [[503, 780], [503, 868], [524, 897], [560, 916]]), [560, 960], [425, 960]].forEach(([a, b]) => c.lineTo((a - x - r[0]) * s, (b - y) * s)); c.clip(); }
    c.drawImage(i, ...r, 0, 0, cv.width, cv.height);
  }
  function abre(s, guarda) {
    if (!D) crea(); prueba = lee(s); tipo = 'pelaje'; fin = guarda; mini?.pausa(true); D.showModal(); $('.rt').scrollLeft = 0; items(); gran ??= Llama($('.rv canvas'), url); gran.pausa(false); viste();
  }
  return { pet, abre, lee, texto };
})();
