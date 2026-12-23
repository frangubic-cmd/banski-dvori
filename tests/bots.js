// Automatic players used by the tests and by tools/simulate.js.
import { D, loadData } from '../js/engine/data.js';
import { readFile } from 'node:fs/promises';
import * as Game from '../js/engine/game.js';
import * as K from '../js/engine/coalition.js';
import * as G from '../js/engine/government.js';
import { availableLaws, forecast } from '../js/engine/laws.js';
import { startingShare } from '../js/engine/midterm.js';
import { assign, eligible } from '../js/engine/cabinet.js';
import { party } from '../js/engine/text.js';
import * as X from '../js/engine/opposition.js';
import { ready } from '../js/engine/inbox.js';
import { growsWorse, price } from '../js/engine/neglect.js';

export const load = () => loadData(async (n) => JSON.parse(await readFile(new URL(`../data/${n}.json`, import.meta.url))));

const W = { rejting: 6, protivnik: -2.5, imidz: 0.25, jedinstvo: 0.25, budzet: 0.08, sabor: 0.8, javnost: 0.7, proracun: 0.6, bruxelles: 0.5, partner: 0.6, kampanja: 1.5, delegati: -0.04, snagaOporbe: -0.1, predsjednik: 0.15, deficit: -4 };
function value(state, effects) {
  let sum = 0;
  for (const [k, v] of Object.entries(effects)) {
    let w = W[k];
    if (!w) continue;
    const now = state.vlada && k in state.vlada ? state.vlada[k] : state[k];
    if (typeof now === 'number' && k !== 'rejting' && k !== 'protivnik' && now < 35) w *= 2;
    if (k === 'sabor' && state.vlada) {
      const low = Math.min(...Object.values(state.vlada.partneri).map((p) => p.zadovoljstvo));
      if (low < 45) w *= 2.2;
    }
    sum += w * v;
  }
  return sum;
}

// `from`: goes on from a saved state. `until`: stops when this is true.
// `oporba`: after losing power the bot goes into opposition instead of ending the game.
// style: 'dobar' looks at visible effects, 'nasumican' is random, 'los' picks the worst.
// 'prosjecan' answers half of the events well, with some regard for later growth, and half at random.
// 'rast' plays well and also looks at later growth, 'protiv' plays well but ignores the harm to growth.
export function play(partyId, seed, plan, { maxSteps = 6000, onStep, level = 'normalno', oporba = false, from = null, until = null } = {}) {
  const growth = { rast: 14, protiv: -14, prosjecan: 5 }[plan] || 0;
  const style = growth ? 'dobar' : plan;
  const s = from || Game.newGame(partyId, seed, level);
  let r = seed * 7919 + 13;
  const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  let coin = [-1, false];
  const mood = (i) => { if (coin[0] !== i) coin = [i, rnd() < 0.5]; return coin[1]; };
  const choose = (list, score) => {
    if (style === 'nasumican') return list[Math.floor(rnd() * list.length)];
    const sorted = [...list].sort((a, b) => score(b) - score(a));
    return style === 'dobar' ? sorted[0] : sorted.at(-1);
  };
  // On the hub: everything required, then some of what may wait. Careful play takes the most important
  // visible things, average play does so half of the time, random play takes a random half, poor play none.
  const LIMIT = 3; // optional items a period
  const coins = new Map();
  const heads = (id) => { if (!coins.has(id)) coins.set(id, rnd() < 0.5); return coins.get(id); };
  const importance = (x) => {
    if (x.vrsta === 'oporbaRad') return 99;
    if (x.vrsta === 'teren') return 5;
    if (x.vrsta === 'reforma') return growth > 5 || s.obecanja.some((o) => o.status !== 'ispunjeno') ? 4 : 0;
    if (x.vrsta === 'zakoni') return growth > 5 ? 6 : 1.5;
    // The card shows what silence costs, the deadline and whether it may grow; the answers are not visible yet.
    return 1 - value(s, price(s, x)) + (growsWorse(x) ? 2 : 0) - (x.rok - 1);
  };
  let taken = { kad: '', n: 0 };
  const optional = (open) => {
    const kad = `${s.faza}${s.mandat}/${s.faza === 'kampanja' ? s.tjedan : s.vlada.tromjesecje}`;
    if (taken.kad !== kad) taken = { kad, n: 0 };
    const list = open.filter((x) => !x.obavezno);
    if (style === 'los') return null;
    if (style === 'nasumican') { const some = list.filter((x) => heads(x.id)); return some[Math.floor(rnd() * some.length)]; }
    if (taken.n >= LIMIT) return null;
    const some = list.map((x) => [x, importance(x)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    if (some.length) taken.n++;
    // Average play has a good eye half of the time; otherwise it takes whatever lies on top.
    if (plan === 'prosjecan' && some.length && rnd() < 0.5) return some[Math.floor(rnd() * some.length)][0];
    return some[0]?.[0];
  };
  // This costs no step.
  const hub = () => {
    for (let guard = 0; s.ekran.vrsta === 'pregled' && guard < 60; guard++) {
      onStep?.(s);
      if (until?.(s)) return;
      const open = s.inbox.filter((x) => ready(s, x));
      const must = open.filter((x) => x.obavezno);
      const item = !must.length ? optional(open) : style === 'nasumican' ? must[Math.floor(rnd() * must.length)] : Game.nextItem(s, last);
      if (!item) { Game.endPeriod(s); continue; }
      last = item.kategorija;
      Game.openItem(s, item.id);
    }
  };
  let last = null;
  for (let i = 0; i < maxSteps; i++) {
    hub();
    if (until?.(s)) return s;
    // Every state must survive a save and load.
    if (i % 50 === 0) JSON.parse(JSON.stringify(s));
    onStep?.(s);
    const e = s.ekran;
    switch (e.vrsta) {
      case 'priprema': {
        const list = party(s).lista;
        const partners = D.partneri.partneri.filter((p) => p.lista === list);
        const chosen = style === 'los' ? [] : [...partners].sort((a, b) => b.rejting - a.rejting).slice(0, style === 'dobar' ? 3 : Math.floor(rnd() * 4));
        const themes = [...D.teme.teme].sort((a, b) => (party(s).afinitet[b.id] - party(s).afinitet[a.id]) * (style === 'los' ? -1 : 1));
        const three = style === 'nasumican' ? [...themes].sort(() => rnd() - 0.5).slice(0, 3) : themes.slice(0, 3);
        Game.startCampaign(s, { partneri: chosen.map((p) => p.id), nositelji: s.nositelji, teme: three.map((t) => t.id), ton: 'pozitivan' });
        break;
      }
      case 'tema': {
        const t = choose(D.teme.teme, (x) => { const n = s.tjedneTeme.filter((y) => y === x.id).length; return (party(s).afinitet[x.id] * 0.14 + 0.35 + (s.teme.includes(x.id) ? 0.25 : 0)) * 0.6 ** n; });
        const dirty = style === 'los' && s.tjedan < 7 ? ['oglasi', 'curenje', 'portal'][s.tjedan % 3] : null;
        Game.pickTheme(s, t.id, dirty);
        break;
      }
      case 'teren': Game.confirmTerrain(s, e.plan); break;
      case 'dogadjaj': Game.answer(s, choose([0, 1, 2], (n) => (plan === 'prosjecan' && mood(i) ? rnd() : value(s, e.odgovori[n].odmah) + growth * (e.odgovori[n].odgodjeno.ucinci.bdp || 0)))); break;
      case 'ishod': Game.continueGame(s); break;
      case 'izbornaNoc': Game.openPresident(s); break;
      case 'pregovori': talks(s, style, rnd); break;
      case 'zakoni': {
        const open = availableLaws(s).map((z) => ({ id: z.id, za: forecast(s, z.stav).za, v: value(s, z.odmah) + growth * (z.kasnije.ucinci.bdp || 0) }));
        if (!open.length || (style === 'nasumican' && rnd() < 0.3)) { Game.proposeLaw(s, null); break; }
        const near = open.filter((z) => z.za >= 66);
        if (style === 'dobar') Game.proposeLaw(s, near.length && (near.sort((a, b) => b.v - a.v)[0].v > 0 || growth > 0) ? near[0].id : null);
        else Game.proposeLaw(s, choose(open, (z) => z.v + z.za / 10).id);
        break;
      }
      case 'zakon': {
        if (style === 'nasumican') { Game.submitLaw(s, Object.keys(D.zakoni.pravila.ustupci).filter(() => rnd() < 0.4).slice(0, 3)); break; }
        if (style === 'los') { Game.submitLaw(s, []); break; }
        const take = [];
        for (const k of ['zakon', 'mjesto', 'regija', 'amandman']) {
          if (forecast(s, s.zakon.stav, take).za >= 76 || take.length > 2) break;
          if (forecast(s, s.zakon.stav, [...take, k]).za > forecast(s, s.zakon.stav, take).za) take.push(k);
        }
        const f = forecast(s, s.zakon.stav, take);
        if (f.za + f.neodlucno / 2 >= 76) Game.submitLaw(s, take); else Game.withdrawLaw(s);
        break;
      }
      case 'ciljevi': {
        const list = style === 'nasumican' ? [...e.ponuda].sort(() => rnd() - 0.5) : [...e.ponuda].sort((a, b) => (a.tezina - b.tezina) * (style === 'los' ? -1 : 1));
        Game.chooseGoals(s, list.slice(0, 3).map((g) => g.id));
        break;
      }
      case 'ocjenaMandata': Game.toPreparation(s); break;
      case 'glasanje': Game.continueGame(s); break;
      case 'stranacki': Game.continueGame(s); break;
      case 'sastav': {
        let cabinet = { ...e.gov.cabinet };
        if (style !== 'nasumican') for (const r of Object.keys(cabinet)) {
          const used = Object.values(cabinet);
          const list = eligible(s, r, e.gov.fromPartners[r]).filter((id) => id === cabinet[r] || !used.includes(id));
          cabinet = assign(cabinet, e.gov.fromPartners, r, style === 'los' ? list.at(-1) : list[0]);
        }
        Game.confirmCabinet(s, cabinet);
        break;
      }
      case 'sastanak': Game.backToTalks(s); break;
      case 'poruka': if (e.cilj === 'pregovori') Game.toTalks(s); else Game.next(s); break;
      case 'reforme': {
        const open = Game.availableReforms(s).filter((t) => s.obecanja.some((o) => o.tema === t.id && o.status !== 'ispunjeno'));
        if (growth > 5) {
          const gain = (t) => D.dogadjaj[t.reforma].inacice.sve.odgovori[0].odgodjeno.ucinci.bdp || 0;
          Game.startReform(s, [...Game.availableReforms(s)].sort((a, b) => gain(b) - gain(a))[0]?.id || null);
          break;
        }
        if (growth < 0) { Game.startReform(s, null); break; }
        Game.startReform(s, open.length && rnd() < 0.8 ? open[0].id : null);
        break;
      }
      case 'lokalniPlan': Game.localPlan(s, Object.entries(e.snaga).sort((a, b) => b[1].udio - a[1].udio).slice(0, 3).map(([k]) => k)); break;
      case 'kandidat': Game.chooseCandidate(s, choose(e.kandidati, (c) => startingShare(c)).lik); break;
      case 'proracun': budget(s, style, rnd, growth); break;
      case 'poraz': if (oporba) Game.enterOpposition(s); else Game.endHere(s); break;
      case 'oporbaPocetak': Game.oppositionGoals(s, style === 'dobar' ? [...e.ponuda].sort((a, b) => ['sjena', 'program', 'regije', 'rejting', 'delegati'].indexOf(b.id) - ['sjena', 'program', 'regije', 'rejting', 'delegati'].indexOf(a.id)).slice(0, 2).map((g) => g.id) : e.ponuda.slice(0, 2).map((g) => g.id)); break;
      case 'oporbaRad': Game.oppositionWork(s, oppositionPlan(s, style, rnd)); break;
      case 'ocjenaOporbe': Game.toPreparation(s); break;
      case 'padVlade': if (!e.kasno && style !== 'los' && rnd() < 0.5) Game.newMajority(s); else Game.earlyElection(s); break;
      case 'kraj': return s;
      default: Game.next(s);
    }
  }
  s.ekran.beskonacno = true;
  return s;
}

function oppositionPlan(s, style, rnd) {
  if (style === 'los') return [];
  const free = D.oporba.potezi.map((p) => p.id).filter((id) => !X.blocked(s, id));
  if (style === 'nasumican') return [...free].sort(() => rnd() - 0.5).slice(0, 2).map((id) => ({ id }));
  const o = s.oporba;
  const worth = { nepovjerenje: X.noConfidenceOdds(s).sansa >= 0.4 ? 9 : -1, regije: s.delegati > 350 ? 4 : 2.5, program: 3.2, sjena: 3, ministar: 2.6, zakon: X.lawChance(s) * 6, partner: s.jedinstvo > 40 ? 2.7 : 0 };
  let left = o.snaga;
  return free.sort((a, b) => worth[b] - worth[a]).filter((id) => { const c = X.move(id).snaga; if (worth[id] < 0 || c > left) return false; left -= c; return true; }).slice(0, 2).map((id) => ({ id }));
}

function talks(s, style, rnd) {
  const t = s.pregovori;
  if (K.handsNow(t) >= 76 && (style !== 'dobar' || K.handsNow(t) >= 79 || t.krug > 4)) return Game.takeOffice(s);
  if (t.sastanci < 1) return K.handsNow(t) >= 76 ? Game.takeOffice(s) : Game.closeRound(s);
  const open = Object.keys(t.akteri).filter((id) => t.akteri[id].status === 'otvoren' && !K.blockedBy(s, id));
  if (!open.length || style === 'los') {
    const d = D.pregovori.prebjezi.find((x) => !t.prebjezi[x.id]);
    if (d && K.handsNow(t) < 76) return Game.askDefector(s, d.id);
    if (!open.length) return K.handsNow(t) >= 76 ? Game.takeOffice(s) : Game.closeRound(s);
  }
  // Biggest partner first, then the ones the rival is close to signing.
  const id = style === 'nasumican' ? open[Math.floor(rnd() * open.length)]
    : open.sort((a, b) => (t.akteri[b].mandati * 6 + t.akteri[b].protivnik) - (t.akteri[a].mandati * 6 + t.akteri[a].protivnik))[0];
  let need = 61 - K.currentInterest(s, id);
  const take = [];
  const wishes = D.akter[id].zahtjevi.filter((z) => !t.akteri[id].prihvaceno.includes(z.id));
  for (const z of [...wishes].sort((a, b) => b.vrijednost - a.vrijednost)) {
    if (need <= 0) break;
    if (z.blokira && t.akteri[z.blokira]?.status === 'potpisao') continue;
    if (style === 'nasumican' && rnd() < 0.3) continue;
    take.push(z.id); need -= z.vrijednost;
  }
  return Game.talk(s, id, take);
}

function budget(s, style, rnd, growth) {
  const ids = D.resori.resori.map((r) => r.id);
  const plan = { ...Object.fromEntries(ids.map((id) => [id, 0])), porezi: 0 };
  if (style === 'nasumican') ids.forEach((id) => { plan[id] = Math.floor(rnd() * 3) - 1; });
  // Give unhappy partners what they want, cut the rest.
  for (const id of ids) {
    if (style === 'los') { plan[id] = -1; continue; }
    if (G.budgetVotes(s, plan).za >= 76) break;
    const r = D.resori.resori.find((x) => x.id === id);
    if (r.partneri.some((p) => s.vlada.partneri[p]?.zadovoljstvo < 36)) plan[id] = 1;
  }
  if (style === 'dobar' && s.vlada.proracun < 40) plan.porezi = 1;
  if (growth && growth !== 5) for (const id of ['obrazovanje', 'promet']) {
    const before = plan[id];
    plan[id] = growth > 0 ? (s.vlada.proracun > 35 ? 1 : before) : -1;
    if (G.budgetVotes(s, plan).za < 76) plan[id] = before;
  }
  Game.submitBudget(s, plan);
}
