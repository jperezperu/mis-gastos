/* La llama viva. Una imagen de la llama más las prendas elegidas; el movimiento es el mismo de vivo.py, calculado en la tarjeta gráfica, así cualquier combinación se mueve con ella.
   const l = Llama(canvas, archivo => url); l.viste({ colcha: 'colcha-roja', ... }); l.pausa(true|false) */
const Llama = (() => {
  const F = 960, T = 7, K = 1584 / F, P2 = Math.PI * 2, imgs = {};
  const VS = 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}';
  const FS = `precision highp float;varying vec2 u;uniform sampler2D A,B,C,D;uniform float t;uniform vec4 cab,are,oj;uniform vec4 md;uniform vec2 colg;
#define o(f,ph) sin(6.2831853*((f)*t/7.+(ph)/6.2831853))
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float el(vec2 p,vec2 c,vec2 r,float i){return 1.-ss(i,1.,length((p-c)/r));}
vec2 rot(vec2 p,vec2 c,float g){float a=radians(g),s=sin(a),k=cos(a);vec2 q=p-c;return vec2(q.x*k-q.y*s,q.x*s+q.y*k)-q;}
vec4 tx(sampler2D s,vec2 p){vec2 q=p/1584.;return any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))?vec4(0.):texture2D(s,q);}
vec4 over(vec4 a,vec4 b){return b+a*(1.-b.a);}
vec4 parpa(vec4 im,vec2 q,vec2 e,vec2 r,float up,float dn,float bl){
  if(bl<.03)return im;vec2 z=(q-e)/r;float d=dot(z,z),uu=z.x*z.x;if(d>1.5)return im;
  float ou=1.-ss(.75,1.2,d),hi=-1.05+1.5*bl-.35*uu*(2.*bl-1.),lo=1.05-.5*bl-.25*uu,ee=min(hi,lo);
  float a=ou*(1.-ss(-.05,.05,z.y-hi)),l=ou*ss(-.05,.05,z.y-max(lo,hi));
  vec4 f1=tx(A,q-vec2(0.,up)),f2=tx(A,q+vec2(0.,dn));f1.rgb*=.9+.1*clamp(z.y,0.,1.);f2.rgb*=.96;
  im=mix(mix(im,f2,l),f1,a);float ln=(1.-ss(.8,1.1,d))*exp(-pow((z.y-ee)/.11,2.))*min(1.,bl*2.);im.rgb*=1.-.85*ln;return im;}
void main(){
  vec2 X=u*1584.,d=vec2(0.);float w,ch=o(10.,0.),lat=o(10.,1.4),mira=md.x,on=1.-mira;
  w=el(X,vec2(720.,880.),vec2(430.,360.),.25);d+=w*(X-vec2(720.,1100.))*vec2(.012,.016)*o(2.,0.);
  w=el(X,vec2(425.,720.),vec2(150.,190.),.25);d+=w*rot(X,vec2(470.,800.),md.y);
  w=ss(985.,1120.,X.y)*(1.-ss(1130.,1190.,X.y))*ss(360.,420.,X.x)*(1.-ss(660.,720.,X.x));d.x+=w*7.*o(4.,X.x/60.);
  float wH=(1.-ss(330.,760.,X.y))*ss(700.,840.,X.x);vec2 cb=rot(X,vec2(1000.,800.),cab.x)+vec2(0.,cab.y);d+=wH*cb;
  vec2 dB=d;
  w=el(X,vec2(1090.,455.),vec2(130.,62.),.2)*ss(415.,440.,X.y+(X.x-1040.)*.02);d+=w*on*vec2(lat*13.,9.*ch+7.);
  w=el(X,vec2(1010.,420.),vec2(130.,100.),.25);d+=w*on*vec2(lat*4.,ch*3.);
  w=el(X,vec2(1125.,390.),vec2(70.),.25);d+=w*vec2(on*lat*3.,-3.*mira);
  w=ss(1160.,1330.,X.x)*ss(330.,400.,X.y)*(1.-ss(620.,760.,X.y));d+=w*vec2(on*lat*8.+4.*o(3.,X.x/90.),on*(13.*ch+3.)+7.*o(3.,X.x/110.)-10.*mira);
  d+=el(X,vec2(905.,120.),vec2(80.,150.),.45)*rot(X,vec2(905.,235.),are.x)+el(X,vec2(1165.,110.),vec2(62.,130.),.4)*rot(X,vec2(1145.,215.),are.y);
  vec2 q=X-d;vec4 im=tx(A,q);im=parpa(im,q,vec2(976.,322.),vec2(38.),62.,57.,oj.x);im=parpa(im,q,vec2(1142.,320.),vec2(21.,30.),48.,45.,oj.x);
  w=ss(640.,980.,X.y);im=over(im,tx(B,X-dB-w*(rot(X,vec2(1000.,560.),colg.x)+vec2(0.,colg.y))));
  im=over(im,tx(C,X-cb));
  // aretes: cuelgan de la punta de cada oreja sin deformarse
  for(int i=0;i<2;i++){vec2 g=i==0?vec2(890.,146.):vec2(1152.,147.),c=i==0?vec2(905.,235.):vec2(1145.,215.);
    vec2 m=rot(g,vec2(1000.,800.),cab.x)+vec2(0.,cab.y)+rot(g,c,i==0?are.x:are.y),y=X-m;y-=rot(y,g,i==0?are.z:are.w);
    vec4 k=tx(D,y);if((y.x<1015.)==(i==0))im=over(im,k);}
  gl_FragColor=im;}`;
  const carga = u => imgs[u] ??= new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = () => { delete imgs[u]; no(new Error(u)); }; i.src = u; });
  // Color del pelaje: cada tono del pelo crema pasa a una escala nueva (sombra, medio, luz). Ojos, pezuñas y pajita quedan igual (ropa/pelo.webp dice dónde hay pelo).
  const MANCHAS = [[560, 190, 62, 78], [545, 60, 40, 80], [655, 470, 90, 120], [235, 520, 95, 150], [470, 790, 85, 95], [330, 800, 40, 60]];
  const pelos = {}, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  async function pelo(url, k) {
    const im = await carga(url('llama')), p = PELAJE.find(x => x[0] === k); if (!p || !p[2]) return im; if (pelos[k]) return pelos[k];
    const ma = await carga(url('pelo')), h = document.createElement('canvas'); h.width = h.height = F; const x = h.getContext('2d', { willReadFrequently: true });
    x.drawImage(ma, 0, 0, F, F); const M = x.getImageData(0, 0, F, F).data; x.clearRect(0, 0, F, F); x.drawImage(im, 0, 0, F, F); const I = x.getImageData(0, 0, F, F), d = I.data;
    const esc = p.slice(2).map(e => { const [a, b, c] = e.map(hex), L = new Uint8ClampedArray(768); for (let i = 0; i < 256; i++) { const y = i / 255, u = y < .24 ? 0 : y < .62 ? (y - .24) / .38 : 1 + (y - .62) / .3; for (let j = 0; j < 3; j++) L[i * 3 + j] = (u < 1 ? a[j] + (b[j] - a[j]) * u : b[j] + (c[j] - b[j]) * Math.min(1.15, u - 1)) * Math.min(1, .25 + y * 3.1); } return L; }), n = esc.length;
    for (let y = 0, i = 0; y < F; y++) for (let q = 0; q < F; q++, i += 4) {
      if (!d[i + 3]) continue; const m = M[i] / 255; if (!m) continue; const v = (d[i] * .4 + d[i + 1] * .45 + d[i + 2] * .15) | 0; let A = esc[0], B = A, w = 0;
      if (p[0] === 'arcoiris') { const z = Math.max(0, Math.min(n - 1.001, (q * .3 + y - 235) / 780 * (n - 1))); A = esc[z | 0]; B = esc[(z | 0) + 1]; w = z % 1; }
      else if (n > 1) { let s = -9; for (const [a, b, r, t] of MANCHAS) s = Math.max(s, 1 - Math.hypot((q - a) / r, (y - b) / t)); w = Math.max(0, Math.min(1, (s + (v - 165) / 900 + .05 * Math.sin(q / 7 + y / 23) + .06 * Math.sin(y / 17 - q / 31)) * 7)); B = esc[1]; }
      for (let j = 0; j < 3; j++) d[i + j] += ((A[v * 3 + j] * (1 - w) + B[v * 3 + j] * w) - d[i + j]) * m;
    }
    x.putImageData(I, 0, 0); return pelos[k] = h;
  }
  const CAPAS = [['llama', 'colcha', 'zap'], ['collar'], ['lentes', 'gorro'], ['aretes']];
  const hace = (cv, url) => {
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let gl, U, tex = [], ropa = {}, vis = true, off = false, raf = 0, last = 0, t0 = performance.now(), turno = 0, listo = false, ctx2;
    const lugar = Object.fromEntries(Object.values(ROPA).flat().map(([k, , ...r]) => [k, r])); lugar.llama = [0, 0, F, F];
    const capa = async (c, falta) => { const h = document.createElement('canvas'); h.width = h.height = F; const x = h.getContext('2d'); for (const n of c) { const k = n === 'llama' ? n : ropa[n]; if (k && lugar[k]) { const i = n === 'llama' ? await pelo(url, ropa.pelaje) : await carga(url(k)).catch(() => { falta.push(k); }), [a, b, w, e] = lugar[k]; if (i) x.drawImage(i, a, b, w, e); } } return h; };
    function inicia() {
      gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) return false;
      const pr = gl.createProgram(); for (const [ty, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(ty); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(h)); return false; } gl.attachShader(pr, h); }
      gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      U = n => gl.getUniformLocation(pr, n); U = Object.fromEntries(['t', 'cab', 'are', 'oj', 'md', 'colg'].map(n => [n, U(n)]).concat(['A', 'B', 'C', 'D'].map(n => [n, U(n)])));
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      tex = ['A', 'B', 'C', 'D'].map((n, i) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.uniform1i(U[n], i); return x; });
      return true;
    }
    function dibuja(ms) {
      const t = still ? 0 : (ms - t0) / 1000 % T, o = (f, p = 0) => Math.sin(P2 * f * t / T + p), b = (c, w) => { let d = (t - c + T / 2) % T; if (d < 0) d += T; d -= T / 2; return Math.exp(-((d / w) ** 2)); };
      const s = Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 3)); const w = Math.min(Math.max(s, 64), 1100); if (cv.width !== w) cv.width = cv.height = w; gl.viewport(0, 0, w, w);
      const mira = b(5.2, .55), on = 1 - mira, ch = o(10), lat = o(10, 1.4), ca = 1.3 * o(1) + .5 * lat * on - 3.6 * mira + 1.6 * b(2.4, .5);
      const eL = 14 * b(1.5, .1) - 7 * b(1.68, .1) + 9 * b(4.6, .14) + 2 * o(3), eR = -13 * b(1.56, .1) + 6 * b(1.74, .1) - 10 * b(5.1, .2) + 2 * o(3, 1);
      gl.uniform1f(U.t, t); gl.uniform4f(U.cab, ca, 4 * o(2) + 2 * ch * on - 8 * mira, 0, 0); gl.uniform4f(U.md, mira, 5 * o(4) + 6 * b(3.6, .25) * o(14), 0, 0);
      gl.uniform4f(U.are, -eL, -eR, 5 * o(5) + 10 * b(1.75, .18) - 9 * b(4.85, .2), 5 * o(5, .8) - 10 * b(1.8, .18) + 9 * b(5.3, .2));
      gl.uniform4f(U.oj, Math.min(1, b(2.4, .085) + b(4.75, .08) + b(6.2, .08) + b(6.42, .07) + .35 * b(5.6, .3)), 0, 0, 0);
      gl.uniform2f(U.colg, 1.1 * o(3, .6) + 1.4 * mira, 3 * o(4)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const anda = ms => { raf = 0; if (!listo || off || !vis || document.hidden) return; if (ms - last >= 31) { last = ms; dibuja(ms); } if (!still) sigue(); }, sigue = () => { raf ||= requestAnimationFrame(anda); };
    const pon = async () => {
      const n = ++turno, falta = [], L = await Promise.all(CAPAS.map(c => capa(c, falta))); if (n !== turno) return;
      if (gl) { L.forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); }); listo = true; dibuja(performance.now()); sigue(); }
      else { cv.width = cv.height = F; ctx2 ??= cv.getContext('2d'); ctx2.clearRect(0, 0, F, F); L.forEach(c => ctx2.drawImage(c, 0, 0)); } return falta.length > 0; // sin tarjeta gráfica: vestida, pero quieta
    };
    if (!inicia()) gl = null;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); listo = false; }); cv.addEventListener('webglcontextrestored', () => { if (inicia()) pon(); });
    new IntersectionObserver(e => { vis = e.at(-1).isIntersecting; if (vis) sigue(); }).observe(cv); document.addEventListener('visibilitychange', () => { if (!document.hidden) sigue(); });
    return { viste(r) { ropa = { ...r }; return pon(); }, pausa(x) { off = x; if (!x) sigue(); }, en(s) { t0 = performance.now() - s * 1000; if (listo) dibuja(performance.now()); }, get viva() { return !!gl; } };
  };
  hace.pelo = pelo; hace.carga = carga; return hace;
})();
