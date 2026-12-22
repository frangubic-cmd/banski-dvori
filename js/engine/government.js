import { D, partyInfo } from './data.js';
import { between, clamp, rand, round1 } from './rng.js';
import { party, roleHolder } from './text.js';
import { closeCabinet, eligible } from './cabinet.js';
import { closeEconomy } from './europe.js';
import { budgetDeficit, closeFinance, procedureCost } from './finance.js';
import { closePopulation } from './population.js';
import { closeDelegates } from './leadership.js';
import { level } from './difficulty.js';
import { note } from './chronicle.js';
import { before } from './time.js';
import { applyEffects, scheduleDelayed, bumpPartner, changeRelation, parliamentHands } from './effects.js';

export const QUARTERS = 16;
const SEASONS = ['proljeće', 'ljeto', 'jesen', 'zima'];
export function quarterName(state, q = state.vlada.tromjesecje) {
  const season = q % 4; // quarter 1 is the summer right after a spring election
  const year = 2028 + Math.floor((before(state) + q + 1) / 4) - (season === 3 ? 1 : 0);
  return season === 3 ? `zima ${year}./${year + 1}.` : `${SEASONS[season]} ${year}.`;
}

export function startGovernment(state, gov) {
  const old = state.vlada;
  state.faza = 'vladanje';
  state.vlada = {
    tromjesecje: gov.od || 0, vlastiti: gov.own, partneri: gov.partners, potpora: gov.support,
    javnost: old && !old.tudja ? clamp(old.javnost * 0.4 + 32) : 52,
    proracun: old ? clamp(old.proracun * 0.7 + 16) : 54,
    bruxelles: old ? clamp(old.bruxelles * 0.7 + 17) : 58,
    zadnje: {}, povijest: [], rekonstrukcija: 0, resoriPartnera: gov.fromPartners || {}, smjene: 0,
  };
  for (const k of ['javnost', 'proracun', 'bruxelles']) state.vlada[k] = clamp(round1(state.vlada[k] + level(state).vlast));
  state.kabinet = gov.cabinet;
  leaveCabinet(state, Object.keys(gov.cabinet).filter((r) => gov.cabinet[r] === state.predsjednik.lik));
  state.premijer = gov.premier;
  state.naVlasti = true;
  const total = {};
  for (const c of gov.costs) {
    // Coalition costs count at 60 %: part of the price is paid only in words.
    const softened = Object.fromEntries(Object.entries(c.ucinci).map(([k, v]) => [k, round1(v * 0.6)]));
    for (const [k, v] of Object.entries(applyEffects(state, softened, { soften: false }))) total[k] = round1((total[k] || 0) + v);
  }
  applyEffects(state, { jedinstvo: state.jedinstvoPregovora || 0 });
  delete state.jedinstvoPregovora;
  // Winning office keeps the party together at first, so nobody falls before the first sitting.
  state.jedinstvo = Math.max(32, state.jedinstvo);
  return total;
}

const partnerIds = (state) => Object.keys(state.vlada.partneri);

// Quarterly drift: power wears down, and weak indicators hurt each other.
export function closeQuarter(state) {
  const v = state.vlada;
  const notes = [];
  const add = (tekst, effects) => notes.push({ tekst, promjene: applyEffects(state, effects, { soften: false }) });
  const wear = -round1(between(state, 2.2, 4) + state.niz * 1.2 + Math.max(0, v.javnost - 55) * 0.05);
  add('Trošenje na vlasti', { javnost: wear, sabor: -round1(between(state, 1.4, 3.2) + state.niz * 0.5) });
  if (v.javnost < 25) add('Ulica je nezadovoljna, partneri nervozni', { sabor: -4 });
  if (v.javnost > 65) add('Visok rejting smiruje partnere', { sabor: 2 });
  if (v.bruxelles < 25) add('Zaustavljeni EU fondovi', { proracun: -4 });
  if (v.bruxelles > 65) add('Uredne isplate iz EU fondova', { proracun: 1.5 });
  if (v.proracun < 20) add('Kasne isplate iz državne riznice', { javnost: -2, bruxelles: -2 });
  else if (v.proracun < 45) add('Rast poreznih prihoda', { proracun: 1.5 });
  if (v.javnost < 40) add('Oporavak nakon loših vijesti', { javnost: 1 });
  if (state.jedinstvo < 50) add('Stranka se sabire oko vlasti', { jedinstvo: 1 });
  for (const id of partnerIds(state)) {
    const p = v.partneri[id];
    if (p.zadovoljstvo > 70) p.zadovoljstvo = round1(p.zadovoljstvo - 1.5);
  }
  notes.push({ tekst: `Delegati uz suparnika: ${D.lik[party(state).rival].ime}`, promjene: closeDelegates(state) });
  notes.push(...closeCabinet(state, Object.keys(state.kabinet).filter((r) => canReplace(state, r))));
  const before = state.bdp;
  notes.push({ tekst: 'Gospodarstvo (EU = 100)', promjene: closeEconomy(state) });
  const cost = procedureCost(state);
  if (cost) add('Postupak zbog prekomjernog deficita', cost);
  notes.push(...closePopulation(state));
  notes.push({ tekst: 'Javne financije (% BDP-a)', promjene: closeFinance(state, state.bdp - before) });
  v.povijest.push({ q: v.tromjesecje, javnost: v.javnost, proracun: v.proracun, bruxelles: v.bruxelles, ruke: parliamentHands(state) });
  state.brojac.tromjesecja++;
  return notes;
}

// Partners under 18 leave the majority for good.
export function leavingPartners(state) {
  const gone = partnerIds(state).filter((id) => state.vlada.partneri[id].zadovoljstvo < 18);
  for (const id of gone) delete state.vlada.partneri[id];
  return gone.map((id) => partyInfo(id).naziv);
}

// Picks a special event forced by the current situation, or null.
export function pendingSpecial(state) {
  const v = state.vlada;
  const q = v.tromjesecje;
  const ready = (key, wait) => q - (v.zadnje[key] ?? -99) >= wait;
  const mark = (key) => { v.zadnje[key] = q; };
  if (parliamentHands(state) < 76) return { id: 'x-nepovjerenje' };
  if (state.jedinstvo < 22 && ready('puc', 5)) { mark('puc'); return { id: 'x-puc' }; }
  const upset = partnerIds(state).filter((id) => v.partneri[id].zadovoljstvo < 32 && q - v.partneri[id].zadnjiUltimatum >= 3)
    .sort((a, b) => v.partneri[a].zadovoljstvo - v.partneri[b].zadovoljstvo)[0];
  if (upset && ready('partner', 1)) {
    mark('partner'); v.partneri[upset].zadnjiUltimatum = q;
    return { id: 'x-partner', partner: upset, roles: { partner: v.partneri[upset].lik }, tokens: { partnerIme: partyInfo(upset).naziv } };
  }
  if (v.javnost < 24 && ready('prosvjed', 4)) { mark('prosvjed'); return { id: 'x-prosvjed' }; }
  if (v.proracun < 18 && ready('manjak', 4)) { mark('manjak'); return { id: 'x-manjak' }; }
  if (v.bruxelles < 24 && ready('fondovi', 5)) { mark('fondovi'); return { id: 'x-fondovi' }; }
  const people = [...new Set([...Object.values(state.kabinet), roleHolder(state, 'klub'), roleHolder(state, 'savjetnik')])];
  const ministers = [...new Set(Object.keys(state.kabinet).filter((r) => canReplace(state, r)).map((r) => state.kabinet[r]))];
  const angry = ministers.find((id) => (state.odnosi[id] || 0) <= -16 && id !== party(state).rival);
  if (angry && ready('ministar', 3)) { mark('ministar'); return { id: 'x-ministar', roles: { nezadovoljnik: angry } }; }
  const friend = people.find((id) => (state.odnosi[id] || 0) >= 16);
  if (friend && ready('saveznik', 9)) { mark('saveznik'); return { id: 'x-saveznik', roles: { saveznik: friend } }; }
  return null;
}

// Vote of no confidence: missing hands can still be found one by one.
export function confidenceVote(state) {
  const v = state.vlada;
  const missing = 76 - parliamentHands(state);
  if (missing <= 0) return { prosla: true, ruke: parliamentHands(state), nadeno: 0 };
  const chance = clamp(0.22 + v.javnost / 160 + state.jedinstvo / 500, 0.2, 0.8);
  const tries = Math.min(8, missing + 3);
  let found = 0;
  for (let i = 0; i < tries && found < missing; i++) if (rand(state) < chance) found++;
  const hands = parliamentHands(state) + found;
  const ok = hands >= 76;
  if (ok) v.potpora += found;
  return { prosla: ok, ruke: hands, nadeno: found };
}

export const BUDGET_STEP = 2.2;
export function budgetEffects(state, plan) {
  const spend = D.resori.resori.reduce((s, r) => s + plan[r.id], 0);
  let mood = 0;
  for (const r of D.resori.resori) mood += plan[r.id] > 0 ? 1.3 : plan[r.id] < 0 ? -1.8 : 0;
  const tax = plan.porezi;
  const effects = { proracun: round1(1 - spend * BUDGET_STEP + tax * 5), javnost: round1(mood - tax * 4.5) };
  const overspend = Math.max(0, spend - tax * 2);
  effects.deficit = budgetDeficit(plan);
  effects.bruxelles = spend <= 0 ? 1.5 : overspend > 3 ? -3 : 0;
  const partneri = {};
  for (const id of partnerIds(state)) {
    let d = 0;
    for (const r of D.resori.resori) if (r.partneri.includes(id)) d += plan[r.id] * 5;
    if (D.resori.porezi.partneriZaNize.includes(id)) d -= tax * 5;
    partneri[id] = clamp(d, -10, 10);
  }
  return { ucinci: effects, partneri };
}

// Schools, science and infrastructure pay off years later; higher taxes slow growth.
export function budgetGrowth(plan) {
  return [...D.resori.resori, { id: 'porezi', ...D.resori.porezi }].filter((r) => r.rast && plan[r.id])
    .map((r) => ({ uvjet: null, nakon: r.rast.nakon, ucinci: { bdp: r.rast.bdp * plan[r.id] }, tekst: r.rast.tekst[plan[r.id]] }));
}

// Votes for the budget: a partner supports it with satisfaction 30 or more.
export function budgetVotes(state, plan) {
  const v = state.vlada;
  const { partneri } = budgetEffects(state, plan);
  const protiv = partnerIds(state).filter((id) => v.partneri[id].zadovoljstvo + partneri[id] < 30);
  const minus = protiv.reduce((s, id) => s + v.partneri[id].mandati, 0);
  return { za: parliamentHands(state) - minus, protiv: protiv.map((id) => partyInfo(id).naziv) };
}

export function passBudget(state, plan) {
  const { ucinci, partneri } = budgetEffects(state, plan);
  const changes = applyEffects(state, ucinci, { soften: false });
  for (const [id, d] of Object.entries(partneri)) bumpPartner(state, id, d);
  for (const g of budgetGrowth(plan)) scheduleDelayed(state, g, 'Državni proračun');
  return changes;
}

// Reshuffle: one minister per quarter, only from the player's own quota.
export function canReplace(state, resor) {
  const id = state.kabinet[resor];
  const promised = state.vlada.resoriPartnera;
  if (promised) return !(promised[resor] && state.vlada.partneri[promised[resor]]);
  return !partnerIds(state).some((p) => state.vlada.partneri[p].lik === id || partyInfo(p).kadar?.includes(id));
}
// Party people and non-party experts who hold no office. Experts for this ministry
// come first, people dismissed earlier come last, so the list never runs dry.
export function replacements(state, resor) {
  const p = party(state);
  const busy = new Set([...Object.values(state.kabinet), p.lider, p.rival, state.predsjednik.lik, ...Object.values(p.osoblje)]);
  const fired = state.smijenjeni || [];
  const free = eligible(state, resor).filter((id) => !busy.has(id));
  return [...free.filter((id) => !fired.includes(id)), ...free.filter((id) => fired.includes(id))].slice(0, 8).map((id) => D.lik[id]);
}
function appoint(state, resor, newId) {
  state.smijenjeni = [...(state.smijenjeni || []).filter((id) => id !== newId), state.kabinet[resor]];
  note(state, 'koalicija', `${D.resori.ministarstva[resor]}: ${D.lik[state.kabinet[resor]].ime} odlazi, dolazi ${D.lik[newId].ime}.`);
  state.kabinet[resor] = newId;
  state.vlada.smjene = (state.vlada.smjene || 0) + 1;
}
// Ministers who leave because of an answer in an event. Returns their successors.
// A chosen person takes over a ministry, without the usual fight about a reshuffle.
export function putInCabinet(state, resor, novi) {
  const stari = state.kabinet[resor];
  appoint(state, resor, novi);
  return [{ resor, stari, novi }];
}
export function leaveCabinet(state, resori) {
  return resori.map((resor) => {
    const stari = state.kabinet[resor];
    const novi = replacements(state, resor)[0].id;
    appoint(state, resor, novi);
    return { resor, stari, novi };
  });
}
export function ministriesOf(state, id) {
  return Object.keys(state.kabinet).filter((r) => state.kabinet[r] === id && canReplace(state, r));
}
// The player's ministers with the worst relation; the party rival is never picked.
export function weakestMinistries(state, n) {
  const mood = (r) => state.odnosi[state.kabinet[r]] || 0;
  return Object.keys(state.kabinet).filter((r) => canReplace(state, r) && state.kabinet[r] !== party(state).rival)
    .sort((a, b) => mood(a) - mood(b)).slice(0, n);
}
export function replaceMinister(state, resor, newId) {
  const oldId = state.kabinet[resor];
  const c = D.lik[newId];
  appoint(state, resor, newId);
  state.vlada.rekonstrukcija = state.vlada.tromjesecje;
  const oldRelation = state.odnosi[oldId] || 0;
  changeRelation(state, oldId, -30);
  changeRelation(state, newId, 10);
  // Removing an already unhappy minister pleases the public but feeds the rival.
  const effects = { javnost: 2 + (c.poznatost - 3), sabor: -1, jedinstvo: oldRelation < 0 ? -3 : -5 };
  return applyEffects(state, effects, { soften: false });
}

// Doing the full reform of a theme fulfils every promise about that theme.
export function settlePromises(state, tema, odabir) {
  if (odabir === 2) return [];
  const status = odabir === 0 ? 'ispunjeno' : 'djelomicno';
  const hit = state.obecanja.filter((o) => o.tema === tema && o.status !== 'ispunjeno');
  hit.forEach((o) => { o.status = status; });
  state.reforme.push({ tema, razina: odabir === 0 ? 1 : 0.5, mandat: state.mandat });
  return hit.map((o) => o.tekst);
}

// Public support in each district: the national number shifted by how strong
// the government's lists were there at the last election.
export function regionalSupport(state) {
  const lists = party(state).lista === 'MOST' ? ['MOST', 'HDZ'] : [party(state).lista];
  const seats = state.izbori.jedinice.map((d) => lists.reduce((s, id) => s + (d[id] || 0), 0));
  const mean = seats.reduce((a, b) => a + b, 0) / seats.length;
  return seats.map((n) => Math.round(clamp(state.vlada.javnost + (n - mean) * 3.5)));
}
