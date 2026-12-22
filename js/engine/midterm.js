// Elections between two parliamentary ones: local, European and presidential.
import { D, partyInfo } from './data.js';
import { between, clamp, pick, round1 } from './rng.js';
import { applyEffects, changeRelation } from './effects.js';
import { candidatePool } from './campaign.js';
import { drawEvent, openEvent } from './events.js';
import { splitActive } from './leadership.js';
import { remember } from './opponent.js';
import { note } from './chronicle.js';
import { leaveCabinet } from './government.js';
import { party, roleHolder } from './text.js';
import { absolute } from './time.js';

export { absolute };

// Quarter 1 of the first term is the summer of 2028.
export const summerYear = (state) => 2028 + Math.floor((absolute(state) - 1) / 4);

// Which elections fall into this quarter. Real calendar: local in May, European in June,
// presidential around New Year.
export function dueElections(state) {
  const q = state.vlada.tromjesecje % 4;
  const I = D.izbori;
  const due = [];
  if (q === 0 && (summerYear(state) + 1 - I.lokalni.prva) % I.lokalni.svakih === 0) due.push('lokalni');
  if (q === 1 && (summerYear(state) - I.europski.prva) % I.europski.svakih === 0) due.push('europski');
  if (q === 3 && summerYear(state) >= state.predsjednik.sljedeci) due.push('predsjednicki');
  return due;
}
export function raceSteps(vrsta) {
  const events = Array.from({ length: D.izbori[vrsta].dogadjaja }, () => ({ k: 'utrkaDogadjaj', vrsta }));
  return vrsta === 'predsjednicki' ? [{ k: 'kandidat' }, ...events, { k: 'krug', krug: 1 }]
    : [{ k: 'utrka', vrsta }, ...events, { k: 'utrkaRezultat', vrsta }];
}

const INTRO = {
  lokalni: { naslov: 'Lokalni izbori', tekst: 'Svibanj je. Dvadeset županija, Zagreb i još tri velika grada biraju vlast, a svi će rezultat čitati kao ocjenu Vlade. Pred vama su tri odluke.' },
  europski: { naslov: 'Izbori za Europski parlament', tekst: 'Lipanj je. Hrvatska bira dvanaest zastupnika. Lista ispod pet posto ostaje bez mjesta. Pred vama su dvije odluke.' },
};
export function openRace(state, vrsta) {
  state.utrka = { vrsta, zalet: 0 };
  state.ekran = { vrsta: 'poruka', slika: 'teren', ...INTRO[vrsta], gumb: 'U kampanju' };
}
export function raceEvent(state, vrsta) {
  state.utrka ??= { vrsta, zalet: 0 };
  openEvent(state, drawEvent(state, 'medjuizbori', (e) => e.vrsta === vrsta), { kind: 'utrka' });
}

// How much better or worse than usual the player's camp does, in percentage points.
export function swing(state) {
  const u = D.izbori.ucinak;
  const v = state.vlada;
  const split = splitActive(state) ? D.vodstvo_pravila.raskol.swing : 0;
  return clamp(split + (v.javnost - u.sredina) * u.javnost + (state.jedinstvo - 50) * u.jedinstvo + state.utrka.zalet * u.zalet + between(state, -1.5, 1.5), -13, 13);
}
const grade = (d) => (d >= D.izbori.ucinak.granicaDobro ? 'dobro' : d <= D.izbori.ucinak.granicaLose ? 'lose' : 'osrednje');

// Moves the player's share and lets the others share the difference.
function shares(state, base, own, delta, noise) {
  const now = {};
  const size = Math.max(0.35, Math.min(1, base[own] / 30));
  now[own] = Math.max(2, base[own] + delta * size + between(state, -noise, noise));
  const rest = Object.keys(base).filter((k) => k !== own);
  const left = 100 - now[own];
  const weight = Object.fromEntries(rest.map((k) => [k, Math.max(1, base[k] + between(state, -noise, noise))]));
  const sum = rest.reduce((s, k) => s + weight[k], 0);
  for (const k of rest) now[k] = (weight[k] * left) / sum;
  return Object.fromEntries(Object.entries(now).map(([k, v]) => [k, round1(v)]));
}
const winner = (u) => Object.keys(u).reduce((a, b) => (u[b] > u[a] ? b : a));

function finishRace(state, vrsta, ocjena, extra) {
  const promjene = applyEffects(state, D.izbori[vrsta][ocjena], { soften: false });
  if (ocjena === 'lose') remember(state, 'izbori', vrsta === 'lokalni' ? 'loš rezultat na lokalnim izborima' : 'loš rezultat na europskim izborima');
  if (ocjena === 'lose') changeRelation(state, party(state).rival, -5);
  state.medjuizbori.push({ vrsta, ocjena, mandat: state.mandat, q: state.vlada.tromjesecje, ...extra.zapis });
  const local = vrsta === 'lokalni';
  note(state, 'izbori', `${local ? 'Lokalni izbori' : 'Europski izbori'}: osvojeno ${extra.osvojeno} od ${local ? '21 županije' : '12 mjesta'} (${{ dobro: 'dobar rezultat', osrednje: 'osrednji rezultat', lose: 'loš rezultat' }[ocjena]}).`);
  state.utrka = null;
  state.ekran = { vrsta: 'izboriRezultat', izbori: vrsta, ocjena, promjene, ...extra };
}

export function localResult(state) {
  const own = party(state).lista;
  const delta = swing(state);
  const run = (x) => { const u = shares(state, x.udjeli, own, delta, 3.5); return { kod: x.kod, naziv: x.naziv, udjeli: u, pobjednik: winner(u), prije: winner(x.udjeli) }; };
  const zupanije = D.izbori.zupanije.map(run);
  // Zagreb is a county and a city, so it is counted once.
  const zagreb = zupanije.find((z) => z.kod === 'GZ');
  const gradovi = D.izbori.gradovi.map((g) => (g.kod === 'zagreb' ? { ...zagreb, kod: 'zagreb', naziv: 'Zagreb' } : run(g)));
  const osvojeno = zupanije.filter((z) => z.pobjednik === own).length;
  finishRace(state, 'lokalni', grade(delta), { zupanije, gradovi, osvojeno, prije: zupanije.filter((z) => z.prije === own).length, zapis: { osvojeno } });
}

export function dhondt(votes, seats, threshold) {
  const result = Object.fromEntries(Object.keys(votes).map((k) => [k, 0]));
  const inside = Object.keys(votes).filter((k) => votes[k] >= threshold);
  for (let i = 0; i < seats; i++) {
    const best = inside.reduce((a, b) => (votes[b] / (result[b] + 1) > votes[a] / (result[a] + 1) ? b : a));
    result[best]++;
  }
  return result;
}
export function europeanResult(state) {
  const e = D.izbori.europski;
  const delta = swing(state);
  const own = party(state).id;
  const udjeli = shares(state, e.liste, own, delta, 1.2);
  const others = { ...udjeli };
  delete others.OSTALI;
  const mjesta = dhondt(others, e.mjesta, e.prag);
  finishRace(state, 'europski', grade(delta), { udjeli, mjesta, osvojeno: mjesta[own], zapis: { osvojeno: mjesta[own] } });
}

// ---- President ------------------------------------------------------------
const rivals = (state) => (party(state).lista === 'LIJEVI' ? 'HDZ' : party(state).lista === 'HDZ' ? 'LIJEVI' : state.vlada.partneri.HDZ ? 'LIJEVI' : 'HDZ');
const pool = (list) => D.likovi.filter((c) => (list === 'LIJEVI' ? ['SDP', 'Možemo!'] : list === 'HDZ' ? ['HDZ'] : ['Most']).includes(c.stranka) && !c.izmisljen);

export function candidates(state) {
  const p = party(state);
  const taken = [p.lider, p.rival, state.predsjednik.lik, ...(state.napustili || [])];
  const own = candidatePool(state).filter((c) => !c.izmisljen && !taken.includes(c.id)).sort((a, b) => b.poznatost - a.poznatost || a.rizik - b.rizik)
    .slice(0, 5).map((c) => ({ lik: c.id, tabor: p.lista }));
  // A coalition partner may offer a common candidate.
  const partners = Object.entries(state.vlada.partneri).map(([id, x]) => ({ lik: x.lik, tabor: D.stranke.liste[id] ? id : p.lista, partner: id }))
    .filter((c) => !taken.includes(c.lik) && !own.some((o) => o.lik === c.lik)).slice(0, 3);
  return [...own, ...partners];
}
// Expected first-round share before the campaign.
export const startingShare = (c) => D.izbori.predsjednicki.tabor[c.tabor] + (D.lik[c.lik].poznatost - 4) * 3 + (c.partner ? 1 : 0);

export function openCandidates(state) {
  state.utrka = { vrsta: 'predsjednicki', zalet: 0 };
  state.ekran = { vrsta: 'kandidat', kandidati: candidates(state) };
}
export function chooseCandidate(state, lik) {
  const c = state.ekran.kandidati.find((x) => x.lik === lik);
  const list = rivals(state);
  const options = pool(list).filter((x) => x.poznatost >= 4 && x.id !== party(state).protivnik && x.id !== state.predsjednik.lik && x.id !== lik && !Object.values(state.kabinet).includes(x.id));
  state.utrka.kandidat = c;
  state.utrka.protukandidat = { lik: pick(state, options).id, tabor: list };
  const changes = c.partner ? applyEffects(state, { sabor: 3, jedinstvo: -4 }, { soften: false }) : applyEffects(state, { jedinstvo: 2, sabor: -1 }, { soften: false });
  const ime = (x) => D.lik[x].ime;
  state.ekran = { vrsta: 'poruka', slika: 'studio', naslov: 'Utrka za Pantovčak', gumb: 'U kampanju', promjene: changes,
    tekst: `${ime(lik)} ulazi u utrku uz vašu potporu${c.partner ? ` i uz znak stranke ${partyInfo(c.partner).naziv}` : ''}. S druge strane stoji ${ime(state.utrka.protukandidat.lik)}. Ako nitko ne prijeđe pola, slijedi drugi krug.` };
}

export function firstRound(state) {
  const e = D.izbori.predsjednicki;
  const u = state.utrka;
  const shift = swing(state);
  const votes = { [u.kandidat.lik]: startingShare(u.kandidat) + shift, [u.protukandidat.lik]: startingShare(u.protukandidat) - shift * 0.4 + between(state, -2, 2) };
  for (const t of e.treci) if (!votes[t.lik]) votes[t.lik] = t.udio + between(state, -3, 3);
  const mid = D.likovi.find((c) => c.id === (party(state).lista === 'MOST' || u.kandidat.tabor === 'MOST' ? 'darko-bernardin' : 'marino-miletovic'));
  if (!votes[mid.id]) votes[mid.id] = 13 + between(state, -3, 3);
  const sum = Object.values(votes).reduce((a, b) => a + Math.max(1, b), 0);
  const redom = Object.entries(votes).map(([lik, v]) => ({ lik, udio: round1((Math.max(1, v) * 100) / sum) })).sort((a, b) => b.udio - a.udio);
  u.prvi = redom;
  if (redom[0].udio > 50) return elect(state, redom[0].lik, redom, 1);
  u.drugi = [redom[0].lik, redom[1].lik];
  const inside = u.drugi.includes(u.kandidat.lik);
  state.ekran = { vrsta: 'krug', krug: 1, redom, unutra: inside };
  u.zalet = 0;
  if (inside) state.red.unshift({ k: 'utrkaDogadjaj', vrsta: 'krug2' }, { k: 'krug', krug: 2 });
  else state.red.unshift({ k: 'krug', krug: 2 });
  return undefined;
}
export function secondRound(state) {
  const u = state.utrka;
  const [a, b] = u.drugi;
  const share = (lik) => u.prvi.find((x) => x.lik === lik).udio;
  let first = 50 + (share(a) - share(b)) * 0.55 + between(state, -3, 3);
  if (a === u.kandidat.lik) first += u.zalet * 0.9;
  if (b === u.kandidat.lik) first -= u.zalet * 0.9;
  first = round1(clamp(first, 30, 70));
  if (first === 50) first = 50.1;
  const redom = [{ lik: a, udio: first }, { lik: b, udio: round1(100 - first) }].sort((x, y) => y.udio - x.udio);
  elect(state, redom[0].lik, redom, 2);
}
function elect(state, lik, redom, krug) {
  const e = D.izbori.predsjednicki;
  const u = state.utrka;
  const won = lik === u.kandidat.lik;
  const opponent = lik === u.protukandidat.lik;
  // A minister who moves to Pantovčak leaves the cabinet.
  const novi = leaveCabinet(state, Object.keys(state.kabinet).filter((r) => state.kabinet[r] === lik));
  // The calendar stays fixed even if an older save voted later.
  const year = summerYear(state);
  state.predsjednik = { lik, odnos: won ? 'nas' : 'kohabitacija', sljedeci: year + e.svakih - ((year - e.prva) % e.svakih) };
  const promjene = applyEffects(state, won ? e.pobjeda : e.poraz, { soften: false });
  state.medjuizbori.push({ vrsta: 'predsjednicki', ocjena: won ? 'dobro' : 'lose', mandat: state.mandat, q: state.vlada.tromjesecje, lik, pobjeda: won });
  note(state, 'izbori', `Predsjednički izbori: na Pantovčak ide ${D.lik[lik].ime}${won ? ', kandidat Vladina tabora' : ''}.`);
  state.utrka = null;
  state.ekran = { vrsta: 'krug', krug, redom, kraj: true, pobjeda: won, protivnik: opponent, promjene, novi };
}

// Pantovčak between elections: friction or favours. Returns an event id or null.
export function presidentEvent(state, roll) {
  const e = D.izbori.predsjednicki;
  const o = state.predsjednik.odnos;
  if (o === 'zatecen') return null;
  const vrsta = o === 'nas' ? 'naklonost' : 'kohabitacija';
  if (roll > (o === 'nas' ? e.sansaNaklonosti : e.sansaKohabitacije)) return null;
  return drawEvent(state, 'predsjednik', (x) => x.vrsta === vrsta);
}
export const presidentTitle = (state) => (D.lik[roleHolder(state, 'predsjednik')].spol === 'z' ? 'Predsjednica' : 'Predsjednik');

// While the player is in opposition these elections are only a line in the quarterly report.
export function autoRaces(state) {
  const out = [];
  const own = D.stranke.liste[party(state).lista];
  for (const vrsta of dueElections(state)) {
    if (vrsta === 'predsjednicki') {
      const e = D.izbori.predsjednicki;
      const ours = between(state, 0, 1) < 0.5 + (50 - state.vlada.javnost) / 100;
      const list = ours ? party(state).lista : rivals(state);
      const people = pool(list).filter((c) => c.poznatost >= 4 && ![party(state).lider, party(state).rival, party(state).protivnik, state.predsjednik.lik, ...Object.values(party(state).osoblje)].includes(c.id));
      if (!people.length) continue;
      const lik = pick(state, people).id;
      const year = summerYear(state);
      state.predsjednik = { lik, odnos: ours ? 'nas' : 'kohabitacija', sljedeci: year + e.svakih - ((year - e.prva) % e.svakih) };
      note(state, 'izbori', `Predsjednički izbori: na Pantovčak ide ${D.lik[lik].ime}.`);
      out.push({ tekst: `Predsjednički izbori: na Pantovčak ide ${D.lik[lik].ime}${ours ? ', uz vašu potporu. Čestitka je poslana prva' : '. Vaš kandidat čestita iz automobila'}.`, promjene: applyEffects(state, { rejting: ours ? 0.8 : -0.4, jedinstvo: ours ? 2 : -1 }, { soften: false }) });
      continue;
    }
    const u = D.izbori.ucinak;
    const delta = (state.rejting - own.anketa) * 1.2 + (48 - state.vlada.javnost) * 0.15 + between(state, -3, 3);
    const ocjena = delta >= u.granicaDobro ? 'dobro' : delta <= u.granicaLose ? 'lose' : 'osrednje';
    state.medjuizbori.push({ vrsta, ocjena, mandat: state.mandat, q: state.vlada.tromjesecje });
    const ime = vrsta === 'lokalni' ? 'Lokalni izbori' : 'Europski izbori';
    const opis = { dobro: 'dobar rezultat. Ulagači u plakate opet se javljaju', osrednje: 'rezultat je kakav je bio i prije', lose: 'loš rezultat. Stožer krivi vrijeme' }[ocjena];
    note(state, 'izbori', `${ime} iz oporbe: ${{ dobro: 'dobar', osrednje: 'osrednji', lose: 'loš' }[ocjena]} rezultat.`);
    out.push({ tekst: `${ime}: ${opis}.`, promjene: applyEffects(state, { dobro: { rejting: 1, jedinstvo: 3 }, osrednje: { rejting: 0.2, jedinstvo: -1 }, lose: { rejting: -0.8, jedinstvo: -3 } }[ocjena], { soften: false }) });
  }
  return out;
}
