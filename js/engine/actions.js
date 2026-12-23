// The player's own moves. Each has a category, a cost in energy, a rest, conditions, effects and texts:
// data/akcije.json. The moves of the opposition keep their rules in opposition.js.
import { D, partyInfo } from './data.js';
import { pick, rand } from './rng.js';
import { applyEffects, bumpPartner, changeRelation } from './effects.js';
import { byDifficulty } from './difficulty.js';
import { party } from './text.js';
import { traits } from './cabinet.js';
import { canReplace } from './government.js';
import { dueElections } from './midterm.js';
import { countyIndex } from './local.js';
import { availableLaws } from './laws.js';
import { clock } from './effects.js';
import * as C from './campaign.js';
import * as E from './energy.js';
import * as X from './opposition.js';
import * as O from './opponent.js';

// A move as it is in the present phase.
const at = (state, a) => (a[state.faza] ? { ...a, ...a[state.faza] } : a);
export const action = (state, id) => { const a = D.akcije.akcije.find((x) => x.id === id); return a && at(state, a); };
export const actionsOf = (state, kategorija = null) => D.akcije.akcije.filter((a) => a.kategorija[state.faza] && (!kategorija || a.kategorija[state.faza] === kategorija)).map((a) => at(state, a));
export const effectsOf = (state, a) => (a.oporbeni ? X.preview(a.oporbeni) : a.ucinci || {});

// Elections that come in the next few quarters.
export function ahead(state, vrsta = null) {
  const n = D.akcije.zaletIzbora.prije;
  for (let i = 0; i <= n; i++) {
    const q = state.vlada.tromjesecje + i;
    if (q > 16) return false;
    const list = dueElections({ ...state, vlada: { ...state.vlada, tromjesecje: q } });
    if (vrsta ? list.includes(vrsta) : list.length) return true;
  }
  return false;
}
const COUNTY = (state) => Object.keys(D.karta.zupanije).map((k) => [k, k === 'GZ' ? 'Grad Zagreb' : D.lokalno[countyIndex(k)].n]);
const TARGETS = {
  partner: (state) => Object.keys(state.vlada.partneri).map((id) => [id, partyInfo(id).naziv]),
  partnerVlade: (state) => Object.keys(state.oporba.partneri).map((id) => [id, partyInfo(id).naziv]),
  resor: (state) => Object.keys(D.resori.ministarstva).filter((r) => canReplace(state, r)).map((r) => [r, `Ministarstvo ${D.resori.titule[r]}`]),
  tema: () => D.teme.teme.map((t) => [t.id, t.naziv]),
  zupanija: COUNTY,
  jedinica: () => D.jedinice.map((j, i) => [String(i), `${j.broj}. ${j.kratko}`]),
};
export const targets = (state, a) => (a.meta ? TARGETS[a.meta](state) : null);

// The target offered first, so that a move takes one tap. The player may always choose another.
const FIRST = {
  partner: (state) => (k) => state.vlada.partneri[k].zadovoljstvo,
  partnerVlade: (state) => (k) => state.oporba.partneri[k].zadovoljstvo,
  resor: (state) => (r) => ((state.energija.revizije[r] || 0) > state.energija.razdoblje ? 9 : 0) - { nizak: 0, srednji: 1, visok: 2 }[traits(state, state.kabinet[r], r).rizik],
  tema: (state) => (id) => -party(state).afinitet[id],
  zupanija: (state) => (k) => state.energija.zupanije.indexOf(k),
  jedinica: (state, a) => (i) => state.teren[i][a.id === 'dolazak' ? 'posjeti' : 'novac'] * 20 + (C.defaultTerrain(state).some((x, n) => n === Number(i) && x.posjet) ? 0 : 1),
};
export function suggested(state, a) {
  const list = targets(state, a);
  if (!list?.length) return null;
  const rank = FIRST[a.meta](state, a);
  return [...list].sort((x, y) => rank(x[0]) - rank(y[0]))[0];
}

const CONDITIONS = {
  zakon: (state) => (state.inbox.some((x) => x.vrsta === 'zakon') ? '' : 'Nijedan zakon ne čeka glasanje.'),
  izbori: (state) => (ahead(state) ? '' : 'Prvi izbori još su daleko.'),
  lokalni: (state) => (ahead(state, 'lokalni') ? '' : 'Lokalni izbori još su daleko.'),
};
const rest = (state, a) => Math.max(0, (state.energija.hladi[a.skupina || a.id] || 0) - state.energija.razdoblje);
// Why a move cannot be made now, or an empty string.
export function blocked(state, id) {
  const a = action(state, id);
  if (!a?.kategorija[state.faza]) return 'Ovaj potez sada nije moguć.';
  if (state.oporba?.pad) return 'Vlada je pala. Sad se čeka tvoja odluka.';
  const wait = rest(state, a);
  if (wait) return `Opet moguće za ${wait} ${state.faza === 'kampanja' ? (wait === 1 ? 'tjedan' : 'tjedna') : wait === 1 ? 'tromjesečje' : wait < 5 ? 'tromjesečja' : 'tromjesečja'}.`;
  const why = (a.uvjet && CONDITIONS[a.uvjet](state)) || (a.prljavo && C.dirtyBlocked(state, a.prljavo)) || (a.oporbeni && X.blocked(state, a.oporbeni)) || special(state, a);
  if (why) return why;
  if (a.meta && !targets(state, a).length) return 'Nema s kim ni gdje.';
  if (-(a.ucinci?.budzet || 0) > state.budzet) return 'Nema dovoljno novca.';
  if (!E.can(state, a.cijena)) return 'Nema dovoljno energije.';
  return '';
}
function special(state, a) {
  if (a.ekran === 'kabinet' && state.vlada.rekonstrukcija === state.vlada.tromjesecje) return 'Ministar je ovog tromjesečja već zamijenjen.';
  if (a.ekran === 'zakoni' && !availableLaws(state).length) return 'Svi zakoni s popisa već su izglasani.';
  if (['zakoni', 'reforme'].includes(a.ekran) && state.zakon && state.inbox.some((x) => x.vrsta === 'zakon')) return 'Jedan zakon već čeka glasanje.';
  if (a.id === 'dolazak' && state.energija.ucinjeno.filter((x) => x.id === 'dolazak').length >= 2) return 'Dva mjesta u tjednu, toliko lider stigne.';
  if (a.id === 'oglasavanje' && state.energija.ucinjeno.filter((x) => x.id === 'oglasavanje').length >= 2) return 'Tiskara ovaj tjedan ne može više.';
  return '';
}

// Energy leaves and the rest begins. Moves with a screen of their own call this when the choice is made.
export function pay(state, id) {
  const a = action(state, id);
  E.spend(state, a.cijena);
  if (a.hladenje) state.energija.hladi[a.skupina || a.id] = state.energija.razdoblje + a.hladenje;
  return a.cijena;
}
export function refund(state, id, cost) {
  const a = action(state, id);
  E.spend(state, -cost);
  delete state.energija.hladi[a.skupina || a.id];
}
export function log(state, id, entry) {
  const a = action(state, id);
  const x = { id, kategorija: a.kategorija[state.faza], naziv: a.oporbeni ? X.move(a.oporbeni).naziv : a.naziv, uspjeh: true, promjene: {}, cijena: a.cijena, ...entry };
  state.energija.ucinjeno.push(x);
  if (state.faza === 'kampanja') (state.sazetak ??= []).push({ tekst: x.naziv, promjene: x.promjene });
  if (Object.keys(x.promjene).length) state.naslovnice = [...state.naslovnice, { naslov: x.naziv, odgovor: x.tekst, promjene: x.promjene, rng: state.rng }].slice(-4);
  return x;
}

// Makes a move. Returns what happened, or null when it cannot be made.
export function perform(state, id, cilj = null) {
  const a = action(state, id);
  if (!a || a.ekran || blocked(state, id)) return null;
  const list = targets(state, a);
  if (list && !list.some(([k]) => k === cilj)) return null;
  pay(state, id);
  if (a.oporbeni) return log(state, id, X.makeMove(state, a.oporbeni, cilj));
  const uspjeh = !a.rizik || rand(state) >= a.rizik;
  const tekst = pick(state, uspjeh ? a.uspjehTekst : a.neuspjehTekst);
  const promjene = a.prljavo ? C.playDirty(state, a.prljavo) : effects(state, a, uspjeh, cilj);
  if (uspjeh) after(state, a, cilj);
  return log(state, id, { uspjeh, tekst, promjene, cilj: list ? list.find(([k]) => k === cilj)[1] : null });
}
function effects(state, a, uspjeh, cilj) {
  let { snagaOporbe = 0, partner, ...e } = uspjeh ? a.ucinci : a.neuspjeh;
  if (uspjeh && a.meta === 'jedinica') e = { ...e, rejting: C.districtGain(state, Number(cilj), a.id === 'dolazak', e.rejting) };
  // A topic of the party's own sounds better than a borrowed one.
  if (uspjeh && a.meta === 'tema') for (const k of ['javnost', 'rejting']) if (e[k]) e = { ...e, [k]: Math.round(e[k] * (0.6 + 0.2 * party(state).afinitet[cilj]) * 10) / 10 };
  const promjene = applyEffects(state, byDifficulty(state, e), { soften: false });
  if (partner) { bumpPartner(state, cilj, partner); promjene.partner = partner; }
  if (snagaOporbe && state.suprotna && state.faza === 'vladanje') { O.strength(state, snagaOporbe); promjene.snagaOporbe = snagaOporbe; }
  return promjene;
}
// What a move leaves behind besides its effects.
function after(state, a, cilj) {
  const e = state.energija;
  for (const what of a.otkriva || []) E.reveal(state, what);
  if (a.otkriva?.includes('protivnik')) O.peek(state);
  if (a.zalet) e.zalet.svi = Math.min(D.akcije.zaletIzbora.najvise, e.zalet.svi + a.zalet);
  if (a.zaletLokalni) e.zalet.lokalni = a.zaletLokalni;
  if (a.meta === 'zupanija') e.zupanije = [...e.zupanije.filter((k) => k !== cilj), cilj].slice(-4);
  if (a.id === 'lobiranje') e.lobi = D.akcije.lobi;
  if (a.id === 'revizija') { const r = D.akcije.revizija; e.revizije[cilj] = e.razdoblje + r.traje; changeRelation(state, state.kabinet[cilj], r.odnos); }
  if (a.kasnije) state.odgode.push({ ucinci: a.kasnije.ucinci, tekst: a.kasnije.tekst, izvor: a.naziv, faza: state.faza, kad: clock(state) + a.kasnije.nakon });
}
