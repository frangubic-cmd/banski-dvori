// The inbox of a period (campaign week, quarter in government or in opposition).
// A period is a list of items the player opens in any order. An item knows its category, the step
// that opens it and, for events, the card drawn in advance, so the list can show its title.
// The queue `state.red` stays for what must follow at once: consequences of the open item and interrupts.
import { D } from './data.js';
import { buildEvent, drawEvent } from './events.js';
import { fill } from './text.js';
import * as A from './affairs.js';
import * as F from './followups.js';
import * as O from './opponent.js';
import { questionTime } from './question.js';
import { growsWorse, price } from './neglect.js';

// ---- Drawing the event of a step in advance --------------------------------
const from = (pool, kind) => (state) => ({ id: drawEvent(state, pool), kind });
const DRAW = {
  fiksni: (s, st) => ({ id: st.id, kind: 'kampanja' }),
  nasumicni: from('kampanja_nasumicni', 'kampanja'),
  nastup: from('nastupi', 'nastup'),
  kriza: from('krize', 'kriza'),
  rast: from('rast', 'rast'),
  demografija: from('demografija', 'demografija'),
  konferencija: from('konferencije', 'konferencija'),
  vanjska: (s) => {
    const id = drawEvent(s, 'vanjska');
    // With an opposing president some matters have two voices.
    return { id, kind: 'vanjska', variant: s.predsjednik.odnos === 'kohabitacija' && D.dogadjaj[id].inacice.sukob ? 'sukob' : 'vlada' };
  },
  aktualni: questionTime,
  sjecanje: (s, st) => O.drawMemory(s, st.vrsta),
  protivnik: (s) => (O.moveDue(s) ? O.drawMove(s) : null),
  fiskalno: (s, st) => ({ id: st.id, kind: 'fiskalno' }),
  predsjednik: (s, st) => ({ id: st.id, kind: 'pantovcak' }),
  proracunDogadjaj: (s) => {
    const last = s.vlada.tromjesecje > 12;
    return { id: drawEvent(s, 'proracun', (e) => ['b5', 'b11'].includes(e.id) === last), kind: 'proracun' };
  },
  posebni: (s, st) => ({ id: drawEvent(s, 'posebni', (e) => (e.okidac || e.id) === st.id), kind: 'posebni', roles: st.roles, tokens: st.tokens, partner: st.partner }),
  utrkaDogadjaj: (s, st) => ({ id: drawEvent(s, 'medjuizbori', (e) => e.vrsta === st.vrsta), kind: 'utrka' }),
  oporbaDogadjaj: (s) => ({ id: drawEvent(s, 'oporba_dogadjaji', everydayOpposition(s)), kind: 'oporba' }),
  afera: (s) => A.drawChapter(s),
};
export const prepare = (state, step) => (DRAW[step.k] && !step.dog ? { ...step, dog: DRAW[step.k](state, step) } : step);
function everydayOpposition(state) {
  const first = state.oporba.tromjesecja === 1 && !state.odigrano.includes('opo1');
  const governed = (state.oznake.vlada || 0) > 0 || D.stranka[state.stranka].naVlasti;
  return (e) => (first ? e.vrsta === 'prvi' : !e.vrsta || (e.vrsta === 'bivsi' && governed));
}

// ---- Categories -----------------------------------------------------------
const POOL = {};
const poolOf = (id) => { if (!POOL[id]) for (const p of Object.keys(D.kategorije.skupine)) for (const e of D[p]) POOL[e.id] = p; return POOL[id]; };
// A follow-up belongs where its first event was.
export function categoryOfEvent(id, faza = 'vladanje') {
  const K = D.kategorije;
  let ev = D.dogadjaj[id];
  while (ev?.od) ev = D.dogadjaj[ev.od];
  const found = K.dogadjaji[ev?.okidac || ev?.id] || K.skupine[poolOf(ev?.id)];
  if (K.faze[faza]?.includes(found)) return found;
  return faza === 'kampanja' ? 'dogadjaji' : null;
}
export function categoryOf(state, step) {
  const id = step.dog?.id || (step.k === 'nastavak' ? step.id : null);
  return (id && categoryOfEvent(id, state.faza)) || D.kategorije.koraci[step.k] || D.kategorije.faze[state.faza][0];
}

// ---- Items ----------------------------------------------------------------
// Steps that only make sense right after the one before them.
const follows = (step, last) => (step.k === 'lokalniPlan' && last?.vrsta === 'utrka') || (['oporbaVodstvo', 'vodstvoGlasanje'].includes(step.k) && last?.vrsta === 'oporbaVodstvo');
const RACE = ['utrka', 'lokalniPlan', 'kandidat', 'utrkaDogadjaj', 'utrkaRezultat', 'krug'];

// Required, or optional with a deadline in periods. An event may have its own `rok` (0 = required).
function classify(item) {
  const { ref } = item;
  const own = D.dogadjaj[ref.dog?.id || ref.id];
  const rok = own?.rok ?? D.kategorije.neobavezno[`${item.vrsta}:${ref.id}`] ?? D.kategorije.neobavezno[item.vrsta] ?? 0;
  if (!rok) return;
  Object.assign(item, { obavezno: false, rok, zadano: own?.zanemareno ? own.id : item.vrsta, eskalacija: own?.zanemareno?.eskalacija?.vrsta || null, cijena: D.akcije.energija.tema });
}
export function addItem(state, raw, { nakon = null } = {}) {
  const ref = prepare(state, raw);
  const item = { id: `i${++state.brojStavki}`, kategorija: categoryOf(state, ref), vrsta: raw.k, ref, obavezno: true, rok: null, zadano: null, eskalacija: null, nakon, cijena: 0 };
  classify(item);
  state.inbox.push(item);
  return item;
}
export function addSteps(state, steps) {
  let last = null;
  let race = null;
  let budget = null;
  for (const step of steps) {
    if (follows(step, last)) { (last.ref.lanac ??= []).push(step); continue; }
    if (step.k === 'protivnik' && !O.moveDue(state)) continue;
    const nakon = step.k === 'proracun' ? budget : RACE.includes(step.k) && !['utrka', 'kandidat'].includes(step.k) ? race : null;
    last = addItem(state, step, { nakon });
    if (step.k === 'proracunDogadjaj') budget = last.id;
    if (RACE.includes(step.k)) race = last.id;
  }
}

export const ready = (state, item) => !item.nakon || !state.inbox.some((x) => x.id === item.nakon);
export const current = (state) => state.inbox.find((x) => x.id === state.otvorena) || null;
export const required = (state) => state.inbox.filter((x) => x.obavezno);
// Things change while an item waits: a partner may leave, a promise may be kept.
// A new president brings other questions than the one before.
const samePresident = (state, id) => !id || (D.dogadjaj[id]?.vrsta === 'naklonost') === (state.predsjednik.odnos === 'nas');
const stands = (state, item) => (item.vrsta === 'protivnik' ? O.moveDue(state) : item.vrsta === 'nastavak' ? F.stillDue(state, item.ref.id) : item.vrsta === 'predsjednik' ? samePresident(state, item.ref.id) : true);

// The event behind an item as it would open now, or null.
export function preview(state, item) {
  const { ref } = item;
  if (item.vrsta === 'nastavak') return F.stillDue(state, ref.id) ? buildEvent(state, ref.id, F.versionOf(state, ref.id)) : null;
  return ref.dog ? buildEvent(state, ref.dog.id, ref.dog) : null;
}
// Title and first sentence for the card in a category.
export function describe(state, item) {
  const { ref } = item;
  const e = preview(state, item);
  if (e) return { naslov: e.naslov, uvod: firstSentence(e.situacija), lik: e.donosi };
  if (item.vrsta === 'zakon') return { naslov: state.zakon?.naziv || 'Zakon', uvod: D.kategorije.naslovi.zakon[1] };
  const [naslov, uvod] = D.kategorije.naslovi[`${item.vrsta}:${ref.vrsta}`] || D.kategorije.naslovi[item.vrsta] || [item.vrsta, ''];
  return { naslov, uvod: fill(state, item.vrsta === 'proracun' && ref.citanje === 2 ? 'Prvo čitanje nije prošlo. Drugo je posljednje.' : uvod) };
}
const firstSentence = (t) => { const m = t.match(/^.{25,}?[.!?…](?=\s|$)/); const x = m ? m[0] : t; return x.length > 130 ? `${x.slice(0, 127).replace(/\s+\S*$/, '')}…` : x; };

// ---- The period -----------------------------------------------------------
export function openPeriod(state, steps) {
  state.razdoblje = true;
  state.otvorena = null;
  state.rijeseno = [];
  addSteps(state, steps);
}
// Everything pending falls away: power was lost, a term ended, a campaign begins.
export function clearInbox(state) { Object.assign(state, { inbox: [], razdoblje: false, otvorena: null, rijeseno: [] }); }

// The open item is done. It moves to the list of resolved ones.
export function finishItem(state) {
  const item = current(state);
  state.otvorena = null;
  if (!item) return;
  state.inbox = state.inbox.filter((x) => x !== item);
  if (item.zapis) state.rijeseno.push({ kategorija: item.kategorija, ...item.zapis });
}
export function prune(state) { state.inbox = state.inbox.filter((x) => stands(state, x)); }
// What was decided, for the list of resolved items and for the headlines.
export function record(state, naslov, odgovor, promjene = null) {
  const item = current(state);
  if (item && !state.ekran.prekid) item.zapis = { naslov, odgovor };
  if (promjene && Object.keys(promjene).length) state.naslovnice = [...state.naslovnice, { naslov, odgovor, promjene, rng: state.rng }].slice(-4);
}
// The next open item: what is required first, then the same category, then the nearest deadline.
export function nextItem(state, kategorija = null) {
  const order = D.kategorije.faze[state.faza] || [];
  // Among topics that may wait, the one whose silence costs most comes first.
  const urgency = (x) => 60 - Math.min(40, 5 * Object.values(price(state, x)).reduce((t, v) => t + Math.abs(v), 0)) - (growsWorse(x) ? 20 : 0) + x.rok * 10;
  const score = (x) => (x.obavezno ? 0 : 500 + urgency(x)) + (x.kategorija === kategorija ? 0 : x.obavezno ? 100 : 20) + order.indexOf(x.kategorija);
  return state.inbox.filter((x) => ready(state, x) && x.cijena <= state.energija.ima).sort((a, b) => score(a) - score(b))[0] || null;
}

// ---- Saves made before the inbox ------------------------------------------
const CLOSING = ['tjedan', 'tromjesecje', 'tromjesecjeOporbe'];
const AT_ONCE = ['provjera', 'ciljevi', 'vijesti', 'vodstvoBitka', 'vodstvoGlasanje', 'raskol', 'zakonGlasanje', 'zakonPotpis', 'oporbenoGlasanje'];
export function upgradeInbox(state) {
  if (state.inbox) {
    // Saves from the first version of the hub: everything was required.
    if (!state.eskalacije) state.inbox.forEach(classify);
    state.eskalacije ??= [];
    return;
  }
  state.eskalacije = [];
  Object.assign(state, { brojStavki: 0, novosti: null, naslovnice: [] });
  clearInbox(state);
  const end = state.red.findIndex((x) => CLOSING.includes(x.k));
  if (end < 0) return;
  // The rest of the queue becomes the inbox; what belongs to the open screen stays in the queue.
  const rest = state.red.slice(0, end);
  const now = [];
  const atOnce = (x) => AT_ONCE.includes(x.k) || x.vrsta === 'krug2' || (x.k === 'krug' && x.krug === 2) || (x.k === 'lokalniPlan' && state.ekran.vrsta === 'poruka');
  while (rest.length && atOnce(rest[0])) now.push(rest.shift());
  openPeriod(state, rest);
  state.red = now;
}
