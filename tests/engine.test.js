import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D, applyNames } from '../js/engine/data.js';
import * as G from '../js/engine/government.js';
import * as Game from '../js/engine/game.js';
import { openEvent } from '../js/engine/events.js';
import { jobTitle } from '../js/engine/text.js';
import { scoreToSeats } from '../js/engine/election.js';

await load();
const PARTIES = ['HDZ', 'SDP', 'MOZEMO', 'MOST'];

test('campaign score maps to the seat range from podaci.xlsx', () => {
  for (const [min, mid, max] of [[45, 60, 72], [38, 64, 74], [6, 15, 28]]) {
    assert.equal(scoreToSeats(0, min, mid, max), min);
    assert.equal(scoreToSeats(50, min, mid, max), mid);
    assert.equal(scoreToSeats(100, min, mid, max), max);
    for (let s = 1; s <= 100; s++) assert.ok(scoreToSeats(s, min, mid, max) >= scoreToSeats(s - 1, min, mid, max));
  }
});

test('every election gives 151 seats, 14 per district, and nobody has 76 alone', () => {
  for (const p of PARTIES) for (let i = 0; i < 40; i++) {
    let checked = false;
    play(p, i + 500, ['dobar', 'nasumican', 'los'][i % 3], { maxSteps: 420, onStep: (s) => {
      if (checked || s.ekran.vrsta !== 'izbornaNoc') return;
      checked = true;
      const total = Object.values(s.izbori.mandati).reduce((a, b) => a + b, 0);
      assert.equal(total, 151);
      const sums = {};
      for (const d of s.izbori.jedinice) {
        assert.equal(Object.values(d).reduce((a, b) => a + b, 0), 14);
        for (const [k, v] of Object.entries(d)) sums[k] = (sums[k] || 0) + v;
      }
      for (const [k, v] of Object.entries(sums)) assert.equal(v + (k === 'HDZ' ? 3 : 0), s.izbori.mandati[k]);
      for (const l of ['HDZ', 'LIJEVI', 'MOST']) assert.ok(s.izbori.mandati[l] < 76);
    } });
    assert.ok(checked);
  }
});

for (const p of PARTIES) {
  test(`${p}: games always end and all texts are complete`, () => {
    for (let i = 0; i < 40; i++) {
      const s = play(p, i + 1000, i % 2 ? 'nasumican' : 'dobar', { onStep: (st) => {
        const text = JSON.stringify([st.ekran.situacija, st.ekran.pitanje, st.ekran.tekst, st.ekran.odgovori?.map((o) => o.tekst), st.ekran.reakcija]);
        assert.ok(!/[{}]L:|\{@|undefined|NaN|\{Vok|\{[a-z]+\}/.test(text), text);
        for (const k of ['rejting', 'budzet', 'jedinstvo', 'imidz']) assert.ok(Number.isFinite(st[k]), k);
      } });
      assert.equal(s.ekran.vrsta, 'kraj');
      assert.ok(Number.isFinite(s.ekran.bodovi.ukupno));
    }
  });
  test(`${p}: neither certain to win nor certain to lose`, () => {
    const inGov = (style, n) => Array.from({ length: n }, (_, i) => play(p, i + 1, style)).filter((s) => s.vlada).length / n;
    assert.ok(inGov('dobar', 30) >= 0.7, 'good play should usually reach government');
    assert.ok(inGov('los', 60) <= 0.8, 'bad play must be able to lose');
  });
}
test('files used by the game do not include the name mapping', () => assert.ok(!D.mapiranje_imena));

test('a dismissed minister always has a successor, also in saves made before the experts existed', () => {
  for (const p of ['HDZ', 'SDP', 'MOZEMO', 'MOST']) {
    let seen = false;
    play(p, 3, 'dobar', { maxSteps: 400, onStep: (s) => {
      if (seen || s.ekran?.vrsta !== 'tromjesecje') return;
      seen = true;
      const c = structuredClone(s);
      delete c.smijenjeni;
      for (let round = 0; round < 4; round++) for (const r of Object.keys(D.resori.ministarstva)) {
        if (!G.canReplace(c, r)) continue;
        const list = G.replacements(c, r);
        assert.ok(list.length >= 5, `${p} ${r}: ${list.length}`);
        G.replaceMinister(c, r, list[0].id);
        assert.match(jobTitle(c, list[0].id), new RegExp(`^Minist.* ${D.resori.titule[r]}`));
      }
      const [r] = G.weakestMinistries(c, 1);
      const old = c.kabinet[r];
      Object.assign(c.ekran, { vrsta: 'x' });
      openEvent(c, 'x-ministar', { roles: { nezadovoljnik: old }, kind: 'posebni' });
      Game.answer(c, 1);
      assert.ok(!Object.values(c.kabinet).includes(old));
      assert.equal(c.ekran.novi[0].resor, r);
    } });
    assert.ok(seen, p);
  }
});

test('own names change only the shown name and can be taken back', () => {
  const c = D.lik['vedran-skok'];
  assert.deepEqual(applyNames('vedran skok =  Pero   Perić\n\nNetko Treći = X\nbez znaka'), { promijenjeno: 1, nepoznato: ['Netko Treći = X', 'bez znaka'] });
  assert.equal(c.ime, 'Pero Perić');
  applyNames('');
  assert.equal(c.ime, 'Vedran Skok');
});
