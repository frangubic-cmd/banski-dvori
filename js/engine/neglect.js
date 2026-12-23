// What may wait and what happens when it waits too long. Rules by type stand in data/kategorije.json,
// default outcomes in data/zanemareno.json, exceptions in the events themselves (`zanemareno`).
import { D, partyInfo } from './data.js';
import { pick, rand, round1, round2 } from './rng.js';
import { applyEffects, changeRelation } from './effects.js';
import { level } from './difficulty.js';
import { answerEvent, buildEvent } from './events.js';
import * as A from './affairs.js';
import * as F from './followups.js';
import * as O from './opponent.js';
import { tighten } from './finance.js';
import { describe } from './inbox.js';

const eventOf = (item) => D.dogadjaj[item.ref.dog?.id || (item.vrsta === 'nastavak' ? item.ref.id : null)];
const typeOf = (state, item) => {
  const z = D.zanemareno.vrste;
  const sub = item.vrsta === 'nastavak' ? state.faza : item.ref.id;
  return z[`${item.vrsta}:${sub}`] || z[item.vrsta];
};
// Effects shown on the card and applied at the deadline. The opponent's move is simply left unanswered.
export function price(state, item) {
  if (item.vrsta === 'protivnik') return ignored(item)?.odmah || {};
  return scaled(state, eventOf(item)?.zanemareno?.ucinci || typeOf(state, item)?.ucinci || {});
}
// Silence costs less on easy and more on hard.
const FINE = ['bdp', 'migracije', 'radnici', 'natalitet'];
const scaled = (state, effects) => Object.fromEntries(Object.entries(effects).map(([k, v]) => [k, (FINE.includes(k) ? round2 : round1)(v * level(state).zanemarivanje)]));
const ignored = (item) => { const e = eventOf(item); return e?.inacice.vlada?.odgovori.find((a) => a.oznaka === 'zanemari'); };
export const growsWorse = (item) => Boolean(eventOf(item)?.zanemareno?.eskalacija);

// ---- The deadline ----------------------------------------------------------
// Called when a period closes. `all`: nothing is carried over, because the term or the campaign ends.
export function expire(state, all = false) {
  const out = [];
  for (const item of [...state.inbox]) {
    if (item.obavezno) continue;
    item.rok--;
    if (item.rok > 0 && !all) continue;
    out.push(neglect(state, item));
    state.inbox = state.inbox.filter((x) => x !== item);
  }
  return out;
}
function neglect(state, item) {
  const { naslov } = describe(state, item);
  const own = eventOf(item)?.zanemareno;
  const type = typeOf(state, item);
  const tekst = own?.tekst || pick(state, type.tekstovi);
  let promjene;
  if (item.vrsta === 'protivnik') promjene = leaveMove(state, item, type);
  else {
    promjene = apply(state, price(state, item), item.ref.dog?.partner);
  }
  if (item.vrsta === 'nastavak') F.closeFollowUp(state, item.ref.id);
  if (item.vrsta === 'oporbaRad') state.oporba.snaga = Math.min(D.oporba.snaga.najvise, state.oporba.snaga + 1);
  if (item.ref.roles?.saveznik) changeRelation(state, item.ref.roles.saveznik, -8);
  const dalje = own?.eskalacija ? escalate(state, own.eskalacija, naslov) : false;
  state.naslovnice = [...state.naslovnice, { naslov, odgovor: tekst, promjene, rng: state.rng }].slice(-4);
  return { izvor: naslov, tekst, promjene, dalje };
}
function apply(state, { snagaOporbe = 0, ...effects }, partner) {
  const promjene = applyEffects(state, effects, { partner, soften: false });
  if (snagaOporbe && state.faza === 'vladanje') { O.strength(state, snagaOporbe); promjene.snagaOporbe = snagaOporbe; }
  return promjene;
}
// The answer "ignore" that every move of the opponent already has.
function leaveMove(state, item, type) {
  const screen = state.ekran;
  const { dog } = item.ref;
  const index = eventOf(item).inacice.vlada.odgovori.findIndex((a) => a.oznaka === 'zanemari');
  state.ekran = buildEvent(state, dog.id, dog);
  answerEvent(state, index);
  const { promjene } = state.ekran;
  O.afterMoveAnswer(state, dog.id, index);
  state.ekran = screen;
  return { ...promjene, ...apply(state, scaled(state, type.ucinci)) };
}

// ---- Escalation ------------------------------------------------------------
// What was ignored may come back as something that cannot be ignored.
function escalate(state, e, naslov) {
  if (rand(state) >= e.sansa) return false;
  if (e.vrsta === 'postupak') { tighten(state); return true; }
  if (e.vrsta === 'afera') return A.startAffair(state);
  if (e.vrsta === 'ultimatum' && !O.shakiest(state)) return false;
  if (e.id && state.eskalacije.some((x) => x.id === e.id)) return false;
  state.eskalacije.push({ vrsta: e.vrsta, id: e.id, faza: state.faza, izvor: naslov });
  return true;
}
const KIND = { vladanje: 'kriza', oporba: 'oporba', kampanja: 'kampanja' };
// Steps for the period that begins. An ultimatum and a protest come at once, the rest are required items.
export function escalations(state) {
  const list = state.eskalacije.filter((x) => x.faza === state.faza);
  state.eskalacije = [];
  return list.map((x) => {
    if (x.vrsta === 'ultimatum') {
      const partner = O.shakiest(state);
      if (!partner) return null;
      const p = state.vlada.partneri[partner];
      p.zadnjiUltimatum = state.vlada.tromjesecje;
      return { k: 'prekid', special: { id: 'x-partner', partner, roles: { partner: p.lik }, tokens: { partnerIme: partyInfo(partner).naziv } } };
    }
    if (x.vrsta === 'prosvjed') { state.vlada.zadnje.prosvjed = state.vlada.tromjesecje; return { k: 'prekid', special: { id: 'x-prosvjed' } }; }
    if (x.vrsta === 'fondovi') return { k: 'posebni', id: 'x-fondovi' };
    state.odigrano = [...state.odigrano.filter((id) => id !== x.id), x.id];
    return { k: 'eskalacija', dog: { id: x.id, kind: KIND[state.faza], podsjetnik: `Ostalo je bez odgovora: “${x.izvor}”.` } };
  }).filter(Boolean);
}
