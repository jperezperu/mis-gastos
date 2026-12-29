// Sonidos y música hechos aquí con Web Audio. No usa grabaciones de nadie.
window.SND = (() => {
  const S = {}, rnd = (a, b) => a + Math.random() * (b - a), hz = n => 440 * 2 ** ((n - 69) / 12);
  const env = (c, o, t, a, d, v) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(v, .0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(o); return g; };
  function tone(c, o, t, f, d, v, type = 'sine', f2 = f, a = .004) { const x = c.createOscillator(); x.type = type; x.frequency.setValueAtTime(f, t); if (f2 !== f) x.frequency.exponentialRampToValueAtTime(f2, t + a + d); x.connect(env(c, o, t, a, d, v)); x.start(t); x.stop(t + a + d + .05); return x; }
  const NB = new WeakMap; const nbuf = c => { let b = NB.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NB.set(c, b); } return b; };
  function noise(c, o, t, d, v, f, q = 1, type = 'bandpass', f2 = f, a = .003) { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = nbuf(c); s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); s.connect(b); b.connect(env(c, o, t, a, d, v)); s.start(t, Math.random()); s.stop(t + a + d + .05); }
  const coin = (c, o, t, f, v, d = .5) => [[1, 1], [2.76, .5], [5.4, .25], [1.51, .3]].forEach(([k, m]) => tone(c, o, t, f * k, d / Math.sqrt(k), v * m, 'sine', f * k, .001));

  S.toca = (c, o, t) => { tone(c, o, t, 520, .05, .13, 'triangle', 380); noise(c, o, t, .015, .1, 2600, 1.5); };
  S.inti = (c, o, t) => [69, 72, 74, 76, 81].forEach((n, i) => { tone(c, o, t + i * .05, hz(n), .5, .1, 'triangle'); tone(c, o, t + i * .05, hz(n + 12), .3, .035); });
  // Caja registradora: «ka», cajón y «ching».
  S.ingreso = (c, o, t) => { noise(c, o, t, .05, .5, 1700, 1.2); tone(c, o, t, 190, .06, .3, 'square', 90); noise(c, o, t + .07, .07, .28, 3200, 1); for (const f of [2093, 2637, 3136]) { coin(c, o, t + .15, f, .15, 1.3); } for (let i = 0; i < 7; i++) coin(c, o, t + .28 + i * .07 + rnd(0, .02), rnd(2600, 4300), .05, .3); };
  // Lo contrario: monedas que se caen, cada vez más grave, y se van.
  S.gasto = (c, o, t) => { let x = 0, gap = .2; [1900, 1650, 1400, 1180, 980, 820].forEach((f, i) => { coin(c, o, t + x, f, .17 * .87 ** i, .34); noise(c, o, t + x, .012, .12, 3400, 1); x += gap; gap *= .76; }); tone(c, o, t + x + .04, 300, .34, .2, 'triangle', 105, .02); };
  S.cobro = (c, o, t) => { coin(c, o, t, 1980, .17, .45); coin(c, o, t + .1, 2640, .19, .9); };
  S.borra = (c, o, t) => { for (let i = 0; i < 6; i++) noise(c, o, t + i * .035 + rnd(0, .015), .035, .22, rnd(1600, 4200), 1.2); tone(c, o, t + .25, 150, .13, .4, 'sine', 62); };
  S.desliza = (c, o, t) => noise(c, o, t, .13, .13, 700, .9, 'bandpass', 2600, .03);
  S.listo = (c, o, t) => { tone(c, o, t, hz(76), .16, .13, 'triangle'); tone(c, o, t + .09, hz(81), .35, .13, 'triangle'); };
  S.error = (c, o, t) => { tone(c, o, t, 235, .14, .22, 'triangle', 215); tone(c, o, t + .15, 175, .25, .22, 'triangle', 150); };
  S.foto = (c, o, t) => { noise(c, o, t, .025, .4, 2800, 1); noise(c, o, t + .08, .04, .32, 1800, 1); };

  /* animales: cada uno suena a lo que hace */
  const crunch = (c, o, t, v = .3, lo = 900) => { for (let i = 0; i < 5; i++) noise(c, o, t + i * .011 + rnd(0, .006), rnd(.008, .022), v * rnd(.5, 1), rnd(lo, lo * 4.5), 2); };
  const wheek = (c, o, t, d, f, f2, v) => { const x = c.createOscillator(), y = c.createOscillator(), m = c.createGain(), h = c.createGain(), g = env(c, o, t, .03, d, v); x.type = 'sine'; y.type = 'triangle'; h.gain.value = .3; m.gain.value = 45; const l = c.createOscillator(); l.frequency.value = 27; l.connect(m); m.connect(x.frequency); for (const [q, k] of [[x, 1], [y, 2]]) { q.frequency.setValueAtTime(f * k, t); q.frequency.exponentialRampToValueAtTime(f2 * k, t + d * .7); q.frequency.exponentialRampToValueAtTime(f2 * .9 * k, t + d); } x.connect(g); y.connect(h); h.connect(g); for (const q of [x, y, l]) { q.start(t); q.stop(t + d + .1); } };
  S.masca = (c, o, t) => crunch(c, o, t);
  S.chilla = (c, o, t) => { wheek(c, o, t, .2, 850, 1500, .16); wheek(c, o, t + .26, .34, 950, 2350, .2); };
  S.cuy = (c, o, t) => { S.chilla(c, o, t); for (let i = 0; i < 9; i++) crunch(c, o, t + .85 + i * .2, .28); };
  S.tararea = (c, o, t, d = .9) => { const x = c.createOscillator(), l = c.createOscillator(), m = c.createGain(), b = c.createBiquadFilter(), b2 = c.createBiquadFilter(), g = env(c, o, t, .16, d, .42); x.type = 'sawtooth'; for (const [k, f] of [[0, 170], [.3, 236], [.62, 222], [1, 150]]) k ? x.frequency.linearRampToValueAtTime(f, t + (d + .16) * k) : x.frequency.setValueAtTime(f, t); l.frequency.value = 6.5; m.gain.value = 5; l.connect(m); m.connect(x.frequency); b.type = 'lowpass'; b.frequency.value = 520; b.Q.value = 3; b2.type = 'peaking'; b2.frequency.value = 270; b2.gain.value = 9; x.connect(b); b.connect(b2); b2.connect(g); x.start(t); l.start(t); x.stop(t + d + .3); l.stop(t + d + .3); };
  // Masticar suave, con la boca cerrada: un roce grave que sube y baja despacio, sin golpes secos.
  S.rumia = (c, o, t) => { noise(c, o, t, .15, .16, 430, .5, 'lowpass', 240, .08); noise(c, o, t + .15, .11, .035, 1300, .5, 'bandpass', 800, .06); };
  S.llama = (c, o, t) => { S.tararea(c, o, t); for (let i = 0; i < 3; i++) S.rumia(c, o, t + 1.35 + i * .62); };
  S.tic = (c, o, t) => tone(c, o, t, 880, .035, .06, 'triangle', 620);
  S.sisea = (c, o, t, d = .9) => { noise(c, o, t, d, .3, 5200, .8, 'bandpass', 6900, .12); noise(c, o, t, d, .13, 3000, .7, 'highpass', 4200, .15); };
  S.traga = (c, o, t) => { tone(c, o, t, 330, .13, .4, 'sine', 95, .015); tone(c, o, t + .15, 170, .22, .42, 'sine', 58, .02); noise(c, o, t + .02, .12, .12, 420, 2); };
  // La boa se traga al cuy: tres bocados, la barriga que baja, un eructo y un chillido desde adentro. Va al compás de arte/boa.webp.
  S.boing = (c, o, t) => { const a = c.createOscillator(), g = c.createGain(); a.frequency.setValueAtTime(150, t); a.frequency.linearRampToValueAtTime(260, t + .12); a.frequency.linearRampToValueAtTime(120, t + .3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + .03); g.gain.linearRampToValueAtTime(0, t + .32); a.connect(g); g.connect(o); a.start(t); a.stop(t + .35); };
  S.eructo = (c, o, t) => { const a = c.createOscillator(), l = c.createOscillator(), k = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(); a.type = 'sawtooth'; a.frequency.setValueAtTime(105, t); a.frequency.linearRampToValueAtTime(135, t + .1); a.frequency.linearRampToValueAtTime(78, t + .34); l.type = 'square'; l.frequency.value = 27; k.gain.value = 22; l.connect(k); k.connect(a.frequency); f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 1.2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55, t + .04); g.gain.linearRampToValueAtTime(0, t + .36); a.connect(f); f.connect(g); g.connect(o); a.start(t); l.start(t); a.stop(t + .4); l.stop(t + .4); };
  S.dentro = (c, o, t) => { const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 620; g.gain.value = 1.1; f.connect(g); g.connect(o); S.chilla(c, f, t); };
  S.boa = (c, o, t) => { S.chilla(c, o, t + .3); for (const x of [1.5, 2.2, 2.9]) S.traga(c, o, t + x); S.boing(c, o, t + 4); S.boing(c, o, t + 4.9); S.eructo(c, o, t + 5.3); S.dentro(c, o, t + 7); };

  S.moneda = (c, o, t) => coin(c, o, t, rnd(2300, 2900), .12, .45);
  S.hilo = (c, o, t) => { noise(c, o, t, .13, .1, 2100, 1.4, 'bandpass', rnd(2600, 3600), .04); noise(c, o, t + .1, .07, .06, 3800, 1.2, 'bandpass', 2600, .03); };
  S.nudo = (c, o, t) => { noise(c, o, t, .3, .2, 900, 1.6, 'bandpass', 3400, .05); noise(c, o, t + .34, .03, .35, 1300, 1.5); tone(c, o, t + .34, 260, .07, .25, 'triangle', 150); };

  /* melodía propia al estilo de un huayno: quena, charango y bombo */
  const PL = new Map; const pluck = (c, n) => { const k = n + '/' + c.sampleRate; if (PL.has(k)) return PL.get(k); const sr = c.sampleRate, N = Math.round(sr / hz(n)), L = Math.round(sr * .7), b = c.createBuffer(1, L, sr), d = b.getChannelData(0), r = Array.from({ length: N }, () => Math.random() * 2 - 1); let p = 0; for (let i = 0; i < L; i++) { const q = (p + 1) % N; d[i] = r[p]; r[p] = (r[p] * .52 + r[q] * .48) * .993; p = q; } PL.set(k, b); return b; };
  const strum = (c, o, t, ns, v, up) => (up ? [...ns].reverse() : ns).forEach((n, i) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = pluck(c, n); g.gain.value = v; s.connect(g); g.connect(o); s.start(t + i * .009); });
  function quena(c, o, t, n, d, v) { const x = c.createOscillator(), y = c.createOscillator(), l = c.createOscillator(), m = c.createGain(), h = c.createGain(), g = c.createGain(), f = hz(n); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .035); g.gain.setValueAtTime(v * .85, t + Math.max(.05, d - .06)); g.gain.linearRampToValueAtTime(.0001, t + d + .03); y.type = 'triangle'; h.gain.value = .28; x.frequency.setValueAtTime(f * .955, t); x.frequency.exponentialRampToValueAtTime(f, t + .045); y.frequency.value = f; l.frequency.value = 5.4; m.gain.setValueAtTime(0, t); m.gain.linearRampToValueAtTime(d > .3 ? f * .011 : 0, t + Math.min(d, .4)); l.connect(m); m.connect(x.frequency); m.connect(y.frequency); x.connect(g); y.connect(h); h.connect(g); g.connect(o); for (const q of [x, y, l]) { q.start(t); q.stop(t + d + .08); } noise(c, o, t, Math.min(d, .25), v * .3, f * 2, 3); }
  const MA = [[69, 2], [72, 1], [74, 1], [76, 4], [79, 2], [76, 1], [74, 1], [72, 2], [69, 2], [72, 2], [74, 1], [72, 1], [69, 2], [67, 2], [69, 8]], MB = [[76, 2], [79, 1], [81, 1], [79, 4], [76, 2], [74, 1], [76, 1], [72, 4], [74, 2], [76, 1], [74, 1], [72, 2], [69, 2], [69, 8]];
  const AM = [69, 72, 76, 81], CM = [67, 72, 76, 79], GM = [67, 71, 74, 79], HA = [AM, AM, CM, AM, CM, GM, AM, AM], HB = [CM, CM, CM, CM, GM, CM, AM, AM];
  S.huayno = (c, o, t0) => { const s = .148; let t = t0 + .03; for (const [M, A] of [[MA, HA], [MA, HA], [MB, HB], [MB, HB]]) { let u = t; for (const [n, k] of M) { quena(c, o, u, n + 12, k * s * .96, .13); u += k * s; } A.forEach((ch, i) => { const b = t + i * 4 * s; strum(c, o, b, ch, .13); strum(c, o, b + 2 * s, ch, .09, true); strum(c, o, b + 3 * s, ch, .1); tone(c, o, b, 105, .2, .5, 'sine', 52); tone(c, o, b + 2 * s, 170, .05, .13, 'triangle', 120); tone(c, o, b + 3 * s, 170, .05, .1, 'triangle', 120); }); t = u; } return t - t0; };

  S.frase = (c, o, t) => { strum(c, o, t, AM, .12); strum(c, o, t + .8, CM, .1); strum(c, o, t + 1.6, AM, .12); let u = t + .05; for (const [n, d] of [[76, .28], [79, .28], [81, .5], [79, .22], [76, .28], [74, .2], [72, .25], [69, .9]]) { quena(c, o, u, n, d * .95, .12); u += d; } };
  // Fiesta de la sierra: melodía propia, rápida y en mayor, con zampoñas, quena, charango, bombo, palmas y silbidos.
  const FA = [[79, 2], [79, 1], [81, 1], [84, 2], [81, 2], [79, 1], [76, 1], [79, 2], [76, 4], [74, 2], [74, 1], [76, 1], [79, 2], [76, 2], [74, 1], [72, 1], [74, 2], [72, 4]], FB = [[84, 2], [84, 1], [86, 1], [88, 2], [86, 2], [84, 1], [81, 1], [84, 2], [81, 4], [79, 2], [81, 1], [79, 1], [76, 2], [79, 2], [74, 1], [76, 1], [74, 2], [72, 4]];
  const DO = [67, 72, 76, 79], SOL = [67, 71, 74, 79], FAM = [65, 69, 72, 77], LAM = [69, 72, 76, 81], BA = [DO, FAM, DO, DO, SOL, DO, SOL, DO], BB = [FAM, DO, FAM, LAM, DO, DO, SOL, DO], ESC = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88];
  const palma = (c, o, t, v) => [0, .011, .022].forEach(x => noise(c, o, t + x, .05, v, rnd(1300, 1700), 1.3));
  const silbo = (c, o, t) => { tone(c, o, t, 1500, .16, .07, 'sine', 2700, .02); tone(c, o, t + .2, 2700, .26, .07, 'sine', 1700, .02); };
  S.fiesta = (c, o, t0) => {
    const s = .112; let t = t0 + .03; silbo(c, o, t); [0, 1, 2, 3].forEach(i => { palma(c, o, t + i * 2 * s, .3); if (i > 1) strum(c, o, t + i * 2 * s, DO, .1); }); t += 8 * s;
    [[FA, BA], [FA, BA], [FB, BB], [FB, BB]].forEach(([M, A], w) => {
      let u = t; for (const [n, k] of M) { const d = k * s * .86; quena(c, o, u, n, d, .15); quena(c, o, u, ESC[ESC.indexOf(n) - 2], d, .06); if (w % 2) quena(c, o, u, n + 12, d, .045); u += k * s; }
      A.forEach((ch, i) => { const b = t + i * 4 * s; strum(c, o, b, ch, .13); strum(c, o, b + 2 * s, ch, .1, true); strum(c, o, b + 3 * s, ch, .11); tone(c, o, b, 110, .18, .5, 'sine', 54); tone(c, o, b + 3 * s, 95, .1, .22, 'sine', 60); tone(c, o, b, hz(ch[0] - 24), .2, .16, 'triangle'); palma(c, o, b + 2 * s, .2); for (const k of [0, 2, 3]) noise(c, o, b + k * s, .03, .05, 6500, .8, 'highpass'); });
      if (w === 1) silbo(c, o, u - 4 * s); t = u;
    });
    strum(c, o, t, DO, .16); quena(c, o, t, 84, .3, .13); tone(c, o, t, 110, .3, .5, 'sine', 50); palma(c, o, t, .35); return t + .7 - t0;
  };
  /* salida */
  let c, out, song = null, off = false; try { off = localStorage.getItem('mg:mudo') === 'true'; } catch { }
  let fuerte = true; try { fuerte = localStorage.getItem('mg:suave') !== 'true'; } catch { }
  // En iPhone, «playback» suena aunque el interruptor esté en silencio; «ambient» lo respeta.
  const tipo = () => { try { if (navigator.audioSession) navigator.audioSession.type = fuerte ? 'playback' : 'ambient'; } catch { } };
  const wake = () => {
    if (off) return null; const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    if (c?.state === 'closed') c = null;
    if (!c) { try { tipo(); c = new A; } catch { return null; } const k = c.createDynamicsCompressor(); out = c.createGain(); out.gain.value = 1; out.connect(k); k.connect(c.destination); }
    if (c.state !== 'running') c.resume().catch(() => {}); return c;
  };
  // Al volver a la app, iOS a veces deja el audio trabado: si el reloj no avanza, se crea otro en el siguiente toque.
  const vigila = () => { const x = c; if (!x) return; const t = x.currentTime; setTimeout(() => { if (c === x && !document.hidden && x.currentTime === t) { song = null; c = null; x.close().catch(() => {}); } }, 400); };
  const play = n => { try { if (wake() && !document.hidden) { S[n](c, out, c.currentTime + .03); vigila(); } } catch { } };
  const stop = () => { if (!song) return; const g = song; song = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, .12); setTimeout(() => g.disconnect(), 900); } catch { } };
  const music = (n = 'huayno') => { stop(); try { if (!wake()) return; const g = c.createGain(); g.gain.value = .8; g.connect(out); const d = S[n](c, g, c.currentTime); song = g; vigila(); return d; } catch { } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); c?.suspend().catch(() => {}); } });
  document.addEventListener('touchend', () => { if (!off && !(c && c.state === 'running')) wake(); }, { capture: true, passive: true });
  return { S, play, music, stop, get off() { return off; }, mute(v) { off = v; try { v ? localStorage.setItem('mg:mudo', 'true') : localStorage.removeItem('mg:mudo'); } catch { } if (v) stop(); }, get fuerte() { return fuerte; }, silencio(v) { fuerte = v; tipo(); try { v ? localStorage.removeItem('mg:suave') : localStorage.setItem('mg:suave', 'true'); } catch { } } };
})();
