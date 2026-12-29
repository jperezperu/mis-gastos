{
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const MS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date; return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const shift = (m, k) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + k, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const mn = m => MS[+m.slice(5, 7) - 1], cap = s => s[0].toUpperCase() + s.slice(1);
const HUE = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'], GREY = '#9a8c90';
const DEF = { cats: [['vivienda', 'Vivienda'], ['comida', 'Comida'], ['transporte', 'Transporte'], ['servicios', 'Servicios'], ['salud', 'Salud'], ['educacion', 'Educación'], ['ocio', 'Ocio'], ['compras', 'Compras'], ['deudas', 'Deudas y cuotas'], ['otros', 'Otros'], ['sueldo', 'Sueldo', 'ingreso'], ['extra', 'Ingresos extra', 'ingreso'], ['otrosing', 'Otros ingresos', 'ingreso']].map(([id, n, t = 'gasto']) => ({ id, n, t, lim: 0, off: false })), mons: [{ c: 'PEN', s: 'S/', tc: 1 }] };
const COMMON = { PEN: 'S/', USD: 'US$', EUR: '€', MXN: 'MX$', COP: 'COL$', CLP: 'CLP$', BOB: 'Bs', BRL: 'R$', ARS: 'AR$', GBP: '£' };
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const inapp = /FBAN|FBAV|Instagram|TikTok|musical_ly|; wv\)/.test(navigator.userAgent);
const copy = x => JSON.parse(JSON.stringify(x));
let S = null, view = 'inicio', ym = today().slice(0, 7), tipo = 'gasto', demo = false, email = '', st = '', msg = '', open = false, prompt = null, q = '', lim = 60, tt, last = 0;

const main = () => S.mons[0], cents = r => Math.round(r.monto * r.tc * 100);
const money = (c, s = main().s) => (c < 0 ? '−' : '') + s + ' ' + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
const pct = (a, b) => { if (!b) return '0%'; const p = a / b * 100; return p > 0 && p < 1 ? '<1%' : Math.round(p) + '%'; };
const cat = r => S.cats.find(c => c.id === r.cat)?.n || r.cn || 'Sin categoría';
const hue = id => HUE[S.cats.filter(c => c.t === tipo).findIndex(c => c.id === id)] || GREY;
const all = () => S.rows.concat(S.out), of = p => all().filter(r => r.fecha.startsWith(p)), sum = (a, t) => a.reduce((s, r) => s + (r.tipo === t ? cents(r) : 0), 0);
function num(s) {
  s = String(s).replace(/[^\d.,-]/g, ''); if (!s || s.includes('-')) return NaN;
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c >= 0) s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN;
}
const cash = s => { const v = num(s); return Math.abs(v * 100 - Math.round(v * 100)) < 1e-6 && v < 1e10 ? v : NaN; };
function toast(t) { clearTimeout(tt); const e = $('#toast'); e.textContent = t; e.hidden = false; tt = setTimeout(() => e.hidden = true, 3800); }
const say = e => ({ auth: 'Tu sesión de Google terminó. Vuelve a entrar para guardar.', net: 'No hay conexión. Inténtalo otra vez.', busy: 'Google pide esperar un minuto. Inténtalo otra vez.', missing: 'Ese registro ya no está en tu hoja.', gone: 'No encuentro tu hoja. Vuelve a abrir la web.', columns: 'Las columnas o pestañas de tu hoja cambiaron, así que no la toco. Déjalas como estaban y vuelve a abrir la web.' })[e.code] || 'Google no pudo completar el cambio. Inténtalo otra vez.';

/* datos */
const cache = () => { if (!demo && email) { G.put('data:' + email, { rows: S.rows, cats: S.cats, mons: S.mons, bad: S.bad }); } };
const keepOut = () => demo || G.put('out:' + email, S.out);
const lock = f => navigator.locks ? navigator.locks.request('mis-gastos', f) : f();
let chain = Promise.resolve(); const queue = f => { const p = chain.then(() => lock(f)); chain = p.catch(() => {}); return p; };
async function pull() { const d = await G.load(), sent = new Set(d.rows.map(r => r.id)); S.out = (G.get('out:' + email) || []).filter(r => !sent.has(r.id)); keepOut(); Object.assign(S, d); last = Date.now(); cache(); }
// Primero lee la hoja: así comprueba que las columnas siguen bien antes de escribir.
async function flush() { await pull(); if (S.out.length) { await G.add(S.out); await pull(); } }
async function sync() {
  if (demo) return;
  if (!G.token()) { st = 'auth'; return render(); }
  st = 'busy'; render();
  try { await queue(async () => { if (!open) { await G.open(email, DEF); open = true; } await flush(); }); st = ''; msg = ''; }
  catch (e) { if (e.code === 'gone') open = false; st = e.code === 'auth' ? 'auth' : 'err'; msg = say(e); }
  render();
}
async function online(f) { if (demo) return; if (!G.token()) throw Object.assign(new Error, { code: 'auth' }); await queue(async () => { if (!open) { await G.open(email, DEF); open = true; } await G.load(); await f(); await pull(); }); st = ''; }
function begin(mail) { email = mail; const d = G.get('data:' + mail); S = { ...(d || copy(DEF)), rows: d?.rows || [], out: G.get('out:' + mail) || [], bad: d?.bad || 0 }; }

/* ejemplo: solo en memoria */
function goDemo() {
  demo = true; st = ''; view = 'inicio'; const L = { vivienda: 1400, comida: 900, transporte: 350, servicios: 300, salud: 200, ocio: 300, compras: 300 };
  S = { ...copy(DEF), rows: [], out: [], bad: 0 }; S.cats.forEach(c => c.lim = L[c.id] || 0); S.mons.push({ c: 'USD', s: 'US$', tc: 3.75 });
  const t = today(), y = t.slice(0, 4); let k = 0;
  const a = (m, d, tipo, cat, monto, nota, mon = 'PEN') => { const fecha = m + '-' + pad(d); if (fecha <= t) S.rows.push({ id: 'd' + k++, fecha, tipo, cat, cn: '', monto, nota, mon, tc: mon === 'USD' ? 3.75 : 1 }); };
  for (let i = -1; i < 12; i++) { const m = shift(y + '-01', i), v = [1, .92, 1.1, 1.04, .88, 1.15, 1.3, .95, 1, 1.07, .9, 1.02, 1.2][i + 1], r = x => Math.round(x * v * 10) / 10;
    a(m, 1, 'ingreso', 'sueldo', 4800, 'Sueldo'); if (i % 3 === 1) a(m, 15, 'ingreso', 'extra', 180, 'Trabajo freelance', 'USD'); a(m, 2, 'gasto', 'vivienda', 1400, 'Alquiler'); a(m, 4, 'gasto', 'comida', r(310), 'Mercado'); a(m, 6, 'gasto', 'servicios', r(118), 'Luz y agua'); a(m, 8, 'gasto', 'servicios', 149, 'Internet y celular'); a(m, 10, 'gasto', 'transporte', r(160), 'Taxis'); a(m, 12, 'gasto', 'ocio', r(145), 'Cine y cena'); a(m, 14, 'gasto', 'comida', r(265), 'Mercado'); a(m, 17, 'gasto', 'compras', r(190), 'Ropa'); a(m, 19, 'gasto', 'salud', r(85), 'Farmacia'); a(m, 21, 'gasto', 'transporte', r(130), 'Gasolina'); a(m, 23, 'gasto', 'comida', r(240), 'Menú y ceviche'); a(m, 25, 'gasto', 'ocio', 12, 'Suscripción', 'USD'); }
  render();
}

/* pantallas */
const mes = () => `<div class="mes"><button data-m="-1" aria-label="Mes anterior">←</button><b>${cap(mn(ym))} ${ym.slice(0, 4)}</b><button data-m="1" aria-label="Mes siguiente">→</button></div>`;
const item = r => `<button class="mv" data-e="${esc(r.id)}"><span>${esc(cat(r))}<small>${+r.fecha.slice(8)} ${mn(r.fecha).slice(0, 3)}${r.nota ? ' · ' + esc(r.nota) : ''}${S.out.includes(r) ? ' · Por enviar' : ''}</small></span><span class="${r.tipo === 'ingreso' ? 'in' : ''}">${r.tipo === 'ingreso' ? '+' : '−'}${money(cents(r))}${r.mon !== main().c ? `<small>${esc(money(Math.round(r.monto * 100), S.mons.find(m => m.c === r.mon)?.s || r.mon))}</small>` : ''}</span></button>`;
const order = a => a.map((r, i) => [r, i]).sort((x, y) => y[0].fecha.localeCompare(x[0].fecha) || y[1] - x[1]).map(x => x[0]);
const V = {
  inicio() {
    const r = of(ym), a = sum(r, 'ingreso'), g = sum(r, 'gasto'), n = a - g, l = order(r);
    return `<section class="hero">${mes()}<div class="fig">${n < 0 ? 'Gastaste de más' : 'Te queda este mes'}<b>${esc(money(Math.abs(n)))}</b></div><div class="pet">${llama()}</div><div class="weave"></div></section>
<div class="pad"><div class="duo"><div><small>Ingresos</small><b>${esc(money(a))}</b></div><div><small>Gastos</small><b>${esc(money(g))}</b></div><div><small>Ahorro</small><b>${a ? (n > 0 ? pct(n, a) : '0%') : '–'}</b></div></div>
<div class="sec row"><h2>Movimientos</h2><button class="lnk" data-v="movs">Ver todos</button></div>${l.slice(0, 6).map(item).join('') || '<p class="mut" style="padding:14px 0">Nada registrado este mes. Toca + para empezar.</p>'}</div>`;
  },
  movs: () => `<div class="pad">${mes()}<h2 class="sec" style="margin-top:14px">Movimientos</h2><label>Buscar en ${ym.slice(0, 4)}<input id="q" type="search" value="${esc(q)}" placeholder="Nota, categoría o monto"></label><div id="list">${list()}</div></div>`,
  reporte() {
    const r = of(ym).filter(r => r.tipo === tipo), T = sum(r, tipo), by = {}; r.forEach(x => by[x.cat || x.cn] = (by[x.cat || x.cn] || 0) + cents(x));
    const cs = Object.entries(by).sort((a, b) => b[1] - a[1]), C = 2 * Math.PI * 80; let o = 0;
    const name = id => cat({ cat: id, cn: id });
    const I = sum(of(ym), 'ingreso'), out = sum(of(ym), 'gasto'), mal = I > 0 && out > I;
    const [h, s] = mal ? ['La boa se está comiendo tu plata', `Gastaste ${money(out - I)} más de lo que ganaste.`] : I ? ['Tu cuy come tranquilo', out === I ? 'Gastaste justo lo que ganaste.' : `Te quedan ${money(I - out)} este mes.`] : ['Tu cuy espera su alfalfa', 'Registra tus ingresos del mes para saber cómo vas.'];
    return `<div class="pad">${mes()}<div class="esc ${mal ? 'mal' : ''}"><b>${h}</b><small>${esc(s)}</small>${mal ? boa() : cuy(I > 0)}</div><div class="seg" style="margin-top:20px"><button data-t="gasto" aria-pressed="${tipo === 'gasto'}">Gastos</button><button data-t="ingreso" aria-pressed="${tipo === 'ingreso'}">Ingresos</button></div>
<svg class="donut" viewBox="0 0 200 200" role="img" aria-label="${tipo === 'gasto' ? 'Gastos' : 'Ingresos'} por categoría">${T ? cs.map(([id, v]) => { const n = v / T * C, p = o; o += n; return `<circle cx="100" cy="100" r="80" fill="none" stroke="${hue(id)}" stroke-width="18" stroke-dasharray="${Math.max(n - (cs.length > 1 ? 2.5 : 0), .8)} ${C}" stroke-dashoffset="${-p}" transform="rotate(-90 100 100)"><title>${esc(name(id))}: ${esc(money(v))}, ${pct(v, T)}</title></circle>`; }).join('') : '<circle cx="100" cy="100" r="80" fill="none" stroke="var(--line)" stroke-width="18"/>'}<text x="100" y="92" text-anchor="middle" font-size="12">Total</text><text x="100" y="116" text-anchor="middle" font-size="22" font-weight="600">${esc(money(T))}</text></svg>
${cs.map(([id, v]) => `<div class="bar"><div class="row"><b><i class="dot" style="background:${hue(id)}"></i>${esc(name(id))}</b><span>${esc(money(v))} · ${pct(v, T)}</span></div><div class="tr"><i style="width:${v / T * 100}%;background:${hue(id)}"></i></div></div>`).join('') || '<p class="mut">Nada registrado este mes.</p>'}</div>`;
  },
  plan() {
    const r = of(ym), y = ym.slice(0, 4), bs = S.cats.filter(c => c.t === 'gasto' && c.lim > 0 && !c.off).map(c => ({ c, l: Math.round(c.lim * 100), v: sum(r.filter(x => x.cat === c.id), 'gasto') }));
    let ac = 0; const F = MS.map((n, i) => { const x = of(y + '-' + pad(i + 1)), a = sum(x, 'ingreso'), g = sum(x, 'gasto'); ac += a - g; return { n, m: y + '-' + pad(i + 1), a, g, ac, has: x.length }; }), mx = Math.max(1, ...F.map(f => Math.max(f.a, f.g))), f = F.find(f => f.m === ym);
    const L = bs.reduce((s, b) => s + b.l, 0), U = bs.reduce((s, b) => s + b.v, 0);
    return `<div class="pad">${mes()}<div class="row sec" style="margin-top:14px"><h2>Presupuesto</h2><button class="lnk" data-a="cats">Editar límites</button></div>${L ? `<p class="mut">Usaste ${esc(money(U))} de ${esc(money(L))}, el ${pct(U, L)}.</p>` : '<p class="mut">Pon un límite mensual a las categorías que quieras cuidar.</p>'}
${bs.map(({ c, l, v }) => `<div class="bar ${v > l ? 'over' : ''}"><div class="row"><b>${esc(c.n)}</b><span>${pct(v, l)}</span></div><div class="tr"><i style="width:${Math.min(100, v / l * 100)}%;background:${v > l ? 'var(--acc)' : 'var(--ink)'}"></i></div><small>${esc(money(v))} de ${esc(money(l))}. ${v > l ? 'Te pasaste por ' + esc(money(v - l)) : v === l ? 'Llegaste al límite' : 'Quedan ' + esc(money(l - v))}</small></div>`).join('')}
<h2 class="sec">Flujo de caja de ${y}</h2><p style="margin-top:8px">${cap(f.n)}: entró ${esc(money(f.a))}, salió ${esc(money(f.g))}, neto ${esc(money(f.a - f.g))}. Acumulado del año: ${esc(money(f.ac))}.</p>
<p class="mut" style="margin-top:8px"><i class="dot" style="background:var(--ink)"></i>Entró &nbsp; <i class="dot" style="background:var(--gold)"></i>Salió</p>
<div class="ch">${F.map(f => `<button data-s="${f.m}" aria-pressed="${f.m === ym}" title="${esc(`${cap(f.n)}: entró ${money(f.a)}, salió ${money(f.g)}`)}" aria-label="${esc(`${f.n}: entró ${money(f.a)}, salió ${money(f.g)}`)}"><i style="height:${f.a / mx * 100}%;background:var(--ink)"></i><i style="height:${f.g / mx * 100}%;background:var(--gold)"></i></button>`).join('')}</div><div class="ml" aria-hidden="true">${F.map(f => `<span>${f.n[0].toUpperCase()}</span>`).join('')}</div>
<details><summary>Ver tabla por mes</summary><div class="scroll"><table><thead><tr><th>Mes</th><th>Entró</th><th>Salió</th><th>Neto</th><th>Acumulado</th></tr></thead><tbody>${F.filter(f => f.has).map(f => `<tr><td>${cap(f.n.slice(0, 3))}</td>${[f.a, f.g, f.a - f.g, f.ac].map(v => `<td>${esc(money(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></div>`;
  },
  ajustes: () => `<div class="pad"><h2>Ajustes</h2>
<div class="set row"><div>Categorías y límites<small>Agrega, renombra u oculta</small></div><button class="lnk" data-a="cats">Editar</button></div>
<div class="set row"><div>Monedas<small>Principal: ${esc(main().s)}${S.mons.length > 1 ? '. También ' + esc(S.mons.slice(1).map(m => m.s).join(', ')) : ''}</small></div><button class="lnk" data-a="mons">Editar</button></div>
${G.url() && !demo ? `<div class="set row"><div>Tu hoja de Google<small>${S.bad ? `${S.bad} filas no tienen fecha o monto válido y no se cuentan` : 'Aquí se guardan todos tus datos'}</small></div><a href="${G.url()}" target="_blank" rel="noopener">Abrir</a></div>` : ''}
${alone ? '' : `<div class="set"><div class="row"><div>Tenerla como app<small>${prompt ? 'Queda con su ícono en tu pantalla de inicio' : ios ? 'En Safari, toca Compartir y luego «Agregar a inicio»' : 'En el menú del navegador, elige «Instalar app» o «Agregar a pantalla de inicio»'}</small></div>${prompt ? '<button class="lnk" data-a="install">Instalar</button>' : ''}</div></div>`}
<div class="set row"><div>${demo ? 'Estás en el ejemplo' : 'Tu cuenta'}<small>${demo ? 'Nada se guarda' : esc(email)}</small></div><button class="lnk" data-a="out">${demo ? 'Salir del ejemplo' : 'Cerrar sesión'}</button></div>
<p class="mut" style="padding-top:14px">Versión 4</p>
<p style="padding-top:16px"><a class="lnk" href="privacidad.html">Privacidad</a></p></div>`,
};
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function list() { const k = norm(q.trim()), l = order(k ? of(ym.slice(0, 4)).filter(r => norm(`${r.nota} ${cat(r)} ${r.monto}`).includes(k)) : of(ym)); return (l.slice(0, lim).map(item).join('') || `<p class="mut" style="padding:14px 0">${k ? 'Nada coincide con tu búsqueda.' : 'Nada registrado este mes.'}</p>`) + (l.length > lim ? '<button class="lnk" data-a="more">Ver más</button>' : ''); }
const GLOGO = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
function render() {
  const top = c => { $('#bar').className = c; $('meta[name=theme-color]').content = getComputedStyle($('#bar')).backgroundColor; };
  if (!S) { top('red'); $('#app').innerHTML = `<div class="login"><div class="pet">${llama()}</div><div><h1>Mis gastos</h1><p>Anota lo que gastas y ganas. Todo se guarda en tu propia hoja de Google.</p>${msg ? `<p class="warn" role="alert">${esc(msg)}</p>` : ''}${inapp ? `<p class="warn">Google no deja entrar desde este navegador. Abre esta web en ${ios ? 'Safari' : 'Chrome'}.</p>` : ''}${CONFIG.CLIENT_ID ? `<button class="goog" data-a="login">${GLOGO}Entrar con Google</button>` : ''}<button class="alt" data-a="demo">Ver un ejemplo</button><small>Solo pide permiso para la hoja que crea. <a href="privacidad.html">Privacidad</a></small></div></div>`; return; }
  const note = demo ? ['Datos de ejemplo. Nada se guarda.', 'out', 'Salir'] : st === 'auth' ? [S.out.length ? `Tienes ${S.out.length} por enviar a tu hoja.` : 'Vuelve a entrar para actualizar tu hoja.', 'login', 'Entrar'] : st === 'err' ? [msg, 'sync', 'Reintentar'] : st === 'busy' && !last && !S.rows.length ? ['Preparando tu hoja…'] : null;
  top(note ? 'gold' : view === 'inicio' ? 'red' : '');
  const id = document.activeElement?.id, sel = id === 'q' && document.activeElement.selectionStart;
  $('#app').innerHTML = `${note ? `<div class="note row" role="status"><span>${esc(note[0])}</span>${note[1] ? `<button data-a="${note[1]}">${note[2]}</button>` : ''}</div>` : ''}<main>${V[view]()}</main><nav class="tabs" aria-label="Secciones"><div>${[['inicio', 'Inicio'], ['reporte', 'Reporte'], 0, ['plan', 'Plan'], ['ajustes', 'Ajustes']].map(x => x ? `<button data-v="${x[0]}" ${view === x[0] ? 'aria-current="page"' : ''}>${x[1]}</button>` : '<button class="add" data-a="add" aria-label="Registrar gasto o ingreso">+</button>').join('')}</div></nav>`;
  if (id === 'q' && $('#q')) { $('#q').focus(); $('#q').setSelectionRange(sel, sel); }
}

/* formularios */
const D = $('#dlg'); let F = null;
const show = h => { D.innerHTML = h; if (!D.open) D.showModal(); };
const bad = t => { const e = D.querySelector('.err'); e.textContent = t; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); };
function entry(r) {
  F = r ? { k: 'mov', r, tipo: r.tipo, cat: r.cat } : { k: 'mov', tipo: 'gasto', cat: '' };
  const mons = S.mons.slice(); if (r && !mons.some(m => m.c === r.mon)) mons.push({ c: r.mon, s: r.mon, tc: r.tc });
  const d = r ? null : G.get('draft'); if (d) { F.tipo = d.tipo; F.cat = d.cat; }
  show(`<form novalidate><div class="row"><h2>${r ? 'Editar registro' : 'Nuevo registro'}</h2><button type="button" data-a="close">Cerrar</button></div><div class="seg" id="ft" style="margin-top:8px"></div>
<div class="amt"><label>Monto<input id="fm" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(r ? r.monto.toFixed(2) : d?.monto)}"></label>${mons.length > 1 ? `<label>Moneda<select id="fk">${mons.map(m => `<option value="${esc(m.c)}">${esc(m.s)}</option>`).join('')}</select></label>` : ''}</div>
<label>Categoría</label><div class="chips" id="fc"></div><label>Fecha<input id="ff" type="date" value="${r ? r.fecha : today()}"></label><label>Nota (opcional)<input id="fn" maxlength="200" autocomplete="off" value="${esc(r ? r.nota : d?.nota)}"></label>
<p class="err" role="alert" hidden></p><button class="main" style="margin-top:18px">Guardar</button>${r ? '<button type="button" class="lnk" style="width:100%;margin-top:6px" data-a="del">Borrar</button>' : ''}</form>`);
  if ($('#fk')) $('#fk').value = r ? r.mon : mons.some(m => m.c === d?.mon) ? d.mon : mons[0].c; pick(); if (!r) $('#fm').focus();
}
function pick() {
  $('#ft').innerHTML = [['gasto', 'Gasto'], ['ingreso', 'Ingreso']].map(([t, n]) => `<button type="button" data-ft="${t}" aria-pressed="${F.tipo === t}">${n}</button>`).join('');
  $('#fc').innerHTML = S.cats.filter(c => c.t === F.tipo && (!c.off || c.id === F.r?.cat)).map(c => `<button type="button" data-fc="${esc(c.id)}" aria-pressed="${F.cat === c.id}">${esc(c.n)}</button>`).join('');
}
async function saveMov(btn) {
  const m = cash($('#fm').value), f = !F.r && !F.date ? today() : $('#ff').value, c = S.cats.find(c => c.id === F.cat && c.t === F.tipo);
  if (!(m > 0)) return bad('Escribe un monto mayor que cero, con dos decimales como máximo.'); if (!c) return bad('Elige una categoría.'); if (!/^\d{4}-\d\d-\d\d$/.test(f) || f < '1950') return bad('Elige una fecha.');
  const mon = $('#fk')?.value || F.r?.mon || main().c, tc = F.r?.mon === mon ? F.r.tc : S.mons.find(x => x.c === mon)?.tc || 1;
  const r = { id: F.r?.id || crypto.randomUUID(), fecha: f, tipo: F.tipo, cat: c.id, cn: c.n, monto: m, mon, tc, nota: $('#fn').value.trim() };
  const pend = F.r && S.out.some(x => x.id === r.id);
  if (F.r && !pend) { btn.disabled = true; try { if (demo) S.rows = S.rows.map(x => x.id === r.id ? r : x); else await online(() => G.update(r)); } catch (e) { btn.disabled = false; if (e.code === 'auth') { st = 'auth'; render(); } return bad(say(e)); } }
  else {
    if (demo) S.rows.push(r);
    else { const before = S.out; S.out = (G.get('out:' + email) || []).filter(x => x.id !== r.id).concat(r); if (!keepOut()) { S.out = before; return bad('Tu navegador no deja guardar datos. Sal del modo privado e inténtalo otra vez.'); } }
    G.put('draft', null);
  }
  const was = !!F.r; ym = f.slice(0, 7); D.close(); render(); toast(was ? 'Cambio guardado' : demo || G.token() ? 'Guardado' : 'Guardado en este celular. Entra para enviarlo a tu hoja.'); if (!demo && (S.out.length)) sync();
}
async function delMov(btn) {
  if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Toca otra vez para borrar'; return; }
  const id = F.r.id; btn.disabled = true;
  try { if (demo) S.rows = S.rows.filter(r => r.id !== id); else if (S.out.some(r => r.id === id) && !G.token()) { S.out = S.out.filter(r => r.id !== id); keepOut(); } else await online(async () => { S.out = (G.get('out:' + email) || []).filter(r => r.id !== id); keepOut(); await G.remove(id).catch(e => { if (e.code !== 'missing') throw e; }); }); D.close(); render(); toast('Registro borrado'); }
  catch (e) { btn.disabled = false; bad(say(e)); }
}
function cats() { F = { k: 'cats', l: copy(S.cats) }; drawCats(); }
function drawCats() { show(`<form novalidate><div class="row"><h2>Categorías y límites</h2><button type="button" data-a="close">Cerrar</button></div>${['gasto', 'ingreso'].map(t => `<div class="row" style="margin-top:18px"><b>${t === 'gasto' ? 'Gastos y límite mensual' : 'Ingresos'}</b><button type="button" class="lnk" data-new="${t}">Agregar</button></div>${F.l.map((c, i) => c.t !== t ? '' : `<div class="edt"><input data-i="${i}" data-k="n" maxlength="40" aria-label="Nombre" value="${esc(c.n)}" ${c.off ? 'disabled' : ''}>${t === 'gasto' ? `<input data-i="${i}" data-k="lim" inputmode="decimal" aria-label="Límite de ${esc(c.n)}" placeholder="Sin límite" value="${esc(c.lim || '')}" ${c.off ? 'disabled' : ''}>` : '<span></span>'}<button type="button" data-hide="${i}">${c.off ? 'Mostrar' : 'Ocultar'}</button></div>`).join('')}`).join('')}<p class="err" role="alert" hidden></p><button class="main" style="margin-top:20px">Guardar</button></form>`); }
async function saveCats(btn) {
  const l = []; for (const c of F.l) { const n = String(c.n).trim(), old = S.cats.find(x => x.id === c.id); if (!n) { if (!old) continue; return bad('Hay una categoría sin nombre.'); } const v = String(c.lim || '').trim() ? cash(c.lim) : 0; if (isNaN(v)) return bad(`Revisa el límite de ${n}.`); l.push({ ...c, n, lim: v }); }
  const ren = l.filter(c => S.cats.some(x => x.id === c.id && x.n !== c.n)); btn.disabled = true;
  try { if (demo) S.cats = l; else await online(() => G.saveCats(l, ren)); D.close(); render(); toast('Categorías guardadas'); } catch (e) { btn.disabled = false; bad(say(e)); }
}
function mons() { F = { k: 'mons', l: copy(S.mons) }; drawMons(); }
function drawMons() {
  const used = all().length > 0, free = Object.entries(COMMON).filter(([c]) => !F.l.some(m => m.c === c));
  show(`<form novalidate><div class="row"><h2>Monedas</h2><button type="button" data-a="close">Cerrar</button></div>${used ? `<p class="mut">Tus totales salen en ${esc(F.l[0].s)}. La moneda principal ya no se cambia porque tienes registros.</p>` : `<label>Moneda principal<select id="mm">${Object.entries(COMMON).concat(COMMON[F.l[0].c] ? [] : [[F.l[0].c, F.l[0].s]]).map(([c, s]) => `<option value="${esc(c)}" ${c === F.l[0].c ? 'selected' : ''}>${esc(s)} (${esc(c)})</option>`).join('')}</select></label>`}
${F.l.slice(1).map((m, i) => `<div class="edt" style="align-items:end"><label>1 ${esc(m.s)} equivale en ${esc(F.l[0].s)} a<input data-i="${i + 1}" data-k="tc" inputmode="decimal" value="${esc(m.tc)}" placeholder="0.00"></label><span></span><button type="button" data-rm="${i + 1}">Quitar</button></div>`).join('')}
<label>Agregar otra moneda<select id="ma"><option value="">Elegir</option>${free.map(([c, s]) => `<option value="${c}">${s} (${c})</option>`).join('')}</select></label><p class="mut" style="margin-top:12px">Un tipo de cambio nuevo solo afecta a los registros que hagas después.</p><p class="err" role="alert" hidden></p><button class="main" style="margin-top:18px">Guardar</button></form>`);
}
async function saveMons(btn) {
  const l = F.l.map((m, i) => ({ c: m.c, s: m.s, tc: i ? num(m.tc) : 1 })), b = l.find(m => !(m.tc > 0)); if (b) return bad(`Escribe a cuánto equivale 1 ${b.s}.`); btn.disabled = true;
  try { if (demo) S.mons = l; else await online(() => G.saveMons(l)); D.close(); render(); toast('Monedas guardadas'); } catch (e) { btn.disabled = false; bad(say(e)); }
}

/* acciones */
const A = {
  login: () => { if (inapp) return; G.login({ hint: email }); }, demo: goDemo, sync, add: () => entry(), cats, mons, close: () => D.close(), del: b => delMov(b), more: () => { lim += 60; $('#list').innerHTML = list(); },
  install: async () => { const p = prompt; prompt = null; await p.prompt(); render(); },
  out: () => {
    if (demo) { demo = false; S = null; msg = ''; boot2(); return; }
    if (S.out.length && !A.sure) { A.sure = true; toast(`Tienes ${S.out.length} sin enviar a tu hoja y se perderían. Toca otra vez para cerrar sesión.`); return; }
    A.sure = false; ['data:' + email, 'out:' + email, 'token', 'email', 'draft'].forEach(k => G.put(k, null)); S = null; email = ''; open = false; msg = ''; last = 0; view = 'inicio'; render();
  },
};
$('#app').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.a) return A[d.a](b); if (d.v) { view = d.v; q = ''; lim = 60; render(); scrollTo(0, 0); } if (d.m) { ym = shift(ym, +d.m); lim = 60; render(); $(`[data-m="${d.m}"]`)?.focus(); } if (d.s) { ym = d.s; render(); $(`[data-s="${d.s}"]`)?.focus(); } if (d.t) { tipo = d.t; render(); $(`[data-t="${d.t}"]`)?.focus(); }
  if (d.e) { const r = all().find(r => r.id === d.e); if (r?.ext) toast('Agregaste esta fila en la hoja. Edítala allí.'); else if (r) entry(r); } };
$('#app').oninput = e => { if (e.target.id === 'q') { q = e.target.value; lim = 60; $('#list').innerHTML = list(); } };
D.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.a) return A[d.a](b); if (d.ft) { F.tipo = d.ft; F.cat = ''; pick(); } if (d.fc) { F.cat = d.fc; pick(); draft(); }
  if (d.new) { F.l.push({ id: crypto.randomUUID().slice(0, 8), n: '', t: d.new, lim: 0, off: false }); drawCats(); D.querySelector(`[data-i="${F.l.length - 1}"]`).focus(); } if (d.hide) { F.l[d.hide].off = !F.l[d.hide].off; drawCats(); } if (d.rm) { F.l.splice(d.rm, 1); drawMons(); } };
const draft = () => { if (F?.k === 'mov' && !F.r) G.put('draft', { tipo: F.tipo, cat: F.cat, monto: $('#fm').value, nota: $('#fn').value, mon: $('#fk')?.value }); };
D.oninput = e => { const { i, k } = e.target.dataset; if (k) F.l[i][k] = e.target.value; if (e.target.id === 'ff') F.date = true; draft(); };
D.onchange = e => { if (e.target.id === 'ma' && e.target.value) { F.l.push({ c: e.target.value, s: COMMON[e.target.value], tc: '' }); drawMons(); } if (e.target.id === 'mm') { const c = e.target.value; F.l = [{ c, s: COMMON[c] || c, tc: 1 }]; drawMons(); } };
D.onsubmit = e => { e.preventDefault(); const b = D.querySelector('.main'); if (b.disabled) return; ({ mov: saveMov, cats: saveCats, mons: saveMons })[F.k](b); };
D.addEventListener('close', () => { if (F?.k === 'mov' && !F.r) G.put('draft', null); F = null; });
D.addEventListener('cancel', e => { if (D.querySelector('.main')?.disabled) e.preventDefault(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; if (S && view === 'ajustes') render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && !demo && !D.open && Date.now() - last > 60000 && st !== 'busy') sync(); });
addEventListener('online', () => { if (S && !demo && S.out.length && !D.open) sync(); });

/* inicio */
async function boot2(c) {
  email = G.get('email') || '';
  if (G.token() && c?.ok) { try { email = await G.email(); G.put('email', email); } catch (e) { msg = say(e); if (!email) return render(); } }
  if (!email) return render();
  begin(email); render(); sync();
}
// Cuando hay una versión nueva, la abre sola. Espera si hay un formulario abierto o un cambio enviándose.
function updates() {
  const sw = navigator.serviceWorker, had = !!sw.controller; let done = false;
  const swap = () => { if (D.open || st === 'busy' || demo) return setTimeout(swap, 1000); location.reload(); };
  sw.addEventListener('controllerchange', () => { if (had && !done) { done = true; swap(); } });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
}
function boot() {
  const c = G.capture(); document.querySelectorAll('.pet').forEach(e => e.innerHTML = llama());
  if (c?.error && !c.silent) msg = c.error === 'access_denied' ? 'No diste el permiso, así que no se puede crear tu hoja.' : c.error === 'scope' ? 'Falta marcar el permiso para crear tu hoja. Entra otra vez y acéptalo.' : 'Google no completó el ingreso. Inténtalo otra vez.';
  const em = G.get('email');
  // Renueva el permiso sin mostrar nada. En el ícono de iPhone no, porque saldría de la app.
  if (!c && em && CONFIG.CLIENT_ID && !G.token() && navigator.onLine && !(ios && alone) && Date.now() - (G.get('silent') || 0) > 600000) { G.put('silent', Date.now()); return G.login({ silent: true, hint: em }); }
  const quick = !!c || matchMedia('(prefers-reduced-motion:reduce)').matches, s = $('#splash'), end = () => { s.classList.add('out'); setTimeout(() => s.remove(), 500); };
  s.onclick = end; setTimeout(end, quick ? 500 : 2600);
  if (window.DEMO) goDemo(); else boot2(c);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.DEMO) updates();
}
boot();
}
