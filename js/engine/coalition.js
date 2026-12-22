import { D, partyInfo } from './data.js';
import { between, clamp, rand, round1 } from './rng.js';
import { party } from './text.js';
import { changeRelation } from './effects.js';
import { level } from './difficulty.js';
import { partnerPeople, proposeCabinet } from './cabinet.js';

export const MAJORITY = 76;

const clash = (a, b) => D.stranke.nespojivi.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

// Prepares the talks: who sits at the table and how much they like each side.
export function startTalks(state) {
  const r = state.izbori;
  const p = party(state);
  const left = p.lista === 'LIJEVI';
  const t = { krug: 1, sastanci: D.pregovori.sastanakaPoKrugu, dojam: 0, akteri: {}, protivnik: {}, prebjezi: {}, dnevnik: [] };
  t.vlastiti = left ? r[p.id] : r.vlastiti;
  const rival = left || p.id === 'MOST' ? null : 'LIJEVI';
  const rivalList = left ? 'HDZ' : rival || 'LIJEVI';
  t.protivnik = { lista: rivalList, mandati: r.mandati[rivalList], potpisali: [] };
  for (const a of D.pregovori.akteri) {
    let seats = a.id === 'SDP' || a.id === 'MOZEMO' ? (left && a.id !== p.id ? r[a.id] : 0) : r.mandati[a.id] || 0;
    if (a.id === rivalList || a.id === p.lista) seats = 0;
    const base = a.interes[p.lista];
    if (!seats || base === undefined) continue;
    let interest = base + (state.odnosi[a.lik] || 0) / 4;
    if (a.id === 'HDZ') interest += (r.vlastiti - 15) * 0.9;
    // Every extra term in power makes partners more careful.
    interest -= 3 * (state.mandat - 1);
    // A strong result makes the winner more attractive to everybody.
    interest += clamp((r.ocjena - 50) * 0.3, -14, 10);
    t.akteri[a.id] = { mandati: seats, interes: round1(interest), protivnik: a.protivnik ? round1(a.protivnik + between(state, -4, 6)) : 0, status: 'otvoren', prihvaceno: [] };
  }
  state.pregovori = t;
}

export const signedActors = (t) => Object.keys(t.akteri).filter((id) => t.akteri[id].status === 'potpisao');
export const defectors = (t) => Object.values(t.prebjezi).filter((x) => x === 'da').length;
export const handsNow = (t) => t.vlastiti + defectors(t) + signedActors(t).reduce((s, id) => s + t.akteri[id].mandati, 0);
export const rivalHands = (t) => t.protivnik.mandati - defectors(t) + t.protivnik.potpisali.reduce((s, id) => s + t.akteri[id].mandati, 0);

// Name of an already signed partner this actor refuses to sit with, if any.
export function blockedBy(state, id) {
  const t = state.pregovori;
  const own = party(state).lista === 'LIJEVI' ? ['SDP', 'MOZEMO'] : [party(state).id];
  const enemy = own.find((o) => clash(o, id)) || signedActors(t).find((s) => clash(s, id));
  if (enemy) return partyInfo(enemy).naziv;
  const veto = signedActors(t).find((s) => D.akter[s].zahtjevi
    .some((z) => z.blokira === id && t.akteri[s].prihvaceno.includes(z.id)));
  return veto ? partyInfo(veto).naziv : null;
}

export const currentInterest = (state, id) => clamp(state.pregovori.akteri[id].interes + state.pregovori.dojam);

// One meeting: the player accepts some demands, the partner signs or waits.
export function meet(state, id, acceptedIds) {
  const t = state.pregovori;
  const actor = t.akteri[id];
  const def = D.akter[id];
  const fresh = def.zahtjevi.filter((z) => acceptedIds.includes(z.id) && !actor.prihvaceno.includes(z.id));
  for (const z of fresh) {
    actor.prihvaceno.push(z.id);
    actor.interes += z.vrijednost;
    if (z.blokira === 'SDSS' && t.akteri.SDSS?.status === 'potpisao') { t.akteri.SDSS.status = 'odbio'; t.dnevnik.push('SDSS napušta stol zbog vašeg jamstva drugom partneru.'); }
  }
  actor.interes = round1(actor.interes + 2 + between(state, -1.5, 2.5));
  t.sastanci--;
  const yes = currentInterest(state, id) >= D.pregovori.prag + level(state).prag;
  if (yes) {
    actor.status = 'potpisao';
    changeRelation(state, def.lik, 8);
    // Partners in the same cabinet dislike their ideological opposites.
    if (id === 'SDSS') state.jedinstvoPregovora = (state.jedinstvoPregovora || 0) - (party(state).lista === 'HDZ' ? 4 : 0);
  }
  return yes;
}

export function approachDefector(state, id) {
  const t = state.pregovori;
  const d = D.pregovori.prebjezi.find((x) => x.id === id);
  t.sastanci--;
  const ok = rand(state) < d.sansa - 0.15 * defectors(t);
  t.prebjezi[id] = ok ? 'da' : 'ne';
  return ok;
}

// The rival works in parallel. Returns news for the player.
export function endRound(state) {
  const t = state.pregovori;
  const news = [];
  let best = null;
  for (const [id, a] of Object.entries(t.akteri)) {
    if (a.status !== 'otvoren' || !a.protivnik) continue;
    a.protivnik = round1(a.protivnik + between(state, 7, 16));
    if (a.protivnik >= D.pregovori.pragProtivnika && a.protivnik > currentInterest(state, id)
      && (!best || a.protivnik > t.akteri[best].protivnik)) best = id;
  }
  if (best) {
    t.akteri[best].status = 'protivniku';
    t.protivnik.potpisali.push(best);
    news.push(`${partyInfo(best).naziv}: potpis je otišao protivniku.`);
  } else news.push('Protivnik je ovaj krug završio bez novog potpisa.');
  t.krug++;
  t.sastanci = D.pregovori.sastanakaPoKrugu;
  t.dnevnik.push(...news);
  return news;
}

// Turns signed agreements into a government.
export function formGovernment(state) {
  const t = state.pregovori;
  const p = party(state);
  const partners = {};
  const costs = [];
  const cabinet = {};
  const fromPartners = {};
  // The strongest list fills the ministries first, then partners take theirs.
  const baseCast = p.id === 'MOST' ? D.stranka.HDZ.kabinet : p.kabinet;
  Object.assign(cabinet, baseCast);
  if (p.id === 'MOST') for (const r of ['pravosudje', 'gospodarstvo', 'okolis', 'eufondovi']) cabinet[r] = p.kabinet[r];
  let premier = p.lista !== 'LIJEVI' || state.izbori[p.id] >= state.izbori[p.id === 'SDP' ? 'MOZEMO' : 'SDP'];
  for (const id of signedActors(t)) {
    const a = t.akteri[id];
    const def = D.akter[id];
    partners[id] = { mandati: a.mandati, zadovoljstvo: Math.round(clamp(46 + (currentInterest(state, id) - D.pregovori.prag) * 0.7, 46, 72)), lik: def.lik, zadnjiUltimatum: -9 };
    for (const z of def.zahtjevi.filter((x) => a.prihvaceno.includes(x.id))) {
      costs.push({ ucinci: z.ucinci, tekst: `${partyInfo(id).naziv}: ${z.tekst}` });
      if (z.resor) { fromPartners[z.resor] = id; cabinet[z.resor] = id === 'MOST' ? D.stranka.MOST.kabinet[z.resor] : partnerPeople(id)[0]; }
      if (z.premijer) premier = false;
    }
  }
  const taken = D.pregovori.prebjezi.filter((d) => t.prebjezi[d.id] === 'da');
  for (const d of taken) costs.push({ ucinci: d.ucinci, tekst: `${D.lik[d.ime].ime}: ${d.tekst}` });
  return { partners, costs, cabinet: proposeCabinet(state, cabinet, fromPartners), fromPartners, premier, support: taken.length, own: t.vlastiti };
}
