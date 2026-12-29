// Gmail opcional: lee los avisos de consumo del banco y arma gastos por registrar. Nada se anota sin que la persona confirme.
// Usa un cliente de Google distinto al del ingreso (CONFIG.CORREO_ID), con un solo permiso: leer correo. El token vive aparte.
// Los avisos no se guardan ni salen del dispositivo: solo queda el gasto que la persona acepta, con ID «correo-<id del mensaje>».
window.CORREO = (() => {
  const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly', API = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';
  // Direcciones vistas en avisos reales. Solo se acepta la dirección exacta.
  const BANCOS = [
    { b: 'yape', n: 'Yape', de: ['notificaciones@yape.pe'] },
    { b: 'bcp', n: 'BCP', de: ['notificaciones@notificacionesbcp.com.pe'] },
    { b: 'scotia', n: 'Scotiabank', de: ['alertas@scotiabank.com.pe', 'bancadigital@scotiabank.com.pe'] },
  ];
  const get = k => { try { return JSON.parse(localStorage.getItem('mg:correo:' + k)); } catch { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem('mg:correo:' + k) : localStorage.setItem('mg:correo:' + k, JSON.stringify(v)); } catch {} };
  const err = code => Object.assign(new Error(code), { code });
  const home = () => location.origin + location.pathname.replace(/index\.html$/, '');
  const plano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const token = () => { const t = get('token'); return t && t.exp > Date.now() + 60000 ? t.v : null; };

  /* permiso */
  function conecta(hint = '') {
    if (!window.CONFIG?.CORREO_ID) throw err('config');
    const state = 'correo:' + crypto.randomUUID(); put('state', state);
    const q = new URLSearchParams({ client_id: CONFIG.CORREO_ID, redirect_uri: home(), response_type: 'token', scope: SCOPE, state });
    if (hint) q.set('login_hint', hint); else q.set('prompt', 'select_account');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + q);
  }
  // Va ANTES de G.capture(): solo toma la respuesta cuyo state es suyo y deja intacta la del ingreso.
  function captura() {
    const h = new URLSearchParams(location.hash.slice(1)), s = h.get('state') || '';
    if (!s.startsWith('correo:')) return null;
    history.replaceState(null, '', home());
    const mio = get('state'); put('state', null);
    if (s !== mio) return { error: 'state' };
    if (h.get('error')) return { error: h.get('error') };
    if (!h.get('access_token') || !(h.get('scope') || '').split(' ').includes(SCOPE)) return { error: 'scope' };
    put('token', { v: h.get('access_token'), exp: Date.now() + (+h.get('expires_in') || 0) * 1000 }); put('on', 1);
    return { ok: true };
  }
  async function desconecta() {
    const t = token(); ['token', 'state', 'on', 'quien'].forEach(k => put(k, null));
    if (t) await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: t }) }).catch(() => {});
  }

  /* lectura */
  async function api(url) {
    for (let n = 0; ; n++) {
      const t = token(); if (!t) throw err('auth');
      let r; try { r = await fetch(url, { headers: { Authorization: 'Bearer ' + t }, signal: AbortSignal.timeout(20000) }); } catch { throw err('net'); }
      if (r.ok) return r.json();
      if (r.status === 401) { put('token', null); throw err('auth'); }
      const razon = r.status === 403 ? JSON.stringify(await r.json().catch(() => '')) : '';
      if (n < 2 && (r.status === 429 || r.status >= 500 || /rate.?limit/i.test(razon))) { await new Promise(f => setTimeout(f, 800 * 2 ** n + Math.random() * 400)); continue; }
      throw err(r.status === 403 ? 'permiso' : r.status === 429 ? 'busy' : 'api');
    }
  }
  const b64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  // Con DOMParser no se cargan imágenes ni corre código del correo.
  const limpia = html => { const d = new DOMParser().parseFromString(html, 'text/html'); d.querySelectorAll('style,script,head,title').forEach(e => e.remove()); d.querySelectorAll('br,p,div,tr,li,td,th,h1,h2,h3,table').forEach(e => e.append('\n')); return d.body.textContent; };
  function cuerpo(p) {
    const de = t => { const a = []; (function ve(x) { if (x.mimeType === t && x.body?.data && !x.filename) a.push(b64(x.body.data)); (x.parts || []).forEach(ve); })(p); return a.join('\n'); };
    const h = de('text/html'); return (h ? limpia(h) : de('text/plain')).replace(/[\u200b-\u200f\u00ad\ufeff\u034f]/g, '').replace(/[^\S\n]+/g, ' ').replace(/ ?\n[\s]*/g, '\n').trim();
  }
  const cab = (m, n) => (m.payload?.headers || []).filter(h => h.name.toLowerCase() === n).map(h => h.value);
  // El primer Authentication-Results lo pone Gmail al recibir. Sin DMARC aprobado por Gmail, el aviso se descarta: puede ser falso.
  function banco(m) {
    const f = cab(m, 'from'); if (f.length !== 1) return null;
    const d = (f[0].match(/<([^<>]+)>\s*$/)?.[1] || f[0]).trim().toLowerCase(), b = BANCOS.find(b => b.de.includes(d)); if (!b) return null;
    const a = cab(m, 'authentication-results')[0] || '';
    if (!/^\s*mx\.google\.com\s*;/i.test(a) || !/\bdmarc=pass\b/i.test(a)) return 'sinfirma';
    return b;
  }

  /* reconocimiento */
  const numero = s => { s = s.replace(/\s/g, ''); const c = s.match(/[.,](\d{1,2})$/), e = (c ? s.slice(0, c.index) : s).replace(/[.,]/g, ''); return +(e + '.' + (c ? c[1] : '0')); };
  const MONTO = /(S\/\.?|US\$|USD|PEN|\$)\s*(\d[\d.,]*\d|\d)/gi;
  const lineas = t => t.split('\n').map(x => x.trim()).filter(Boolean);
  // Valor de un campo: «Etiqueta: valor», «Etiqueta valor» o en la línea siguiente.
  function campo(ls, ets) {
    for (const e of ets) for (let i = 0; i < ls.length; i++) {
      const p = plano(ls[i]); if (!p.startsWith(e)) continue;
      const r = ls[i].slice(e.length); if (r && !/^\s*[:\s*]/.test(r)) continue;
      const v = r.replace(/^[\s:*]+/, '').replace(/\*+$/, '').trim(); if (v) return v; if (ls[i + 1]) return ls[i + 1].replace(/^[\s:*]+|\*+$/g, '').trim();
    }
    return '';
  }
  const MES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, set: 9, sep: 9, oct: 10, nov: 11, dic: 12 };
  function fechaDe(t) {
    const p = plano(t), a = p.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/), b = p.match(/\b(\d{1,2})\s*(?:de\s+)?(ene|feb|mar|abr|may|jun|jul|ago|set|sep|oct|nov|dic)[a-z]*[.,]*\s*(?:de[l]?\s+)?(\d{4})\b/);
    const [d, m, y] = a ? [+a[1], +a[2], +a[3]] : b ? [+b[1], MES[b[2]], +b[3]] : [];
    if (!y) return ''; const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : '';
  }
  const enLima = ms => new Date(ms - 5 * 36e5).toISOString().slice(0, 10);
  // «24/12» sin año: el más reciente que no sea posterior al correo (un aviso de diciembre leído en enero sigue siendo de diciembre).
  const sinAnio = (dm, ms) => { const hoy = enLima(ms + 864e5), [d, m] = dm.split('/'); for (const y of [+hoy.slice(0, 4), +hoy.slice(0, 4) - 1]) { const f = fechaDe(`${d}/${m}/${y}`); if (f && f <= hoy) return f; } return ''; };
  // Scotiabank lo cuenta en una sola frase: «… por S/ 6.80 en COMERCIO el 24/12 a las 18:40».
  const FRASE = /\bpor (S\/\.?|US\$|USD|PEN|\$) ?([\d.,]*\d) en (.{2,90}?) el (\d{1,2}\/\d{1,2})(\/\d{4})? a las \d/i;
  // El monto a veces viene partido («S/» en una línea y «15.00» en la siguiente).
  const montoDe = (ls, ets) => { for (const e of ets) { const i = ls.findIndex(x => plano(x).replace(/[\s:*]+$/, '') === e || new RegExp('^' + e + '\\s*:?\\s*(s/|us\\$|usd|pen|\\$)').test(plano(x))); if (i >= 0) { const v = montos(ls.slice(i, i + 3).join(' '))[0]; if (v) return v; } } return null; };
  const montos = s => [...s.matchAll(MONTO)].map(x => ({ mon: /^(S|PEN)/i.test(x[1]) ? 'PEN' : 'USD', monto: numero(x[2]) })).filter(x => x.monto > 0);
  // Devuelve null si no es un gasto. Lo que no reconoce queda vacío, nunca adivinado.
  // Decide con el asunto, el titular y «Operación realizada», no con el pie: ahí hay frases como «si no realizaste esta operación».
  function interpreta({ b, asunto = '', texto, ms }) {
    const ls = lineas(texto), fin = ls.findIndex(x => /^(por tu seguridad|a continuacion|te recordamos|datos de (la|tu) operacion)/.test(plano(x)));
    const que = plano([asunto, ...ls.slice(0, fin < 0 ? 6 : fin), campo(ls, ['operacion realizada', 'tipo de operacion'])].join(' \n '));
    if (/\b(rechazad|denegad|no (se )?(pudo|proces|realiz)|extorn|anulad|devoluci)/.test(que)) return null;
    if (/\b(clave (token|digital|dinamica)|codigo de (verificacion|seguridad)|estado de cuenta)\b/.test(plano(asunto))) return null;
    if (/\b(te (yapearon|yapeo|enviaron|depositaron)|recibiste)\b/.test(que)) return null;
    if (/\b(pago (de|a) (tu |la )?tarjeta|entre (tus|mis) cuentas|cuentas propias)\b/.test(que)) return null;
    if (!/\b(consumo|compra|yapeo|yapeaste|pago|pagaste|recarga|retiro|transferencia)/.test(que)) return null;
    const fr = texto.replace(/\s+/g, ' ').match(FRASE);
    const v = (fr && montos(fr[1] + fr[2])[0]) || montoDe(ls, ['total del consumo', 'monto del consumo', 'monto transferido', 'monto pagado', 'monto de yapeo', 'monto yapeado', 'monto total', 'importe total', 'monto', 'importe', 'total'])
      || (t => new Set(t.map(x => x.mon + x.monto)).size === 1 ? t[0] : null)(montos(texto)); if (!v) return { duda: 'monto' };
    const quien = fr ? fr[3].replace(/^\d{3,} +/, '').trim() : campo(ls, ['empresa', 'comercio', 'establecimiento', 'nombre del beneficiario', 'beneficiario', 'enviado a', 'destinatario', 'servicio']);
    const f = (fr && (fr[5] ? fechaDe(fr[4] + fr[5]) : sinAnio(fr[4], ms))) || fechaDe(campo(ls, ['fecha y hora de la operacion', 'fecha y hora', 'fecha de la operacion', 'fecha'])) || enLima(ms);
    const cre = /tarjeta de credito/.test(que), deb = /tarjeta de debito/.test(que);
    const via = b === 'yape' || /\b(yapeo|yapeaste)\b/.test(que) ? 'yape' : cre && !deb ? 'credito' : deb && !cre || /transferencia/.test(que) ? 'cuenta' : '';
    // Si el destino lleva el mismo nombre del saludo («Hola …»), puede ser plata que pasó a otra cuenta suya: la app debe preguntar.
    const yo = plano(ls.find(x => /^¡?hola\b/i.test(x)) || '').replace(/^¡?hola/, '').match(/[a-z]{2,}/g) || [], el = plano(quien).match(/[a-z]{2,}/g) || [];
    const propio = /^plin\b/.test(plano(quien)) || /transferencia|yapeo/.test(que) ? yo.length > 0 && yo.every(x => el.includes(x)) : false;
    return { ...v, fecha: f, comercio: quien.slice(0, 80), via, propio, retiro: /\bretiro\b/.test(que) };
  }

  /* categoría: primero lo que la persona ya eligió para ese comercio; si no, estas reglas */
  const REGLAS = [
    ['transporte', /\b(uber|cabify|didi|indrive|taxi|repsol|primax|petroperu|pecsa|peaje|metropolitano|cruz del sur|estacionamiento)\b/],
    ['comida', /\b(rappi|pedidosya|wong|metro|plaza vea|plazavea|tottus|vivanda|makro|tambo|oxxo|mass|kfc|bembos|mcdonald'?s|starbucks|pizza|norkys|rokys|restaurante?|cevicheria|polleria|panaderia|chifa|cafe)\b/],
    ['salud', /\b(inkafarma|mifarma|farmacia|botica|clinica|laboratorio|dental)\b/],
    ['servicios', /\b(luz del sur|pluz|enel|sedapal|calidda|claro|movistar|entel|bitel|win|recarga)\b/],
    ['ocio', /\b(netflix|spotify|disney|hbo|max|steam|playstation|cineplanet|cinemark|cinepolis|teleticket|joinnus)\b/],
    ['educacion', /\b(universidad|pucp|colegio|instituto|udemy|coursera|platzi|libreria|crisol)\b/],
    ['compras', /\b(falabella|ripley|oechsle|saga|amazon|mercado ?libre|sodimac|promart|maestro|zara|h&m|adidas|nike|aliexpress|temu|shein)\b/],
  ];
  const llave = s => plano(s).replace(/^(izi|niubiz|culqi|pyu|plin|dlc|dl|mdopago|mercadopago)\s*[*-]\s*/, '').replace(/[^a-z0-9& ]/g, ' ').replace(/\b[a-z]*\d\w*\b/g, ' ').replace(/\s+/g, ' ').trim();
  function categoria(comercio, rows, cats) {
    const k = llave(comercio), hay = id => cats.some(c => c.id === id && c.t === 'gasto' && !c.off); if (!k) return '';
    const antes = rows.filter(r => r.tipo === 'gasto' && hay(r.cat) && llave(r.nota) === k).sort((a, b) => a.fecha < b.fecha ? 1 : -1)[0];
    if (antes) return antes.cat; const r = REGLAS.find(([id, x]) => x.test(k) && hay(id)); return r ? r[0] : '';
  }
  // Si hay una sola opción posible la propone; si no, la app pregunta.
  const NOM = { bcp: /bcp/i, scotia: /scotia/i };
  function medio(b, via, meds) {
    const l = meds.filter(m => !m.off), tar = m => m.dia > 0 || /tarjeta|cr[eé]dito|visa|master|amex/i.test(m.n) && !/d[eé]bito/i.test(m.n);
    const c = via === 'yape' ? l.filter(m => /yape/i.test(m.n)) : NOM[b] && via ? l.filter(m => NOM[b].test(m.n) && !/yape/i.test(m.n) && tar(m) === (via === 'credito')) : [];
    return c.length === 1 ? c[0].n : '';
  }
  const dias = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;
  // Ya anotado a mano: mismo monto y moneda, hasta 2 días de diferencia y un medio que no contradiga. Compara con lo que se pagó completo si fue compartido.
  const parecido = (g, rows) => rows.filter(r => r.tipo === 'gasto' && !r.id.startsWith('correo-') && r.mon === g.mon && [r.monto, r.cuenta].some(x => x > 0 && Math.abs(x - g.monto) < .005) && dias(r.fecha, g.fecha) <= 2 && (!r.med || !g.med || r.med === g.med)).sort((a, b) => dias(a.fecha, g.fecha) - dias(b.fecha, g.fecha))[0] || null;

  // rows incluye lo que falta enviar. fuera: ids descartados. Devuelve los gastos por registrar, del más nuevo al más antiguo.
  async function revisa({ desde, rows, cats, meds, fuera = [] }) {
    const ya = new Set([...rows.map(r => r.id), ...fuera]), q = `from:(${BANCOS.flatMap(b => b.de).join(' OR ')}) after:${Math.floor(Date.parse(desde + 'T00:00:00-05:00') / 1000)}`;
    // Recuerda qué Gmail es, para no volver a elegirlo cada vez que el permiso vence.
    if (!get('quien')) await api(API.replace('/messages', '/profile')).then(p => put('quien', p.emailAddress || null), e => { if (e.code === 'auth') throw e; });
    const ids = []; let pg = '';
    do { const r = await api(`${API}?maxResults=100&q=${encodeURIComponent(q)}${pg ? '&pageToken=' + encodeURIComponent(pg) : ''}`); ids.push(...(r.messages || []).map(m => m.id)); pg = r.nextPageToken || ''; } while (pg && ids.length < 500);
    const faltan = ids.filter(i => !ya.has('correo-' + i)), res = []; let sinLeer = 0, sinFirma = 0;
    for (let i = 0; i < faltan.length; i += 5) for (const m of await Promise.all(faltan.slice(i, i + 5).map(x => api(`${API}/${encodeURIComponent(x)}?format=full`)))) {
      const b = banco(m); if (!b) continue; if (b === 'sinfirma') { sinFirma++; continue; } const ms = +m.internalDate, x = interpreta({ b: b.b, asunto: cab(m, 'subject')[0], texto: cuerpo(m.payload), ms });
      if (!x) continue; if (x.duda) { sinLeer++; continue; }
      const g = { id: 'correo-' + m.id, banco: b.n, ms, tipo: 'gasto', ...x, cat: categoria(x.comercio, rows, cats), med: medio(b.b, x.via, meds) };
      const p = parecido(g, rows); res.push({ ...g, igual: p ? p.id : '' });
    }
    // El BCP y Yape pueden avisar de la misma operación: el segundo queda marcado como repetido del primero.
    for (const g of res) if (!g.igual) { const o = res.find(x => x !== g && !x.igual && x.banco !== g.banco && x.mon === g.mon && x.monto === g.monto && Math.abs(x.ms - g.ms) < 6e5); if (o) (g.banco === 'Yape' ? o : g).igual = (g.banco === 'Yape' ? g : o).id; }
    return { avisos: res.sort((a, b) => b.ms - a.ms), sinLeer, sinFirma, cortado: !!pg };
  }
  return { conecta, captura, desconecta, revisa, interpreta, categoria, medio, parecido, conectado: () => !!get('on'), listo: () => !!token(), quien: () => get('quien') || '' };
})();
