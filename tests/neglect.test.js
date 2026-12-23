// Required and optional topics, deadlines, default outcomes and escalation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { load, play } from './bots.js';
import { D, EVENT_POOLS } from '../js/engine/data.js';
import * as Game from '../js/engine/game.js';
import * as I from '../js/engine/inbox.js';
import * as N from '../js/engine/neglect.js';
import { timeline } from '../js/engine/timeline.js';

await load();
const all = EVENT_POOLS.flatMap((p) => D[p]);
const saves = JSON.parse(await readFile(new URL('fixtures/saves-hub.json', import.meta.url)));
const made = {};
const hub = (faza, q = 0) => structuredClone(made[`${faza}${q}`] ??= reach(faza, q));
const reach = (faza, q, party = 'SDP', seed = 3) => {
  const s = play(party, seed, faza === 'oporba' ? 'los' : 'dobar', { level: 'lako', oporba: true, until: (x) => x.ekran.vrsta === 'pregled' && x.faza === faza && (x.faza === 'kampanja' ? x.tjedan : x.vlada.tromjesecje) >= q });
  assert.equal(s.faza, faza);
  return s;
};
const only = (s, raw) => { I.clearInbox(s); s.razdoblje = true; return I.addItem(s, raw); };
const finish = (s) => { s.inbox = s.inbox.filter((x) => !x.obavezno); return Game.endPeriod(s); };

test('every optional type has a deadline of one to three periods and at least four default texts', () => {
  for (const [vrsta, rok] of Object.entries(D.kategorije.neobavezno)) {
    assert.ok(rok >= 1 && rok <= 3, vrsta);
    const z = D.zanemareno.vrste[vrsta];
    assert.ok(z, `${vrsta}: no default`);
    assert.ok(new Set(z.tekstovi).size >= 4, `${vrsta}: texts`);
  }
  for (const z of Object.values(D.zanemareno.vrste)) assert.ok(Object.entries(z.ucinci).every(([k, v]) => (['snagaOporbe', 'protivnik', 'delegati', 'radnici'].includes(k) ? v > 0 : v < 0)));
});

test('thirty events have their own default and at least twenty escalate to something that exists', () => {
  const own = all.filter((e) => e.zanemareno);
  assert.ok(own.length >= 30, `${own.length}`);
  const grows = own.filter((e) => e.zanemareno.eskalacija).map((e) => e.zanemareno.eskalacija);
  assert.ok(grows.length >= 20, `${grows.length}`);
  for (const x of grows) {
    assert.ok(['dogadjaj', 'afera', 'postupak', 'ultimatum', 'prosvjed', 'fondovi'].includes(x.vrsta));
    assert.ok(x.sansa > 0 && x.sansa <= 1);
    if (x.vrsta === 'dogadjaj') assert.ok([...D.krize, ...D.eskalacije].some((e) => e.id === x.id), x.id);
  }
  for (const e of D.eskalacije) assert.ok(grows.some((x) => x.id === e.id), `${e.id} is never reached`);
});

test('budget, crises, affairs, elections and the weekly theme are required, the press is not', () => {
  for (const k of ['tema', 'fiksni', 'proracun', 'proracunDogadjaj', 'kriza', 'afera', 'vodstvo', 'zakon', 'krug', 'utrka', 'eskalacija', 'oporbaVodstvo']) assert.ok(!(k in D.kategorije.neobavezno), k);
  const s = hub('vladanje', 2);
  assert.ok(s.inbox.some((x) => x.vrsta === 'proracun' && x.obavezno));
  assert.ok(s.inbox.some((x) => !x.obavezno && x.rok >= 1));
  assert.equal(Game.endPeriod(s), false);
});

test('an event may have its own deadline', () => {
  const s = hub('vladanje', 2);
  const e = D.vanjska[0];
  e.rok = 3;
  try { assert.equal(only(s, { k: 'vanjska', id: e.id, dog: { id: e.id, kind: 'vanjska' } }).rok, 3); } finally { delete e.rok; }
});

test('an unanswered topic waits for its deadline, then resolves itself and is in the news', () => {
  const s = hub('vladanje', 2);
  const item = only(s, { k: 'vanjska', id: 'va2', dog: { id: 'va2', kind: 'vanjska' } });
  assert.equal(item.rok, 2);
  assert.ok(timeline(s)[1].oznake.some((x) => x.vrsta === 'rok'));
  assert.ok(finish(s));
  assert.ok(s.inbox.some((x) => x.id === item.id && x.rok === 1), 'carried over');
  for (let i = 0; i < 12 && s.ekran.vrsta !== 'pregled'; i++) (s.ekran.vrsta === 'dogadjaj' ? Game.answer(s, 0) : Game.next(s));
  const before = s.vlada.bruxelles;
  s.inbox = s.inbox.filter((x) => x.id === item.id);
  const price = N.price(s, item);
  const [out] = N.expire(s);
  assert.equal(s.inbox.length, 0);
  assert.equal(out.tekst, D.dogadjaj.va2.zanemareno.tekst);
  assert.ok(s.vlada.bruxelles < before && price.bruxelles < 0);
  assert.equal(s.naslovnice.at(-1).odgovor, out.tekst);
  assert.ok(s.eskalacije.every((x) => x.id === 'k39'));
});

test('news of the closed period lists what was left without an answer', () => {
  const s = hub('vladanje', 2);
  only(s, { k: 'konferencija', id: 'p1', dog: { id: 'p1', kind: 'konferencija' } });
  finish(s);
  assert.equal(s.novosti.zanemareno.length, 1);
  assert.ok(D.zanemareno.vrste.konferencija.tekstovi.includes(s.novosti.zanemareno[0].tekst));
});

test('silence costs more on hard than on easy', () => {
  const s = hub('vladanje', 2);
  const item = only(s, { k: 'konferencija', id: 'p1', dog: { id: 'p1', kind: 'konferencija' } });
  const at = (t) => N.price({ ...s, tezina: t }, item).javnost;
  assert.ok(at('tesko') < at('normalno') && at('normalno') < at('lako'));
});

test('ignoring the opponent equals the answer "ignore"', () => {
  const s = hub('vladanje', 2);
  s.suprotna.plan = { vrsta: 'slabost', partner: null, najava: 0, odgovor: null };
  only(s, { k: 'protivnik' });
  N.expire(s);
  assert.equal(s.suprotna.plan.odgovor, 'zanemari');
});

test('an ignored follow-up never returns', () => {
  const s = hub('vladanje', 6);
  s.odluke.push({ id: 'k7', izbor: 2, kad: 1, naslov: 'Liječnici', tekst: 'Spojite bolnice' });
  s.nastavci.push({ id: 'ns1', od: 'k7', kad: 5 });
  only(s, { k: 'nastavak', id: 'ns1' });
  N.expire(s, true);
  assert.ok(!s.nastavci.some((x) => x.id === 'ns1') && s.odigrano.includes('ns1'));
});

test('each kind of escalation leads to something required', () => {
  const ignore = (id, k, faza = 'vladanje') => {
    const s = hub(faza, 2);
    s.afere.sada = null; s.eskalacije = []; s.fiskalno.postupak = null; s.fiskalno.upozorenja = 0;
    const e = D.dogadjaj[id].zanemareno.eskalacija;
    const { sansa } = e;
    e.sansa = 1;
    try { only(s, { k, id, dog: { id, kind: k } }); const [out] = N.expire(s, true); assert.ok(out.dalje, id); } finally { e.sansa = sansa; }
    return s;
  };
  assert.ok(ignore('p8', 'konferencija').afere.sada);
  assert.equal(ignore('fi1', 'fiskalno').fiskalno.upozorenja, 1);
  assert.equal(N.escalations(ignore('na5', 'predsjednik'))[0].special.id, 'x-partner');
  assert.equal(N.escalations(ignore('ko6', 'predsjednik'))[0].special.id, 'x-prosvjed');
  assert.equal(N.escalations(ignore('g1', 'rast'))[0].id, 'x-fondovi');
  for (const e of all.filter((x) => x.zanemareno?.eskalacija?.vrsta === 'dogadjaj' && !x.id.startsWith('ns'))) {
    const faza = /^opo/.test(e.id) ? 'oporba' : /^n\d/.test(e.id) ? 'kampanja' : 'vladanje';
    const s = ignore(e.id, faza === 'oporba' ? 'oporbaDogadjaj' : faza === 'kampanja' ? 'nasumicni' : 'konferencija', faza);
    const [step] = N.escalations(s);
    const item = I.addItem(s, step);
    assert.equal(item.obavezno, true);
    Game.openItem(s, item.id);
    assert.equal(s.ekran.vrsta, 'dogadjaj');
    assert.equal(s.ekran.id, e.zanemareno.eskalacija.id);
    Game.answer(s, 0);
    assert.equal(s.ekran.vrsta, 'ishod');
  }
});

test('saves from the first version of the hub get deadlines and play on', () => {
  for (const [key, old] of Object.entries(saves)) {
    const s = Game.upgrade(structuredClone(old));
    assert.deepEqual(s.eskalacije, []);
    for (const x of s.inbox) assert.equal(x.obavezno, x.rok === null, `${key}: ${x.vrsta}`);
    const again = structuredClone(s);
    assert.deepEqual(Game.upgrade(again), s);
    const end = play(s.stranka, 5, 'prosjecan', { from: s, maxSteps: 400, oporba: true });
    assert.ok(end.ekran);
  }
});

test('poor play that ignores everything optional still moves on, in every phase', () => {
  const seen = new Set();
  for (const p of ['HDZ', 'MOST']) play(p, 7, 'los', { maxSteps: 500, oporba: true, onStep: (s) => { if (s.ekran.vrsta === 'pregled' && s.novosti?.zanemareno?.length) seen.add(s.faza); } });
  play('HDZ', 11, 'los', { maxSteps: 500, level: 'lako', from: hub('vladanje', 3), onStep: (s) => { if (s.ekran.vrsta === 'pregled' && s.novosti?.zanemareno?.length) seen.add(s.faza); } });
  assert.deepEqual([...seen].sort(), ['kampanja', 'oporba', 'vladanje']);
});
