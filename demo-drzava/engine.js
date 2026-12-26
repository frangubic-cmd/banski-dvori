// Rules of the demo "Država kao stroj": eight levers held by six ministers. Elections,
// parties and questions are in politika.js.
// No drawing here, so that automatic players can test the balance (demo-drzava/bots.mjs).
import * as Pol from './politika.js';
import { STYLES, MINISTRIES, M, PEOPLE, P } from './ljudi.js';
export { STYLES, MINISTRIES, M, PEOPLE, P };
export const MONTHS = 48, WIN = 50, LIMIT = -3, MAX_POWER = 30;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// step: setting relative to today. saldo: what one step does to the budget, in % of GDP.
// cost: political power per step up and down. speed: how fast a decision is felt each month.
export const LEVERS = [
  { id: 'pdv', naziv: 'PDV', skupina: 'prihodi', min: -3, max: 3, pise: (n) => `${25 + n} %`, saldo: 0.55, cijena: [4, 2], brzina: 0.4 },
  { id: 'dohodak', naziv: 'Porez na dohodak', skupina: 'prihodi', min: -3, max: 3, pise: (n) => `${23 + 2 * n} %`, saldo: 0.48, cijena: [4, 2], brzina: 0.35 },
  { id: 'nekretnine', naziv: 'Porez na prazne stanove', skupina: 'prihodi', min: -1, max: 3, pise: (n) => (n < 0 ? 'nema ga' : `${2 + 3 * n} €/m²`), saldo: 0.24, cijena: [3, 1], brzina: 0.2 },
  { id: 'place', naziv: 'Plaće u javnom sektoru', skupina: 'rashodi', min: -3, max: 3, pise: (n) => (n ? `${n > 0 ? '+' : '−'}${Math.abs(n) * 5} %` : 'kao danas'), saldo: -0.45, cijena: [2, 4], brzina: 0.4 },
  { id: 'mirovine', naziv: 'Mirovine', skupina: 'rashodi', min: -3, max: 3, pise: (n) => (n ? `${n > 0 ? '+' : '−'}${Math.abs(n) * 4} %` : 'kao danas'), saldo: -0.45, cijena: [2, 5], brzina: 0.4 },
  { id: 'zdravstvo', naziv: 'Zdravstvo', skupina: 'rashodi', min: -2, max: 4, pise: (n) => `${(5.4 + 0.3 * n).toFixed(1).replace('.', ',')} mlrd. €`, saldo: -0.33, cijena: [2, 4], brzina: 0.13 },
  { id: 'ulaganja', naziv: 'Ceste, pruge i škole', skupina: 'rashodi', min: -3, max: 3, pise: (n) => `${(3 + 0.4 * n).toFixed(1).replace('.', ',')} mlrd. €`, saldo: -0.38, cijena: [2, 2], brzina: 0.1 },
  { id: 'stanovi', naziv: 'Gradnja javnih stanova', skupina: 'rashodi', min: 0, max: 4, pise: (n) => (n ? `${n * 2000} godišnje`.replace(/(\d)(\d{3}) /, '$1.$2 ') : 'ne gradi se'), saldo: -0.24, cijena: [2, 2], brzina: 0.1 },
];
export const L = Object.fromEntries(LEVERS.map((l) => [l.id, l]));

// Dials. good: 1 when higher is better. cilj: the promise a player can make about it.
export const DIALS = [
  { id: 'saldo', naziv: 'Proračun', dobro: 1, od: -6, do: 2, crta: LIMIT, pise: (v) => `${num(v)} %`, opis: 'Višak ili manjak, u postotku BDP-a. Bruxelles trpi najviše 3 % manjka.' },
  { id: 'rast', naziv: 'Rast', dobro: 1, od: -2, do: 6, crta: 3, pise: (v) => `${num(v)} %`, opis: 'Koliko gospodarstvo raste godišnje.', cilj: 'Rast od barem 3 %' },
  { id: 'inflacija', naziv: 'Inflacija', dobro: -1, od: 0, do: 9, crta: 3.2, pise: (v) => `${num(v)} %`, opis: 'Koliko godišnje poskupljuje život.', cilj: 'Inflacija najviše 3,2 %' },
  { id: 'najam', naziv: 'Cijene stanova', dobro: -1, od: -4, do: 14, crta: 5.5, pise: (v) => `${v >= 0 ? '+' : ''}${num(v)} %`, opis: 'Koliko stanovi poskupljuju u godini dana.', cilj: 'Stanovi poskupljuju najviše 5,5 %' },
  { id: 'cekanje', naziv: 'Čekanje', dobro: -1, od: 80, do: 300, crta: 190, pise: (v) => `${Math.round(v)} dana`, opis: 'Prosječno čekanje na pregled u bolnici.', cilj: 'Na pregled se čeka najviše 190 dana' },
  { id: 'odlazak', naziv: 'Odlazak', dobro: -1, od: 10, do: 45, crta: 27, pise: (v) => `${Math.round(v)} tisuća`, opis: 'Koliko ljudi godišnje odlazi iz zemlje.', cilj: 'Godišnje odlazi najviše 27 tisuća ljudi' },
];
export const K = Object.fromEntries(DIALS.map((d) => [d.id, d]));
export const PROMISES = DIALS.filter((d) => d.cilj);
export function num(v) { const x = Math.round(v * 10) / 10; return `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(1).replace('.', ',')}`; }
export const balanced = (s) => s.v.saldo >= LIMIT - 0.05; // the same rounding the player sees
export const kept = (s, id) => (K[id].dobro > 0 ? s.v[id] >= K[id].crta - 0.05 : s.v[id] <= K[id].crta + (id === 'cekanje' || id === 'odlazak' ? 0.5 : 0.05));

export const VOTERS = [
  { id: 'umirovljenici', naziv: 'Umirovljenici', kratko: 'Stariji', udio: 0.27 }, { id: 'radnici', naziv: 'Radnici', kratko: 'Radnici', udio: 0.27 },
  { id: 'javni', naziv: 'Javni sektor', kratko: 'Javni', udio: 0.18 }, { id: 'mladi', naziv: 'Mladi', kratko: 'Mladi', udio: 0.15 }, { id: 'poduzetnici', naziv: 'Poduzetnici', kratko: 'Tvrtke', udio: 0.13 },
];

// Shocks come on their own. najava is printed two months earlier. x: what they push while they last.
export const SHOCKS = [
  { id: 'plin', los: 1, traje: 9, x: { inflacija: 2, rast: -0.5 }, najava: 'Cijena plina na burzi čudno poskakuje.', naslov: 'Plin poskupio, građani vade stare deke' },
  { id: 'njemacka', los: 1, traje: 10, x: { rast: -1.3 }, najava: 'Njemačke tvornice skraćuju smjene.', naslov: 'Njemačka kihnula, naš izvoz u krevetu' },
  { id: 'susa', los: 1, traje: 7, x: { inflacija: 1.3, saldo: -0.3 }, najava: 'Dva mjeseca bez kiše. Ribolovci hodaju po dnu.', naslov: 'Suša: kukuruz niži od ministra poljoprivrede' },
  { id: 'gripa', los: 1, traje: 6, x: { cekanje: 45, saldo: -0.2 }, najava: 'U školama kašlje pola razreda.', naslov: 'Gripa puni hodnike bolnica' },
  { id: 'poplava', los: 1, traje: 6, x: { saldo: -0.8, rast: -0.2 }, najava: 'Vodostaji rastu, a nasipi čekaju javnu nabavu.', naslov: 'Rijeka ušla u podrume, općina u zapisnik' },
  { id: 'sezona', los: 0, traje: 7, x: { rast: 1, saldo: 0.4, najam: 1.5 }, najava: 'Rezervacije za ljeto obaraju rekorde.', naslov: 'Rekordna sezona: kugla sladoleda ušla u BDP' },
  { id: 'fondovi', los: 0, traje: 8, x: { saldo: 0.6, rast: 0.3 }, najava: 'Bruxelles je pronašao naš obrazac.', naslov: 'Stigao novac iz fondova, sada ga treba i potrošiti' },
  { id: 'tvornica', los: 0, traje: 14, x: { rast: 0.6, odlazak: -3 }, najava: 'Strani ulagač traži zemljište i nekoga tko se javlja na telefon.', naslov: 'Nova tvornica zapošljava, i to ne samo rođake' },
];
const S = Object.fromEntries(SHOCKS.map((x) => [x.id, x]));

// Conditions switch on when a value goes too far and switch off when it recovers.
export const STATES = [
  { id: 'procedura', naziv: 'Bruxelles nadzire proračun', opis: 'Manjak je pola godine bio iznad 3 %. Politička snaga raste upola sporije, a svi pitaju tko će to platiti.', pali: (s) => s.manjak >= 6, gasi: (s) => s.manjak <= 0, x: { poduzetnici: -7, radnici: -5, umirovljenici: -5, javni: -4, mladi: -3, rast: -0.3 }, naslov: 'Bruxelles poslao tablicu i dva ozbiljna čovjeka' },
  { id: 'strajk', naziv: 'Štrajk u javnom sektoru', opis: 'Javni sektor ispod je 32. Čekanje raste, a rast pada.', pali: (s) => s.b.javni < 32, gasi: (s) => s.b.javni > 39, x: { cekanje: 40, rast: -0.5 }, naslov: 'Štrajk: šalteri zatvoreni, ovaj put službeno' },
  { id: 'spirala', naziv: 'Ljudi ne vjeruju cijenama', opis: 'Inflacija je prešla 6 %. Svi traže više, pa sve još više poskupljuje.', pali: (s) => s.v.inflacija > 6, gasi: (s) => s.v.inflacija < 4.6, x: { inflacija: 0.7, radnici: -5, umirovljenici: -5 }, naslov: 'Kruh poskupio dok ste čitali ovaj naslov' },
  { id: 'hodnici', naziv: 'Bolnice pucaju po šavovima', opis: 'Na pregled se čeka dulje od 255 dana.', pali: (s) => s.v.cekanje > 255, gasi: (s) => s.v.cekanje < 225, x: { umirovljenici: -8, radnici: -3 }, naslov: 'Pacijent dočekao pregled, liječnik mirovinu' },
  { id: 'satori', naziv: 'Mladi prosvjeduju u šatorima', opis: 'Mladi su ispod 30. Više ih odlazi.', pali: (s) => s.b.mladi < 30, gasi: (s) => s.b.mladi > 38, x: { odlazak: 5, radnici: -2 }, naslov: 'Šator na trgu: 12 m², bez agencijske provizije' },
];
export const STATE = Object.fromEntries(STATES.map((x) => [x.id, x]));

export const MEASURES = [
  { id: 'zamrzni', naziv: 'Zamrzni cijene hrane', cijena: 6, stanka: 14, traje: 6, x: { inflacija: -1.6, poduzetnici: -7 }, poslije: { traje: 4, x: { inflacija: 0.8 } }, opis: 'Šest mjeseci manja inflacija, a zatim mali povratni udar. Poduzetnici se ljute.', naslov: 'Cijena ulja zamrznuta, boca manja' },
  { id: 'dodatak', naziv: 'Dodatak umirovljenicima', cijena: 4, stanka: 12, traje: 4, x: { saldo: -0.8 }, udar: { umirovljenici: 9 }, opis: 'Umirovljenici odmah +9, ali to s vremenom blijedi. Proračun četiri mjeseca trpi.', naslov: 'Dodatak stigao na račun, i to prije izbora' },
  { id: 'vrpca', naziv: 'Veliko otvorenje', cijena: 3, stanka: 9, traje: 0, x: {}, udar: { umirovljenici: 3, radnici: 3, javni: 3, mladi: 1, poduzetnici: 3 }, opis: 'Svima malo bolje raspoloženje, nakratko.', naslov: 'Zaobilaznica otvorena treći put' },
];
export const MJERA = Object.fromEntries(MEASURES.map((m) => [m.id, m]));

export function rnd(s) { s.sjeme = (s.sjeme + 0x6d2b79f5) | 0; let t = Math.imul(s.sjeme ^ (s.sjeme >>> 15), 1 | s.sjeme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const shuffle = (s, a) => a.map((x) => [rnd(s), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

// Everything that pushes a dial or a group, with a name. The sum is where the value is heading,
// so the same list both runs the machine and explains it to the player.
const outside = (s, id) => [
  ...s.sokovi.filter((k) => S[k.id].x[id]).map((k) => [S[k.id].naslov, S[k.id].x[id]]),
  ...s.stanja.filter((k) => STATE[k].x[id]).map((k) => [STATE[k].naziv, STATE[k].x[id]]),
  ...s.utjecaji.filter((k) => k.x[id]).map((k) => [k.naziv, k.x[id]]),
  ...s.mjere.filter((k) => k.x[id]).map((k) => [MJERA[k.id].naziv, k.x[id]]),
];
const from = {
  saldo: (e, v, s) => [['Polazna točka', -1.7], ...LEVERS.map((l) => [l.naziv, e[l.id] * l.saldo]), ['Rast', 0.45 * (v.rast - 2.6)], ['Stanovništvo stari', -0.012 * aged(s)]],
  rast: (e, v) => [['Polazna točka', 2.65], ['PDV', -0.16 * e.pdv], ['Porez na dohodak', -0.24 * e.dohodak], ['Ceste, pruge i škole', 0.42 * e.ulaganja], ['Plaće u javnom sektoru', 0.06 * e.place], ['Gradnja javnih stanova', 0.07 * e.stanovi], ['Visoka inflacija', -0.2 * Math.max(0, v.inflacija - 4)], ['Odlazak ljudi', -0.03 * (v.odlazak - 32)]],
  inflacija: (e, v) => [['Polazna točka', 3.5], ['PDV', 0.22 * e.pdv], ['Plaće u javnom sektoru', 0.28 * e.place], ['Mirovine', 0.2 * e.mirovine], ['Ceste, pruge i škole', 0.12 * e.ulaganja], ['Porez na dohodak', -0.12 * e.dohodak], ['Rast', 0.25 * (v.rast - 2.6)]],
  najam: (e, v) => [['Polazna točka', 9], ['Porez na prazne stanove', -1.5 * e.nekretnine], ['Gradnja javnih stanova', -1.25 * e.stanovi], ['Rast', 0.7 * (v.rast - 2.6)]],
  cekanje: (e, v, s) => [['Polazna točka', 212], ['Zdravstvo', -25 * e.zdravstvo], ['Plaće u javnom sektoru', -6 * e.place], ['Stanovništvo stari', 0.4 * aged(s)]],
  odlazak: (e, v) => [['Polazna točka', 32], ['Cijene stanova', 0.9 * (v.najam - 9)], ['Rast', -2.6 * (v.rast - 2.6)], ['Porez na dohodak', 0.9 * e.dohodak], ['Plaće u javnom sektoru', -0.9 * e.place]],
  umirovljenici: (e, v, s) => [['Polazna točka', 54], ['Mirovine', 6.5 * e.mirovine], ['Inflacija', -3 * (v.inflacija - 3.6)], ['Čekanje', -0.11 * (v.cekanje - 212)], ['Umor od vlasti', worn(s)]],
  radnici: (e, v, s) => [['Polazna točka', 54], ['Porez na dohodak', -4 * e.dohodak], ['PDV', -2 * e.pdv], ['Inflacija', -3 * (v.inflacija - 3.6)], ['Rast', 3.5 * (v.rast - 2.6)], ['Čekanje', -0.05 * (v.cekanje - 212)], ['Umor od vlasti', worn(s)]],
  javni: (e, v, s) => [['Polazna točka', 54], ['Plaće u javnom sektoru', 7 * e.place], ['Inflacija', -2.5 * (v.inflacija - 3.6)], ['Zdravstvo', 2 * e.zdravstvo], ['Umor od vlasti', worn(s)]],
  mladi: (e, v, s) => [['Polazna točka', 47], ['Cijene stanova', -2.2 * (v.najam - 9)], ['Odlazak prijatelja', -0.5 * (v.odlazak - 32)], ['Rast', 2 * (v.rast - 2.6)], ['Umor od vlasti', worn(s)]],
  poduzetnici: (e, v, s) => [['Polazna točka', 54], ['Porez na dohodak', -3.5 * e.dohodak], ['PDV', -2 * e.pdv], ['Porez na prazne stanove', -1.8 * e.nekretnine], ['Rast', 4 * (v.rast - 2.6)], ['Ceste, pruge i škole', 1.5 * e.ulaganja], ['Umor od vlasti', worn(s)]],
};

/* ---------- ministers ---------- */
export const ACTING = 'Vršitelj dužnosti';
export const holder = (id) => MINISTRIES.find((m) => m.poluge.includes(id)).id;
export const nameOf = (s, res) => (s.min[res].id ? P[s.min[res].id].ime : ACTING);
export const style = (s, res) => (s.min[res].id ? STYLES[P[s.min[res].id].stil] : {});
const LEARN = 6;
// How good the ministry works compared with an ordinary one (0), with reasons.
export function effectParts(s, res) {
  const m = s.min[res], st = style(s, res), settling = Math.max(0, LEARN - (s.mjesec - m.od));
  return [['Stil rada', st.ucinak || 0], ['Uhodavanje', -0.05 * settling], ['Odnos s tobom', (m.odnos - 50) / 110], ['Vladin prioritet', s.prioritet === res ? 0.2 : 0], ['Nema ministra', m.id ? 0 : -0.3]].filter(([, v]) => Math.abs(v) >= 0.005);
}
export const effect = (s, res) => effectParts(s, res).reduce((t, [, v]) => t + v, 0);
function people(s, id) {
  const out = [];
  for (const m of MINISTRIES) {
    const st = style(s, m.id), steps = Math.max(0, m.poluge.reduce((t, l) => t + s.e[l], 0));
    let v = m.djeluje[id] ? m.djeluje[id] * effect(s, m.id) * (2 + steps) : 0;
    if (id === 'saldo') v += st.saldo || 0; else if (!K[id]) v += st.biraci || 0;
    if (v) out.push([nameOf(s, m.id), v]);
  }
  if (!K[id]) for (const k of s.kritika) out.push([`Kritizira te: ${P[k.id].ime}`, -k.x * (k.do - s.mjesec) / k.traje]);
  return out;
}
export const mood = (s, res, d) => { const m = s.min[res]; if (m.id) s.min = { ...s.min, [res]: { ...m, odnos: clamp(m.odnos + d, 0, 100) } }; };
// Who likes a lever move and who does not. The same list is shown to the player and applied.
export function reactions(s, id, to) {
  const d = to - s.p[id], res = holder(id), spend = L[id].skupina === 'rashodi', out = [];
  if (d && s.min[res].id) out.push({ res, d: spend ? (d > 0 ? 5 * d : 12 * d) : (d > 0 ? 3 * d : 8 * d) });
  if (d > 0 && spend && s.min.financije.id && s.v.saldo < -2) out.push({ res: 'financije', d: -4 * d });
  return out;
}
export const ANGRY = 25, QUITS = 10;
export const PEOPLE_COST = { imenuj: 4, prazno: 2, podrzi: 3, prioritet: 2 };
export const candidates = (s, res) => PEOPLE.filter((x) => x.resor === res && !x.stranka && x.id !== s.min[res].id && !s.bivsi.includes(x.id));
export const replaceCost = (s, res) => (s.min[res].id ? PEOPLE_COST.imenuj : PEOPLE_COST.prazno);
// People who leave in anger criticise the government for a year; friends leave quietly.
export function critic(s, res) {
  const m = s.min[res];
  return m.id && m.odnos < 60 ? { id: m.id, x: (m.odnos < 35 ? 4 : 2) * (style(s, res).kritika || 1), traje: 12, do: s.mjesec + 12 } : null;
}
const leave = (s, res) => { const k = critic(s, res), id = s.min[res].id; if (k) s.kritika = [...s.kritika, k]; if (id) s.bivsi = [...s.bivsi, id]; };
export function appoint(s, res, id) {
  const c = replaceCost(s, res);
  if (s.snaga < c || !candidates(s, res).some((x) => x.id === id)) return false;
  s.snaga -= c;
  if (P[s.min[res].id]?.stranka) Pol.feel(s, P[s.min[res].id].stranka, -40);
  leave(s, res);
  s.min = { ...s.min, [res]: { id, od: s.mjesec, odnos: 65, zelja: null, podrzan: 0 } };
  tell(s, `${P[id].ime} preuzima resor ${M[res].cega}`, 'mjera');
  return true;
}
// A partner's minister moves in; the previous one goes back to the bench without noise.
export function install(s, res, id) { if (s.min[res].id !== id) s.min = { ...s.min, [res]: { id, od: s.mjesec, odnos: 60, zelja: null, podrzan: 0 } }; }
export function vacate(s, res, loud = false) {
  if (!s.min[res].id) return;
  if (loud) leave(s, res); else if (!P[s.min[res].id].stranka) s.bivsi = [...s.bivsi, s.min[res].id];
  s.min = { ...s.min, [res]: { id: null, od: s.mjesec, odnos: 50, zelja: null, podrzan: 0 } };
}
export function backBlocked(s, res) {
  if (!s.min[res].id) return 'Resor čeka ministra';
  if (s.min[res].podrzan > s.mjesec) return `Opet moguće za ${s.min[res].podrzan - s.mjesec} mj.`;
  return s.snaga < PEOPLE_COST.podrzi ? 'Premalo političke snage' : '';
}
export function back(s, res) {
  if (backBlocked(s, res)) return false;
  s.snaga -= PEOPLE_COST.podrzi;
  mood(s, res, 18);
  s.min = { ...s.min, [res]: { ...s.min[res], podrzan: s.mjesec + 8 } };
  return true;
}
export function focusBlocked(s, res) {
  if (s.prioritet === res) return 'Ovo je prioritet Vlade';
  if (s.prioritet && s.prioritetDo > s.mjesec) return `Prioritet se mijenja za ${s.prioritetDo - s.mjesec} mj.`;
  return s.snaga < PEOPLE_COST.prioritet ? 'Premalo političke snage' : '';
}
export function focus(s, res) {
  if (focusBlocked(s, res)) return false;
  s.snaga -= PEOPLE_COST.prioritet;
  s.prioritet = res; s.prioritetDo = s.mjesec + 8;
  for (const m of MINISTRIES) mood(s, m.id, m.id === res ? 8 : -3);
  return true;
}
// A wish is a goal with a deadline, not a question: the player answers with the levers, or not at all.
export const wishDone = (s, res) => { const z = s.min[res].zelja; return z.poluga ? s.p[z.poluga] >= z.na : s.v.saldo >= z.na - 0.05; };
export const wishText = (z) => (z.poluga ? `${L[z.poluga].naziv}: ${L[z.poluga].pise(z.na)}` : `proračun na ${num(z.na)} %`);
function wish(s, res) {
  const m = s.min[res];
  if (!m.id || m.zelja) return;
  const l = L[M[res].poluge[0]], z = res === 'financije' ? { na: Math.min(-0.5, Math.round((s.v.saldo + 0.6) * 2) / 2) } : { poluga: l.id, na: s.p[l.id] + 1 };
  if (z.poluga && z.na > l.max) return;
  s.min = { ...s.min, [res]: { ...m, zelja: { ...z, do: s.mjesec + 9 } } };
  tell(s, `${P[m.id].ime} želi ${z.poluga ? `više za svoj resor (${M[res].naziv.toLowerCase()})` : `proračun na ${num(z.na)} %`}`, 'zelja');
}
function monthOfPeople(s, say) {
  for (const x of s.zelje) if (x.mjesec === s.mjesec) wish(s, x.res);
  s.kritika = s.kritika.filter((k) => k.do > s.mjesec);
  for (const { id: res } of MINISTRIES) {
    const m = s.min[res];
    if (!m.id) continue;
    mood(s, res, (45 - m.odnos) * 0.02);
    if (m.zelja && wishDone(s, res)) {
      mood(s, res, 15); s.min[res].zelja = null; s.snaga += 3;
      tell(s, `${P[m.id].ime} hvali premijera: obećanje je ispunjeno`, 'dobro');
    } else if (m.zelja && m.zelja.do <= s.mjesec) {
      mood(s, res, -24); s.min[res].zelja = null;
      tell(s, `${P[m.id].ime} čeka uzalud i to govori naglas`, 'lose');
    }
    if (s.min[res].odnos <= QUITS) {
      const ime = P[m.id].ime;
      leave(s, res);
      s.min = { ...s.min, [res]: { id: null, od: s.mjesec, odnos: 50, zelja: null, podrzan: 0 } };
      say(`${ime} napušta Vladu`, 'lose', `Resor ${M[res].cega} ostaje bez ministra i radi 30 % slabije dok nekoga ne imenuješ.`);
    }
  }
}
const RATE = { saldo: 0.6, rast: 0.22, inflacija: 0.25, najam: 0.2, cekanje: 0.25, odlazak: 0.18 };
export const why = (s, id) => [...from[id](s.e, s.v, s), ...people(s, id), ...outside(s, id), ...(s.udar[id] && Math.abs(s.udar[id]) > 0.4 ? [['Svježi dojam', s.udar[id]]] : [])];
const sum = (parts) => parts.reduce((t, [, x]) => t + x, 0);

export function fresh(seed) {
  const zero = Object.fromEntries(LEVERS.map((l) => [l.id, 0]));
  const s = { sjeme: seed | 0, mjesec: 0, start: 0, mandat: 0, p: { ...zero }, e: { ...zero }, v: { saldo: -1.7, rast: 2.6, inflacija: 3.5, najam: 9, cekanje: 212, odlazak: 32 },
    b: Object.fromEntries(VOTERS.map((g) => [g.id, g.id === 'mladi' ? 47 : 54])), udar: {}, snaga: 12, sokovi: [], stanja: [], mjere: [], stanke: {},
    manjak: 0, slabo: 0, manjina: 0, kritika: [], bivsi: [], prioritet: null, prioritetDo: 0, zelje: [], plan: [], vijesti: [], povijest: [], kraj: null,
    min: Object.fromEntries(MINISTRIES.map((m) => [m.id, { id: PEOPLE.find((x) => x.resor === m.id).id, od: -LEARN, odnos: 55, zelja: null, podrzan: 0 }])),
    obecanja: [], partneri: {}, vlastiti: 63, utjecaji: [], odgodjeno: [], odgovori: [], bila: [], ceka: [], afereBile: [], arhiva: [], potpisi: [], ponuda: {} };
  Pol.startCampaign(s);
  record(s);
  return s;
}
// Shocks and wishes of one term.
export function schedule(s) {
  const bad = shuffle(s, SHOCKS.filter((x) => x.los)).slice(0, 3), good = shuffle(s, SHOCKS.filter((x) => !x.los)).slice(0, 2);
  s.plan = shuffle(s, [...bad, ...good]).map((x, i) => ({ id: x.id, mjesec: s.mjesec + 6 + i * 8 + Math.floor(rnd(s) * 4) }));
  const order = shuffle(s, MINISTRIES.map((m) => m.id));
  s.zelje = [...order, ...order.slice(0, 1)].map((res, i) => ({ res, mjesec: s.mjesec + 2 + i * 6 + Math.floor(rnd(s) * 3) }));
}
export const term = (s) => s.mjesec - s.start;
export const left = (s) => MONTHS - term(s);
const worn = (s) => -0.17 * (s.faza === 'vlada' ? term(s) : s.mandat ? MONTHS : 0) - 1.5 * Math.max(0, s.mandat - 1);
const aged = (s) => Math.min(48, s.mjesec) + 0.4 * Math.max(0, s.mjesec - 48);
export const support = (s) => VOTERS.reduce((t, g) => t + g.udio * s.b[g.id], 0);
const record = (s) => { s.povijest = [...s.povijest, { ...s.v, ...s.b, podrska: support(s) }]; };
export const income = (s) => (0.65 + support(s) / 100) * (s.stanja.includes('procedura') ? 0.5 : 1) + MINISTRIES.reduce((t, m) => t + (style(s, m.id).snaga || 0), 0);

// A bad surprise hurts at once and fades. A gift pleases less than a cut hurts.
const HIT = {
  pdv: { umirovljenici: -2, radnici: -2.5, javni: -1.5, mladi: -1.5, poduzetnici: -2 }, dohodak: { radnici: -3.5, javni: -2.5, poduzetnici: -2.5, mladi: -1 }, nekretnine: { poduzetnici: -3, umirovljenici: -1 },
  place: { javni: 3 }, mirovine: { umirovljenici: 3 }, zdravstvo: { umirovljenici: 1, javni: 1 }, ulaganja: { poduzetnici: 1 }, stanovi: { mladi: 1.5 },
};
// People make a decision cheaper or dearer; [reason, power].
export function costParts(s, id, to) {
  const d = to - s.p[id], res = holder(id), st = style(s, res), keeper = style(s, 'financije').trosak;
  return [['', Math.abs(d) * L[id].cijena[d > 0 ? 0 : 1]], ...(st.cijena ? [[nameOf(s, res), st.cijena]] : []), ...(keeper && d > 0 && L[id].skupina === 'rashodi' ? [[nameOf(s, 'financije'), keeper]] : []), ...(s.min[res].odnos < ANGRY ? [[`${nameOf(s, res)} ti prkosi`, 2]] : [])];
}
export const cost = (s, id, to) => (to === s.p[id] ? 0 : Math.max(1, costParts(s, id, to).reduce((t, [, x]) => t + x, 0)));
export function set(s, id, to) {
  const d = to - s.p[id], c = cost(s, id, to);
  if (!d || c > s.snaga || to < L[id].min || to > L[id].max || (!s.proba && !Pol.allowed(s, id, to))) return false;
  s.snaga -= c;
  for (const x of reactions(s, id, to)) mood(s, x.res, x.d);
  Pol.afterMove(s, id, d);
  s.p = { ...s.p, [id]: to };
  hit(s, Object.fromEntries(Object.entries(HIT[id]).map(([g, x]) => { const y = x * d; return [g, y < 0 ? y * 1.3 : y * 0.8]; })));
  return true;
}
export const hit = (s, x) => { s.udar = { ...s.udar }; for (const [g, v] of Object.entries(x)) { s.udar[g] = (s.udar[g] || 0) + v; s.b = { ...s.b, [g]: clamp(s.b[g] + v * 0.6, 0, 100) }; } };
export function measureBlocked(s, id) {
  if ((s.stanke[id] || 0) > s.mjesec) return `Opet moguće za ${s.stanke[id] - s.mjesec} mj.`;
  return s.snaga < MJERA[id].cijena ? 'Premalo političke snage' : '';
}
export function measure(s, id) {
  if (measureBlocked(s, id)) return;
  const m = MJERA[id];
  s.snaga -= m.cijena;
  s.stanke = { ...s.stanke, [id]: s.mjesec + m.stanka };
  if (m.traje) s.mjere = [...s.mjere, { id, do: s.mjesec + m.traje, x: m.x }];
  if (m.udar) hit(s, m.udar);
  tell(s, m.naslov, 'mjera');
}
export const tell = (s, tekst, vrsta) => { s.vijesti = [{ mjesec: s.mjesec, tekst, vrsta }, ...s.vijesti].slice(0, 60); };

export const speed = (s, l) => { const res = holder(l.id); return Math.min(0.8, l.brzina * (style(s, res).brzina || 1) * (s.prioritet === res ? 1.4 : 1)); };

// One month. Returns news that should stop the clock.
export function tick(s) {
  if (s.faza !== 'vlada' || s.pitanje) return [];
  const news = [];
  const say = (tekst, vrsta, opis) => { tell(s, tekst, vrsta); news.push({ tekst, vrsta, opis }); };
  s.mjesec++;
  for (const x of s.plan) {
    if (x.mjesec - 2 === s.mjesec) tell(s, S[x.id].najava, 'najava');
    if (x.mjesec === s.mjesec) { s.sokovi = [...s.sokovi, { id: x.id, do: s.mjesec + S[x.id].traje }]; say(S[x.id].naslov, S[x.id].los ? 'lose' : 'dobro', effects(S[x.id].x, S[x.id].traje)); if (!s.proba) Pol.onShock(s, x.id); }
  }
  s.sokovi = s.sokovi.filter((x) => x.do > s.mjesec);
  for (const m of s.mjere.filter((x) => x.do <= s.mjesec && MJERA[x.id].poslije && !x.kraj)) s.mjere = [...s.mjere, { id: m.id, do: s.mjesec + MJERA[m.id].poslije.traje, x: MJERA[m.id].poslije.x, kraj: true }];
  s.mjere = s.mjere.filter((x) => x.do > s.mjesec);
  s.e = Object.fromEntries(LEVERS.map((l) => [l.id, s.e[l.id] + (s.p[l.id] - s.e[l.id]) * speed(s, l)]));
  s.v = Object.fromEntries(DIALS.map((d) => [d.id, s.v[d.id] + (sum(why(s, d.id)) - s.v[d.id]) * RATE[d.id]]));
  s.b = Object.fromEntries(VOTERS.map((g) => [g.id, clamp(s.b[g.id] + (clamp(sum(why(s, g.id)), 0, 100) - s.b[g.id]) * 0.2, 0, 100)]));
  s.udar = Object.fromEntries(Object.entries(s.udar).map(([g, x]) => [g, x * 0.82]));
  s.manjak = !balanced(s) ? Math.min(6, s.manjak + 1) : Math.max(0, s.manjak - 1);
  s.snaga = Math.min(MAX_POWER, s.snaga + income(s));
  monthOfPeople(s, say);
  Pol.month(s, say);
  for (const x of STATES) {
    const on = s.stanja.includes(x.id);
    if (!on && x.pali(s)) { s.stanja = [...s.stanja, x.id]; say(x.naslov, 'lose', x.opis); }
    if (on && x.gasi(s)) { s.stanja = s.stanja.filter((k) => k !== x.id); say(`Riješeno: ${x.naziv.toLowerCase().replace('bruxelles', 'Bruxelles')}`, 'dobro', 'Stanje se smirilo.'); }
  }
  s.slabo = support(s) < 30 ? s.slabo + 1 : 0;
  if (s.slabo === 1) say('Partneri u hodniku broje ruke', 'lose', 'Podrška je ispod 30 %. Ako tako ostane pola godine, vlada pada.');
  record(s);
  if (s.proba) return news;
  const fall = s.slabo >= 6 ? 'Pola godine podrška je bila ispod 30 %.' : s.manjina >= 5 ? 'Pet mjeseci Vlada nije imala 76 ruku.' : '';
  if (fall) { s.vijesti = [{ mjesec: s.mjesec, tekst: 'Vlada pala, stolice još tople', vrsta: 'lose' }, ...s.vijesti]; Pol.startCampaign(s, fall); } else if (term(s) >= MONTHS) Pol.startCampaign(s);
  return news;
}
const effects = (x, n) => `${Object.entries(x).map(([k, v]) => `${K[k].naziv} ${v > 0 ? '+' : '−'}${String(Math.abs(v)).replace('.', ',')}`).join(', ')}. Traje oko ${n} mj.`;
// The same machine without shocks nobody has heard of: used for "in a year" and by careful bots.
export function ahead(s, months, change) {
  const t = { ...s, faza: 'vlada', plan: s.plan.filter((x) => x.mjesec - 2 <= s.mjesec), zelje: [], proba: true };
  if (change) { t.snaga = 99; change(t); }
  t.pitanje = null;
  for (let i = 0; i < months; i++) tick(t);
  return t;
}
