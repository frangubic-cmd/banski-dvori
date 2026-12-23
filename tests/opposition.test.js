// Life in opposition: the choice after a loss, moves, the other government and the way back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as Game from '../js/engine/game.js';
import * as X from '../js/engine/opposition.js';
import { computeScore } from '../js/engine/ending.js';
import { quarterName } from '../js/engine/government.js';
import { absolute } from '../js/engine/time.js';

await load();
const PARTIES = ['HDZ', 'SDP', 'MOZEMO', 'MOST'];
// Stops a bot at the first screen that fits.
function at(p, seed, style, test, opts = {}) {
  let found = null;
  for (let i = seed; i < seed + 40 && !found; i++) play(p, i, style, { oporba: true, maxSteps: 900, ...opts, onStep: (s) => { if (!found && test(s)) found = structuredClone(s); } });
  assert.ok(found, `${p} ${style}`);
  return found;
}
const working = (p, style = 'nasumican') => at(p, 1, style, (s) => s.ekran.vrsta === 'pregled' && s.faza === 'oporba' && s.vlada.tromjesecje < 9);

test('at least 25 opposition events use only campaign indicators', () => {
  assert.ok(D.oporba_dogadjaji.length >= 25);
  const ok = ['rejting', 'budzet', 'jedinstvo', 'imidz', 'protivnik', 'delegati'];
  for (const e of D.oporba_dogadjaji) for (const v of Object.values(e.inacice)) for (const a of v.odgovori) for (const k of [...Object.keys(a.odmah), ...Object.keys(a.odgodjeno.ucinci)]) assert.ok(ok.includes(k), `${e.id}: ${k}`);
});
test('a loss offers a choice; stopping there gives the score that was shown', () => {
  for (const p of PARTIES) {
    const s = at(p, 1, 'nasumican', (x) => x.ekran.vrsta === 'poraz');
    const shown = s.ekran.bodovi;
    const stop = structuredClone(s);
    Game.endHere(stop);
    assert.equal(stop.ekran.vrsta, 'kraj');
    assert.equal(stop.ekran.bodovi.ukupno, shown);
    const d = s.delegati;
    Game.enterOpposition(s);
    assert.equal(s.faza, 'oporba');
    assert.ok(s.delegati > d, 'defeat strengthens the rival');
    assert.ok(X.rivalHands(s.oporba) >= 76);
    assert.ok(!Object.keys(s.oporba.partneri).includes(p));
    assert.ok(s.ekran.ponuda.length >= 2 && s.ekran.ponuda.every((g) => !X.goalMet(s, g)));
  }
});
test('moves cost energy and money and rest for a quarter', () => {
  const s = working('SDP');
  Object.assign(s, { budzet: 60 }); s.energija.ima = 4;
  const law = structuredClone(s);
  assert.ok(Game.act(s, 'regije'));
  assert.equal(s.energija.ima, 3);
  assert.ok(s.budzet < 60);
  assert.equal(Game.act(s, 'regije'), false, 'the same move only once a quarter');
  assert.ok(Game.act(s, 'sjena'));
  assert.equal(Game.act(s, 'nepovjerenje'), false, 'the vote is too expensive now');
  assert.equal(s.energija.ima, 1);
  const done = Game.act(law, 'zakon-oporbe', 'cijene');
  assert.ok(done.tekst.includes(D.tema.cijene.naziv));
});
test('courting partners makes a vote of no confidence and a law more likely', () => {
  const s = working('SDP');
  const law = X.lawChance(s); const vote = X.noConfidenceOdds(s).sansa;
  for (const p of Object.values(s.oporba.partneri)) { p.zadovoljstvo = 30; p.naklonost = 3; }
  assert.ok(Object.keys(s.oporba.partneri).length);
  assert.ok(X.lawChance(s) > law);
  assert.ok(X.noConfidenceOdds(s).sansa >= vote);
});
test('the other government changes the country and its parties stay in range', () => {
  const s = working('SDP');
  const before = [s.bdp, s.dug, s.stanovnistvo.broj, s.deficit];
  for (let i = 0; i < 4; i++) { s.vlada.tromjesecje++; X.closeCountry(s); }
  [s.bdp, s.dug, s.stanovnistvo.broj, s.deficit].forEach((x, i) => assert.notEqual(x, before[i]));
  assert.equal(s.oporba.odluke.length, new Set(s.oporba.odluke).size);
});
test('early elections come in spring and the calendar goes on without a jump', () => {
  // Without a local or presidential race on the way to spring.
  const direct = (x) => { const c = structuredClone(x); Game.earlyElection(c); return c.mandat === x.mandat + 1; };
  const s = at('SDP', 1, 'prosjecan', (x) => x.ekran.vrsta === 'padVlade' && x.vlada.tromjesecje < 12 && direct(x));
  const m = s.mandat;
  const now = absolute(s);
  Game.earlyElection(s);
  assert.equal(s.mandat, m + 1);
  assert.equal(s.pocetci[m + 1] % 4, 0);
  assert.ok(s.pocetci[m + 1] >= now && s.pocetci[m + 1] < now + 4);
  assert.match(quarterName({ ...s, vlada: { tromjesecje: 1 } }), /^ljeto/);
  assert.equal(s.ekran.vrsta, 'ocjenaOporbe');
});
test('a new majority inherits the rest of the term and the state of the country', () => {
  let checked = 0;
  for (let i = 1; i < 25 && !checked; i++) {
    let from = null;
    play('SDP', i, 'prosjecan', { oporba: true, maxSteps: 900, onStep: (s) => {
      if (s.pregovori?.srednji && s.ekran.vrsta === 'sastav') from = { q: s.vlada.tromjesecje, bdp: s.bdp, m: s.mandat };
      else if (from && s.faza === 'vladanje') { assert.equal(s.mandat, from.m); assert.equal(s.vlada.tromjesecje, from.q); assert.equal(s.bdp, from.bdp); assert.equal(s.oporba, null); assert.equal(s.niz, 0); from = null; checked++; }
    } });
  }
  assert.ok(checked);
});
test('two lost terms in a row bring a leadership contest', () => {
  const s = at('SDP', 1, 'los', (x) => x.ekran.vrsta === 'poraz' && x.oporbaZaredom === 1);
  Game.enterOpposition(s);
  assert.equal(s.red.filter((x) => x.k === 'oporbaVodstvo').length, 2);
  assert.equal(s.red.at(-1).k, 'vodstvoGlasanje');
  const end = play('SDP', 3, 'los', { oporba: true });
  assert.equal(end.ekran.uzrok, 'vodstvoOporba');
});
test('governing is worth more than opposition, even with every goal', () => {
  const p = D.oporba.bodovi;
  assert.ok(p.tromjesecje * 2 < 12);
  const s = working('HDZ');
  const a = computeScore(s).ukupno;
  s.brojac.oporba += 16; s.brojac.oporbaZakoni += 3; s.brojac.oporbaCiljevi += 2;
  assert.ok(computeScore(s).ukupno - a < 16 * 12);
});
test('long games through opposition stay whole and quarters stay short', () => {
  let screens = 0; let quarters = 0; let back = 0;
  for (const p of PARTIES) for (const [i, style] of ['dobar', 'nasumican'].entries()) {
    let last = null;
    const s = play(p, 20 + i, style, { oporba: true, maxSteps: 1500, level: 'tesko', onStep: (x) => {
      const e = x.ekran;
      if (e === last) return;
      last = e;
      assert.ok(!/undefined|NaN|\{[a-zA-Z@]+\}/.test(JSON.stringify(e)), JSON.stringify(e).slice(0, 200));
      if (x.faza !== 'oporba') return;
      if (!['ishod', 'pregled'].includes(e.vrsta)) screens++;
      if (e.vrsta === 'tromjesecjeOporbe') quarters++;
      assert.ok(x.vlada.tromjesecje <= 16);
    } });
    back += s.brojac.povratci;
  }
  assert.ok(back > 0);
  assert.ok(screens / quarters >= 2.5 && screens / quarters <= 6, String(screens / quarters));
});
test('a save from before this change gets the new fields', () => {
  const s = at('HDZ', 1, 'dobar', (x) => x.faza === 'vladanje' && x.mandat === 2);
  for (const k of ['pocetci', 'niz', 'oporba', 'oporbaZaredom']) delete s[k];
  for (const k of ['oporba', 'oporbaZakoni', 'oporbaCiljevi', 'srusene', 'povratci']) delete s.brojac[k];
  Game.upgrade(s);
  assert.equal(s.niz, 1);
  assert.equal(s.oporba, null);
  assert.equal(computeScore(s).oporba, 0);
});
