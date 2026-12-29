// Conexión con Google: ingreso y hoja propia de cada persona.
// Permiso pedido: drive.file, que solo alcanza a los archivos creados con esta web.
window.G = (() => {
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const DRIVE = 'https://www.googleapis.com/drive/v3', SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';
  const MOV = 101, CAT = 102, MON = 103, MED = 104, FIJ = 105, TRA = 106, MET = 107;
  const HEAD = {
    [MOV]: ['Fecha', 'Tipo', 'Categoría', 'Monto', 'Moneda', 'Tipo de cambio', 'Total', 'Nota', 'ID', 'ID categoría', 'Medio de pago', 'Cuenta completa', 'Por cobrar', 'Foto', 'Cuotas'],
    [CAT]: ['ID', 'Nombre', 'Tipo', 'Límite mensual', 'Oculta'],
    [MON]: ['Código', 'Símbolo', 'Tipo de cambio', 'Principal'],
    [MED]: ['ID', 'Nombre', 'Oculto', 'Día de pago', 'Pagada hasta', 'Día de corte', 'Saldo al empezar', 'Saldo desde', 'Límite', 'Cuenta unida', 'Diseño', 'Número para cobrar'],
    [FIJ]: ['ID', 'Nombre', 'Cada', 'Día', 'Mes', 'Monto', 'Moneda', 'Medio de pago', 'Categoría', 'ID categoría', 'Anotado hasta', 'En pausa', 'Cuenta completa', 'Por cobrar', 'Primer registro'],
    [TRA]: ['Fecha', 'Tipo', 'Sale de', 'Entra a', 'Monto', 'Nota', 'ID'],
    [MET]: ['ID', 'Nombre', 'Imagen', 'Cuánto necesitas', 'Creada'],
  };
  const NAME = { [MOV]: 'Movimientos', [CAT]: 'Categorías', [MON]: 'Monedas', [MED]: 'Medios de pago', [FIJ]: 'Gastos fijos', [TRA]: 'Entre cuentas', [MET]: 'Metas' };
  const get = k => { try { return JSON.parse(localStorage.getItem('mg:' + k)); } catch { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem('mg:' + k) : localStorage.setItem('mg:' + k, JSON.stringify(v)); return true; } catch { return false; } };
  const err = (code, msg) => Object.assign(new Error(msg || code), { code });
  const home = () => location.origin + location.pathname.replace(/index\.html$/, '');
  const token = () => { const t = get('token'); return t && t.exp > Date.now() + 60000 ? t.v : null; };

  function login({ silent = false, hint = '' } = {}) {
    const state = crypto.randomUUID();
    put('state', { state, silent });
    const q = new URLSearchParams({ client_id: CONFIG.CLIENT_ID, redirect_uri: home(), response_type: 'token', scope: SCOPE, state });
    if (hint) q.set('login_hint', hint);
    if (silent) q.set('prompt', 'none'); else if (!hint) q.set('prompt', 'select_account');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + q);
  }
  // Lee la respuesta que Google deja en la dirección y la borra de inmediato.
  function capture() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (!h.has('state')) return null;
    history.replaceState(null, '', home());
    const s = get('state'); put('state', null);
    if (!s || s.state !== h.get('state')) return { error: 'state' };
    if (h.get('error')) return { error: h.get('error'), silent: s.silent };
    if (!h.get('access_token') || !(h.get('scope') || '').split(' ').includes(SCOPE)) return { error: 'scope' };
    put('token', { v: h.get('access_token'), exp: Date.now() + (+h.get('expires_in') || 0) * 1000 });
    return { ok: true };
  }

  async function api(url, body, method = body ? 'POST' : 'GET', raw = false) {
    const blob = body instanceof Blob;
    for (let n = 0; ; n++) {
      const t = token(); if (!t) throw err('auth');
      let r;
      try { r = await fetch(url, { method, headers: { Authorization: 'Bearer ' + t, ...(body ? { 'Content-Type': blob ? body.type : 'application/json' } : {}) }, body: blob ? body : body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(blob || raw ? 90000 : 25000) }); }
      catch { throw err('net'); }
      if (r.ok) return r.status === 204 ? null : raw ? r.blob().catch(() => { throw err('net'); }) : r.json();
      if (r.status === 401) { put('token', null); throw err('auth'); }
      if (method === 'GET' && n < 2 && (r.status === 429 || r.status >= 500)) { await new Promise(f => setTimeout(f, 800 * 2 ** n + Math.random() * 400)); continue; }
      const d = await r.json().catch(() => null);
      throw err(r.status === 404 ? 'gone' : r.status === 429 ? 'busy' : 'api', d?.error?.message);
    }
  }

  const serial = f => Math.round(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) / 864e5) + 25569;
  const unserial = v => {
    if (typeof v === 'number' && v > 1 && v < 2e5) return new Date((Math.floor(v) - 25569) * 864e5).toISOString().slice(0, 10);
    return /^\d{4}-\d\d-\d\d$/.test(v) ? v : '';
  };
  const cell = v => ({ userEnteredValue: typeof v === 'number' ? { numberValue: v } : { stringValue: String(v ?? '') } });
  const catRow = c => [c.id, c.n, c.t === 'ingreso' ? 'Ingreso' : 'Gasto', c.lim || '', c.off ? 'Sí' : ''];
  const monRow = (m, i) => [m.c, m.s, i ? m.tc : 1, i ? '' : 'Sí'];
  // El número de una tarjeta nunca se guarda.
  const isTar = m => m.dia > 0 || /tarjeta|cr[eé]dito|visa|master|amex/i.test(m.n) && !/d[eé]bito/i.test(m.n);
  const medRow = m => [m.id, m.n, m.off ? 'Sí' : '', m.dia || '', m.pag ? serial(m.pag) : '', m.corte || '', m.desde ? m.base : '', m.desde ? serial(m.desde) : '', m.lim || '', m.con || '', m.dis || '', isTar(m) ? '' : m.num || ''];
  const TIPO = { pase: 'Entre cuentas', pago: 'Pago de tarjeta', cobro: 'Me pagaron', meta: 'Meta' }, metRow = m => [m.id, m.n, m.k, m.monto, serial(m.fecha)], traRow = t => [serial(t.fecha), TIPO[t.k], t.de || '', t.a || '', t.monto, t.nota || '', t.id];
  const fijRow = s => [s.id, s.n, s.cada === 'año' ? 'Año' : 'Mes', s.dia, s.cada === 'año' ? s.mes : '', s.monto, s.mon, s.med || '', s.cn, s.cat, serial(s.hasta), s.off ? 'Sí' : '', s.cuenta || '', s.debe || '', s.o || ''];
  let doc = null, tab = {}; // id de la hoja de cálculo y nombre actual de cada pestaña
  const ref = (id, a1) => `'${tab[id].replace(/'/g, "''")}'!${a1}`;
  const values = (r, q = '') => `${SHEETS}/${doc}/values/${encodeURIComponent(r)}${q}`;

  async function open(email, defaults) {
    const q = encodeURIComponent("appProperties has { key='app' and value='mis-gastos' } and trashed=false");
    let f = (await api(`${DRIVE}/files?q=${q}&orderBy=createdTime&pageSize=10&fields=files(id)`)).files[0]?.id, fresh = false;
    if (!f) { const last = get('doc:' + email); if (last) { const x = await api(`${DRIVE}/files/${last}?fields=id,trashed`).catch(e => { if (e.code !== 'gone') throw e; }); if (x && !x.trashed) f = x.id; } }
    if (!f) { f = (await api(`${DRIVE}/files?fields=id`, { name: 'Mi Quipu', mimeType: 'application/vnd.google-apps.spreadsheet', appProperties: { app: 'mis-gastos' } })).id; fresh = true; }
    doc = f; put('doc:' + email, f);
    const meta = (await api(`${SHEETS}/${doc}?fields=sheets.properties(sheetId,title,gridProperties.columnCount)`)).sheets.map(s => s.properties);
    tab = {}; meta.forEach(p => { if (HEAD[p.sheetId]) tab[p.sheetId] = p.title; });
    const miss = [MOV, CAT, MON, MED, FIJ, TRA, MET].filter(i => !tab[i]);
    // «Medios de pago» creció: 3 columnas en la versión 5, 5 hasta la 9, 11 desde la 10 y 12 con el número para cobrar. Suma las que falten al final de las propias.
    // Si la persona agregó columnas suyas a la derecha, se corren sin tocarlas.
    const mw = tab[MED] ? meta.find(p => p.sheetId === MED).gridProperties.columnCount : 0; let short = 0;
    if (mw) { const h = (await api(values(ref(MED, `A1:${String.fromCharCode(64 + Math.min(mw, 12))}1`)))).values?.[0] || []; short = HEAD[MED].findIndex((x, c) => h[c] !== x); short = short < 0 ? 0 : short; if (short && short !== 3 && short !== 5 && short !== 11 || !short && h[0] !== HEAD[MED][0]) throw err('columns'); }
    // Hojas de las versiones 5 a 7: les falta la columna «Cuotas», después de la N. Si la persona agregó columnas suyas ahí, se corren.
    const mp = meta.find(p => p.sheetId === MOV), mc = mp?.gridProperties.columnCount; let cuo = 0;
    if (tab[MOV] && !miss.includes(MED) && mc >= 14) { const h = (await api(values(ref(MOV, mc > 14 ? 'N1:O1' : 'N1:N1')))).values?.[0] || []; if (h[0] === 'Foto' && h[1] !== 'Cuotas') cuo = mc > 14 ? 2 : 1; }
    if (!miss.length && !short && !cuo) return;
    if (miss.length < 7 && miss.includes(MOV)) throw err('columns');
    const rq = [];
    if (short) rq.push(mw > short ? { insertDimension: { range: { sheetId: MED, dimension: 'COLUMNS', startIndex: short, endIndex: 12 }, inheritFromBefore: false } } : { appendDimension: { sheetId: MED, dimension: 'COLUMNS', length: 12 - short } },
      { updateCells: { start: { sheetId: MED, rowIndex: 0, columnIndex: short }, fields: 'userEnteredValue', rows: [{ values: HEAD[MED].slice(short).map(cell) }] } },
      { repeatCell: { range: { sheetId: MED, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } });
    if (cuo) rq.push(cuo === 2 ? { insertDimension: { range: { sheetId: MOV, dimension: 'COLUMNS', startIndex: 14, endIndex: 15 }, inheritFromBefore: false } } : { appendDimension: { sheetId: MOV, dimension: 'COLUMNS', length: 1 } },
      { updateCells: { start: { sheetId: MOV, rowIndex: 0, columnIndex: 14 }, fields: 'userEnteredValue', rows: [{ values: [cell('Cuotas')] }] } },
      { repeatCell: { range: { sheetId: MOV, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 14, endColumnIndex: 15 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } });
    // Hojas creadas antes de la versión 5: suma cinco columnas después de la J, sin mover ni borrar nada.
    // Va en el mismo envío que crea «Medios de pago», así que se hace todo o nada, y una sola vez.
    if (tab[MOV] && miss.includes(MED)) {
      const h = (await api(values(ref(MOV, 'A1:J1')))).values?.[0] || [], cols = meta.find(p => p.sheetId === MOV).gridProperties.columnCount;
      if (HEAD[MOV].slice(0, 10).some((x, c) => h[c] !== x)) throw err('columns');
      const k = cols > 10 ? (await api(values(ref(MOV, `K1:${String.fromCharCode(64 + Math.min(cols, 15))}1`)))).values?.[0] || [] : [];
      if (HEAD[MOV].slice(10).some((x, c) => k[c] !== x)) {
        const range = { sheetId: MOV, dimension: 'COLUMNS', startIndex: 10, endIndex: 15 };
        rq.push(cols > 10 ? { insertDimension: { range, inheritFromBefore: false } } : { appendDimension: { sheetId: MOV, dimension: 'COLUMNS', length: 5 } },
          { updateCells: { start: { sheetId: MOV, rowIndex: 0, columnIndex: 10 }, fields: 'userEnteredValue', rows: [{ values: HEAD[MOV].slice(10).map(cell) }] } },
          { repeatCell: { range: { sheetId: MOV, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 10, endColumnIndex: 15 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } },
          { repeatCell: { range: { sheetId: MOV, startRowIndex: 1, startColumnIndex: 11, endColumnIndex: 12 }, cell: { userEnteredFormat: { numberFormat: { type: 'NUMBER', pattern: '0.00' } } }, fields: 'userEnteredFormat.numberFormat' } },
          { updateDimensionProperties: { range, properties: { hiddenByUser: false }, fields: 'hiddenByUser' } });
      }
    }
    const fch = (id, c) => ({ repeatCell: { range: { sheetId: id, startRowIndex: 1, startColumnIndex: c, endColumnIndex: c + 1 }, cell: { userEnteredFormat: { numberFormat: { type: 'DATE', pattern: 'dd/mm/yyyy' } } }, fields: 'userEnteredFormat.numberFormat' } });
    if (short) rq.push(fch(MED, 4), fch(MED, 7));
    for (const i of miss) {
      let title = NAME[i]; while (meta.some(p => p.title === title)) title += ' 2';
      tab[i] = title;
      const body = i === CAT ? defaults.cats.map(catRow) : i === MON ? defaults.mons.map(monRow) : i === MED ? defaults.meds.map(medRow) : [];
      rq.push({ addSheet: { properties: { sheetId: i, title, gridProperties: { rowCount: i === MOV ? 1000 : 100, columnCount: HEAD[i].length, frozenRowCount: 1 } } } },
        { updateCells: { start: { sheetId: i, rowIndex: 0, columnIndex: 0 }, fields: 'userEnteredValue', rows: [HEAD[i], ...body].map(r => ({ values: r.map(cell) })) } },
        { repeatCell: { range: { sheetId: i, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } });
      if (i === FIJ) rq.push(fch(FIJ, 10)); if (i === MED) rq.push(fch(MED, 4), fch(MED, 7)); if (i === TRA) rq.push(fch(TRA, 0)); if (i === MET) rq.push(fch(MET, 4));
      if (i === MOV) rq.push(
        { repeatCell: { range: { sheetId: i, startRowIndex: 1, startColumnIndex: 0, endColumnIndex: 1 }, cell: { userEnteredFormat: { numberFormat: { type: 'DATE', pattern: 'dd/mm/yyyy' } } }, fields: 'userEnteredFormat.numberFormat' } },
        { updateDimensionProperties: { range: { sheetId: i, dimension: 'COLUMNS', startIndex: 8, endIndex: 10 }, properties: { hiddenByUser: true }, fields: 'hiddenByUser' } });
    }
    if (fresh) meta.forEach(p => rq.push({ deleteSheet: { sheetId: p.sheetId } }));
    await api(`${SHEETS}/${doc}:batchUpdate`, { requests: rq });
  }

  async function load() {
    const rs = [ref(MOV, 'A1:O'), ref(CAT, 'A1:E'), ref(MON, 'A1:D'), ref(MED, 'A1:L'), ref(FIJ, 'A1:O'), ref(TRA, 'A1:G'), ref(MET, 'A1:E')].map(r => 'ranges=' + encodeURIComponent(r)).join('&');
    const v = (await api(`${SHEETS}/${doc}/values:batchGet?${rs}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`)).valueRanges.map(x => x.values || []);
    [MOV, CAT, MON, MED, FIJ, TRA, MET].forEach((id, i) => { if (HEAD[id].some((h, c) => (v[i][0] || [])[c] !== h)) throw err('columns'); });
    const n = x => typeof x === 'number' && isFinite(x) ? x : 0, s = x => String(x ?? '').trim();
    const cats = v[1].slice(1).filter(r => s(r[0])).map(r => ({ id: s(r[0]), n: s(r[1]) || 'Sin nombre', t: /^ing/i.test(s(r[2])) ? 'ingreso' : 'gasto', lim: Math.max(0, n(r[3])), off: !!s(r[4]) }));
    let mons = v[2].slice(1).filter(r => s(r[0])).map(r => ({ c: s(r[0]), s: s(r[1]) || s(r[0]), tc: n(r[2]), main: !!s(r[3]) }));
    mons = [...mons.filter(m => m.main).slice(0, 1), ...mons.filter(m => !m.main && m.tc > 0)].map(({ c, s, tc, main }) => ({ c, s, tc: main ? 1 : tc }));
    if (!mons.length) throw err('columns');
    const meds = v[3].slice(1).filter(r => s(r[1])).map((r, i) => ({ id: s(r[0]) || 'fila' + i, n: s(r[1]), off: !!s(r[2]), dia: n(r[3]) >= 1 && n(r[3]) <= 31 ? Math.floor(n(r[3])) : 0, pag: unserial(r[4]), corte: n(r[5]) >= 1 && n(r[5]) <= 31 ? Math.floor(n(r[5])) : 0, base: n(r[6]), desde: unserial(r[7]), lim: Math.max(0, n(r[8])), con: s(r[9]), dis: s(r[10]), num: s(r[11]) }));
    const vt = new Set, tras = v[5].slice(1).filter(r => s(r[6]) && unserial(r[0]) && n(r[4]) > 0 && !vt.has(s(r[6])) && vt.add(s(r[6]))).map(r => ({ id: s(r[6]), fecha: unserial(r[0]), k: /^meta/i.test(s(r[1])) ? 'meta' : /^pago/i.test(s(r[1])) ? 'pago' : /^me pag/i.test(s(r[1])) ? 'cobro' : 'pase', de: s(r[2]), a: s(r[3]), monto: n(r[4]), nota: s(r[5]) }));
    const subs = v[4].slice(1).filter(r => s(r[0]) && n(r[5]) >= 0 && unserial(r[10])).map(r => ({ id: s(r[0]), n: s(r[1]) || 'Gasto fijo', cada: /^a/i.test(s(r[2])) ? 'año' : 'mes', dia: Math.min(31, Math.max(1, Math.floor(n(r[3])) || 1)), mes: Math.min(12, Math.max(1, Math.floor(n(r[4])) || +unserial(r[10]).slice(5, 7))), monto: n(r[5]), mon: s(r[6]) || mons[0].c, med: s(r[7]), cn: s(r[8]), cat: s(r[9]), hasta: unserial(r[10]), off: !!s(r[11]), cuenta: n(r[12]), debe: s(r[13]), o: s(r[14]) }));
    let bad = 0; const seen = new Set(), rows = [];
    v[0].slice(1).forEach((r, i) => {
      if (!r.some(x => s(x))) return;
      const fecha = unserial(r[0]), monto = n(r[3]); if (!fecha || monto < 0 || !monto && !(n(r[11]) > 0)) { bad++; return; }
      const tipo = /^ing/i.test(s(r[1])) ? 'ingreso' : 'gasto', mon = s(r[4]) || mons[0].c, id = s(r[8]);
      if (id && seen.has(id)) return; seen.add(id);
      const cat = s(r[9]) || cats.find(c => c.t === tipo && c.n.toLowerCase() === s(r[2]).toLowerCase())?.id || '';
      rows.push({ id: id || 'fila' + i, ext: !id, fecha, tipo, cat, cn: s(r[2]), monto, mon, tc: n(r[5]) || mons.find(m => m.c === mon)?.tc || 1, nota: String(r[7] ?? ''), med: s(r[10]), cuenta: n(r[11]), debe: s(r[12]), foto: s(r[13]), cuotas: n(r[14]) >= 2 && n(r[14]) <= 60 ? Math.floor(n(r[14])) : 0 });
    });
    const metas = v[6].slice(1).filter(r => s(r[0]) && n(r[3]) > 0).map(r => ({ id: s(r[0]), n: s(r[1]) || 'Meta', k: s(r[2]) || 'otra', monto: n(r[3]), fecha: unserial(r[4]) || '2026-01-01' }));
    return { rows, cats, mons, meds, subs, tras, metas, bad };
  }

  const row = r => [serial(r.fecha), r.tipo === 'ingreso' ? 'Ingreso' : 'Gasto', r.cn, r.monto, r.mon, r.tc, Math.round(r.monto * r.tc * 100) / 100, r.nota, r.id, r.cat, r.med || '', r.cuenta || '', r.debe || '', r.foto || '', r.cuotas || ''];
  const ids = async () => ((await api(values(ref(MOV, 'I1:I')))).values || []).map(x => String(x[0] ?? ''));
  // Antes de agregar revisa los ID, para no duplicar si un envío anterior sí llegó.
  async function add(list) {
    const have = new Set(await ids()), rows = list.filter(r => !have.has(r.id)).map(row);
    if (rows.length) await api(values(ref(MOV, 'A1:O1'), ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS'), { values: rows });
  }
  async function find(id) { const i = (await ids()).indexOf(id); if (i < 1) throw err('missing'); return i; }
  async function update(r) { const i = await find(r.id); await api(values(ref(MOV, `A${i + 1}:O${i + 1}`), '?valueInputOption=RAW'), { values: [row(r)] }, 'PUT'); }
  async function remove(id) { const i = await find(id); await api(`${SHEETS}/${doc}:batchUpdate`, { requests: [{ deleteDimension: { range: { sheetId: MOV, dimension: 'ROWS', startIndex: i, endIndex: i + 1 } } }] }); }
  // Dinero entre cuentas propias, pagos de tarjeta y lo que te devuelven: no son ingresos ni gastos. También van con ID para no duplicar.
  const tids = async () => ((await api(values(ref(TRA, 'G1:G')))).values || []).map(x => String(x[0] ?? ''));
  async function addT(list) { const have = new Set(await tids()), rows = list.filter(t => !have.has(t.id)).map(traRow); if (rows.length) await api(values(ref(TRA, 'A1:G1'), ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS'), { values: rows }); }
  async function removeT(l) {
    const at = (await tids()).map((x, i) => i && l.includes(x) ? i : 0).filter(Boolean).reverse(); if (!at.length) return;
    await api(`${SHEETS}/${doc}:batchUpdate`, { requests: at.map(i => ({ deleteDimension: { range: { sheetId: TRA, dimension: 'ROWS', startIndex: i, endIndex: i + 1 } } })) });
  }
  async function saveList(id, list, toRow) {
    const old = ((await api(values(ref(id, 'A1:A')))).values || []).length, w = HEAD[id].length, rows = list.map((x, i) => toRow(x, i));
    while (rows.length < old - 1) rows.push(Array(w).fill(''));
    await api(`${SHEETS}/${doc}:batchUpdate`, { requests: [{ updateCells: { start: { sheetId: id, rowIndex: 1, columnIndex: 0 }, fields: 'userEnteredValue', rows: rows.map(r => ({ values: r.map(v => v === '' ? {} : cell(v)) })) } }] });
  }
  async function saveCats(cats, renamed) {
    await saveList(CAT, cats, catRow);
    if (!renamed.length) return;
    const js = (await api(values(ref(MOV, 'J1:J')))).values || [], data = [];
    js.forEach((x, i) => { const c = renamed.find(c => c.id === x[0]); if (i && c) data.push({ range: ref(MOV, 'C' + (i + 1)), values: [[c.n]] }); });
    if (data.length) await api(`${SHEETS}/${doc}/values:batchUpdate`, { valueInputOption: 'RAW', data });
  }
  // Los movimientos guardan el nombre del medio de pago: si cambia, se corrige en cada fila.
  async function saveMeds(meds, ren) {
    await saveList(MED, meds, medRow);
    if (!Object.keys(ren).length) return;
    const data = [];
    for (const [id, c] of [[MOV, 'K'], [TRA, 'C'], [TRA, 'D']]) ((await api(values(ref(id, `${c}1:${c}`)))).values || []).forEach((x, i) => { const n = Object.hasOwn(ren, x[0]) && ren[x[0]]; if (i && n) data.push({ range: ref(id, c + (i + 1)), values: [[n]] }); });
    if (data.length) await api(`${SHEETS}/${doc}/values:batchUpdate`, { valueInputOption: 'RAW', data });
  }
  // Fotos: van a una carpeta propia en el Drive de cada persona, con el mismo permiso drive.file.
  let dir = null;
  async function folder() {
    if (dir) return dir;
    const q = encodeURIComponent("appProperties has { key='app' and value='mis-gastos-fotos' } and trashed=false");
    dir = (await api(`${DRIVE}/files?q=${q}&orderBy=createdTime&pageSize=1&fields=files(id)`)).files[0]?.id
      || (await api(`${DRIVE}/files?fields=id`, { name: 'Mi Quipu (fotos)', mimeType: 'application/vnd.google-apps.folder', appProperties: { app: 'mis-gastos-fotos' } })).id;
    return dir;
  }
  async function upload(jpg, name) {
    const b = 'mg' + crypto.randomUUID(), meta = JSON.stringify({ name, parents: [await folder()] });
    const body = new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: image/jpeg\r\n\r\n`, jpg, `\r\n--${b}--`], { type: 'multipart/related; boundary=' + b });
    try { return (await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', body)).id; } catch (e) { dir = null; throw e; }
  }
  const link = id => `https://drive.google.com/file/d/${id}/view`, fileId = s => (s || '').match(/\/d\/([\w-]+)/)?.[1];
  const setPhoto = async (mov, url) => { const i = await find(mov); await api(values(ref(MOV, `N${i + 1}`), '?valueInputOption=RAW'), { values: [[url]] }, 'PUT'); };
  const photo = url => api(`${DRIVE}/files/${fileId(url)}?alt=media`, null, 'GET', true);
  const trash = (url, trashed) => fileId(url) ? api(`${DRIVE}/files/${fileId(url)}?fields=id`, { trashed }, 'PATCH').catch(() => {}) : null;
  // El look de la llama va en una etiqueta de la hoja, aparte de «app», que es la que sirve para encontrarla. No toca ninguna celda.
  const marca = async k => (await api(`${DRIVE}/files/${doc}?fields=appProperties`)).appProperties?.[k] || '', marcar = (k, v) => api(`${DRIVE}/files/${doc}?fields=id`, { appProperties: { [k]: v || null } }, 'PATCH');
  const llama = () => marca('llama'), setLlama = v => marcar('llama', v);
  return { get, put, marca, marcar, llama, setLlama, upload, link, fileId, setPhoto, photo, trash, token, login, capture, open, load, add, addT, removeT, update, remove, saveCats, saveMeds, saveSubs: l => saveList(FIJ, l, fijRow), saveMetas: l => saveList(MET, l, metRow), saveMons: m => saveList(MON, m, monRow),
    email: async () => (await api(`${DRIVE}/about?fields=user(emailAddress)`)).user.emailAddress,
    url: () => doc && 'https://docs.google.com/spreadsheets/d/' + doc };
})();
