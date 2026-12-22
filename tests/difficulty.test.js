// Three levels: harder means a worse start, weaker good effects and stricter partners.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { newGame } from '../js/engine/game.js';
import { byDifficulty } from '../js/engine/difficulty.js';

await load();
test('levels change the start and the effects in the right direction', () => {
  const [a, b, c] = ['lako', 'normalno', 'tesko'].map((l) => newGame('SDP', 1, l));
  assert.ok(a.jedinstvo > b.jedinstvo && b.jedinstvo > c.jedinstvo);
  const e = { javnost: 5, proracun: -5 };
  assert.deepEqual(byDifficulty(b, e), e);
  assert.ok(byDifficulty(a, e).javnost > 5 && byDifficulty(c, e).javnost < 5);
  assert.equal(byDifficulty(c, e).proracun, -5);
});
test('games end on every level and show it in the score', () => {
  for (const [level, name] of [['lako', 'Lako'], ['tesko', 'Teško']]) for (let i = 1; i <= 4; i++) {
    const s = play(['HDZ', 'SDP', 'MOZEMO', 'MOST'][i - 1], i, 'nasumican', { level });
    assert.equal(s.ekran.vrsta, 'kraj');
    assert.equal(s.ekran.bodovi.tezina, name);
  }
});
