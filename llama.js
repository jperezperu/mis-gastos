// La llama que come ichu. Dibujo propio en SVG; la animación está en styles.css.
window.llama = () => {
  const tuft = (x, y, s) => `<g class="tuft" transform="translate(${x} ${y}) scale(${s})"><path d="M0 0Q-9-16-20-25M0 0Q-5-20-9-36M0 0Q1-22 2-41M0 0Q7-20 13-33M0 0Q12-14 23-22"/></g>`;
  const leg = (x, back) => `<path d="M${x} 168h15l-2 50h-11z" fill="${back ? '#dcc9bd' : '#fff'}"/><path d="M${x + 1.500} 211h12l1 8h-14z" fill="#3b1a1f"/>`;
  return `<svg class="llama" viewBox="0 0 270 240" role="img" aria-label="Una llama comiendo ichu">
<path d="M8 219H262" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>
${tuft(34, 219, .8)}${tuft(240, 219, 1)}${tuft(214, 219, .55)}
<g class="tail"><path d="M54 122c-17-6-28 5-25 18 2 9 12 12 20 7 8-4 12-13 14-20z" fill="#fff"/></g>
${leg(74, 1)}${leg(140, 1)}${leg(60)}${leg(154)}
<path d="M58 112c10-12 26-9 34-9 12-8 24-4 34-1 14-5 26-6 36-2 13 8 21 26 18 45-1 16-8 27-20 31-10 7-22 4-30 1-10 6-24 5-32 0-11 5-24 3-31-4-14-4-20-17-20-31-1-12 3-23 11-30z" fill="#fff"/>
<g class="neck">
<path d="M136 128c-1-22 3-44 7-66 2-13 10-21 22-21 13 0 20 9 19 22-1 24-1 46-3 68-6 22-42 20-45-3z" fill="#fff"/>
<path d="M143 95c12 6 27 6 40 1l-1 9c-13 5-28 5-40-1z" fill="#f2b01e"/><path d="M146 99l5 3 5-2 5 3 5-3 5 2 6-3" fill="none" stroke="#7d0b2b" stroke-width="2"/>
<g class="ear b"><path d="M158 44c-7-12-6-24 0-32 8 7 10 19 7 32z" fill="#dcc9bd"/></g>
<g class="ear"><path d="M170 43c-5-13-2-25 5-32 7 8 7 21 2 33z" fill="#fff"/><path d="M172 38c-2-8 0-15 3-20 3 6 3 13 1 20z" fill="#eda4b4"/></g>
<g class="jaw"><path d="M184 76c10 1 19 0 26-3 1 8-5 14-14 14-8 0-14-3-16-8z" fill="#e9dad0"/></g>
<g class="stalks"><path d="M205 75q16 1 27 11M205 75q17-4 31 1M205 75q11 6 17 19"/></g>
<path d="M160 45c10-8 24-6 31 4 5 4 13 5 19 10 7 6 6 15-2 17-12 3-30 3-41-2-13-6-16-20-7-29z" fill="#fff"/>
<path d="M152 50c3-12 15-18 27-13 5 2 8 6 9 11-8-4-15-3-20 2-6 5-15 6-16 0z" fill="#fff"/>
<path d="M205 63q4 0 5 3" fill="none" stroke="#3b1a1f" stroke-width="2.500" stroke-linecap="round"/>
<path d="M166 41l-5 12m5-12l-1 14m1-14l4 12" stroke="#d6246e" stroke-width="3" stroke-linecap="round"/><circle cx="166" cy="41" r="3" fill="#f2b01e"/><g class="eye"><ellipse cx="183" cy="56" rx="3.400" ry="4.200" fill="#3b1a1f"/></g><path d="M180 52l-4-2m4.500 0l-3-3.500" fill="none" stroke="#3b1a1f" stroke-width="1.600" stroke-linecap="round"/><circle cx="184" cy="54.500" r="1.200" fill="#fff"/>
</g>
<path d="M82 103c14-7 28-5 42-1l4 48c-16 6-34 6-49 0z" fill="#f2b01e"/><path d="M81 116c15 4 30 4 44-1l1 9c-15 5-31 5-46 1zM80 139c16 5 32 5 47 0l1 5c-16 6-33 6-49 1z" fill="#0b7a75"/><path d="M83 134v-4h5v-4h5v4h5v4zm17 1v-4h5v-4h5v4h5v4z" fill="#7d0b2b"/>
<path d="M81 151v7m7-5v7m8-6v7m8-7v7m8-7v7m8-8v7m7-9v7" stroke="#7d0b2b" stroke-width="2.500" stroke-linecap="round"/>
</svg>`;
};
