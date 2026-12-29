// Ronda de la minka: una persona por cada parte de la cuenta, de la mano y en círculo. Dibujo propio en canvas.
window.minka = (() => {
  const COL = ['#f2b01e', '#e2622f', '#7b4fd0', '#e94f7c', '#2f7de0', '#7fae3c', '#b3123d', '#12a59b'], SKIN = ['#c98757', '#a9683f', '#d99c6c', '#8f5633'], HAIR = '#24151a', TAU = Math.PI * 2;
  let raf = 0, grow = [], ang = Math.PI / 2, last = 0;
  const line = (g, w, c, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) p.length - i >= 4 ? g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]) : g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const blob = (g, c, f) => { g.fillStyle = c; g.beginPath(); f(); g.fill(); };
  function person(g, p, t) {
    const { i, x, y, s, step, lean } = p, c = COL[i % 8], c2 = COL[(i + 3) % 8], sk = SKIN[i % 4], fem = i % 2 === 1, k = Math.sin(step);
    g.save(); g.translate(x, y); g.scale(s, s);
    blob(g, 'rgba(0,0,0,.22)', () => g.ellipse(0, 1, 17, 5, 0, 0, TAU));
    g.translate(0, -Math.abs(k) * 5); g.rotate(lean);
    for (const d of [-1, 1]) { const up = Math.max(0, d * k) * 6; line(g, 5, fem ? sk : '#3b2530', d * 5, -16, d * 6, -3 - up); line(g, 5.5, HAIR, d * 5.5, -2 - up, d * 9, -1.5 - up); }
    if (fem) { // pollera y trenzas
      for (const d of [-1, 1]) line(g, 4, HAIR, d * 7, -52, d * 11, -44, d * 9, -34);
      blob(g, c, () => { g.moveTo(-7, -30); g.quadraticCurveTo(-19 + k * 2, -16, -18 + k * 2, -8); g.quadraticCurveTo(0, -3, 18 + k * 2, -8); g.quadraticCurveTo(19 + k * 2, -16, 7, -30); });
      line(g, 2.4, c2, -17 + k * 2, -12, 0, -7, 17 + k * 2, -12); line(g, 1.4, '#fff3dc', -15 + k * 2, -16, 0, -11, 15 + k * 2, -16);
      blob(g, c2, () => g.roundRect(-9, -44, 18, 17, 6));
    } else { // poncho
      blob(g, c, () => { g.moveTo(-8, -44); g.lineTo(8, -44); g.lineTo(16, -17); g.lineTo(0, -11); g.lineTo(-16, -17); });
      line(g, 2.6, c2, -13.5, -23, 0, -17.5, 13.5, -23); line(g, 1.5, '#fff3dc', -12, -28, 0, -23, 12, -28); line(g, 2, HAIR, 0, -44, 0, -36);
    }
    blob(g, sk, () => g.arc(0, -52, 10.5, 0, TAU));
    if (fem) { blob(g, HAIR, () => { g.arc(0, -53, 11, Math.PI, 0); g.quadraticCurveTo(0, -60, -11, -53); }); blob(g, '#4a2a20', () => { g.ellipse(0, -60, 15, 3.4, 0, 0, TAU); }); blob(g, '#4a2a20', () => g.roundRect(-8, -71, 16, 11, 5)); line(g, 2.2, c, -8, -62.5, 8, -62.5); }
    else { // chullo
      blob(g, c2, () => { g.moveTo(-11.5, -52); g.quadraticCurveTo(-11, -66, 0, -73); g.quadraticCurveTo(11, -66, 11.5, -52); g.lineTo(11, -44); g.lineTo(7.5, -54); g.lineTo(-7.5, -54); g.lineTo(-11, -44); });
      line(g, 2.4, '#fff3dc', -9.5, -60, 9.5, -60); blob(g, c, () => g.arc(0, -74, 3.4, 0, TAU));
    }
    const wink = (t / 1000 + i * 1.7) % 4 < .12; g.fillStyle = HAIR;
    for (const d of [-1, 1]) { g.beginPath(); g.ellipse(d * 4, -51, 1.5, wink ? .3 : 1.8, 0, 0, TAU); g.fill(); blob(g, 'rgba(226,80,60,.35)', () => g.arc(d * 6.6, -47.6, 2.1, 0, TAU)); g.fillStyle = HAIR; }
    g.strokeStyle = HAIR; g.lineWidth = 1.4; g.beginPath(); g.arc(0, -48.5, 3.2, .25, Math.PI - .25); g.stroke();
    if (i === 0) { g.font = '700 12px Figtree,sans-serif'; g.textAlign = 'center'; blob(g, '#fff', () => g.roundRect(-13, -97, 26, 17, 8)); g.fillStyle = HAIR; g.fillText('Tú', 0, -84.5); }
    g.restore();
  }
  function draw(cv, n, t, still) {
    const W = cv.clientWidth || 300, H = cv.clientHeight || 176, d = Math.min(3, devicePixelRatio || 1); if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    const N = Math.min(n, 14), dt = Math.min(50, t - last); last = t; if (!still) ang += dt * .00042;
    while (grow.length < N) grow.push(still ? 1 : 0); grow.length = N; grow.forEach((v, i) => grow[i] = Math.min(1, v + dt / 420));
    const total = grow.reduce((s, v) => s + v, 0), k = N < 3 ? .5 : Math.min(1, .62 + N * .05), rx = Math.min(W * .4, 128) * k, ry = 30 * k + 4, base = N > 9 ? .82 : N > 6 ? .94 : 1.08, cx = W / 2, cy = H - 48;
    blob(g, 'rgba(242,176,30,.18)', () => g.ellipse(cx, cy, rx + 26, ry + 14, 0, 0, TAU));
    let acc = 0; const P = grow.map((v, i) => { const a = ang + (acc + (i ? v / 2 : 0)) / total * TAU; acc += i ? v : v / 2; const z = Math.sin(a), b = v < 1 ? 1 + 1.7 * (v - 1) ** 3 + .7 * (v - 1) ** 2 : 1, s = base * (.86 + z * .16) * Math.max(.01, b); return { i, x: cx + Math.cos(a) * rx, y: cy + z * ry, s, step: still ? .6 : t / 190 + i * Math.PI, lean: still ? 0 : Math.sin(t / 380 + i) * .05 }; });
    const it = P.map(p => ({ y: p.y, f: () => person(g, p, t) }));
    it.push({ y: cy, f: () => { const s = 1 + (still ? 0 : Math.sin(t / 300) * .04); g.save(); g.translate(cx, cy - 12); g.scale(s, s); blob(g, '#a86d08', () => g.ellipse(0, 3, 17, 17, 0, 0, TAU)); blob(g, '#f2b01e', () => g.arc(0, 0, 17, 0, TAU)); g.strokeStyle = '#a86d08'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.stroke(); g.fillStyle = '#24151a'; g.font = '700 13px Figtree,sans-serif'; g.textAlign = 'center'; g.fillText('S/', 0, 5); g.restore(); } });
    for (let i = 0; i < (N < 3 ? N - 1 : N); i++) {
      const a = P[i], b = P[(i + 1) % N], sh = p => [p.x, p.y - 38 * p.s - Math.abs(Math.sin(p.step)) * 5 * p.s], [ax, ay] = sh(a), [bx, by] = sh(b), dir = Math.sign(bx - ax) || 1, mx = (ax + bx) / 2, my = (ay + by) / 2 + 9 + (still ? 0 : Math.sin(t / 190) * 4);
      it.push({ y: Math.min(a.y, b.y) + .1, f: () => { for (const [p, X, Y, q] of [[a, ax, ay, dir], [b, bx, by, -dir]]) { const x0 = X + q * 8 * p.s; line(g, 5.5 * p.s, p.i % 2 ? COL[(p.i + 3) % 8] : COL[p.i % 8], x0, Y, (x0 * 2 + mx) / 3, my + 3, (x0 + mx * 4) / 5, (Y + my * 4) / 5); line(g, 4.5 * p.s, SKIN[p.i % 4], (x0 + mx * 4) / 5, (Y + my * 4) / 5, mx, my); } blob(g, SKIN[a.i % 4], () => g.arc(mx, my, 3.6, 0, TAU)); } });
    }
    it.sort((a, b) => a.y - b.y).forEach(o => o.f());
  }
  return (cv, n, fresh) => {
    cancelAnimationFrame(raf); if (fresh) { grow = []; ang = Math.PI / 2; } last = performance.now();
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { grow = Array(Math.min(n, 14)).fill(1); return draw(cv, n, last, true); }
    const go = t => { if (!cv.isConnected) return; draw(cv, n, t); raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go);
  };
})();
