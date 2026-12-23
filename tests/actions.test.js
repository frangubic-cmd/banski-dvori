// Political energy, the player's own moves, what is known for certain, and older saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as Game from '../js/engine/game.js';
import * as A from '../js/engine/actions.js';
import * as E from '../js/engine/energy.js';
import * as X from '../js/engine/opposition.js';
import { round1 } from '../js/engine/rng.js';

await load();
const PHASES = ['kampanja', 'vladanje', 'oporba'];
const made = {};
const reach = (faza, q) => {
  const s = play('SDP', 3, faza === 'oporba' ? 'los' : 'dobar', { level: 'lako', oporba: true, until: (x) => x.ekran.vrsta === 'pregled' && x.faza === faza && (faza === 'kampanja' ? x.tjedan : x.vlada.tromjesecje) >= q });
  assert.equal(s.faza, faza);
  return s;
};
// A hub with plenty of energy and money and without rests.
const hub = (faza, q = 0) => {
  const s = structuredClone(made[`${faza}${q}`] ??= reach(faza, q));
  s.energija.ima = 9; s.energija.hladi = {}; s.budzet = 80;
  return s;
};

test('every move has a category in its phase, a cost, texts and effects', () => {
  const known = ['rejting', 'budzet', 'jedinstvo', 'imidz', 'protivnik', 'delegati', 'javnost', 'proracun', 'bruxelles', 'sabor', 'deficit', 'partner', 'snagaOporbe', 'bdp', 'radnici'];
  assert.ok(D.akcije.akcije.length >= 30);
  assert.equal(new Set(D.akcije.akcije.map((a) => a.id)).size, D.akcije.akcije.length);
  for (const raw of D.akcije.akcije) for (const faza of Object.keys(raw.kategorija)) {
    const a = A.action({ faza }, raw.id);
    const own = a.oporbeni ? X.move(a.oporbeni) : a;
    assert.ok(D.kategorije.faze[faza].includes(a.kategorija[faza]), a.id);
    assert.ok(own.naziv && own.opis, a.id);
    assert.ok([1, 2, 3].includes(a.cijena) && a.hladenje >= 0, a.id);
    if (a.oporbeni) { assert.ok(D.oporba.ucinci[a.oporbeni], a.id); continue; }
    assert.ok(new Set(a.uspjehTekst).size >= 2 || a.ekran, `${a.id}: texts`);
    if (['zakoni', 'reforme'].includes(a.ekran)) continue;
    const e = Object.entries(a.ucinci);
    assert.ok(e.length || a.otkriva, a.id);
    for (const [k] of e) assert.ok(known.includes(k), `${a.id}: ${k}`);
    if (a.rizik) {
      assert.ok(a.rizik > 0 && a.rizik < 1 && new Set(a.neuspjehTekst).size >= 2 && Object.keys(a.neuspjeh).length, `${a.id}: failure`);
    }
  }
  for (const faza of PHASES) assert.ok(D.akcije.akcije.filter((a) => a.kategorija[faza]).length >= 8, faza);
});

test('income follows the state of the party and unused energy carries over up to three', () => {
  const s = hub('vladanje', 2);
  Object.assign(s, { jedinstvo: 90, imidz: 90 }); s.vlada.javnost = 90;
  const high = E.incomeTotal(s);
  Object.assign(s, { jedinstvo: 10, imidz: 10 }); s.vlada.javnost = 10;
  assert.ok(E.incomeTotal(s) < high);
  const fresh = E.incomeTotal(s);
  s.niz = 5;
  assert.ok(E.incomeTotal(s) <= fresh, 'long years in power tire');
  assert.ok(E.incomeTotal(s) >= D.akcije.energija.najmanje);
  s.energija.ima = 9;
  E.startPeriod(s);
  assert.equal(s.energija.ima, E.incomeTotal(s) + 3);
  s.energija.faza = 'kampanja';
  E.startPeriod(s);
  assert.equal(s.energija.ima, E.incomeTotal(s), 'nothing is carried into another phase');
});

test('required topics are free, others cost one, and the energy comes back when nothing is decided', () => {
  const s = hub('vladanje', 3);
  for (const x of s.inbox) assert.equal(x.cijena, x.obavezno ? 0 : 1);
  const may = s.inbox.find((x) => !x.obavezno && !x.nakon);
  assert.ok(Game.openItem(s, may.id));
  assert.equal(s.energija.ima, 8);
  assert.ok(Game.leaveItem(s));
  assert.equal(s.energija.ima, 9);
  s.energija.ima = 0;
  assert.equal(Game.openItem(s, may.id), false);
  const must = s.inbox.find((x) => x.obavezno && !x.nakon);
  if (must) assert.ok(Game.openItem(s, must.id));
});

test('every move without a screen can be made, pays its cost and rests', () => {
  const used = new Set();
  for (const [faza, q] of [['kampanja', 2], ['vladanje', 3], ['vladanje', 11], ['oporba', 2]]) for (const a of A.actionsOf(hub(faza, q))) {
    const s = hub(faza, q);
    if (a.ekran || A.blocked(s, a.id)) continue;
    const first = A.suggested(s, a);
    if (a.meta) assert.ok(A.targets(s, a).some(([k]) => k === first[0]), a.id);
    const done = Game.act(s, a.id, first?.[0]);
    assert.ok(done && done.naziv && done.tekst && !/undefined|NaN|[{}]/.test(done.tekst), `${faza} ${a.id}`);
    assert.equal(s.energija.ima, 9 - a.cijena, a.id);
    if (a.hladenje && s.ekran.vrsta === 'pregled') assert.match(A.blocked(s, a.id), /Opet|Vlada je pala|popis|potpun|dovršen|moguć/, a.id);
    used.add(a.id);
  }
  const left = D.akcije.akcije.filter((a) => !a.ekran && !used.has(a.id)).map((a) => a.id);
  assert.deepEqual(left.filter((id) => !['lobiranje', 'kandidati', 'posjetZupaniji', 'nepovjerenje'].includes(id)), []);
});

test('a move is refused without energy, without a valid target and while it rests; then it is possible again', () => {
  const s = hub('vladanje', 3);
  assert.equal(Game.act(s, 'klub', 'nitko'), false);
  assert.equal(s.energija.ima, 9);
  s.energija.ima = 1;
  assert.equal(Game.act(s, 'bruxelles') && s.energija.ima, 0);
  assert.equal(Game.act(s, 'ogranci'), false);
  assert.match(A.blocked(s, 'bruxelles'), /za 3 tromjesečja/);
  s.energija.razdoblje += 3;
  s.energija.ima = 5;
  assert.equal(A.blocked(s, 'bruxelles'), '');
});

test('moves can backfire with their own outcome', () => {
  const seen = new Set();
  for (let i = 0; i < 60 && seen.size < 2; i++) {
    const s = hub('vladanje', 3);
    s.rng = 1000 + i * 7919;
    seen.add(Game.act(s, 'susjed').uspjeh);
  }
  assert.equal(seen.size, 2);
});

test('laws, reforms and a new minister are paid when chosen, not when looked at', () => {
  const s = hub('vladanje', 3);
  s.inbox = s.inbox.filter((x) => x.vrsta !== 'zakon'); s.zakon = null;
  const n = s.inbox.length;
  assert.ok(Game.act(s, 'zakon'));
  assert.equal(s.ekran.vrsta, 'zakoni');
  assert.equal(s.energija.ima, 9);
  assert.ok(Game.leaveItem(s));
  assert.equal(s.inbox.length, n, 'looking leaves nothing behind');
  Game.act(s, 'zakon');
  Game.proposeLaw(s, 'z-kultura');
  assert.equal(s.energija.ima, 7);
  assert.match(A.blocked(s, 'zakon'), /Opet/);
});

test('ratings are a range that holds the true number until a poll makes them exact', () => {
  const s = hub('vladanje', 3);
  for (let v = 5; v < 40; v += 0.7) for (let p = 0; p < 8; p++) {
    const r = E.range(s, round1(v), 'rejting', p);
    assert.ok(r.od <= v && v <= r.do && r.do - r.od <= 6, `${v} ${JSON.stringify(r)}`);
  }
  assert.equal(E.knows(s, 'anketa'), false);
  Game.act(s, 'anketa');
  assert.ok(E.knows(s, 'anketa'));
  s.energija.razdoblje += D.akcije.znanje;
  assert.equal(E.knows(s, 'anketa'), false);
});

test('intelligence tells the next move before the rumour and the opponent keeps to it', () => {
  const s = hub('vladanje', 3);
  Game.act(s, 'izvidi');
  assert.ok(s.suprotna.skriveno);
  assert.ok(E.knows(s, 'protivnik'));
});

test('saves from earlier phases get energy and lose the old strength', async () => {
  for (const file of ['saves-hub', 'saves-neglect']) {
    const saves = JSON.parse(await readFile(new URL(`fixtures/${file}.json`, import.meta.url)));
    for (const [name, old] of Object.entries(saves)) {
      const s = Game.upgrade(structuredClone(old));
      assert.ok(s.energija, name);
      if (PHASES.includes(s.faza)) assert.ok(s.energija.ima > 0, name);
      if (s.oporba) assert.ok(!('snaga' in s.oporba), name);
      assert.ok(!s.inbox.some((x) => x.vrsta === 'oporbaRad') && s.ekran.vrsta !== 'oporbaRad', name);
      assert.equal(JSON.stringify(Game.upgrade(structuredClone(s))), JSON.stringify(s), name);
      const { razdoblje } = s.energija;
      const end = play(s.stranka, 5, 'dobar', { from: s, maxSteps: 400, oporba: true });
      assert.ok(end.energija.razdoblje > razdoblje || end.ekran.vrsta === 'kraj', name);
    }
  }
});

test('no move takes more than a quarter of what careful players spend', () => {
  const spent = {};
  for (const p of ['HDZ', 'SDP', 'MOZEMO', 'MOST']) for (let i = 1; i <= 2; i++) play(p, i, 'dobar', { maxSteps: 700, oporba: true, onAct: (s, a) => { spent[a.id] = (spent[a.id] || 0) + a.cijena; } });
  const all = Object.values(spent).reduce((a, b) => a + b, 0);
  for (const [id, v] of Object.entries(spent)) assert.ok(id.startsWith('tema:') || v / all <= 0.25, `${id} ${v / all}`);
});
