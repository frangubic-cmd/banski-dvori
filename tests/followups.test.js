// Decisions that come back: tags, versions, chains, reminders and repeats.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as F from '../js/engine/followups.js';
import { drawEvent } from '../js/engine/events.js';
import * as Game from '../js/engine/game.js';

await load();
const PARTIES = ['HDZ', 'SDP', 'MOZEMO', 'MOST'];

test('at least 40 follow-ups, each with a real parent, sensible timing and versions', () => {
  assert.ok(D.nastavci.length >= 40);
  for (const e of D.nastavci) {
    const parent = D.dogadjaj[e.od];
    assert.ok(parent, `${e.id} <- ${e.od}`);
    assert.ok(e.min >= 4 && e.max <= 24 && e.min <= e.max, e.id);
    for (const k of Object.keys(e.inacice)) if (k !== 'sve') for (const i of k.split('+')) assert.ok(['0', '1', '2'].includes(i), e.id);
    if (e.gdje === 'kampanja') for (const v of Object.values(e.inacice)) for (const a of v.odgovori) for (const key of Object.keys(a.odmah)) assert.ok(['rejting', 'budzet', 'jedinstvo', 'imidz', 'protivnik'].includes(key), `${e.id}: ${key}`);
  }
  assert.ok(D.nastavci.filter((e) => Object.keys(e.inacice).length > 1).length >= 20);
});
test('at least ten chains have three steps', () => {
  const ids = new Set(D.nastavci.map((e) => e.id));
  assert.ok(D.nastavci.filter((e) => ids.has(e.od)).length >= 10);
});
test('follow-ups come 4 to 24 quarters later, remind of the decision and never repeat', () => {
  let n = 0; let across = 0; const seen = new Set();
  for (const p of PARTIES) for (let i = 1; i <= 6; i++) {
    const mine = new Set(); let prev = null; let dec = [];
    play(p, i, i % 2 ? 'dobar' : 'rast', { level: 'lako', maxSteps: 1400, onStep: (s) => {
      const e = s.ekran;
      if (e !== prev && e.podvrsta === 'nastavak' && e.vrsta === 'dogadjaj') {
        n++; seen.add(e.id);
        assert.ok(!mine.has(e.id), e.id); mine.add(e.id);
        const d = dec.find((x) => x.id === D.dogadjaj[e.id].od);
        const age = F.today(s) - d.kad;
        assert.ok(age >= 4 && age <= 24, `${e.id}: ${age}`);
        if (Math.ceil(d.kad / 16) < s.mandat) across++;
        assert.ok(e.podsjetnik.includes(d.tekst) && /20\d\d/.test(e.podsjetnik) && !/[{}]|undefined|NaN/.test(e.podsjetnik + e.situacija), e.podsjetnik);
      }
      prev = e; dec = s.odluke;
    } });
  }
  assert.ok(n > 100, String(n));
  assert.ok(across > 10, String(across));
  assert.ok(seen.size > 30, String(seen.size));
});
test('when every event was played, only one of the oldest comes back', () => {
  const s = Game.newGame('SDP', 5);
  const order = Array.from({ length: D.krize.length }, () => drawEvent(s, 'krize'));
  assert.equal(new Set(order).size, D.krize.length);
  for (let i = 0; i < 10; i++) assert.ok(order.indexOf(drawEvent(s, 'krize')) < 14 + i);
});
test('finishing a half-done reform counts as the full reform', () => {
  let done = 0;
  for (const p of PARTIES) for (let i = 1; i <= 8; i++) play(p, i, i % 2 ? 'rast' : 'nasumican', { level: 'lako', maxSteps: 900, onStep: (s) => {
    const e = s.ekran;
    if (e.vrsta === 'ishod' && e.podvrsta === 'nastavak' && e.odabir === 0 && D.dogadjaj[e.dogadjaj].dovrsava) { done++; assert.equal(s.reforme.filter((r) => r.tema === D.dogadjaj[e.dogadjaj].dovrsava).length, 1); assert.equal(s.reforme.find((r) => r.tema === D.dogadjaj[e.dogadjaj].dovrsava).razina, 1); }
  } });
  assert.ok(done > 0);
});
test('an older save without decisions keeps working', () => {
  let s = null;
  play('SDP', 3, 'dobar', { maxSteps: 500, onStep: (x) => { if (!s && x.ekran.vrsta === 'tromjesecje' && x.vlada.tromjesecje === 5) s = structuredClone(x); } });
  delete s.odluke; delete s.nastavci; delete s.pokusaji;
  Game.upgrade(s);
  Game.next(s);
  assert.deepEqual([s.odluke, s.nastavci], [[], []]);
});
