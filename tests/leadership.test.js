// Delegates, leadership elections, the rival's exit and the new party.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as Game from '../js/engine/game.js';
import * as L from '../js/engine/leadership.js';
import { eligible } from '../js/engine/cabinet.js';
import { runElection } from '../js/engine/election.js';

await load();
const governing = (party = 'SDP', seed = 2) => { let s = null; play(party, seed, 'dobar', { maxSteps: 400, onStep: (x) => { if (!s && x.ekran.vrsta === 'tromjesecje') s = structuredClone(x); } }); return s; };
const ask = (s, id, delegates) => { s.delegati = delegates; L.openLeadership(s, 'redovni'); if (s.ekran.id !== id) { s.odigrano = s.odigrano.filter((x) => !x.startsWith('vo')); s.odigrano.push(...['vo1', 'vo2', 'vo3'].filter((x) => x !== id)); L.openLeadership(s, 'redovni'); } };

test('weak support feeds the rival, strong support does the opposite', () => {
  const run = (public_, unity) => { const s = governing(); s.vlada.javnost = public_; s.jedinstvo = unity; s.delegati = 350; for (let i = 0; i < 6; i++) L.closeDelegates(s); return s.delegati; };
  assert.ok(run(30, 25) > 450 && run(70, 60) < 320);
});
test('regular contest every four years, early one when the rival is strong', () => {
  const s = governing();
  s.vlada.tromjesecje = 12; assert.equal(L.contestDue(s), 'redovni');
  s.vlada.tromjesecje = 9; s.delegati = 300; assert.equal(L.contestDue(s), null);
  s.delegati = 600; assert.equal(L.contestDue(s), 'rani');
});
test('losing the contest ends the game', () => {
  const s = governing();
  s.delegati = 700;
  L.vote(s);
  assert.equal(s.ekran.pobjeda, false);
  Game.continueGame(s);
  assert.equal(s.ekran.vrsta, 'kraj');
  assert.equal(s.ekran.uzrok, 'vodstvo');
});
test('co-opting gives a real post, pushing out brings a new rival and sometimes a new party', () => {
  const s = governing();
  const rival = L.rivalOf(s);
  ask(s, 'vo1', 400);
  if (s.ekran.id === 'vo1') { Game.answer(s, 0); assert.ok(Object.values(s.kabinet).includes(rival)); }
  let splits = 0;
  for (let i = 1; i <= 12; i++) {
    const x = governing('HDZ', i);
    const old = L.rivalOf(x);
    const seats = x.vlada.vlastiti;
    x.red = [];
    ask(x, 'vo3', 450);
    Game.answer(x, 2);
    assert.notEqual(L.rivalOf(x), old);
    assert.ok(!Object.values(x.kabinet).includes(old) && !eligible(x, 'obrana').includes(old));
    if (x.raskol) {
      splits++;
      assert.equal(x.vlada.vlastiti, seats - x.raskol.ruke);
      const r = runElection({ ...x, mandat: x.mandat + 1 });
      assert.ok(r.mandati.NOVISTOL > 0);
      assert.equal(Object.values(r.mandati).reduce((a, b) => a + b, 0), 151);
    }
  }
  assert.ok(splits > 4);
  assert.ok(D.stranke.ostale.some((o) => o.raskol));
});
