// Animales del reporte. Dibujos propios en SVG; la animación está en styles.css.
// cuy(true): come alfalfa. cuy(false): espera, sin alfalfa. boa(): se traga una bolsa de monedas.
window.cuy = come => {
  const sprig = (x, y, r, c = '') => `<g transform="translate(${x} ${y}) rotate(${r})"><g class="${c}"><path d="M0 0H46" stroke="#6fae3a" stroke-width="3.500" stroke-linecap="round"/>${[12, 24, 36].map(p => `<ellipse cx="${p}" cy="-6" rx="7" ry="4.500" transform="rotate(-35 ${p} -6)" fill="#a5d65a"/><ellipse cx="${p}" cy="6" rx="7" ry="4.500" transform="rotate(35 ${p} 6)" fill="#8cc63f"/>`).join('')}<ellipse cx="50" cy="0" rx="8" ry="5" fill="#a5d65a"/></g></g>`;
  return `<svg class="pic cuy ${come ? 'come' : ''}" viewBox="0 0 320 150" role="img" aria-label="${come ? 'Un cuy comiendo alfalfa' : 'Un cuy esperando su alfalfa'}">
<path d="M20 134H300" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>
<ellipse cx="96" cy="131" rx="15" ry="6" fill="#e79a86"/><ellipse cx="172" cy="131" rx="12" ry="5" fill="#e79a86"/>
<g class="body"><path d="M62 92c0-34 32-54 74-54 42 0 66 22 68 54 1 26-14 40-44 40H98c-24 0-36-14-36-40z" fill="#fff"/><path d="M62 92c0-32 28-51 65-54 10 20 8 44-6 62-15 18-40 20-55 12-3-6-4-12-4-20z" fill="#b5642c"/></g>
<g class="head"><path d="M160 70c4-22 24-32 44-28 22 4 40 20 44 38 3 14-6 24-22 25-20 2-40 3-54-6-10-7-14-17-12-29z" fill="#fff"/><path d="M160 70c4-22 24-32 42-28 6 14 4 32-6 44-8 10-22 14-30 10-6-7-8-16-6-26z" fill="#4a2a20"/>
<path class="oreja" d="M172 52c-14-6-22 2-20 14 2 10 14 14 22 6 6-6 5-15-2-20z" fill="#e79a86"/><path d="M168 56c-8-3-12 2-11 9 1 6 8 8 12 4 4-4 4-10-1-13z" fill="#c9705c"/>
<g class="ojo"><circle cx="212" cy="66" r="6" fill="#1d0f0b"/><circle cx="214" cy="64" r="1.800" fill="#fff"/></g>
<path d="M243 75c5 0 8 3 7 7-3 2-7 1-9-2z" fill="#e79a86"/><g class="boca"><path d="M228 96q8 4 15-2" fill="none" stroke="#4a2a20" stroke-width="2.500" stroke-linecap="round"/></g><path d="M232 88l24 4m-25 0l20 10m-18-18l24-3" stroke="#4a2a20" stroke-opacity=".45" stroke-width="1.300" stroke-linecap="round"/>
${come ? sprig(240, 95, 14, 'bocado') : ''}</g>
<ellipse cx="150" cy="131" rx="13" ry="5.500" fill="#e79a86"/>${come ? sprig(250, 130, -4) + sprig(296, 128, 186) : ''}</svg>`;
};
window.boa = () => {
  const P = 'M34 122C70 134 96 120 92 100C88 80 52 82 58 104C64 130 128 134 150 112C170 92 160 66 190 60';
  return `<svg class="pic boa" viewBox="0 0 320 150" role="img" aria-label="Una boa tragándose una bolsa de monedas">
<path d="M20 138H300" stroke="#24151a" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>
<path d="M16 116q10 4 22 8" stroke="#7d3b1f" stroke-width="12" stroke-linecap="round" fill="none"/>
<path d="${P}" fill="none" stroke="#7d3b1f" stroke-width="27" stroke-linecap="round"/><path class="bulto" d="${P}" pathLength="100" fill="none" stroke="#7d3b1f" stroke-linecap="round" stroke-dasharray=".1 300"/>
<path d="${P}" fill="none" stroke="#e8c9a0" stroke-width="15" stroke-dasharray="13 15"/><path d="${P}" fill="none" stroke="#24151a" stroke-width="7" stroke-dasharray="7 21" stroke-dashoffset="-3"/>
<path class="abajo" d="M186 64c14 2 34 8 50 12 6 2 6 9 0 10-20 4-44 0-54-12z" fill="#5f2a15"/>
<g class="bolsa"><path d="M232 48c-12 8-18 20-16 31 2 10 12 13 26 13s25-3 26-14c1-12-7-23-19-30z" fill="#fff"/><path d="M230 38c6 4 16 4 22 0l-4 11h-14z" fill="#fff"/><path d="M231 49h20" stroke="#b3123d" stroke-width="4" stroke-linecap="round"/><text x="242" y="80" text-anchor="middle" font-size="20" font-weight="700" fill="#b3123d">S/</text></g>
<g class="arriba"><path d="M176 62c0-18 14-28 32-27 18 0 34 8 40 16 4 6 0 11-7 11-18 0-34 4-46 14-10 5-19-3-19-14z" fill="#7d3b1f"/><path d="M182 60c8-8 20-10 32-8" stroke="#e8c9a0" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="212" cy="44" r="5.500" fill="#f8efe0"/><ellipse cx="213" cy="44" rx="1.800" ry="4.500" fill="#24151a"/><circle cx="240" cy="50" r="1.800" fill="#24151a"/></g></svg>`;
};
