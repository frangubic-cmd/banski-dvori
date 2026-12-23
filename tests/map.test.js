// The map knows every county and district, and regions follow the last election.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import { regionalSupport } from '../js/engine/government.js';
import { countyMap, nightMap } from '../js/ui/map.js';

await load();
test('all 21 counties are drawn and are the ones in the local election data', () => {
  assert.equal(Object.keys(D.karta.zupanije).length, 21);
  assert.deepEqual([...new Set(D.lokalno.map((u) => u.z))].sort(), Object.keys(D.karta.zupanije).sort());
  assert.equal((countyMap('x', (kod) => ({ boja: '#000', opis: kod })).match(/<path/g) || []).length, 21);
});
test('regional support stays close to the national number', () => {
  let ok = 0;
  for (const p of ['HDZ', 'SDP', 'MOST']) play(p, 3, 'dobar', { maxSteps: 400, onStep: (s) => {
    if (s.ekran.vrsta !== 'tromjesecje') return;
    const r = regionalSupport(s);
    assert.equal(r.length, 10);
    assert.ok(r.every((x) => x >= 0 && x <= 100));
    assert.ok(Math.abs(r.reduce((a, b) => a + b, 0) / 10 - s.vlada.javnost) < 4);
    assert.ok(nightMap(s.izbori.jedinice).includes('Zagreb'));
    ok++;
  } });
  assert.ok(ok > 5);
});
