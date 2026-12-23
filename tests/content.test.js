// Checks that every event follows the template from dizajn.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { load } from './bots.js';
import { D, EVENT_POOLS } from '../js/engine/data.js';

await load();
const all = EVENT_POOLS.flatMap((pool) => D[pool].flatMap((ev) => Object.entries(ev.inacice).map(([k, v]) => ({ pool, ev, name: `${ev.id}/${k}`, v }))));
const ROLES = ['stozer', 'glasnogovornik', 'savjetnik', 'klub', 'sabor', 'rival', 'protivnik', 'oporba', 'nezadovoljnik', 'saveznik', 'partner', 'predsjednik', ...Object.keys(D.resori.ministarstva)];

test('required amount of content', () => {
  assert.ok(D.vanjska.length >= 15);
  assert.ok(D.demografija.length >= 8);
  assert.equal(D.kampanja_fiksni.length, 8);
  assert.ok(D.kampanja_nasumicni.length >= 25);
  assert.equal(D.debata.length, 7);
  assert.equal(D.krize.length, 40);
  assert.ok(D.konferencije.length >= 16 && D.aktualni_sat.length >= 16);
  assert.ok(D.proracun.length >= 4);
  for (const e of D.kampanja_fiksni) assert.deepEqual(Object.keys(e.inacice).sort(), ['oporba', 'vlada']);
});

test('ids are unique', () => {
  const ids = EVENT_POOLS.flatMap((p) => D[p].map((e) => e.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(D.likovi.map((c) => c.id)).size, D.likovi.length);
  assert.equal(new Set(D.likovi.map((c) => c.ime)).size, D.likovi.length);
});

test('every answer has effects now, effects later, a reaction, a gain and a cost', () => {
  const problems = [];
  for (const { name, v } of all) {
    if (!v.situacija || !v.pitanje || !v.donosi || v.odgovori.length !== 3) problems.push(`${name}: incomplete`);
    v.odgovori.forEach((a, i) => {
      const at = `${name} #${i + 1}`;
      if (!a.odmah || !a.odgodjeno?.tekst || !a.reakcija?.tekst || !a.reakcija.odnos) { problems.push(`${at}: missing part`); return; }
      const good = [...Object.entries(a.odmah), ...Object.entries(a.odgodjeno.ucinci)].map(([k, n]) => (['protivnik', 'delegati', 'deficit'].includes(k) ? -n : n));
      if (!good.some((n) => n > 0)) problems.push(`${at}: no gain`);
      if (!good.some((n) => n < 0)) problems.push(`${at}: no cost`);
    });
  }
  assert.deepEqual(problems, []);
});

test('all people, roles and tokens exist', () => {
  const bad = [];
  const text = JSON.stringify(EVENT_POOLS.map((p) => D[p])) + JSON.stringify(D.pregovori);
  for (const [, key] of text.matchAll(/\{([^{}"]+)\}/g)) {
    if (key.startsWith('@') ? !D.lik[key.slice(1)] : !(key.startsWith('L:') || key === 'Vok' || key === 'Predsjednik' || ROLES.includes(key) || ['obecanje', 'ranije', 'ranijeKad', 'delegati', 'ljudi', 'slabost', 'sjecanje', 'partnerIme', 'ruke'].includes(key))) bad.push(key);
  }
  for (const { name, v } of all) for (const r of [v.donosi, ...v.odgovori.map((a) => a.reakcija.lik)]) if (r.startsWith('@') ? !D.lik[r.slice(1)] : !ROLES.includes(r)) bad.push(`${name}:${r}`);
  for (const p of D.stranke.igrive) for (const id of [p.lider, p.rival, p.protivnik, ...Object.values(p.osoblje), ...Object.values(p.kabinet)]) if (!D.lik[id]) bad.push(id);
  for (const a of [...D.pregovori.akteri, ...D.partneri.partneri]) if (!D.lik[a.lik]) bad.push(a.lik);
  for (const id of [...Object.values(D.stranke.ispitivaci), ...Object.values(D.stranke.dodatniKandidati)].flat()) if (!D.lik[id]) bad.push(id);
  assert.deepEqual(bad, []);
});

test('no real surname from the mapping file appears in game data or code', async () => {
  const root = new URL('../', import.meta.url);
  const map = JSON.parse(await readFile(new URL('data/mapiranje_imena.json', root))).imena;
  // Surnames of the first hundred are strict. People added later share common surnames with
  // others, so for them the whole name must not appear.
  const later = map.filter((m) => m.kadar);
  assert.equal(map.length - later.length, 100);
  const files = (await readdir(new URL('data/', root))).filter((f) => f !== 'mapiranje_imena.json').map((f) => `data/${f}`)
    .concat((await readdir(new URL('js/', root), { recursive: true })).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`));
  const surnames = [...new Set(map.filter((m) => !m.kadar).flatMap((m) => m.stvarnoIme.split(' ').slice(1)))];
  const hits = [];
  for (const f of files) {
    let t = await readFile(new URL(f, root), 'utf8');
    // Names of two municipalities are also surnames.
    if (f.endsWith('lokalno.json')) t = t.replace(/"n":"[^"]*"/g, '');
    for (const s of surnames) if (new RegExp(`(?<!\\p{L})${s}(a|u|om|em)?(?!\\p{L})`, 'u').test(t)) hits.push(`${f}: ${s}`);
  }
  for (const f of files) { const t = await readFile(new URL(f, root), 'utf8'); for (const m of later) if (new RegExp(`(?<!\\p{L})${m.stvarnoIme}(?!\\p{L})`, 'u').test(t)) hits.push(`${f}: ${m.stvarnoIme}`); }
  assert.deepEqual(hits, []);
});
