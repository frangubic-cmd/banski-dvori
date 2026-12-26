// Automatic players for the demo: node demo-drzava/bots.mjs [games]
import * as E from './engine.js';
const N = +process.argv[2] || 200;
const r = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[r(a.length)];
const value = (t) => { // how good the state looks to a player with a plan
  let x = Math.min(E.support(t), 56) * 1.6 + Math.min(0, t.v.saldo + 2.7) * 40;
  for (const id of t.obecanja) { const d = E.K[id], w = (d.do - d.od); x -= Math.max(0, d.dobro > 0 ? d.crta - t.v[id] : t.v[id] - d.crta) / w * 60; }
  return x;
};
const STYLES = {
  pazljivo(s) {
    if (s.mjesec === 40) E.measure(s, 'dodatak');
    if (s.mjesec >= 45) E.measure(s, 'vrpca');
    if (s.mjesec % 3) return;
    const n = Math.max(4, Math.min(16, E.MONTHS - s.mjesec)), now = value(E.ahead(s, n)), moves = [];
    for (const l of E.LEVERS) for (const d of [-1, 1]) { const to = s.p[l.id] + d; if (to >= l.min && to <= l.max) moves.push([l.id, to]); }
    let best = null, top = 0.4;
    const test = (list) => { const c = list.reduce((x, m) => x + E.cost(s, ...m), 0); if (c > s.snaga) return; const g = (value(E.ahead(s, n, (t) => list.forEach((m) => E.set(t, ...m)))) - now) / Math.sqrt(c); if (g > top) { top = g; best = list; } };
    moves.forEach((m, i) => { test([m]); moves.slice(i + 1).forEach((q) => { if (q[0] !== m[0]) test([m, q]); }); });
    if (best) best.forEach((m) => E.set(s, ...m));
  },
  // A person who reads "in a year": tries four levers, does not judge them exactly, moves one.
  prosjecno(s) {
    if (s.mjesec % 2) return;
    const now = value(E.ahead(s, 12));
    let best = null, top = 0.5;
    for (let i = 0; i < 4; i++) { const l = pick(E.LEVERS), to = s.p[l.id] + pick([-1, 1]); if (to < l.min || to > l.max || E.cost(s, l.id, to) > s.snaga) continue; const g = value(E.ahead(s, 12, (t) => E.set(t, l.id, to))) - now + (Math.random() - 0.5) * 6; if (g > top) { top = g; best = [l.id, to]; } }
    if (best) E.set(s, ...best);
    if (s.mjesec >= 42) E.measure(s, 'vrpca');
  },
  // Looks at what is red now and moves one lever that is known to help. Every fifth move is a mistake.
  povrsno(s) {
    if (s.mjesec % 3) return;
    const up = (id) => [id, s.p[id] + 1], down = (id) => [id, s.p[id] - 1];
    const help = { najam: [up('stanovi'), up('nekretnine')], cekanje: [up('zdravstvo')], rast: [up('ulaganja'), down('dohodak')], inflacija: [down('pdv'), down('place'), down('mirovine')], odlazak: [up('stanovi'), up('ulaganja'), down('dohodak')] };
    const group = { umirovljenici: up('mirovine'), radnici: down('dohodak'), javni: up('place'), mladi: up('stanovi'), poduzetnici: down('dohodak') };
    const saving = [up('pdv'), up('nekretnine'), up('dohodak'), down('ulaganja'), down('place')];
    let move;
    if (Math.random() < 0.2) move = [pick(E.LEVERS).id, r(5) - 2];
    else if (s.v.saldo < -2.9) move = pick(saving);
    else { const open = s.obecanja.filter((id) => !E.kept(s, id)); move = open.length && Math.random() < 0.65 ? pick(help[pick(open)]) : group[E.VOTERS.map((g) => g.id).sort((a, b) => s.b[a] - s.b[b])[0]]; }
    E.set(s, ...move);
    if (s.mjesec >= 42) E.measure(s, 'vrpca');
  },
  nasumicno(s) { if (s.mjesec % 3 === 0) { const l = pick(E.LEVERS); E.set(s, l.id, l.min + r(l.max - l.min + 1)); } },
  nista() {},
};
const only = process.argv[3];
for (const [name, act] of Object.entries(STYLES)) {
  if (only && only !== name) continue;
  const n = name === 'pazljivo' ? Math.min(N, 200) : N, t = { izbori: 0, bruxelles: 0, obecanja: 0, sve: 0, pad: 0, glasovi: 0, saldo: 0 }, by = {};
  for (let i = 0; i < n; i++) {
    const ids = E.PROMISES.map((d) => d.id), a = i % 5, b = (a + 1 + (Math.floor(i / 5) % 4)) % 5;
    const s = E.fresh(i * 7919 + 13, [ids[a], ids[b]]);
    while (!s.kraj) { act(s); E.tick(s); }
    const [x, y, z] = s.kraj.uspjeh;
    t.izbori += x; t.bruxelles += y; t.obecanja += z; t.sve += x && y && z; t.pad += s.kraj.pad; t.glasovi += s.kraj.glasovi; t.saldo += s.v.saldo;
    for (const id of s.obecanja) { by[id] ??= [0, 0]; by[id][0] += s.kraj.obecanja.includes(id); by[id][1]++; }
  }
  const p = (k) => `${Math.round((100 * t[k]) / n)}%`;
  console.log(name.padEnd(10), `election ${p('izbori')}  Brussels ${p('bruxelles')}  promises ${p('obecanja')}  ALL ${p('sve')}  fell ${p('pad')}  votes ${(t.glasovi / n).toFixed(1)}  balance ${(t.saldo / n).toFixed(1)}  | ${Object.entries(by).map(([k, v]) => `${k} ${Math.round((100 * v[0]) / v[1])}%`).join(' ')}`);
}
