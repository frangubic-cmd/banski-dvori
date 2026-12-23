import { clearInbox } from './inbox.js';
import { D } from './data.js';
import { growthScore, rank } from './europe.js';
import { level } from './difficulty.js';
import { goalScore } from './goals.js';
import { note } from './chronicle.js';
import { party } from './text.js';
import { oppositionScore } from './opposition.js';

export function computeScore(state) {
  const seats = state.brojac.mandati * 2;
  const quarters = state.brojac.tromjesecja * 12;
  const kept = state.obecanja.filter((o) => o.status === 'ispunjeno').length;
  const half = state.obecanja.filter((o) => o.status === 'djelomicno').length;
  const growth = growthScore(state);
  const exits = (state.fiskalno?.izlazi || 0) * D.financije.postupak.bodovi;
  const legacy = Math.round(state.reforme.reduce((s, r) => s + r.razina * 25, 0) + kept * 15 + half * 7) + growth.bodovi + exits + goalScore(state);
  const v = state.vlada;
  const country = v?.tudja ? state.stanjeOdlaska || 0 : v ? Math.round((v.javnost + v.proracun + v.bruxelles) / 2) : 0;
  const oporba = oppositionScore(state);
  return { oporba, mandati: seats, vladanje: quarters, nasljedstvo: legacy, rast: growth, stanje: country, tezina: level(state).naziv, mnozitelj: level(state).bodovi, ukupno: Math.round((seats + quarters + legacy + country + oporba) * level(state).bodovi) };
}

export function finish(state, uzrok) {
  if (state.faza === 'poraz') state.faza = state.ekran.faza;
  const b = computeScore(state);
  const grade = [...D.kraj.ocjene].reverse().find((o) => b.ukupno >= o.od);
  const v = state.vlada;
  const avg = v ? (v.javnost + v.proracun + v.bruxelles) / 3 : 0;
  const reforms = state.reforme.length;
  const heads = D.kraj.naslovi[uzrok];
  const name = D.lik[party(state).lider].ime;
  const q = state.brojac.tromjesecja;
  const parts = [
    q ? `${name} ${q < 5 ? 'kratko je bio dio vlasti'.replace('bio', D.lik[party(state).lider].spol === 'z' ? 'bila' : 'bio') : 'ostavlja iza sebe dugu priču'}: ${quartersText(q)} i ${state.brojac.izbori === 1 ? 'jedne izbore' : `${state.brojac.izbori} ${state.brojac.izbori < 5 ? 'izborna' : 'izbornih'} ciklusa`}.`
      : `${name} nije ${D.lik[party(state).lider].spol === 'z' ? 'dočekala' : 'dočekao'} prvu sjednicu Vlade.`,
    D.kraj.uzroci[uzrok],
  ];
  if (q) {
    const from = state.europa.pocetak;
    const now = rank(state);
    const move = now < from.rang ? `Hrvatska je s ${from.rang}. mjesta po razvijenosti u Uniji došla na ${now}.` : now > from.rang ? `Hrvatska je s ${from.rang}. mjesta po razvijenosti u Uniji pala na ${now}.` : `Hrvatska je po razvijenosti u Uniji ostala na ${now}. mjestu.`;
    const f = (x) => x.toFixed(1).replace('.', ',');
    parts.push(`${move} BDP po stanovniku kretao se od ${f(from.bdp)} do ${f(state.bdp)} posto europskog prosjeka.`);
    parts.push(`Javni dug iznosi ${f(state.dug)} posto BDP-a, a deficit ${f(state.deficit)} posto. ${state.fiskalno.postupak ? 'Postupak Europske komisije još je otvoren.' : state.fiskalno.izlazi ? 'Vlada je izašla iz postupka zbog prekomjernog deficita.' : 'Postupak Europske komisije nije otvoren.'}`);
    parts.push(reforms === 0 ? D.kraj.reforme.nula : reforms < 4 ? D.kraj.reforme.nekoliko : D.kraj.reforme.mnogo);
    parts.push(avg > 58 ? D.kraj.stanje.visoko : avg > 38 ? D.kraj.stanje.srednje : D.kraj.stanje.nisko);
  }
  if (state.brojac.oporba) parts.push(`U oporbi: ${quartersText(state.brojac.oporba)}, vlastitih zakona ${state.brojac.oporbaZakoni}, srušenih vlada ${state.brojac.srusene}. ${state.brojac.povratci ? 'Povratak u Banske dvore uspio je.' : 'Do povratka u Banske dvore nije došlo.'}`);
  const medij = D.mediji[(q + state.brojac.mandati) % D.mediji.length].naziv;
  note(state, 'kraj', heads[(q + state.brojac.mandati) % heads.length]);
  state.faza = 'kraj';
  state.red = [];
  clearInbox(state);
  state.ekran = { vrsta: 'kraj', uzrok, bodovi: b, ocjena: grade, medij, naslov: heads[(q + state.brojac.mandati) % heads.length], clanak: parts };
}
export function quartersText(n) {
  return `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'tromjesečje' : 'tromjesečja'}`;
}
