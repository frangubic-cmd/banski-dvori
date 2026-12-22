// The party's own politics: delegates behind the rival, leadership elections and a split.
import { D } from './data.js';
import { between, clamp, pick, rand, round1 } from './rng.js';
import { party } from './text.js';
import { applyEffects } from './effects.js';
import { drawEvent, openEvent } from './events.js';
import { canReplace, leaveCabinet, putInCabinet, weakestMinistries } from './government.js';
import { mark, note } from './chronicle.js';
import { absolute } from './time.js';

const R = () => D.vodstvo_pravila;
const now = absolute;
export const rivalOf = (state) => party(state).rival;

// Quarterly drift: weak support and a divided party push delegates to the rival.
export function closeDelegates(state) {
  const k = R().kretanje;
  let d = k.osnova + (k.sredinaJavnosti - state.vlada.javnost) * k.javnost + (k.sredinaJedinstva - state.jedinstvo) * k.jedinstvo 
    + (k.sidro - state.delegati) * k.poVezi + between(state, -6, 6); // there are always some for and some against
  // A rival with a post has less time for the delegates.
  if (d > 0 && state.vodstvo.duznost) d *= k.uVladi;
  return applyEffects(state, { delegati: Math.round(clamp(d, ...k.granice)) });
}

// 'redovni', 'rani' or null. Regular elections come every four years, early ones when the rival is strong.
export function contestDue(state) {
  const r = R();
  if (state.vlada.tromjesecje % 16 === r.redovni) return 'redovni';
  if (state.delegati >= r.rani && now(state) - state.vodstvo.zadnje >= r.razmak && state.vlada.tromjesecje < 15) return 'rani';
  return null;
}
export function openLeadership(state, vrsta) {
  state.vodstvo.zadnje = now(state);
  state.vodstvo.izbori = vrsta;
  const inCabinet = Object.values(state.kabinet).includes(rivalOf(state));
  const post = state.vodstvo.duznost;
  // Never offer a post the rival already holds.
  const id = drawEvent(state, 'vodstvo', (e) => e.vrsta === 'uoci' && !(e.id === 'vo1' && (inCabinet || !weakestMinistries(state, 1).length)) && !(e.id === 'vo2' && post === 'Vlade') && !(e.id === 'vo3' && post === 'stranke'));
  note(state, 'stranka', vrsta === 'rani' ? `${D.lik[rivalOf(state)].ime} traži prijevremene izbore za vodstvo stranke.` : 'Raspisani su redovni izbori za vodstvo stranke.');
  openEvent(state, id, { kind: 'vodstvo', tokens: { delegati: state.delegati } });
  if (vrsta === 'rani') state.ekran.situacija = `Suparnik je skupio potpise za prijevremene stranačke izbore. ${state.ekran.situacija.replace('Bliže se izbori za vodstvo stranke. ', '')}`;
}
export const openFight = (state) => openEvent(state, drawEvent(state, 'vodstvo', (e) => e.vrsta === 'bitka'), { kind: 'vodstvo' });

// What the chosen answer really does. Returns ministers who changed.
export function afterLeadershipAnswer(state, id, index) {
  const tag = D.dogadjaj[id].inacice.vlada?.odgovori[index].oznaka; // events from opposition have none
  const rival = rivalOf(state);
  let changed = [];
  if (tag === 'ministar') { const r = weakestMinistries(state, 1)[0]; if (r) changed = putInCabinet(state, r, rival); }
  if (tag === 'potpredsjednikVlade') state.vodstvo.duznost = 'Vlade';
  if (tag === 'potpredsjednikStranke') state.vodstvo.duznost = 'stranke';
  if (tag === 'bitka') state.red.unshift({ k: 'vodstvoBitka' }, { k: 'vodstvoBitka' }, { k: 'vodstvoGlasanje' });
  else if (tag === 'izgon') { changed = removeRival(state, true); }
  else if (tag === 'vrati') state.vlada.vlastiti++;
  if (['ministar', 'potpredsjednikVlade', 'potpredsjednikStranke'].includes(tag)) state.red.unshift({ k: 'vodstvoGlasanje' });
  return changed;
}

// The rival leaves the party. With enough delegates a new party is born and takes MPs along.
function removeRival(state, pushed) {
  const r = R().raskol;
  const old = rivalOf(state);
  const support = state.delegati;
  const changed = leaveCabinet(state, Object.keys(state.kabinet).filter((x) => state.kabinet[x] === old && canReplace(state, x)));
  state.napustili = [...(state.napustili || []), old];
  const p = party(state);
  const taken = [p.lider, state.predsjednik.lik, ...Object.values(p.osoblje), ...state.napustili];
  const heirs = D.likovi.filter((c) => c.stranka === p.naziv && !c.izmisljen && !taken.includes(c.id)).sort((a, b) => b.poznatost - a.poznatost);
  state.suparnik = (heirs[0] || D.lik[p.osoblje.klub]).id;
  state.vodstvo.duznost = null;
  note(state, 'stranka', `${D.lik[old].ime} napušta stranku${pushed ? ' nakon sukoba s vodstvom' : ' nakon poraza'}.`);
  state.delegati = R().noviSuparnik;
  if (support >= r.najmanje && !state.raskol && rand(state) < (pushed ? 0.75 : R().izbori.odlazak)) {
    const hands = Math.min(r.najviseRuku, Math.max(1, Math.round((support * state.vlada.vlastiti) / (r.poRuci * 40))), state.vlada.vlastiti - 1);
    state.vlada.vlastiti -= hands;
    state.raskol = { lik: old, ruke: hands, mandat: state.mandat };
    note(state, 'stranka', `Osnovana je stranka “${r.ime}”. U klubu je ${hands} zastupnika manje.`);
    state.red.unshift({ k: 'raskol', ruke: hands });
  }
  return changed;
}
export function openSplit(state, hands) {
  const people = hands === 1 ? 'jedan zastupnik' : hands < 5 ? `${['', '', 'dvoje', 'troje', 'četvero'][hands]} zastupnika` : `${hands} zastupnika`;
  openEvent(state, 'vr1', { kind: 'vodstvo', tokens: { ljudi: people } });
}

// Delegates vote. More than half for the rival ends the game.
export function vote(state) {
  const r = R();
  const rival = rivalOf(state);
  const theirs = Math.round(clamp(state.delegati + between(state, -r.izbori.nesigurnost, r.izbori.nesigurnost), 40, 960));
  const won = theirs <= 500;
  const screen = { vrsta: 'stranacki', rival, za: 1000 - theirs, protiv: theirs, pobjeda: won, promjene: null, odlazi: false, novi: [] };
  note(state, 'stranka', `Izbori za vodstvo stranke: ${1000 - theirs} prema ${theirs}${won ? '' : ', izgubljeno vodstvo'}.`);
  if (won) {
    screen.promjene = applyEffects(state, r.pobjeda, { soften: false });
    mark(state, 'vodstvo');
    state.delegati = Math.round(theirs * r.slaganje);
    // A crushing defeat in an open contest may drive the rival out.
    if (theirs < r.izbori.ponizenje && !state.vodstvo.duznost && state.kabinet && !Object.values(state.kabinet).includes(rival) && rand(state) < r.izbori.odlazak) {
      state.delegati = Math.max(theirs, r.raskol.najmanje);
      screen.odlazi = true;
      screen.novi = removeRival(state, false);
    }
  }
  state.ekran = screen;
}
export const splitActive = (state) => Boolean(state.raskol) && state.mandat - state.raskol.mandat <= R().raskol.trajanje;
