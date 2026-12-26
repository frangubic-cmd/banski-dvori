// Rules of the demo "Država kao stroj": eight levers, one term of 48 months, everything connected.
// No drawing here, so that automatic players can test the balance (demo-drzava/bots.mjs).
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

function rnd(s) { s.sjeme = (s.sjeme + 0x6d2b79f5) | 0; let t = Math.imul(s.sjeme ^ (s.sjeme >>> 15), 1 | s.sjeme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const shuffle = (s, a) => a.map((x) => [rnd(s), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

// Everything that pushes a dial or a group, with a name. The sum is where the value is heading,
// so the same list both runs the machine and explains it to the player.
const outside = (s, id) => [
  ...s.sokovi.filter((k) => S[k.id].x[id]).map((k) => [S[k.id].naslov, S[k.id].x[id]]),
  ...s.stanja.filter((k) => STATE[k].x[id]).map((k) => [STATE[k].naziv, STATE[k].x[id]]),
  ...s.mjere.filter((k) => k.x[id]).map((k) => [MJERA[k.id].naziv, k.x[id]]),
];
const from = {
  saldo: (e, v, s) => [['Polazna točka', -1.7], ...LEVERS.map((l) => [l.naziv, e[l.id] * l.saldo]), ['Rast', 0.45 * (v.rast - 2.6)], ['Stanovništvo stari', -0.012 * s.mjesec]],
  rast: (e, v) => [['Polazna točka', 2.65], ['PDV', -0.16 * e.pdv], ['Porez na dohodak', -0.24 * e.dohodak], ['Ceste, pruge i škole', 0.42 * e.ulaganja], ['Plaće u javnom sektoru', 0.06 * e.place], ['Gradnja javnih stanova', 0.07 * e.stanovi], ['Visoka inflacija', -0.2 * Math.max(0, v.inflacija - 4)], ['Odlazak ljudi', -0.03 * (v.odlazak - 32)]],
  inflacija: (e, v) => [['Polazna točka', 3.5], ['PDV', 0.22 * e.pdv], ['Plaće u javnom sektoru', 0.28 * e.place], ['Mirovine', 0.2 * e.mirovine], ['Ceste, pruge i škole', 0.12 * e.ulaganja], ['Porez na dohodak', -0.12 * e.dohodak], ['Rast', 0.25 * (v.rast - 2.6)]],
  najam: (e, v) => [['Polazna točka', 9], ['Porez na prazne stanove', -1.5 * e.nekretnine], ['Gradnja javnih stanova', -1.25 * e.stanovi], ['Rast', 0.7 * (v.rast - 2.6)]],
  cekanje: (e, v, s) => [['Polazna točka', 212], ['Zdravstvo', -25 * e.zdravstvo], ['Plaće u javnom sektoru', -6 * e.place], ['Stanovništvo stari', 0.4 * s.mjesec]],
  odlazak: (e, v) => [['Polazna točka', 32], ['Cijene stanova', 0.9 * (v.najam - 9)], ['Rast', -2.6 * (v.rast - 2.6)], ['Porez na dohodak', 0.9 * e.dohodak], ['Plaće u javnom sektoru', -0.9 * e.place]],
  umirovljenici: (e, v, s) => [['Polazna točka', 54], ['Mirovine', 6.5 * e.mirovine], ['Inflacija', -3 * (v.inflacija - 3.6)], ['Čekanje', -0.11 * (v.cekanje - 212)], ['Umor od vlasti', -0.1 * s.mjesec]],
  radnici: (e, v, s) => [['Polazna točka', 54], ['Porez na dohodak', -4 * e.dohodak], ['PDV', -2 * e.pdv], ['Inflacija', -3 * (v.inflacija - 3.6)], ['Rast', 3.5 * (v.rast - 2.6)], ['Čekanje', -0.05 * (v.cekanje - 212)], ['Umor od vlasti', -0.1 * s.mjesec]],
  javni: (e, v, s) => [['Polazna točka', 54], ['Plaće u javnom sektoru', 7 * e.place], ['Inflacija', -2.5 * (v.inflacija - 3.6)], ['Zdravstvo', 2 * e.zdravstvo], ['Umor od vlasti', -0.1 * s.mjesec]],
  mladi: (e, v, s) => [['Polazna točka', 47], ['Cijene stanova', -2.2 * (v.najam - 9)], ['Odlazak prijatelja', -0.5 * (v.odlazak - 32)], ['Rast', 2 * (v.rast - 2.6)], ['Umor od vlasti', -0.1 * s.mjesec]],
  poduzetnici: (e, v, s) => [['Polazna točka', 54], ['Porez na dohodak', -3.5 * e.dohodak], ['PDV', -2 * e.pdv], ['Porez na prazne stanove', -1.8 * e.nekretnine], ['Rast', 4 * (v.rast - 2.6)], ['Ceste, pruge i škole', 1.5 * e.ulaganja], ['Umor od vlasti', -0.1 * s.mjesec]],
};
const RATE = { saldo: 0.6, rast: 0.22, inflacija: 0.25, najam: 0.2, cekanje: 0.25, odlazak: 0.18 };
export const why = (s, id) => [...from[id](s.e, s.v, s), ...outside(s, id), ...(s.udar[id] && Math.abs(s.udar[id]) > 0.4 ? [['Svježi dojam', s.udar[id]]] : [])];
const sum = (parts) => parts.reduce((t, [, x]) => t + x, 0);

export function fresh(seed, obecanja = ['najam', 'cekanje']) {
  const zero = Object.fromEntries(LEVERS.map((l) => [l.id, 0]));
  const s = { sjeme: seed | 0, mjesec: 0, p: { ...zero }, e: { ...zero }, v: { saldo: -1.7, rast: 2.6, inflacija: 3.5, najam: 9, cekanje: 212, odlazak: 32 },
    b: Object.fromEntries(VOTERS.map((g) => [g.id, g.id === 'mladi' ? 47 : 54])), udar: {}, snaga: 12, sokovi: [], stanja: [], mjere: [], stanke: {},
    manjak: 0, slabo: 0, obecanja, plan: [], vijesti: [], povijest: [], kraj: null };
  const bad = shuffle(s, SHOCKS.filter((x) => x.los)).slice(0, 3), good = shuffle(s, SHOCKS.filter((x) => !x.los)).slice(0, 2);
  s.plan = shuffle(s, [...bad, ...good]).map((x, i) => ({ id: x.id, mjesec: 6 + i * 8 + Math.floor(rnd(s) * 4) }));
  record(s);
  return s;
}
export const support = (s) => VOTERS.reduce((t, g) => t + g.udio * s.b[g.id], 0);
const record = (s) => { s.povijest = [...s.povijest, { ...s.v, ...s.b, podrska: support(s) }]; };
export const income = (s) => (0.65 + support(s) / 100) * (s.stanja.includes('procedura') ? 0.5 : 1);

// A bad surprise hurts at once and fades. A gift pleases less than a cut hurts.
const HIT = {
  pdv: { umirovljenici: -2, radnici: -2.5, javni: -1.5, mladi: -1.5, poduzetnici: -2 }, dohodak: { radnici: -3.5, javni: -2.5, poduzetnici: -2.5, mladi: -1 }, nekretnine: { poduzetnici: -3, umirovljenici: -1 },
  place: { javni: 3 }, mirovine: { umirovljenici: 3 }, zdravstvo: { umirovljenici: 1, javni: 1 }, ulaganja: { poduzetnici: 1 }, stanovi: { mladi: 1.5 },
};
export function cost(s, id, to) { const d = to - s.p[id]; return Math.abs(d) * L[id].cijena[d > 0 ? 0 : 1]; }
export function set(s, id, to) {
  const d = to - s.p[id], c = cost(s, id, to);
  if (!d || c > s.snaga || to < L[id].min || to > L[id].max) return false;
  s.snaga -= c;
  s.p = { ...s.p, [id]: to };
  hit(s, Object.fromEntries(Object.entries(HIT[id]).map(([g, x]) => { const y = x * d; return [g, y < 0 ? y * 1.3 : y * 0.8]; })));
  return true;
}
const hit = (s, x) => { s.udar = { ...s.udar }; for (const [g, v] of Object.entries(x)) { s.udar[g] = (s.udar[g] || 0) + v; s.b = { ...s.b, [g]: clamp(s.b[g] + v * 0.6, 0, 100) }; } };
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
const tell = (s, tekst, vrsta) => { s.vijesti = [{ mjesec: s.mjesec, tekst, vrsta }, ...s.vijesti].slice(0, 40); };

// One month. Returns news that should stop the clock.
export function tick(s) {
  if (s.kraj) return [];
  const news = [];
  const say = (tekst, vrsta, opis) => { tell(s, tekst, vrsta); news.push({ tekst, vrsta, opis }); };
  s.mjesec++;
  for (const x of s.plan) {
    if (x.mjesec - 2 === s.mjesec) tell(s, S[x.id].najava, 'najava');
    if (x.mjesec === s.mjesec) { s.sokovi = [...s.sokovi, { id: x.id, do: s.mjesec + S[x.id].traje }]; say(S[x.id].naslov, S[x.id].los ? 'lose' : 'dobro', effects(S[x.id].x, S[x.id].traje)); }
  }
  s.sokovi = s.sokovi.filter((x) => x.do > s.mjesec);
  for (const m of s.mjere.filter((x) => x.do <= s.mjesec && MJERA[x.id].poslije && !x.kraj)) s.mjere = [...s.mjere, { id: m.id, do: s.mjesec + MJERA[m.id].poslije.traje, x: MJERA[m.id].poslije.x, kraj: true }];
  s.mjere = s.mjere.filter((x) => x.do > s.mjesec);
  s.e = Object.fromEntries(LEVERS.map((l) => [l.id, s.e[l.id] + (s.p[l.id] - s.e[l.id]) * l.brzina]));
  s.v = Object.fromEntries(DIALS.map((d) => [d.id, s.v[d.id] + (sum(why(s, d.id)) - s.v[d.id]) * RATE[d.id]]));
  s.b = Object.fromEntries(VOTERS.map((g) => [g.id, clamp(s.b[g.id] + (clamp(sum(why(s, g.id)), 0, 100) - s.b[g.id]) * 0.2, 0, 100)]));
  s.udar = Object.fromEntries(Object.entries(s.udar).map(([g, x]) => [g, x * 0.82]));
  s.manjak = !balanced(s) ? Math.min(6, s.manjak + 1) : Math.max(0, s.manjak - 1);
  s.snaga = Math.min(MAX_POWER, s.snaga + income(s));
  for (const x of STATES) {
    const on = s.stanja.includes(x.id);
    if (!on && x.pali(s)) { s.stanja = [...s.stanja, x.id]; say(x.naslov, 'lose', x.opis); }
    if (on && x.gasi(s)) { s.stanja = s.stanja.filter((k) => k !== x.id); say(`Riješeno: ${x.naziv.toLowerCase().replace('bruxelles', 'Bruxelles')}`, 'dobro', 'Stanje se smirilo.'); }
  }
  s.slabo = support(s) < 30 ? s.slabo + 1 : 0;
  if (s.slabo === 1) say('Partneri u hodniku broje ruke', 'lose', 'Podrška je ispod 30 %. Ako tako ostane pola godine, vlada pada.');
  record(s);
  if (s.slabo >= 6) end(s, true); else if (s.mjesec >= MONTHS) end(s, false);
  return news;
}
const effects = (x, n) => `${Object.entries(x).map(([k, v]) => `${K[k].naziv} ${v > 0 ? '+' : '−'}${String(Math.abs(v)).replace('.', ',')}`).join(', ')}. Traje oko ${n} mj.`;
function end(s, pad) {
  const ok = s.obecanja.filter((id) => kept(s, id));
  const glasovi = Math.round((support(s) + 2 * ok.length - 2 * (s.obecanja.length - ok.length)) * 10) / 10;
  s.kraj = { pad, glasovi, obecanja: ok, uspjeh: [!pad && glasovi >= WIN, balanced(s) && !s.stanja.includes('procedura'), ok.length === s.obecanja.length] };
}

// The same machine without shocks nobody has heard of: used for "in a year" and by careful bots.
export function ahead(s, months, change) {
  const t = { ...s, plan: s.plan.filter((x) => x.mjesec - 2 <= s.mjesec), kraj: null };
  if (change) { t.snaga = 99; change(t); }
  for (let i = 0; i < months && !t.kraj; i++) tick(t);
  return t;
}
