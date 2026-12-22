// Deficit, debt and the excessive deficit procedure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as F from '../js/engine/finance.js';

await load();
const governing = () => { let s = null; play('SDP', 2, 'dobar', { maxSteps: 400, onStep: (x) => { if (!s && x.ekran.vrsta === 'tromjesecje') s = structuredClone(x); } }); return s; };
const kind = (id) => id && D.dogadjaj[id].vrsta;

test('starts at 2.8 % deficit and 55 % debt', () => {
  let first = null;
  play('HDZ', 1, 'dobar', { maxSteps: 1, onStep: (s) => { first ??= [s.deficit, s.dug]; } });
  assert.deepEqual(first, [2.8, 55]);
});
test('warning, procedure, measures, sanctions, exit', () => {
  const s = governing();
  const at = (q, d) => { s.vlada.tromjesecje = q; s.deficit = d; return kind(F.review(s)); };
  assert.equal(at(5, 3), null);
  assert.equal(at(5, 3.4), 'upozorenje');
  assert.equal(at(7, 3.4), null);
  assert.equal(at(9, 3.4), 'otvaranje');
  assert.equal(at(11, 3.4), 'mjere');
  assert.deepEqual(F.procedureCost(s), { bruxelles: -1 });
  assert.equal(at(13, 3.4), 'mjere');
  assert.equal(at(15, 3.4), 'sankcija');
  assert.ok(F.procedureCost(s).proracun < 0);
  s.mandat = 2;
  assert.equal(at(1, 2.9), 'izlaz');
  assert.equal(s.fiskalno.izlazi, 1);
  assert.equal(F.procedureCost(s), null);
});
test('a full treasury lowers the deficit, growth lowers debt', () => {
  const run = (proracun, growth) => { const s = governing(); s.vlada.proracun = proracun; for (let i = 0; i < 12; i++) F.closeFinance(s, growth); return s; };
  assert.ok(run(70, 0.1).deficit < 2 && run(15, 0.1).deficit > 3.5);
  assert.ok(run(50, 0.4).dug < run(50, 0).dug);
});
