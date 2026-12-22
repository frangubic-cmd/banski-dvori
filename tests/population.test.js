// Population: links with growth, pensions and the public debate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import * as P from '../js/engine/population.js';

await load();
const governing = () => { let s = null; play('SDP', 2, 'dobar', { maxSteps: 400, onStep: (x) => { if (!s && x.ekran.vrsta === 'tromjesecje') s = structuredClone(x); } }); return s; };
test('starts near the latest real figures', () => {
  let first = null;
  play('HDZ', 1, 'dobar', { maxSteps: 1, onStep: (s) => { first ??= s.stanovnistvo; } });
  assert.equal(first.broj, 3870);
});
test('faster growth and jobs bring people, more people help the budget', () => {
  const run = (bdp, broj) => { const s = governing(); s.bdp = bdp; s.stanovnistvo.broj = broj; let notes; for (let i = 0; i < 8; i++) notes = P.closePopulation(s); return { s, notes }; };
  assert.ok(run(90, 3870).s.stanovnistvo.migracije > run(75, 3870).s.stanovnistvo.migracije + 10);
  assert.ok(run(82, 3780).notes.find((n) => n.promjene.proracun).promjene.proracun < 0);
  assert.ok(run(82, 3960).notes.find((n) => n.promjene.proracun).promjene.proracun > 0);
});
test('many foreign workers help growth and heat up the debate', () => {
  const s = governing();
  s.stanovnistvo.radnici = 200;
  assert.ok(P.labourGrowth(s) > 0);
  assert.ok(P.closePopulation(s).some((n) => n.promjene.javnost < 0));
  P.changePopulation(s, 'migracije', -40); s.stanovnistvo.radnici = 60;
  assert.ok(P.labourGrowth(s) < 0);
});
