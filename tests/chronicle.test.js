// Chronicle and achievements.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import { RULES, reached } from '../js/engine/chronicle.js';

await load();
test('at least 25 achievements, each with its rule', () => {
  assert.ok(D.postignuca.length >= 25);
  assert.deepEqual(D.postignuca.map((p) => p.id).sort(), Object.keys(RULES).sort());
});
test('the chronicle follows the game and most achievements can be reached', () => {
  const all = new Set();
  for (const p of ['HDZ', 'SDP', 'MOZEMO', 'MOST']) for (let i = 1; i <= 8; i++) {
    const s = play(p, i, ['dobar', 'rast', 'nasumican', 'prosjecan'][i % 4], { maxSteps: 1500, level: ['normalno', 'lako', 'tesko', 'lako'][(i >> 1) % 4], oporba: true, onStep: (x) => { for (const id of reached(x)) all.add(id); } });
    assert.ok(s.kronika.length > 0);
    for (const x of s.kronika) assert.ok(x.tekst && x.kad && !/[{}]|undefined|null/.test(x.tekst + x.kad), JSON.stringify(x));
    if (s.brojac.tromjesecja > 8) assert.ok(s.kronika.some((x) => x.vrsta === 'izbori') && s.kronika.some((x) => x.vrsta === 'sabor'));
  }
  const missing = D.postignuca.map((p) => p.id).filter((id) => !all.has(id));
  console.log('nedosegnuto:', missing.join(', '));
  assert.ok(missing.length <= 6, missing.join(', '));
});
