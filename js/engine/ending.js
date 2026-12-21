import { D } from './data.js';
import { party } from './text.js';

export function computeScore(state) {
  const seats = state.brojac.mandati * 2;
  const quarters = state.brojac.tromjesecja * 12;
  const kept = state.obecanja.filter((o) => o.status === 'ispunjeno').length;
  const half = state.obecanja.filter((o) => o.status === 'djelomicno').length;
  const legacy = Math.round(state.reforme.reduce((s, r) => s + r.razina * 25, 0) + kept * 15 + half * 7);
  const v = state.vlada;
  const country = v ? Math.round((v.javnost + v.proracun + v.bruxelles) / 2) : 0;
  return { mandati: seats, vladanje: quarters, nasljedstvo: legacy, stanje: country, ukupno: seats + quarters + legacy + country };
}

export function finish(state, uzrok) {
  const b = computeScore(state);
  const grade = [...D.kraj.ocjene].reverse().find((o) => b.ukupno >= o.od);
  const v = state.vlada;
  const avg = v ? (v.javnost + v.proracun + v.bruxelles) / 3 : 0;
  const reforms = state.reforme.length;
  const heads = D.kraj.naslovi[uzrok];
  const name = D.lik[party(state).lider].ime;
  const q = state.brojac.tromjesecja;
  const parts = [
    q ? `${name} ${q < 5 ? 'kratko je bio dio vlasti'.replace('bio', D.lik[party(state).lider].spol === 'z' ? 'bila' : 'bio') : 'ostavlja iza sebe dugu priču'}: ${quartersText(q)} i ${state.brojac.izbori === 1 ? 'jedne izbore' : `${state.brojac.izbori} izborna ciklusa`}.`
      : `${name} nije ${D.lik[party(state).lider].spol === 'z' ? 'dočekala' : 'dočekao'} prvu sjednicu Vlade.`,
    D.kraj.uzroci[uzrok],
  ];
  if (q) {
    parts.push(reforms === 0 ? D.kraj.reforme.nula : reforms < 4 ? D.kraj.reforme.nekoliko : D.kraj.reforme.mnogo);
    parts.push(avg > 58 ? D.kraj.stanje.visoko : avg > 38 ? D.kraj.stanje.srednje : D.kraj.stanje.nisko);
  }
  const medij = D.mediji[(q + state.brojac.mandati) % D.mediji.length].naziv;
  state.faza = 'kraj';
  state.red = [];
  state.ekran = { vrsta: 'kraj', uzrok, bodovi: b, ocjena: grade, medij, naslov: heads[(q + state.brojac.mandati) % heads.length], clanak: parts };
}
export function quartersText(n) {
  const d = n % 10;
  const h = n % 100;
  if (d === 1 && h !== 11) return `${n} tromjesečje`;
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return `${n} tromjesečja`;
  return `${n} tromjesečja`;
}
