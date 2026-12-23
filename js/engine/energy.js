// Political energy: one resource for everything the player does on their own initiative, in every phase.
// Also what the player knows for certain and what only as a range. Numbers in data/akcije.json.
import { D } from './data.js';
import { clamp, round1 } from './rng.js';

const R = () => D.akcije.energija;
export const freshEnergy = () => ({ ima: 0, faza: null, razdoblje: 0, prihod: [], hladi: {}, ucinjeno: [], zna: { anketa: 0, protivnik: 0 }, zalet: { svi: 0, lokalni: 0 }, zupanije: [], revizije: {}, lobi: 0 });

// Why the player has as much strength as they have. The first row is the base.
export function income(state) {
  const r = R();
  const out = [['Osnova', r.osnova[state.faza]]];
  const step = (name, v, [low, high]) => { if (v < low) out.push([name, -1]); else if (v >= high) out.push([name, 1]); };
  step('Jedinstvo stranke', state.jedinstvo, r.jedinstvo);
  if (state.faza === 'vladanje') step('Potpora javnosti', state.vlada.javnost, r.javnost);
  else step('Anketa', round1(state.rejting - state.polazniRejting), r.rejting);
  step('Imidž', state.imidz, r.imidz);
  if (r.teret[state.tezina]) out.push(['Težina igre', r.teret[state.tezina]]);
  const tired = state.faza === 'vladanje' ? r.umorNakon.filter((n) => state.niz * 16 + state.vlada.tromjesecje > n).length : 0;
  if (tired) out.push(['Umor od vlasti', -tired]);
  return out;
}
export const incomeTotal = (state) => clamp(income(state).reduce((s, [, n]) => s + n, 0), R().najmanje, R().najvise);
// What stays for the next period, at most three.
export const carried = (state) => Math.min(R().prenosi, state.energija.ima);

export function startPeriod(state) {
  const e = state.energija;
  const same = e.faza === state.faza;
  e.razdoblje++;
  e.prihod = income(state);
  const prenos = same ? carried(state) : 0;
  if (prenos) e.prihod.push(['Preneseno', prenos]);
  e.ima = prenos + incomeTotal(state);
  Object.assign(e, { faza: state.faza, ucinjeno: [], lobi: 0 });
}
export const can = (state, cost) => state.energija.ima >= (cost || 0);
export function spend(state, cost) { state.energija.ima -= cost || 0; }

// ---- What is known for certain --------------------------------------------
export const knows = (state, what) => state.energija.zna[what] >= state.energija.razdoblje;
export const reveal = (state, what) => { state.energija.zna[what] = state.energija.razdoblje + D.akcije.znanje - 1; };
// The true number is always inside, but not in the middle: the shift depends only on the period and the name.
export function range(state, value, key = 'rejting', at = state.energija.razdoblje) {
  const half = D.akcije.raspon.rejting;
  const h = [...`${key}${at}${state.mandat}`].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7);
  const mid = value + ((h % 7) - 3) / 2;
  const od = Math.max(0, Math.floor(mid - half));
  return { od: Math.min(od, Math.floor(value)), do: Math.max(od + 2 * half, Math.ceil(value)) };
}

// Older saves: the period that is running gets its energy, and the old strength of the opposition is gone.
export function upgradeEnergy(state) {
  if (state.energija) return;
  state.energija = freshEnergy();
  if (state.oporba) delete state.oporba.snaga;
  if (state.ekran?.vrsta === 'oporbaRad') { state.otvorena = null; state.ekran = { vrsta: 'pregled' }; }
  if (!['kampanja', 'vladanje', 'oporba'].includes(state.faza)) return;
  startPeriod(state);
  state.inbox = state.inbox.filter((x) => x.vrsta !== 'oporbaRad');
  for (const x of state.inbox) x.cijena = x.obavezno ? 0 : R().tema;
}
