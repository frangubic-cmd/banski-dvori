// GDP per capita in PPS (EU27 = 100): Croatia against the other countries.
// Numbers and headlines live in data/bdp.json. The 2025 values are real, the rest is a game projection.
import { D } from './data.js';
import { labourGrowth } from './population.js';
import { mark, note } from './chronicle.js';
import { applyEffects } from './effects.js';
import { between, clamp, pick, round1, round2 } from './rng.js';

const others = () => D.bdp.drzave.filter((c) => c.kod !== 'HR');
const country = (kod) => D.bdp.drzave.find((c) => c.kod === kod);

export function startEurope(state, quarters = 0) {
  const b = D.bdp;
  const years = b.pocetnaGodina - b.godinaPodataka;
  const hr = country('HR');
  // Saves from before this system: assume Croatia grew slowly in the quarters already played.
  state.bdp = round2(hr.v2025 + hr.trend * years + quarters * 0.08);
  const v = {};
  for (const c of others()) v[c.kod] = round2(c.v2025 + c.trend * (years + quarters / 4) + between(state, -b.sumProjekcije, b.sumProjekcije));
  state.europa = { v, sum: {}, prekretnice: [], povijest: [], redoslijed: b.drzave.filter((c) => c.eu).map((c) => c.kod) };
  state.europa.pocetak = { bdp: state.bdp, rang: rank(state) };
  state.europa.zadnje = { bdp: state.bdp, rang: rank(state), iza: behind(state) };
  remember(state);
}
// Older saves have no economy yet.
export function upgrade(state) {
  if (state.europa) return state;
  const done = (state.mandat - 1) * 16 + (state.faza === 'vladanje' ? state.vlada.tromjesecje : 0);
  startEurope(state, done);
  return state;
}

const valueOf = (state, kod) => (kod === 'HR' ? state.bdp : state.europa.v[kod]);
export function ranking(state, eu = true) {
  return D.bdp.drzave.filter((c) => c.eu === eu).map((c) => ({ ...c, sada: round1(valueOf(state, c.kod)) }))
    .sort((a, b) => b.sada - a.sada || (a.kod === 'HR' ? -1 : b.kod === 'HR' ? 1 : 0));
}
// Equal rounded values share the better place, so a tie counts in Croatia's favour.
export const rank = (state) => ranking(state).findIndex((c) => c.kod === 'HR') + 1;
const behind = (state) => { const list = ranking(state); return list.slice(rank(state)).map((c) => c.kod); };

function remember(state) {
  const e = state.europa;
  e.povijest.push({ m: state.mandat, q: state.faza === 'vladanje' ? state.vlada.tromjesecje : 0, v: e.redoslijed.map((k) => Math.round(valueOf(state, k) * 10)) });
}

// Growth of one quarter without the player's decisions, which arrive as delayed effects.
export function drift(state) {
  const r = D.bdp.rast;
  const v = state.vlada;
  const step = (rules, now) => rules.find((x) => (x.ispod !== undefined ? now < x.ispod : now > x.iznad))?.bdp || 0;
  // The closer to the average, the harder it is to catch up further.
  const base = r.osnova - Math.max(0, state.bdp - r.zasicenje.od) * r.zasicenje.poBodu
    + Math.max(0, r.hvatanje.ispod - state.bdp) * r.hvatanje.poBodu; // a country that falls behind has more to catch up
  return base + labourGrowth(state) + step(r.proracun, v.proracun) + step(r.bruxelles, v.bruxelles) + step(r.javnost, v.javnost);
}
export function closeEconomy(state) {
  const b = D.bdp;
  const e = state.europa;
  if (state.vlada.tromjesecje % 4 === 1 || !Object.keys(e.sum).length) for (const c of others()) e.sum[c.kod] = round2(between(state, -b.sumGodisnji, b.sumGodisnji));
  for (const c of others()) e.v[c.kod] = Math.round((e.v[c.kod] + (c.trend + e.sum[c.kod]) / 4) * 1000) / 1000;
  const effects = { bdp: round2(drift(state) + between(state, -b.rast.slucajno, b.rast.slucajno)) };
  const changes = applyEffects(state, effects);
  remember(state);
  return changes;
}

const names = (codes, field) => codes.map((k) => country(k)[field]).join(', ').replace(/, ([^,]*)$/, ' i $1');

// Yearly Eurostat report. Returns the screen; support changes at once.
export function eurostat(state) {
  const b = D.bdp;
  const e = state.europa;
  const old = e.zadnje;
  const iza = behind(state);
  const rang = rank(state);
  const prestigla = iza.filter((k) => !old.iza.includes(k));
  const prestignuta = old.iza.filter((k) => !iza.includes(k));
  const nove = b.prekretnice.filter((p) => !e.prekretnice.includes(p.id) && (p.prag ? round1(state.bdp) >= p.prag : prestigla.includes(p.drzava)));
  e.prekretnice.push(...nove.map((p) => p.id));
  const z = b.izvjesce;
  const javnost = clamp(z.poDrzavi * (prestigla.length - prestignuta.length), -z.najvise, z.najvise) + nove.length * z.prekretnica;
  const change = round1(round1(state.bdp) - round1(old.bdp));
  const kind = prestigla.length && prestignuta.length ? 'mijesano' : prestigla.length ? 'prestigla' : prestignuta.length ? 'prestignuta'
    : change >= 0.2 ? 'raste' : change <= -0.2 ? 'pada' : 'stoji';
  const last = nove.at(-1);
  const naslov = (last ? last.naslov : pick(state, b.naslovi[kind]))
    .replace('{popis}', names(prestigla, 'akuzativ')).replace('{iza}', names(prestigla, 'naziv')).replace('{rang}', rang);
  const promjene = javnost ? applyEffects(state, { javnost }, { soften: false }) : {};
  for (const k of prestigla) mark(state, `prestigla-${k}`);
  if (prestigla.length) { mark(state, 'prestigla', prestigla.length); note(state, 'europa', `Hrvatska je prestigla ${names(prestigla, 'akuzativ')} i sada je ${rang}. u EU-u.`); }
  if (prestignuta.length) note(state, 'europa', `Hrvatsku ${prestignuta.length > 1 ? 'su prestigle' : 'je prestigla'} ${names(prestignuta, 'naziv')}.`);
  e.zadnje = { bdp: state.bdp, rang, iza };
  return {
    vrsta: 'eurostat', medij: pick(state, D.mediji).naziv, naslov, rang, prije: old.rang, bdp: round1(state.bdp), promjena: change,
    prestigla: names(prestigla, 'akuzativ'), prestignuta: names(prestignuta, 'naziv'), prekretnice: nove.map((p) => p.opis), promjene,
  };
}

// Two countries above and two below Croatia, for the chart.
export function neighbours(state) {
  const list = ranking(state);
  const i = rank(state) - 1;
  const from = clamp(i - 2, 0, list.length - 5);
  return list.slice(from, from + 5).filter((c) => c.kod !== 'HR').map((c) => c.kod);
}
export function growthScore(state) {
  const e = state.europa;
  if (!e) return { bodovi: 0, rast: 0, prekretnice: 0 };
  const rast = round1(round1(state.bdp) - round1(e.pocetak.bdp));
  const p = D.bdp.bodovi;
  return { rast, prekretnice: e.prekretnice.length, bodovi: Math.round(Math.max(0, rast) * p.poBodu + e.prekretnice.length * p.prekretnica) };
}
