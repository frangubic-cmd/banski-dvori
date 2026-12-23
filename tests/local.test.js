// Local elections in every county, city and municipality.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './bots.js';
import { D } from '../js/engine/data.js';
import * as L from '../js/engine/local.js';
import { eligible } from '../js/engine/cabinet.js';
import * as Game from '../js/engine/game.js';

await load();
test('the starting point has all units, with sound percentages, winners and councils', () => {
  const n = (t) => D.lokalno.filter((u) => u.t === t).length;
  assert.deepEqual([n('z'), n('g'), n('o')], [20, 128, 428]);
  for (const u of D.lokalno) {
    assert.ok(u.c[u.i], u.n);
    assert.ok(u.c.reduce((s, c) => s + c[2], 0) <= 101, u.n);
    assert.ok(u.c[u.i][2] > 50 || u.r >= 50, u.n);
    for (const l of u.v) assert.ok(!l[1] || l[3].length === l[1], u.n);
  }
});
const vote = (own, delta, focus, n = 12) => {
  const r = { z: 0, v: 0, is: 0, council: [] };
  for (let i = 0; i < n; i++) {
    const s = { rng: i * 7919 + 1 };
    const { now } = L.holdLocal(s, own, own === 'HDZ' ? 'LIJEVI' : 'HDZ', delta, focus, 2029);
    const c = L.count(now);
    r.z += L.ofCamp(c.z, own) / n; r.v += L.ofCamp(c.v, own) / n;
    r.is += (L.camp(L.headOf(now, L.countyIndex('IS')).lista) === own) / n;
    r.council.push(now);
  }
  return r;
};
test('regions keep their character and the campaign matters', () => {
  assert.ok(vote('HDZ', 0, []).is < 0.1);
  assert.ok(vote('HDZ', 0, []).z > 11 && vote('LIJEVI', 0, []).z < 6);
  assert.ok(vote('LIJEVI', 0, ['IS', 'PG', 'KK']).is > vote('LIJEVI', 0, []).is);
  assert.ok(vote('HDZ', 6, []).v > vote('HDZ', -6, []).v + 300);
});
test('every council is full after an election and nobody sits twice', () => {
  const h = vote('LIJEVI', 8, [], 1).council[0];
  D.lokalno.forEach((u, i) => {
    const people = L.council(h, i);
    assert.equal(people.reduce((s, l) => s + l.mjesta, 0), L.seatsOf(u), u.n);
    for (const l of people) assert.equal(l.ljudi.length, l.mjesta, u.n);
  });
});
test('every party has many of its own people for a ministry', () => {
  for (const [id, names] of [['HDZ', ['HDZ']], ['SDP', ['SDP']], ['MOZEMO', ['Možemo!']], ['MOST', ['Most']]]) {
    const s = Game.newGame(id, 3);
    const own = eligible(s, 'financije').filter((x) => names.includes(D.lik[x].stranka));
    assert.ok(own.length >= 25, `${id}: ${own.length}`);
  }
});
