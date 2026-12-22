// Headlines and comments fit the decision, stay the same on redraw and do not disturb the dice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import { buildFeed } from '../js/ui/feed.js';

await load();
test('1 to 3 headlines and 2 to 4 comments after every decision', () => {
  let n = 0;
  const texts = new Set();
  for (const p of ['HDZ', 'MOZEMO']) play(p, 4, 'dobar', { maxSteps: 500, onStep: (s) => {
    if (s.ekran.vrsta !== 'ishod') return;
    const before = s.rng;
    const f = buildFeed(s, s.ekran.naslov, s.ekran.odgovor, s.ekran.promjene);
    if (!f) return;
    n++;
    assert.equal(s.rng, before);
    assert.deepEqual(buildFeed(s, s.ekran.naslov, s.ekran.odgovor, s.ekran.promjene), f);
    assert.ok(f.naslovi.length >= 1 && f.naslovi.length <= 3 && f.komentari.length >= 2 && f.komentari.length <= 4);
    assert.equal(new Set(f.komentari.map((c) => c.ime)).size, f.komentari.length);
    for (const x of [...f.naslovi, ...f.komentari]) { assert.ok(x.tekst && !x.tekst.includes('{')); texts.add(x.tekst); }
  } });
  assert.ok(n > 100 && texts.size > 70, `${n} ${texts.size}`);
});
test('commentators are invented', () => {
  for (const p of D.odjeci.ljudi) assert.ok(!D.likovi.some((c) => c.ime === p.ime), p.ime);
});
