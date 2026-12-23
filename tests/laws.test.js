// Bills in the Sabor: expected votes, concessions, the vote, the veto and reforms.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as Game from '../js/engine/game.js';
import * as Z from '../js/engine/laws.js';

await load();
const at = (kind, party = 'HDZ', seed = 1) => { let s = null; for (let i = seed; i < seed + 20 && !s; i++) play(party, i, 'rast', { maxSteps: 700, onStep: (x) => { if (!s && x.ekran.vrsta === kind) s = structuredClone(x); } }); return s; };

test('every ministry has a law and every reform has positions', () => {
  for (const r of Object.keys(D.resori.ministarstva)) assert.ok(D.zakoni.zakoni.some((z) => z.resor === r), r);
  for (const t of D.teme.teme) assert.ok(D.zakoni.reforme[t.id], t.id);
  for (const z of D.zakoni.zakoni) {
    const sign = Object.entries(z.odmah).map(([k, v]) => (k === 'deficit' ? -v : v));
    assert.ok(sign.some((v) => v > 0) && sign.some((v) => v < 0), z.id);
  }
});
test('the chamber always has 151 members', () => {
  for (const p of ['HDZ', 'SDP', 'MOZEMO', 'MOST']) for (let seed = 1; seed <= 4; seed++) {
    play(p, seed, 'dobar', { maxSteps: 400, onStep: (s) => {
      if (s.ekran.vrsta !== 'tromjesecje') return;
      const rows = Z.chamber(s);
      assert.equal(rows.reduce((a, g) => a + g.mandati, 0), 151);
      assert.ok(rows.every((g) => g.mandati >= 0));
      const f = Z.forecast(s, D.zakoni.zakoni[0].stav);
      assert.equal(f.za + f.neodlucno + f.protiv, 151);
    } });
  }
});
test('concessions bring votes and cost something', () => {
  const s = at('zakoni');
  Game.proposeLaw(s, 'z-kultura');
  assert.equal(s.ekran.vrsta, 'zakon');
  const before = Z.forecast(s, s.zakon.stav).za;
  const all = ['amandman', 'regija', 'mjesto'];
  assert.ok(Z.forecast(s, s.zakon.stav, all).za >= before);
  const unity = s.jedinstvo;
  const budget = s.vlada.proracun;
  Game.submitLaw(s, all);
  assert.ok(s.jedinstvo < unity || s.vlada.proracun < budget);
});
const voting = (yes, odnos = 'nas') => { const s = at('zakoni'); s.predsjednik.odnos = odnos; Game.proposeLaw(s, 'z-promet'); s.zakon.prognoza = [{ id: 'HDZ', naziv: 'HDZ', mandati: 151, uloga: 'vlastiti', bod: 99, protiv: yes ? 0 : 100 }]; s.red = [{ k: 'tromjesecje' }]; s.zakon.cijena = {}; Z.voteLaw(s); return s; };
test('a passed law works now and later, a failed one only hurts', () => {
  const start = at('zakoni');
  const count = start.odgode.length;
  const laws = start.zakoni.length;
  const ok = voting(true);
  assert.equal(ok.ekran.vrsta, 'glasanje');
  assert.ok(ok.ekran.ishod.promjene);
  assert.equal(ok.zakoni.length, laws + 1);
  assert.ok(ok.odgode.length > count && ok.odgode.some((o) => o.ucinci.bdp > 0));
  assert.ok(!Z.availableLaws(ok).some((z) => z.id === 'z-promet'));
  const bad = voting(false);
  assert.equal(bad.ekran.proslo, false);
  assert.ok(bad.ekran.promjene.javnost < 0 && bad.ekran.promjene.jedinstvo < 0);
  assert.equal(bad.zakon, null);
  Game.continueGame(bad);
  assert.equal(bad.zakoni.length, laws);
  assert.notEqual(bad.ekran.vrsta, 'glasanje');
});
test('an opposing president can send a law back only once', () => {
  let vetoes = 0;
  for (let i = 0; i < 20; i++) {
    const s = at('zakoni', 'HDZ', i + 1);
    s.predsjednik.odnos = 'kohabitacija';
    Game.proposeLaw(s, 'z-promet');
    s.zakon.prognoza = [{ id: 'HDZ', naziv: 'HDZ', mandati: 151, uloga: 'vlastiti', bod: 99, protiv: 0 }];
    s.zakon.cijena = {}; s.red = [{ k: 'tromjesecje' }];
    Z.voteLaw(s);
    Game.continueGame(s);
    if (s.ekran.podvrsta !== 'veto') continue;
    vetoes++;
    Game.answer(s, 0);
    Game.next(s);
    assert.equal(s.ekran.vrsta, 'glasanje');
    Game.continueGame(s);
    assert.notEqual(s.ekran.podvrsta, 'veto');
    break;
  }
  assert.ok(vetoes);
});
test('a full reform is a bill, giving up is not', () => {
  const s = at('reforme');
  Game.startReform(s, 'korupcija');
  const other = structuredClone(s);
  Game.answer(s, 0);
  assert.equal(s.ekran.vrsta, 'zakon');
  assert.equal(s.reforme.length, 0);
  Game.withdrawLaw(s);
  assert.equal(s.reforme.length, 0);
  Game.answer(other, 2);
  assert.equal(other.ekran.vrsta, 'ishod');
});
