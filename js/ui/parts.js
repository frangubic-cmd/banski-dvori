// Small building blocks shared by all screens.
import { D } from '../engine/data.js';
import { portrait } from './avatar.js';
import { clock, parliamentHands } from '../engine/effects.js';
import { quarterName, QUARTERS } from '../engine/government.js';
import { rank } from '../engine/europe.js';
import { party } from '../engine/text.js';
import { knows, range } from '../engine/energy.js';

export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const num = (v, digits = 0) => Number(v).toFixed(digits).replace('.', ',').replace('-', '−');
export const signed = (v) => (v > 0 ? '+' : '') + num(v, Number.isInteger(v) ? 0 : Math.abs(v * 10 % 1) > 0.01 ? 2 : 1);

export const LABEL = { rejting: 'Rejting', budzet: 'Budžet', jedinstvo: 'Jedinstvo', imidz: 'Imidž', protivnik: 'Protivnik', sabor: 'Koalicija', javnost: 'Javnost', proracun: 'Proračun', bdp: 'BDP', bruxelles: 'Bruxelles', partner: 'Partner', kampanja: 'Kampanja', delegati: 'Delegati suparnika', snagaOporbe: 'Snaga oporbe', predsjednik: 'Pantovčak', deficit: 'Deficit', dug: 'Dug', migracije: 'Useljavanje', radnici: 'Strani radnici', natalitet: 'Rođeni', stanovnici: 'Stanovnici' };
const BAD = ['protivnik', 'snagaOporbe', 'delegati', 'deficit', 'dug'];
const goodSign = (key, v) => (BAD.includes(key) ? v < 0 : v > 0);

// The number of foreign workers is neither good nor bad in itself.
const chipTone = (k, v) => (k === 'radnici' ? 'mirno' : goodSign(k, v) ? 'plus' : 'minus');
export function chips(changes) {
  const items = Object.entries(changes || {}).filter(([k, v]) => LABEL[k] && Math.abs(v) >= 0.05);
  if (!items.length) return '';
  return `<div class="cipovi">${items.map(([k, v]) => `<span class="cip ${chipTone(k, v)}">${LABEL[k]} <b>${signed(v)}</b></span>`).join('')}</div>`;
}
// Direction only: what an answer moves, without the exact amount.
export function hints(effects, later = 0) {
  return `<span class="nagovjestaj">${Object.entries(effects).map(([k, v]) => `<i class="${chipTone(k, v)}">${LABEL[k]} ${v > 0 ? '▲' : '▼'}</i>`).join('')}${later ? `<i class="kasnije ${later > 0 ? 'plus' : 'minus'}">Rast kasnije ${later > 0 ? '▲' : '▼'}</i>` : ''}</span>`;
}

// Party ratings are exact only for a while after a poll; otherwise a range that surely holds the true number.
export function rating(state, key = 'rejting') {
  if (knows(state, 'anketa')) return `${num(state[key], 1)} %`;
  const r = range(state, state[key], key);
  return `${r.od}–${r.do} %`;
}
export const button = (label, action, value = '', cls = 'glavni', disabled = false) => `<button type="button" class="gumb ${cls}" data-a="${action}" data-v="${esc(value)}" ${disabled ? 'disabled' : ''}>${label}</button>`;
export const footer = (html) => `<div class="podnozje">${html}</div>`;

function meter(label, value, percent, tone) {
  return `<div class="mjerac ${tone}"><span>${label}</span><b>${value}</b><i><u style="width:${Math.max(3, Math.min(100, percent))}%"></u></i></div>`;
}
const tone = (v, low = 28, high = 60) => (v < low ? 'los' : v > high ? 'dobar' : '');

// Slow national numbers under the four main meters.
function strip(state) {
  const cell = (label, value, bad) => `<span class="${bad ? 'los' : ''}">${label} <b>${value}</b></span>`;
  return `<button type="button" class="traka" data-a="europa" aria-label="BDP po stanovniku ${num(state.bdp, 1)}, ${rank(state)}. u EU-u. Deficit ${num(state.deficit, 1)} posto, dug ${num(state.dug, 1)} posto BDP-a. Otvori Hrvatska u Europi">${cell('BDP', num(state.bdp, 1))}${cell('Deficit', `${num(state.deficit, 1)} %`, state.deficit > 3.04)}${cell('Dug', `${num(state.dug, 1)} %`, state.dug > 60)}${cell('Ljudi', `${num(state.stanovnistvo.broj / 1000, 2)} mil.`)}</button>`;
}
// `leave`: the open question can go back to the hub. `line`: the strip of coming periods, on the hub only.
export function header(state, { leave = false, line = '' } = {}) {
  if (!['kampanja', 'vladanje', 'oporba'].includes(state.faza)) return '';
  let when;
  let meters;
  if (state.faza !== 'vladanje') {
    const diff = state.rejting - state.polazniRejting;
    const known = knows(state, 'anketa');
    when = state.faza === 'oporba' ? `${quarterName(state)} · oporba` : state.tjedan > 8 ? 'Sučeljavanje' : `Tjedan ${state.tjedan} od 8`;
    meters = meter('Rejting', rating(state), known ? state.rejting * 2 : range(state, state.rejting).od * 2 + 4, !known ? '' : diff < -1 ? 'los' : diff > 1 ? 'dobar' : '')
      + ['budzet', 'jedinstvo', 'imidz'].map((k) => meter(LABEL[k], num(state[k]), state[k], tone(state[k]))).join('');
  } else {
    const hands = parliamentHands(state);
    when = `${quarterName(state)} · ${clock(state)}/${QUARTERS}`;
    meters = meter('Sabor', hands, ((hands - 60) / 40) * 100, hands < 76 ? 'los' : hands > 80 ? 'dobar' : '')
      + ['javnost', 'proracun', 'bruxelles'].map((k) => meter(LABEL[k], num(state.vlada[k]), state.vlada[k], tone(state.vlada[k]))).join('')
      + meter('Jedinstvo', num(state.jedinstvo), state.jedinstvo, tone(state.jedinstvo));
  }
  return `<header class="vrh"><div class="vrh-red">${leave ? '<button type="button" class="stol-gumb" data-a="naStol">‹ Radni stol</button>' : ''}<div class="stanje-gumb"><strong>${esc(when[0].toUpperCase() + when.slice(1))}</strong><small>${esc(party(state).naziv)}</small></div><button type="button" class="izbornik-gumb" data-a="izbornik" aria-label="Izbornik"><i></i><i></i><i></i></button></div>${line}<div class="mjeraci ${state.faza}">${meters}</div>${state.faza !== 'kampanja' && !line ? strip(state) : ''}</header>`;
}

export const successors = (list) => (list || []).map((x) => `<p class="obavijest"><b>Iz Vlade odlazi:</b> ${esc(D.lik[x.stari].ime)}. <b>Dolazi:</b> ${esc(D.lik[x.novi].ime)}, ${D.lik[x.novi].spol === 'z' ? 'ministrica' : 'ministar'} ${esc(D.resori.titule[x.resor])}.</p>`).join('');
export function person(id, extra = '', job = D.lik[id].funkcija) {
  const c = D.lik[id];
  return `<div class="osoba">${portrait(id, 'mali')}<div><strong>${esc(c.ime)}</strong><small>${esc(job)}</small>${extra}</div></div>`;
}
export { portrait };
