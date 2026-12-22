// Background scenes, drawn as inline SVG so the game has no image downloads.
const INK = '#2a2430';
const wrap = (sky, body) => `<svg class="scena" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="400" height="200" fill="${sky}"/>${body}</svg>`;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

function church(x, y, s = 1) {
  const colors = ['#a63228', '#f3ead8', '#23477a'];
  const tiles = range(6, (r) => range(12, (c) => `<rect x="${c * 10}" y="${r * 8}" width="10" height="8" fill="${colors[(r + c) % 3]}"/>`));
  return `<g transform="translate(${x} ${y}) scale(${s})"><clipPath id="krov"><path d="M22 0H98L120 48H0Z"/></clipPath>
  <rect x="6" y="48" width="108" height="62" fill="#e9dcc0" stroke="${INK}" stroke-width="2"/><g clip-path="url(#krov)">${tiles}</g><path d="M22 0H98L120 48H0Z" fill="none" stroke="${INK}" stroke-width="2"/>
  <path d="M20 14h28l6 16-20 12-20-12z" fill="#a63228" stroke="${INK}" stroke-width="1.5"/><path d="M72 14h28l6 16-20 12-20-12z" fill="#b98a2f" stroke="${INK}" stroke-width="1.5"/>
  <path d="M50 110V80q10-14 20 0v30z" fill="#5b3a2a" stroke="${INK}" stroke-width="2"/><path d="M18 100V72q7-11 14 0v28zM88 100V72q7-11 14 0v28z" fill="#4b6a86" stroke="${INK}" stroke-width="1.5"/>
  <rect x="-26" y="-18" width="30" height="128" fill="#dccba8" stroke="${INK}" stroke-width="2"/><path d="M-30 -18L-11 -56L8 -18Z" fill="#7a4a35" stroke="${INK}" stroke-width="2"/><circle cx="-11" cy="4" r="8" fill="#fbf7ee" stroke="${INK}" stroke-width="1.5"/><path d="M-11 4V-1M-11 4H-7" stroke="${INK}"/></g>`;
}
function palace(x, y, w, color = '#f0dfb4') {
  const cols = Math.floor(w / 26);
  return `<g transform="translate(${x} ${y})"><path d="M-6 0L10 -20H${w - 10}L${w + 6} 0Z" fill="#9a4a35" stroke="${INK}" stroke-width="2"/><rect width="${w}" height="80" fill="${color}" stroke="${INK}" stroke-width="2"/>
  ${range(cols, (i) => `<rect x="${10 + i * 26}" y="10" width="13" height="20" fill="#4b6a86" stroke="${INK}" stroke-width="1.5"/><rect x="${10 + i * 26}" y="44" width="13" height="22" fill="#4b6a86" stroke="${INK}" stroke-width="1.5"/>`)}</g>`;
}
const flag = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0V46" stroke="${INK}" stroke-width="2.5"/><path d="M0 0q12-5 22 0t20 0V8q-10 5-20 0T0 8z" fill="#c0392b"/><path d="M0 8q12-5 22 0t20 0V16q-10 5-20 0T0 16z" fill="#fff"/><path d="M0 16q12-5 22 0t20 0V24q-10 5-20 0T0 24z" fill="#23477a"/></g>`;
const cobbles = `<rect y="176" width="400" height="24" fill="#b7a78a"/>${range(26, (i) => `<path d="M${i * 16} 186h10M${i * 16 + 8} 194h10" stroke="#8f8068" stroke-width="2"/>`)}`;

export const SCENES = {
  dvori: () => wrap('#c9d8dc', `<circle cx="330" cy="44" r="20" fill="#f4e3b0"/><path d="M0 120Q80 80 170 112T400 96V200H0Z" fill="#9fb3a4"/>${palace(-20, 98, 130)}${church(170, 68)}${palace(306, 98, 130, '#e6c9a0')}${flag(332, 34)}${cobbles}`),
  studio: () => wrap('#1f2a44', `<path d="M0 150H400V200H0Z" fill="#141c30"/><rect x="24" y="22" width="150" height="86" rx="4" fill="#2f4470" stroke="#5a74a8" stroke-width="2"/><path d="M36 92L70 70L96 80L128 48L162 58" stroke="#d8a53a" stroke-width="4" fill="none"/><rect x="226" y="22" width="150" height="86" rx="4" fill="#7c2a2a" stroke="#b86a5a" stroke-width="2"/>${range(6, (i) => `<rect x="${244 + i * 20}" y="${88 - (i * 37) % 48}" width="11" height="${10 + (i * 37) % 48}" fill="#e9c7a0"/>`)}<path d="M110 160H290L306 200H94Z" fill="#39507f" stroke="#5a74a8" stroke-width="2"/><path d="M70 0L40 26M330 0L360 26" stroke="#f6e7b8" stroke-width="7" opacity=".7"/><circle cx="200" cy="12" r="4" fill="#e74c3c"/>`),
  sabor: () => wrap('#d8c39a', `<rect y="0" width="400" height="70" fill="#7a4a35"/>${range(7, (i) => `<rect x="${12 + i * 56}" y="8" width="40" height="54" fill="#8f5a40" stroke="#5f3727" stroke-width="2"/>`)}<rect x="164" y="6" width="72" height="60" fill="#23477a" stroke="${INK}" stroke-width="2"/><g transform="translate(182 14)">${range(25, (i) => `<rect x="${(i % 5) * 7}" y="${Math.floor(i / 5) * 8}" width="7" height="8" fill="${i % 2 ? '#fff' : '#c0392b'}"/>`)}</g>${range(3, (r) => range(9 + r * 2, (i) => { const a = Math.PI * (0.12 + (0.76 * i) / (8 + r * 2)); return `<rect x="${200 - Math.cos(a) * (96 + r * 44) - 10}" y="${228 - Math.sin(a) * (72 + r * 30)}" width="20" height="15" rx="4" fill="${r % 2 ? '#8c3b2e' : '#a8493a'}" stroke="${INK}" stroke-width="1.5"/>`; }))}`),
  teren: () => wrap('#bcd5dd', `<circle cx="62" cy="42" r="22" fill="#f6e2a4"/><path d="M0 128Q70 76 150 116T300 100T400 122V200H0Z" fill="#8fae86"/><path d="M0 154Q120 122 230 150T400 146V200H0Z" fill="#6f9468"/>${range(5, (i) => `<g transform="translate(${24 + i * 42} ${128 + (i % 2) * 9})"><rect width="28" height="24" fill="${['#f0dfb4', '#e8b99a', '#f5ecd9'][i % 3]}" stroke="${INK}" stroke-width="1.6"/><path d="M-4 0L14 -15L32 0Z" fill="#a8493a" stroke="${INK}" stroke-width="1.6"/><rect x="10" y="10" width="8" height="14" fill="#5b3a2a"/></g>`)}<g transform="translate(290 74)"><path d="M10 60V112M80 60V112" stroke="${INK}" stroke-width="4"/><rect width="90" height="60" fill="#fbf7ee" stroke="${INK}" stroke-width="2.5"/><rect x="8" y="8" width="30" height="44" fill="#23477a"/><path d="M46 16h36M46 28h36M46 40h22" stroke="#a63228" stroke-width="5"/></g><path d="M0 186H400" stroke="#d9cba9" stroke-width="20"/>`),
  ured: () => wrap('#e3d2ae', `<rect x="120" y="14" width="160" height="116" fill="#bcd5dd" stroke="${INK}" stroke-width="3"/><path d="M120 104Q170 80 210 100T280 92V130H120Z" fill="#8fae86"/><path d="M200 14V130M120 70H280" stroke="#f5ecd9" stroke-width="6"/><path d="M104 6Q136 60 112 142H92V6ZM296 6Q264 60 288 142H308V6Z" fill="#a63228" stroke="${INK}" stroke-width="2"/>${range(5, (i) => `<rect x="${12 + i * 14}" y="${40 + (i % 2) * 6}" width="11" height="${52 - (i % 2) * 6}" fill="${['#23477a', '#a63228', '#3c6e57', '#b98a2f', '#5a2f3f'][i]}" stroke="${INK}"/>`)}<rect x="6" y="92" width="80" height="6" fill="#6b4630"/>${flag(346, 40)}<path d="M0 156H400V200H0Z" fill="#7a5038" stroke="${INK}" stroke-width="2"/><rect x="40" y="146" width="70" height="10" fill="#fbf7ee" stroke="${INK}"/>`),
  nepogoda: () => wrap('#76879a', `<path d="M20 48q20-30 54-14q30-26 58 6q34-4 30 22H22q-20-2-2-14zM230 40q20-28 52-12q34-22 58 8q34 0 26 22H236q-22-4-6-18z" fill="#56657a"/>${range(40, (i) => `<path d="M${(i * 53) % 400} ${70 + ((i * 29) % 90)}l-6 16" stroke="#cfdbe6" stroke-width="2"/>`)}<path d="M0 150Q90 108 190 142T400 126V200H0Z" fill="#54705a"/>${range(4, (i) => `<g transform="translate(${60 + i * 84} 138)"><rect width="30" height="26" fill="#d8c9a6" stroke="${INK}" stroke-width="1.6"/><path d="M-4 0L15 -16L34 0Z" fill="#7a4a35" stroke="${INK}" stroke-width="1.6"/></g>`)}<path d="M0 170q20-8 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V200H0Z" fill="#46688a"/>`),
  bruxelles: () => wrap('#c8d3e0', `<path d="M40 176V60Q200 6 360 60V176Z" fill="#7f97b5" stroke="${INK}" stroke-width="2"/>${range(9, (i) => range(4, (r) => `<rect x="${58 + i * 32}" y="${70 + r * 25}" width="24" height="17" fill="#b9cde2" stroke="#4f6886"/>`))}<g transform="translate(200 40)"><rect x="-44" y="-24" width="88" height="52" fill="#1d3f8f" stroke="${INK}" stroke-width="2"/>${range(12, (i) => `<circle cx="${Math.cos((i * Math.PI) / 6) * 16}" cy="${2 + Math.sin((i * Math.PI) / 6) * 16}" r="2.4" fill="#f5c842"/>`)}</g>${cobbles}`),
};
const BY_AREA = { Mediji: 'studio', Intervju: 'studio', Gostovanje: 'studio', Konferencija: 'studio', Nepogoda: 'nepogoda', 'Prirodne nepogode': 'nepogoda', EU: 'bruxelles', 'Vanjska politika': 'bruxelles', Koalicija: 'sabor', Obećanja: 'sabor', 'Ranije odluke': 'sabor', Sabor: 'sabor', Lokalno: 'teren', Poljoprivreda: 'teren', Turizam: 'teren', Regije: 'teren', Predsjednik: 'dvori', Reforma: 'dvori', Javnost: 'teren' };
export function sceneFor(area, kind) {
  if (kind === 'debata' || kind === 'nastup' || kind === 'konferencija') return SCENES.studio();
  if (kind === 'aktualni') return SCENES.sabor();
  return SCENES[BY_AREA[area] || 'ured']();
}

// Half circle with 151 seats, coloured in the given order.
export function hemicycle(groups, total = 151) {
  const rows = [17, 20, 23, 27, 30, 34];
  const seats = [];
  rows.forEach((n, r) => { for (let i = 0; i < n; i++) seats.push({ a: Math.PI * (i / (n - 1)), r: 78 + r * 20 }); });
  seats.sort((x, y) => x.a - y.a || x.r - y.r);
  const colors = groups.flatMap((g) => Array(g.broj).fill(g.boja));
  return `<svg class="polukrug" viewBox="0 0 400 206" role="img" aria-label="Raspored mandata">${seats.slice(0, total).map((s, i) => `<circle cx="${(200 - Math.cos(s.a) * s.r).toFixed(1)}" cy="${(194 - Math.sin(s.a) * s.r).toFixed(1)}" r="6.6" fill="${colors[i] || '#ded2b8'}"/>`).join('')}</svg>`;
}
export const coat = `<svg class="grb" viewBox="0 0 60 70" aria-hidden="true"><clipPath id="stit"><path d="M4 4H56V38Q54 58 30 67Q6 58 4 38Z"/></clipPath><g clip-path="url(#stit)">${range(30, (i) => `<rect x="${4 + (i % 5) * 10.4}" y="${4 + Math.floor(i / 5) * 10.6}" width="10.5" height="10.7" fill="${(i % 5 + Math.floor(i / 5)) % 2 ? '#fbf7ee' : '#b3312a'}"/>`)}</g><path d="M4 4H56V38Q54 58 30 67Q6 58 4 38Z" fill="none" stroke="#2a2430" stroke-width="3"/></svg>`;
