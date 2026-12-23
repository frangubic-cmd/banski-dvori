// Local power: 20 counties, 128 cities and 428 municipalities with their heads and councils.
// The starting point is the real result of the local elections in 2025 (data/lokalno.json).
// Each unit there: z county code, t kind (z county, g city, o municipality), n name, b voters,
// c candidates [list, name, percent in the first round, woman], i index of the winner,
// r percent of the winner in the run-off if there was one, v council lists
// [list, seats, percent, names].
import { D } from './data.js';
import { between, clamp, rand, round1 } from './rng.js';

const GROUP = { HDZ: 'HDZ', SDP: 'LIJEVI', MOZEMO: 'LIJEVI', MOST: 'MOST' };
// Which side a list is closer to in a run-off: 1 right, -1 left, 0 neither.
const SIDE = { HDZ: 1, DP: 1, MOST: 0.6, SUVERENISTI: 1, DOMINO: 1, HSLS: 0.3, SDP: -1, MOZEMO: -1, IDS: -0.7, HSS: -0.4, HNS: -0.3, FOKUS: -0.2, SDSS: -0.6 };
export const camp = (code) => GROUP[code] || 'LOKALNI';
export const kindName = { z: 'Županija', g: 'Grad', o: 'Općina' };
export const headTitle = (u, woman) => (u.t === 'z' ? (woman ? 'Županica' : 'Župan') : u.t === 'g' ? (woman ? 'Gradonačelnica' : 'Gradonačelnik') : woman ? 'Načelnica' : 'Načelnik');
export const councilTitle = (u) => (u.t === 'z' ? 'Županijska skupština' : u.z === 'GZ' ? 'Gradska skupština' : u.t === 'g' ? 'Gradsko vijeće' : 'Općinsko vijeće');
export const seatsOf = (u) => u.v.reduce((s, l) => s + l[1], 0);

// Everybody who may run. Where nobody challenged the head last time, the leaders of the
// other council lists do it now, and where the player's camp had nobody, it stays so.
const cache = new Map();
export function runners(u) {
  if (cache.has(u)) return cache.get(u);
  let list = u.c.map(([lista, ime, udio, z]) => ({ lista, ime, udio, z: Boolean(z) }));
  if (list.length === 1) {
    const more = u.v.filter((l) => l[0] !== list[0].lista && l[3].length).slice(0, 3).map((l) => ({ lista: l[0], ime: l[3][0], udio: l[2], z: false }));
    list = [{ ...list[0], udio: more.length ? Math.max(52, 100 - more.reduce((s, m) => s + m.udio, 0)) : 100 }, ...more];
  }
  cache.set(u, list);
  return list;
}

// Who holds what now. Before the first local elections in the game: the data as it is.
export function holdings(state) {
  if (state.lokalno?.celnici?.length === D.lokalno.length) return state.lokalno;
  return { godina: 2025, celnici: D.lokalno.map((u) => u.i), udio: D.lokalno.map((u) => (u.r ? Math.max(50.1, u.r) : u.c[u.i][2])), krug: D.lokalno.map((u) => (u.r ? 2 : 1)), vijeca: D.lokalno.map((u) => u.v.map((l) => l[1])) };
}
export const headOf = (h, i) => runners(D.lokalno[i])[h.celnici[i]];

export function dhondt(votes, seats, threshold) {
  const result = Object.fromEntries(Object.keys(votes).map((k) => [k, 0]));
  const inside = Object.keys(votes).filter((k) => votes[k] >= threshold);
  for (let i = 0; i < seats; i++) {
    const best = inside.reduce((a, b) => (votes[b] / (result[b] + 1) > votes[a] / (result[a] + 1) ? b : a));
    result[best]++;
  }
  return result;
}

const moved = (code, own, rival, d) => (camp(code) === own ? d : camp(code) === rival ? -d * 0.5 : 0);
const percent = (list) => { const sum = list.reduce((a, b) => a + b, 0) || 1; return list.map((x) => (x * 100) / sum); };

function headRace(state, u, held, d, own, rival) {
  const R = D.izbori.lokalni;
  const list = runners(u);
  if (list.length === 1) return { tko: 0, udio: 100, krug: 1 };
  // The voters know the head they have.
  const first = percent(list.map((c, i) => Math.max(1, c.udio + (i === held ? R.poznatCelnik : 0) - (i === u.i && i !== held ? R.poznatCelnik : 0) + moved(c.lista, own, rival, d) + between(state, -R.nemir, R.nemir))));
  const order = first.map((_, i) => i).sort((a, b) => first[b] - first[a]);
  const [a, b] = order;
  if (first[a] > 50) return { tko: a, udio: round1(first[a]), krug: 1 };
  // Run-off: votes of the others go mostly to the nearer side.
  const side = (i) => SIDE[list[i].lista] || 0;
  let forA = first[a];
  for (const i of order.slice(2)) forA += first[i] * clamp(0.5 + (Math.abs(side(i) - side(b)) - Math.abs(side(i) - side(a))) * 0.25, 0.15, 0.85);
  const known = a === held ? 4 : b === held ? -4 : 0;
  forA = clamp(forA + known + between(state, -4, 4), 25, 75);
  return forA > 50 ? { tko: a, udio: round1(forA), krug: 2 } : { tko: b, udio: round1(100 - forA), krug: 2 };
}

// Elections in all units. delta is the swing of the player's camp in points.
export function holdLocal(state, own, rival, delta, focus, year) {
  const R = D.izbori.lokalni;
  const before = holdings(state);
  const now = { godina: year, celnici: [], udio: [], krug: [], vijeca: [] };
  // One mood for each county, so results in neighbouring towns move together.
  const mood = Object.fromEntries(Object.keys(D.karta.zupanije).map((z) => [z, between(state, -R.regija, R.regija) + (focus.includes(z) ? R.teziste : focus.length ? -R.tezisteDrugdje : 0)]));
  D.lokalno.forEach((u, i) => {
    const d = (delta + mood[u.z]) * R.osjetljivost[u.t];
    const head = headRace(state, u, before.celnici[i], d, own, rival);
    now.celnici.push(head.tko); now.udio.push(head.udio); now.krug.push(head.krug);
    const share = percent(u.v.map((l) => Math.max(0.5, l[2] + moved(l[0], own, rival, d) + (rand(state) - 0.5) * R.nemir)));
    const seats = dhondt(Object.fromEntries(share.map((x, k) => [k, x])), seatsOf(u), D.izbori.europski.prag);
    now.vijeca.push(u.v.map((_, k) => seats[k]));
  });
  state.lokalno = now;
  return { before, now };
}

// How much one camp or every list holds.
export function count(h) {
  const r = { z: {}, g: {}, o: {}, v: {} };
  D.lokalno.forEach((u, i) => {
    const c = headOf(h, i).lista;
    r[u.t][c] = (r[u.t][c] || 0) + 1;
    u.v.forEach((l, k) => { r.v[l[0]] = (r.v[l[0]] || 0) + h.vijeca[i][k]; });
  });
  return r;
}
export const ofCamp = (part, own) => Object.entries(part).reduce((s, [code, n]) => s + (camp(code) === own ? n : 0), 0);

// The head of a county, or of Zagreb, which is a city and a county.
export const countyIndex = (kod) => D.lokalno.findIndex((u) => u.z === kod && (u.t === 'z' || kod === 'GZ'));
// Strength of a camp in every county: its share of all votes for councils and assemblies.
export function strength(state, own) {
  const h = holdings(state);
  return Object.fromEntries(Object.keys(D.karta.zupanije).map((kod) => {
    let mine = 0; let all = 0; let celnika = 0; let jedinica = 0;
    D.lokalno.forEach((u, i) => {
      if (u.z !== kod) return;
      u.v.forEach((l, k) => { all += h.vijeca[i][k]; if (camp(l[0]) === own) mine += h.vijeca[i][k]; });
      if (u.t !== 'z') { jedinica++; if (camp(headOf(h, i).lista) === own) celnika++; }
    });
    return [kod, { udio: Math.round((mine * 100) / all), celnika, jedinica }];
  }));
}

const hash = (t) => [...t].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
// Members of a council by list. If a list wins more seats than it had, new people come in.
export function council(h, i) {
  const u = D.lokalno[i];
  const near = D.lokalno.filter((x) => x.z === u.z).flatMap((x) => x.v.flatMap((y) => y[3]));
  const taken = new Set([...near, ...D.likovi.map((c) => c.ime)]);
  return u.v.map((l, k) => {
    const seats = h.vijeca[i][k];
    const people = l[3].slice(0, seats);
    for (let n = 0; people.length < seats; n++) {
      const a = near[hash(u.n + l[0] + k + n) % near.length].split(' ');
      const b = near[hash(`${n}${l[0]}${u.n}${k}`) % near.length].split(' ');
      const name = `${a[0]} ${b.at(-1)}`;
      if (!taken.has(name) || n > 200) { people.push(name); taken.add(name); }
    }
    return { lista: l[0], mjesta: seats, prije: l[1], ljudi: people };
  }).filter((x) => x.mjesta).sort((a, b) => b.mjesta - a.mjesta);
}
