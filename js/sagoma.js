/* Disegno generico mostrato quando un paio non ha ancora la foto. */
window.sagoma = (seme, alta) => {
  const tinte = [
    ['#ffffff', '#4770db', '#0e1b4d'], ['#0e1b4d', '#4770db', '#ffffff'], ['#4770db', '#ffffff', '#0e1b4d'],
    ['#d9d6ff', '#0e1b4d', '#ffffff'], ['#ffffff', '#0e1b4d', '#4770db'], ['#8ea8ee', '#ffffff', '#0e1b4d'],
  ];
  let h = 0;
  for (const c of String(seme)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [corpo, panno, tocco] = tinte[h % tinte.length];
  const tomaia = alta
    ? 'M58 200C50 150 50 92 62 40C92 50 130 46 158 28C168 40 172 62 184 82L262 138C304 148 352 152 364 200Z'
    : 'M52 200C46 164 48 128 58 102C84 122 124 116 150 82L172 74C180 82 186 92 196 100L262 140C304 149 352 153 364 200Z';
  const colletto = alta
    ? 'M62 40C92 50 130 46 158 28C166 38 170 52 176 66C150 92 100 104 54 96C55 76 58 58 62 40Z'
    : 'M58 102C84 122 124 116 150 82L160 78C164 108 120 142 50 134C51 122 54 112 58 102Z';
  return `<svg class="sagoma" viewBox="30 14 356 226" aria-hidden="true"><g stroke="#0e1b4d" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
<path d="${tomaia}" fill="${corpo}"/><path d="${colletto}" fill="${panno}"/>
<path d="M54 200C50 184 50 168 50 154C84 156 108 172 116 200Z" fill="${tocco}"/>
<path d="M288 200C284 178 292 158 306 148C338 154 358 166 364 200Z" fill="${panno}"/>
<path d="M${alta ? '176 66' : '178 80'}L262 138C250 152 232 158 214 154L166 ${alta ? '112' : '118'}Z" fill="${tocco}"/>
<path d="M${alta ? '190 78L176 96M208 92L192 112M226 106L210 128M244 120L228 142' : '194 92L180 108M210 103L195 121M226 114L211 134M243 124L228 146'}" stroke="${corpo === tocco ? panno : corpo}" stroke-width="6" fill="none"/>
<path d="M44 200H368C380 200 382 210 376 220C371 228 362 230 350 230H60C46 230 40 222 42 208Z" fill="#fff"/><path d="M46 216H376" stroke-width="3"/></g></svg>`;
};
