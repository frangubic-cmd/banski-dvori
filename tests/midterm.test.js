// Local, European and presidential elections and life with the president.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, play } from './bots.js';
import { D } from '../js/engine/data.js';
import * as M from '../js/engine/midterm.js';

await load();
const PARTIES = ['HDZ', 'SDP', 'MOZEMO', 'MOST'];

test('election calendar follows the real one', () => {
  const seen = { lokalni: [], europski: [], predsjednicki: [] };
  const s = { faza: 'vladanje', mandat: 1, vlada: { tromjesecje: 0 }, predsjednik: { sljedeci: 2029 } };
  for (s.mandat = 1; s.mandat <= 2; s.mandat++) for (let q = 1; q <= 16; q++) {
    s.vlada.tromjesecje = q;
    for (const v of M.dueElections(s)) { seen[v].push(M.summerYear(s) + (v === 'lokalni' ? 1 : 0)); if (v === 'predsjednicki') s.predsjednik.sljedeci += 5; }
  }
  assert.deepEqual(seen, { lokalni: [2029, 2033], europski: [2029, 2034], predsjednicki: [2029, 2034] });
});

test("D'Hondt gives all seats and respects the threshold", () => {
  assert.deepEqual(M.dhondt({ A: 50, B: 30, C: 16, D: 4 }, 12, 5), { A: 6, B: 4, C: 2, D: 0 });
});

test('all three elections are played, give valid results and lead to a new president', () => {
  const kinds = {};
  const relations = new Set();
  for (const p of PARTIES) for (let i = 1; i <= 8; i++) play(p, i, i % 2 ? 'dobar' : 'nasumican', { maxSteps: 900, onStep: (s) => {
    const e = s.ekran;
    if (e.vrsta === 'izboriRezultat') {
      kinds[e.izbori] = (kinds[e.izbori] || 0) + 1;
      if (e.izbori === 'lokalni') { assert.equal(s.lokalno.celnici.length, 576); assert.ok(e.sada.z <= 20 && e.sada.g <= 128 && e.sada.o <= 428); }
      else assert.equal(Object.values(e.mjesta).reduce((a, b) => a + b, 0), 12);
      for (const u of e.udjeli ? [e.udjeli] : []) assert.ok(Math.abs(Object.values(u).reduce((a, b) => a + b, 0) - 100) < 0.6);
    }
    if (e.vrsta === 'krug' && e.kraj) { relations.add(s.predsjednik.odnos); assert.equal(s.predsjednik.lik, e.redom[0].lik); assert.ok(!Object.values(s.kabinet).includes(s.predsjednik.lik)); }
    if (e.podvrsta === 'pantovcak' && e.vrsta === 'dogadjaj') assert.equal(D.dogadjaj[e.id].vrsta, s.predsjednik.odnos === 'nas' ? 'naklonost' : 'kohabitacija');
  } });
  assert.ok(kinds.lokalni > 5 && kinds.europski > 5);
  assert.deepEqual([...relations].sort(), ['kohabitacija', 'nas']);
});

test('all three elections are also played from opposition, and Pantovčak is easier to win there', () => {
  const seen = {};
  const won = { vladanje: [0, 0], oporba: [0, 0] };
  for (const p of PARTIES) for (let i = 1; i <= 10; i++) {
    let last = null;
    play(p, i + 40, i % 2 ? 'prosjecan' : 'nasumican', { maxSteps: 1100, oporba: true, onStep: (s) => {
      const e = s.ekran;
      if (e === last) return;
      last = e;
      const opp = s.faza === 'oporba';
      if (opp && s.utrka) assert.equal(s.kabinet, null);
      if (opp && e.vrsta === 'izboriRezultat') seen[e.izbori] = (seen[e.izbori] || 0) + 1;
      if (e.vrsta === 'krug' && e.kraj && won[s.faza]) { won[s.faza][1]++; if (e.pobjeda) won[s.faza][0]++; if (opp) seen.predsjednicki = (seen.predsjednicki || 0) + 1; }
    } });
  }
  for (const k of ['lokalni', 'europski', 'predsjednicki']) assert.ok(seen[k] >= 5, `${k}: ${seen[k]}`);
  const share = ([a, b]) => a / b;
  assert.ok(share(won.oporba) > share(won.vladanje) + 0.1, JSON.stringify(won));
});
