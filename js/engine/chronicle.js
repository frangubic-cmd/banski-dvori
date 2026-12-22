// The story of the whole game, line by line, and counters used by the achievements.
import { D } from './data.js';
import { party } from './text.js';
import { quarterName } from './government.js';
import { before, running } from './time.js';

const election = (state) => `proljeće ${2028 + before(state) / 4}.`;
export function calendar(state) {
  if (running(state)) return quarterName(state);
  return state.faza === 'kampanja' && state.tjedan <= 8 ? `${election(state)}, ${state.tjedan}. tjedan kampanje` : election(state);
}

export function note(state, vrsta, tekst) {
  (state.kronika ??= []).push({ vrsta, kad: calendar(state), tekst });
  if (state.kronika.length > 600) state.kronika.shift(); // very long games stay small enough to save
}
export function mark(state, key, by = 1) {
  state.oznake ??= {};
  state.oznake[key] = (state.oznake[key] || 0) + by;
}

const f = (state, key) => state.oznake?.[key] || 0;
const V = (state) => (state.faza === 'vladanje' ? state.vlada : null);
const won = (state, vrsta) => state.medjuizbori.some((x) => x.vrsta === vrsta && x.ocjena === 'dobro');
const reforms = (state) => state.reforme.length;
const kept = (state) => state.obecanja.filter((o) => o.status === 'ispunjeno').length;

// One rule per achievement in data/postignuca.json.
export const RULES = {
  prisega: (s) => f(s, 'vlada') > 0,
  premijer: (s) => Boolean(V(s)) && s.premijer,
  mandat: (s) => f(s, 'mandat') > 0,
  dvaMandata: (s) => f(s, 'mandat') > 1,
  dinastija: (s) => f(s, 'mandat') > 3,
  bezSmjene: (s) => f(s, 'bezSmjene') > 0,
  bezPostupka: (s) => f(s, 'bezPostupka') > 0,
  slovenija: (s) => s.europa.prekretnice.includes('SI') || f(s, 'prestigla-SI') > 0,
  prestigla: (s) => f(s, 'prestigla') > 0,
  petDrzava: (s) => f(s, 'prestigla') >= 5,
  bdp85: (s) => s.bdp >= 85,
  bdp90: (s) => s.bdp >= 90,
  nepovjerenje: (s) => f(s, 'prezivio') > 0,
  triNepovjerenja: (s) => f(s, 'prezivio') > 2,
  izlaz: (s) => s.fiskalno.izlazi > 0,
  malaRupa: (s) => s.deficit <= 2,
  dug: (s) => s.dug <= 52,
  pantovcak: (s) => s.medjuizbori.some((x) => x.vrsta === 'predsjednicki' && x.pobjeda),
  lokalni: (s) => won(s, 'lokalni'),
  europski: (s) => won(s, 'europski'),
  sviIzbori: (s) => won(s, 'lokalni') && won(s, 'europski') && won(s, 'predsjednicki'),
  kohabitacija: (s) => f(s, 'kohabitacija') > 0,
  afera: (s) => s.afere.sve.length > 0,
  triAfere: (s) => s.afere.sve.length > 2,
  ljubimac: (s) => Boolean(V(s)) && V(s).javnost >= 75,
  jedinstvo: (s) => Boolean(V(s)) && s.jedinstvo >= 65,
  bruxelles: (s) => Boolean(V(s)) && V(s).bruxelles >= 80,
  triReforme: (s) => reforms(s) > 2,
  osamReformi: (s) => reforms(s) > 7,
  obecanja: (s) => kept(s) > 4,
  proracuni: (s) => f(s, 'proracunIzPrve') > 3,
  povratak: (s) => s.stanovnistvo.migracije >= 24,
  vodstvo: (s) => f(s, 'vodstvo') > 0,
  raskol: (s) => Boolean(s.raskol) && s.mandat > s.raskol.mandat && f(s, 'mandat') > 0,
  petZakona: (s) => f(s, 'zakon') > 4,
  zakonodavac: (s) => f(s, 'zakon') > 14,
  cilj: (s) => f(s, 'cilj') > 0,
  sviCiljevi: (s) => f(s, 'sviCiljevi') > 0,
  tezakCilj: (s) => f(s, 'tezakCilj') > 0,
  otetaTema: (s) => f(s, 'potez-preuzmi') > 2,
  nastavak: (s) => f(s, 'nastavak') >= 5,
  oporba: (s) => f(s, 'godinaOporbe') > 0,
  srusena: (s) => f(s, 'srusena') > 0,
  zakonOporbe: (s) => f(s, 'zakonOporbe') > 0,
  izOporbe: (s) => f(s, 'izOporbe') > 0,
  ciljOporbe: (s) => f(s, 'ciljOporbe') > 0,
  tesko: (s) => s.tezina === 'tesko' && f(s, 'mandat') > 0,
  rekord: (s) => s.izbori && (party(s).lista === 'LIJEVI' ? s.izbori.mandati.LIJEVI : s.izbori.vlastiti) >= 70,
};
export const reached = (state) => D.postignuca.filter((p) => RULES[p.id](state)).map((p) => p.id);
