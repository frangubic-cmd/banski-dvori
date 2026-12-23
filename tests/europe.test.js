// GDP per capita (EU27 = 100): data, growth, yearly report, saves and realism.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as E from '../js/engine/europe.js';
import * as G from '../js/engine/government.js';
import * as Game from '../js/engine/game.js';
import { computeScore } from '../js/engine/ending.js';

await load();
const PARTIES = ['HDZ', 'SDP', 'MOZEMO', 'MOST'];
const quarter = (p, seed, n, style = 'dobar', level = 'normalno') => {
  let found = null;
  play(p, seed, style, { level, maxSteps: 900, onStep: (s) => { if (!found && s.ekran.vrsta === 'tromjesecje' && s.brojac.tromjesecja === n) found = structuredClone(s); } });
  return found;
};

test('27 EU countries and 12 others, Croatia starts at 79 in 2025', () => {
  const eu = D.bdp.drzave.filter((c) => c.eu);
  assert.equal(eu.length, 27);
  assert.equal(D.bdp.drzave.length, 39);
  assert.equal(eu.find((c) => c.kod === 'HR').v2025, 79);
  for (const c of D.bdp.drzave) assert.ok(c.naziv && Number.isFinite(c.trend) && (!c.eu || c.akuzativ), c.kod);
});

test('at least 12 growth events with a government variant, all with later growth effects', () => {
  assert.ok(D.rast.length >= 12);
  for (const e of D.rast) for (const a of e.inacice.vlada.odgovori) {
    assert.ok(a.odgodjeno.ucinci.bdp, e.id);
    assert.ok(a.odgodjeno.nakon >= 2 && a.odgodjeno.nakon <= 6, e.id);
  }
});

test('growth is always a delayed effect, 2 to 6 quarters later', () => {
  for (const pool of ['krize', 'reforme', 'proracun', 'konferencije', 'aktualni_sat', 'posebni', 'nastavci', 'potezi', 'sabor', 'fiskalno', 'kampanja_fiksni', 'kampanja_nasumicni', 'nastupi', 'debata']) for (const e of D[pool]) for (const v of Object.values(e.inacice)) for (const a of v.odgovori) {
    assert.ok(!('bdp' in a.odmah), e.id);
    if (!a.odgodjeno.ucinci.bdp) continue;
    assert.ok(a.odgodjeno.nakon >= 2 && a.odgodjeno.nakon <= 6, e.id);
    if (pool.startsWith('kampanja')) assert.equal(a.odgodjeno.uvjet, 'pobjeda', e.id);
  }
});

test('low budget and low Brussels slow growth, high Brussels speeds it up', () => {
  const s = quarter('SDP', 2, 3);
  const at = (o) => E.drift({ ...s, vlada: { ...s.vlada, proracun: 50, bruxelles: 50, javnost: 50, ...o } });
  assert.ok(at({ proracun: 15 }) < at({}));
  assert.ok(at({ bruxelles: 20 }) < at({}));
  assert.ok(at({ bruxelles: 80 }) > at({}));
  assert.ok(at({ javnost: 15 }) < at({}));
});

test('yearly report: overtaking pleases the public, falling behind does not, milestones come once', () => {
  const s = quarter('SDP', 2, 3);
  s.vlada.javnost = 50;
  s.bdp = 95; // far ahead: everyone up to Slovenia is overtaken
  const up = E.eurostat(s);
  assert.ok(up.promjene.javnost > 0 && up.rang < up.prije);
  for (const id of ['85', '90', 'SI', 'LT']) assert.ok(s.europa.prekretnice.includes(id), id);
  s.bdp = 70;
  const down = E.eurostat(s);
  assert.ok(down.promjene.javnost < 0 && down.rang > down.prije && !down.prekretnice.length);
  s.bdp = 95;
  assert.equal(E.eurostat(s).prekretnice.length, 0);
});

test('report opens every fourth quarter', () => {
  const seen = [];
  play('HDZ', 4, 'dobar', { maxSteps: 500, onStep: (s) => { if (s.ekran.vrsta === 'tromjesecje' && s.ekran.izvjesce && seen.at(-1) !== s.vlada.tromjesecje) seen.push(s.vlada.tromjesecje); } });
  assert.deepEqual(seen.slice(0, 4), [4, 8, 12, 16]);
});

test('budget: schools and infrastructure help growth later, higher taxes hurt it', () => {
  const zero = { ...Object.fromEntries(D.resori.resori.map((r) => [r.id, 0])), porezi: 0 };
  const sum = (p) => G.budgetGrowth({ ...zero, ...p }).reduce((x, g) => x + g.ucinci.bdp, 0);
  assert.equal(sum({}), 0);
  assert.ok(sum({ obrazovanje: 1 }) > 0 && sum({ promet: 1 }) > 0);
  assert.ok(sum({ porezi: 1 }) < 0 && sum({ obrazovanje: -1 }) < 0);
});

test('older saves get an economy and keep everything else', () => {
  for (const p of PARTIES) {
    const s = quarter(p, 3, 5);
    const old = structuredClone(s);
    delete old.europa; delete old.bdp;
    const { bdp, europa, rng, ...rest } = Game.upgrade(structuredClone(old));
    const { rng: _, ...before } = old;
    assert.deepEqual(rest, before);
    assert.ok(bdp > 80 && bdp < 84 && europa.povijest.length === 1 && rng);
    let x = Game.upgrade(old);
    Game.next(x);
    assert.ok(x.ekran.vrsta);
  }
});

test('growth decided at the end of a term is not lost', () => {
  let checked = false;
  for (let i = 1; i <= 8 && !checked; i++) play('SDP', i, 'dobar', { maxSteps: 900, onStep: (s) => {
    if (checked || s.ekran.vrsta !== 'tromjesecje' || s.vlada.tromjesecje !== 16) return;
    checked = true;
    const c = structuredClone(s);
    c.odgode = [{ faza: 'vladanje', kad: 19, ucinci: { bdp: 0.4, javnost: 2 }, tekst: 'x', izvor: 'y' }];
    Game.next(c);
    assert.deepEqual(c.odgode.map((o) => [o.kad, o.ucinci]), [[3, { bdp: 0.4 }]]);
  } });
  assert.ok(checked);
});

test('growth and milestones count in the legacy part of the score', () => {
  const s = quarter('SDP', 2, 3);
  const base = computeScore({ ...s, bdp: s.europa.pocetak.bdp }).nasljedstvo;
  assert.equal(computeScore({ ...s, bdp: s.europa.pocetak.bdp + 2 }).nasljedstvo - base, 2 * D.bdp.bodovi.poBodu);
});

const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
for (const p of PARTIES) test(`${p}: growth over two terms stays realistic`, () => {
  // Few average governments last two terms, so look until there are enough of them.
  const after = (style) => { const out = []; for (let i = 1; i <= 60 && out.length < 6; i++) { const s = quarter(p, i, 32, style, style === 'prosjecan' ? 'lako' : 'normalno'); if (s) out.push(s.bdp); } return out; };
  const best = median(after('rast'));
  const worst = median(after('protiv'));
  assert.ok(best >= 83.5 && best <= 92, `growth first: ${best}`);
  assert.ok(worst >= 72 && worst <= 81, `growth ignored: ${worst}`);
  const average = median(after('prosjecan'));
  assert.ok(average >= 82 && average <= 88.5, `average play: ${average}`);
});
