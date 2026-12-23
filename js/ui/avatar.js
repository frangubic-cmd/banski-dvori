// Draws a stylised SVG portrait from the "avatar" fields in data/likovi.json.
// A real picture in assets/portraits/<id>.png (or .jpg, .webp) replaces it.
import { D, partyInfo } from '../engine/data.js';

const HAIR = { siva: ['#a9abb0', '#86888f'], crna: ['#2b2729', '#151315'], smeđa: ['#6b4630', '#4c3020'], plava: ['#d8b36a', '#b58d45'], crvena: ['#a4502f', '#7d3820'], tamna: ['#43302a', '#2c1e1a'] };
const SKIN = [['#f1cfb0', '#dcae8b'], ['#ecc3a0', '#d19f7a'], ['#f5d8bf', '#dfb697'], ['#e3b48e', '#c48f69']];
const INK = '#2a2430';
const PARTY_COLORS = { HDZ: '#1f4e8c', SDP: '#b3282d', 'Možemo!': '#3f8f4f', Most: '#d08a1d', DP: '#6b4a2b', 'bivši DP': '#7a6a58', Predsjednik: '#5a2f3f' };

function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

export function avatarSvg(id) {
  const c = D.lik[id];
  if (!c) return '';
  const h = hash(id);
  const n = (shift, mod) => (h >>> shift) % mod;
  const [skin, shade] = SKIN[n(0, 4)];
  const [hair, hairDark] = HAIR[c.avatar.boja] || HAIR.smeđa;
  const woman = c.spol === 'z';
  const w = (woman ? 41 : 44) + n(3, 5); // half width of the face
  const jaw = (woman ? 24 : 31) + n(6, 7);
  const chin = 146 + n(9, 7);
  const bg = PARTY_COLORS[c.stranka] || partyInfo(c.stranka).boja || '#777';
  const old = c.avatar.boja === 'siva';
  const suit = ['#27324a', '#3a3a44', '#2f3d3a', '#4a3540', '#38445c'][n(12, 5)];
  const tie = ['#a63228', '#23477a', '#b98a2f', '#3c6e57', '#6a3b63'][n(15, 5)];
  const L = 100 - w;
  const R = 100 + w;
  const face = `M${L} 88 Q${L - 1} 118 ${100 - jaw} ${chin - 14} Q100 ${chin + 12} ${100 + jaw} ${chin - 14} Q${R + 1} 118 ${R} 88 Q${R} 46 100 45 Q${L} 46 ${L} 88Z`;
  const style = c.avatar.kosa;
  let back = '';
  let front = '';
  if (style === 'duga') {
    back = `<path d="M${L - 10} 86 Q${L - 14} 30 100 30 Q${R + 14} 30 ${R + 10} 86 Q${R + 18} 140 ${R + 8} 178 L${L - 8} 178 Q${L - 18} 140 ${L - 10} 86Z" fill="${hairDark}" stroke="${INK}" stroke-width="2.5"/>`;
    front = n(18, 2) ? `<path d="M${L - 4} 98 Q${L - 6} 40 100 36 Q${R + 6} 40 ${R + 4} 98 Q${R - 4} 66 ${100 + 12} 56 Q${L + 18} 62 ${L - 4} 98Z" fill="${hair}" stroke="${INK}" stroke-width="2.5"/>`
      : `<path d="M${L - 4} 100 Q${L - 6} 38 100 36 Q${R + 6} 38 ${R + 4} 100 Q${R - 2} 66 100 58 Q${L + 2} 66 ${L - 4} 100Z" fill="${hair}" stroke="${INK}" stroke-width="2.5"/>`;
  } else if (style === 'bob') {
    back = `<path d="M${L - 10} 84 Q${L - 12} 30 100 30 Q${R + 12} 30 ${R + 10} 84 Q${R + 15} 118 ${R + 5} 137 L${L - 5} 137 Q${L - 15} 118 ${L - 10} 84Z" fill="${hairDark}" stroke="${INK}" stroke-width="2.5"/>`;
    front = `<path d="M${L - 5} 104 Q${L - 8} 38 98 35 Q${R + 8} 38 ${R + 5} 104 Q${R - 2} 74 ${R - 14} 62 Q100 ${n(18, 2) ? 78 : 62} ${L + 8} 68 Q${L} 78 ${L - 5} 104Z" fill="${hair}" stroke="${INK}" stroke-width="2.5"/>`;
  } else if (style === 'celava') {
    front = `<path d="M${L - 3} 100 Q${L - 7} 78 ${L + 3} 68 Q${L + 6} 84 ${L + 3} 100Z M${R + 3} 100 Q${R + 7} 78 ${R - 3} 68 Q${R - 6} 84 ${R - 3} 100Z" fill="${hair}" stroke="${INK}" stroke-width="2"/><path d="M84 55 Q96 49 110 53" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".45"/>`;
  } else if (style === 'razdjeljak') {
    front = `<path d="M${L - 3} 92 Q${L - 9} 44 82 36 Q128 26 ${R + 2} 60 Q${R + 6} 76 ${R + 3} 92 Q${R - 2} 74 ${R - 8} 66 Q104 66 78 52 Q${L + 6} 62 ${L - 3} 92Z" fill="${hair}" stroke="${INK}" stroke-width="2.5"/><path d="M80 50 Q104 44 128 50" stroke="${hairDark}" stroke-width="2.5" fill="none"/>`;
  } else {
    const peak = 56 + n(18, 8);
    front = `<path d="M${L - 3} 92 Q${L - 8} 40 100 34 Q${R + 8} 40 ${R + 3} 92 Q${R - 1} 74 ${R - 6} 65 Q${100 + 16} ${peak - 4} 100 ${peak} Q${100 - 18} ${peak - 4} ${L + 6} 65 Q${L + 1} 74 ${L - 3} 92Z" fill="${hair}" stroke="${INK}" stroke-width="2.5"/>`;
  }
  const browY = 84 + n(20, 3);
  const tilt = n(22, 5) - 2;
  const brow = `<path d="M70 ${browY + tilt} Q79 ${browY - 5} 90 ${browY}M110 ${browY} Q121 ${browY - 5} 130 ${browY + tilt}" stroke="${old && !woman ? '#77787d' : hairDark}" stroke-width="${woman ? 2.8 : 4.4}" stroke-linecap="round" fill="none"/>`;
  const iris = ['#4a5d70', '#5b4230', '#4c6349'][n(24, 3)];
  const eye = (x) => `<path d="M${x - 9} 97 Q${x} ${woman ? 88 : 90} ${x + 9} 97 Q${x} 103 ${x - 9} 97Z" fill="#fff" stroke="${INK}" stroke-width="1.8"/><circle cx="${x}" cy="96" r="4" fill="${iris}"/><circle cx="${x}" cy="96" r="1.8" fill="${INK}"/>${woman ? `<path d="M${x - 10} 96 Q${x} 86 ${x + 10} 95" stroke="${INK}" stroke-width="2.6" fill="none"/>` : ''}`;
  const nose = `<path d="M101 98 Q${107 + n(26, 4)} 114 ${105} 119 Q100 122 95 118" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const smile = n(28, 4) * 1.5 - 1;
  const mouth = woman ? `<path d="M87 131 Q100 ${134 + smile} 113 131 Q100 ${142 + smile} 87 131Z" fill="#b04c4c" stroke="${INK}" stroke-width="1.6"/>`
    : `<path d="M86 131 Q100 ${133 + smile} 114 ${131 - n(11, 3)}" stroke="${INK}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
  const beard = c.avatar.brada ? `<path d="M${L + 1} 104 Q${L + 5} 124 ${100 - jaw} ${chin - 14} Q100 ${chin + 12} ${100 + jaw} ${chin - 14} Q${R - 5} 124 ${R - 1} 104 Q${R - 8} 121 118 122 Q100 117 82 122 Q${L + 8} 121 ${L + 1} 104Z" fill="${hair}" opacity=".93" stroke="${INK}" stroke-width="1.6"/><path d="M87 131 Q100 127 113 131 Q100 138 87 131Z" fill="#a75b50"/>` : '';
  const glasses = c.avatar.naocale ? `<g fill="#fff" fill-opacity=".22" stroke="${INK}" stroke-width="2.8"><rect x="67" y="86" width="27" height="20" rx="${n(5, 2) ? 9 : 5}"/><rect x="106" y="86" width="27" height="20" rx="${n(5, 2) ? 9 : 5}"/><path d="M94 94 Q100 90 106 94M67 93 L${L} 90M133 93 L${R} 90" fill="none"/></g>` : '';
  const lines = old ? `<path d="M76 72 Q100 67 124 72M66 109 Q72 113 78 111M134 109 Q128 113 122 111" stroke="${shade}" stroke-width="2" fill="none"/>` : '';
  const clothes = woman
    ? `<path d="M22 222 Q26 176 74 166 L100 192 L126 166 Q174 176 178 222Z" fill="${suit}" stroke="${INK}" stroke-width="2.5"/><path d="M80 166 L100 196 L120 166 Q100 178 80 166Z" fill="${['#f3ead8', tie, '#dcd3e0'][n(7, 3)]}" stroke="${INK}" stroke-width="2"/><path d="M74 166 L66 188 L90 214M126 166 L134 188 L110 214" stroke="${INK}" stroke-width="2" fill="none"/>`
    : `<path d="M14 222 Q20 176 72 165 L100 186 L128 165 Q180 176 186 222Z" fill="${suit}" stroke="${INK}" stroke-width="2.5"/><path d="M78 163 L100 222 L122 163 L100 178Z" fill="#fbf7ee" stroke="${INK}" stroke-width="2"/><path d="M94 180 L106 180 L103 190 L109 222 L91 222 L97 190Z" fill="${tie}" stroke="${INK}" stroke-width="2"/><path d="M72 165 L62 190 L92 222M128 165 L138 190 L108 222" stroke="${INK}" stroke-width="2" fill="none"/>`;
  return `<svg viewBox="0 0 200 220" role="img" aria-label="${c.ime}" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="220" fill="${bg}"/><path d="M0 0H200V90Q120 60 0 150Z" fill="#fff" opacity=".12"/><path d="M0 220V170Q90 120 200 160V220Z" fill="#000" opacity=".12"/>${back}<path d="M82 138 V170 Q100 188 118 170 V138Z" fill="${shade}" stroke="${INK}" stroke-width="2.2"/>${clothes}<ellipse cx="${L - 1}" cy="101" rx="7" ry="11" fill="${shade}" stroke="${INK}" stroke-width="2.2"/><ellipse cx="${R + 1}" cy="101" rx="7" ry="11" fill="${shade}" stroke="${INK}" stroke-width="2.2"/><path d="${face}" fill="${skin}" stroke="${INK}" stroke-width="2.6"/><path d="M${R - 1} 88 Q${R + 1} 118 ${100 + jaw} ${chin - 14} Q112 ${chin + 2} 104 ${chin - 1} Q124 126 ${R - 14} 62 Q${R - 2} 72 ${R - 1} 88Z" fill="${shade}" opacity=".6"/>${lines}${beard}${brow}${eye(80)}${eye(120)}${nose}${beard ? '' : mouth}${glasses}${front}</svg>`;
}

// ---- Real portraits by file name ------------------------------------------
const found = new Map(); // id -> url | null
const tryLoad = (url) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(url); i.onerror = () => ok(null); i.src = url; });
// The names of the pictures stand in one small file, so the browser never asks for missing ones.
let names;
const list = () => (names ??= fetch('assets/portraits/popis.json').then((r) => (r.ok ? r.json() : [])).catch(() => []));
async function lookup(id) {
  const name = (await list()).find((x) => x.replace(/\.\w+$/, '') === id);
  return name ? tryLoad(`assets/portraits/${name}`) : null;
}
export const portrait = (id, cls = '') => `<span class="portret ${cls}" data-portret="${id}">${found.get(id) ? `<img src="${found.get(id)}" alt="${D.lik[id]?.ime || ''}">` : avatarSvg(id)}</span>`;

// Each character is looked up once per visit, in the background.
export function upgradePortraits(root) {
  root.querySelectorAll('[data-portret]').forEach(async (el) => {
    const id = el.dataset.portret;
    if (found.has(id)) return;
    found.set(id, null);
    const url = await lookup(id);
    if (!url) return;
    found.set(id, url);
    document.querySelectorAll(`[data-portret="${id}"]`).forEach((e) => { e.innerHTML = `<img src="${url}" alt="${D.lik[id]?.ime || ''}">`; });
  });
}
