// Ministers: eligibility, traits, partners' departments and effects on events.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as C from '../js/engine/cabinet.js';
import * as G from '../js/engine/government.js';

await load();
test('every new government has a full cabinet, partners get what they were promised', () => {
  let seen = 0;
  for (const p of ['HDZ', 'SDP', 'MOZEMO', 'MOST']) for (let i = 1; i <= 12; i++) play(p, i, i % 2 ? 'dobar' : 'nasumican', { maxSteps: 330, onStep: (s) => {
    if (s.ekran.vrsta !== 'sastav') return;
    seen++;
    const { cabinet, fromPartners } = s.ekran.gov;
    assert.deepEqual(Object.keys(cabinet).sort(), Object.keys(D.resori.ministarstva).sort());
    assert.equal(new Set(Object.values(cabinet)).size, Object.keys(cabinet).length, `${p} ${i}: ${JSON.stringify(cabinet)}`);
    for (const [r, id] of Object.entries(fromPartners)) assert.ok(C.eligible(s, r, id).includes(cabinet[r]), `${r} ${id}`);
    for (const r of Object.keys(cabinet)) {
      if (!fromPartners[r]) assert.ok(C.eligible(s, r).length >= 5, r);
      const t = C.traits(s, cabinet[r], r);
      assert.ok(t.sposobnost >= 1 && t.sposobnost <= 5 && t.odanost >= 1 && t.odanost <= 5 && ['nizak', 'srednji', 'visok'].includes(t.rizik));
    }
  } });
  assert.ok(seen > 20);
});
test('competence helps good effects and softens bad ones', () => {
  assert.deepEqual(C.byCompetence({ javnost: 5, proracun: -5, deficit: -0.5 }, 5), { javnost: 5.8, proracun: -4.2, deficit: -0.58 });
  assert.deepEqual(C.byCompetence({ javnost: 5, proracun: -5 }, 3), { javnost: 5, proracun: -5 });
});
test('departments promised to a partner cannot be reshuffled', () => {
  let done = false;
  play('SDP', 2, 'dobar', { maxSteps: 500, onStep: (s) => {
    if (done || s.ekran.vrsta !== 'tromjesecje') return;
    done = true;
    const promised = Object.keys(s.vlada.resoriPartnera).filter((r) => s.vlada.partneri[s.vlada.resoriPartnera[r]]);
    for (const r of Object.keys(s.kabinet)) assert.equal(G.canReplace(s, r), !promised.includes(r));
  } });
  assert.ok(done);
});
