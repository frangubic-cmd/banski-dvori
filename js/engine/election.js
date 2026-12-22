import { D, partyInfo } from './data.js';
import { apportion, between, round1 } from './rng.js';
import { party } from './text.js';
import { splitActive } from './leadership.js';
import { campaignScore } from './campaign.js';

const DISTRICT_SEATS = 14;

// Score 0 -> minimum, 50 -> polls, 100 -> maximum; flat near both ends.
export function scoreToSeats(score, min, mid, max) {
  const half = Math.PI / 2;
  if (score <= 50) return Math.round(min + (mid - min) * (1 - Math.cos((score / 50) * half)));
  return Math.round(mid + (max - mid) * Math.sin(((score - 50) / 50) * half));
}

export function runElection(state) {
  const p = party(state);
  const own = D.stranke.liste[p.lista];
  const score = campaignScore(state);
  const lift = state.partneri.reduce((s, id) => s + D.partneri.partneri.find((x) => x.id === id).minimum, 0);
  // Partners raise the floor, and half of that lift also reaches the middle.
  const min = own.minimum + lift;
  const mid = Math.min(own.maksimum - 1, own.sredina + Math.floor(lift / 2));
  const seats = Math.min(own.maksimum, scoreToSeats(score, min, mid, own.maksimum));

  // The remaining district seats go to the other lists by polling strength.
  const weights = {};
  for (const [id, l] of Object.entries(D.stranke.liste)) {
    if (id === p.lista) continue;
    const change = id === p.protivnickaLista ? state.protivnik / state.polazniProtivnik : 1;
    weights[id] = l.sredina * change * between(state, 0.96, 1.04);
  }
  for (const o of D.stranke.ostale) {
    if (o.raskol && !splitActive(state)) continue;
    if (!state.partneri.includes(o.id)) weights[o.id] = o.mandati * between(state, 0.85, 1.15);
  }
  const totals = { [p.lista]: seats, ...apportion(140 - seats, weights) };
  const districts = splitByDistrict(state, totals);

  const seatsAll = { ...totals };
  seatsAll.HDZ += D.stranke.liste.HDZ.dijaspora;
  for (const m of D.stranke.manjine) seatsAll[m.id] = m.mandati;

  const result = { ocjena: score, mandati: seatsAll, jedinice: districts, vlastiti: seats + (p.lista === 'HDZ' ? 3 : 0) };
  // The joint list splits its seats between SDP and Možemo!.
  const left = seatsAll.LIJEVI;
  let shareSDP = own.udioSDP || D.stranke.liste.LIJEVI.udioSDP;
  if (p.lista === 'LIJEVI') {
    const shift = Math.max(0, Math.min(10, (score - 40) / 4.5));
    shareSDP += p.id === 'SDP' ? shift : -shift;
  }
  result.udioSDP = round1(shareSDP);
  result.SDP = Math.round((left * shareSDP) / 100);
  result.MOZEMO = left - result.SDP;
  result.izlazna = exitPoll(state, seatsAll);
  return result;
}

function exitPoll(state, seats) {
  return Object.fromEntries(['HDZ', 'LIJEVI', 'MOST'].map((id) => [id,
    Math.max(1, Math.round(seats[id] + between(state, -3.4, 3.4)))]));
}

// Fits a 10 x parties table: every district has 14 seats, every party its total.
function splitByDistrict(state, totals) {
  const ids = Object.keys(totals).filter((id) => totals[id] > 0);
  const p = party(state);
  const table = Array.from({ length: 10 }, (_, d) => ids.map((id) => {
    const l = D.stranke.liste[id];
    if (l) {
      let w = l.snagaPoJedinicama[d];
      if (id === p.lista) {
        const lead = D.lik[state.nositelji[d + 1]];
        w *= 1 + 0.06 * state.teren[d].posjeti + 0.03 * state.teren[d].novac + 0.04 * ((lead?.poznatost || 1) - 3);
        for (const pid of state.partneri) if (D.partneri.partneri.find((x) => x.id === pid).jedinica === d + 1) w *= 1.15;
      }
      return w;
    }
    return D.stranke.ostale.find((o) => o.id === id).jaka.includes(d + 1) ? 5 : 0.15;
  }));
  for (let round = 0; round < 60; round++) {
    for (const row of table) scale(row, DISTRICT_SEATS);
    ids.forEach((id, c) => {
      const sum = table.reduce((s, r) => s + r[c], 0);
      table.forEach((r) => { r[c] *= totals[id] / sum; });
    });
  }
  return roundTable(table, ids, totals);
}
function scale(row, target) {
  const sum = row.reduce((a, b) => a + b, 0);
  row.forEach((v, i) => { row[i] = (v * target) / sum; });
}

// Rounds the table to whole seats while keeping row and column totals exact.
function roundTable(table, ids, totals) {
  const seats = table.map((r) => r.map(Math.floor));
  const needRow = seats.map((r) => DISTRICT_SEATS - r.reduce((a, b) => a + b, 0));
  const needCol = ids.map((id, c) => totals[id] - seats.reduce((s, r) => s + r[c], 0));
  const cells = [];
  table.forEach((r, d) => r.forEach((v, c) => cells.push({ d, c, rest: v - Math.floor(v) })));
  cells.sort((a, b) => b.rest - a.rest);
  for (const { d, c } of cells) if (needRow[d] > 0 && needCol[c] > 0) { seats[d][c]++; needRow[d]--; needCol[c]--; }
  // Whatever is left is solved by a swap through another party in another district.
  for (let guard = 0; guard < 200 && needRow.some((n) => n > 0); guard++) {
    const d = needRow.findIndex((n) => n > 0);
    const c = needCol.findIndex((n) => n > 0);
    seats[d][c]++; needRow[d]--; needCol[c]--;
  }
  return seats.map((r) => Object.fromEntries(ids.map((id, c) => [id, r[c]]).filter(([, n]) => n > 0)));
}

export function majorities(result) {
  const m = result.mandati;
  const small = Object.entries(m).filter(([id]) => !D.stranke.liste[id]);
  const sum = (ids) => ids.reduce((s, id) => s + (m[id] || 0), 0);
  const all = small.map(([id]) => id);
  const left = all.filter((id) => !['DP', 'SUVERENISTI'].includes(id));
  return [
    { naziv: 'HDZ + Most', ruke: sum(['HDZ', 'MOST']) },
    { naziv: 'HDZ + manjine i manje stranke bez DP-a', ruke: sum(['HDZ', ...all.filter((i) => i !== 'DP' && i !== 'SUVERENISTI')]) },
    { naziv: 'SDP + Možemo!, manjine i manje stranke', ruke: sum(['LIJEVI', ...left]) },
  ].map((x) => ({ ...x, moguce: x.ruke >= 76 }));
}
export const shortName = (id) => partyInfo(id).naziv;
