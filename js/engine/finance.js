// Public finances under EU rules: deficit and debt as % of GDP and the excessive deficit procedure.
import { drawEvent } from './events.js';
import { D } from './data.js';
import { between, clamp, round1, round2 } from './rng.js';
import { mark, note } from './chronicle.js';
import { applyEffects } from './effects.js';

export function startFinance(state) {
  const f = D.financije;
  // Older saves: the budget indicator tells roughly how large the deficit already is.
  state.deficit = state.vlada ? round2(clamp(f.pocetak.deficit + (50 - state.vlada.proracun) * 0.03, 1, 5)) : f.pocetak.deficit;
  state.dug = f.pocetak.dug;
  state.fiskalno = { upozorenja: 0, postupak: null, izlazi: 0, povijest: [] };
}

// One quarter. The deficit drifts to a level set by the budget indicator;
// debt grows with the deficit and shrinks with economic growth.
export function closeFinance(state, growth) {
  const f = D.financije;
  const k = f.kretanje;
  const v = state.vlada;
  const target = k.cilj + (k.sredinaProracuna - v.proracun) * k.poBodu;
  const before = { deficit: state.deficit, dug: state.dug };
  state.deficit = round2(clamp(state.deficit + (target - state.deficit) * k.brzina + between(state, -k.slucajno, k.slucajno), -2, 9));
  const nominal = f.dug.nominalniRast + f.dug.poRastuBdpa * growth * 4;
  state.dug = round2(clamp(state.dug + state.deficit / 4 - (state.dug * nominal) / 400, 20, 150));
  state.fiskalno.povijest.push({ m: state.mandat, q: v.tromjesecje, d: round1(state.deficit), g: round1(state.dug) });
  return { deficit: round2(state.deficit - before.deficit), dug: round2(state.dug - before.dug) };
}
export const budgetDeficit = (plan) => round2(D.resori.resori.reduce((s, r) => s + plan[r.id], 0) * D.financije.proracun.rashod + plan.porezi * D.financije.proracun.porez);

const over = (state) => round1(state.deficit) > D.financije.granica;

// EU review: every summer, and every half a year once the procedure is open.
// Returns the id of the event to play, or null.
export function review(state) {
  const f = state.fiskalno;
  const q = state.vlada.tromjesecje;
  const event = (vrsta) => drawEvent(state, 'fiskalno', (e) => e.vrsta === vrsta);
  if (q % 2 === 0 || (state.mandat === 1 && q === 1)) return null;
  if (f.postupak) {
    const p = f.postupak;
    if (p.mandat === state.mandat && p.q === q) return null;
    if (!over(state)) { f.postupak = null; f.upozorenja = 0; f.izlazi++; note(state, 'europa', 'Zatvoren je postupak zbog prekomjernog deficita.'); applyEffects(state, D.financije.postupak.izlaz, { soften: false }); return event('izlaz'); }
    p.korak++;
    return p.korak >= D.financije.postupak.korakSankcije ? event('sankcija') : event('mjere');
  }
  if (q % 4 !== 1) return null;
  if (!over(state)) { f.upozorenja = 0; return null; }
  f.upozorenja++;
  if (f.upozorenja === 1) return event('upozorenje');
  mark(state, 'postupakUMandatu' + state.mandat);
  note(state, 'europa', 'Komisija je otvorila postupak zbog prekomjernog deficita.');
  f.postupak = { mandat: state.mandat, q, korak: 0 };
  return event('otvaranje');
}
// A letter from Brussels without an answer: the procedure moves on, or the next review opens it.
export function tighten(state) {
  const f = state.fiskalno;
  if (f.postupak) f.postupak.korak++; else f.upozorenja = Math.max(1, f.upozorenja);
}
// What an open procedure costs every quarter.
export function procedureCost(state) {
  const p = state.fiskalno.postupak;
  if (!p) return null;
  const c = D.financije.postupak;
  return p.korak >= c.korakSankcije ? { bruxelles: c.bruxelles, proracun: c.sankcijaProracun } : { bruxelles: c.bruxelles };
}
