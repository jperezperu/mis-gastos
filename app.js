{
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const MS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date; return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const shift = (m, k) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + k, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const mn = m => MS[+m.slice(5, 7) - 1], cap = s => s[0].toUpperCase() + s.slice(1);
const HUE = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'], GREY = '#9a8c90';
const DEF = { cats: [['vivienda', 'Vivienda'], ['comida', 'Comida'], ['antojos', 'Antojos'], ['transporte', 'Transporte'], ['servicios', 'Servicios'], ['salud', 'Salud'], ['educacion', 'Educación'], ['ocio', 'Ocio'], ['compras', 'Compras'], ['deudas', 'Deudas y cuotas'], ['relacion', 'Relación'], ['otros', 'Otros'], ['sueldo', 'Sueldo', 'ingreso'], ['extra', 'Ingresos extra', 'ingreso'], ['otrosing', 'Otros ingresos', 'ingreso']].map(([id, n, t = 'gasto']) => ({ id, n, t, lim: 0, off: false })), mons: [{ c: 'PEN', s: 'S/', tc: 1 }] };
DEF.meds = [['yape', 'Yape'], ['bcp', 'BCP'], ['tarjeta', 'Tarjeta de crédito'], ['efectivo', 'Efectivo']].map(([id, n]) => ({ id, n, off: false, dia: 0, pag: '' }));
const COMMON = { PEN: 'S/', USD: 'US$', EUR: '€', MXN: 'MX$', COP: 'COL$', CLP: 'CLP$', BOB: 'Bs', BRL: 'R$', ARS: 'AR$', GBP: '£' };
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const inapp = /FBAN|FBAV|Instagram|TikTok|musical_ly|; wv\)/.test(navigator.userAgent);
const copy = x => JSON.parse(JSON.stringify(x));
let S = null, view = 'inicio', ym = today().slice(0, 7), tipo = 'gasto', demo = false, email = '', st = '', msg = '', open = false, prompt = null, q = '', lim = 60, tt, last = 0;

/* cuotas: en la hoja hay una sola fila con el total; aquí cada cuota cuenta en su mes. La primera cae en el mes de la compra. */
function parts(r) {
  const n = r.cuotas; if (!(n > 1) || !r.monto) return [r]; const t = Math.round(r.monto * 100), e = Math.floor(t / n), y = +r.fecha.slice(0, 4), m = +r.fecha.slice(5, 7) - 1, d = +r.fecha.slice(8);
  return Array.from({ length: n }, (_, i) => ({ ...r, monto: (i ? e : t - e * (n - 1)) / 100, fecha: i ? dueIn(y, m + i, d) : r.fecha, k: i + 1 }));
}
const main = () => S.mons[0], cents = r => Math.round(r.monto * r.tc * 100);
const money = (c, s = main().s) => (c < 0 ? '−' : '') + s + ' ' + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
const pct = (a, b) => { if (!b) return '0%'; const p = a / b * 100; return p > 0 && p < 1 ? '<1%' : Math.round(p) + '%'; };
const cat = r => S.cats.find(c => c.id === r.cat)?.n || r.cn || 'Sin categoría';
// Las que llegaron después tienen color propio: así las demás conservan el que ya tenían.
const NUEVAS = { relacion: '#c2255c', antojos: '#0a9fc0' }, tinte = (id, t) => (Object.hasOwn(NUEVAS, id) && NUEVAS[id]) || HUE[S.cats.filter(c => c.t === t && !Object.hasOwn(NUEVAS, c.id)).findIndex(c => c.id === id)] || GREY, hue = id => tinte(id, tipo);
const all = () => S.rows.concat(S.out), of = p => all().flatMap(parts).filter(r => r.fecha.startsWith(p)), sum = (a, t) => a.reduce((s, r) => s + (r.tipo === t ? cents(r) : 0), 0);
// Todo lo que entró menos todo lo que salió, desde el primer registro hasta ese mes.
const acum = m => all().flatMap(parts).reduce((s, r) => s + (r.fecha.slice(0, 7) <= m ? (r.tipo === 'ingreso' ? 1 : -1) * cents(r) : 0), 0);
function num(s) {
  s = String(s).replace(/[^\d.,-]/g, ''); if (!s || s.includes('-')) return NaN;
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c >= 0) s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN;
}
const cash = s => { const v = num(s); return Math.abs(v * 100 - Math.round(v * 100)) < 1e-6 && v < 1e10 ? v : NaN; };
function toast(t, undo) { clearTimeout(tt); const e = $('#toast'); e.textContent = t; if (undo) { const b = document.createElement('button'); b.textContent = 'Deshacer'; b.onclick = () => { e.hidden = true; undo(); }; e.append(b); } e.hidden = false; tt = setTimeout(() => e.hidden = true, undo ? 7000 : 3800); }
// Registrar es un Inti de oro, sin cara, que rueda; Ajustes es una chakana.
// El giro depende del reloj, así que no vuelve a empezar al cambiar de pestaña.
const INTI = () => `<svg class="inti" viewBox="0 0 80 80" aria-hidden="true"><g class="rayos" style="animation-delay:-${Math.round(performance.now() % 16000)}ms"><g fill="var(--gold)" stroke="#a86d08" stroke-width=".8" stroke-linejoin="round">${[...Array(16)].map((_, i) => `<path transform="rotate(${i * 22.5} 40 40)" d="${i % 2 ? 'M37 19q4.500-3.500 .5-8t3.500-9q-1.500 4.500 2 8.500t0 8.500z' : 'M34.500 19L40 1l5.500 18z'}"/>`).join('')}<circle cx="40" cy="40" r="24.500" stroke-width="1.200"/></g><circle cx="40" cy="40" r="21" fill="none" stroke="#b3123d" stroke-width="2.600" stroke-dasharray="4 4.247"/><circle cx="40" cy="40" r="17.500" fill="#ffc93c" stroke="#a86d08"/></g><path d="M34.6 25.6L45.4 25.6L45.4 30.1L49.9 30.1L49.9 34.6L54.4 34.6L54.4 45.4L49.9 45.4L49.9 49.9L45.4 49.9L45.4 54.4L34.6 54.4L34.6 49.9L30.1 49.9L30.1 45.4L25.6 45.4L25.6 34.6L30.1 34.6L30.1 30.1L34.6 30.1z" fill="#b3123d" stroke="#7d0c2a" stroke-width=".8" stroke-linejoin="round"/><path d="M37.9 30.5h4.2v7.4h7.4v4.2h-7.4v7.4h-4.2v-7.4h-7.4v-4.2h7.4z" fill="#ffd45c"/></svg>`;
const CHAK = '<svg class="chak" viewBox="0 0 32 32" aria-hidden="true"><path d="M12 2h8v5h5v5h5v8h-5v5h-5v5h-8v-5H7v-5H2v-8h5V7h5z" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round"/><circle cx="16" cy="16" r="4" fill="var(--gold)" stroke="currentColor" stroke-width="2"/></svg>';
const OJO = off => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12q4-7 10-7t10 7q-4 7-10 7t-10-7z"/><circle cx="12" cy="12" r="3"/>${off ? '<path d="M4 3l16 18"/>' : ''}</svg>`;
// Ocultar y borrar, iguales en categorías y en medios de pago.
const botes = (x, i) => `<button type="button" class="ojo" data-hide="${i}" aria-label="${x.off ? 'Mostrar' : 'Ocultar'} ${esc(x.n || 'esto')}">${OJO(x.off)}</button><button type="button" class="tacho" data-del="${i}" aria-label="Borrar ${esc(x.n || 'esto')}">${BIN}</button>`;
const ido = (x, i, u) => `<div class="edt dos ido"><span><b>${esc(x.n)}</b><small>Se borra al guardar.${u ? ` ${u === 1 ? 'Su registro se queda.' : `Sus ${u} registros se quedan.`}` : ''}</small></span><button type="button" data-del="${i}">Deshacer</button></div>`;
const BIN = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';

/* gastos compartidos: el monto es solo tu parte; «cuenta» es el total y «debe» quién te debe, en texto que se lee en la hoja */
const sym = r => S.mons.find(m => m.c === r.mon)?.s || r.mon;
function people(r) { // null si alguien cambió el texto en la hoja y ya no se entiende
  const l = []; for (const p of (r.debe || '').split(';')) { if (!p.trim()) continue; const m = p.match(/^\s*(.+?):\s*([\d.,]+)\s*(\(pagad[oa]\))?\s*$/i), v = m ? num(m[2]) : NaN; if (!(v > 0)) return null; l.push({ n: m[1], c: Math.round(v * 100), paid: !!m[3] }); } return l;
}
const debt = l => l.map(p => `${p.n}: ${(p.c / 100).toFixed(2)}${p.paid ? ' (pagado)' : ''}`).join('; ');
const owed = r => (people(r) || []).reduce((s, p) => s + (p.paid ? 0 : p.c), 0);
const owedAll = () => all().reduce((s, r) => s + Math.round(owed(r) * r.tc), 0);
const forOther = r => !r.monto && r.cuenta > 0;
/* logos: solo identifican el banco que la persona escribió. Con logo ya no se repite la palabra; queda para lectores de pantalla. */
const BANK = [[/\byape\b/i, 'yape', 'Yape'], [/\bplin\b/i, 'plin', 'Plin'], [/scotia\w*/i, 'scotiabank', 'Scotiabank'], [/\bbcp\b/i, 'bcp', 'BCP'], [/\binterbank\b|\bibk\b/i, 'interbank', 'Interbank'], [/\bbbva\b/i, 'bbva', 'BBVA'], [/\befectivo\b/i, 'efectivo', 'Efectivo']], bank = n => BANK.find(b => b[0].test(n || ''));
// El efectivo se dibuja con el billete que le toca según cuánto hay. Una vez que se abre la app sale la familia antigua y la siguiente, la nueva.
const FAMI = (() => { try { const v = localStorage.getItem('mg:billete') === 'n' ? 'a' : 'n'; localStorage.setItem('mg:billete', v); return v; } catch { return 'a'; } })();
const billete = n => { const m = S?.meds.find(m => m.n === n), x = m ? saldo(m) : null; return x != null && x > 100000 ? '1000' : (x == null || x >= 20000 ? 200 : x >= 10000 ? 100 : x >= 5000 ? 50 : x >= 2000 ? 20 : 10) + FAMI; };
const logo = n => { const b = bank(n); return !b ? '' : b[1] === 'efectivo' ? `<img class="logo efectivo" src="logos/billetes/${billete(n)}.svg" alt="Efectivo">` : b[1] === 'yape' || b[1] === 'plin' ? `<img class="logo ${b[1]}" src="logos/${b[1]}.svg" alt="${b[2]}">` : `<svg class="logo ${b[1]}" role="img" aria-label="${b[2]}"><use href="#l-${b[1]}"/></svg>`; };
const short = n => { const b = bank(n); if (!b) return n; const x = n.replace(b[0], ' ').replace(/\s+/g, ' ').trim(); return /d[eé]bito/i.test(x) ? 'Débito' : /^(tarjeta|tc|cr[eé]dito)( de)?( cr[eé]dito)?( de| del)?$/i.test(x) ? '' : x.replace(/^(de|del|con|cuenta)\s+/i, ''); };
// Una tarjeta de crédito se dibuja como tarjeta, con el logo de su banco y el diseño que elija cada persona.
const DIS = [['platino', 'Platino'], ['clasica', 'Clásica'], ['oro', 'Oro'], ['black', 'Black']];
const plast = (n, d) => `<span class="tj ${DIS.some(x => x[0] === d) ? d : 'platino'}" role="img" aria-label="${esc(n)}">${logo(n).replace(/ role="img" aria-label="\w+"/, ' aria-hidden="true"')}</span>`;
const tag = n => `<span class="tag">${isCred(n) ? plast(n, S.meds.find(m => m.n === n)?.dis) : logo(n)}${short(n) ? `<span>${esc(short(n))}</span>` : ''}</span>`;
/* tarjetas: día de pago y hasta qué vencimiento está pagada */
const isCard = m => m.dia > 0 || /tarjeta|cr[eé]dito|visa|master|amex/i.test(m.n) && !/d[eé]bito/i.test(m.n), isCred = n => !!n && isCard(S.meds.find(m => m.n === n) || { n });
const dueIn = (y, m, d) => { const x = new Date(y, m, 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(Math.min(d, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()))}`; };
function dues(d, from) { const y = +from.slice(0, 4), m = +from.slice(5, 7) - 1; return [-1, 0, 1, 2].map(k => dueIn(y, m + k, d)); }
const lastDue = d => dues(d, today()).filter(x => x < today()).at(-1), nextDue = m => m.pag ? dues(m.dia, m.pag).find(x => x > m.pag) : dues(m.dia, today()).find(x => x >= today());
const daysTo = f => Math.round((Date.parse(f) - Date.parse(today())) / 864e5), day = f => `${+f.slice(8)} de ${mn(f)}`;
const cards = () => S.meds.filter(m => !m.off && m.dia > 0).map(m => ({ m, f: nextDue(m) })).map(x => ({ ...x, k: daysTo(x.f) })).sort((a, b) => a.k - b.k);
const when = ({ f, k }) => k < 0 ? `Venció el ${day(f)}` : k === 0 ? 'Vence hoy' : k === 1 ? 'Vence mañana' : `Vence el ${day(f)}, en ${k} días`;
const fecha = r => `${+r.fecha.slice(8)} ${mn(r.fecha).slice(0, 3)}`;
const say = e => ({ auth: 'Tu sesión de Google terminó. Vuelve a entrar para guardar.', net: 'No hay conexión. Inténtalo otra vez.', busy: 'Google pide esperar un minuto. Inténtalo otra vez.', missing: 'Ese registro ya no está en tu hoja.', gone: 'No encuentro tu hoja. Vuelve a abrir la web.', columns: 'Las columnas o pestañas de tu hoja cambiaron, así que no la toco. Déjalas como estaban y vuelve a abrir la web.' })[e.code] || 'Google no pudo completar el cambio. Inténtalo otra vez.';

/* saldos: la persona escribe cuánto tiene; se guarda lo que había al empezar ese día y desde ahí suma y resta cada registro.
   En una tarjeta de crédito el saldo es lo que debe. Lo prestado sale completo de la cuenta y vuelve cuando se cobra. */
const TR = () => S.tras.concat(S.outT), acct = n => { let m = S.meds.find(m => m.n === n); for (let i = 0; m && !isCard(m) && m.con && i < 4; i++) { const x = S.meds.find(x => x.n === m.con && !isCard(x)); if (!x || x === m) break; m = x; } return m; };
const own = m => !isCard(m) && acct(m.n) === m, accts = () => S.meds.filter(m => !m.off && own(m)), full = r => Math.round((r.cuenta || r.monto) * r.tc * 100);
const move = (m, from, to = today()) => { const on = f => f >= from && f <= to; return all().reduce((s, r) => s + (on(r.fecha) && acct(r.med) === m ? (r.tipo === 'ingreso' ? 1 : -1) * full(r) : 0), 0) + TR().reduce((s, t) => s + (on(t.fecha) ? Math.round(t.monto * 100) * ((acct(t.a) === m) - (acct(t.de) === m)) : 0), 0); };
const saldo = m => m?.desde ? Math.round(m.base * 100) + (isCard(m) ? -1 : 1) * move(m, m.desde) : null, some = () => S.meds.some(m => !m.off && m.desde);
const baseFor = (m, c) => ({ base: (c - (isCard(m) ? -1 : 1) * move(m, today())) / 100, desde: today() });
/* corte: hasta el día de corte la compra entra en ese estado de cuenta; el pago es el primer vencimiento después del corte */
const corteDe = (m, f) => dues(m.corte, f).find(x => x >= f), pagoDe = (m, c) => dues(m.dia, c).find(x => x > c), dm = f => `${+f.slice(8)} ${mn(f).slice(0, 3)}`;
const cicloDe = (m, venc) => dues(m.corte, venc).filter(x => x < venc).at(-1);
function facturado(m, c) { const p = dues(m.corte, c).filter(x => x < c).at(-1); return all().filter(r => acct(r.med) === m).flatMap(r => parts({ ...r, monto: r.cuenta || r.monto })).reduce((s, r) => s + (r.fecha > p && r.fecha <= c ? (r.tipo === 'gasto' ? 1 : -1) * cents(r) : 0), 0); }

/* fotos: se achican en el dispositivo y esperan aquí hasta subir a Drive */
const DB = f => new Promise((ok, no) => { const o = indexedDB.open('mis-gastos', 1); o.onupgradeneeded = () => o.result.createObjectStore('fotos'); o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction('fotos', 'readwrite'), q = f(t.objectStore('fotos')); t.oncomplete = () => { o.result.close(); ok(q?.result); }; t.onerror = t.onabort = () => { o.result.close(); no(t.error); }; }; });
let PH = new Set(); const DEMOPH = {}, pk = id => email + '|' + id;
const loadPH = async mail => { const l = await DB(s => s.getAllKeys()).catch(() => []); if (mail === email) PH = new Set(l.filter(k => k.startsWith(mail + '|')).map(k => k.slice(mail.length + 1))); };
const putPH = async (id, v) => { await DB(s => s.put(v, pk(id))); PH.add(id); }, getPH = id => DB(s => s.get(pk(id))), delPH = async id => { await DB(s => s.delete(pk(id))); PH.delete(id); };
async function shrink(file) {
  const u = URL.createObjectURL(file); try { const i = new Image; i.src = u; await i.decode(); const k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); const b = await new Promise(f => c.toBlob(f, 'image/jpeg', .8)); if (!b) throw 0; return b; } finally { URL.revokeObjectURL(u); }
}
async function sendPhotos() {
  for (const id of [...PH]) {
    const r = S.rows.find(r => r.id === id); if (!r) { if (!S.out.some(r => r.id === id)) await delPH(id); continue; }
    const p = await getPH(id); if (!p) { PH.delete(id); continue; }
    if (!p.fid) { p.fid = await G.upload(new Blob([p.buf], { type: 'image/jpeg' }), `${r.fecha} ${cat(r)}.jpg`); await putPH(id, p); }
    const old = r.foto; await G.setPhoto(id, G.link(p.fid)); await delPH(id); if (old) await G.trash(old, true); await pull();
  }
}

/* datos */
const cache = () => { if (!demo && email) { G.put('data:' + email, { rows: S.rows, cats: S.cats, mons: S.mons, meds: S.meds, subs: S.subs, tras: S.tras, metas: S.metas, bad: S.bad }); } };
const keepOut = () => demo || G.put('out:' + email, S.out), keepT = () => demo || G.put('outt:' + email, S.outT), waiting = () => S.out.length + S.outT.length;
const lock = f => navigator.locks ? navigator.locks.request('mis-gastos', f) : f();
let chain = Promise.resolve(); const queue = f => { const p = chain.then(() => lock(f)); chain = p.catch(() => {}); return p; };
async function pull() { const d = await G.load(), sent = new Set(d.rows.map(r => r.id)), st2 = new Set(d.tras.map(t => t.id)); S.outT = (G.get('outt:' + email) || []).filter(t => !st2.has(t.id)); keepT(); S.out = (G.get('out:' + email) || []).filter(r => !sent.has(r.id)); keepOut(); Object.assign(S, d); last = Date.now(); cache(); }
// Primero lee la hoja: así comprueba que las columnas siguen bien antes de escribir.
async function flush() { await pull(); if (S.out.length) { await G.add(S.out); await pull(); } if (S.outT.length) { await G.addT(S.outT); await pull(); } if (PH.size) await sendPhotos(); await recur(); }
/* gastos que se repiten: se anotan al abrir la app con conexión. El ID lleva el mes, así dos celulares no anotan dos veces lo mismo. */
const subAt = (s, i) => { const y = +s.hasta.slice(0, 4), m = +s.hasta.slice(5, 7) - 1; return s.cada === 'año' ? dueIn(y + i, s.mes - 1, s.dia) : dueIn(y, m + i, s.dia); };
const subDues = s => { const l = [], t = today(); for (let i = 1; i < 400 && subAt(s, i) <= t; i++) l.push(subAt(s, i)); return l; };
const subOf = r => S.subs.find(s => s.o === r.id || r.id.startsWith(`fijo-${s.id}-`));
const subRow = (s, f) => ({ id: `fijo-${s.id}-${f.slice(0, 7)}`, fecha: f, tipo: 'gasto', cat: s.cat, cn: S.cats.find(c => c.id === s.cat)?.n || s.cn, monto: s.monto, mon: s.mon, tc: S.mons.find(m => m.c === s.mon)?.tc || 1, nota: s.n, med: s.med, cuenta: s.cuenta || 0, debe: s.debe || '', foto: '', cuotas: 0 });
async function recur() {
  const due = S.subs.filter(s => !s.off).map(s => ({ s, l: subDues(s) })).filter(x => x.l.length); if (!due.length) return;
  const have = new Set(S.rows.map(r => r.id)), rows = due.flatMap(({ s, l }) => l.map(f => subRow(s, f))).filter(r => !have.has(r.id));
  const subs = S.subs.map(s => { const d = due.find(x => x.s.id === s.id); return d ? { ...s, hasta: d.l.at(-1) } : s; });
  if (demo) { S.rows.push(...rows); S.subs = subs; } else { if (rows.length) await G.add(rows); await G.saveSubs(subs); await pull(); }
  if (rows.length) toast(rows.length === 1 ? `Se anotó solo: ${rows[0].nota}, ${money(Math.round(rows[0].monto * 100), sym(rows[0]))}` : `Se anotaron solos ${rows.length} gastos fijos: ${[...new Set(rows.map(r => r.nota))].join(', ')}`);
}
async function sync() {
  if (demo) return;
  if (!G.token()) { st = 'auth'; return render(); }
  st = 'busy'; render();
  try { await queue(async () => { if (!open) { await G.open(email, DEF); open = true; } await flush(); await nuevas().catch(() => {}); }); st = ''; msg = ''; ropaSync(); busca(); }
  catch (e) { if (e.code === 'gone') open = false; st = e.code === 'auth' ? 'auth' : 'err'; msg = say(e); }
  render();
}
// «Relación» y «Antojos» llegaron después: se agregan una sola vez a las hojas que ya existían. La marca queda en la hoja, así no vuelven si las borran.
async function nuevas() {
  for (const [id, marca, tras] of [['relacion', 'rel', ''], ['antojos', 'ant', 'comida']]) {
    const k = id + ':' + email; if (G.get(k)) continue; if (await G.marca(marca)) { G.put(k, 1); continue; }
    const x = DEF.cats.find(c => c.id === id);
    if (!S.cats.some(c => c.id === id || c.t === 'gasto' && norm(c.n) === norm(x.n))) { const l = S.cats.slice(), a = l.findIndex(c => c.id === tras), o = l.findIndex(c => c.id === 'otros'); l.splice(a >= 0 ? a + 1 : o >= 0 ? o : l.length, 0, { ...x }); await G.saveCats(l, []); await pull(); }
    await G.marcar(marca, '1'); G.put(k, 1);
  }
}
// Ropa y pelaje de la llama. «p» marca lo que falta mandar a Google; si no falta nada, vale lo que diga la hoja. Si falla, se reintenta en la próxima conexión.
let ropaDemo = '', ropaCola = Promise.resolve(); const ropa = () => demo ? ropaDemo : G.get('llama:' + email)?.v || '';
const ropaSync = () => ropaCola = ropaCola.then(async () => {
  if (demo || !email || !open || !G.token()) return; const k = 'llama:' + email, a = G.get(k);
  if (a?.p) { await G.setLlama(a.v); if (G.get(k)?.v === a.v) G.put(k, a.v ? { v: a.v } : null); return; }
  const v = ROPERO.texto(ROPERO.lee(await G.llama())), b = G.get(k); if (k !== 'llama:' + email || b?.p || v === (b?.v || '')) return; G.put(k, v ? { v } : null); if (view === 'inicio' && !demo) render();
}).catch(() => {});
const vestir = () => ROPERO.abre(ropa(), v => { SND.play('listo'); if (v === ropa()) return; if (demo) ropaDemo = v; else { G.put('llama:' + email, { v, p: 1 }); ropaSync(); } render(); });
/* gastos desde Gmail: correo.js lee los avisos del banco; aquí se muestran y la persona confirma. Los avisos viven solo en memoria. */
const conCorreo = () => !demo && !!email && !!CONFIG.CORREO_ID && !!window.CORREO, fueraK = () => 'fuera:' + email, fuera = () => G.get(fueraK()) || [], echa = id => G.put(fueraK(), fuera().filter(x => x !== id).concat(id).slice(-2000));
const CO0 = () => ({ l: [], ok: false, va: false, mal: '', nota: '', t: 0 }); let CO = CO0();
// Lo ya anotado o descartado no vuelve a salir, aunque se haya hecho en otro equipo.
const porReg = () => { const ya = new Set([...all().map(r => r.id), ...TR().map(t => t.id), ...fuera()]); return CO.l.filter(a => !ya.has(a.id)); };
const vistaCo = () => { if (F?.k === 'avisos') drawAvisos(); else if (!D.open && ['inicio', 'ajustes'].includes(view)) render(); };
async function busca(ya) {
  if (!conCorreo() || !CORREO.conectado() || !CORREO.listo() || CO.va || !ya && Date.now() - CO.t < 300000) return; const m = email, c = CO; c.va = true; c.mal = ''; vistaCo();
  try {
    const ini = G.get('correoD:' + m) || iso(7), lim2 = iso(60);
    const x = await CORREO.revisa({ desde: ini > lim2 ? ini : lim2, rows: all(), cats: S.cats, meds: S.meds, fuera: [...fuera(), ...TR().map(t => t.id)] }); if (CO !== c) return;
    c.l = x.avisos; c.ok = true; c.t = Date.now();
    c.nota = [x.sinLeer && (x.sinLeer === 1 ? 'Hay 1 aviso que no pude leer. Revísalo en tu Gmail.' : `Hay ${x.sinLeer} avisos que no pude leer. Revísalos en tu Gmail.`), x.sinFirma && (x.sinFirma === 1 ? 'Dejé fuera 1 correo que dice ser de tu banco, pero Gmail no pudo comprobarlo.' : `Dejé fuera ${x.sinFirma} correos que dicen ser de tu banco, pero Gmail no pudo comprobarlos.`), x.cortado && 'Son muchos correos. Faltan los más antiguos.'].filter(Boolean).join(' ');
  } catch (e) { if (CO === c && e.code !== 'auth') c.mal = e.code === 'net' ? 'No hay conexión.' : e.code === 'permiso' ? 'Gmail no dio el permiso. Desconéctalo en Ajustes y vuelve a conectarlo.' : 'Gmail no respondió.'; }
  finally { c.va = false; if (CO === c) vistaCo(); }
}
const iso = d => { const x = new Date(Date.now() - d * 864e5); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
const gmailCard = () => {
  if (!conCorreo() || !CORREO.conectado()) return ''; const n = porReg().length, t = (b, s, a, l) => `<div class="tc gm"><span><b>${b}</b>${s ? `<small>${esc(s)}</small>` : ''}</span>${a ? `<button data-a="${a}">${l}</button>` : ''}</div>`;
  if (n) return t(n === 1 ? '1 gasto por registrar' : `${n} gastos por registrar`, 'De los correos de tu banco', 'avisos', 'Ver'); if (CO.va) return t('Revisando tu correo…', ''); if (!CORREO.listo()) return t('¿Gastos nuevos en tu correo?', '', 'gmail', 'Revisar');
  return CO.mal ? t('No pude revisar tu correo', CO.mal, 'busca', 'Reintentar') : CO.nota ? t('Sin gastos nuevos en tu correo', CO.nota, 'busca', 'Revisar') : '';
};
const gmailSet = () => { if (!conCorreo()) return ''; const on = CORREO.conectado(); return `<div class="set row"><div>Gastos desde Gmail<small>${on ? 'Conectado' + (CORREO.quien() ? ': ' + esc(CORREO.quien()) : '') : 'Encuentra los avisos de BCP, Yape y Scotiabank'}</small></div><button class="lnk" data-a="${on ? 'desgmail' : 'infogmail'}">${on ? 'Desconectar' : 'Conectar Gmail'}</button></div>`; };
function infogmail() {
  F = { k: 'gmail' }; show(`<div class="row"><h2>Conectar Gmail</h2><button data-a="close">Cerrar</button></div><p style="margin-top:12px">Mi Quipu busca los avisos de consumo de BCP, Yape y Scotiabank, y tú confirmas cada gasto. Nada se anota solo.</p><div class="gav"><b>Google te mostrará una advertencia</b><p>Dirá que no ha verificado esta app. Para seguir, toca <b>Configuración avanzada</b> (Advanced) y luego <b>Ir a Mi Quipu Correo</b> (Go to Mi Quipu Correo).</p></div><p class="mut" style="margin-top:12px">El permiso alcanza a todo tu correo, pero la app solo busca los avisos de esos bancos. Puedes desconectarlo en Ajustes. <a class="lnk" href="privacidad.html" target="_blank" rel="noopener">Privacidad</a></p><p class="mut" style="margin-top:10px">Hay cupo para 100 personas. Si Google no te deja entrar, el cupo está lleno o tu institución lo bloquea. Puedes seguir anotando a mano.</p><button class="main" data-a="gmail" style="margin-top:18px">Seguir con Google</button>`);
}
const gmail = () => { if (!G.get('correoD:' + email)) G.put('correoD:' + email, iso(7)); try { CORREO.conecta(CORREO.quien()); } catch { toast('No pude abrir Google. Inténtalo otra vez.'); } };
const olvidaCo = m => { CO = CO0(); ['fuera:' + m, 'correoD:' + m].forEach(k => G.put(k, null)); return window.CORREO?.desconecta().catch(() => {}); };
const desgmail = b => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro?'; return; } CO = CO0(); CORREO.desconecta(); render(); toast('Gmail desconectado. Lo que ya anotaste sigue ahí'); };
const monOk = a => S.mons.some(m => m.c === a.mon), simb = a => S.mons.find(m => m.c === a.mon)?.s || (a.mon === 'USD' ? 'US$' : a.mon);
function avisos() { F = { k: 'avisos' }; drawAvisos(); }
function drawAvisos() {
  const l = porReg(), B = (a, h, t, c = '') => `<button type="button" data-av="${esc(a.id)}" data-h="${h}" class="${c}">${t}</button>`;
  show(`<div class="row"><h2>Por registrar</h2><button data-a="close">Cerrar</button></div>${l.length ? '' : `<p style="margin-top:14px">${CO.va ? 'Revisando tu correo…' : 'Ya no queda ninguno.'}</p>`}${l.map(a => {
    const c = S.cats.find(c => c.id === a.cat), o = a.igual && (all().find(r => r.id === a.igual) || l.find(x => x.id === a.igual)), ps = a.retiro || a.propio && !F.no?.has(a.id);
    const q = !monOk(a) ? `Agrega ${simb(a)} en Ajustes, Monedas, para anotarlo.` : o ? `Se parece a «${o.nota || o.comercio || cat(o)}» del ${dm(o.fecha)}. ¿Es el mismo?` : a.retiro ? 'Sacaste efectivo. No es un gasto, solo cambia de lugar.' : ps ? '¿Fue a otra cuenta tuya?' : !c || !a.med ? `Falta ${[!c && 'la categoría', !a.med && 'cómo lo pagaste'].filter(Boolean).join(' y ')}.` : '';
    const bs = !monOk(a) ? '' : o ? B(a, 'no', 'Es el mismo') + B(a, 'otro', 'Es otro', 'si') : ps ? (a.retiro ? '' : B(a, 'gasto', 'Fue un gasto')) + B(a, 'pase', a.retiro ? 'Anotar el pase' : 'Sí, es mía', 'si') : !c || !a.med ? B(a, 'edita', 'Completar', 'si') : B(a, 'edita', 'Cambiar') + B(a, 'ok', 'Registrar', 'si');
    return `<section class="avi"><div class="row"><b>${esc(a.comercio || a.banco)}</b><b>${esc(money(Math.round(a.monto * 100), simb(a)))}</b></div><small>${dm(a.fecha)}${c && !ps ? ' · ' + esc(c.n) : ''} · ${a.med ? tag(a.med) : esc(a.banco)}</small>${q ? `<p>${esc(q)}</p>` : ''}<div class="fin">${o ? '' : B(a, 'no', BIN, 'tacho')}${bs}</div></section>`;
  }).join('')}${CO.nota ? `<p class="mut" style="margin-top:16px">${esc(CO.nota)}</p>` : ''}`);
  D.querySelectorAll('.tacho[data-av]').forEach(b => b.setAttribute('aria-label', 'Descartar'));
}
function avisoDo(id, h) {
  const a = porReg().find(a => a.id === id); if (!a) return drawAvisos();
  if (h === 'no') { echa(id); SND.play('borra'); drawAvisos(); return toast('Descartado', () => { G.put(fueraK(), fuera().filter(x => x !== id)); vistaCo(); }); }
  if (h === 'otro') { a.igual = ''; return drawAvisos(); } if (h === 'gasto') { (F.no ??= new Set).add(id); a.propio = false; return drawAvisos(); }
  if (h === 'edita') return entry(null, a);
  if (h === 'pase') { const ac = n => accts().some(m => m.n === n) ? n : '', de = ac(acct(a.med)?.n), tc = S.mons.find(m => m.c === a.mon)?.tc || 1; F = { k: 'pase', id, fecha: a.fecha, de, a: a.retiro ? ac(S.meds.find(m => /efectivo/i.test(m.n))?.n) : '', m: fix2(Math.round(a.monto * tc * 100)), av: a }; return drawPase(); }
  const c = S.cats.find(c => c.id === a.cat), r = { id, fecha: a.fecha, tipo: 'gasto', cat: c.id, cn: c.n, monto: a.monto, mon: a.mon, tc: S.mons.find(m => m.c === a.mon).tc, nota: a.comercio, med: a.med, cuenta: 0, debe: '', foto: '', cuotas: 0 };
  const old = S.out; S.out = (G.get('out:' + email) || []).filter(x => x.id !== id).concat(r); if (!keepOut()) { S.out = old; return toast('Tu navegador no deja guardar datos. Sal del modo privado e inténtalo otra vez.'); }
  SND.play('gasto'); render(); drawAvisos(); const al = alerta(r); toast(al ? `Guardado. ${al}` : 'Guardado'); sync();
}
// Después de completar uno con el formulario, vuelve a la lista si quedan más.
const sigueAv = () => setTimeout(() => { if (!D.open && porReg().length) avisos(); }, 80);
async function online(f) { if (demo) return; if (!G.token()) throw Object.assign(new Error, { code: 'auth' }); await queue(async () => { if (!open) { await G.open(email, DEF); open = true; } await f(await G.load()); await pull(); }); st = ''; }
function begin(mail) { email = mail; const d = G.get('data:' + mail); S = { ...copy(DEF), ...d, rows: d?.rows || [], subs: d?.subs || [], tras: d?.tras || [], metas: d?.metas || [], outT: G.get('outt:' + mail) || [], out: G.get('out:' + mail) || [], bad: d?.bad || 0 }; loadPH(mail).then(() => { if (PH.size && S && !demo && st !== 'busy' && G.token()) sync(); }); }

/* ejemplo: solo en memoria */
function goDemo() {
  if (baile) quieto();
  demo = true; st = ''; view = 'inicio'; const L = { vivienda: 1400, comida: 900, transporte: 350, servicios: 300, salud: 200, ocio: 300, compras: 300 };
  S = { ...copy(DEF), rows: [], out: [], subs: [], tras: [], metas: [], outT: [], bad: 0 }; S.cats.forEach(c => c.lim = L[c.id] || 0); S.mons.push({ c: 'USD', s: 'US$', tc: 3.75 });
  const t = today(), y = t.slice(0, 4); let k = 0;
  const a = (m, d, tipo, cat, monto, nota, mon = 'PEN') => { const fecha = m + '-' + pad(d); if (fecha <= t) S.rows.push({ id: 'd' + k++, fecha, tipo, cat, cn: '', monto, nota, mon, tc: mon === 'USD' ? 3.75 : 1, med: tipo === 'ingreso' ? 'BCP' : ['Yape', 'Tarjeta de crédito', 'Efectivo'][k % 3] }); };
  for (let i = -1; i < 12; i++) { const m = shift(y + '-01', i), v = [1, .92, 1.1, 1.04, .88, 1.15, 1.3, .95, 1, 1.07, .9, 1.02, 1.2][i + 1], r = x => Math.round(x * v * 10) / 10;
    a(m, 1, 'ingreso', 'sueldo', 4800, 'Sueldo'); if (i % 3 === 1) a(m, 15, 'ingreso', 'extra', 180, 'Trabajo freelance', 'USD'); a(m, 2, 'gasto', 'vivienda', 1400, 'Alquiler'); a(m, 4, 'gasto', 'comida', r(310), 'Mercado'); a(m, 6, 'gasto', 'servicios', r(118), 'Luz y agua'); a(m, 8, 'gasto', 'servicios', 149, 'Internet y celular'); a(m, 10, 'gasto', 'transporte', r(160), 'Taxis'); a(m, 12, 'gasto', 'ocio', r(145), 'Cine y cena'); a(m, 14, 'gasto', 'comida', r(265), 'Mercado'); a(m, 17, 'gasto', 'compras', r(190), 'Ropa'); a(m, 19, 'gasto', 'salud', r(85), 'Farmacia'); a(m, 21, 'gasto', 'transporte', r(130), 'Gasolina'); a(m, 23, 'gasto', 'comida', r(240), 'Menú y ceviche'); a(m, 25, 'gasto', 'ocio', 12, 'Suscripción', 'USD'); }
  S.rows.push({ id: 'd' + k++, fecha: t, tipo: 'gasto', cat: 'comida', cn: '', monto: 40, nota: 'Pollería con amigos', mon: 'PEN', tc: 1, med: 'Yape', cuenta: 160, debe: 'Ana: 40.00; Luis: 40.00; Rosa: 40.00 (pagado)' });
  S.rows.push({ id: 'd' + k++, fecha: t, tipo: 'gasto', cat: 'compras', cn: '', monto: 900, nota: 'Audífonos', mon: 'PEN', tc: 1, med: 'Tarjeta Scotiabank', cuenta: 0, debe: '', cuotas: 6 });
  S.metas.push({ id: 'cusco', n: 'Viaje a Cusco', k: 'viaje', monto: 1500, fecha: t }, { id: 'lap', n: 'Laptop nueva', k: 'cel', monto: 2800, fecha: t }, { id: 'eme', n: 'Fondo de emergencia', k: 'colca', monto: 3000, fecha: t }); for (const [m, x] of [['cusco', 600], ['lap', 1900], ['eme', 1050]]) S.tras.push({ id: `meta-${m}-1`, fecha: shift(ym, -1) + '-15', k: 'meta', de: '', a: 'Meta', monto: x, nota: '' });
  S.subs.push({ id: 'nx', n: 'Netflix', cada: 'mes', dia: 12, mes: 1, monto: 44.9, mon: 'PEN', med: 'Tarjeta BCP', cn: 'Ocio', cat: 'ocio', hasta: t, off: false, cuenta: 0, debe: '', o: '' });
  S.meds.splice(2, 0, { id: 'scotia', n: 'Scotiabank', off: false, dia: 0, pag: '', base: 820, desde: t });
  S.meds.push({ id: 'tb', n: 'Tarjeta BCP', off: false, dia: +new Date(Date.now() + 3 * 864e5).getDate(), pag: '', corte: +new Date(Date.now() - 9 * 864e5).getDate(), base: 640, desde: t, lim: 5000, con: 'BCP' }, { id: 'ts', n: 'Tarjeta Scotiabank', off: false, dia: +new Date(Date.now() + 15 * 864e5).getDate(), pag: '' });
  S.meds.forEach(m => { const b = { yape: 180, bcp: 2350, efectivo: 95 }[m.id]; if (b) Object.assign(m, { base: b, desde: t }); if (m.id === 'tarjeta') m.off = true; });
  render();
}

/* pantallas */
const mes = () => `<div class="mes"><button data-m="-1" aria-label="Mes anterior">←</button><b>${cap(mn(ym))} ${ym.slice(0, 4)}</b><button data-m="1" aria-label="Mes siguiente">→</button></div>`;
const item = r => `<div class="sw"><button class="bin" data-b="${esc(r.id)}" tabindex="-1" aria-label="Borrar ${esc(cat(r))}">${BIN}</button><button class="mv" data-e="${esc(r.id)}"><span>${esc(cat(r))}<small>${fecha(r)}${r.med ? ' · ' + tag(r.med) : ''}${r.cuotas > 1 ? ' · ' + (r.k ? `Cuota ${r.k} de ${r.cuotas}` : `${r.cuotas} cuotas`) : ''}${r.nota ? ' · ' + esc(r.nota) : ''}${owed(r) && !(r.k > 1) ? ` · <span class="deb">Te deben ${esc(money(owed(r), sym(r)))}</span>` : ''}${r.foto || PH.has(r.id) || DEMOPH[r.id] ? ' · Foto' : ''}${S.out.some(x => x.id === r.id) ? ' · Por enviar' : PH.has(r.id) ? ' por enviar' : ''}</small></span>${forOther(r) ? `<span class="mut">${esc(money(Math.round(r.cuenta * 100), sym(r)))}<small>No es gasto tuyo</small></span>` : `<span class="${r.tipo === 'ingreso' ? 'in' : ''}">${r.tipo === 'ingreso' ? '+' : '−'}${money(cents(r))}${r.mon !== main().c ? `<small>${esc(money(Math.round(r.monto * 100), sym(r)))}</small>` : ''}</span>`}</button></div>`;
const order = a => a.map((r, i) => [r, i]).sort((x, y) => y[0].fecha.localeCompare(x[0].fecha) || y[1] - x[1]).map(x => x[0]);
const cuotas = () => {
  const l = all().filter(r => r.cuotas > 1 && r.monto).map(r => ({ r, l: parts(r).filter(p => p.fecha.slice(0, 7) > ym) })).filter(x => x.l.length); if (!l.length) return '';
  const nx = l.reduce((s, x) => s + (x.l[0].fecha.slice(0, 7) === shift(ym, 1) ? cents(x.l[0]) : 0), 0), tot = l.reduce((s, x) => s + sum(x.l, 'gasto'), 0);
  return `<h2 class="sec">Cuotas por venir</h2><p style="margin-top:8px">${cap(mn(shift(ym, 1)))}: ${esc(money(nx))}. En total te faltan ${esc(money(tot))}.</p>${l.map(({ r, l }) => `<div class="row deu"><span>${esc(r.nota || cat(r))}<small>${r.med ? tag(r.med) + ' · ' : ''}${l.length === 1 ? 'Falta 1 cuota' : `Faltan ${l.length} cuotas`}, hasta ${mn(l.at(-1).fecha)}</small></span><b>${esc(money(sum(l, 'gasto')))}</b></div>`).join('')}`;
};
/* ofrece las tarjetas de crédito con un toque, hasta que haya una o la persona diga que no tiene */
const cuentas = () => {
  const l = S.meds.filter(m => !m.off && (isCard(m) || own(m))); if (!l.length) return ''; const v = l.map(m => [m, saldo(m)]), sum2 = f => v.reduce((s, [m, x]) => s + (f(m) && x != null ? x : 0), 0), hay = v.some(([m, x]) => !isCard(m) && x != null), deb = v.some(([m, x]) => isCard(m) && x != null);
  return `<div class="sec row"><h2>Tus cuentas</h2>${accts().length > 1 && hay ? '<button class="lnk" data-a="pase">Pasar dinero</button>' : ''}</div>${hay || deb ? `<p class="mut">${hay ? `Tienes ${esc(money(sum2(m => !isCard(m))))}` : ''}${hay && deb ? '. ' : ''}${deb ? `Debes ${esc(money(sum2(isCard)))} en tarjetas` : ''}.</p>` : '<p class="mut">Toca cada una y pon cuánto tienes. Desde ahí se ajusta sola con lo que registras.</p>'}
<div class="rul" id="rul" role="group" aria-label="Tus cuentas, desliza para girar">${v.map(([m, x]) => { const c = isCard(m), f = c && m.dia ? nextDue(m) : '', k = c && m.corte ? corteDe(m, today()) : '', bk = bank(m.n), dis = DIS.some(y => y[0] === m.dis) ? m.dis : 'platino', lib = c && m.lim && x != null ? Math.round(m.lim * 100) - x : null; return `<button class="cta2" data-cta="${esc(m.id)}" aria-label="${esc(m.n)}: ${x == null ? 'poner saldo' : esc((c ? 'debes ' : 'tienes ') + money(x))}${lib != null ? esc(`, disponible ${money(lib)}`) : ''}"><span class="rc ${c ? `tarj ${dis}` : bk ? 'f-' + bk[1] : ''}"${bk?.[1] === 'efectivo' && !c ? ` style="background-image:url(logos/billetes/${billete(m.n)}-fondo.svg)"` : ''}><span class="rl">${bk?.[1] === 'efectivo' && !c ? '' : logo(m.n)}${short(m.n) ? `<span>${esc(short(m.n))}</span>` : ''}</span><span class="rm">${x == null ? '' : `<b>${esc(money(lib ?? x))}<small>${lib != null ? `Disponible. Debes ${esc(money(x))}` : c ? 'Debes' : 'Tienes'}</small></b>`}${c ? `<small>${k || f ? [k && `Corta ${dm(k)}`, f && `Se paga ${dm(f)}`].filter(Boolean).join(' · ') : 'Pon sus fechas de corte y de pago'}</small>` : ''}</span><i>${x == null ? c ? 'Poner deuda' : 'Poner saldo' : 'Actualizar'}</i></span></button>`; }).join('')}</div>${v.length > 1 ? `<div class="pts" aria-hidden="true">${v.map(() => '<i></i>').join('')}</div>` : ''}`;
};
// Ruletas: la del centro queda grande y derecha, y las de los lados giran con el dedo.
// Dan la vuelta completa: hay copias a ambos lados y, cuando se queda quieta, vuelve sin que se note a las del medio.
const RU = new WeakMap, calma = matchMedia('(prefers-reduced-motion:reduce)');
function rueda(e, id, { cae, giro, cb, min = 30 }) {
  const o = [...e.children], n = o.length; if (!n) return; if (PC.matches && n > 1) flechas(e); const k = n < 2 ? 1 : Math.max(3, Math.ceil(min / n) | 1), mid = (k - 1) / 2 * n;
  const otra = () => o.map(b => { const c = b.cloneNode(true); c.removeAttribute('aria-label'); c.removeAttribute('aria-pressed'); c.setAttribute('aria-hidden', 'true'); return c; });
  for (let i = 0; i < (k - 1) / 2; i++) { e.prepend(...otra()); e.append(...otra()); }
  const l = [...e.children], ids = o.map(b => b.dataset.cta ?? b.dataset.fc ?? b.dataset.fp ?? b.dataset.met), R = { goal: null }, idOf = i => ids[(i % n + n) % n]; let paso, cur, last = Math.max(0, ids.indexOf(id)), toca = false, t = 0, f = 0;
  const mide = () => { paso = l[1] ? l[1].getBoundingClientRect().left - l[0].getBoundingClientRect().left : e.clientWidth; };
  const pinta = todo => {
    if (e.scrollTop) e.scrollTop = 0; // solo gira de lado
    const x = e.scrollLeft / paso, c = Math.max(0, Math.min(l.length - 1, Math.round(x)));
    l.forEach((b, i) => { const d = Math.max(-3, Math.min(3, i - x)), a = Math.abs(d); if (!todo && a === 3) return; b.firstElementChild.style.transform = calma.matches ? '' : `translateY(${(Math.min(a * a, 4) * cae).toFixed(1)}px) rotate(${(d * giro).toFixed(2)}deg) scale(${(1 - Math.min(a, 2) * .1).toFixed(3)})`; });
    if (c !== cur) { l[cur]?.classList.remove('on'); l[c].classList.add('on'); cur = c; l.forEach((b, i) => b.tabIndex = i === c ? 0 : -1); }
  };
  const quieta = () => { clearTimeout(t); t = setTimeout(() => { if (toca || !e.isConnected) return; const c = Math.round(e.scrollLeft / paso), m = mid + c % n, foco = e.contains(document.activeElement); R.goal = null; if (m !== c) { e.scrollLeft += (m - c) * paso; pinta(true); } if (foco) l[m].focus({ preventScroll: true }); }, 140); };
  const ve = i => { R.goal = idOf(i); e.scrollTo({ left: i * paso, behavior: calma.matches ? 'instant' : 'smooth' }); };
  R.ve = b => ve(l.indexOf(b)); R.mide = () => { const c = cur; mide(); if (paso) e.scrollLeft = c * paso, pinta(true); };
  mide(); e.scrollLeft = (mid + last) * paso; pinta(true); last = idOf(cur);
  e.addEventListener('scroll', () => { quieta(); f ||= requestAnimationFrame(() => { f = 0; if (!e.isConnected) return; pinta(); const v = idOf(cur); if (v === last || R.goal != null && v !== R.goal) return; last = v; SND.play('tic'); cb(v); }); }, { passive: true });
  e.addEventListener('pointerdown', () => R.goal = null); e.addEventListener('touchstart', () => { toca = true; R.goal = null; }, { passive: true }); for (const x of ['touchend', 'touchcancel']) e.addEventListener(x, () => { toca = false; quieta(); }, { passive: true });
  e.addEventListener('keydown', x => { const d = { ArrowLeft: -1, ArrowRight: 1 }[x.key]; if (d && l[cur + d]) { x.preventDefault(); ve(cur + d); } }); RU.set(e, R);
  // Con el mouse se arrastra, y las flechas de los lados la giran.
  let m0 = null; R.paso = d => ve(cur + d);
  e.addEventListener('dragstart', x => x.preventDefault());
  e.addEventListener('pointerdown', x => { if (x.pointerType === 'mouse' && !x.button) { m0 = { x: x.clientX, s: e.scrollLeft, id: x.pointerId, on: false }; } });
  e.addEventListener('pointermove', x => { if (!m0) return; const d = x.clientX - m0.x; if (!m0.on) { if (Math.abs(d) < 6) return; m0.on = toca = true; e.classList.add('arr'); e.setPointerCapture(m0.id); } e.scrollLeft = m0.s - d; });
  const suelta = () => { const m = m0; m0 = null; if (!m?.on) return; toca = false; const c = Math.round(e.scrollLeft / paso); ve(c); setTimeout(() => e.classList.remove('arr'), 350); quieta(); };
  e.addEventListener('pointerup', suelta); e.addEventListener('pointercancel', suelta);
  e.addEventListener('click', x => { if (e.classList.contains('arr')) { x.stopPropagation(); x.preventDefault(); } }, true);
}
function flechas(e) {
  if (e.parentElement.classList.contains('rw')) return; const w = document.createElement('div'); w.className = 'rw'; e.replaceWith(w); w.append(e);
  for (const [d, t] of [[-1, 'Anterior'], [1, 'Siguiente']]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fl'; b.setAttribute('aria-label', t); b.textContent = d < 0 ? '←' : '→'; b.onclick = x => { x.stopPropagation(); RU.get(w.querySelector('.rul'))?.paso(d); }; w.append(b); }
}
let rue = null;
const puntos = () => { const c = S.meds.length && [...document.querySelectorAll('#rul>[aria-label]')].findIndex(b => b.dataset.cta === rue); document.querySelectorAll('.pts i').forEach((p, n) => p.classList.toggle('on', n === c)); };
const ruleta = () => { const e = $('#rul'); if (!e) return; if (![...e.children].some(b => b.dataset.cta === rue)) rue = e.firstElementChild?.dataset.cta; rueda(e, rue, { cae: 22, giro: 9, cb: v => { rue = v; puntos(); } }); puntos(); };
addEventListener('resize', () => document.querySelectorAll('.rul').forEach(e => RU.get(e)?.mide()));
// Metas: cada aporte va en «Entre cuentas» con el ID de su meta. No es gasto ni cambia tus saldos: la plata sigue siendo tuya.
const deMeta = t => Math.round(t.monto * 100) * (t.de ? -1 : 1), apor = m => TR().filter(t => t.k === 'meta' && t.id.startsWith(`meta-${m.id}-`)), junto = m => apor(m).reduce((s, t) => s + deMeta(t), 0), avance = m => Math.max(0, Math.min(1, junto(m) / (m.monto * 100)));
let ruM = null;
const metas = () => `<div class="row"><h2>Metas</h2><button class="lnk" data-a="nmeta">Nueva meta</button></div>${S.metas.length ? `<div class="rul met" id="rum" role="group" aria-label="Tus metas, desliza para girar">${S.metas.map(m => `<button data-met="${esc(m.id)}" aria-label="${esc(`${m.n}: ${money(junto(m))} de ${money(m.monto * 100)}`)}"><span class="mt"><span class="es" data-k="${esc(m.k)}" data-p="${avance(m)}">${METAS.html(m.k)}</span><b>${esc(m.n)}<i>${Math.floor(avance(m) * 100)}%</i></b><small>${avance(m) >= 1 ? '¡Lo lograste! ' : ''}${esc(money(junto(m)))} de ${esc(money(Math.round(m.monto * 100)))}</small>${METAS.quipu()}</span></button>`).join('')}</div>` : '<button class="vac" data-a="nmeta"><span class="es" data-k="viaje" data-p=".55">' + METAS.html('viaje') + '</span><b>¿Para qué quieres juntar?</b></button>'}`;
const ruedaM = () => {
  document.querySelectorAll('#app .es').forEach(e => { const p = +e.dataset.p; e.dataset.ya = 1; METAS.pon(e, e.dataset.k, p); if (p >= 1) e.dataset.ya = 1; const c = e.closest('.mt'); if (c) METAS.nudos(c, p); });
  const e = $('#rum'); if (!e) return; if (!S.metas.some(m => m.id === ruM)) ruM = S.metas[0].id; rueda(e, ruM, { cae: 14, giro: 6, min: 7, cb: v => ruM = v });
};
function meta(id) {
  const m = S.metas.find(m => m.id === id); if (!m) return; F = { k: 'meta', m };
  show(`<form novalidate><div class="row"><h2>${esc(m.n)}</h2><button type="button" data-a="close">Cerrar</button></div><div class="es" id="mes1" style="margin-top:10px">${METAS.html(m.k)}</div><div id="mq">${METAS.quipu()}</div><p id="mr" role="status"></p><div class="amt"><label>¿Cuánto guardas? (${esc(main().s)})<input id="gx" inputmode="decimal" autocomplete="off" placeholder="0.00"></label></div><div class="chips">${[20, 50, 100, 200].map(n => `<button type="button" data-mas="${n}">${esc(main().s)} ${n}</button>`).join('')}</div><p class="err" role="alert" hidden></p><button class="main" style="margin-top:18px">Guardar en la meta</button><button type="button" class="div" data-a="sacar">Sacar esa cantidad</button><div id="mh"></div><div class="row" style="margin-top:10px"><button type="button" class="lnk" data-a="emeta">Editar meta</button><button type="button" class="lnk" data-a="bmeta">Borrar meta</button></div></form>`); verMeta();
}
function verMeta() {
  const m = F.m, p = avance(m), j = junto(m), T = Math.round(m.monto * 100); METAS.pon($('#mes1'), m.k, p); METAS.nudos($('#mq'), p);
  $('#mr').textContent = p >= 1 ? `¡Lo lograste! Juntaste ${money(j)}.` : `${money(j)} de ${money(T)}. Te faltan ${money(T - j)}.`;
  const l = apor(m).reverse().sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5); $('#mh').innerHTML = l.length ? `<h3 style="margin:18px 0 0;font-size:16px">Lo último</h3>${l.map(t => `<div class="row deu"><span>${t.de ? 'Sacaste' : 'Guardaste'}<small>${fecha(t)}</small></span><b>${esc(money(Math.round(t.monto * 100)))}</b><button type="button" data-qm="${esc(t.id)}">Borrar</button></div>`).join('')}` : '';
}
function aporte(sale) {
  const m = F.m, x = cash($('#gx').value), e = D.querySelector('.err'); e.hidden = true; if (!(x > 0)) return bad('Escribe un monto mayor que cero.'); if (sale && Math.round(x * 100) > junto(m)) return bad(`En esta meta tienes ${money(junto(m))}.`);
  const era = avance(m), et = `Meta: ${m.n}`; if (!putT([{ id: `meta-${m.id}-${crypto.randomUUID().slice(0, 8)}`, fecha: today(), k: 'meta', de: sale ? et : '', a: sale ? '' : et, monto: x, nota: '' }], [])) return bad('Tu navegador no deja guardar datos. Sal del modo privado e inténtalo otra vez.');
  $('#gx').value = ''; $('#gx').blur(); ruM = m.id; render(); verMeta(); $('#mes1').scrollIntoView({ block: 'center', behavior: 'smooth' }); SND.play(sale ? 'desliza' : avance(m) >= 1 && era < 1 ? 'ingreso' : 'cobro'); if (!demo) sync();
}
async function quitM(ids, b) {
  const q = TR().find(t => t.id === ids[0]); if (q && junto(F.m) < deMeta(q)) return bad('Ya sacaste parte de esa plata. Borra primero lo que sacaste.');
  if (busy) return; busy = true; b.disabled = true; try { if (demo || !G.token() && ids.every(i => S.outT.some(t => t.id === i))) putT([], ids); else await online(() => delT(ids)); render(); if (F?.k === 'meta') verMeta(); SND.play('borra'); } catch (e) { b.disabled = false; bad(say(e)); } finally { busy = false; }
}
function nmeta(m) {
  F = { k: 'nmeta', m, t: m?.k || 'viaje', auto: !m }; const L = METAS.L;
  show(`<form novalidate><div class="row"><h2>${m ? 'Editar meta' : 'Nueva meta'}</h2><button type="button" data-a="close">Cerrar</button></div><div class="tipos">${L.map(([k, n]) => `<button type="button" data-tm="${k}" aria-pressed="${k === F.t}"><span class="es">${k === 'otra' ? METAS.html(k) : `<img alt="" src="arte/meta-${k}.webp">`}</span>${n}</button>`).join('')}</div><label>Nombre<input id="gn" maxlength="60" autocomplete="off" value="${esc(m ? m.n : 'Viaje')}"></label><div class="amt"><label>¿Cuánto necesitas? (${esc(main().s)})<input id="gm" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${m ? m.monto.toFixed(2) : ''}"></label></div><p class="err" role="alert" hidden></p><button class="main" style="margin-top:18px">${m ? 'Guardar cambios' : 'Crear meta'}</button></form>`); const o = D.querySelector('.tipos .gq'); if (o) METAS.nudos(o, 1);
}
async function saveMeta(btn) {
  const n = $('#gn').value.trim(), x = cash($('#gm').value); if (!n) return bad('Ponle un nombre a tu meta.'); if (!(x > 0)) return bad('Escribe cuánto necesitas.');
  const m = { id: F.m?.id || crypto.randomUUID().slice(0, 8), n, k: F.t, monto: x, fecha: F.m?.fecha || today() }, go = l => l.some(y => y.id === m.id) ? l.map(y => y.id === m.id ? m : y) : l.concat(m), nueva = !F.m; btn.disabled = true;
  try { if (demo) S.metas = go(S.metas); else await online(d => G.saveMetas(go(d.metas))); ruM = m.id; render(); SND.play('listo'); if (nueva) meta(m.id); else { D.close(); toast('Meta guardada'); } } catch (e) { btn.disabled = false; bad(say(e)); }
}
async function borraMeta(b) {
  if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; return; } const m = F.m, ids = apor(m).map(t => t.id); if (busy) return; busy = true; b.disabled = true;
  try { if (demo) { putT([], ids); S.metas = S.metas.filter(x => x.id !== m.id); } else await online(async d => { if (ids.length) await delT(ids); await G.saveMetas(d.metas.filter(x => x.id !== m.id)); }); D.close(); render(); SND.play('borra'); toast('Meta borrada'); } catch (e) { b.disabled = false; bad(say(e)); } finally { busy = false; }
}
// Lo que queda del mes, menos los gastos fijos que faltan cobrar, repartido entre los días que quedan contando hoy.
const alDia = () => {
  const t = today(), m = t.slice(0, 7), l = of(m), I = sum(l, 'ingreso'); if (ym !== m || !I) return '';
  const falta = S.subs.filter(s => !s.off && subAt(s, 1).slice(0, 7) === m).reduce((a, s) => a + Math.round(s.monto * (S.mons.find(x => x.c === s.mon)?.tc || 1) * 100), 0), n = I - sum(l, 'gasto') - falta - TR().reduce((a, x) => a + (x.k === 'meta' && x.fecha.startsWith(m) ? deMeta(x) : 0), 0);
  const d = +dueIn(+m.slice(0, 4), +m.slice(5) - 1, 31).slice(8) - +t.slice(8) + 1, x = Math.floor(n / d); if (n <= 0) return falta ? 'Ya está separado para tus gastos fijos' : I > sum(l, 'gasto') ? 'Ya está separado para tus metas' : '';
  return d === 1 ? `Hoy puedes gastar ${money(n)}` : `Puedes gastar ${money(x >= 1000 ? Math.floor(x / 100) * 100 : x)} al día`;
};
// Aviso al guardar: desde el 80 % del límite de esa categoría.
const alerta = r => {
  const c = S.cats.find(c => c.id === r.cat), m = r.fecha.slice(0, 7); if (r.tipo !== 'gasto' || !r.monto || !(c?.lim > 0) || m !== today().slice(0, 7)) return '';
  const l = Math.round(c.lim * 100), v = sum(of(m).filter(x => x.cat === c.id), 'gasto'); return v > l ? `Te pasaste por ${money(v - l)} en ${c.n}` : v >= l * .8 ? `Ya usaste el ${Math.floor(v / l * 100)}% de ${c.n}` : '';
};
// Cuánto más o menos que el mes anterior. En el mes en curso compara hasta el mismo día.
const antes = () => {
  const p = shift(ym, -1), hoy = ym === today().slice(0, 7), l = of(p).filter(r => r.tipo === tipo && (!hoy || r.fecha.slice(8) <= today().slice(8))); if (!of(p).some(r => r.tipo === tipo)) return () => '';
  const u = {}; l.forEach(r => u[r.cat || r.cn] = (u[r.cat || r.cn] || 0) + cents(r)); return (id, v) => { if (!id) return `<p class="mut">Comparado con ${mn(p)}${hoy ? ' hasta el mismo día' : ''}</p>`; const d = v - (u[id] || 0); return `<small>${d ? `${esc(money(Math.abs(d)))} ${d > 0 ? 'más' : 'menos'}` : 'Igual'}</small>`; };
};
// Números para que te paguen. Las tarjetas y el efectivo quedan fuera: su número no se pide ni se guarda.
const cobrables = () => S.meds.filter(m => !m.off && !isCard(m) && !/efectivo/i.test(m.n)), aPagar = () => cobrables().filter(m => m.num);
// Yape y Plin se ofrecen aunque no estén en Medios de pago: se agregan solo si la persona pone su número.
const CEL = ['Yape', 'Plin'], tieneCel = (l, n) => l.find(m => !m.off && !isCard(m) && bank(m.n)?.[2] === n);
// Dónde puede llegar un pago: las cuentas, y también Yape o Plin cuando están unidos a una.
const recibe = () => { const a = accts(); return S.meds.filter(m => !m.off && !isCard(m) && a.includes(acct(m.n))); };
const esCel = m => /\byape\b|\bplin\b/i.test(m.n), luhn = d => [...d].reverse().reduce((s, c, i) => { let x = +c; if (i % 2 && (x *= 2) > 9) x -= 9; return s + x; }, 0) % 10 === 0;
function nums() {
  F = { k: 'nums' }; const l = CEL.filter(n => !tieneCel(S.meds, n)).map(n => ({ id: 'nuevo:' + n, n })).concat(cobrables()).sort((a, b) => esCel(b) - esCel(a));
  show(`<form novalidate><div class="row"><h2>Dónde te pagan</h2><button type="button" data-a="close">Cerrar</button></div><p class="mut">Lo que pongas aquí va en tu mensaje de cobro. Se guarda solo en tu hoja.</p>${l.map(m => `<label class="nu"><span>${tag(m.n)}</span><input data-num="${esc(m.id)}" inputmode="${esCel(m) ? 'tel' : 'numeric'}" maxlength="30" autocomplete="off" aria-label="Número de ${esc(m.n)}" placeholder="${esCel(m) ? 'Tu celular' : 'Cuenta o CCI'}" value="${esc(m.num || '')}"></label>`).join('')}<p class="err" role="alert" hidden></p><button class="main" style="margin-top:18px">Guardar</button></form>`);
}
async function saveNums(btn) {
  const x = {}; for (const i of D.querySelectorAll('[data-num]')) {
    const m = S.meds.find(m => m.id === i.dataset.num) || { id: i.dataset.num, n: i.dataset.num.slice(6) }, v = i.value.trim().replace(/\s+/g, ' '); let d = v.replace(/\D/g, ''); if (!v) { x[m.id] = ''; continue; }
    if (esCel(m)) { d = d.replace(/^51(?=9\d{8}$)/, ''); if (!/^9\d{8}$/.test(d)) return bad(`El celular de ${m.n} tiene 9 números y empieza con 9.`); x[m.id] = d.replace(/(...)(...)/, '$1 $2 '); continue; }
    if (/[^\d\s-]/.test(v) || d.length < 8 || d.length > 20) return bad(`Revisa el número de ${m.n}.`); if ((d.length === 15 || d.length === 16) && luhn(d)) return bad(`El de ${m.n} parece el número de una tarjeta. Pon el de tu cuenta o el CCI.`); x[m.id] = v;
  }
  const go = l => {
    l = l.map(m => Object.hasOwn(x, m.id) ? { ...m, num: x[m.id] } : m);
    for (const n of CEL) { const num = x['nuevo:' + n]; if (!num) continue; const m = tieneCel(l, n) || l.find(m => norm(m.n) === norm(n)); if (m) { m.num = num; m.off = false; } else l.push({ id: crypto.randomUUID().slice(0, 8), n, off: false, corte: 0, dia: 0, pag: '', con: n === 'Plin' ? conPlin(l) : '', num }); }
    return l;
  }; btn.disabled = true;
  try { if (demo) S.meds = go(S.meds); else await online(d => G.saveMeds(go(d.meds), {})); D.close(); render(); SND.play('listo'); toast('Guardado'); } catch (e) { btn.disabled = false; bad(say(e)); }
}
const cobrarWa = (n, l, t) => `https://wa.me/?text=${encodeURIComponent(`Hola ${n}, te recuerdo lo que tenemos pendiente:\n${l.map(({ r, p }) => `• ${r.nota || cat(r)} (${fecha(r)}): ${money(p.c, sym(r))}`).join('\n')}${l.length > 1 ? `\nTotal: ${money(t)}` : ''}${aPagar().length ? `\n\nPuedes pagarme aquí:\n${aPagar().map(m => `• ${m.n}: ${m.num}`).join('\n')}\n` : ''}\n¡Gracias!`)}`;
const askC = new Set, TC = ['Tarjeta BCP', 'Tarjeta Scotiabank', 'Tarjeta Interbank', 'Tarjeta BBVA'];
const askCards = () => S.meds.some(m => !m.off && isCard(m) && logo(m.n)) || G.get('sintc') || st === 'busy' && !last ? '' : `<div class="tc ask"><span><b>¿Tienes tarjeta de crédito?</b><small>Toca las tuyas y luego Agregar. Así puedes anotar si pagas al contado o en cuotas.</small></span><div class="chips">${TC.map(n => `<button data-ask="${n}" aria-pressed="${askC.has(n)}">${tag(n)}</button>`).join('')}</div><div class="fin"><button data-a="sintc">No tengo</button><button class="si" data-a="contc" ${askC.size ? '' : 'disabled'}>Agregar</button></div></div>`;
async function addCards(b) {
  if (busy || !askC.size) return; const used = all().some(r => r.med === 'Tarjeta de crédito'), l = S.meds.map(m => m.id === 'tarjeta' && m.n === 'Tarjeta de crédito' && !used ? { ...m, off: true } : m);
  for (const n of TC) if (askC.has(n) && !l.some(m => norm(m.n) === norm(n))) l.push({ id: crypto.randomUUID().slice(0, 8), n, off: false, dia: 0, pag: '' });
  busy = true; b.disabled = true;
  try { if (demo) S.meds = l; else await online(() => G.saveMeds(l, {})); askC.clear(); render(); SND.play('listo'); toast('Listo. Ahora pon qué día se paga cada una'); meds(); } catch (e) { fail(e); } finally { busy = false; }
}
// En pantallas anchas (PC, laptop) el contenido va en columnas. En el celular, col() no agrega nada.
const PC = matchMedia('(min-width:1000px)'), col = (...c) => PC.matches ? `<div class="cols">${c.map(x => `<div>${x}</div>`).join('')}</div>` : c.join('');
PC.addEventListener('change', () => { render(); });
const V = {
  inicio() {
    const r = of(ym), a = sum(r, 'ingreso'), g = sum(r, 'gasto'), n = a - g, l = order(r);
    return `<section class="hero">${mes()}<div class="fig">${n < 0 ? 'Gastaste de más' : 'Te queda este mes'}<b>${esc(money(Math.abs(n)))}</b>${alDia() ? `<span class="dia">${esc(alDia())}</span>` : ''}</div><button class="pet" data-anim="llama" aria-label="Escuchar a la llama"></button><button class="vest" data-a="ropa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.6 6.4a2.4 2.4 0 1 1 3.5 2.1c-.7.4-1.1.8-1.1 1.6v.6l8.3 5.2c1.3.8.7 2.6-.8 2.6H4.5c-1.5 0-2.1-1.8-.8-2.6L12 10.7"/></svg>Vestir</button><div class="weave"></div></section>
<div class="pad">${col(`${askCards()}${gmailCard()}${cards().filter(x => x.k <= 5).map(x => `<div class="tc ${x.k < 0 ? 'late' : ''}">${tag(x.m.n)}<span><b>Paga tu tarjeta</b><small>${when(x)}</small></span><button data-card="${esc(x.m.id)}">Ya la pagué</button></div>`).join('')}<div class="duo"><div><small>Ingresos</small><b>${esc(money(a))}</b></div><div><small>Gastos</small><b>${esc(money(g))}</b></div><div><small>Acumulado</small><b>${esc(money(acum(ym)))}</b></div></div>
${cuentas()}
`, `<div class="sec row"><h2>Movimientos</h2><button class="lnk" data-v="movs">Ver todos</button></div>${l.slice(0, PC.matches ? 10 : 6).map(item).join('') || '<p class="mut" style="padding:14px 0">Nada registrado este mes. Toca el Inti para empezar.</p>'}`)}</div>`;
  },
  movs: () => `<div class="pad">${mes()}<h2 class="sec" style="margin-top:14px">Movimientos</h2><p class="mut" style="margin-top:4px">${PC.matches ? 'Haz clic en uno para editarlo. Arrástralo a la derecha para borrarlo.' : 'Toca uno para editarlo. Deslízalo a la derecha para borrarlo.'}</p><label>Buscar en ${ym.slice(0, 4)}<input id="q" type="search" value="${esc(q)}" placeholder="Nota, categoría o monto"></label><div id="list">${list()}</div></div>`,
  cobrar() {
    const by = {}; order(all()).forEach(r => (people(r) || []).forEach((p, i) => { if (!p.paid) (by[norm(p.n)] ??= { n: p.n, l: [] }).l.push({ r, p, i }); }));
    const tot = l => l.reduce((s, { r, p }) => s + Math.round(p.c * r.tc), 0), g = Object.values(by).sort((a, b) => tot(b.l) - tot(a.l));
    return `<div class="pad deb2"><h2>Por cobrar</h2>${g.length ? `<p class="mut" style="margin-top:4px">Te deben ${esc(money(owedAll()))} en total. Esto no cuenta como gasto tuyo.</p>` : '<p class="mut" style="margin-top:8px">Nadie te debe nada. Para anotar una cuenta compartida, toca el Inti, elige Gasto y luego «Dividir la cuenta» o «Lo pagué por otra persona».</p>'}
${!g.length ? '' : aPagar().length ? `<div class="row dpg"><div class="tags">${aPagar().map(m => tag(m.n)).join('')}<small>Sale en el mensaje</small>${aPagar().some(m => esPlin(m.n)) ? '' : '<button class="lnk" data-a="nums">+ Agregar Plin</button>'}</div><button class="lnk" data-a="nums">Editar</button></div>` : '<button class="dpg vaci" data-a="nums"><b>Agrega tu Yape, Plin o cuenta</b><small>Así el mensaje ya dice a dónde pagarte</small></button>'}
${g.map(({ n, l }) => `<section class="sec"><div class="row"><h2>${esc(n)}</h2><b>${esc(money(tot(l)))}</b></div>${l.map(({ r, p, i }) => `<div class="row deu"><span>${esc(r.nota || cat(r))}<small>${fecha(r)} · ${esc(money(p.c, sym(r)))}</small></span><button data-pay="${i}" data-id="${esc(r.id)}">Ya me pagó</button></div>`).join('')}<a class="wa" target="_blank" rel="noopener" href="${esc(cobrarWa(n, l, tot(l)))}">Cobrar por WhatsApp</a></section>`).join('')}</div>`;
  },
  reporte() {
    const q = tipo === 'queda'; if (q) tipo = 'gasto'; const r = of(ym).filter(r => r.tipo === tipo), T = sum(r, tipo), by = {}; r.forEach(x => by[x.cat || x.cn] = (by[x.cat || x.cn] || 0) + cents(x));
    const cs = Object.entries(by).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), C = 2 * Math.PI * 80; let o = 0;
    const name = id => cat(r.find(x => (x.cat || x.cn) === id) || { cn: id });
    const I = sum(of(ym), 'ingreso'), out = sum(of(ym), 'gasto'), mal = I > 0 && out > I;
    const [h, s] = mal ? ['La boa se tragó a tu cuy', `Gastaste ${money(out - I)} más de lo que ganaste.`] : I ? ['Tu cuy come tranquilo', out === I ? 'Gastaste justo lo que ganaste.' : `Te quedan ${money(I - out)} este mes.`] : ['Tu cuy espera su alfalfa', 'Registra tus ingresos del mes para saber cómo vas.'];
    const comp = antes(); const D0 = Math.max(I, out), aro = q ? cs.map(([id, v]) => [hue(id), name(id), v]).concat(I > out ? [['#0b7a75', 'Queda', I - out]] : []) : [], X = I - out; if (q) tipo = 'queda';
    return `<div class="pad rep">${mes()}${col(`<div class="esc ${mal ? 'mal' : ''}"><b>${h}</b><small>${esc(s)}</small><button class="pet" data-anim="${mal ? 'boa' : I ? 'cuy' : 'cuye'}" aria-label="${mal ? 'Una boa que se tragó un cuy. Escuchar' : I ? 'Un cuy comiendo alfalfa. Escuchar' : 'Un cuy esperando su alfalfa. Escuchar'}"></button></div>`, `<div class="seg tres" style="margin-top:20px">${[['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['queda', 'Queda']].map(([t, n]) => `<button data-t="${t}" aria-pressed="${q ? t === 'queda' : t === tipo}">${n}</button>`).join('')}</div>
${q ? `<svg class="donut" viewBox="0 0 200 200" role="img" aria-label="Lo que queda de tus ingresos">${D0 ? aro.map(([h, n, v]) => { const k = v / D0 * C, p = o; o += k; return `<circle cx="100" cy="100" r="80" fill="none" stroke="${h}" stroke-width="${n === 'Queda' ? 24 : 12}" stroke-dasharray="${Math.max(k - (aro.length > 1 ? 2.5 : 0), .8)} ${C}" stroke-dashoffset="${-p}" transform="rotate(-90 100 100)"><title>${esc(n)}: ${esc(money(v))}</title></circle>`; }).join('') : '<circle cx="100" cy="100" r="80" fill="none" stroke="var(--line)" stroke-width="18"/>'}<text x="100" y="92" text-anchor="middle" font-size="12">${X < 0 ? 'Gastaste de más' : 'Te queda'}</text><text x="100" y="116" text-anchor="middle" font-size="22" font-weight="600">${esc(money(Math.abs(X)))}</text></svg>
<div class="row deu"><span>Ingresos</span><b>${esc(money(I))}</b></div><div class="row deu"><span>Gastos</span><b>${esc(money(-out))}</b></div><div class="row deu"><span><strong>${X < 0 ? 'Gastaste de más' : 'Te queda'}</strong>${I && X > 0 ? `<small>${pct(X, I)} de lo que ganaste</small>` : ''}</span><b>${esc(money(Math.abs(X)))}</b></div><div class="row deu"><span>Acumulado<small>Desde tu primer registro</small></span><b>${esc(money(acum(ym)))}</b></div>` : `<svg class="donut" viewBox="0 0 200 200" role="img" aria-label="${tipo === 'gasto' ? 'Gastos' : 'Ingresos'} por categoría">${T ? cs.map(([id, v]) => { const n = v / T * C, p = o; o += n; return `<circle cx="100" cy="100" r="80" fill="none" stroke="${hue(id)}" stroke-width="18" stroke-dasharray="${Math.max(n - (cs.length > 1 ? 2.5 : 0), .8)} ${C}" stroke-dashoffset="${-p}" transform="rotate(-90 100 100)"><title>${esc(name(id))}: ${esc(money(v))}, ${pct(v, T)}</title></circle>`; }).join('') : '<circle cx="100" cy="100" r="80" fill="none" stroke="var(--line)" stroke-width="18"/>'}<text x="100" y="92" text-anchor="middle" font-size="12">Total</text><text x="100" y="116" text-anchor="middle" font-size="22" font-weight="600">${esc(money(T))}</text></svg>
${cs.length ? comp() : ''}${cs.map(([id, v]) => `<div class="bar"><div class="row"><b><i class="dot" style="background:${hue(id)}"></i>${esc(name(id))}</b><span>${esc(money(v))} · ${pct(v, T)}</span></div><div class="tr"><i style="width:${v / T * 100}%;background:${hue(id)}"></i></div>${comp(id, v)}</div>`).join('') || '<p class="mut">Nada registrado este mes.</p>'}`}`)}</div>`;
  },
  plan() {
    const r = of(ym), y = ym.slice(0, 4), bs = S.cats.filter(c => c.t === 'gasto' && c.lim > 0 && !c.off).map(c => ({ c, l: Math.round(c.lim * 100), v: sum(r.filter(x => x.cat === c.id), 'gasto') }));
    let ac = 0; const F = MS.map((n, i) => { const x = of(y + '-' + pad(i + 1)), a = sum(x, 'ingreso'), g = sum(x, 'gasto'); ac += a - g; return { n, m: y + '-' + pad(i + 1), a, g, ac, has: x.length }; }), mx = Math.max(1, ...F.map(f => Math.max(f.a, f.g))), f = F.find(f => f.m === ym);
    const L = bs.reduce((s, b) => s + b.l, 0), U = bs.reduce((s, b) => s + b.v, 0);
    return `<div class="pad"><section class="zm">${metas()}</section><h2 class="tm">Tu mes</h2>${mes()}${col(`<div class="row sec" style="margin-top:14px"><h2>Presupuesto</h2><button class="lnk" data-a="cats">Editar límites</button></div>${L ? `<p class="mut">Usaste ${esc(money(U))} de ${esc(money(L))}, el ${pct(U, L)}.</p>` : '<p class="mut">Pon un límite mensual a las categorías que quieras cuidar.</p>'}
${bs.map(({ c, l, v }) => `<div class="bar ${v > l ? 'over' : ''}"><div class="row"><b>${esc(c.n)}</b><span>${pct(v, l)}</span></div><div class="tr"><i style="width:${Math.min(100, v / l * 100)}%;background:${v > l ? 'var(--acc)' : 'var(--ink)'}"></i></div><small>${esc(money(v))} de ${esc(money(l))}. ${v > l ? 'Te pasaste por ' + esc(money(v - l)) : v === l ? 'Llegaste al límite' : 'Quedan ' + esc(money(l - v))}</small></div>`).join('')}
${fijos()}${cuotas()}
`, `<h2 class="sec">Flujo de caja de ${y}</h2><p style="margin-top:8px">${cap(f.n)}: entró ${esc(money(f.a))}, salió ${esc(money(f.g))}, neto ${esc(money(f.a - f.g))}. Solo en ${y}, hasta ${f.n}: ${esc(money(f.ac))}. Acumulado desde tu primer registro: ${esc(money(acum(ym)))}.</p>
<p class="mut" style="margin-top:8px"><i class="dot" style="background:var(--ink)"></i>Entró &nbsp; <i class="dot" style="background:var(--gold)"></i>Salió</p>
<div class="ch">${F.map(f => `<button data-s="${f.m}" aria-pressed="${f.m === ym}" title="${esc(`${cap(f.n)}: entró ${money(f.a)}, salió ${money(f.g)}`)}" aria-label="${esc(`${f.n}: entró ${money(f.a)}, salió ${money(f.g)}`)}"><i style="height:${f.a / mx * 100}%;background:var(--ink)"></i><i style="height:${f.g / mx * 100}%;background:var(--gold)"></i></button>`).join('')}</div><div class="ml" aria-hidden="true">${F.map(f => `<span>${f.n[0].toUpperCase()}</span>`).join('')}</div>
<details><summary>Ver tabla por mes</summary><div class="scroll"><table><thead><tr><th>Mes</th><th>Entró</th><th>Salió</th><th>Neto</th><th>Acumulado</th></tr></thead><tbody>${F.filter(f => f.has).map(f => `<tr><td>${cap(f.n.slice(0, 3))}</td>${[f.a, f.g, f.a - f.g, f.ac].map(v => `<td>${esc(money(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`)}</div>`;
  },
  ajustes: () => `<div class="pad aju"><h2>Ajustes</h2>
${!demo && G.get('nov') !== NOV.id ? `<div class="gav" role="status"><b>Mi Quipu ya se actualizó</b><p>${NOV.t}</p><button class="lnk" data-a="nov">Entendido</button></div>` : ''}
<div class="set row"><div>Categorías y límites<small>Agrega, renombra, oculta o borra</small></div><button class="lnk" data-a="cats">Editar</button></div>
<div class="set row"><div>Medios de pago y tarjetas<small>${S.meds.filter(m => !m.off).map(m => tag(m.n)).join(', ')}</small>${cards().map(x => `<small>${tag(x.m.n)}: ${when(x).toLowerCase()}</small>`).join('')}</div><button class="lnk" data-a="meds">Editar</button></div>
<div class="set row"><div>Dónde te pagan<small>${aPagar().map(m => `${tag(m.n)} ${esc(m.num)}`).join('<br>') || 'Tu Yape, Plin o cuenta para cobrar'}</small></div><button class="lnk" data-a="nums">Editar</button></div>
${gmailSet()}
<div class="set row"><div>Sonidos<small>${SND.off ? 'Apagados' : 'Encendidos'}</small></div><button class="lnk" data-a="mute">${SND.off ? 'Encender' : 'Apagar'}</button></div>${SND.off ? '' : `<div class="set row"><div>Probar sonido<small>Si no lo oyes, sube el volumen ${PC.matches ? 'de tu PC' : 'con los botones del celular'}</small></div><button class="lnk" data-a="prueba">Escuchar</button></div>${'audioSession' in navigator ? `<div class="set row"><div>Con el iPhone en silencio<small>${SND.fuerte ? 'Suena igual. Puede pausar tu música' : 'No suena'}</small></div><button class="lnk" data-a="fuerte">${SND.fuerte ? 'Que no suene' : 'Que suene'}</button></div>` : ''}`}
<div class="set row"><div>Monedas<small>Principal: ${esc(main().s)}${S.mons.length > 1 ? '. También ' + esc(S.mons.slice(1).map(m => m.s).join(', ')) : ''}</small></div><button class="lnk" data-a="mons">Editar</button></div>
${G.url() && !demo ? `<div class="set row"><div>Tu hoja de Google<small>${S.bad ? `${S.bad} filas no tienen fecha o monto válido y no se cuentan` : 'Aquí se guardan todos tus datos'}</small></div><a href="${G.url()}" target="_blank" rel="noopener">Abrir</a></div>` : ''}
${alone ? '' : `<div class="set"><div class="row"><div>Tenerla como app<small>${prompt ? 'Queda con su ícono en tu pantalla de inicio' : ios ? 'En Safari, toca Compartir y luego «Agregar a inicio»' : 'En el menú del navegador, elige «Instalar app» o «Agregar a pantalla de inicio»'}</small></div>${prompt ? '<button class="lnk" data-a="install">Instalar</button>' : ''}</div></div>`}
<div class="set row"><div>${demo ? 'Estás en el ejemplo' : 'Tu cuenta'}<small>${demo ? 'Nada se guarda' : esc(email)}</small></div><button class="lnk" data-a="out">${demo ? 'Salir del ejemplo' : 'Cerrar sesión'}</button></div>
<p class="mut" style="padding-top:14px">Versión 1.20. Se actualiza sola al abrirla con internet, sin borrar el icono. Imágenes hechas con IA en Canva.</p>
<p style="padding-top:16px"><a class="lnk" href="privacidad.html">Privacidad</a></p></div>`,
};
// Lo nuevo se cuenta una vez, dentro de Ajustes. Cambia el id solo cuando haya algo que contar.
const NOV = { id: 'antojos', t: 'Ahora tienes la categoría «Antojos», la ruleta de categorías da la vuelta entera y los medios de pago también son una ruleta con iconos grandes.' };
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function list() { const k = norm(q.trim()), l = order(k ? of(ym.slice(0, 4)).filter(r => norm(`${r.nota} ${cat(r)} ${r.monto} ${r.med || ''} ${r.debe || ''}`).includes(k)) : of(ym)); return (l.slice(0, lim).map(item).join('') || `<p class="mut" style="padding:14px 0">${k ? 'Nada coincide con tu búsqueda.' : 'Nada registrado este mes.'}</p>`) + (l.length > lim ? '<button class="lnk" data-a="more">Ver más</button>' : ''); }
const GLOGO = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
function render() {
  const top = c => { $('#bar').className = c; $('meta[name=theme-color]').content = getComputedStyle($('#bar')).backgroundColor; };
  if (!S) { top('nino'); $('#app').innerHTML = `<div class="login"><button class="pet" data-anim="nino" aria-label="Un niño teje un quipu. Escuchar su música"></button><div><h1>Mi Quipu</h1><p>Anota lo que gastas y ganas. Todo se guarda en tu propia hoja de Google.</p>${msg ? `<p class="warn" role="alert">${esc(msg)}</p>` : ''}${inapp ? `<p class="warn">Google no deja entrar desde este navegador. Abre esta web en ${ios ? 'Safari' : 'Chrome'}.</p>` : ''}${CONFIG.CLIENT_ID ? `<button class="goog" data-a="login">${GLOGO}Entrar con Google</button>` : ''}<button class="alt" data-a="demo">Ver un ejemplo</button><small>Solo pide permiso para la hoja que crea. <a href="privacidad.html">Privacidad</a></small></div></div>`; pets(); return; }
  const note = demo ? ['Datos de ejemplo. Nada se guarda.', 'out', 'Salir'] : st === 'auth' ? [waiting() ? `${waiting()} por enviar` : '', 'login', 'Actualizar']  : st === 'err' ? [msg, 'sync', 'Reintentar'] : st === 'busy' && !last && !S.rows.length ? ['Preparando tu hoja…'] : null;
  const suave = !demo && st === 'auth'; top(note && !suave ? 'gold' : view === 'inicio' ? 'red' : '');
  const id = document.activeElement?.id, sel = id === 'q' && document.activeElement.selectionStart;
  const due = view === 'cobrar' ? 0 : owedAll(), who = due && new Set(all().flatMap(r => (people(r) || []).filter(p => !p.paid).map(p => norm(p.n)))).size;
  $('#app').innerHTML = `${note ? `<div class="note row${suave ? ` sua${view === 'inicio' ? ' ini' : ''}` : ''}" role="status"><span>${esc(note[0])}</span>${note[1] ? `<button data-a="${note[1]}">${note[2]}</button>` : ''}</div>` : ''}<main${due ? ' class="due"' : ''}>${V[view]()}</main>${due ? `<button class="cob" data-v="cobrar"><i>${who}</i><span><small>Por cobrar</small>${esc(money(due))}</span></button>` : ''}<nav class="tabs" aria-label="Secciones"><div>${[['inicio', 'Inicio'], ['reporte', 'Reporte'], 0, ['plan', 'Plan'], ['ajustes', CHAK]].map(x => x ? `<button data-v="${x[0]}" ${x[1] === CHAK ? 'aria-label="Ajustes"' : ''} ${view === x[0] ? 'aria-current="page"' : ''}>${x[1]}</button>` : '<button class="add" data-a="add" aria-label="Registrar gasto o ingreso">' + INTI() + '</button>').join('')}</div></nav>`;
  ruleta(); ruedaM(); pets(); if (id === 'q' && $('#q')) { $('#q').focus(); $('#q').setSelectionRange(sel, sel); }
}

/* personajes: cada uno es una sola imagen que se vuelve a colocar, así no empieza de nuevo cada vez que se dibuja la pantalla */
const PET = {}, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
// En PC se ven más grandes: primero sale la imagen de siempre y, cuando termina de bajar, la cambia por una del doble de tamaño.
const grande = {}, arteDe = n => `arte/${grande[n] ? 'hd/' : ''}${n}.webp`;
function mejora(n) {
  if (!PC.matches || n === 'llama' || n in grande) return; grande[n] = false; const f = `arte/hd/${n}${still ? '-q' : ''}.webp`, h = new Image;
  h.onload = () => { grande[n] = true; const i = PET[n]; if (i && !i.src.startsWith('blob:')) i.src = f; }; h.onerror = () => { delete grande[n]; }; h.src = f;
}
const petImg = n => { PET[n] ??= Object.assign(new Image, { alt: '', decoding: 'async', src: `arte/${n}${still ? '-q' : ''}.webp`, draggable: false }); mejora(n); return PET[n]; };
const pets = () => document.querySelectorAll('#app .pet').forEach(b => b.append(b.dataset.anim === 'llama' && ropa() ? ROPERO.pet(ropa(), petImg('llama')) : petImg(b.dataset.anim)));
// La boa se traga al cuy una vez y luego queda con la barriga moviéndose. Un archivo nuevo en memoria la hace empezar desde el inicio.
let boaT, boaU;
async function boaGo() {
  const i = petImg('boa'); if (still) return; mejora('boa-llena'); clearTimeout(boaT);
  try { const b = await (await fetch(PC.matches ? 'arte/hd/boa.webp' : 'arte/boa.webp')).blob(); if (boaU) URL.revokeObjectURL(boaU); i.src = boaU = URL.createObjectURL(b); boaT = setTimeout(() => i.src = arteDe('boa-llena'), 5950); } catch { }
}
// En la entrada, el primer toque en cualquier parte libre pone la música (iPhone no deja que suene sola). Tocar al niño la prende y la apaga.
let baile;
const quieto = () => { clearTimeout(baile); baile = 0; SND.stop(); PET.nino?.classList.remove('baila'); };
const fiesta = () => { quieto(); const d = SND.music('fiesta'); if (!d) return; petImg('nino').classList.add('baila'); baile = setTimeout(quieto, d * 1000); };
document.addEventListener('click', e => { if (!S && !D.open && !baile && e.target.closest('.login') && !e.target.closest('button,a')) fiesta(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && baile) quieto(); });
const petGo = n => { if (n === 'nino') baile ? quieto() : fiesta(); else if (n === 'boa') boaGo().then(() => SND.play('boa')); else SND.play(n === 'cuye' ? 'chilla' : n); };

/* formularios */
const D = $('#dlg'); let F = null;
const show = h => { D.innerHTML = h; if (!D.open) D.showModal(); };
const bad = t => { SND.play('error'); const e = D.querySelector('.err'); e.textContent = t; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); };
// a: aviso del correo, para completar antes de guardar
function entry(r, a) {
  F = r ? { k: 'mov', r, tipo: r.tipo, cat: r.cat, med: r.med || '', cu: r.cuotas > 1 ? String(r.cuotas) : '' } : { k: 'mov', tipo: 'gasto', cat: a?.cat || '', med: a?.med || '', cu: '', av: a, date: !!a };
  // Partes iguales quedan automáticas; las que se escribieron a mano, o ya se pagaron, quedan fijas.
  const ps = r && people(r); if (ps?.length) { const T = Math.round((r.cuenta || 0) * 100) || Math.round(r.monto * 100) + ps.reduce((s, p) => s + p.c, 0), fix = p => (p.c / 100).toFixed(2); F.T = T; F.eq = true; F.otro = !r.monto && ps.length === 1; F.sp = ps.map(p => ({ n: p.n, a: p.paid ? fix(p) : '', paid: p.paid })); if (split(T).l.some((c, i) => c !== ps[i].c)) { F.eq = false; F.sp.forEach((p, i) => p.a = fix(ps[i])); } }
  const mons = S.mons.slice(); if (r && !mons.some(m => m.c === r.mon)) mons.push({ c: r.mon, s: r.mon, tc: r.tc });
  const d = r || a ? null : G.get('draft'); if (d) { F.tipo = d.tipo; F.cat = d.cat; F.med = d.med || ''; F.mp = !!d.med; F.sp = d.sp; F.eq = d.eq; F.otro = d.otro; F.cu = d.cu || ''; F.rep = d.rep || ''; }
  show(`<form novalidate><div class="row"><h2>${r ? 'Editar registro' : 'Nuevo registro'}</h2><button type="button" data-a="close">Cerrar</button></div><div class="seg" id="ft" style="margin-top:8px"></div>
<div class="mq"><label for="fm" id="fl">Monto</label><div class="mz">${mons.length > 1 ? `<select id="fk" aria-label="Moneda">${mons.map(m => `<option value="${esc(m.c)}">${esc(m.s)}</option>`).join('')}</select>` : `<i>${esc(mons[0]?.s || main().s)}</i>`}<input id="fm" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(r ? (F.sp ? F.T / 100 : r.monto).toFixed(2) : a ? a.monto.toFixed(2) : d?.monto)}"></div>${KIPU}</div>
<div class="rul cat" id="fc" role="group" aria-label="Categoría, desliza para girar"></div><label id="fpl"></label><div class="rul cat mpr" id="fp" role="group" aria-label="Medio de pago, desliza para girar"></div><div id="fq"></div><div id="fr"></div><label>Fecha<input id="ff" type="date" value="${r ? r.fecha : a ? a.fecha : today()}"></label><p id="fh" class="mut" role="status"></p><label>Nota (opcional)<input id="fn" maxlength="200" autocomplete="off" value="${esc(r ? r.nota : a ? a.comercio : d?.nota)}"></label><div class="foto" id="fo"></div><div id="fs"></div>
<p class="err" role="alert" hidden></p><button class="main" style="margin-top:18px">Guardar</button>${r ? '<button type="button" class="lnk" style="width:100%;margin-top:6px" data-a="del">Borrar</button>' : ''}</form>`);
  if ($('#fk')) $('#fk').value = r ? r.mon : a ? a.mon : mons.some(m => m.c === d?.mon) ? d.mon : mons[0].c; pick(); drawSplit(); drawCu(); drawRep(); drawFoto(); nudos(); document.fonts?.ready.then(nudos); if (!r && !a) $('#fm').focus();
  if (r && (r.foto || PH.has(r.id) || DEMOPH[r.id])) seeFoto(r);
}
const CAM = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/></svg>';
const urls = []; const url = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };
function drawFoto() {
  const r = F.r, has = F.foto || !F.quit && r && (r.foto || PH.has(r.id) || DEMOPH[r.id]);
  $('#fo').innerHTML = `${F.src ? `<button type="button" class="ver" data-a="zoom" aria-label="Agrandar la foto"><img alt="Foto del registro" src="${F.src}"></button>` : ''}<div><label class="cam">${CAM}<span>${has ? 'Cambiar foto' : 'Agregar foto (opcional)'}</span><input type="file" id="fi" accept="image/*"></label>${has ? `<button type="button" class="lnk" data-a="nofoto">Quitar foto</button>` : ''}${has && !F.src ? `<small>${F.fe || 'Cargando la foto…'}</small>` : ''}${!F.foto && !F.quit && G.fileId(r?.foto) ? `<a class="lnk" target="_blank" rel="noopener" href="${esc(G.link(G.fileId(r.foto)))}">Abrir en Drive</a>` : ''}</div>`;
}
async function seeFoto(r) {
  const f = F; let b; try { const p = DEMOPH[r.id] || PH.has(r.id) && await getPH(r.id); b = p ? new Blob([p.buf], { type: 'image/jpeg' }) : await G.photo(r.foto); } catch { }
  if (F !== f || F.foto || F.quit) return; if (b) F.src = url(b); else F.fe = 'No pude cargar la foto ahora.'; drawFoto();
}
async function takeFoto(file) {
  const f = F; if (!file) return; try { const b = await shrink(file), buf = await b.arrayBuffer(); if (F !== f) return; F.foto = { buf }; F.quit = false; F.src = url(b); drawFoto(); SND.play('foto'); } catch { if (F === f) bad('No pude leer esa foto. Prueba con otra.'); }
}
const tono = c => tinte(c.id, c.t);
// Un registro con una categoría ya borrada la conserva al editarlo.
const vieja = () => F.r?.cat && F.r.tipo === F.tipo && !S.cats.some(c => c.id === F.r.cat) ? [{ id: F.r.cat, n: cat(F.r), t: F.tipo, lim: 0, off: false }] : [], catF = () => S.cats.concat(vieja()).find(c => c.id === F.cat && c.t === F.tipo);
const elegida = () => { D.querySelectorAll('#fc [aria-label]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fc === F.cat)); const c = catF(); D.querySelector('form>.main').textContent = c ? `Guardar en ${c.n}` : 'Guardar'; };
function pick() {
  $('#ft').innerHTML = [['gasto', 'Gasto'], ['ingreso', 'Ingreso']].map(([t, n]) => `<button type="button" data-ft="${t}" aria-pressed="${F.tipo === t}">${n}</button>`).join('');
let fc = $('#fc'); const cs = S.cats.filter(c => c.t === F.tipo && (!c.off || c.id === F.r?.cat)).concat(vieja());
  if (fc.dataset.t !== F.tipo) {
    // Empieza en la que más usas. Si un registro viejo tiene una categoría que ya no existe, no elige por ti.
    if (!cs.some(c => c.id === F.cat)) { const u = {}; all().forEach(r => { if (r.tipo === F.tipo) u[r.cat] = (u[r.cat] || 0) + 1; }); F.cat = F.r?.tipo === F.tipo || F.av && F.tipo === 'gasto' ? '' : cs.slice().sort((a, b) => (u[b.id] || 0) - (u[a.id] || 0))[0]?.id || ''; }
    // Elemento nuevo: así los avisos de la ruleta anterior no siguen vivos y no cambian la categoría.
    const nu = fc.cloneNode(false); fc.replaceWith(nu); fc = nu; fc.dataset.t = F.tipo; fc.innerHTML = cs.map(c => `<button type="button" data-fc="${esc(c.id)}" aria-label="${esc(c.n)}"><span class="rc" style="--h:${tono(c)}">${CATI(c)}<b>${esc(c.n)}</b></span></button>`).join(''); rueda(fc, F.cat, { cae: 5, giro: 5, min: 120, cb: v => { if (F?.k !== 'mov') return; F.cat = v; elegida(); draft(); } });
  } elegida();
  medios();
}
// Medios de pago: otra ruleta. Empieza en el que más usas para gastos o para ingresos, hasta que elijas uno.
const elegidoM = () => { D.querySelectorAll('#fp [aria-label]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fp === F.med)); $('#fpl').innerHTML = `${F.tipo === 'gasto' ? '¿Cómo lo pagaste?' : '¿Cómo lo recibiste?'}${F.med ? ` <b>${esc(F.med)}</b>` : ''}`; hint(); };
let tM = 0, tB = 0;
const cambiaM = n => { F.med = n; F.mp = true; elegidoM(); draft(); clearTimeout(tM); tM = setTimeout(() => { if (F?.k !== 'mov') return; drawCu(); drawRep(); }, 180); };
function medios() {
  let e = $('#fp'); if (e.dataset.t === F.tipo) return elegidoM();
  if (!F.r && !F.av && !F.mp) { const u = {}; all().forEach(r => { if (r.tipo === F.tipo && r.med) u[r.med] = (u[r.med] || 0) + 1; }); F.med = S.meds.filter(m => !m.off).sort((a, b) => (u[b.n] || 0) - (u[a.n] || 0))[0]?.n || ''; }
  const ms = S.meds.filter(m => !m.off || m.n === F.med); if (F.med && !ms.some(m => m.n === F.med)) ms.push({ n: F.med });
  const nu = e.cloneNode(false); e.replaceWith(nu); e = nu; e.dataset.t = F.tipo; e.hidden = !ms.length;
  e.innerHTML = ms.map(m => { const b = bank(m.n), c = isCred(m.n); return `<button type="button" data-fp="${esc(m.n)}" aria-label="${esc(m.n)}"><span class="rc ${c ? 'cre' : b ? 'f-' + b[1] : ''}">${c || b ? tag(m.n) : `<em aria-hidden="true">${esc([...m.n.trim()][0]?.toUpperCase() || '')}</em><b>${esc(m.n)}</b>`}</span></button>`; }).join('');
  rueda(e, F.med, { cae: 5, giro: 5, min: 100, cb: v => { if (F?.k === 'mov') cambiaM(v); } }); elegidoM(); billetes(e);
}
// El billete de Efectivo va pasando por los que hay, de menor a mayor.
function billetes(e) {
  clearInterval(tB); const l = [...e.querySelectorAll('.logo.efectivo')]; if (!l.length || calma.matches) return;
  const f = [10, 20, 50, 100, 200].flatMap(b => [b + 'a', b + 'n']); let i = f.indexOf(l[0].getAttribute('src').match(/(\w+)\.svg/)[1]);
  tB = setInterval(() => { if (!e.isConnected || !D.open) return clearInterval(tB); if (document.hidden) return; i = (i + 1) % f.length; l.forEach(x => { x.src = `logos/billetes/${f[i]}.svg`; }); }, 1600);
}
// Dice en qué estado de cuenta cae la compra, o avisa si la fecha es anterior al saldo escrito.
function hint() {
  const e = $('#fh'), f = $('#ff')?.value, m = acct(F.med); if (!e) return; e.textContent = !m || !/^\d{4}-\d\d-\d\d$/.test(f) ? '' : (isCard(m) && m.corte && F.tipo === 'gasto' ? `Entra en el corte del ${day(corteDe(m, f))}${m.dia ? ` y se paga el ${day(pagoDe(m, corteDe(m, f)))}` : ''}. ` : '') + (m.desde && f < m.desde ? `Es de antes de que pusieras tu ${isCard(m) ? 'deuda' : 'saldo'}, así que no lo mueve.` : '');
}
/* al contado o en cuotas: solo con tarjeta de crédito */
const cuN = () => F.tipo === 'gasto' && isCred(F.med) && F.cu !== '' ? Number(F.cu) : 0, cuOk = n => Number.isInteger(n) && n >= 2 && n <= 60;
function drawCu() {
  const e = $('#fq'); if (!e) return; if (F.tipo !== 'gasto' || !isCred(F.med)) { e.innerHTML = ''; return; }
  const on = F.cu !== '' || F.cuo; e.innerHTML = `<div class="modo">${[[0, 'Al contado'], [1, 'En cuotas']].map(([v, n]) => `<button type="button" data-cuo="${v}" aria-pressed="${on === !!v}">${n}</button>`).join('')}</div>${on ? `<div class="caja"><label style="margin-top:0">¿En cuántas cuotas?<input id="fqn" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="Ejemplo: 6" value="${esc(F.cu)}"></label><div class="chips">${[3, 6, 12, 24].map(n => `<button type="button" data-cu="${n}" aria-pressed="${+F.cu === n}">${n}</button>`).join('')}</div><label>¿Te cobran intereses? Pon cuánto pagas cada mes (opcional)<input id="fqm" inputmode="decimal" autocomplete="off" placeholder="0.00"></label><p id="cu" role="status"></p></div>` : ''}`; calcCu();
}
function calcCu() {
  const e = $('#cu'); if (!e) return; const n = cuN(), T = Math.round(cash($('#fm').value) * 100); D.querySelectorAll('[data-cu]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.cu === n));
  if (!cuOk(n)) { e.textContent = 'Elige entre 2 y 60 cuotas.'; return; } if (!(T > 0)) { e.textContent = 'Escribe el monto para ver cada cuota.'; return; }
  const f = $('#ff').value, s = F.sp ? split(T) : null, me = s ? s.me : T, a = f.slice(0, 7), z = shift(a, n - 1), yr = m => a.slice(0, 4) === z.slice(0, 4) ? '' : ' de ' + m.slice(0, 4);
  e.textContent = `${n} cuotas de ${money(Math.floor(T / n), cur())}${T % n ? ' aproximadamente' : ''}. En total pagas ${money(T, cur())}. ` + (F.otro && F.sp ? 'No cuenta como gasto tuyo.' : me > 0 ? `Cuenta como gasto ${s ? 'tu parte, ' : ''}${money(Math.floor(me / n), cur())} cada mes, de ${mn(a)}${yr(a)} a ${mn(z)}${yr(z)}.` : '');
}
/* se repite */
function drawRep() {
  const e = $('#fr'); if (!e) return; const s = F.r && subOf(F.r);
  if (s) { e.innerHTML = `<p class="mut" style="margin-top:14px">Viene de un gasto que se repite cada ${s.cada}. Para cambiarlo o cancelarlo, entra a Plan, en Gastos fijos.</p>`; return; }
  if (F.tipo !== 'gasto' || F.cuo || cuN()) { F.rep = ''; e.innerHTML = ''; return; }
  e.innerHTML = `<label>¿Se repite?</label><div class="chips">${[['', 'No'], ['mes', 'Cada mes'], ['año', 'Cada año']].map(([v, n]) => `<button type="button" data-rep="${v}" aria-pressed="${(F.rep || '') === v}">${n}</button>`).join('')}</div><p id="re" role="status"></p>`; calcRep();
}
function calcRep() {
  const e = $('#re'), f = $('#ff').value; if (!e) return; if (!F.rep || !/^\d{4}-\d\d-\d\d$/.test(f)) { e.textContent = ''; return; }
  const s = { hasta: f, dia: +f.slice(8), mes: +f.slice(5, 7), cada: F.rep }, k = subDues(s).length;
  e.textContent = `Se anotará solo cada ${F.rep === 'mes' ? `mes, el día ${s.dia}` : `año, el ${day(f)}`}${s.dia > 28 && F.rep === 'mes' ? ', o el último día si el mes es más corto' : ''}. ${k ? `También se ${k === 1 ? 'anotará 1 que ya pasó' : `anotarán ${k} que ya pasaron`} desde esa fecha.` : `El próximo: ${day(subAt(s, 1))}${F.rep === 'año' ? ' de ' + subAt(s, 1).slice(0, 4) : ''}.`}`;
}
const clean = t => (t || '').replace(/\s*\(pagad[oa]\)/gi, '');
const perMes = s => Math.round(s.monto * (S.mons.find(m => m.c === s.mon)?.tc || 1) * 100 / (s.cada === 'año' ? 12 : 1));
const fijos = () => { const on = S.subs.filter(s => !s.off); return `<h2 class="sec">Gastos fijos</h2>${S.subs.length ? `<p style="margin-top:8px">Suman ${esc(money(on.reduce((a, s) => a + perMes(s), 0)))} al mes. Se anotan solos cuando abres la app.</p>${S.subs.map(s => `<div class="row deu"><span>${esc(s.n)}<small>${s.med ? tag(s.med) + ' · ' : ''}${s.off ? 'En pausa' : `Próximo: ${day(subAt(s, 1))}`}</small></span><b>${esc(money(Math.round(s.monto * 100), sym(s)))}<small>al ${s.cada}</small></b><button data-sub="${esc(s.id)}" aria-label="Cambiar ${esc(s.n)}">Cambiar</button></div>`).join('')}` : '<p class="mut" style="margin-top:8px">Para una suscripción, registra el gasto y en «¿Se repite?» elige «Cada mes» o «Cada año».</p>'}`; };
function subEdit(id) {
  const s = S.subs.find(s => s.id === id); if (!s) return; F = { k: 'sub', s };
  show(`<form novalidate><div class="row"><h2>${esc(s.n)}</h2><button type="button" data-a="close">Cerrar</button></div><p class="mut">Los cambios valen desde el próximo cobro. Lo que ya se anotó no cambia.</p><label>Nombre<input id="sn" maxlength="200" autocomplete="off" value="${esc(s.n)}"></label><label>Monto cada ${s.cada} (${esc(sym(s))})<input id="sm" inputmode="decimal" autocomplete="off" value="${s.monto.toFixed(2)}" ${s.debe ? 'disabled' : ''}></label>${s.debe ? `<p class="mut">Es tu parte de ${esc(money(Math.round(s.cuenta * 100), sym(s)))}. Para cambiar cómo se divide, cancélalo y regístralo otra vez.</p>` : ''}<label>Día en que te cobran<input id="sd" inputmode="numeric" maxlength="2" autocomplete="off" value="${s.dia}"></label>
<p class="err" role="alert" hidden></p><button class="main" style="margin-top:18px">Guardar</button><button type="button" class="div" data-a="pausa">${s.off ? 'Reanudar' : 'Pausar'}</button><button type="button" class="lnk" style="width:100%;margin-top:6px" data-a="finsub">Cancelar este gasto fijo</button></form>`);
}
async function putSub(f, t, btn) {
  const id = F.s.id, go = l => f(l, id); if (btn) btn.disabled = true;
  try { if (demo) S.subs = go(S.subs); else await online(d => G.saveSubs(go(d.subs))); D.close(); render(); SND.play('listo'); toast(t); } catch (e) { if (btn) btn.disabled = false; bad(say(e)); }
}
function saveSub(btn) {
  const n = $('#sn').value.trim(), m = F.s.debe ? F.s.monto : cash($('#sm').value), d = Number($('#sd').value);
  if (!n) return bad('Escribe un nombre.'); if (!(m > 0) && !F.s.debe) return bad('Escribe un monto mayor que cero.'); if (!Number.isInteger(d) || d < 1 || d > 31) return bad('El día va del 1 al 31.');
  return putSub((l, id) => l.map(s => s.id === id ? { ...s, n, monto: m, dia: d } : s), 'Cambio guardado', btn);
}
// Al reanudar, lo que venció durante la pausa no se anota.
const pausa = b => { const off = F.s.off; return putSub((l, id) => l.map(s => s.id === id ? { ...s, off: !off, hasta: off ? subDues(s).at(-1) || s.hasta : s.hasta } : s), off ? 'Se volverá a anotar solo' : 'En pausa', b); };
const finsub = b => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Toca otra vez para cancelarlo'; return; } return putSub((l, id) => l.filter(s => s.id !== id), 'Cancelado. Lo que ya se anotó sigue ahí', b); };
// Reparte la cuenta en céntimos. Lo que sobra al dividir queda en tu parte.
function split(T) {
  if (F.otro) return { l: [T], me: 0 };
  const fx = F.sp.map(p => p.a === '' ? null : Math.round(cash(p.a) * 100)), used = fx.reduce((s, x) => s + (x || 0), 0), k = fx.filter(x => x === null).length;
  const each = Math.floor((T - used) / (k + 1)), l = fx.map(x => x === null ? each : x); return { l, me: T - l.reduce((s, x) => s + x, 0) };
}
const llego = () => { if (!F.r || !F.sp || !some()) return ''; const was = people(F.r) || []; if (!F.sp.some((p, i) => p.paid && !was[i]?.paid)) return ''; F.cob ??= accts().find(m => m === acct(F.r.med))?.n || accts()[0]?.n || ''; return `<label>¿A dónde te llegó lo que pagaron?<select id="fcob">${recibe().map(m => `<option ${F.cob === m.n ? 'selected' : ''}>${esc(m.n)}</option>`).join('')}<option value="" ${F.cob ? '' : 'selected'}>A ninguna de estas</option></select></label>`; };
// El monto cuelga de un quipu: un nudo por cada número escrito. El campo crece con lo que se escribe para quedar al centro.
const KIPU = `<svg class="kp" viewBox="0 0 340 50" aria-hidden="true"><path class="so" d="M6 9Q85 17 170 10T334 9"/>${[...Array(8)].map((_, i) => { const x = 37 + i * 38, c = ['#f2b01e', '#0b8a80', '#e0457b', '#3a8ee6'][i % 4]; return `<g style="--k:${c}"><path class="hi" d="M${x} 12q${i % 2 ? -2 : 2} 15 0 33"/><g class="nd"><ellipse cx="${x + (i % 2 ? -.8 : .8)}" cy="29" rx="6.500" ry="4.700"/><path d="M${x - 4} 31q4-6 8-4"/></g></g>`; }).join('')}</svg>`;
let regla;
function nudos() {
  const i = $('#fm'); if (!i) return; const n = i.value.replace(/\D/g, '').length; D.querySelectorAll('.kp>g').forEach((g, k) => g.classList.toggle('on', k < n));
  i.style.fontSize = ''; const e = getComputedStyle(i), z = i.parentNode; regla ||= document.createElement('canvas').getContext('2d'); regla.font = `${e.fontWeight} ${e.fontSize} ${e.fontFamily}`;
  const w = Math.ceil(regla.measureText(i.value || '0.00').width) + 8, cabe = z.clientWidth - z.firstElementChild.offsetWidth - 8; if (w > cabe) i.style.fontSize = Math.max(20, Math.floor(parseFloat(e.fontSize) * cabe / w)) + 'px'; i.style.width = Math.min(w, cabe) + 'px';
}
const cur = () => S.mons.find(m => m.c === ($('#fk')?.value || F.r?.mon))?.s || F.r?.mon || main().s;
function drawSplit() {
  const e = $('#fs'); if (F.tipo !== 'gasto' || F.r && people(F.r) === null) { e.innerHTML = ''; $('#fl').textContent = 'Monto'; return; }
  $('#fl').textContent = F.otro && F.sp ? 'Lo que pagaste' : F.sp ? 'Cuenta completa' : 'Monto';
  if (F.sp && F.otro) {
    const p = F.sp[0]; e.innerHTML = `<div class="caja"><div class="row"><b>Lo pagué por otra persona</b><button type="button" class="lnk" data-a="nosplit">Quitar</button></div><label>¿A quién le vas a cobrar?</label><div class="pers uno"><input data-p="0" data-f="n" maxlength="40" autocomplete="off" aria-label="¿A quién le vas a cobrar?" placeholder="Nombre" value="${esc(p.n)}">${F.r ? `<button type="button" data-paid="0" aria-pressed="${!!p.paid}">${p.paid ? 'Pagó' : 'Debe'}</button>` : ''}</div>${llego()}<p id="me" role="status"></p></div>`; calc(); return;
  }
  e.innerHTML = !F.sp ? '<button type="button" class="div" data-a="split">Dividir la cuenta con otros</button><button type="button" class="div" data-a="otro">Lo pagué por otra persona</button>' : `<div class="caja ${F.pop ? 'pop' : ''}"><div class="row"><b>Dividir la cuenta</b><button type="button" class="lnk" data-a="nosplit">No dividir</button></div>
<canvas class="minka" role="img" aria-label="${F.sp.length + 1} personas de la mano en una ronda"></canvas>
<div class="modo">${[[1, 'Partes iguales', 'A todos les toca lo mismo'], [0, 'Cada uno lo suyo', 'Cada uno pidió algo diferente']].map(([v, n, s]) => `<button type="button" data-eq="${v}" aria-pressed="${!!F.eq === !!v}">${n}<small>${s}</small></button>`).join('')}</div>
<div class="cta"><span>¿Entre cuántos, contándote?</span><button type="button" data-a="less" aria-label="Uno menos" ${F.sp.length < 2 ? 'disabled' : ''}>−</button><b>${F.sp.length + 1}</b><button type="button" data-a="plus" aria-label="Uno más">+</button></div>
${F.sp.map((p, i) => `<div class="pers"><input data-p="${i}" data-f="n" maxlength="40" autocomplete="off" aria-label="Nombre de la persona ${i + 1}" placeholder="Amigo ${i + 1}" value="${esc(p.n)}">${F.eq ? `<output data-o="${i}"></output>` : `<input data-p="${i}" data-f="a" inputmode="decimal" autocomplete="off" aria-label="Lo que pidió la persona ${i + 1}" placeholder="0.00" value="${esc(p.a)}">`}${F.r ? `<button type="button" data-paid="${i}" aria-pressed="${!!p.paid}">${p.paid ? 'Pagó' : 'Debe'}</button>` : ''}</div>`).join('')}${llego()}<p id="me" role="status"></p></div>`;
  if (F.sp) { minka(e.querySelector('canvas'), F.sp.length + 1, F.pop || !F.seen); F.seen = true; }
  if (F.pop) { F.pop = false; e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  calc();
}
// Con intereses, el monto pasa a ser lo que se termina pagando.
function inter() { const v = cash($('#fqm')?.value || ''), n = cuN(); if (v > 0 && cuOk(n)) $('#fm').value = (Math.round(v * 100) * n / 100).toFixed(2); nudos(); }
function calc() {
  nudos();
  calcCu();
  if (!F.sp || !$('#me')) return; const T = Math.round(cash($('#fm').value) * 100), s = T > 0 ? split(T) : null;
  F.sp.forEach((p, i) => { const o = D.querySelector(`[data-o="${i}"]`); if (o) o.textContent = s && s.l[i] > 0 ? money(s.l[i], cur()) : '–'; });
  if (F.otro) { $('#me').textContent = !s ? 'Escribe cuánto pagaste.' : F.sp[0].paid ? 'Ya te lo pagó. No cuenta como gasto tuyo.' : `Te debe ${money(T, cur())}. No cuenta como gasto tuyo.`; return; }
  if (!F.eq) { const miss = F.sp.findIndex(p => p.a === ''); if (s && miss >= 0) { $('#me').textContent = `Escribe cuánto pidió ${F.sp[miss].n.trim() || 'Amigo ' + (miss + 1)}. Lo que sobre será tu parte.`; return; } }
  $('#me').textContent = !s ? 'Escribe la cuenta completa para ver cuánto le toca a cada uno.' : isNaN(s.me) ? 'Revisa los montos.' : s.me < 0 || s.l.some(x => x <= 0) ? 'Las partes suman más que la cuenta.' : `Tu parte: ${money(s.me, cur())}. Te deben: ${money(T - s.me - F.sp.reduce((a, p, i) => a + (p.paid ? s.l[i] : 0), 0), cur())}.`;
}
async function saveMov(btn) {
  const m = cash($('#fm').value), f = !F.r && !F.date ? today() : $('#ff').value, c = catF();
  if (!(m > 0)) return bad('Escribe un monto mayor que cero, con dos decimales como máximo.'); if (!c) return bad('Elige una categoría.'); if (!F.med && !F.r && S.meds.some(m => !m.off)) return bad(F.tipo === 'gasto' ? 'Elige cómo lo pagaste.' : 'Elige cómo lo recibiste.'); if (!/^\d{4}-\d\d-\d\d$/.test(f) || f < '1950') return bad('Elige una fecha.');
  const mon = $('#fk')?.value || F.r?.mon || main().c, tc = F.r?.mon === mon ? F.r.tc : S.mons.find(x => x.c === mon)?.tc || 1;
  const nq = isCred(F.med) && F.tipo === 'gasto' && (F.cu !== '' || F.cuo) ? Number(F.cu) : 0; if (nq !== 0 && !cuOk(nq) || F.cuo && F.tipo === 'gasto' && isCred(F.med) && !cuOk(nq)) return bad('Escribe en cuántas cuotas, entre 2 y 60.');
  const r = { id: F.r?.id || F.av?.id || crypto.randomUUID(), fecha: f, tipo: F.tipo, cat: c.id, cn: c.n, monto: m, mon, tc, nota: $('#fn').value.trim(), med: F.med, cuenta: 0, debe: '', cuotas: nq };
  r.foto = F.r && !F.quit ? all().find(x => x.id === r.id)?.foto || '' : '';
  if (F.r && people(F.r) === null) { r.cuenta = F.r.cuenta; r.debe = F.r.debe; }
  else if (F.sp && F.tipo === 'gasto') {
    if (F.otro && !F.sp[0].n.trim()) return bad('Escribe a quién le vas a cobrar.');
    if (!F.eq && F.sp.some(p => p.a === '')) return bad('Falta escribir cuánto pidió cada uno.');
    const s = split(Math.round(m * 100)); if (isNaN(s.me) || s.l.some(x => !(x > 0))) return bad('Revisa cuánto le toca a cada uno.'); if (s.me < 0) return bad('Las partes suman más que la cuenta.');
    r.cuenta = m; r.monto = s.me / 100; r.debe = debt(F.sp.map((p, i) => ({ n: String(p.n).replace(/[;:()]/g, ' ').replace(/\s+/g, ' ').trim() || `Amigo ${i + 1}`, c: s.l[i], paid: p.paid })));
  }
  if (demo) { if (F.foto) DEMOPH[r.id] = F.foto; else if (F.quit) delete DEMOPH[r.id]; }
  else try { if (F.foto) await putPH(r.id, F.foto); else if (F.quit) await delPH(r.id); } catch { if (F.foto) return bad('Tu navegador no deja guardar la foto. Quítala o sal del modo privado.'); }
  let fijo = null;
  if (F.rep && F.tipo === 'gasto' && !nq && !(F.r && subOf(F.r))) {
    fijo = { id: crypto.randomUUID().slice(0, 8), n: r.nota || c.n, cada: F.rep, dia: +f.slice(8), mes: +f.slice(5, 7), monto: r.monto, mon, med: r.med, cn: c.n, cat: c.id, hasta: f, off: false, cuenta: r.cuenta, debe: clean(r.debe), o: r.id }; btn.disabled = true;
    try { if (demo) S.subs.push(fijo); else await online(d => G.saveSubs(d.subs.concat(fijo))); } catch (e) { btn.disabled = false; if (e.code === 'auth') { st = 'auth'; render(); } return bad(e.code === 'auth' || e.code === 'net' ? 'Para un gasto que se repite necesitas conexión y haber entrado con Google.' : say(e)); }
    F.rep = ''; btn.disabled = false;
  }
  // Quien ya te pagó: esa plata entra a la cuenta elegida. Si se corrige a «Debe», se quita.
  const was = F.r && people(F.r) || [], now = people(r) || [], inT = now.map((p, i) => p.paid && !was[i]?.paid && some() && F.cob ? cobroT(r, p, i, F.cob) : null).filter(Boolean), noT = was.map((p, i) => p.paid && !now[i]?.paid ? `cobro-${r.id}-${i}` : '').filter(x => x && TR().some(t => t.id === x));
  const oldFoto = F.quit && !F.foto && F.r?.foto;
  const pend = F.r && S.out.some(x => x.id === r.id);
  if (F.r && !pend) { btn.disabled = true; try { if (demo) { S.rows = S.rows.map(x => x.id === r.id ? r : x); putT(inT, noT); } else await online(async () => { if (noT.length) await delT(noT); if (inT.length) await G.addT(inT); await G.update(r); if (oldFoto) await G.trash(oldFoto, true); }); } catch (e) { btn.disabled = false; if (e.code === 'auth') { st = 'auth'; render(); } return bad(say(e)); } }
  else {
    if (demo) S.rows.push(r);
    else { const before = S.out; S.out = (G.get('out:' + email) || []).filter(x => x.id !== r.id).concat(r); if (!keepOut()) { S.out = before; return bad('Tu navegador no deja guardar datos. Sal del modo privado e inténtalo otra vez.'); } if (F.r) putT(inT, noT); }
    G.put('draft', null);
  }
  if (fijo && demo) recur(); SND.play(F.r ? 'listo' : r.tipo); const ed = !!F.r, cta = acct(r.med), sal = saldo(cta), queda = sal != null && f >= cta.desde && f <= today() ? isCard(cta) ? `. Debes ${money(sal)} en esa tarjeta` : `. Te quedan ${money(sal)} en ${cta.n}` : ''; ym = f.slice(0, 7); if (F.av) sigueAv(); D.close(); render(); const al = alerta(r); toast(al ? `Guardado. ${al}` : fijo ? `Guardado. Se repetirá cada ${fijo.cada}` : ed ? 'Cambio guardado' : demo || G.token() ? r.cuotas > 1 && !owed(r) ? `Guardado en ${r.cuotas} cuotas` : owed(r) ? `Guardado. Te deben ${money(owed(r), sym(r))}` : 'Guardado' + queda : 'Guardado en este celular. Entra para enviarlo a tu hoja.'); if (!demo && (waiting() || PH.size || fijo)) sync();
}
let lost = []; // cobros que se fueron con el último registro borrado, por si se deshace
async function delMov(btn) {
  if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Toca otra vez para borrar'; return; }
  const r = F.r; btn.disabled = true;
  try { await drop(r.id); D.close(); render(); gone(r); }
  catch (e) { btn.disabled = false; bad(say(e)); }
}
async function drop(id) {
  if (id.startsWith('correo-')) echa(id); // borrado a propósito: el aviso no vuelve a salir
  const r = all().find(r => r.id === id), ct = TR().filter(t => t.id.startsWith(`cobro-${id}-`)); lost = ct; if (ct.length && (demo || S.out.some(r => r.id === id) && !G.token())) putT([], ct.map(t => t.id));
  if (demo) S.rows = S.rows.filter(r => r.id !== id); else if (S.out.some(r => r.id === id) && !G.token()) { S.out = S.out.filter(r => r.id !== id); keepOut(); } else await online(async () => { S.out = (G.get('out:' + email) || []).filter(r => r.id !== id); keepOut(); if (ct.length) await delT(ct.map(t => t.id)); await G.remove(id).catch(e => { if (e.code !== 'missing') throw e; }); await G.trash(r?.foto, true); });
}
const gone = r => { const back = lost; SND.play('borra'); toast(r.cuotas > 1 ? `Compra borrada con sus ${r.cuotas} cuotas` : 'Movimiento borrado', () => { if (demo) S.rows.push(r); else { S.out = (G.get('out:' + email) || []).filter(x => x.id !== r.id).concat(r); keepOut(); G.trash(r.foto, false); } putT(back, []); render(); if (!demo) sync(); }); };
const fail = e => { SND.play('error'); if (e.code === 'auth') { st = 'auth'; } render(); toast(say(e)); };
const EXT = 'Agregaste esta fila en la hoja. Cámbiala allí.';
let busy = false; // un cambio a la vez desde las listas
async function swipeDel(b) {
  const r = all().find(r => r.id === b.dataset.b); if (!r || busy) return; if (r.ext) return toast(EXT);
  busy = true; b.disabled = true; b.parentNode.classList.add('bye');
  try { await drop(r.id); render(); gone(r); } catch (e) { fail(e); } finally { busy = false; }
}
/* dinero entre cuentas. putT: en este celular, se envía al sincronizar. delT: también en la hoja. */
const cobroT = (r, p, i, a) => ({ id: `cobro-${r.id}-${i}`, fecha: today(), k: 'cobro', de: '', a, monto: Math.round(p.c * r.tc) / 100, nota: `${p.n}: ${r.nota || cat(r)}` });
function putT(add, del) {
  if (!add.length && !del.length) return true; const keep = t => !del.includes(t.id) && !add.some(x => x.id === t.id);
  if (demo) { S.tras = S.tras.filter(keep).concat(add); return true; } const old = S.outT; S.outT = (G.get('outt:' + email) || []).filter(keep).concat(add); if (keepT()) return true; S.outT = old; return false;
}
const delT = async l => { putT([], l); await G.removeT(l); };
async function pay(id, i, paid, b, med) {
  const r = all().find(r => r.id === id), l = r && people(r); if (!l?.[i] || busy) return; if (r.ext) return toast(EXT);
  if (paid && med === undefined && some() && accts().length) { F = { k: 'cobro', id, i }; return show(`<form novalidate><div class="row"><h2>${esc(l[i].n)} te pagó ${esc(money(l[i].c, sym(r)))}</h2><button type="button" data-a="close">Cerrar</button></div><label>¿A dónde te llegó?</label><div class="chips">${recibe().map(m => `<button type="button" data-cob="${esc(m.n)}" aria-label="${esc(m.n)}">${tag(m.n)}</button>`).join('')}</div><button type="button" class="lnk" style="margin-top:12px" data-cob="">A ninguna de estas</button><p class="err" role="alert" hidden></p></form>`); }
  const t = paid && med ? [cobroT(r, l[i], i, med)] : [], x0 = `cobro-${id}-${i}`, no = !paid && TR().some(t => t.id === x0) ? [x0] : [];
  l[i].paid = paid; const x = { ...r, debe: debt(l) }; busy = true; if (b) b.disabled = true;
  try {
    if (demo) { S.rows = S.rows.map(y => y.id === id ? x : y); putT(t, no); }
    else if (S.out.some(y => y.id === id)) { S.out = (G.get('out:' + email) || []).map(y => y.id === id ? x : y); keepOut(); putT(t, no); sync(); }
    else await online(async () => { if (no.length) await delT(no); if (t.length) await G.addT(t); await G.update(x); });
    if (F?.k === 'cobro') D.close(); render(); if (paid) SND.play('cobro'); if (paid) toast(`${l[i].n} ya te pagó`, () => pay(id, i, false)); else toast('Sigue por cobrar');
  } catch (e) { if (F?.k === 'cobro') D.close(); fail(e); } finally { busy = false; }
}
const pickCta = (sel, k, no) => accts().filter(m => m.n !== no).map(m => `<button type="button" data-de="${k}" data-n="${esc(m.n)}" aria-label="${esc(m.n)}" aria-pressed="${sel === m.n}">${tag(m.n)}</button>`).join('');
/* pasar dinero de una cuenta a otra */
function pase() { const l = accts(); F = { k: 'pase', id: crypto.randomUUID(), de: '', a: '', m: '' }; if (l.length === 2) { F.de = l[0].n; F.a = l[1].n; } drawPase(); }
function drawPase() {
  show(`<form novalidate><div class="row"><h2>Pasar dinero</h2><button type="button" data-a="close">Cerrar</button></div><p class="mut">Entre tus propias cuentas. No cuenta como gasto ni como ingreso.</p><div class="amt"><label>Monto (${esc(main().s)})<input id="pm" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(F.m)}"></label></div><label>¿De dónde sale?</label><div class="chips">${pickCta(F.de, 'de')}</div><label>¿A dónde entra?</label><div class="chips">${pickCta(F.a, 'a')}</div><p class="err" role="alert" hidden></p><button class="main" style="margin-top:18px">Guardar</button></form>`);
}
function savePase() {
  const m = cash($('#pm').value); if (!(m > 0)) return bad('Escribe un monto mayor que cero.'); if (!F.de || !F.a) return bad('Elige de dónde sale y a dónde entra.'); if (F.de === F.a) return bad('Elige dos cuentas distintas.');
  const t = { id: F.id, fecha: F.fecha || today(), k: 'pase', de: F.de, a: F.a, monto: m, nota: '' }; if (!putT([t], [])) return bad('Tu navegador no deja guardar datos. Sal del modo privado e inténtalo otra vez.');
  if (F.av) sigueAv(); D.close(); render(); SND.play('desliza'); toast(`Pasaste ${money(Math.round(m * 100))} de ${t.de} a ${t.a}`, () => quitT(t.id)); if (!demo) sync();
}
async function quitT(id, b) {
  if (busy) return; busy = true; if (b) b.disabled = true; try { if (demo || S.outT.some(t => t.id === id) && !G.token()) putT([], [id]); else await online(() => delT([id])); if (D.open) D.close(); render(); SND.play('borra'); toast('Borrado. Tus saldos volvieron a como estaban'); } catch (e) { if (D.open) D.close(); fail(e); } finally { busy = false; }
}
/* una cuenta o tarjeta: cuánto hay o cuánto se debe, y sus fechas */
const fix2 = c => (c / 100).toFixed(2);
// Al corregir el saldo, los pases y pagos de antes ya están dentro del monto nuevo: salen de la lista, pero siguen en la hoja.
// Los del mismo día se recuerdan por id en este equipo; sin ese dato, desde el día siguiente se toman como anteriores.
const tocaA = (t, m) => acct(t.a) === m || acct(t.de) === m, visK = () => 'vis:' + email; let VIS = {}; // VIS: solo para el ejemplo
const cuentaT = (t, m) => { if (!m.desde || t.fecha > m.desde) return true; if (t.fecha < m.desde) return false; const v = ((demo ? VIS : G.get(visK())) || {})[m.id]; return v?.d === m.desde ? !v.l.includes(t.id) : m.desde === today(); };
function cuenta(id) {
  const m = S.meds.find(m => m.id === id); if (!m) return; const c = isCard(m), x = saldo(m), v = x == null || x < 0 ? '' : fix2(x); F = { k: 'cuenta', m, v, dis: m.dis || 'platino' };
  const tr = TR().filter(t => tocaA(t, m) && cuentaT(t, m)).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5), dep = S.meds.some(o => o !== m && !isCard(o) && o.con === m.n), otras = accts().filter(o => o !== m);
  const venc = c && m.dia ? nextDue(m) : '', cor = c && m.corte ? corteDe(m, today()) : '';
  const info = !c ? '' : [cor && `Lo que compres hasta el ${day(cor)} entra en este corte${m.dia ? ` y se paga el ${day(pagoDe(m, cor))}` : ''}. Llevas ${money(facturado(m, cor))}.`, x != null && m.lim && `Te quedan ${money(Math.round(m.lim * 100) - x)} disponibles.`].filter(Boolean).join(' ');
  show(`<form novalidate><div class="row"><h2 class="hm">${tag(m.n)}${logo(m.n) ? `<span>${esc(m.n)}</span>` : ''}</h2><button type="button" data-a="close">Cerrar</button></div>${info ? `<p style="margin-top:10px">${esc(info)}</p>` : ''}
<div id="csal" ${!c && m.con ? 'hidden' : ''}><div class="amt"><label>${c ? '¿Cuánto debes ahora?' : '¿Cuánto tienes ahora?'} (${esc(main().s)})<input id="sa" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${v}"></label></div><p class="mut" style="margin-top:6px">${x < 0 && x != null ? `Según tus registros vas en ${esc(money(x))}. ` : ''}${c ? 'Sube con cada compra, también con todas las cuotas que faltan, y baja cuando registras un pago.' : 'Sube y baja sola con cada registro. Corrígela cuando no cuadre.'}</p></div>
${c ? `<button type="button" class="div" data-a="pagar">Registrar un pago de esta tarjeta</button><div class="dosc"><label>Día de corte o facturación<input id="cd" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="Ej. 10" value="${m.corte || ''}"></label><label>Día en que se paga<input id="dd" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="Ej. 5" value="${m.dia || ''}"></label></div><label>Línea de crédito (opcional)<input id="li" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${m.lim || ''}"></label><label>¿Con qué la pagas?<select id="co"><option value="">Preguntarme cada vez</option>${accts().map(o => `<option ${m.con === o.n ? 'selected' : ''}>${esc(o.n)}</option>`).join('')}</select></label><label>¿Cómo es tu tarjeta?</label><div class="chips" id="dis"></div>`
    : dep || !otras.length ? '' : `<details ${m.con ? 'open' : ''}><summary>¿Está unida a otra cuenta?</summary><label style="margin-top:0">Si usa la plata de otra cuenta, elígela y no se contará dos veces<select id="co"><option value="">No, tiene su propio saldo</option>${otras.map(o => `<option ${m.con === o.n ? 'selected' : ''}>${esc(o.n)}</option>`).join('')}</select></label></details>`}
${tr.length ? `<h2 class="sec">Pases y pagos</h2>${tr.map(t => `<div class="row deu"><span>${t.k === 'pago' ? `Pago de ${esc(t.a)}` : t.k === 'cobro' ? esc(t.nota) : `${esc(t.de)} a ${esc(t.a)}`}<small>${dm(t.fecha)}</small></span><b>${acct(t.a) === m ? '+' : '−'}${esc(money(Math.round(t.monto * 100)))}</b>${t.k === 'cobro' ? '' : `<button type="button" data-quit="${esc(t.id)}">Borrar</button>`}</div>`).join('')}` : ''}
<p class="err" role="alert" hidden></p><button class="main" style="margin-top:18px">Guardar</button></form>`); drawDis();
}
const drawDis = () => { const e = $('#dis'); if (e) e.innerHTML = DIS.map(([k, n]) => `<button type="button" data-dis="${k}" aria-pressed="${F.dis === k}">${plast(F.m.n, k).replace('role="img"', 'aria-hidden="true"')}${n}</button>`).join(''); };
const dia31 = (e, t) => { const v = e.value.trim(), n = v ? +v : 0; if (!Number.isInteger(n) || n < 0 || n > 31 || v && !n) { bad(`El día de ${t} va del 1 al 31.`); return null; } return n; };
async function saveCuenta(btn) {
  const m = F.m, c = isCard(m), v = $('#sa').value.trim(), x = {}; if (v !== F.v) { if (!v) Object.assign(x, { base: 0, desde: '' }); else { const n = cash(v); if (!(n >= 0)) return bad('Revisa el monto. Usa dos decimales como máximo.'); Object.assign(x, baseFor(m, Math.round(n * 100))); } }
  if (c) { const corte = dia31($('#cd'), 'corte'), dia = dia31($('#dd'), 'pago'); if (corte === null || dia === null) return; const l = $('#li').value.trim(), lim = l ? cash(l) : 0; if (!(lim >= 0)) return bad('Revisa la línea de crédito.'); Object.assign(x, { corte, dia, lim, pag: !dia ? '' : m.dia === dia ? m.pag : lastDue(dia), dis: F.dis }); }
  if ($('#co')) x.con = $('#co').value; btn.disabled = true; const go = l => l.map(o => o.id === m.id ? { ...o, ...x } : o), ya = x.desde ? TR().filter(t => t.fecha === x.desde && tocaA(t, m)).map(t => t.id) : null;
  try { if (demo) S.meds = go(S.meds); else await online(d => G.saveMeds(go(d.meds), {})); if (ya) { VIS = { ...(demo ? VIS : G.get(visK())), [m.id]: { d: x.desde, l: ya } }; if (!demo) G.put(visK(), VIS); } D.close(); render(); SND.play('listo'); toast('Guardado'); } catch (e) { btn.disabled = false; bad(say(e)); }
}
/* pagar la tarjeta: baja la deuda y sale de la cuenta con la que se paga. No es un gasto, porque las compras ya cuentan. */
function pagar(id, mark) {
  const m = S.meds.find(m => m.id === id), venc = m.dia ? nextDue(m) : '', cl = venc && m.corte ? cicloDe(m, venc) : '', x = saldo(m), a = cl ? facturado(m, cl) : 0;
  F = { k: 'pago', m, id: 'pago-' + crypto.randomUUID(), de: accts().some(o => o.n === m.con) ? m.con : '', mark: mark || venc && (cl ? cl < today() : daysTo(venc) <= 15) };
  show(`<form novalidate><div class="row"><h2>Pagar tu tarjeta</h2><button type="button" data-a="close">Cerrar</button></div><p style="margin-top:10px">${tag(m.n)}</p><div class="amt"><label>¿Cuánto pagaste? (${esc(main().s)})<input id="pm" inputmode="decimal" autocomplete="off" placeholder="0.00"></label></div><div class="chips">${a > 0 ? `<button type="button" data-mto="${fix2(a)}">Este corte: ${esc(money(a))}</button>` : ''}${x > 0 ? `<button type="button" data-mto="${fix2(x)}">Toda la deuda: ${esc(money(x))}</button>` : ''}</div>${a > 0 ? '<p class="mut" style="margin-top:6px">El corte sale de lo que registraste aquí. Compáralo con tu estado de cuenta.</p>' : ''}<label>¿De dónde salió?</label><div class="chips" id="pde">${pickCta(F.de, 'de')}</div><p class="mut" style="margin-top:12px">No se anota como gasto, porque tus compras ya cuentan.</p><p class="err" role="alert" hidden></p><button class="main" style="margin-top:18px">Guardar</button>${mark ? '<button type="button" class="lnk" style="width:100%;margin-top:6px" data-a="solo">Solo marcarla como pagada</button>' : ''}</form>`);
}
const paidTo = m => [nextDue(m), lastDue(m.dia)].sort().at(-1);
async function savePago(btn) {
  const n = cash($('#pm').value), m = F.m; if (!(n > 0)) return bad('Escribe cuánto pagaste.'); if (!F.de) return bad('Elige de dónde salió.');
  const t = { id: F.id, fecha: today(), k: 'pago', de: F.de, a: m.n, monto: n, nota: '' }, mark = F.mark, was = m.pag || '', go = p => l => l.map(o => o.id === m.id ? { ...o, pag: p } : o), done = mark ? paidTo(m) : was; btn.disabled = true;
  try {
    if (demo) { putT([t], []); S.meds = go(done)(S.meds); } else await online(async d => { await G.addT([t]); if (mark) await G.saveMeds(go(done)(d.meds), {}); });
    D.close(); render(); SND.play('listo'); const m2 = S.meds.find(o => o.id === m.id), x = saldo(m2);
    toast(`Pago guardado.${x != null ? ` Ahora debes ${money(Math.max(0, x))}.` : ''}${m2.dia ? ` Próximo pago: ${day(nextDue(m2))}` : ''}`, async () => { try { if (demo) { putT([], [t.id]); S.meds = go(was)(S.meds); } else await online(async d => { await delT([t.id]); if (mark) await G.saveMeds(go(was)(d.meds), {}); }); render(); toast('Pago deshecho'); } catch (e) { fail(e); } });
  } catch (e) { btn.disabled = false; bad(say(e)); }
}
function cats() { F = { k: 'cats', l: copy(S.cats) }; drawCats(); }
function drawCats() { show(`<form novalidate><div class="row"><h2>Categorías y límites</h2><button type="button" data-a="close">Cerrar</button></div>${['gasto', 'ingreso'].map(t => `<div class="row" style="margin-top:18px"><b>${t === 'gasto' ? 'Gastos y límite mensual' : 'Ingresos'}</b><button type="button" class="lnk" data-new="${t}">Agregar</button></div>${F.l.map((c, i) => c.t !== t ? '' : c.del ? ido(c, i, all().filter(r => r.cat === c.id).length) : `<div class="edt bcat${t === 'gasto' ? '' : ' sinl'}"><input data-i="${i}" data-k="n" maxlength="40" aria-label="Nombre" value="${esc(c.n)}" ${c.off ? 'disabled' : ''}>${t === 'gasto' ? `<input data-i="${i}" data-k="lim" inputmode="decimal" aria-label="Límite de ${esc(c.n)}" placeholder="Sin límite" value="${esc(c.lim || '')}" ${c.off ? 'disabled' : ''}>` : ''}${botes(c, i)}</div>`).join('')}`).join('')}<p class="err" role="alert" hidden></p><button class="main" style="margin-top:20px">Guardar</button></form>`); }
// Borrar una categoría solo la saca de la lista: sus registros guardan el nombre. Si luego se agrega otra con ese nombre, se vuelven a juntar.
async function saveCats(btn) {
  const l = [], ido = S.cats.filter(c => F.l.some(x => x.id === c.id && x.del)), queda = id => F.l.some(x => x.id === id && !x.del);
  for (const { del, ...c } of F.l) {
    if (del) continue; const n = String(c.n).trim(), old = S.cats.find(x => x.id === c.id); if (!n) { if (!old) continue; return bad('Hay una categoría sin nombre.'); }
    const v = String(c.lim || '').trim() ? cash(c.lim) : 0; if (isNaN(v)) return bad(`Revisa el límite de ${n}.`);
    const o = old ? null : all().find(r => r.cat && r.tipo === c.t && !queda(r.cat) && norm(cat(r)) === norm(n)); l.push({ ...c, id: o && !l.some(x => x.id === o.cat) ? o.cat : c.id, n, lim: v });
  }
  for (const [t, n] of [['gasto', 'gastos'], ['ingreso', 'ingresos']]) if (ido.some(c => c.t === t) && !l.some(c => c.t === t && !c.off)) return bad(`Deja al menos una categoría de ${n} a la vista.`);
  const ren = l.filter(c => S.cats.some(x => x.id === c.id && x.n !== c.n)), pon = x => { const c = ido.find(c => c.id === x.cat); return c ? { ...x, cn: c.n } : x; }; btn.disabled = true;
  try {
    if (demo) { S.rows = S.rows.map(pon); S.subs = S.subs.map(pon); S.cats = l; }
    else await online(async d => { if (d.subs.some(s => pon(s).cn !== s.cn)) await G.saveSubs(d.subs.map(pon)); await G.saveCats(l, ren); });
    D.close(); render(); SND.play('listo'); toast('Categorías guardadas');
  } catch (e) { btn.disabled = false; bad(say(e)); }
}
function meds() { F = { k: 'meds', l: copy(S.meds).map(m => ({ ...m, card: isCard(m), dia: m.dia || '', corte: m.corte || '' })) }; drawMeds(); }
// Borrar un medio de pago solo lo saca de la lista: los registros que ya lo usan guardan su nombre y no cambian.
const usos = m => { const o = S.meds.find(x => x.id === m.id); return o ? all().filter(r => r.med === o.n).length : 0; };
// Plin mueve la plata de una cuenta del banco: al agregarlo queda unido a una de las suyas, si la hay.
const esPlin = n => /\bplin\b/i.test(n || ''), conPlin = (l = F.l) => l.find(o => !(o.card ?? isCard(o)) && !o.del && !o.off && !o.con && /interbank|\bibk\b|bbva|scotia|banbif/i.test(o.n))?.n || '';
function drawMeds() { show(`<form novalidate><div class="row"><h2>Medios de pago</h2><button type="button" data-a="close">Cerrar</button></div><p class="mut">Pon el día en que se paga cada tarjeta y te lo recuerdo desde 5 días antes. El corte es el día en que el banco cierra tu cuenta del mes. Pagarla no se anota como gasto, porque tus compras ya cuentan.</p>${F.l.map((m, i) => m.del ? ido(m, i, usos(m)) : `<div class="edt dos bor"><input data-i="${i}" data-k="n" maxlength="40" aria-label="Nombre" value="${esc(m.n)}" ${m.off ? 'disabled' : ''}>${botes(m, i)}${m.card && !m.off ? `<label class="dia"><span>Se paga cada mes el día</span><input data-i="${i}" data-k="dia" inputmode="numeric" maxlength="2" placeholder="–" aria-label="Día de pago de ${esc(m.n)}" value="${esc(m.dia)}"></label><label class="dia"><span>Corta o factura el día</span><input data-i="${i}" data-k="corte" inputmode="numeric" maxlength="2" placeholder="–" aria-label="Día de corte de ${esc(m.n)}" value="${esc(m.corte)}"></label>` : ''}${m.card || m.off || !m.con && !esPlin(m.n) ? '' : `<label class="dia"><span>La plata sale de</span><select data-i="${i}" data-k="con" aria-label="Cuenta de ${esc(m.n)}"><option value="">Su propio saldo</option>${F.l.filter(o => o !== m && !o.card && !o.del && !o.con && String(o.n).trim() && !/efectivo/i.test(o.n)).map(o => `<option ${m.con === o.n ? 'selected' : ''}>${esc(o.n)}</option>`).join('')}</select></label>`}</div>`).join('')}<div class="chips" style="margin-top:16px">${[['Yape'], ['Plin'], ['BCP'], ['Scotiabank'], ['Interbank'], ['BBVA'], ...TC.map(n => [n]), ['', 'Otra tarjeta'], ['', 'Otro medio']].map(([n, t]) => n && F.l.some(m => norm(String(m.n)) === norm(n)) ? '' : `<button type="button" data-addm="${n}" data-card="${t === 'Otro medio' || n && !isCred(n) ? '' : 1}" aria-label="Agregar ${n || t.toLowerCase()}">+ ${n ? tag(n) : t}</button>`).join('')}</div><p class="err" role="alert" hidden></p><button class="main" style="margin-top:16px">Guardar</button></form>`); }
async function saveMeds(btn) {
  const l = [], ren = {}; for (const m of F.l) { if (m.del) continue; const n = String(m.n).trim(), old = S.meds.find(x => x.id === m.id); if (!n) { if (!old) continue; return bad('Hay un medio de pago sin nombre.'); } if (l.some(x => norm(x.n) === norm(n))) return bad(`«${n}» está repetido.`); if (old && old.n !== n) ren[old.n] = n; const t = String(m.dia || '').trim(), dia = t ? +t : 0; if (!Number.isInteger(dia) || dia < 0 || dia > 31 || t && !dia) return bad(`El día de pago de ${n} va del 1 al 31.`); const ct = String(m.corte || '').trim(), corte = ct ? +ct : 0; if (!Number.isInteger(corte) || corte < 0 || corte > 31 || ct && !corte) return bad(`El día de corte de ${n} va del 1 al 31.`); l.push({ ...old, id: m.id, n, off: m.off, con: m.con || '', corte, dia, pag: !dia ? '' : old?.dia === dia ? old.pag : lastDue(dia) }); }
  l.forEach(m => { if (Object.hasOwn(ren, m.con || '')) m.con = ren[m.con]; else if (m.con && !l.some(x => x.n === m.con)) m.con = ''; }); if (S.meds.some(isCard) && !l.some(isCard)) G.put('sintc', true); const nt = t => ({ ...t, de: ren[t.de] || t.de, a: ren[t.a] || t.a });
  const fix = r => Object.hasOwn(ren, r.med || '') ? { ...r, med: ren[r.med] } : r; btn.disabled = true;
  try { if (demo) { S.meds = l; S.rows = S.rows.map(fix); S.tras = S.tras.map(nt); } else await online(async d => { await G.saveMeds(l, ren); if (d.subs.some(s => Object.hasOwn(ren, s.med))) await G.saveSubs(d.subs.map(s => Object.hasOwn(ren, s.med) ? { ...s, med: ren[s.med] } : s)); S.out = (G.get('out:' + email) || []).map(fix); keepOut(); S.outT = (G.get('outt:' + email) || []).map(nt); keepT(); }); D.close(); render(); SND.play('listo'); toast('Medios de pago guardados'); } catch (e) { btn.disabled = false; bad(say(e)); }
}
async function payCard(id, pag, b) {
  const m = S.meds.find(m => m.id === id); if (!m || busy) return; const was = m.pag || '', l = S.meds.map(x => x.id === id ? { ...x, pag: pag ?? paidTo(m) } : x); busy = true; if (b) b.disabled = true;
  try { if (demo) S.meds = l; else await online(() => G.saveMeds(l, {})); render(); if (pag == null) { SND.play('listo'); toast(`${m.n}: pagada. Próximo pago: ${day(nextDue(S.meds.find(x => x.id === id)))}`, () => payCard(id, was)); } else toast('Sigue pendiente'); } catch (e) { fail(e); } finally { busy = false; }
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
  try { if (demo) S.mons = l; else await online(() => G.saveMons(l)); D.close(); render(); SND.play('listo'); toast('Monedas guardadas'); } catch (e) { btn.disabled = false; bad(say(e)); }
}

/* acciones */
const A = {
  login: () => { if (inapp) return; G.login({ hint: email }); }, demo: goDemo, ropa: vestir, avisos, nov: () => { G.put('nov', NOV.id); render(); }, infogmail, gmail, desgmail, busca: () => busca(true), nmeta: () => nmeta(), emeta: () => nmeta(F.m), bmeta: borraMeta, sacar: () => aporte(true), sync, prueba: () => SND.play('ingreso'), fuerte: () => { SND.silencio(!SND.fuerte); SND.play('listo'); render(); }, sintc: () => { G.put('sintc', true); render(); }, contc: b => addCards(b), pausa, finsub, mute: () => { SND.mute(!SND.off); SND.play('listo'); render(); }, add: () => entry(), cats, mons, meds, nums, pase, pagar: () => pagar(F.m.id), solo: b => { const id = F.m.id; D.close(); payCard(id, null, b); },
  nofoto: () => { F.foto = null; F.quit = true; F.src = null; drawFoto(); }, zoom: b => b.classList.toggle('big'),
  split: b => { F.sp = [{ n: '', a: '' }, { n: '', a: '' }, { n: '', a: '' }]; F.eq = true; F.otro = false; F.pop = true; SND.music(); drawSplit(); draft(); }, otro: () => { F.sp = [{ n: '', a: '' }]; F.eq = true; F.otro = true; drawSplit(); draft(); D.querySelector('[data-p]').focus(); }, nosplit: () => { F.sp = null; F.otro = false; SND.stop(); drawSplit(); draft(); }, plus: () => { if (F.sp.length < 29) F.sp.push({ n: '', a: '' }); drawSplit(); draft(); }, less: () => { F.sp.pop(); drawSplit(); draft(); }, close: () => D.close(), del: b => delMov(b), more: () => { lim += 60; $('#list').innerHTML = list(); },
  install: async () => { const p = prompt; prompt = null; await p.prompt(); render(); },
  out: () => {
    if (demo) { demo = false; S = null; msg = ''; boot2(); return; }
    const left = waiting() + PH.size; if (left && !A.sure) { A.sure = true; toast(`Tienes ${left} sin enviar a tu hoja y se perderían. Toca otra vez para cerrar sesión.`); return; }
    A.sure = false; olvidaCo(email); ['relacion:' + email, 'antojos:' + email, visK(), 'llama:' + email, 'data:' + email, 'out:' + email, 'outt:' + email, 'token', 'email', 'draft'].forEach(k => G.put(k, null)); [...PH].forEach(id => delPH(id).catch(() => {})); S = null; email = ''; open = false; msg = ''; last = 0; view = 'inicio'; render();
  },
};
// Deslizar a la derecha muestra el tachito.
let sw = null, opened = null, moved = false;
const slide = (b, x) => { b.lastElementChild.style.transform = x ? `translateX(${x}px)` : ''; b.classList.toggle('on', !!x); };
const shut = () => { if (opened) { slide(opened, 0); opened = null; } };
const app = $('#app');
app.addEventListener('pointerdown', e => { moved = false; const b = e.target.closest('.sw'); if (opened && opened !== b) shut(); if (b && !e.button && !e.target.closest('.bin')) sw = { b, x: e.clientX, y: e.clientY, at: b === opened ? 76 : 0, v: 0, on: false }; });
app.addEventListener('pointermove', e => {
  if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if (!sw.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 9) return; sw.on = true; sw.b.classList.add('drag'); try { sw.b.lastElementChild.setPointerCapture(e.pointerId); } catch { } }
  sw.v = Math.max(0, Math.min(110, sw.at + dx)); slide(sw.b, sw.v);
});
const drop2 = () => { if (!sw) return; const s = sw; sw = null; if (!s.on) return; moved = true; s.b.classList.remove('drag'); if (s.v > 38) { opened = s.b; slide(s.b, 76); if (!s.at) SND.play('desliza'); } else { if (opened === s.b) opened = null; slide(s.b, 0); } };
app.addEventListener('pointerup', drop2); app.addEventListener('pointercancel', drop2);
$('#app').onclick = e => { if (moved) { moved = false; return; } const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.b) return swipeDel(b); if (d.pay) return pay(d.id, +d.pay, true, b); if (d.ask) { askC.has(d.ask) ? askC.delete(d.ask) : askC.add(d.ask); render(); return $(`[data-ask="${d.ask}"]`)?.focus(); } if (d.card) return some() && accts().length ? pagar(d.card, true) : payCard(d.card, null, b); if (d.cta) { if (b.classList.contains('on')) return cuenta(d.cta); return RU.get(b.parentElement).ve(b); } if (d.met) return b.classList.contains('on') ? meta(d.met) : RU.get(b.parentElement).ve(b); if (d.anim) return petGo(d.anim); if (d.sub) return subEdit(d.sub); if (d.e && opened) return shut(); if (d.a) return A[d.a](b); if (d.v) { const from = view; view = d.v; q = ''; lim = 60; render(); scrollTo(0, 0); if (view === 'reporte' && from !== view) petGo($('main .pet').dataset.anim); } if (d.m) { ym = shift(ym, +d.m); lim = 60; render(); $(`[data-m="${d.m}"]`)?.focus(); } if (d.s) { ym = d.s; render(); $(`[data-s="${d.s}"]`)?.focus(); } if (d.t) { tipo = d.t; render(); $(`[data-t="${d.t}"]`)?.focus(); }
  if (d.e) { const r = all().find(r => r.id === d.e); if (r?.ext) toast(EXT); else if (r) entry(r); } };
$('#app').oninput = e => { if (e.target.id === 'q') { q = e.target.value; lim = 60; $('#list').innerHTML = list(); } };
D.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.av) return avisoDo(d.av, d.h); if (d.a) return A[d.a](b); if (d.cob != null) return pay(F.id, F.i, true, b, d.cob); if (d.mas) { $('#gx').value = d.mas; return; } if (d.qm) return quitM([d.qm], b); if (d.tm) { const v = $('#gn').value.trim(); if (!v || METAS.L.some(x => x[1] === v)) $('#gn').value = d.tm === 'otra' ? '' : METAS.L.find(x => x[0] === d.tm)[1]; F.t = d.tm; D.querySelectorAll('[data-tm]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; } if (d.quit) { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro?'; return; } return quitT(d.quit, b); } if (d.dis) { F.dis = d.dis; return drawDis(); } if (d.mto) { $('#pm').value = d.mto; return; } if (d.de) { F[d.de] = F[d.de] === d.n ? '' : d.n; if (F.k === 'pase') { F.m = $('#pm').value; drawPase(); } else $('#pde').innerHTML = pickCta(F.de, 'de'); return; } if (d.ft) { F.tipo = d.ft; F.cat = ''; pick(); drawSplit(); drawCu(); drawRep(); } if (d.fc) { F.cat = d.fc; elegida(); draft(); RU.get($('#fc')).ve(b); } if (d.fp) { cambiaM(d.fp); clearTimeout(tM); drawCu(); drawRep(); RU.get($('#fp')).ve(b); } if (d.rep != null) { F.rep = d.rep; drawRep(); draft(); } if (d.cuo) { F.cuo = d.cuo === '1'; F.cu = ''; drawCu(); drawRep(); draft(); if (F.cuo) $('#fq').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } if (d.cu) { F.cu = d.cu; $('#fqn').value = d.cu; inter(); calcCu(); calc(); draft(); } if (d.eq) { F.eq = d.eq === '1'; F.sp.forEach(p => { if (!p.paid) p.a = ''; }); drawSplit(); draft(); } if (d.paid) { const p = F.sp[d.paid], T = Math.round(cash($('#fm').value) * 100); if (T > 0 && p.a === '') { const c = split(T).l[d.paid]; if (c > 0) p.a = (c / 100).toFixed(2); } p.paid = !p.paid; drawSplit(); }
  const redraw = () => F.k === 'meds' ? drawMeds() : drawCats();
  if (d.new) { F.l.push({ id: crypto.randomUUID().slice(0, 8), n: '', t: d.new, lim: 0, off: false }); redraw(); D.querySelector(`[data-i="${F.l.length - 1}"]`).focus(); } if (d.addm != null) { F.l.push({ id: crypto.randomUUID().slice(0, 8), n: d.addm, off: false, card: !!d.card, dia: '', con: esPlin(d.addm) ? conPlin() : '' }); drawMeds(); const i = F.l.length - 1; D.querySelector(`[data-i="${i}"][data-k="${d.addm && d.card ? 'dia' : 'n'}"]`).focus(); } if (d.hide) { F.l[d.hide].off = !F.l[d.hide].off; redraw(); } if (d.del) { const m = F.l[d.del]; if (S[F.k].some(x => x.id === m.id)) m.del = !m.del; else F.l.splice(d.del, 1); redraw(); D.querySelector(`[data-del="${d.del}"]`)?.focus({ preventScroll: true }); } if (d.rm) { F.l.splice(d.rm, 1); drawMons(); } };
const draft = () => { if (F?.k === 'mov' && !F.r && !F.av) G.put('draft', { tipo: F.tipo, cat: F.cat, monto: $('#fm').value, nota: $('#fn').value, mon: $('#fk')?.value, med: F.med, sp: F.sp, eq: F.eq, otro: F.otro, cu: F.cu, rep: F.rep }); };
D.oninput = e => { const er = D.querySelector('.err'); if (er) er.hidden = true; const { i, k, p, f } = e.target.dataset; if (p) F.sp[p][f] = e.target.value; if (F.k === 'mov') { const id = e.target.id; if (id === 'fqn') { F.cu = e.target.value.replace(/\D/g, ''); inter(); } if (id === 'fqm') inter(); if (id === 'fm' && $('#fqm')) $('#fqm').value = ''; calc(); } if (k) F.l[i][k] = e.target.value; if (e.target.id === 'ff') { F.date = true; hint(); calcCu(); calcRep(); } draft(); };
D.onchange = e => { if (e.target.id === 'fcob') F.cob = e.target.value; if (e.target.id === 'co' && F.k === 'cuenta' && !isCard(F.m)) $('#csal').hidden = !!e.target.value; if (e.target.id === 'fi') return takeFoto(e.target.files[0]); if (e.target.id === 'fk') calc(); if (e.target.id === 'ma' && e.target.value) { F.l.push({ c: e.target.value, s: COMMON[e.target.value], tc: '' }); drawMons(); } if (e.target.id === 'mm') { const c = e.target.value; F.l = [{ c, s: COMMON[c] || c, tc: 1 }]; drawMons(); } };
D.onsubmit = e => { e.preventDefault(); const b = D.querySelector('.main'); if (b.disabled) return; ({ mov: saveMov, cats: saveCats, mons: saveMons, meds: saveMeds, nums: saveNums, sub: saveSub, pase: savePase, cuenta: saveCuenta, pago: savePago, cobro: () => {}, meta: () => aporte(false), nmeta: saveMeta })[F.k](b); };
D.addEventListener('close', () => { SND.stop(); urls.splice(0).forEach(u => URL.revokeObjectURL(u)); if (F?.k === 'mov' && !F.r) G.put('draft', null); F = null; });
D.addEventListener('cancel', e => { if (D.querySelector('.main')?.disabled) e.preventDefault(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; if (S && view === 'ajustes') render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && !demo && !D.open && Date.now() - last > 60000 && st !== 'busy') sync(); });
addEventListener('online', () => { if (S && !demo && (waiting() || PH.size || G.get('llama:' + email)?.p) && !D.open) sync(); });

// Un toque suave en cada botón; los que tienen sonido propio quedan fuera.
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled || moved) return; const d = b.dataset; if (d.a === 'add' || d.a === 'sorpresa') SND.play('inti'); else if (!b.matches('.main,.bin,.mv') && !['split', 'mute', 'prueba', 'fuerte'].includes(d.a) && !d.pay && !d.anim && d.v !== 'reporte' && d.cob == null && !(d.card && !d.addm && !D.open)) SND.play('toca'); else if (b.matches('.mv')) SND.play('toca'); }, true);

/* inicio */
async function boot2(c) {
  email = G.get('email') || '';
  if (G.token() && c?.ok) { try { email = await G.email(); G.put('email', email); } catch (e) { msg = say(e); if (!email) return render(); } }
  if (!email) { G.put('nov', NOV.id); return render(); } // quien recién llega no necesita el aviso
  begin(email); render(); sync();
}
// Cuando hay una versión nueva, la abre sola. Espera si hay un formulario abierto o un cambio enviándose.
function updates() {
  const sw = navigator.serviceWorker, had = !!sw.controller; let done = false;
  const swap = () => { if (document.querySelector('dialog[open]') || st === 'busy' || demo || busy) return setTimeout(swap, 1000); location.reload(); };
  sw.addEventListener('controllerchange', () => { if (had && !done) { done = true; swap(); } });
  sw.ready.then(r => setTimeout(() => r.active?.postMessage('arte'), 5000));
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
}
function boot() {
  const cg = window.CORREO?.captura(), c = cg ? null : G.capture(); // Gmail primero: cada respuesta de Google vuelve a quien la pidió
  if (cg) setTimeout(() => toast(cg.ok ? 'Gmail conectado' : cg.error === 'access_denied' ? 'Gmail no quedó conectado. Puedes seguir anotando a mano.' : cg.error === 'scope' ? 'Falta marcar el permiso para leer el correo.' : 'Google no completó la conexión. Inténtalo otra vez.'), 900);
  if (c?.error && !c.silent) msg = c.error === 'access_denied' ? 'No diste el permiso, así que no se puede crear tu hoja.' : c.error === 'scope' ? 'Falta marcar el permiso para crear tu hoja. Entra otra vez y acéptalo.' : 'Google no completó el ingreso. Inténtalo otra vez.';
  const em = G.get('email');
  // Renueva el permiso sin mostrar nada. En el ícono de iPhone no, porque saldría de la app.
  if (!c && em && CONFIG.CLIENT_ID && !G.token() && navigator.onLine && !(ios && alone) && Date.now() - (G.get('silent') || 0) > 600000) { G.put('silent', Date.now()); return G.login({ silent: true, hint: em }); }
  const quick = !!c || !!cg || matchMedia('(prefers-reduced-motion:reduce)').matches, s = $('#splash'), end = () => { s.classList.add('out'); setTimeout(() => s.remove(), 500); };
  kid = s.querySelector('img');
  // Espera a que el dibujo cargue, sin demorar a quien tiene mala conexión.
  s.onclick = () => { end(); if (!S && !G.get('email') && !baile) fiesta(); }; if (quick) setTimeout(end, 500); else { let go = () => { go = () => {}; setTimeout(end, 3200); }; kid.complete ? go() : (kid.onload = kid.onerror = () => go(), setTimeout(() => go(), 1500)); }
  if (window.DEMO) goDemo(); else boot2(c);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.DEMO) updates();
}
boot();
}
