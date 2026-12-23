// The opposition leader: plans, pays, warns, strikes and remembers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as O from '../js/engine/opponent.js';
import * as Game from '../js/engine/game.js';

await load();
const PARTIES = ['HDZ', 'SDP', 'MOZEMO', 'MOST'];
function sample(party, seed, q) {
  let out = null;
  play(party, seed, 'dobar', { level: 'lako', maxSteps: 900, onStep: (s) => { if (!out && s.ekran.vrsta === 'tromjesecje' && s.mandat === 1 && s.vlada.tromjesecje === q) out = structuredClone(s); } });
  return out;
}

test('every move has a hint, a price, an outcome and at least one event with four kinds of response', () => {
  const tags = new Set();
  for (const k of Object.keys(D.protivnik.cijena)) {
    assert.ok(D.protivnik.najava[k].length === 2 && D.protivnik.ishod[k] && D.protivnik.ucinak[k], k);
    const list = D.potezi.filter((e) => e.vrsta === k);
    assert.ok(list.length, k);
    for (const e of list) for (const a of e.inacice.vlada.odgovori) { assert.ok(a.oznaka in D.protivnik.odgovor, e.id); tags.add(a.oznaka); }
  }
  assert.equal(tags.size, 4);
});
test('a move is announced first, answered, and only then it strikes; strength is never negative', () => {
  const kinds = new Set(); let moves = 0; let unannounced = 0;
  for (const p of PARTIES) for (let i = 1; i <= 6; i++) {
    let announced = false; let prev = null;
    play(p, i, 'dobar', { maxSteps: 700, onStep: (s) => {
      assert.ok(s.suprotna.snaga >= 0 && s.suprotna.snaga <= 100);
      if (s.ekran === prev) return;
      prev = s.ekran;
      if (s.ekran.vrsta === 'tromjesecje') announced = Boolean(s.suprotna.plan);
      if (s.ekran.podvrsta === 'potez' && s.ekran.vrsta === 'dogadjaj') { moves++; kinds.add(s.suprotna.plan.vrsta); if (!announced) unannounced++; }
    } });
  }
  assert.ok(moves > 40, String(moves));
  assert.equal(unannounced, 0);
  assert.ok(kinds.size >= 5, [...kinds].join());
});
test('the best answers weaken the strike', () => {
  const loss = (tag) => { let sum = 0; for (let i = 1; i <= 12; i++) { const s = sample('SDP', i, 4); s.suprotna.snaga = 90; s.suprotna.plan = { vrsta: 'slabost', partner: null, najava: 0, odgovor: tag }; const before = s.vlada.javnost; O.closeOpponent(s); sum += before - s.vlada.javnost; } return sum; };
  assert.ok(loss('zanemari') > 2 * loss('suzbij'));
  assert.ok(loss('zanemari') > 2 * loss('dogovor'));
});
test('the opponent cannot make a move it cannot pay for', () => {
  const s = sample('HDZ', 3, 5);
  s.suprotna.snaga = 5;
  assert.deepEqual(O.options(s), {});
});
test('memory feeds question time, the debate and the campaign', () => {
  const seen = new Set();
  for (const p of PARTIES) for (let i = 1; i <= 6; i++) play(p, i, 'dobar', { maxSteps: 1500, onStep: (s) => { if (s.ekran.vrsta === 'dogadjaj' && /^op[akd]\d/.test(s.ekran.id)) { seen.add(s.ekran.id.slice(0, 3)); assert.ok(!/[{}]|undefined/.test(s.ekran.situacija)); } } });
  assert.deepEqual([...seen].sort(), ['opa', 'opd', 'opk']);
});
test('an older save gets a fresh opponent', () => {
  const s = sample('MOST', 2, 3);
  delete s.suprotna;
  Game.upgrade(s);
  assert.deepEqual(s.suprotna, O.freshOpponent());
});
