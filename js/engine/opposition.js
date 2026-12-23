// Life in opposition: what the player does, how the other government rules, falls or lasts,
// and how the player comes back. Rules and texts live in data/oporba.json.
import { D, partyInfo } from './data.js';
import { between, clamp, pick, rand, round1, round2, shuffle } from './rng.js';
import { applyEffects, takeDueDelayed } from './effects.js';
import { drawEvent, openEvent } from './events.js';
import { closeEconomy } from './europe.js';
import { closeFinance } from './finance.js';
import { closePopulation } from './population.js';
import { computeScore } from './ending.js';
import { dueElections, raceSteps } from './midterm.js';
import { mark, note } from './chronicle.js';
import { byDifficulty } from './difficulty.js';
import { MAJORITY } from './coalition.js';
import { party } from './text.js';
import { absolute, nextTerm } from './time.js';

const R = () => D.oporba;
const TERM = 16;
const ownList = (state) => party(state).lista;
const say = (state, key, tokens = {}) => pick(state, R().tekst[key]).replace(/\{(\w+)\}/g, (_, k) => tokens[k]);

// ---- Losing power ---------------------------------------------------------
// The player may go on as leader of the opposition or stop here with the score shown.
export function lose(state, uzrok, extra = {}) {
  const bodovi = computeScore(state).ukupno;
  state.ekran = { vrsta: 'poraz', uzrok, faza: state.faza, bodovi, ...extra };
  state.faza = 'poraz';
  state.red = [];
}

// ---- The other government -------------------------------------------------
const seatsOf = (state, id) => {
  const r = state.izbori;
  if (id === 'SDP' || id === 'MOZEMO') return r[id];
  if (id === party(state).id) return r.vlastiti;
  return r.mandati[id] || 0;
};
export const ownSeats = (state) => seatsOf(state, party(state).id);
const clash = (a, b) => D.stranke.nespojivi.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
// Which list leads: the big one across the aisle. Most lets the stronger of the two govern.
export function rulingList(state) {
  const own = ownList(state);
  if (own === 'HDZ') return 'LIJEVI';
  if (own === 'LIJEVI') return 'HDZ';
  return state.izbori.mandati.HDZ >= state.izbori.mandati.LIJEVI ? 'HDZ' : 'LIJEVI';
}
const premierOf = (list) => (list === 'HDZ' ? D.stranka.HDZ.lider : D.stranka.HDZ.protivnik);

export function formRivals(state, signed = []) {
  const list = rulingList(state);
  const v = R().vlada;
  const own = ownList(state) === 'LIJEVI' ? ['SDP', 'MOZEMO', 'LIJEVI'] : [party(state).id];
  const partners = {};
  let hands = state.izbori.mandati[list];
  const join = (id) => {
    const seats = seatsOf(state, id);
    if (!seats || partners[id]) return;
    partners[id] = { mandati: seats, zadovoljstvo: Math.round(between(state, ...v.zadovoljstvo)), lik: D.akter[id].lik, naklonost: 0 };
    hands += seats;
  };
  signed.forEach(join);
  const others = D.pregovori.akteri.filter((a) => !own.includes(a.id) && !['HDZ', 'SDP', 'MOZEMO'].includes(a.id) && !clash(a.id, list === 'HDZ' ? 'HDZ' : 'SDP'))
    .map((a) => ({ id: a.id, w: (a.interes[list] ?? -20) + between(state, -4, 4) })).sort((a, b) => b.w - a.w);
  for (const o of others) if (hands < MAJORITY + 1 && !Object.keys(partners).some((p) => clash(p, o.id))) join(o.id);
  // A minority cabinet lives on single votes.
  return { lista: list, premijer: premierOf(list), mandati: state.izbori.mandati[list], partneri: partners, potpora: Math.max(0, MAJORITY - hands), sastavi: 1 };
}
export const rivalHands = (o) => o.mandati + o.potpora + Object.values(o.partneri).reduce((s, p) => s + p.mandati, 0);

// ---- Entering opposition --------------------------------------------------
export function enter(state) {
  const { faza } = state.ekran;
  const midterm = faza === 'vladanje';
  const signed = state.pregovori?.protivnik?.potpisali || [];
  const r = R();
  const old = state.vlada;
  const v = r.vlada;
  // Points for the state of the country belong to the last government the player led.
  if (old && !old.tudja) state.stanjeOdlaska = computeScore(state).stanje;
  state.oporbaZaredom++;
  state.niz = 0;
  mark(state, 'porazi');
  const loss = midterm ? r.padVlade : r.poraz;
  applyEffects(state, { delegati: loss.delegati + (state.oporbaZaredom - 1) * r.poraz.zaredom, jedinstvo: loss.jedinstvo }, { soften: false });
  state.jedinstvo = Math.max(30, state.jedinstvo);
  state.budzet = Math.max(r.poraz.budzet, state.budzet);
  if (midterm) {
    const own = D.stranke.liste[ownList(state)].anketa;
    state.rejting = round1(clamp(own + (old.javnost - 48) * 0.12, 5, 45));
    state.obecanja.forEach((o) => { if (o.status === 'otvoreno') o.status = 'iznevjereno'; });
  } else state.obecanja = state.obecanja.filter((o) => o.status !== 'otvoreno'); // never had the chance
  const q = midterm ? old.tromjesecje : 0;
  state.oporba = { ...formRivals(state, signed), od: q, tromjesecja: 0, snaga: r.snaga.pocetak, zadnjeGlasanje: -9, zakoni: 0, regije: 0, sjena: 0, program: 0, padovi: 0, odluke: [], ciljevi: [], pocetniRejting: state.rejting };
  state.vlada = {
    tudja: true, tromjesecje: q, vlastiti: ownSeats(state), partneri: {}, potpora: 0, zadnje: {}, povijest: [], rekonstrukcija: 0, smjene: 0,
    javnost: v.javnost, proracun: old ? clamp(old.proracun * 0.8 + 10) : 52, bruxelles: old ? clamp(old.bruxelles * 0.8 + 11) : 56,
  };
  // Growth decided earlier still arrives, only now others take the credit.
  state.odgode = state.odgode.filter((o) => o.faza === 'vladanje' && !o.pobjeda && o.ucinci.bdp).map((o) => ({ ...o, faza: 'oporba', ucinci: { bdp: o.ucinci.bdp } }));
  Object.assign(state, { faza: 'oporba', kabinet: null, premijer: false, naVlasti: false, pregovori: null, zakon: null, utrka: null, red: [] });
  state.vodstvo.duznost = null;
  if (state.afere.sada) state.afere.sada = null;
  Object.assign(state.suprotna, { plan: null, program: 0, opstrukcija: 0 });
  state.ciljevi.sada = [];
  note(state, 'izbori', `${midterm ? 'Vlada je pala' : 'Izbori su izgubljeni'}. Nova Vlada: ${partyInfo(state.oporba.lista).naziv}${Object.keys(state.oporba.partneri).length ? ` i ${Object.keys(state.oporba.partneri).map((x) => partyInfo(x).naziv).join(', ')}` : ''}.`);
  state.red = [];
  // Two defeats in a row: the party votes before anything else.
  if (state.oporbaZaredom >= 2) state.red.push(...contest());
  // Never a goal that is met already or that the rest of the term leaves no time for.
  const list = r.ciljevi.map((c) => ({ id: c.id, mjeri: c.mjeri, smjer: c.smjer, n: c.n ?? round1(state.rejting + c.plus) }))
    .filter((g) => !goalMet(state, g) && !(g.id === 'pad' && q > 8) && !(g.id === 'regije' && q > 12) && !(g.id === 'delegati' && state.delegati > 520));
  const ponuda = shuffle(state, list).slice(0, r.ponuda);
  state.ekran = { vrsta: 'oporbaPocetak', ponuda };
}
const contest = () => [{ k: 'oporbaVodstvo' }, { k: 'oporbaVodstvo' }, { k: 'vodstvoGlasanje' }];
export function openContestEvent(state) { openEvent(state, drawEvent(state, 'oporba_dogadjaji', (e) => e.vrsta === 'vodstvo'), { kind: 'vodstvo' }); }

// ---- Goals ----------------------------------------------------------------
export const goalTitle = (g) => R().ciljevi.find((c) => c.id === g.id).naziv.replace('{n}', String(g.n).replace('.', ','));
export function goalNow(state, g) {
  const o = state.oporba;
  return { rejting: state.rejting, zakoni: o.zakoni, program: o.program, sjena: o.sjena, regije: o.regije, pad: o.padovi, jedinstvo: state.jedinstvo, delegati: state.delegati, imidz: state.imidz }[g.mjeri];
}
export const goalMet = (state, g) => (goalNow(state, g) - g.n) * g.smjer >= 0;
export function chooseGoals(state, ids) {
  state.oporba.ciljevi = state.ekran.ponuda.filter((g) => ids.includes(g.id)).slice(0, R().ciljeva);
}

// ---- A quarter ------------------------------------------------------------
export function startQuarter(state) {
  const o = state.oporba;
  const r = R();
  state.vlada.tromjesecje++;
  o.tromjesecja++;
  o.snaga = Math.min(r.snaga.najvise, o.snaga + (o.tromjesecja > 1 ? r.snaga.prihod : 0));
  const steps = [{ k: 'oporbaRad' }];
  const races = dueElections(state).flatMap(raceSteps);
  if (state.delegati >= r.delegati.pragIzbora && absolute(state) - state.vodstvo.zadnje >= r.delegati.razmak) steps.push(...contest());
  else if (!races.length) for (let i = rand(state) < 0.5 ? 2 : 1; i > 0; i--) steps.push({ k: 'oporbaDogadjaj' });
  steps.push(...races);
  steps.push({ k: 'tromjesecjeOporbe' });
  state.red.push(...steps);
}
export function openWork(state) { state.ekran = { vrsta: 'oporbaRad' }; }
export function openEveryday(state) {
  const first = state.oporba.tromjesecja === 1 && !state.odigrano.includes('opo1');
  const governed = (state.oznake.vlada || 0) > 0 || party(state).naVlasti;
  openEvent(state, drawEvent(state, 'oporba_dogadjaji', (e) => (first ? e.vrsta === 'prvi' : !e.vrsta || (e.vrsta === 'bivsi' && governed))), { kind: 'oporba' });
}

// ---- The player's moves ---------------------------------------------------
export const move = (id) => R().potezi.find((p) => p.id === id);
export const noConfidenceWait = (state) => Math.max(0, R().ucinci.nepovjerenje.razmak - (state.vlada.tromjesecje - state.oporba.zadnjeGlasanje));
// Why a move cannot be made now, or an empty string.
export function blocked(state, id) {
  const o = state.oporba;
  const full = R().ucinci[id].najvise;
  if (full && o[id] >= full) return id === 'program' ? 'Program je dovršen.' : 'Kabinet u sjeni je potpun.';
  if (id === 'partner' && !Object.keys(o.partneri).length) return 'Vlada nema partnera.';
  if (id === 'nepovjerenje' && noConfidenceWait(state)) return `Novi prijedlog moguć je za ${noConfidenceWait(state)} tromj.`;
  if (move(id).snaga > o.snaga) return 'Nema dovoljno snage.';
  if (move(id).budzet > state.budzet) return 'Nema dovoljno novca.';
  return '';
}
const weakest = (state) => ['javnost', 'proracun', 'bruxelles'].sort((a, b) => state.vlada[a] - state.vlada[b])[0];
export const lawChance = (state) => {
  const u = R().ucinci.zakon;
  return clamp(Object.values(state.oporba.partneri).reduce((s, p) => s + (p.zadovoljstvo < 45 ? u.poNezadovoljnom : 0) + p.naklonost * u.poDogovoru, u.sansa) + (state.imidz - 50) / 250, 0.08, 0.85);
};
export const attackChance = (state) => clamp(R().ucinci.ministar.sansa + (50 - state.vlada[weakest(state)]) / 100 + (state.imidz - 50) / 250, 0.25, 0.92);
// Expected hands against the government: everybody outside it, plus partners who may cross the line.
const crossing = (p) => { const u = R().ucinci.nepovjerenje; return clamp((u.prag + u.poNaklonosti * p.naklonost - p.zadovoljstvo) / u.raspon, 0, 0.95); };
export function noConfidenceOdds(state) {
  const o = state.oporba;
  const base = 151 - rivalHands(o);
  let odds = [[base, 1]];
  for (const p of Object.values(o.partneri)) { const c = crossing(p); odds = odds.flatMap(([h, w]) => [[h, w * (1 - c)], [h + p.mandati, w * c]]).filter(([, w]) => w > 0); }
  return { ruke: base, sansa: round2(odds.filter(([h]) => h >= MAJORITY).reduce((s, [, w]) => s + w, 0)) };
}

// `plan` is a list of at most two moves: { id, cilj }. Returns through the result screen.
export function work(state, plan) {
  const out = [];
  for (const { id, cilj } of plan.slice(0, R().potezaPoTromjesecju)) {
    if (!move(id) || blocked(state, id)) continue;
    state.oporba.snaga -= move(id).snaga;
    const cost = applyEffects(state, { budzet: -move(id).budzet });
    const done = MOVES[id](state, R().ucinci[id], cilj);
    out.push({ id, naziv: move(id).naziv, uspjeh: true, ...done, promjene: sum(cost, done.promjene) });
    mark(state, `rad-${id}`);
    if (done.pad) break;
  }
  if (!out.length) { state.ekran = { vrsta: 'oporbaIshod', stavke: [], odmor: true }; state.oporba.snaga = Math.min(R().snaga.najvise, state.oporba.snaga + 1); return; }
  // After a lost vote nobody has time for anything else this quarter, except elections already called.
  if (state.oporba.pad) state.red = state.red.filter((x) => !['oporbaDogadjaj', 'oporbaVodstvo', 'vodstvoGlasanje'].includes(x.k));
  state.ekran = { vrsta: 'oporbaIshod', stavke: out };
}
const sum = (...list) => list.reduce((t, x) => { for (const [k, v] of Object.entries(x || {})) t[k] = round1((t[k] || 0) + v); return t; }, {});
const act = (state, effects) => applyEffects(state, byDifficulty(state, effects));
const cool = (state, by) => { for (const p of Object.values(state.oporba.partneri)) p.zadovoljstvo = clamp(round1(p.zadovoljstvo + by)); };
const MOVES = {
  ministar(state, u) {
    const resor = pick(state, R().slabosti[weakest(state)]);
    const ok = rand(state) < attackChance(state);
    if (ok) { state.vlada.javnost = clamp(round1(state.vlada.javnost + u.javnost)); cool(state, u.partneri); }
    return { uspjeh: ok, tekst: say(state, ok ? 'ministarDa' : 'ministarNe', { resor }), promjene: act(state, ok ? u.uspjeh : u.neuspjeh) };
  },
  zakon(state, u, cilj) {
    const t = D.tema[cilj] || pick(state, D.teme.teme);
    const ok = rand(state) < lawChance(state);
    const ruke = Math.round(ok ? between(state, 76, 84) : between(state, 58, 74));
    if (ok) {
      state.oporba.zakoni++;
      state.brojac.oporbaZakoni++;
      mark(state, 'zakonOporbe');
      note(state, 'sabor', `Oporbeni zakon izglasan sa ${ruke} glasova: ${t.naziv}.`);
    }
    return { uspjeh: ok, tekst: say(state, ok ? 'zakonDa' : 'zakonNe', { tema: t.naziv, ruke }), promjene: act(state, ok ? u.uspjeh : u.neuspjeh) };
  },
  partner(state, u, cilj) {
    const list = state.oporba.partneri;
    const id = list[cilj] ? cilj : Object.keys(list).sort((a, b) => list[a].zadovoljstvo - list[b].zadovoljstvo)[0];
    list[id].zadovoljstvo = clamp(round1(list[id].zadovoljstvo + between(state, ...u.zadovoljstvo)));
    list[id].naklonost += u.naklonost;
    return { tekst: say(state, 'partner', { partner: partyInfo(id).naziv }), promjene: act(state, u.cijena) };
  },
  regije(state, u) { state.oporba.regije++; return { tekst: say(state, 'regije'), promjene: act(state, { rejting: u.rejting, jedinstvo: u.jedinstvo, delegati: u.delegati }) }; },
  sjena(state, u) { state.oporba.sjena++; return { tekst: say(state, 'sjena'), promjene: act(state, { imidz: u.imidz, delegati: u.delegati }) }; },
  program(state, u) { state.oporba.program++; return { tekst: say(state, 'program'), promjene: act(state, { imidz: u.imidz, rejting: u.rejting }) }; },
  nepovjerenje(state, u) {
    const o = state.oporba;
    o.zadnjeGlasanje = state.vlada.tromjesecje;
    let hands = 151 - rivalHands(o);
    for (const p of Object.values(o.partneri)) if (rand(state) < crossing(p)) hands += p.mandati;
    const ok = hands >= MAJORITY;
    note(state, 'sabor', `Prijedlog oporbe o nepovjerenju: ${hands} glasova, ${ok ? 'Vlada pada' : 'Vlada ostaje'}.`);
    if (ok) { mark(state, 'srusena'); state.brojac.srusene++; fall(state, 'nepovjerenje'); } else cool(state, u.partneri);
    return { uspjeh: ok, pad: ok, tekst: say(state, ok ? 'nepovjerenjeDa' : 'nepovjerenjeNe', { ruke: hands }), promjene: act(state, ok ? u.uspjeh : u.prezivio) };
  },
};

// ---- The other government rules -------------------------------------------
const decide = (state) => {
  const v = state.vlada;
  const o = state.oporba;
  // It treats the worst indicator, and invests when nothing burns.
  const need = { javnost: 50 - v.javnost, proracun: 46 - v.proracun + (state.fiskalno.postupak ? 6 : 0), bruxelles: 46 - v.bruxelles, rast: 2 };
  const za = Object.entries(need).map(([k, x]) => [k, x + between(state, -8, 8)]).sort((a, b) => b[1] - a[1])[0][0];
  const list = R().odluke.filter((d) => d.za === za);
  const rested = list.filter((d) => !o.odluke.slice(-9).includes(d.id));
  const d = pick(state, rested.length ? rested : list);
  o.odluke.push(d.id);
  const promjene = applyEffects(state, d.ucinci, { soften: false });
  if (d.kasnije) state.odgode.push({ ucinci: d.kasnije.ucinci, tekst: d.kasnije.tekst, izvor: d.naslov, faza: 'oporba', kad: state.vlada.tromjesecje + d.kasnije.nakon });
  note(state, 'svijet', `Vladina odluka: ${d.naslov}.`);
  return { naslov: d.naslov, tekst: d.tekst, promjene };
};
// One quarter of somebody else's rule. Also used for the months before early elections.
export function closeCountry(state) {
  const r = R().vlada;
  const v = state.vlada;
  const odluka = decide(state);
  v.javnost = clamp(round1(v.javnost - between(state, ...r.trosenje)));
  for (const k of ['javnost', 'proracun', 'bruxelles']) if (v[k] < r.cilj[0]) v[k] = round1(v[k] + r.oporavak);
  const before = state.bdp;
  closeEconomy(state);
  closePopulation(state);
  closeFinance(state, state.bdp - before);
  for (const p of Object.values(state.oporba.partneri)) p.zadovoljstvo = clamp(round1(p.zadovoljstvo - between(state, ...r.partneri) + (v.javnost - 45) * 0.06 + 0.8));
  v.povijest.push({ q: v.tromjesecje, javnost: v.javnost, proracun: v.proracun, bruxelles: v.bruxelles });
  return odluka;
}

// The whole quarter for the report.
export function closeQuarter(state) {
  const o = state.oporba;
  const v = state.vlada;
  const r = R();
  const start = snapshot(state);
  const odluka = closeCountry(state);
  const vijesti = [];
  // A partner who has had enough leaves; sometimes loose votes fill the gap.
  for (const [id, p] of Object.entries(o.partneri)) if (p.zadovoljstvo < r.vlada.odlazak) {
    delete o.partneri[id];
    o.bivsi = { ...o.bivsi, [id]: p.naklonost };
    vijesti.push({ tekst: `${partyInfo(id).naziv} izlazi iz Vlade. Službeni automobili vraćeni su puni.` });
    note(state, 'koalicija', `Vladu napušta: ${partyInfo(id).naziv}.`);
    if (rivalHands(o) < MAJORITY) {
      if (rand(state) < r.vlada.zakrpa) { o.potpora += MAJORITY - rivalHands(o); vijesti.push({ tekst: 'Vlada je u hodniku pronašla ruke koje nedostaju. Hodnik je prozračen.' }); } else fall(state, 'raspad');
    }
  }
  // The player's own party.
  const k = r.rejting;
  const own = D.stranke.liste[ownList(state)].anketa;
  const target = own + (50 - v.javnost) * k.javnost;
  applyEffects(state, { rejting: round1((target - state.rejting) * k.brzina + between(state, -k.slucajno, k.slucajno)) }, { soften: false });
  const s = r.stranka;
  applyEffects(state, { jedinstvo: round1((s.jedinstvo - state.jedinstvo) * s.brzina) });
  if (state.budzet < s.budzetDo) applyEffects(state, { budzet: s.budzet });
  const d = r.delegati;
  applyEffects(state, { delegati: Math.round(clamp(d.osnova + (o.pocetniRejting - state.rejting) * d.rejting + (s.jedinstvo - state.jedinstvo) * d.jedinstvo + between(state, -6, 6), ...d.granice)) });
  state.brojac.oporba++;
  vijesti.push(...takeDueDelayed(state, v.tromjesecje + 1));
  if (o.tromjesecja === 4) mark(state, 'godinaOporbe');
  const end = snapshot(state);
  state.ekran = { vrsta: 'tromjesecjeOporbe', odluka, vijesti, pad: o.pad || null, ukupno: Object.fromEntries(Object.keys(end).map((x) => [x, round2(end[x] - start[x])]).filter(([, x]) => Math.abs(x) >= 0.05)) };
}
const snapshot = (s) => ({ rejting: s.rejting, jedinstvo: s.jedinstvo, budzet: s.budzet, delegati: s.delegati, bdp: s.bdp, deficit: s.deficit, dug: s.dug });

// ---- The government falls -------------------------------------------------
function fall(state, kako) {
  const o = state.oporba;
  if (o.pad) return;
  o.pad = kako;
  o.padovi++;
  note(state, 'sabor', 'Vlada je pala.');
}
export function openFall(state) {
  state.ekran = { vrsta: 'padVlade', kako: state.oporba.pad, kasno: state.vlada.tromjesecje >= 13 };
}
// Talks in the middle of a term start warmer with those the player has courted.
export function warmTalks(state) {
  const t = state.pregovori;
  t.srednji = true;
  t.krug = 3;
  for (const [id, a] of Object.entries(t.akteri)) a.interes = round1(a.interes + 6 + (state.predsjednik.odnos === 'nas' ? D.izbori.predsjednicki.pomocPriVecini : 0) + 4 * (state.oporba.partneri[id]?.naklonost || state.oporba.bivsi?.[id] || 0));
}
// The talks failed: the old majority glues itself together again.
export function patchRivals(state, signed) {
  const o = state.oporba;
  Object.assign(o, formRivals(state, signed), { pad: null, sastavi: o.sastavi + 1 });
  state.vlada.javnost = Math.max(state.vlada.javnost, 46);
  Object.assign(state, { faza: 'oporba', pregovori: null, kabinet: null, red: [] });
  note(state, 'koalicija', 'Druga Vlada istog saziva ima većinu.');
}

// ---- Elections ------------------------------------------------------------
// Elections are always in spring, so an early vote waits for the end of the political year.
// Local or presidential elections on the way are still played: then true is returned.
export function waitForSpring(state) {
  const v = state.vlada;
  state.oporba.raspisani = true;
  while (v.tromjesecje % 4 !== 0 && v.tromjesecje < TERM) {
    v.tromjesecje++;
    closeCountry(state);
    state.red = dueElections(state).flatMap(raceSteps);
    if (state.red.length) return true;
  }
  return false;
}
export function endOpposition(state) {
  const o = state.oporba;
  const v = state.vlada;
  const r = R();
  const early = v.tromjesecje < TERM;
  const popis = o.ciljevi.map((g) => ({ naziv: goalTitle(g), postignuto: goalMet(state, g), sada: round1(goalNow(state, g)) }));
  const done = popis.filter((g) => g.postignuto).length;
  const own = D.stranke.liste[ownList(state)];
  const k = r.kampanja;
  const parts = {
    vlada: round1(k.osnova + (50 - v.javnost) * k.javnost), rejting: round1((state.rejting - own.anketa) * k.rejting),
    program: round1(o.program * r.ucinci.program.kampanja), ciljevi: round1(done * r.ciljKampanja),
  };
  const bonus = round1(clamp(Object.values(parts).reduce((a, b) => a + b, 0), k.najmanje, k.najvise));
  state.brojac.oporbaCiljevi += done;
  if (popis.length && done === popis.length) mark(state, 'ciljOporbe');
  note(state, 'izbori', `${early ? 'Raspisani su prijevremeni izbori' : 'Kraj mandata tuđe Vlade'}. U oporbi: ${o.tromjesecja} tromj., vlastitih zakona ${o.zakoni}.`);
  state.sjena = o.sjena;
  nextTerm(state);
  state.faza = 'priprema';
  state.rejting = round1(clamp(state.rejting, 5, 45));
  state.polazniRejting = state.rejting;
  state.pocetniBonus = bonus;
  state.protivnik = round1(clamp(D.stranke.liste[party(state).protivnickaLista].anketa + (v.javnost - 48) * 0.08, 10, 45));
  state.polazniProtivnik = state.protivnik;
  state.budzet = clamp(Math.max(state.budzet, party(state).polazno.budzet));
  state.imidz = clamp(Math.round(state.imidz * 0.6 + 20));
  state.jedinstvo = clamp(Math.round(state.jedinstvo * 0.7 + 18));
  // Growth decisions stay in the country's books whoever wins.
  state.odgode = growthOnly(state, v.tromjesecje);
  state.oporba = null;
  state.ekran = { vrsta: 'ocjenaOporbe', prijevremeni: early, popis, dijelovi: parts, bonus };
}
const growthOnly = (state, passed) => state.odgode.filter((o) => o.ucinci.bdp).map((o) => ({ ...o, faza: 'vladanje', ucinci: { bdp: o.ucinci.bdp }, kad: o.kad - passed }));

// The player governs again.
export function returned(state) {
  if (!state.oporbaZaredom) return;
  state.oporbaZaredom = 0;
  mark(state, 'izOporbe');
  state.brojac.povratci++;
  note(state, 'koalicija', 'Povratak iz oporbe na vlast.');
  const ready = (state.oporba?.sjena ?? state.sjena ?? 0) * R().ucinci.sjena.povratak;
  state.vlada.javnost = clamp(round1(state.vlada.javnost + ready));
  if (state.oporba) state.odgode = growthOnly(state, 0);
  state.oporba = null;
  state.sjena = 0;
}
export function oppositionScore(state) {
  const b = state.brojac;
  const p = R().bodovi;
  return b.oporba * p.tromjesecje + b.oporbaZakoni * p.zakon + b.oporbaCiljevi * p.cilj + b.srusene * p.pad + b.povratci * p.povratak;
}
