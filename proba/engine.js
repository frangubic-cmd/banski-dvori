// Rules of the prototype "Slaganje zakona": one law, five weeks, 151 hands.
// No drawing here, so that automatic players can test the balance (proba/bots.mjs).
const range = (n, from, to) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / Math.max(1, n - 1));

export const NEED = 76, TARGET = 200, WEEKS = 5, DRIFT = 3;

// seats: how much support each single hand needs before it goes up.
export const GROUPS = [
  { id: 'MI', naziv: 'Tvoja stranka', kratko: 'Tvoji', kod: 'u vlastitom klubu', osnova: 48, mjesta: [...range(48, -30, 24), ...range(16, 32, 84)] },
  { id: 'HSS', naziv: 'HSS', kratko: 'HSS', kod: 'kod HSS-a', osnova: 38, mjesta: range(7, 38, 82), zeli: 'Selo, najniže mirovine i raniji odlazak za teške poslove.' },
  { id: 'HSLS', naziv: 'HSLS', kratko: 'HSLS', kod: 'kod HSLS-a', osnova: 36, mjesta: range(6, 38, 82), zeli: 'Manje troška, bez novih nameta poslodavcima.' },
  { id: 'MANJINE', naziv: 'Manjinski zastupnici', kratko: 'Manjine', kod: 'kod manjinskih zastupnika', osnova: 40, mjesta: range(8, 38, 84), zeli: 'Veće najniže mirovine i mir u kući.' },
  { id: 'NEOVISNI', naziv: 'Neovisni', kratko: 'Neovisni', kod: 'kod neovisnih', osnova: 32, mjesta: range(5, 42, 84), zeli: 'Da se najprije odreknu zastupnici, a onda svi drugi.' },
  { id: 'OPORBA', naziv: 'Oporba', kratko: 'Oporba', kod: 'u oporbenim klupama', osnova: 24, mjesta: [...range(6, 60, 96), ...range(55, 400, 500)], zeli: 'Šest zastupnika glasa po savjesti. Ostali su protiv i kad pada kiša.' },
];
export const G = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

// Every option: savings in million euros a year, public mood, attitude of every group.
const o = (naziv, usteda, javnost, MI, HSS, HSLS, MANJINE, NEOVISNI, OPORBA) => ({ naziv, usteda, javnost, stav: { MI, HSS, HSLS, MANJINE, NEOVISNI, OPORBA } });
export const CLAUSES = [
  { id: 'dob', naziv: 'Kada se ide u mirovinu', opcije: [
    o('Sa 65, kao i dosad', 0, 4, 4, 6, -12, 2, 0, 6),
    o('Sa 67, od 2038.', 140, -4, 0, -4, 4, -2, 0, -6),
    o('Sa 67, od 2032.', 250, -12, -10, -14, 10, -9, -5, -20)] },
  { id: 'iznimke', naziv: 'Tko smije ranije', opcije: [
    o('Nitko', 60, -8, -7, -14, 6, -5, -4, -8),
    o('Teška zanimanja', 0, 2, 2, 5, 0, 4, 4, 4),
    o('Teška zanimanja, poljoprivrednici i branitelji', -80, 3, 9, 15, -12, 0, -3, 0)] },
  { id: 'najnize', naziv: 'Najniže mirovine', opcije: [
    o('Ostaju iste', 0, -5, -3, -7, 3, -8, -2, -8),
    o('Rastu 6 %', -60, 4, 3, 5, -2, 6, 3, 6),
    o('Rastu 15 %', -150, 9, 6, 10, -12, 13, 4, 14)] },
  { id: 'placa', naziv: 'Tko to plaća', opcije: [
    o('Državni proračun', 0, 0, 1, 2, -6, 0, -2, -2),
    o('Poslodavci, novim doprinosom', 130, 0, -8, -6, -20, 0, -9, 8),
    o('Porez na najviše mirovine', 80, 4, -7, 2, -3, 2, 3, 8)] },
  { id: 'povlastene', naziv: 'Povlaštene mirovine', opcije: [
    o('Ne diraju se', 0, -6, 5, 0, -7, -2, -9, -8),
    o('Ukidaju se zastupničke', 20, 7, -9, 2, 7, 3, 9, 8),
    o('Smanjuju se sve', 120, 2, -13, -9, 11, -3, 6, -2)] },
];
export const C = Object.fromEntries(CLAUSES.map((c) => [c.id, c]));

// Pairs of clauses that work together, for better or worse.
export const COMBOS = [
  { naziv: 'Svi nose teret', opis: 'Porez na najviše mirovine i rez povlastica zajedno zvuče pošteno.', ako: (z) => z.placa === 2 && z.povlastene > 0, javnost: 5, stav: { OPORBA: 6, NEOVISNI: 4 } },
  { naziv: 'Dogovor sa selom', opis: 'Raniji odlazak za poljoprivrednike i veće najniže mirovine.', ako: (z) => z.iznimke === 2 && z.najnize > 0, javnost: 0, stav: { HSS: 7 } },
  { naziv: 'Čvrsta ruka', opis: 'Kasnije u mirovinu, a iznimke nema nitko. Sindikati oštre transparente.', ako: (z) => z.dob === 2 && z.iznimke === 0, javnost: -7, stav: { MI: -7 } },
  { naziv: 'Uredna računica', opis: 'Dugi prijelaz, a teški poslovi zaštićeni. Struka klima glavom.', ako: (z) => z.dob === 1 && z.iznimke === 1, javnost: 3, stav: { HSLS: 4, MI: 2 } },
];

export const MINISTERS = [
  { id: 'zlata', ime: 'Zlata Brezovec', uloga: 'Rad i mirovine', pregovor: 1, mediji: 1, struka: 3, osobina: 'Ne umara se. Tablice je odmaraju.' },
  { id: 'stipe', ime: 'Stipe Kolumbić', uloga: 'Veza sa Saborom', pregovor: 3, mediji: 1, struka: 0, osobina: 'Najbolji pregovarač, ali kod HSLS-a mu je snaga samo 1.' },
  { id: 'tena', ime: 'Tena Jagar', uloga: 'Glasnogovornica', pregovor: 1, mediji: 3, struka: 1, osobina: 'Kad je u medijima, slušaju je i neovisni.' },
  { id: 'vinko', ime: 'Vinko Pastuović', uloga: 'Potpredsjednik', pregovor: 2, mediji: 1, struka: 2, osobina: 'Obeća više nego što smije: svaki treći pregovor ostavi dug.' },
];
export const M = Object.fromEntries(MINISTERS.map((m) => [m.id, m]));

const deal = (vrsta, naziv, odnos, x = {}) => ({ vrsta, naziv, odnos, ...x });
export const DEALS = {
  HSS: [deal('novac', 'Vodovod za dvanaest sela', 17, { cijena: 40 }), deal('rijec', 'Daj riječ: teška zanimanja idu ranije', 12, { clanak: 'iznimke', ne: 0 }), deal('dug', 'Usluga, kad zatreba', 15)],
  HSLS: [deal('novac', 'Manji namet za obrtnike', 17, { cijena: 45 }), deal('rijec', 'Daj riječ: nema novog doprinosa', 13, { clanak: 'placa', ne: 1 }), deal('dug', 'Usluga, kad zatreba', 15)],
  MANJINE: [deal('novac', 'Obnova pet škola', 15, { cijena: 35 }), deal('rijec', 'Daj riječ: najniže mirovine rastu', 12, { clanak: 'najnize', ne: 0 }), deal('dug', 'Usluga, kad zatreba', 14)],
  NEOVISNI: [deal('novac', 'Obilaznica koju nitko nije tražio', 18, { cijena: 40 }), deal('rijec', 'Daj riječ: diraju se povlastice', 13, { clanak: 'povlastene', ne: 0 }), deal('dug', 'Usluga, kad zatreba', 16)],
};
const DEBTS = { HSS: 'traži otkup kukuruza po lijepoj cijeni', HSLS: 'traži mjesto u nadzornom odboru', MANJINE: 'traže novac za kulturne domove', NEOVISNI: 'traže most, a rijeku će naći' };
export const DEBT_PRICE = 45;

export const PLACES = [
  { id: 'MI', naziv: 'Vlastiti klub', vjestina: 'pregovor' }, { id: 'HSS', naziv: 'HSS', vjestina: 'pregovor' },
  { id: 'HSLS', naziv: 'HSLS', vjestina: 'pregovor' }, { id: 'MANJINE', naziv: 'Manjine', vjestina: 'pregovor' },
  { id: 'NEOVISNI', naziv: 'Neovisni', vjestina: 'pregovor' }, { id: 'OPORBA', naziv: 'Oporbene klupe', vjestina: 'pregovor' },
  { id: 'mediji', naziv: 'Mediji', vjestina: 'mediji' }, { id: 'struka', naziv: 'Stručna skupina', vjestina: 'struka' },
  { id: 'strajk', naziv: 'Štrajk', vjestina: 'pregovor' },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rnd(s) { s.sjeme = (s.sjeme + 0x6d2b79f5) | 0; let t = Math.imul(s.sjeme ^ (s.sjeme >>> 15), 1 | s.sjeme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

export function fresh(seed) {
  const s = {
    sjeme: seed | 0, tjedan: 1, zakon: { dob: 1, iznimke: 0, najnize: 0, placa: 0, povlastene: 0 }, pocetak: null,
    odnos: Object.fromEntries(GROUPS.map((g) => [g.id, 0])), javnost: 42, racun: 0, potroseno: 0,
    raspored: {}, umor: {}, dogovori: [], cjenkano: {}, dugovi: [], strajk: false, blokada: false, odigrano: [], oporba: null, kraj: null,
  };
  s.pocetak = { ...s.zakon };
  s.oporba = plan(s);
  return s;
}

export const changes = (s) => CLAUSES.filter((c) => s.zakon[c.id] !== s.pocetak[c.id]).length;
const penalty = (s) => (s.tjedan === 1 ? 0 : Math.max(0, changes(s) - 1) * 4);

export function view(s) {
  const spojevi = COMBOS.filter((c) => c.ako(s.zakon));
  const izabrano = CLAUSES.map((c) => c.opcije[s.zakon[c.id]]);
  const sum = (f) => [...izabrano, ...spojevi].reduce((t, x) => t + (f(x) || 0), 0);
  const javnost = clamp(Math.round(s.javnost + sum((x) => x.javnost) - penalty(s)), 0, 100);
  const usteda = izabrano.reduce((t, x) => t + x.usteda, 0) + s.racun - s.potroseno;
  const skupine = GROUPS.map((g) => {
    const volja = g.osnova + s.odnos[g.id] + sum((x) => x.stav[g.id]) + (javnost - 45) * 0.45;
    const mjesta = g.mjesta.map((t) => (volja >= t + 4 ? 'za' : volja > t - 4 ? 'mozda' : 'ne'));
    const n = (k) => mjesta.filter((x) => x === k).length;
    return { id: g.id, volja, mjesta, ukupno: mjesta.length, za: n('za'), mozda: n('mozda') };
  });
  const za = skupine.reduce((t, g) => t + g.za, 0), mozda = skupine.reduce((t, g) => t + g.mozda, 0);
  return { skupine, za, mozda, izgledno: za + mozda / 2, javnost, usteda, spojevi, kazna: penalty(s) };
}
const copy = (s, x) => ({ ...s, ...x });

// A promise forbids one option of a clause.
export const promised = (s, id, i) => s.dogovori.find((d) => d.vrsta === 'rijec' && d.clanak === id && d.ne === i);
export const canChange = (s, id, i) => !s.blokada && !promised(s, id, i);
export function choose(s, id, i) { if (canChange(s, id, i)) s.zakon = { ...s.zakon, [id]: i }; }
export const tryClause = (s, id, i) => view(copy(s, { zakon: { ...s.zakon, [id]: i } }));

export const tired = (s, m) => m !== 'zlata' && (s.umor[m] || 0) >= 2;
export function strength(s, m, p) {
  const place = PLACES.find((x) => x.id === p);
  let v = M[m][place.vjestina];
  if (m === 'stipe' && p === 'HSLS') v = 1;
  return Math.max(0, v - (tired(s, m) ? 1 : 0));
}
export const at = (s, p) => Object.keys(s.raspored).filter((m) => s.raspored[m] === p);
export const power = (s, p) => at(s, p).reduce((t, m) => t + strength(s, m, p), 0);
export const openPlaces = (s) => PLACES.filter((p) => p.id !== 'strajk' || s.strajk);
export const away = (s, m) => s.raspored[m] === 'dug';
export function assign(s, m, p) {
  if (away(s, m)) return;
  s.raspored = { ...s.raspored };
  if (!p || s.raspored[m] === p) delete s.raspored[m]; else s.raspored[m] = p;
}
// What the minister would bring at this place, in plain numbers.
export function forecast(s, m, p) {
  const v = strength(s, m, p);
  if (p === 'mediji') return { javnost: 2 * v };
  if (p === 'struka') return { usteda: Math.min(8 * v, 56 - s.racun) };
  if (p === 'strajk') return { snaga: v };
  const now = view(s), then = view(copy(s, { odnos: { ...s.odnos, [p]: s.odnos[p] + 3 * v } }));
  return { ruke: then.izgledno - now.izgledno, odnos: 3 * v };
}

export const dealsOf = (s, g) => s.dogovori.filter((d) => d.skupina === g);
export const price = (s, g, i) => { const d = DEALS[g][i]; const h = s.cjenkano[g]; return d.vrsta !== 'novac' ? 0 : h === 'da' ? Math.round(d.cijena / 2) : h === 'ne' ? d.cijena + 10 : d.cijena; };
export const worth = (s, g, i) => Math.round(DEALS[g][i].odnos * (dealsOf(s, g).length ? 0.5 : 0.85));
export function dealBlocked(s, g, i) {
  const d = DEALS[g][i];
  if (dealsOf(s, g).some((x) => x.i === i)) return 'Dogovoreno';
  if (dealsOf(s, g).length >= 2) return 'Dosta je dva dogovora po stranci';
  if (d.vrsta === 'rijec' && s.zakon[d.clanak] === d.ne) return `U zakonu sada piše suprotno: „${C[d.clanak].opcije[d.ne].naziv}”`;
  if (d.vrsta === 'dug' && s.dugovi.some((x) => x.skupina === g)) return 'Već im duguješ';
  return '';
}
export function makeDeal(s, g, i) {
  if (dealBlocked(s, g, i)) return;
  const d = DEALS[g][i];
  const odnos = worth(s, g, i), cijena = price(s, g, i);
  s.odnos = { ...s.odnos, [g]: s.odnos[g] + odnos };
  s.potroseno += cijena;
  s.dogovori = [...s.dogovori, { skupina: g, i, vrsta: d.vrsta, naziv: d.naziv, clanak: d.clanak, ne: d.ne, cijena }];
  if (d.vrsta === 'dug') owe(s, g);
}
export const tryDeal = (s, g, i) => { const t = copy(s, { dugovi: [...s.dugovi] }); makeDeal(t, g, i); return view(t); };
const owe = (s, g) => { s.dugovi = [...s.dugovi, { skupina: g, dospijeva: s.tjedan + 2, trazi: DEBTS[g] }]; };
export const haggleChance = (s, g) => Math.min(0.85, 0.35 + 0.15 * power(s, g));
export function haggle(s, g) {
  if (s.cjenkano[g]) return null;
  const da = rnd(s) < haggleChance(s, g);
  s.cjenkano = { ...s.cjenkano, [g]: da ? 'da' : 'ne' };
  if (!da) s.odnos = { ...s.odnos, [g]: s.odnos[g] - 5 };
  return da;
}

export const dueDebts = (s) => s.dugovi.filter((d) => d.dospijeva <= s.tjedan);
// how: 'novac', 'odbij' or the id of a minister who spends the week on the favour.
export function payDebt(s, g, how) {
  s.dugovi = s.dugovi.filter((d) => d.skupina !== g);
  if (how === 'novac') s.potroseno += DEBT_PRICE;
  else if (how === 'odbij') { s.odnos = Object.fromEntries(Object.entries(s.odnos).map(([k, v]) => [k, v - (k === g ? 26 : ['MI', 'OPORBA'].includes(k) ? 0 : 4)])); }
  else s.raspored = { ...s.raspored, [how]: 'dug' };
}

// The opposition shows its next move a week ahead.
function plan(s) {
  const z = s.zakon;
  const target = ['HSS', 'HSLS', 'MANJINE'].sort((a, b) => view(s).skupine.find((g) => g.id === b).za - view(s).skupine.find((g) => g.id === a).za);
  const worst = CLAUSES.map((c) => ({ c, j: c.opcije[z[c.id]].javnost })).sort((a, b) => a.j - b.j)[0];
  const all = [
    { id: 'megafon', clanak: worst.c.id, opcija: z[worst.c.id], w: worst.j < 0 ? 3 : 0 },
    { id: 'kava', skupina: target[Math.floor(rnd(s) * 2)], w: 3 },
    { id: 'amandmani', w: 2 },
    { id: 'strajk', w: !s.strajk && (z.dob === 2 || z.iznimke === 0) ? 4 : 0 },
    { id: 'curenje', w: s.dogovori.filter((d) => d.vrsta !== 'rijec').length ? 3 : 0 },
  ].filter((x) => x.w && s.odigrano.at(-1) !== x.id && s.odigrano.filter((id) => id === x.id).length < 2);
  let r = rnd(s) * all.reduce((t, x) => t + x.w, 0);
  return all.find((x) => (r -= x.w) < 0) || all[0];
}
export function threat(s) {
  const x = s.oporba;
  if (!x) return null;
  const secret = s.dogovori.filter((d) => d.vrsta !== 'rijec').length;
  return {
    megafon: () => ({ naziv: 'Megafon na trgu', opis: `Napadaju članak „${C[x.clanak].opcije[x.opcija].naziv}”. Javnost −10.`, obrana: 'Promijeni taj članak ili pošalji u Medije snagu 2.', odbijeno: s.zakon[x.clanak] !== x.opcija || power(s, 'mediji') >= 2 }),
    kava: () => ({ naziv: `Kava, a na stolu ${G[x.skupina].naziv}`, opis: `Vrbuju tvoje partnere. ${G[x.skupina].kratko}: odnos −20.`, obrana: `Neka tvoj ministar taj tjedan bude ${G[x.skupina].kod}.`, odbijeno: at(s, x.skupina).length > 0 }),
    amandmani: () => ({ naziv: 'Tisuću amandmana', opis: 'Idući tjedan ne možeš mijenjati zakon, a računica gubi 30 milijuna.', obrana: 'Pošalji u Stručnu skupinu snagu 2.', odbijeno: power(s, 'struka') >= 2 }),
    strajk: () => ({ naziv: 'Sindikati najavljuju štrajk', opis: 'Dok traje, svaki tjedan javnost −8 i odnos u tvojoj stranci −6.', obrana: 'Dopusti raniji odlazak za teška zanimanja, a dob 67 ne prije 2038.', odbijeno: s.zakon.dob !== 2 && s.zakon.iznimke !== 0 }),
    curenje: () => ({ naziv: 'Procurio je tvoj dogovor', opis: `Novine imaju popis usluga. Javnost −${5 + 3 * secret}.`, obrana: 'Pošalji u Medije snagu 2.', odbijeno: power(s, 'mediji') >= 2 }),
  }[x.id]();
}

export function endWeek(s) {
  const before = view(s), log = [];
  const add = (dobro, tekst) => log.push({ dobro, tekst });
  const t = threat(s), x = s.oporba;
  s.javnost -= penalty(s);
  if (before.kazna) add(false, `Previše izmjena u jednom tjednu: javnost −${before.kazna}.`);
  for (const g of GROUPS) {
    const v = power(s, g.id);
    if (v) { s.odnos[g.id] += 3 * v; add(true, `${at(s, g.id).map((m) => M[m].ime).join(' i ')} ${g.kod}: odnos +${3 * v}.`); }
  }
  for (const [m, p] of Object.entries(s.raspored)) if (m === 'vinko' && DEALS[p] && !s.dugovi.some((d) => d.skupina === p) && rnd(s) < 1 / 3) { owe(s, p); add(false, `Vinko Pastuović je usput nešto obećao. Sada duguješ: ${G[p].naziv}.`); }
  const media = power(s, 'mediji');
  if (media) { s.javnost += 2 * media; add(true, `Nastupi u medijima: javnost +${2 * media}.`); if (at(s, 'mediji').includes('tena')) s.odnos.NEOVISNI += 4; }
  const more = Math.min(8 * power(s, 'struka'), 56 - s.racun);
  if (more > 0) { s.racun += more; add(true, `Stručna skupina našla je još ${more} milijuna.`); }
  if (s.strajk) {
    if (power(s, 'strajk') >= 3) { s.strajk = false; add(true, 'Štrajk je gotov. Transparenti idu u podrum, za svaki slučaj.'); }
    else if (s.zakon.dob !== 2 && s.zakon.iznimke !== 0) { s.strajk = false; add(true, 'Izmjena zakona umirila je sindikate. Štrajk je gotov.'); }
    else { s.javnost -= 8; s.odnos.MI -= 6; add(false, 'Štrajk traje: javnost −8, odnos u tvojoj stranci −6.'); }
  }
  s.blokada = false;
  // Time works against the government: whoever got no visit cools down.
  const cold = Object.keys(DEALS).filter((g) => !at(s, g).length);
  for (const g of cold) s.odnos[g] -= DRIFT;
  if (cold.length) add(false, `Nitko ih nije posjetio, pa se hlade (odnos −${DRIFT}): ${cold.map((g) => G[g].kratko).join(', ')}.`);
  if (t) {
    if (t.odbijeno) add(true, `${t.naziv}: obranjeno.`);
    else {
      if (x.id === 'megafon') s.javnost -= 10;
      if (x.id === 'kava') s.odnos[x.skupina] -= 20;
      if (x.id === 'amandmani') { s.blokada = true; s.racun -= 30; }
      if (x.id === 'strajk') s.strajk = true;
      if (x.id === 'curenje') s.javnost -= 5 + 3 * s.dogovori.filter((d) => d.vrsta !== 'rijec').length;
      add(false, `${t.naziv}. ${x.id === 'strajk' ? 'Štrajk je počeo.' : t.opis}`);
    }
    s.odigrano = [...s.odigrano, x.id];
  }
  for (const { id } of MINISTERS) s.umor[id] = s.raspored[id] ? (s.umor[id] || 0) + 1 : 0;
  s.raspored = {};
  s.pocetak = { ...s.zakon };
  s.tjedan++;
  s.oporba = s.tjedan < WEEKS ? plan(s) : null;
  const after = view(s);
  return { log, prije: before.izgledno, poslije: after.izgledno, dug: dueDebts(s).length };
}

// Undecided hands decide one by one. Clear hands never change their mind.
export function vote(s) {
  const v = view(s);
  const skupine = v.skupine.map((g) => ({ id: g.id, mjesta: g.mjesta.map((m) => (m === 'mozda' ? (rnd(s) < 0.5 ? 'za' : 'ne') : m)) }));
  const za = skupine.reduce((t, g) => t + g.mjesta.filter((m) => m === 'za').length, 0);
  s.kraj = { za, skupine, usteda: v.usteda, javnost: v.javnost, tjedan: s.tjedan, dugovi: s.dugovi.map((d) => d.skupina),
    zvjezdice: [za >= NEED, za >= NEED && v.usteda >= TARGET, za >= NEED && v.javnost >= 45] };
  return s.kraj;
}
