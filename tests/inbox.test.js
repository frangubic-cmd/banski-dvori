// The hub: categories, the inbox of a period, dependencies, interrupts and older saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as Game from '../js/engine/game.js';
import * as I from '../js/engine/inbox.js';
import { timeline } from '../js/engine/timeline.js';

await load();
const fixture = async (name) => JSON.parse(await readFile(new URL(`./fixtures/${name}.json`, import.meta.url)));
const PARTIES = ['HDZ', 'SDP', 'MOZEMO', 'MOST'];
function find(party, test, { seeds = 12, style = 'dobar', ...rest } = {}) {
  let out = null;
  for (let i = 1; i <= seeds && !out; i++) play(party, i, style, { maxSteps: 900, ...rest, onStep: (s) => { if (!out && test(s)) out = structuredClone(s); } });
  assert.ok(out, 'no such state');
  return out;
}
// Goes through the outcome and whatever follows it, back to the hub.
function finish(s) { for (let i = 0; i < 40 && s.ekran.vrsta !== 'pregled' && s.faza !== 'poraz'; i++) { if (s.ekran.vrsta === 'dogadjaj') Game.answer(s, 0); else if (s.ekran.vrsta === 'kandidat') Game.chooseCandidate(s, s.ekran.kandidati[0].lik); else if (s.ekran.vrsta === 'lokalniPlan') Game.localPlan(s, []); else Game.continueGame(s); } }

test('every event and every step has a category that exists in its phase', () => {
  const K = D.kategorije;
  const phases = { kampanja_fiksni: ['kampanja'], kampanja_nasumicni: ['kampanja'], nastupi: ['kampanja'], medjuizbori: ['vladanje', 'oporba'], oporba_dogadjaji: ['oporba'] };
  for (const pool of Object.keys(K.skupine)) for (const e of D[pool]) {
    const where = e.gdje === 'kampanja' || e.vrsta === 'kampanja' ? ['kampanja'] : ['x-curenje', 'x-oglasi', 'x-portal'].includes(e.id) ? ['kampanja'] : ['debata', 'posebni'].includes(pool) && !e.id.startsWith('x-') ? [] : phases[pool] || ['vladanje'];
    for (const f of where) assert.ok(K.faze[f].includes(I.categoryOfEvent(e.id, f)), `${e.id} in ${f}: ${I.categoryOfEvent(e.id, f)}`);
  }
  for (const e of D.nastavci) assert.ok(K.kategorije[I.categoryOfEvent(e.id, e.gdje || 'vladanje')], e.id);
  for (const id of Object.keys(K.dogadjaji)) assert.ok(D.dogadjaj[id], id);
  for (const list of Object.values(K.faze)) for (const c of list) assert.ok(K.kategorije[c].naziv && K.kategorije[c].ikona && K.kategorije[c].opis, c);
  assert.equal(I.categoryOfEvent('ns2', 'kampanja'), 'dogadjaji');
  assert.equal(I.categoryOfEvent('ns17'), 'proracun'); // g2 -> ns16 -> ns17
});
test('every item met in play has a category, a title and no holes in the text', () => {
  const kinds = new Set();
  for (const p of PARTIES) for (const style of ['dobar', 'nasumican']) play(p, 3, style, { maxSteps: 900, oporba: true, onStep: (s) => {
    if (s.ekran.vrsta !== 'pregled') return;
    for (const x of s.inbox) {
      kinds.add(x.vrsta);
      assert.ok(D.kategorije.faze[s.faza].includes(x.kategorija), `${x.vrsta} ${x.kategorija}`);
      const d = I.describe(s, x);
      assert.ok(d.naslov && d.uvod && !/[{}]|undefined|NaN/.test(d.naslov + d.uvod), JSON.stringify(d));
    }
  } });
  assert.ok(kinds.size >= 20, [...kinds].join());
});
test('the inbox holds exactly what the old queue would bring', async (t) => {
  const tempo = { ...D.tempo };
  t.after(() => Object.assign(D.tempo, tempo));
  // The fixture was made when a quarter had room for fewer topics.
  Object.assign(D.tempo, { mjesta: 3, mjestaMirno: 2 });
  for (const { ocekivano, stanje } of await fixture('queues')) {
    const s = Game.upgrade(stanje);
    Game.next(s);
    const now = [...s.red, ...s.inbox.flatMap((x) => [x.ref, ...(x.ref.lanac || [])])].map((x) => `${x.k}${x.id ? `:${x.id}` : ''}`);
    // The ground, laws, reforms and the work of the opposition are now own moves paid with energy.
    const want = ocekivano.filter((k) => !['provjera', 'tjedan', 'tromjesecje', 'tromjesecjeOporbe', 'teren', 'zakoni', 'reforma', 'oporbaRad'].includes(k));
    // A favour, an empty treasury or frozen funds may join from the check of the situation.
    assert.deepEqual(now.filter((k) => k !== 'provjera' && !k.startsWith('posebni:x-')).sort(), want.filter((k) => !k.startsWith('posebni:x-')).sort());
  }
});
test('saves from the middle of an old queue go on in the hub', async () => {
  for (const [name, old] of Object.entries(await fixture('saves-queue'))) {
    const waiting = old.red.filter((x) => !['provjera', 'tjedan', 'tromjesecje', 'tromjesecjeOporbe', 'lokalniPlan', 'oporbaRad'].includes(x.k)).length;
    const s = Game.upgrade(structuredClone(old));
    // The screen of the opposition's old plan is gone; its moves stand on the hub.
    assert.deepEqual(s.ekran, old.ekran.vrsta === 'oporbaRad' ? { vrsta: 'pregled' } : old.ekran);
    if (['debata', 'tromjesecje'].includes(name)) { assert.equal(s.razdoblje, false); assert.equal(s.inbox.length, 0); } else {
      assert.equal(s.razdoblje, true, name);
      assert.equal(s.inbox.length, waiting, name);
    }
    assert.equal(JSON.stringify(Game.upgrade(structuredClone(s))), JSON.stringify(s)); // once is enough
    const end = play(s.stranka, 5, 'dobar', { from: s, maxSteps: 700, oporba: true });
    assert.ok(end.brojac.tromjesecja + end.brojac.oporba > old.brojac.tromjesecja + 3 || end.ekran.vrsta === 'kraj', name);
  }
});
test('the budget waits for its event and nothing required can be skipped', () => {
  const s = find('SDP', (x) => x.ekran.vrsta === 'pregled' && x.inbox.some((i) => i.vrsta === 'proracunDogadjaj'));
  const [event, vote] = ['proracunDogadjaj', 'proracun'].map((k) => s.inbox.find((x) => x.vrsta === k));
  assert.equal(vote.nakon, event.id);
  assert.equal(Game.openItem(s, vote.id), false);
  assert.equal(Game.endPeriod(s), false);
  assert.ok(Game.openItem(s, event.id));
  Game.answer(s, 0);
  finish(s);
  assert.ok(I.ready(s, s.inbox.find((x) => x.id === vote.id)));
  assert.ok(s.rijeseno.some((x) => x.kategorija === 'proracun' && x.odgovor));
});
test('a question can be put back, but not after the answer', () => {
  const s = find('HDZ', (x) => x.ekran.vrsta === 'pregled' && x.inbox.some((i) => i.vrsta === 'kriza'));
  const item = s.inbox.find((x) => x.vrsta === 'kriza');
  const before = structuredClone(s);
  Game.openItem(s, item.id);
  const { naslov } = s.ekran;
  assert.equal(naslov, I.describe(s, item).naslov);
  assert.ok(Game.leaveItem(s));
  assert.deepEqual(s.inbox.map((x) => x.id), before.inbox.map((x) => x.id));
  Game.openItem(s, item.id);
  assert.equal(s.ekran.naslov, naslov);
  Game.answer(s, 1);
  assert.equal(Game.leaveItem(s), false);
});
test('a proposed law becomes an item of its own and may wait', () => {
  const s = find('HDZ', (x) => x.ekran.vrsta === 'zakoni');
  Game.proposeLaw(s, 'z-kultura');
  assert.equal(s.ekran.vrsta, 'zakon');
  assert.ok(!s.inbox.some((x) => x.vrsta === 'zakoni'));
  assert.ok(Game.leaveItem(s));
  const law = s.inbox.find((x) => x.vrsta === 'zakon');
  assert.ok(law.obavezno && I.describe(s, law).naslov);
  Game.openItem(s, law.id);
  Game.submitLaw(s, []);
  finish(s);
  assert.ok(s.faza === 'poraz' || !s.inbox.some((x) => x.vrsta === 'zakon'));
});
test('an interrupt comes at once, before the hub', () => {
  const s = find('SDP', (x) => x.ekran.vrsta === 'pregled' && x.vlada?.tromjesecje > 2 && x.inbox.some((i) => i.vrsta === 'kriza') && Object.keys(x.vlada.partneri).length > 0);
  Game.openItem(s, s.inbox.find((x) => x.vrsta === 'kriza').id);
  for (const p of Object.values(s.vlada.partneri)) Object.assign(p, { zadovoljstvo: 26, zadnjiUltimatum: -9 });
  Game.answer(s, 0);
  Game.continueGame(s);
  assert.ok(s.ekran.prekid, s.ekran.vrsta);
  assert.equal(Game.leaveItem(s), false);
  assert.equal(Game.endPeriod(s), false);
});
test('the timeline shows the present and the known future', () => {
  let n = 0;
  play('SDP', 2, 'dobar', { maxSteps: 700, oporba: true, onStep: (s) => {
    if (s.ekran.vrsta !== 'pregled') return;
    const t = timeline(s);
    n++;
    assert.ok(t[0].sada && t.length <= 9 && t.every((x) => x.naziv && Array.isArray(x.oznake)));
    if (s.faza === 'kampanja') { assert.equal(t.at(-1).oznake.at(-1).vrsta, 'izbori'); return; }
    const q = s.vlada.tromjesecje;
    t.forEach((x, i) => assert.equal(x.oznake.some((o) => o.vrsta === 'kraj'), q + i === 16));
    if (s.faza === 'vladanje') t.forEach((x, i) => assert.equal(x.oznake.some((o) => o.vrsta === 'proracun'), (q + i) % 4 === 2));
  } });
  assert.ok(n > 40);
});
