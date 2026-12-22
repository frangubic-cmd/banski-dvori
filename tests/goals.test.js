// Goals of the term: the offer, progress and the judgement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as Goals from '../js/engine/goals.js';
import * as Game from '../js/engine/game.js';

await load();
const PARTIES = ['HDZ', 'SDP', 'MOZEMO', 'MOST'];

test('at least 24 goals, all with a measure and texts', () => {
  assert.ok(D.ciljevi.ciljevi.length >= 24);
  for (const d of D.ciljevi.ciljevi) { assert.ok(d.naziv && d.opis && d.mjera && d.grupa, d.id); assert.ok([1, 2, 3].includes(d.tezina)); }
});
test('every offer has six goals, none met, failed or in conflict', () => {
  const seen = new Set();
  for (const p of PARTIES) for (let i = 1; i <= 8; i++) play(p, i, i % 2 ? 'dobar' : 'prosjecan', { maxSteps: 900, onStep: (s) => {
    if (s.ekran.vrsta !== 'ciljevi') return;
    const list = s.ekran.ponuda;
    assert.equal(list.length, 6);
    const groups = list.map((g) => D.ciljevi.ciljevi.find((d) => d.id === g.id).grupa);
    assert.equal(new Set(groups).size, 6);
    for (const g of list) {
      seen.add(g.id);
      const x = Goals.progress(s, g);
      assert.ok(!x.propalo && (!x.postignuto || x.cuva), g.id);
      assert.ok(!/[{}]|NaN|undefined/.test(Goals.goalName(g) + x.tekst), Goals.goalName(g));
    }
  } });
  assert.ok(seen.size >= 20, String(seen.size));
});
test('goals are judged at the end of the term and shift the next campaign', () => {
  let checked = 0; let done = 0; let total = 0;
  for (const p of PARTIES) for (let i = 1; i <= 5; i++) play(p, i, 'dobar', { maxSteps: 1200, onStep: (s) => {
    if (s.ekran.vrsta !== 'ocjenaMandata') return;
    checked++; done += s.ekran.popis.filter((g) => g.postignuto).length; total += s.ekran.popis.length;
    assert.equal(s.ekran.popis.length, 3);
    assert.equal(Goals.goalScore(s), s.ciljevi.povijest.reduce((a, x) => a + x.bodovi, 0));
  } });
  assert.ok(checked > 10);
  assert.ok(done / total > 0.3 && done / total < 0.95, `${done}/${total}`);
});
test('an older save without goals gets an offer at the next quarter', () => {
  let s = null;
  play('HDZ', 2, 'dobar', { maxSteps: 400, onStep: (x) => { if (!s && x.ekran.vrsta === 'tromjesecje' && x.vlada.tromjesecje === 3) s = structuredClone(x); } });
  delete s.ciljevi;
  Game.upgrade(s);
  Game.next(s);
  assert.equal(s.ekran.vrsta, 'ciljevi');
});
