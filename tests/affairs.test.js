// Affairs: shape of the stories, invented people only, and the course in play.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';

await load();
test('eight affairs with four chapters and two verdicts', () => {
  const ids = Object.keys(D.resori.afere);
  assert.ok(ids.length >= 8);
  for (const id of ids) {
    const list = D.afere.filter((e) => e.afera === id);
    assert.deepEqual(list.map((e) => e.poglavlje), [1, 2, 3, 4]);
    assert.deepEqual(Object.keys(list[3].inacice), ['osudjen', 'osloboden']);
    for (const e of list.slice(0, 3)) for (const a of e.inacice.vlada.odgovori) assert.ok(['smjena', 'istraga', 'sutnja', 'obrana', 'ministar'].includes(a.oznaka), e.id);
  }
});
test('the accused are not characters of the game nor real politicians', async () => {
  const accused = ['Brnetić', 'Kovrlija', 'Vidulić', 'Požgaj', 'Šustić', 'Trupković', 'Merkaš', 'Drventić'];
  const text = JSON.stringify(D.afere);
  const map = await readFile(new URL('../data/mapiranje_imena.json', import.meta.url), 'utf8');
  for (const n of accused) { assert.ok(text.includes(n), n); assert.ok(!D.likovi.some((c) => c.ime.includes(n)), n); assert.ok(!map.includes(n), n); }
});
test('affairs run chapter by chapter and end with a verdict', () => {
  let finished = 0;
  for (const p of ['HDZ', 'SDP', 'MOST']) for (let i = 1; i <= 8; i++) {
    const order = {};
    const s = play(p, i, 'dobar', { maxSteps: 900, onStep: (x) => { if (x.ekran.afera && x.ekran.vrsta === 'dogadjaj') (order[`${x.ekran.afera.naziv}${x.afere.sve.length}`] ??= new Set()).add(x.ekran.afera.poglavlje); } });
    for (const o of Object.values(order)) assert.deepEqual([...o], [1, 2, 3, 4].slice(0, o.size));
    finished += s.afere.sve.length;
  }
  assert.ok(finished > 20, String(finished));
});
