// Goals for the term: an offer of six, three chosen, judged by the voters at the end.
import { D } from './data.js';
import { clamp, rand, round1 } from './rng.js';
import { dueElections } from './midterm.js';
import { mark, note } from './chronicle.js';

const R = () => D.ciljevi.pravila;
const def = (id) => D.ciljevi.ciljevi.find((g) => g.id === id);
const f = (v) => String(round1(v)).replace('.', ',');
const country = (kod) => D.bdp.drzave.find((c) => c.kod === kod);
const inTerm = (state, vrsta) => state.medjuizbori.filter((x) => x.vrsta === vrsta && x.mandat === state.mandat);

// Every measure gives the value now, the direction and whether a miss is final.
const least = (now) => ({ sada: now, vise: true });
const most = (now, konacno = false) => ({ sada: now, vise: false, konacno });
const MEASURE = {
  dug: (s) => most(s.dug),
  deficit: (s) => most(s.deficit),
  bdp: (s) => least(s.bdp),
  drzava: (s, g) => least(s.bdp - s.europa.v[g.drzava]),
  zakoni: (s) => least(s.zakoni.filter((z) => z.mandat === s.mandat).length),
  reforme: (s) => least(s.reforme.filter((r) => r.mandat === s.mandat && r.razina === 1).length),
  smjene: (s) => most(s.vlada.smjene || 0, true),
  izbori: (s, g) => { const list = inTerm(s, def(g.id).izbori); return { sada: list.some((x) => x.ocjena === 'dobro') ? 1 : 0, vise: true, konacno: list.length > 0 }; },
  javnost: (s) => least(s.vlada.javnost),
  bruxelles: (s) => least(s.vlada.bruxelles),
  proracun: (s) => least(s.vlada.proracun),
  obecanja: (s, g) => least(s.obecanja.filter((o) => o.status === 'ispunjeno').length - (g.pocetak || 0)),
  partneri: (s) => most(s.vlada.otisli || 0, true),
  povjerenje: (s) => most(s.vlada.glasanja || 0, true),
  proracuni: (s) => most(s.vlada.drugoCitanje || 0, true),
  jedinstvo: (s) => least(s.jedinstvo),
  delegati: (s) => most(s.delegati),
  migracije: (s) => least(s.stanovnistvo.migracije),
  postupak: (s) => most(s.fiskalno.postupak || s.oznake[`postupakUMandatu${s.mandat}`] ? 1 : 0, true),
  izlaz: (s, g) => least(s.fiskalno.izlazi - (g.pocetak || 0)),
};
const ZERO = ['smjene', 'partneri', 'povjerenje', 'proracuni', 'postupak'];

// Fixes the target from the state of the country now. Null when the goal makes no sense.
export function build(state, d) {
  const g = { id: d.id, tezina: d.tezina };
  if (d.mjera === 'obecanja') g.pocetak = state.obecanja.filter((o) => o.status === 'ispunjeno').length;
  if (d.mjera === 'izlaz') { if (!state.fiskalno.postupak) return null; g.pocetak = state.fiskalno.izlazi; }
  if (d.mjera === 'drzava') {
    // A country we would not pass anyway, but can with better growth.
    const c = D.bdp.drzave.filter((x) => x.eu && x.kod !== 'HR').map((x) => ({ x, jaz: state.europa.v[x.kod] + x.trend * 4 - state.bdp }))
      .filter((y) => state.europa.v[y.x.kod] > state.bdp + 0.2 && y.jaz > 0.3 && y.jaz < 3.4).sort((a, b) => a.jaz - b.jaz)[0];
    if (!c) return null;
    g.drzava = c.x.kod;
    if (c.jaz > 2) g.tezina = 3;
  }
  if (d.mjera === 'dug' && state.dug < 35) return null;
  g.cilj = d.pomak !== undefined ? round1(MEASURE[d.mjera](state, g).sada + d.pomak) : d.iznos ?? (ZERO.includes(d.mjera) ? 0 : d.mjera === 'drzava' ? 0 : 1);
  if (d.mjera === 'dug' || d.mjera === 'bdp') g.cilj = Math.round(g.cilj * 2) / 2;
  // Too few chances left: other elections already behind us, too many laws for the time that remains, too few promises.
  const left = 16 - state.vlada.tromjesecje;
  if (d.mjera === 'izbori' && (inTerm(state, d.izbori).length || !comes(state, d.izbori))) return null;
  if (['zakoni', 'reforme'].includes(d.mjera) && MEASURE[d.mjera](state, g).sada + (left / 4) * (d.mjera === 'zakoni' ? 2 : 1) < g.cilj) return null;
  if (d.mjera === 'reforme' && D.teme.teme.length - state.reforme.filter((r) => r.razina === 1).length < g.cilj) return null;
  if (d.mjera === 'obecanja' && state.obecanja.filter((o) => o.status !== 'ispunjeno').length < g.cilj) return null;
  if (d.mjera === 'postupak' && state.fiskalno.postupak) return null;
  if (d.mjera === 'partneri' && !Object.keys(state.vlada.partneri).length) return null;
  const p = progress(state, g);
  // Goals about keeping something clean hold at the start by nature; the others must still be ahead.
  if (p.propalo || (p.postignuto && !p.cuva)) return null;
  return g;
}
// Is this election still to come before the term ends?
function comes(state, vrsta) {
  for (let q = state.vlada.tromjesecje; q <= 16; q++) if (dueElections({ ...state, vlada: { tromjesecje: q } }).includes(vrsta)) return true;
  return false;
}

export function offer(state) {
  const own = [];
  for (const d of D.ciljevi.ciljevi) {
    const g = build(state, d);
    if (!g) continue;
    // The party's own ground and the promised themes come up more often.
    const w = 1 + (d.stranke?.includes(state.stranka) ? 1 : 0) + (d.teme?.some((t) => state.teme.includes(t)) ? 1 : 0);
    own.push({ g, d, red: rand(state) ** (1 / w) });
  }
  own.sort((a, b) => b.red - a.red);
  const chosen = [];
  const take = (test, n) => { for (const x of own) if (n > 0 && test(x) && !chosen.some((c) => c.d.grupa === x.d.grupa)) { chosen.push(x); n--; } };
  take((x) => x.g.tezina === 1, 2);
  take((x) => x.g.tezina === 2, 2);
  take((x) => x.g.tezina === 3, 1);
  take(() => true, R().ponuda - chosen.length);
  return chosen.map((x) => x.g).sort((a, b) => a.tezina - b.tezina);
}
export const needsGoals = (state) => state.ciljevi.mandat !== state.mandat && state.vlada.tromjesecje <= R().zadnjiUlaz;
export function openGoals(state) { state.ekran = { vrsta: 'ciljevi', ponuda: offer(state) }; }
export function chooseGoals(state, ids) {
  const list = state.ekran.ponuda.filter((g) => ids.includes(g.id)).slice(0, R().bira);
  state.ciljevi.mandat = state.mandat;
  state.ciljevi.sada = list;
  note(state, 'odluka', `Ciljevi mandata: ${list.map((g) => goalName(g)).join('; ')}.`);
}

export function goalName(g) {
  return def(g.id).naziv.replace('{cilj}', f(g.cilj)).replace('{drzava}', g.drzava ? country(g.drzava).akuzativ : '');
}
export const goalText = (g) => def(g.id).opis;
// Where the goal stands now.
export function progress(state, g) {
  const d = def(g.id);
  const m = MEASURE[d.mjera](state, g);
  const ok = m.vise ? round1(m.sada) >= g.cilj && (d.mjera !== 'drzava' || m.sada > 0) : round1(m.sada) <= g.cilj;
  const UNIT = { dug: ' %', deficit: ' %', bdp: ' %', migracije: ' tisuća' };
  let tekst = `Sada: ${f(m.sada)}${UNIT[d.mjera] || ''}, cilj: ${f(g.cilj)}${UNIT[d.mjera] || ''}`;
  if (d.mjera === 'drzava') tekst = m.sada > 0 ? 'Trenutačno smo ispred.' : `Zaostatak: ${f(-m.sada)} boda`;
  if (d.mjera === 'izbori') tekst = m.konacno ? (ok ? 'Dobar rezultat je osvojen.' : 'Izbori su prošli bez dobrog rezultata.') : 'Izbori tek dolaze.';
  if (ZERO.includes(d.mjera) && g.cilj === 0) tekst = m.sada ? 'Prekršeno.' : 'Zasad se drži.';
  if (d.mjera === 'izlaz') tekst = ok ? 'Postupak je zatvoren.' : 'Postupak je još otvoren.';
  const failed = !ok && Boolean(m.konacno);
  return { postignuto: ok, propalo: failed, cuva: d.mjera !== 'izbori' && Boolean(m.konacno), tekst };
}

export const reward = (g) => ({ kampanja: R().kampanja[g.tezina], bodovi: R().bodovi[g.tezina] });
export const reviewDue = (state) => state.ciljevi.mandat === state.mandat && state.vlada.tromjesecje === R().pregled;
export const snapshotGoals = (state) => state.ciljevi.sada.map((g) => ({ naziv: goalName(g), tezina: g.tezina, ...progress(state, g) }));

// End of the term: the voters read the list. Returns the shift of the next campaign.
export function judge(state) {
  const c = state.ciljevi;
  if (c.mandat !== state.mandat || !c.sada.length) return null;
  const list = snapshotGoals(state).map((g, i) => ({ ...g, bonus: g.postignuto ? reward(c.sada[i]).kampanja.da : reward(c.sada[i]).kampanja.ne, bodovi: g.postignuto ? reward(c.sada[i]).bodovi : 0 }));
  const bonus = round1(clamp(list.reduce((s, g) => s + g.bonus, 0), -9, 14));
  const bodovi = list.reduce((s, g) => s + g.bodovi, 0);
  c.povijest.push({ mandat: state.mandat, ispunjeno: list.filter((g) => g.postignuto).length, od: list.length, bodovi });
  c.sada = [];
  const done = list.filter((g) => g.postignuto);
  mark(state, 'cilj', done.length);
  if (done.length === R().bira) mark(state, 'sviCiljevi');
  if (done.some((g) => g.tezina === 3)) mark(state, 'tezakCilj');
  for (const g of list) note(state, 'izbori', `Cilj mandata ${g.postignuto ? 'ispunjen' : 'nije ispunjen'}: ${g.naziv}.`);
  return { popis: list, bonus, bodovi };
}
export const goalScore = (state) => (state.ciljevi?.povijest || []).reduce((s, x) => s + x.bodovi, 0);
