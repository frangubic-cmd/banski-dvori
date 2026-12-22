import { D } from './data.js';
import { clamp, round1, round2 } from './rng.js';
import { changePopulation } from './population.js';
import { level } from './difficulty.js';
import { running } from './time.js';
import { party, roleHolder } from './text.js';

export const CAMPAIGN = ['rejting', 'budzet', 'jedinstvo', 'imidz', 'protivnik'];
export const GOVERNING = ['sabor', 'javnost', 'proracun', 'bruxelles', 'jedinstvo'];

export function changeRelation(state, id, delta) {
  if (id === party(state).lider) return;
  state.odnosi[id] = clamp((state.odnosi[id] || 0) + delta, -100, 100);
}

// Applies a set of effects and returns what really changed, for the UI.
export function applyEffects(state, effects, { partner = null, soften = true } = {}) {
  const shown = {};
  for (const [key, raw] of Object.entries(effects || {})) {
    let value = raw;
    if (key === 'rejting') {
      if (soften) value = mediaFactor(state, value);
      state.rejting = round1(clamp(state.rejting + value, 2, 60));
    } else if (key === 'protivnik') {
      state.protivnik = round1(clamp(state.protivnik + value, 5, 60));
    } else if (key === 'sabor') {
      if (state.faza === 'vladanje') {
        for (const id of Object.keys(state.vlada.partneri)) bumpPartner(state, id, value);
      } else if (state.pregovori) state.pregovori.dojam += value;
    } else if (key === 'partner') {
      if (partner) bumpPartner(state, partner, value);
    } else if (key === 'budzet' || key === 'jedinstvo' || key === 'imidz') {
      state[key] = clamp(round1(state[key] + value));
    } else if (key === 'kampanja') {
      if (state.utrka) state.utrka.zalet += value;
    } else if (key === 'delegati') {
      state.delegati = clamp(Math.round(state.delegati + value), 0, 1000);
    } else if (key === 'predsjednik') {
      changeRelation(state, state.predsjednik.lik, value);
    } else if (['migracije', 'radnici', 'natalitet'].includes(key)) {
      changePopulation(state, key, value);
    } else if (key === 'deficit') {
      state.deficit = round2(clamp(state.deficit + value, -2, 9));
    } else if (key === 'bdp') {
      // National index, EU27 = 100. Small steps, so it keeps two decimals.
      state.bdp = round2(clamp(state.bdp + value, 30, 250));
    } else if (state.vlada) {
      // The higher an indicator already is, the harder it is to push it further.
      const now = state.vlada[key];
      if (value > 0 && now > 62) value = round1(value * Math.max(0.2, 1 - (now - 62) / 40));
      state.vlada[key] = clamp(round1(now + value));
    }
    shown[key] = (['bdp', 'deficit', 'natalitet'].includes(key) ? round2 : round1)((shown[key] || 0) + value);
  }
  return shown;
}

// Good media image amplifies gains, bad image amplifies losses.
function mediaFactor(state, value) {
  let f = 1;
  if (state.imidz < 35) f = value > 0 ? 0.75 : 1.25;
  else if (state.imidz > 65) f = value > 0 ? 1.15 : 0.85;
  if (state.ton === 'smiren') f *= value > 0 ? 0.92 : 0.8;
  return round1(value * f * 10) / 10;
}

export function bumpPartner(state, id, delta) {
  const p = state.vlada.partneri[id];
  if (p && delta < 0) delta *= level(state).partneri;
  if (p) p.zadovoljstvo = clamp(round1(p.zadovoljstvo + delta));
}

// Delayed effects wait in state.odgode. "pobjeda" ones start only in government.
export function scheduleDelayed(state, delayed, source) {
  if (!delayed) return;
  const item = { ucinci: delayed.ucinci, tekst: delayed.tekst, izvor: source };
  if (delayed.uvjet === 'pobjeda') state.odgode.push({ ...item, faza: 'vladanje', kad: delayed.nakon, pobjeda: true });
  else state.odgode.push({ ...item, faza: state.faza, kad: clock(state) + delayed.nakon });
}
export const clock = (state) => (running(state) ? state.vlada.tromjesecje : state.tjedan);

export function takeDueDelayed(state, now = clock(state)) {
  const due = state.odgode.filter((o) => o.faza === state.faza && o.kad <= now);
  state.odgode = state.odgode.filter((o) => !due.includes(o));
  return due.map((o) => ({ ...o, promjene: applyEffects(state, o.ucinci, { soften: false }) }));
}

export const parliamentHands = (state) => {
  const v = state.vlada;
  const partners = Object.values(v.partneri).reduce((s, p) => s + p.mandati, 0);
  const rebels = state.jedinstvo < 30 ? Math.ceil((30 - state.jedinstvo) / 10) : 0;
  return v.vlastiti + partners + v.potpora - rebels;
};
export const relationOf = (state, role) => state.odnosi[roleHolder(state, role)] || 0;
export const characterName = (id) => D.lik[id]?.ime || id;
