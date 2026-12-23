// State machine. A period (week or quarter) is an inbox of items the player opens in any order, see
// inbox.js. `red` holds what must follow at once; when it is empty, next() returns to the hub.
// The whole game is one plain object, so it can be saved as JSON at any time.
import { D, partyInfo } from './data.js';
import { pick, rand, shuffle, round1, round2, clamp } from './rng.js';
import { party, fill } from './text.js';
import { applyEffects, takeDueDelayed, parliamentHands } from './effects.js';
import { answerEvent, openEvent } from './events.js';
import * as C from './campaign.js';
import { runElection, majorities } from './election.js';
import * as K from './coalition.js';
import * as G from './government.js';
import { eurostat, startEurope } from './europe.js';
import { upgrade } from './upgrade.js';
import * as M from './midterm.js';
import { affairDue, afterAffairAnswer, openAffair } from './affairs.js';
import * as I from './inbox.js';
import * as N from './neglect.js';
import * as A from './actions.js';
import * as E from './energy.js';
import { review } from './finance.js';
import * as Z from './laws.js';
import * as L from './leadership.js';
import * as F from './followups.js';
import * as O from './opponent.js';
import * as Goals from './goals.js';
import { mark, note } from './chronicle.js';
import { level } from './difficulty.js';
import { finish } from './ending.js';
import * as X from './opposition.js';
import { absolute, nextTerm } from './time.js';

export const VERSION = 1;

export function newGame(partyId, seed = Date.now() % 2147483647, tezina = 'normalno') {
  const p = D.stranka[partyId];
  const own = D.stranke.liste[p.lista];
  const state = {
    verzija: VERSION, rng: seed | 0, stranka: partyId, faza: 'priprema', mandat: 1, tjedan: 0,
    naVlasti: p.naVlasti, premijer: p.naVlasti, ...p.polazno,
    rejting: own.anketa, polazniRejting: own.anketa, pocetniBonus: 0,
    protivnik: D.stranke.liste[p.protivnickaLista].anketa, polazniProtivnik: D.stranke.liste[p.protivnickaLista].anketa,
    partneri: [], nositelji: {}, teme: [], ton: 'pozitivan', tjedneTeme: [], teren: [], prljavo: [], anketa: [],
    odnosi: {}, odgode: [], odigrano: [], obecanja: [], dnevnik: [], reforme: [],
    kabinet: null, vlada: null, izbori: null, pregovori: null,
    brojac: { mandati: 0, tromjesecja: 0, izbori: 0 }, red: [], ekran: { vrsta: 'priprema', korak: 0 },
  };
  state.tezina = tezina;
  for (const [k, v] of Object.entries(level(state).pocetak)) state[k] = round1(state[k] + v);
  state.polazniRejting = state.rejting;
  resetCampaign(state);
  state.nositelji = C.suggestCandidates(state);
  startEurope(state);
  return upgrade(state);
}

function resetCampaign(state) {
  state.teren = Array.from({ length: 10 }, () => ({ posjeti: 0, novac: 0 }));
  Object.assign(state, { tjedneTeme: [], prljavo: [], anketa: [], tjedan: 0, partneri: [], teme: [] });
}

export function startCampaign(state, { partneri, nositelji, teme, ton }) {
  Object.assign(state, { partneri, nositelji, teme, ton });
  state.faza = 'kampanja';
  C.applyPreparation(state);
  startWeek(state);
}

function startWeek(state) {
  state.tjedan++;
  const fixed = D.kampanja_fiksni.find((e) => e.tjedan === state.tjedan).id;
  const due = takeDueDelayed(state);
  const steps = [{ k: 'tema' }, { k: 'fiksni', id: fixed }];
  const exposed = C.exposure(state);
  if (exposed) steps.push({ k: 'posebni', id: exposed });
  // One more event a week: the street in odd weeks, the media in even ones.
  // The opponent's memory takes over the extra event in two weeks.
  const old = D.protivnik.pamti.tjedni.includes(state.tjedan) && O.remembers(state);
  const back = !old && state.mandat > 1 ? F.due(state, 'kampanja').find((x) => !waits(state, x.id)) : null;
  steps.push(old ? { k: 'sjecanje', vrsta: 'kampanja' } : back ? { k: 'nastavak', id: back.id } : { k: state.tjedan % 2 ? 'nasumicni' : 'nastup' });
  state.sazetak = [];
  begin(state, steps, due);
}

export function next(state) {
  started(state);
  const step = state.red.shift();
  if (!step) return state.razdoblje ? toHub(state) : afterQueue(state);
  return run(state, step);
}
const run = (state, step) => (step.k === 'provjera' ? checkSituation(state) : STEPS[step.k](state, step));

// ---- The hub --------------------------------------------------------------
// Opens a period: what has to come first (goals, the check of the majority), then the hub.
const FIRST = ['ciljevi', 'provjera', 'prekid'];
function begin(state, steps, due) {
  const n = state.novosti?.svjeze ? state.novosti : null;
  if (n) delete n.svjeze;
  state.novosti = due.length ? { vrsta: 'pocetak', ...n, vijesti: [...(n?.vijesti || []), ...due] } : n;
  E.startPeriod(state);
  steps.push(...N.escalations(state));
  I.openPeriod(state, steps.filter((x) => !FIRST.includes(x.k)));
  state.red = steps.filter((x) => FIRST.includes(x.k));
  next(state);
}
function toHub(state) {
  I.finishItem(state);
  I.prune(state);
  state.ekran = { vrsta: 'pregled' };
}
const started = (state) => { const item = I.current(state); if (item) item.poceto = true; };
export const { nextItem } = I;

export function openItem(state, id) {
  const item = state.inbox.find((x) => x.id === id);
  if (state.ekran.vrsta !== 'pregled' || !item || !I.ready(state, item) || !E.can(state, item.cijena)) return false;
  if (item.cijena) { E.spend(state, item.cijena); item.placeno = item.cijena; }
  state.otvorena = id;
  state.red = (item.ref.lanac || []).map((x) => ({ ...x }));
  run(state, item.ref);
  return true;
}
// A question can be put back as long as nothing was decided.
const OPENED = ['dogadjaj', 'tema', 'teren', 'zakoni', 'zakon', 'reforme', 'proracun', 'kandidat', 'poruka'];
export function canLeave(state) {
  const item = I.current(state);
  return Boolean(item) && !item.poceto && !state.ekran.prekid && OPENED.includes(state.ekran.vrsta);
}
export function leaveItem(state) {
  if (!canLeave(state)) return false;
  // Nothing was decided, so the energy comes back.
  const item = I.current(state);
  if (item.placeno) { if (item.ref.akcija) A.refund(state, item.ref.akcija, item.placeno); else E.spend(state, -item.placeno); delete item.placeno; }
  if (item.ref.akcija) state.inbox = state.inbox.filter((x) => x !== item);
  Object.assign(state, { otvorena: null, red: [], ekran: { vrsta: 'pregled' } });
  return true;
}
// The player's own moves. Laws and reforms have a screen of their own and are paid when something is chosen there.
export function act(state, id, cilj = null) {
  if (state.ekran.vrsta !== 'pregled') return false;
  const a = A.action(state, id);
  if (!a || A.blocked(state, id)) return false;
  if (a.ekran === 'kabinet') return false;
  if (!a.ekran) {
    const done = A.perform(state, id, cilj);
    if (!done) return false;
    state.red.unshift({ k: 'provjera' });
    next(state);
    return done;
  }
  const item = I.addItem(state, { k: a.ekran === 'reforme' ? 'reforma' : 'zakoni', akcija: id });
  Object.assign(item, { obavezno: false, rok: 1, cijena: 0 });
  return openItem(state, item.id);
}
function payFor(state) {
  const item = I.current(state);
  if (item?.ref.akcija) item.placeno = A.pay(state, item.ref.akcija);
}
// Closes the period. The overview is one screen of the engine; advance() goes on to the next period,
// where the same overview stands on the hub as news.
export const canEnd = (state) => state.ekran.vrsta === 'pregled' && !I.required(state).length;
export function endPeriod(state) {
  if (!canEnd(state)) return false;
  const last = lastPeriod(state);
  // What stayed without an answer takes its course before the period is counted up.
  const zanemareno = N.expire(state, last);
  if (state.faza === 'kampanja') for (const x of zanemareno) state.sazetak.push({ tekst: `Bez odgovora: ${x.izvor}`, promjene: x.promjene });
  if (last) I.clearInbox(state); else Object.assign(state, { razdoblje: false, otvorena: null, rijeseno: [] });
  run(state, state.faza === 'kampanja' ? { k: 'tjedan' } : state.faza === 'oporba' ? { k: 'tromjesecjeOporbe' } : { k: 'tromjesecje', eurostat: state.vlada.tromjesecje % 4 === 0 });
  state.ekran.zanemareno = zanemareno;
  state.novosti = last || state.ekran.pad ? null : { ...state.ekran, svjeze: true };
  return true;
}
const lastPeriod = (state) => (state.faza === 'kampanja' ? state.tjedan >= C.WEEKS : state.vlada.tromjesecje >= G.QUARTERS || Boolean(state.oporba?.pad));
export function advance(state) {
  if (endPeriod(state) && !lastPeriod(state)) next(state);
}

const STEPS = {
  vijesti: (s, st) => { s.ekran = { vrsta: 'vijesti', stavke: st.due }; },
  tema: (s) => { s.ekran = { vrsta: 'tema' }; },
  prekid: (s, st) => interrupt(s, st.special),
  // A repeated decision earlier in the same quarter moves its follow-up to a later date.
  nastavak: (s, st) => (F.stillDue(s, st.id) ? F.openFollowUp(s, st.id) : next(s)),
  posebni: (s, st) => openEvent(s, ...drawn(s, { ...st, tokens: { ruke: s.vlada ? parliamentHands(s) : 0, ...st.tokens } })),
  teren: (s) => { s.ekran = { vrsta: 'teren', plan: C.defaultTerrain(s) }; },
  // One overview a week: own moves, delayed news and the drift.
  tjedan: (s) => {
    const vijesti = s.tjedan < C.WEEKS ? takeDueDelayed(s, s.tjedan + 1) : [];
    const moves = s.sazetak || [];
    const week = C.closeWeek(s);
    s.sazetak = [];
    s.ekran = { vrsta: 'tjedan', ...week, stavke: [...moves, ...week.stavke], vijesti };
  },
  debataUvod: (s) => { s.ekran = { vrsta: 'poruka', slika: 'studio', naslov: 'Završno TV sučeljavanje', tekst: fill(s, 'Sedam pitanja, dva stola i cijela zemlja pred ekranom. Preko puta vas je {protivnik}. Nakon ovoga više nema popravka.'), gumb: 'U studio' }; },
  debata: (s, st) => openEvent(s, st.id, { kind: 'debata' }),
  izbori: (s) => holdElection(s),
  eurostat: (s) => { s.ekran = eurostat(s); },
  utrka: (s, st) => M.openRace(s, st.vrsta),
  lokalniPlan: (s) => M.openLocalPlan(s),
  utrkaDogadjaj: (s, st) => { s.utrka ??= { vrsta: st.vrsta, zalet: 0 }; openEvent(s, ...drawn(s, st)); },
  utrkaRezultat: (s, st) => (st.vrsta === 'lokalni' ? M.localResult(s) : M.europeanResult(s)),
  kandidat: (s) => M.openCandidates(s),
  krug: (s, st) => (st.krug === 1 ? M.firstRound(s) : M.secondRound(s)),
  protivnik: (s, st) => (O.moveDue(s) ? openEvent(s, ...drawn(s, st)) : next(s)),
  oporbenoGlasanje: (s, st) => {
    const vote = O.noConfidence(s, st.force);
    if (!vote.prosla) { X.lose(s, 'nepovjerenje', { ruke: vote.ruke }); return; }
    mark(s, 'prezivio');
    note(s, 'sabor', `Prijedlog oporbe o nepovjerenju je pao. Vlada ima ${vote.ruke} ruku.`);
    s.ekran = { vrsta: 'poruka', slika: 'sabor', naslov: 'Prijedlog oporbe je pao', tekst: `Uz Vladu je ostalo ${vote.ruke} zastupnika.${vote.izostali.length ? ` Na glasanje nije došao partner: ${vote.izostali.join(', ')}.` : ' Partneri su došli svi i sjeli blizu.'} Plava mapa vraća se u ormar.`, promjene: O.survived(s), gumb: 'Dalje', prekid: true };
  },
  ciljevi: (s) => Goals.openGoals(s),
  zakoni: (s) => { s.ekran = { vrsta: 'zakoni' }; },
  zakon: (s) => Z.showLaw(s),
  zakonGlasanje: (s) => Z.voteLaw(s),
  zakonPotpis: (s) => Z.enact(s),
  vodstvo: (s, st) => L.openLeadership(s, st.vrsta),
  vodstvoBitka: (s) => L.openFight(s),
  vodstvoGlasanje: (s) => L.vote(s),
  raskol: (s, st) => L.openSplit(s, st.ruke),
  afera: (s, st) => openAffair(s, I.prepare(s, st).dog),
  reforma: (s) => { s.ekran = { vrsta: 'reforme' }; },
  proracun: (s, st) => { s.ekran = { vrsta: 'proracun', citanje: st.citanje || 1, plan: st.plan, propao: st.propao }; },
  // One overview a quarter: Eurostat, drift and the news that open the next quarter.
  oporbaVodstvo: (s) => { s.vodstvo.zadnje = absolute(s); X.openContestEvent(s); },
  tromjesecjeOporbe: (s) => X.closeQuarter(s),
  tromjesecje: (s, st) => {
    const izvjesce = st.eurostat ? eurostat(s) : null;
    const start = snapshot(s);
    const stavke = G.closeQuarter(s);
    const oporba = O.closeOpponent(s);
    const vijesti = s.vlada.tromjesecje < G.QUARTERS ? takeDueDelayed(s, s.vlada.tromjesecje + 1) : [];
    s.ekran = { vrsta: 'tromjesecje', stavke, vijesti, izvjesce, oporba, ciljevi: Goals.reviewDue(s) ? Goals.snapshotGoals(s) : null, ukupno: difference(start, snapshot(s)) };
  },
};

// Every step whose event is drawn in advance opens the same way.
const drawn = (state, step) => { const { dog } = I.prepare(state, step); return [dog.id, dog]; };
for (const k of ['fiksni', 'nasumicni', 'nastup', 'demografija', 'vanjska', 'kriza', 'rast', 'sjecanje', 'fiskalno', 'predsjednik', 'konferencija', 'aktualni', 'proracunDogadjaj', 'oporbaDogadjaj', 'eskalacija']) STEPS[k] = (s, st) => openEvent(s, ...drawn(s, st));

const snapshot = (s) => ({ javnost: s.vlada.javnost, proracun: s.vlada.proracun, bruxelles: s.vlada.bruxelles, jedinstvo: s.jedinstvo, delegati: s.delegati, bdp: s.bdp, deficit: s.deficit, dug: s.dug });
const difference = (a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, ['bdp', 'deficit'].includes(k) ? round2(b[k] - a[k]) : round1(b[k] - a[k])]).filter(([, v]) => v));

function afterQueue(state) {
  if (state.faza === 'kampanja') {
    if (state.tjedan < C.WEEKS) return startWeek(state);
    state.red = [{ k: 'debataUvod' }, ...D.debata.map((d, i) => (i === 3 && O.remembers(state) ? { k: 'sjecanje', vrsta: 'debata' } : { k: 'debata', id: d.id })), { k: 'izbori' }];
    // Debate happens after the campaign weeks, so mark it as done.
    state.tjedan = C.WEEKS + 1;
    if (state.debataGotova === state.mandat) return holdElection(state);
    state.debataGotova = state.mandat;
    // Consequences that would arrive after election day land before the debate.
    const due = takeDueDelayed(state, Infinity);
    if (due.length) state.red.unshift({ k: 'vijesti', due });
    return next(state);
  }
  if (state.faza === 'pregovori') return toTalks(state);
  if (state.faza === 'vladanje') {
    if (state.vlada.tromjesecje >= G.QUARTERS) return endTerm(state);
    return startQuarter(state);
  }
  if (state.faza === 'oporba') {
    if (state.oporba.raspisani) return earlyElection(state);
    if (state.oporba.pad) return X.openFall(state);
    if (state.vlada.tromjesecje >= G.QUARTERS) return earlyElection(state);
    return begin(state, X.startQuarter(state), []);
  }
  return undefined;
}

// ---- Theme, terrain -------------------------------------------------------
export function pickTheme(state, id) {
  const promjene = C.chooseTheme(state, id);
  (state.sazetak ??= []).push({ tekst: `Tema tjedna: ${D.tema[id].naziv}`, promjene });
  I.record(state, 'Tema tjedna', D.tema[id].naziv);
  next(state);
}
// The old plan of the week, for saves that still have it.
export function confirmTerrain(state, plan) {
  const promjene = C.applyTerrain(state, plan);
  (state.sazetak ??= []).push({ tekst: 'Lider na terenu i novac po jedinicama', promjene });
  I.record(state, 'Teren', 'Plan tjedna je na snazi.');
  next(state);
}

// Special events with the same trigger work the same way.
const trigger = (id) => D.dogadjaj[id]?.okidac || id;

// ---- Answers --------------------------------------------------------------
export function answer(state, index) {
  const { podvrsta, uloge } = state.ekran;
  const id = trigger(state.ekran.id);
  // A reform is a bill first. Its effects come only if the Sabor passes it.
  if (podvrsta === 'reforma') state.pokusaji[D.dogadjaj[state.ekran.id].tema] = F.today(state);
  if (podvrsta === 'reforma' && index < 2) { toSabor(state, state.ekran.naslov, () => Z.openReformLaw(state, index)); return; }
  started(state);
  if (podvrsta === 'nastavak') F.closeFollowUp(state, state.ekran.id);
  const { prekid } = state.ekran;
  answerEvent(state, index);
  if (prekid) state.ekran.prekid = true;
  I.record(state, state.ekran.naslov, state.ekran.odgovor, state.ekran.promjene);
  if (podvrsta === 'veto') Z.afterVetoAnswer(state, id, index);
  const tema = F.finishes(id, index);
  if (tema) { state.reforme = state.reforme.filter((r) => r.tema !== tema); state.ekran.ispunjeno = G.settlePromises(state, tema, 0); }
  if (podvrsta === 'vodstvo') state.ekran.novi = L.afterLeadershipAnswer(state, id, index);
  if (podvrsta === 'potez') O.afterMoveAnswer(state, id, index);
  if (podvrsta === 'afera') state.ekran.novi = afterAffairAnswer(state, id, index);
  // Answers that dismiss ministers really change the cabinet.
  if (index === 1 && id === 'x-ministar') state.ekran.novi = G.leaveCabinet(state, G.ministriesOf(state, uloge.nezadovoljnik));
  if (index === 1 && id === 'x-prosvjed') state.ekran.novi = G.leaveCabinet(state, G.weakestMinistries(state, 2));
  if (id === 'x-puc') state.red.unshift({ k: 'provjera' });
  else if (id === 'x-nepovjerenje') state.ekran.glasanje = true;
  else if (!state.red.some((r) => r.k === 'provjera') && !['vodstvo', 'veto', 'opstrukcija'].includes(podvrsta)) state.red.unshift({ k: 'provjera' });
}

const INTERRUPT = ['x-nepovjerenje', 'x-puc', 'x-partner', 'x-prosvjed', 'x-ministar'];
const interrupt = (state, special) => { STEPS.posebni(state, { ...special, k: 'posebni' }); state.ekran.prekid = true; };
// After every event: does the party or the majority still stand?
function checkSituation(state) {
  if (trigger(state.ekran.dogadjaj) === 'x-puc' && state.jedinstvo < 12) return finish(state, 'puc');
  if (state.faza === 'vladanje') {
    const gone = G.leavingPartners(state);
    if (gone.length) {
      state.vlada.otisli = (state.vlada.otisli || 0) + gone.length;
      state.red.unshift({ k: 'provjera' });
      note(state, 'koalicija', `Koaliciju napušta: ${gone.join(', ')}.`);
      state.ekran = { vrsta: 'poruka', slika: 'sabor', naslov: 'Partner napušta većinu', tekst: `${gone.join(', ')}: suradnja je završena. U Sabornici se premještaju stolci, a novinari ponovno broje ruke.`, gumb: 'Dalje', prekid: true };
      return undefined;
    }
    const special = G.pendingSpecial(state);
    // Money, EU funds and favours can wait on the desk; the rest interrupts whatever the player is doing.
    if (special && state.razdoblje && !INTERRUPT.includes(special.id)) { I.addItem(state, { ...special, k: 'posebni' }); return checkSituation(state); }
    if (special) return interrupt(state, special);
  } else if (state.faza === 'kampanja' && state.jedinstvo < 22 && state.tjedan <= C.WEEKS && (state.zadnjiPuc ?? -9) + 3 < state.tjedan + state.mandat * 20) {
    state.zadnjiPuc = state.tjedan + state.mandat * 20;
    return interrupt(state, { id: 'x-puc' });
  }
  return next(state);
}

export function continueGame(state) {
  started(state);
  if (state.ekran.vrsta === 'glasanje') { I.record(state, state.ekran.naziv, state.ekran.proslo ? 'Zakon je izglasan.' : 'Zakon je pao.', state.ekran.promjene || state.ekran.ishod?.promjene); if (!state.ekran.ishod && Z.afterVote(state)) return undefined; return next(state); }
  if (state.ekran.vrsta === 'stranacki' && !state.ekran.pobjeda) return finish(state, state.faza === 'oporba' ? 'vodstvoOporba' : 'vodstvo');
  if (state.ekran.glasanje) {
    const vote = G.confidenceVote(state);
    state.vlada.glasanja = (state.vlada.glasanja || 0) + 1;
    if (!vote.prosla) { X.lose(state, 'nepovjerenje', { ruke: vote.ruke }); return undefined; }
    mark(state, 'prezivio');
    note(state, 'sabor', `Vlada je preživjela glasanje o povjerenju s ${vote.ruke} ruku.`);
    state.red.unshift({ k: 'provjera' });
    state.ekran = { vrsta: 'poruka', slika: 'sabor', naslov: 'Vlada je preživjela', tekst: `Za povjerenje je glasalo ${vote.ruke} zastupnika. ${vote.nadeno ? `Pronađeno je još ${vote.nadeno} ruku izvan koalicije.` : 'Većina se ipak okupila.'} Do sljedećeg petka.`, gumb: 'Dalje', prekid: true };
    return undefined;
  }
  return next(state);
}

// ---- Election -------------------------------------------------------------
function holdElection(state) {
  state.izbori = runElection(state);
  state.brojac.izbori++;
  state.prvaOcjena ??= state.izbori.ocjena;
  state.brojac.mandati += party(state).lista === 'LIJEVI' ? state.izbori[party(state).id] : state.izbori.vlastiti;
  state.faza = 'izbori';
  const lista = state.izbori.mandati[party(state).lista];
  note(state, 'izbori', `Parlamentarni izbori: ${D.stranke.liste[party(state).lista].naziv} osvaja ${lista} mandata.`);
  state.red = [];
  state.ekran = { vrsta: 'izbornaNoc', otkriveno: 0, vecine: majorities(state.izbori) };
}
export function openPresident(state) {
  state.faza = 'pregovori';
  state.kabinet = null;
  K.startTalks(state);
  openEvent(state, 'x-mandat', { kind: 'predsjednik' });
}
export function toTalks(state) { state.ekran = { vrsta: 'pregovori' }; }

// ---- Coalition talks ------------------------------------------------------
// The answer of a partner is shown on the table itself, and an empty round closes on its own.
export function talk(state, id, accepted) {
  const yes = K.meet(state, id, accepted);
  const def = D.akter[id];
  showTalks(state, { lik: def.lik, potpis: yes, tekst: fill(state, yes ? def.prihvat : def.odbijanje) });
}
export function askDefector(state, id) {
  const ok = K.approachDefector(state, id);
  const ime = D.lik[id].ime;
  showTalks(state, { lik: id, potpis: ok, tekst: ok ? `${ime} potpisuje brzo i traži sporedni izlaz.` : `${ime} ipak ostaje gdje jest. O vašem pozivu već se šuška u hodniku.` });
}
function showTalks(state, zadnje) {
  state.ekran = { vrsta: 'pregovori', zadnje };
  if (state.pregovori.sastanci < 1) closeRound(state, zadnje);
}
export function backToTalks(state) { showTalks(state, null); }
export function closeRound(state, zadnje = null) {
  const t = state.pregovori;
  if (K.handsNow(t) >= K.MAJORITY) { state.ekran = { vrsta: 'pregovori', zadnje }; return; }
  const news = K.endRound(state);
  if (K.rivalHands(t) >= K.MAJORITY) { failTalks(state, 'protivnik'); return; }
  if (t.krug > D.pregovori.krugovi) { failTalks(state, state.izbori.ocjena < 25 ? 'izbori' : 'pregovori'); return; }
  state.ekran = { vrsta: 'pregovori', zadnje, vijest: news.join(' ') };
}
export function takeOffice(state) {
  state.ekran = { vrsta: 'sastav', gov: K.formGovernment(state) };
}
// The player confirms who leads each ministry and the government takes office.
export function confirmCabinet(state, cabinet) {
  const gov = state.ekran.gov;
  const od = state.oporba ? state.vlada.tromjesecje : 0; // a new majority inherits the running term
  const costs = G.startGovernment(state, { ...gov, cabinet, od });
  X.returned(state);
  state.pregovori = null;
  state.red = [];
  mark(state, 'vlada');
  note(state, 'koalicija', `Prisega nove Vlade. Partneri: ${Object.keys(state.vlada.partneri).map((x) => partyInfo(x).naziv).join(', ') || 'nema ih'}.`);
  const title = state.premijer ? (D.lik[party(state).lider].spol === 'z' ? 'premijerka' : 'premijer') : (D.lik[party(state).lider].spol === 'z' ? 'potpredsjednica Vlade' : 'potpredsjednik Vlade');
  state.ekran = { vrsta: 'poruka', slika: 'dvori', naslov: 'Prisega u Saboru', tekst: `${D.lik[party(state).lider].ime}, ${title}. Većina broji ${parliamentHands(state)} ruku. Na stolu vas čekaju ključevi, čestitke i popis svega što ste obećali.`, promjene: costs, gumb: 'Preuzmi dužnost' };
}

// ---- Governing ------------------------------------------------------------
// How many everyday events fit: fewer when the quarter is full anyway, and sometimes it is just calm.
// What was carried over from the last quarter takes its place too.
const waits = (state, id) => state.inbox.some((x) => x.vrsta === 'nastavak' && x.ref.id === id);
function room(state, busy) {
  const calm = rand(state) < D.tempo.mirno;
  return Math.max(D.tempo.najmanje, (busy || calm ? D.tempo.mjestaMirno : D.tempo.mjesta) - state.inbox.length);
}
// Everyday events in order of importance. Those that do not fit are simply not told.
function everyday(state, q) {
  const l = level(state);
  const list = [];
  if (O.moveDue(state)) list.push({ k: 'protivnik' });
  // Earlier decisions come before anything random.
  const back = F.due(state).filter((x) => !waits(state, x.id));
  list.push(...back.slice(0, back.length > 2 ? 2 : 1).map((x) => ({ k: 'nastavak', id: x.id })));
  const affair = affairDue(state);
  if (affair) list.push({ k: 'afera' });
  if (!l.mirnaCetvrt || rand(state) >= l.mirnaCetvrt) list.push({ k: 'kriza' });
  if (l.dodatnaKriza && rand(state) < l.dodatnaKriza) list.push({ k: 'kriza' });
  const fromPresident = M.dueElections(state).includes('predsjednicki') ? null : M.presidentEvent(state, rand(state));
  if (fromPresident) list.push({ k: 'predsjednik', id: fromPresident });
  if (q % 2 === 1) list.push({ k: 'vanjska' });
  if (q % 4 === 0) list.push({ k: 'demografija' });
  // Question time and the press take turns.
  list.push(...(q % 4 === 1 || q % 4 === 2 ? [{ k: 'aktualni' }, { k: 'konferencija' }] : [{ k: 'konferencija' }, { k: 'aktualni' }]));
  return list;
}
function startQuarter(state) {
  state.vlada.tromjesecje++;
  const q = state.vlada.tromjesecje;
  const steps = [];
  const due = takeDueDelayed(state);
  if (Goals.needsGoals(state)) steps.push({ k: 'ciljevi' });
  steps.push({ k: 'provjera' });
  const fiscal = review(state);
  if (fiscal) steps.push({ k: 'fiskalno', id: fiscal });
  const contest = L.contestDue(state);
  const races = M.dueElections(state);
  if (q % 4 === 2) steps.push({ k: 'proracunDogadjaj' }, { k: 'proracun' });
  // Party elections take the place of the growth event.
  if (contest) steps.push({ k: 'vodstvo', vrsta: contest });
  else if (q % 4 === 0) steps.push({ k: 'rast' });
  steps.push(...everyday(state, q).slice(0, room(state, contest || races.length)));
  for (const vrsta of races) steps.push(...M.raceSteps(vrsta));
  begin(state, steps, due);
}

export function startReform(state, tema) {
  if (!tema) { next(state); return; }
  payFor(state);
  openEvent(state, D.tema[tema].reforma, { kind: 'reforma' });
}
export function proposeLaw(state, id) {
  if (!id) { next(state); return; }
  payFor(state);
  toSabor(state, 'Novi zakon', () => Z.openLaw(state, id));
}
// The proposal is done and the vote becomes an item of its own, so the player can go and look for hands first.
function toSabor(state, naslov, open) {
  const now = I.current(state);
  open();
  if (!now) return;
  now.zapis = { naslov, odgovor: `U Sabor ide: ${state.zakon.naziv}.` };
  I.finishItem(state);
  state.otvorena = I.addItem(state, { k: 'zakon' }).id;
}
export function submitLaw(state, concessions) { started(state); Z.submitLaw(state, concessions); }
export function withdrawLaw(state) { started(state); I.record(state, state.zakon.naziv, 'Prijedlog je povučen.'); Z.withdraw(state); }
// A half-done reform comes back by itself, a rejected one can be tried again in the next term.
export function availableReforms(state) {
  const open = D.teme.teme.filter((t) => !state.reforme.some((r) => r.tema === t.id && r.razina === 1));
  const rested = open.filter((t) => F.today(state) - (state.pokusaji[t.id] ?? -99) >= (state.reforme.some((r) => r.tema === t.id) ? 24 : 14));
  return rested.length ? rested : open;
}

export function submitBudget(state, plan) {
  const vote = G.budgetVotes(state, plan);
  if (vote.za >= 76) {
    if (state.ekran.citanje === 1) mark(state, 'proracunIzPrve');
    note(state, 'sabor', `Proračun je prošao s ${vote.za} glasova${state.ekran.citanje === 2 ? ' u drugom čitanju' : ''}.`);
    started(state);
    const changes = G.passBudget(state, plan);
    I.record(state, 'Državni proračun', `Za je glasalo ${vote.za} zastupnika.`, changes);
    state.red.unshift({ k: 'provjera' });
    state.ekran = { vrsta: 'poruka', slika: 'sabor', naslov: 'Proračun je prošao', tekst: `Za je glasalo ${vote.za} zastupnika. Ministri čestitaju jedni drugima, a zatim odmah traže rebalans.`, promjene: changes, gumb: 'Dalje' };
  } else if (state.ekran.citanje === 1) {
    O.remember(state, 'proracun', 'proračun koji nije prošao u prvom čitanju');
    state.vlada.drugoCitanje = (state.vlada.drugoCitanje || 0) + 1;
    state.ekran = { vrsta: 'proracun', citanje: 2, plan, propao: vote };
    // The second reading can wait while the player talks to the partners.
    const item = I.current(state);
    if (item) Object.assign(item.ref, { citanje: 2, plan, propao: vote });
  } else X.lose(state, 'proracun');
}

export function reshuffle(state, resor, id) {
  if (A.blocked(state, 'rekonstrukcija')) return null;
  A.pay(state, 'rekonstrukcija');
  const promjene = G.replaceMinister(state, resor, id);
  A.log(state, 'rekonstrukcija', { tekst: pick(state, A.action(state, 'rekonstrukcija').uspjehTekst), promjene });
  return promjene;
}

// ---- New term -------------------------------------------------------------
function endTerm(state) {
  const v = state.vlada;
  const p = party(state);
  const own = D.stranke.liste[p.lista];
  mark(state, 'mandat');
  if (!v.smjene) mark(state, 'bezSmjene');
  if (!state.fiskalno.postupak && !state.oznake['postupakUMandatu' + state.mandat]) mark(state, 'bezPostupka');
  if (state.predsjednik.odnos === 'kohabitacija') mark(state, 'kohabitacija');
  note(state, 'izbori', `Kraj ${state.mandat}. mandata. Javnost ${Math.round(v.javnost)}, BDP ${String(round1(state.bdp)).replace('.', ',')} % prosjeka EU-a.`);
  const goals = Goals.judge(state);
  const mood = v.javnost - 48;
  nextTerm(state);
  state.niz++;
  state.faza = 'priprema';
  state.rejting = round1(clamp(own.anketa + mood * 0.12, 5, 45));
  state.polazniRejting = state.rejting;
  // A good term lifts the starting position, a bad one lowers it.
  state.pocetniBonus = round1(clamp(mood * 0.45, -18, 14) - 11 * state.niz + (goals?.bonus || 0) + state.suprotna.program);
  state.protivnik = round1(clamp(D.stranke.liste[p.protivnickaLista].anketa - mood * 0.08, 10, 45));
  state.polazniProtivnik = state.protivnik;
  state.budzet = clamp(p.polazno.budzet + 5);
  state.imidz = clamp(Math.round(state.imidz * 0.4 + 30));
  state.jedinstvo = clamp(Math.round(state.jedinstvo * 0.6 + 24));
  resetCampaign(state);
  // Growth decided late in the term still arrives, if the player governs again.
  state.odgode = state.odgode.filter((o) => o.faza === 'vladanje' && o.ucinci.bdp)
    .map((o) => ({ ...o, ucinci: { bdp: o.ucinci.bdp }, kad: o.kad - G.QUARTERS }));
  state.obecanja.forEach((o) => { if (o.status === 'otvoreno') { o.status = 'iznevjereno'; O.remember(state, 'obecanje', `obećanje “${o.tekst}”, neispunjeno`); } });
  state.suprotna.plan = null;
  state.suprotna.program = 0;
  state.suprotna.opstrukcija = 0;
  state.nositelji = C.suggestCandidates(state);
  state.ekran = goals ? { vrsta: 'ocjenaMandata', ...goals, mandat: state.mandat - 1 } : { vrsta: 'priprema', korak: 0, novi: true };
}
export { upgrade };
export function chooseGoals(state, ids) { Goals.chooseGoals(state, ids); next(state); }
export function toPreparation(state) { state.ekran = { vrsta: 'priprema', korak: 0, novi: true }; }
export function chooseCandidate(state, lik) { started(state); I.record(state, 'Utrka za Pantovčak', D.lik[lik].ime); M.chooseCandidate(state, lik); }
export function localPlan(state, counties) { I.record(state, 'Lokalni izbori', 'Plan kampanje je složen.'); M.chooseLocalPlan(state, counties); next(state); }

// ---- Opposition -----------------------------------------------------------
export const enterOpposition = X.enter;
export const endHere = (state) => finish(state, state.ekran.uzrok);
export function oppositionGoals(state, ids) { X.chooseGoals(state, ids); next(state); }
// After the government fell: try to build a majority in the same Sabor, or go to the voters.
export function newMajority(state) {
  I.clearInbox(state);
  state.faza = 'pregovori';
  state.kabinet = null;
  K.startTalks(state);
  X.warmTalks(state);
  toTalks(state);
}
// Early or regular, the way out of opposition leads through a campaign.
export function earlyElection(state) {
  if (X.waitForSpring(state)) { next(state); return; }
  X.endOpposition(state);
  resetCampaign(state);
  state.red = [];
  state.nositelji = C.suggestCandidates(state);
}
function failTalks(state, uzrok) {
  const t = state.pregovori;
  if (!t.srednji) { X.lose(state, uzrok); return; }
  X.patchRivals(state, t.protivnik.potpisali);
  state.ekran = { vrsta: 'poruka', slika: 'sabor', naslov: 'Vlada se sastavila bez vas', tekst: 'Potpisi su otišli na drugu stranu hodnika. Ista stranka dobila je novu većinu, a vi ostajete u oporbi. Stolci nisu ni stigli zahladiti.', gumb: 'Dalje' };
}
export const giveUp = (state) => finish(state, 'predaja');
export { shuffle };
