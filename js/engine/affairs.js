// Affairs that run over several quarters. The accused are always invented officials,
// a minister can only feel the political pressure.
import { absolute } from './time.js';
import { D, partyInfo } from './data.js';
import { note } from './chronicle.js';
import { rand } from './rng.js';
import { traits } from './cabinet.js';
import { canReplace, leaveCabinet } from './government.js';
import { remember } from './opponent.js';
import { openEvent } from './events.js';

const WEIGHT = { nizak: 1, srednji: 2.5, visok: 5 };
const now = absolute;
const chapter = (id, n) => D.afere.find((e) => e.afera === id && e.poglavlje === n);
const ministry = (id) => D.resori.afere[id].resor;

// Called at the start of a quarter. Returns true when a chapter should be played.
export function affairDue(state) {
  const a = state.afere;
  if (a.sada) return true;
  if (now(state) - a.zadnja < 4 || now(state) < 3) return false;
  return draw(state, (total, n) => 0.12 + 0.07 * (total / n));
}
// A small scandal nobody answered grows into an affair.
export const startAffair = (state) => !state.afere.sada && draw(state, () => 1);
function draw(state, chance) {
  const a = state.afere;
  const ids = Object.keys(D.resori.afere);
  let free = ids.filter((id) => !a.bile.includes(id));
  if (!free.length) { a.bile = []; free = ids; }
  const checked = (id) => ((state.energija.revizije[ministry(id)] || 0) > state.energija.razdoblje ? D.akcije.revizija.rizik : 1); // an audit was there
  const weight = (id) => checked(id) * WEIGHT[traits(state, state.kabinet[ministry(id)], ministry(id)).rizik];
  const total = free.reduce((s, id) => s + weight(id), 0);
  // Risky cabinets meet an affair about twice as often as careful ones.
  if (rand(state) > chance(total, free.length)) return false;
  let x = rand(state) * total;
  const id = free.find((f) => (x -= weight(f)) <= 0) || free[0];
  a.bile.push(id);
  a.sada = { id, poglavlje: 1, smjena: false, istraga: 0, obrana: 0 };
  return true;
}

export function drawChapter(state) {
  const a = state.afere.sada;
  if (!a.ishod && a.poglavlje === 4) {
    a.ishod = rand(state) < 0.55 + 0.1 * a.istraga ? 'osudjen' : 'osloboden';
  }
  return { id: chapter(a.id, a.poglavlje).id, kind: 'afera', variant: a.poglavlje === 4 ? a.ishod : 'vlada' };
}
export function openAffair(state, dog) {
  const a = state.afere.sada;
  const e = D.dogadjaj[dog.id];
  openEvent(state, e.id, dog);
  state.ekran.afera = { naziv: D.resori.afere[a.id].naziv, poglavlje: a.poglavlje };
  // An early dismissal or an inquiry makes later chapters cheaper.
  if (a.poglavlje > 1 && (a.smjena || a.istraga)) for (const o of state.ekran.odgovori) {
    if (o.odmah.javnost < 0) o.odmah = { ...o.odmah, javnost: Math.round(o.odmah.javnost * 7) / 10 };
  }
  // A nervous partner wants heads to roll.
  const upset = Object.entries(state.vlada.partneri).sort((x, y) => x[1].zadovoljstvo - y[1].zadovoljstvo)[0];
  if (upset && !a.smjena && a.poglavlje < 4) {
    state.ekran.situacija += ` Partneri (${partyInfo(upset[0]).naziv}) traže smjenu i ne žele čekati.`;
    state.ekran.partner = upset[0];
    state.ekran.odgovori.forEach((o, i) => { const tag = e.inacice.vlada.odgovori[i].oznaka; o.odmah = { ...o.odmah, partner: ['smjena', 'ministar'].includes(tag) ? 4 : -4 }; });
  }
}

// Remembers the choice and returns ministers who left because of it.
export function afterAffairAnswer(state, id, index) {
  const a = state.afere.sada;
  const e = D.dogadjaj[id];
  const tag = (e.inacice[a.ishod] || e.inacice.vlada).odgovori[index].oznaka;
  if (tag === 'smjena') a.smjena = true;
  if (tag === 'istraga') a.istraga++;
  if (tag === 'obrana') a.obrana++;
  let left = [];
  const r = ministry(a.id);
  if (tag === 'ministar') { a.smjena = true; if (canReplace(state, r)) left = leaveCabinet(state, [r]); }
  if (a.poglavlje === 4) note(state, 'afera', `Presuda u aferi “${D.resori.afere[a.id].naziv}”: ${a.ishod === 'osudjen' ? 'osuda' : 'oslobađajuća presuda'}.`);
  a.poglavlje++;
  if (a.poglavlje > 4) {
    state.afere.sve.push({ id: a.id, ishod: a.ishod, mandat: state.mandat, q: state.vlada.tromjesecje });
    state.afere.zadnja = now(state);
    if (a.ishod === 'osudjen') remember(state, 'afera', `afera “${D.resori.afere[a.id].naziv}”, s presudom`);
    state.afere.sada = null;
  }
  return left;
}
