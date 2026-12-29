// Escenas de las metas: cada imagen se completa con lo que juntas. p va de 0 a 1.
window.METAS = (() => {
  const u = n => `arte/meta-${n}.webp`, img = (n, x = '') => `<img alt="" src="${u(n)}" ${x}>`, cl = (a, b) => Math.max(0, Math.min(1, (a - b)));
  const L = [['viaje', 'Viaje'], ['casa', 'Casa o depa'], ['moto', 'Carro o moto'], ['cel', 'Celular o laptop'], ['libros', 'Estudios'], ['colca', 'Fondo de emergencia'], ['banda', 'Fiesta o boda'], ['perro', 'Mascota'], ['otra', 'Otra']];
  // cortes de cada pieza, de la primera en aparecer a la última, en % de la imagen
  const alto = l => l.slice(0, -1).map((y, i) => `inset(${l[i + 1]}% 0 ${100 - y}% 0)`);
  const PZ = { casa: alto([100, 63.7, 34.2, 0]), libros: alto([100, 87.8, 79, 68.6, 58.6, 48.3, 38, 27.4, 0]),
    banda: ['polygon(0 25%,26% 25%,26% 100%,0 100%)', 'polygon(26% 25%,49.300% 25%,49.300% 47%,52.900% 49%,52.900% 60.500%,49.300% 62%,49.300% 100%,26% 100%)', 'polygon(49.300% 25%,74% 25%,74% 100%,49.300% 100%,49.300% 62%,52.900% 60.500%,52.900% 49%,49.300% 47%)', 'polygon(74% 25%,100% 25%,100% 100%,74% 100%)'] };
  const NI = [[-20, -10, 70, 75, -60, -10], [35, -15, 80, 70, 60, -20], [-15, 25, 75, 70, -70, 10], [30, 30, 85, 75, 70, 15], [10, 5, 80, 90, 0, -70], [0, 55, 100, 65, 0, 60]];
  const html = k => {
    if (!L.some(x => x[0] === k) || k === 'otra') return `<div class="gq">${quipu(true)}</div>`;
    if (k === 'viaje') return img(k) + NI.map(([x, y, w, h]) => `<div class="n" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></div>`).join('');
    if (PZ[k]) return `<div class="s" style="bottom:1%"></div>${img(k, 'class="f"')}` + (k === 'banda' ? img(k, 'style="clip-path:inset(0 0 75% 0)"') : '') + PZ[k].map((c, i) => `<div class="c"><div class="${k === 'banda' ? 'bra' : ''}" style="inset:0;animation-delay:${-i * .13}s"><img alt="" src="${u(k)}" style="clip-path:${c}"></div></div>`).join('');
    if (k === 'moto') return `<div class="via"></div><div class="c m"><div class="s" style="bottom:5%"></div><div class="rueda" style="inset:0">${img(k)}</div></div>`;
    if (k === 'perro') return `<div class="c m" style="transform-origin:50% 96%"><div class="s" style="bottom:0"></div>${img(k)}</div>`;
    if (k === 'cel') return `<div class="s" style="bottom:9%"></div>${img(k)}<div class="tap" style="inset:0;background:#0b0d12;clip-path:polygon(15.900% 28.800%,29.300% 28.400%,31.600% 68.800%,18.100% 71%)"></div><div class="tap" style="inset:0;background:#0b0d12;clip-path:polygon(34.700% 21.700%,75.300% 24.300%,78.100% 57.500%,37% 60.400%)"></div><div class="luz"></div>`;
    if (k === 'colca') return `<div class="s" style="bottom:4%"></div>${img(k)}<div class="sube" style="left:37.600%;top:45.300%;width:26%;height:32%;clip-path:polygon(3% 0,97% 0,97% 100%,3% 100%)"><i></i></div>`;
  };
  const pon = (e, k, p) => {
    const c = [...e.querySelectorAll('.c')]; if (e.querySelector('.gq')) nudos(e, p);
    if (k === 'viaje') e.querySelectorAll('.n').forEach((n, i) => { const t = cl(p * 1.35, i * .07); n.style.opacity = 1 - t; n.style.transform = `translate(${NI[i][4] * t}%,${NI[i][5] * t}%)`; });
    if (PZ[k]) c.forEach((x, i) => { const t = cl(p * c.length, i); x.style.opacity = t; x.style.transform = k === 'banda' ? `translateY(${(1 - t) * 14}%)` : `translateY(${-(1 - t) * 11}%)`; });
    if (k === 'moto') c[0].style.transform = `translateX(${-46 + 46 * p}%) scale(${.42 + .58 * p})`, c[0].style.transformOrigin = '50% 92%';
    if (k === 'perro') c[0].style.transform = `translateY(${-14 * (1 - p)}%) scale(${.22 + .78 * p})`;
    if (k === 'cel') { e.querySelectorAll('.tap').forEach((t, i) => t.style.opacity = .94 * (1 - cl(p * 2, i))); e.querySelector('.luz').style.opacity = p; }
    if (k === 'colca') e.querySelector('.sube i').style.height = `${(1 - p) * 112}%`;
    if (p >= 1 && !e.dataset.ya) { e.dataset.ya = 1; for (let i = 0; i < 34; i++) { const d = document.createElement('div'); d.className = 'cf'; d.style.cssText = `left:${Math.random() * 100}%;background:${['#f2b01e', '#e0345f', '#fff', '#00b894', '#6a4ce2'][i % 5]};animation-delay:${Math.random() * .6}s`; e.append(d); setTimeout(() => d.remove(), 2700); } }
    if (p < 1) delete e.dataset.ya;
  };
  // El quipu: un nudo por cada 10 %.
  const quipu = grande => { const H = grande ? 190 : 46, B = grande ? 178 : 42, g = grande ? 2.2 : 1; return `<svg class="qp" viewBox="0 0 330 ${H}" aria-hidden="true"><path d="M6 9q80 7 159 0t159 0" stroke="#8d1033" stroke-width="${grande ? 8 : 5}"/>${Array.from({ length: 10 }, (_, i) => { const x = 22 + i * 31.8, y = grande ? 60 + (i * 47) % 90 : 27, b = grande ? B - (i * 29) % 40 : B, h = ['#f2b01e', '#0b7a75', '#e0345f', '#257de0', '#f47230'][i % 5]; return `<path d="M${x} 10V${b}" stroke="${h}" stroke-width="${2.5 * g}" opacity=".35"/><g class="k no"><path d="M${x} 10V${b}" stroke="${h}" stroke-width="${3.5 * g}"/><ellipse cx="${x}" cy="${y}" rx="${6 * g}" ry="${5 * g}" fill="${h}"/><path d="M${x - 4 * g} ${y - 2 * g}q${4 * g} ${4 * g} ${8 * g} ${g}" stroke="#0004" stroke-width="${1.5 * g}"/></g>`; }).join('')}</svg>`; };
  const nudos = (e, p) => e.querySelectorAll('.k').forEach((k, i) => k.classList.toggle('no', p * 10 < i + 1 - 1e-9));
  return { L, html, pon, quipu, nudos };
})();
