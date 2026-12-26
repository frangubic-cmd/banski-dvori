// Politics around the machine: campaign, election, coalition talks, votes in Parliament and questions.
import * as E from './engine.js';
import { PARTNERS, PARTNER, LISTS, OWN, MAJORITY, SIGN } from './partneri.js';
import { PITANJA, LIKOVI, ULOGE } from './podaci.js';
import { PREMIER } from './ljudi.js';
export { PARTNERS, PARTNER, LISTS, OWN, MAJORITY, SIGN, PITANJA, LIKOVI, ULOGE };
export const WEEKS = 5, TERMS = 3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sum = (a) => a.reduce((t, x) => t + x, 0);

/* ---------- campaign and election ---------- */
export function startCampaign(s, rijec = '') {
  const kept = s.mandat ? s.obecanja.filter((id) => E.kept(s, id)) : [];
  s.racun = { kept, od: s.mandat ? s.obecanja : [], prijevremeni: rijec };
  Object.assign(s, { faza: 'kampanja', tjedan: 1, kamp: rijec ? -3 : 0, pitanje: null, obecanja: [], odgodjeno: s.odgodjeno.filter((x) => x.m > s.mjesec) });
}
// What the voters weigh, with names. The seats follow the sum.
export function scoreParts(s) {
  const r = s.racun, live = s.faza !== 'kampanja' && s.faza !== 'izbori', kept = live ? s.obecanja.filter((id) => E.kept(s, id)).length : r.kept.length, all = live ? (s.mandat ? s.obecanja.length : 0) : r.od.length;
  return [['Podrška birača', E.support(s)], ['Želja za promjenom', -3 * s.mandat], ['Ispunjena obećanja', 2 * kept], ['Prekršena obećanja', -3 * (all - kept)], ['Bruxelles nadzire proračun', s.stanja.includes('procedura') ? -4 : 0], ['Kampanja', live ? 0 : s.kamp]].filter(([, v]) => Math.abs(v) >= 0.05);
}
const half = Math.PI / 2;
const seats = (x) => Math.round(x <= 50 ? OWN.min + (OWN.mid - OWN.min) * (1 - Math.cos((clamp(x, 0, 50) / 50) * half)) : OWN.mid + (OWN.max - OWN.mid) * Math.sin(((Math.min(x, 100) - 50) / 50) * half)) + OWN.dijaspora;
export const poll = (s, plus = 0) => seats(sum(scoreParts(s).map(([, v]) => v)) + plus);
export function election(s) {
  const own = clamp(poll(s, (E.rnd(s) - 0.5) * 5), OWN.min, OWN.max + OWN.dijaspora), left = 140 - (own - OWN.dijaspora);
  // Minorities always have eight; everybody else shares what is left.
  const rest = [...LISTS, ...PARTNERS.filter((p) => !['MANJINE', 'SDSS'].includes(p.id))].map((p) => ({ id: p.id, w: p.mandati * (0.92 + 0.16 * E.rnd(s)) }));
  const all = sum(rest.map((x) => x.w)), out = { HDZ: own, MANJINE: 5, SDSS: 3 };
  let free = left;
  for (const x of rest) { x.n = (x.w / all) * left; out[x.id] = Math.floor(x.n); free -= out[x.id]; }
  for (const x of rest.sort((a, b) => (b.n % 1) - (a.n % 1)).slice(0, free)) out[x.id]++;
  const old = s.partneri;
  Object.assign(s, { faza: 'izbori', rezultat: out, vlastiti: own, bodovi: scoreParts(s), dojam: 0, ponuda: {}, potpisi: [], bivsiPartneri: Object.fromEntries(Object.entries(old).map(([id, p]) => [id, p.odnos])) });
  s.arhiva = [...s.arhiva, { mandat: s.mandat, od: s.start, do: s.mjesec, mandati: own, obecanja: s.racun.kept.length, od2: s.racun.od.length, prijevremeni: !!s.racun.prijevremeni }];
}

/* ---------- talks ---------- */
export function toTalks(s) { s.faza = 'pregovori'; s.partneri = {}; open(s, 'x-mandat'); }
export const seatsOf = (s, id) => s.rezultat[id] || 0;
export const blockedBy = (s, id) => s.potpisi.find((x) => PARTNER[x].ne?.includes(id) || PARTNER[id].ne?.includes(x));
export const taken = (s, z) => s.potpisi.some((id) => (s.ponuda[id] || []).some((k) => { const q = PARTNER[id].zahtjevi.find((x) => x.id === k); return q !== z && q.resor && q.resor === z.resor; }));
export function interest(s, id, offer = s.ponuda[id] || []) {
  const p = PARTNER[id], past = s.bivsiPartneri?.[id];
  return Math.round(p.interes + s.dojam + (past === undefined ? 0 : (past - 50) * 0.3) + (p.pamti || 0) * (s.racun?.kept.length || 0) + sum(p.zahtjevi.filter((z) => offer.includes(z.id)).map((z) => z.v)));
}
export function toggleOffer(s, id, z) {
  if (s.potpisi.includes(id)) return;
  const now = s.ponuda[id] || [];
  s.ponuda = { ...s.ponuda, [id]: now.includes(z) ? now.filter((x) => x !== z) : [...now, z] };
}
export const canSign = (s, id) => !!seatsOf(s, id) && !blockedBy(s, id) && interest(s, id) >= SIGN && s.potpisi.length < 9;
export function sign(s, id) { if (s.potpisi.includes(id)) s.potpisi = s.potpisi.filter((x) => x !== id); else if (canSign(s, id)) s.potpisi = [...s.potpisi, id]; }
export const talkHands = (s) => s.vlastiti + sum(s.potpisi.map((id) => seatsOf(s, id)));
// Can anybody bring this result to 76? Tries both sides of every quarrel.
export function possible(s) {
  const max = (id) => interest(s, id, PARTNER[id].zahtjevi.map((z) => z.id)) >= SIGN ? seatsOf(s, id) : 0;
  const t = (out) => s.vlastiti + sum(PARTNERS.filter((p) => !out.includes(p.id)).map((p) => max(p.id)));
  return Math.max(t(['SDSS']), t(PARTNER.SDSS.ne)) >= MAJORITY;
}
export function formGovernment(s) {
  if (talkHands(s) < MAJORITY) return false;
  Object.assign(s, { faza: 'vlada', start: s.mjesec, mandat: s.mandat + 1, slabo: 0, manjina: 0, manjak: 0, sljedece: s.mjesec + 2, ceka: [], partneri: {}, afera: null, pisma: 0 });
  for (const id of s.potpisi) join(s, id, s.ponuda[id] || []);
  // A partner's minister stays only as long as the partner does.
  for (const m of E.MINISTRIES) { const p = E.P[s.min[m.id].id]?.stranka; if (p && !s.partneri[p]) E.vacate(s, m.id); }
  E.schedule(s);
  E.hit(s, Object.fromEntries(E.VOTERS.map((g) => [g.id, 3])));
  s.snaga = Math.max(s.snaga, 10);
  E.tell(s, `${s.mandat}. mandat: Vlada ima ${hands(s)} ruku u Saboru`, 'dobro');
  return true;
}
function join(s, id, offer) {
  const p = PARTNER[id], uvjeti = [];
  for (const z of p.zahtjevi.filter((x) => offer.includes(x.id))) {
    if (z.resor) E.install(s, z.resor, z.osoba);
    if (z.saldo) s.utjecaji = [...s.utjecaji, { naziv: `Dogovor: ${p.naziv}`, x: { saldo: z.saldo }, do: s.mjesec + 30 }];
    if (z.snaga) s.snaga = Math.max(0, s.snaga + z.snaga);
    if (z.poluga) uvjeti.push({ tekst: z.tekst, poluga: z.poluga[0], smjer: z.poluga[1], na: clamp(s.p[z.poluga[0]] + z.poluga[1], E.L[z.poluga[0]].min, E.L[z.poluga[0]].max), do: s.mjesec + 18 });
  }
  s.partneri = { ...s.partneri, [id]: { mandati: seatsOf(s, id), odnos: 62, uvjeti, sastanak: 0 } };
}

/* ---------- Parliament ---------- */
export const hands = (s) => s.vlastiti + sum(Object.values(s.partneri).map((p) => p.mandati));
export const feel = (s, id, d) => { const p = s.partneri[id]; if (p) s.partneri = { ...s.partneri, [id]: { ...p, odnos: clamp(p.odnos + d, 0, 100) } }; };
// Taxes and cuts need a law. More money for a ministry does not.
export const needsVote = (s, id, to) => s.faza === 'vlada' && to !== s.p[id] && (E.L[id].skupina === 'prihodi' || to < s.p[id]);
const crosses = (pid, id, d) => { const c = PARTNER[pid].crta; return c[0] === id && Math.sign(d) === c[1]; };
export function vote(s, id, to) {
  const d = to - s.p[id], protiv = Object.keys(s.partneri).filter((k) => s.partneri[k].odnos < 25 || (crosses(k, id, d) && s.partneri[k].odnos < 78));
  const za = hands(s) - sum(protiv.map((k) => s.partneri[k].mandati));
  return { za, protiv, prolazi: za >= MAJORITY };
}
export const allowed = (s, id, to) => !needsVote(s, id, to) || vote(s, id, to).prolazi;
export const crossed = (s, id, to) => Object.keys(s.partneri).filter((k) => crosses(k, id, to - s.p[id]));
export function afterMove(s, id, d) { for (const k of Object.keys(s.partneri)) if (crosses(k, id, d)) feel(s, k, -14 * Math.abs(d)); }
export const MEET = 3, INVITE = 6;
export const meetBlocked = (s, id) => (s.partneri[id].sastanak > s.mjesec ? `Opet moguće za ${s.partneri[id].sastanak - s.mjesec} mj.` : s.snaga < MEET ? 'Premalo političke snage' : '');
export function meet(s, id) {
  if (meetBlocked(s, id)) return;
  s.snaga -= MEET; feel(s, id, 15);
  s.partneri = { ...s.partneri, [id]: { ...s.partneri[id], sastanak: s.mjesec + 7 } };
}
// A party outside can join during the term, on its own terms.
export function inviteBlocked(s, id) {
  const x = Object.keys(s.partneri).find((k) => PARTNER[k].ne?.includes(id) || PARTNER[id].ne?.includes(k));
  if (x) return `Ne sjedi za isti stol kao ${PARTNER[x].naziv}`;
  if (interest(s, id, PARTNER[id].zahtjevi.map((z) => z.id)) < SIGN) return 'Ne želi ni razgovarati';
  return s.snaga < INVITE ? 'Premalo političke snage' : '';
}
export function invite(s, id) { if (inviteBlocked(s, id)) return; s.snaga -= INVITE; join(s, id, PARTNER[id].zahtjevi.map((z) => z.id)); E.tell(s, `${PARTNER[id].naziv} ulazi u većinu`, 'dobro'); }
function monthOfPartners(s, say) {
  for (const [id, p0] of Object.entries(s.partneri)) {
    feel(s, id, (48 - p0.odnos) * 0.02);
    for (const u of p0.uvjeti) {
      const done = u.smjer > 0 ? s.p[u.poluga] >= u.na : s.p[u.poluga] <= u.na;
      if (!done && u.do > s.mjesec) continue;
      s.partneri = { ...s.partneri, [id]: { ...s.partneri[id], uvjeti: s.partneri[id].uvjeti.filter((x) => x.poluga !== u.poluga) } };
      feel(s, id, done ? 14 : -26);
      E.tell(s, done ? `${PARTNER[id].naziv}: dogovor je ispunjen` : `${PARTNER[id].naziv}: rok je prošao, a dogovor nije ispunjen`, done ? 'dobro' : 'lose');
    }
    const p = s.partneri[id];
    if (p.odnos <= 10) {
      const { [id]: gone, ...rest } = s.partneri;
      s.partneri = rest;
      for (const m of E.MINISTRIES) if (E.P[s.min[m.id].id]?.stranka === id) E.vacate(s, m.id);
      say(`${PARTNER[id].naziv} izlazi iz većine`, 'lose', `Ostaje ti ${hands(s)} od 76 ruku.${hands(s) < MAJORITY ? ' Bez većine ne prolaze ni porezi ni rezovi, a za pet mjeseci pada Vlada. Nađi nove ruke u kartici Sabor.' : ''}`);
    } else if (p.odnos < 28 && s.mjesec > (s.ultimatum || -9) + 8) { s.ultimatum = s.mjesec; queue(s, pick(s, ['x-partner', 'x-partner2', 'x-partner3']), { partner: id }); }
  }
  s.manjina = hands(s) < MAJORITY ? s.manjina + 1 : 0;
}

/* ---------- questions ---------- */
const ROLE = { financije: 'financije', zdravstvo: 'zdravstvo', socijala: 'socijala', pravosudje: 'uprava', promet: 'promet', graditeljstvo: 'gradnja' };
const pick = (s, a) => a[Math.floor(E.rnd(s) * a.length)];
// Topic -> the dial or group it is about. The worse that stands, the likelier the question.
const TOPIC = {};
for (const [k, list] of Object.entries({ najam: 'Stanovanje', cekanje: 'Zdravstvo', umirovljenici: 'Socijala,Mirovine', odlazak: 'Iseljavanje,Povratak,Strani radnici,Natalitet,Demografija,Sela,Popis,Migracije', mladi: 'Mladi,Obrazovanje,Znanost', rast: 'Gospodarstvo,Tržište rada,Državne tvrtke,Turizam,Regije,Digitalizacija,Pravosuđe', saldo: 'Porezi,EU,Financije,Europska unija,Javne financije,NATO', inflacija: 'Energetika,Energija,Poljoprivreda', sabor: 'Koalicija,Sabor,Vlada' })) for (const t of list.split(',')) TOPIC[t] = k;
export const topicOf = (id) => TOPIC[PITANJA[id].t];
export function trouble(s, k) {
  if (!k) return 0;
  if (k === 'sabor') return clamp((55 - Math.min(...Object.values(s.partneri).map((p) => p.odnos), 60)) / 25, 0, 1);
  if (!E.K[k]) return clamp((50 - s.b[k]) / 15, 0, 1);
  const d = E.K[k], line = k === 'saldo' ? -1.8 : d.crta;
  return clamp(((d.dobro > 0 ? line - s.v[k] : s.v[k] - line) / (d.do - d.od)) * 3.2, 0, 1);
}
const queue = (s, id, uloge = {}) => { if (id && !s.ceka.some((x) => x.id === id)) s.ceka = [...s.ceka, { id, uloge }]; };
const SHOCK = { plin: 'k40', susa: 'k29', poplava: 'k28', fondovi: 'g1', tvornica: 'g2' };
export function onShock(s, id) { if (SHOCK[id] && !s.bila.includes(SHOCK[id])) queue(s, SHOCK[id]); }
export const mood = { angry: (s) => E.MINISTRIES.map((m) => m.id).filter((r) => s.min[r].id && s.min[r].odnos < 27).sort((a, b) => s.min[a].odnos - s.min[b].odnos)[0] };
function open(s, id, uloge = {}, v) {
  const q = PITANJA[id], k = topicOf(id);
  s.bila = [...s.bila, id];
  s.pitanje = { id, v: v || (q.v.vlada ? 'vlada' : 'sve'), uloge, zasto: s.faza === 'vlada' && !uloge.partner && !uloge.res && k && trouble(s, k) > 0.35 ? k : null };
}
export const variant = (s) => PITANJA[s.pitanje.id].v[s.pitanje.v];
function monthOfQuestions(s) {
  const tm = E.term(s);
  if (s.manjak === 3 && !s.pisma) { s.pisma = 1; queue(s, s.bila.includes('fi1') ? 'k32' : 'fi1'); }
  if (E.support(s) < 36 && s.mjesec > (s.prosvjed || -9) + 12) { s.prosvjed = s.mjesec; queue(s, pick(s, ['x-prosvjed', 'x-prosvjed2', 'x-prosvjed3'])); }
  const res = mood.angry(s);
  if (res && s.mjesec > (s.omotnica || -9) + 10) { s.omotnica = s.mjesec; queue(s, pick(s, ['x-ministar', 'x-ministar3']), { res }); }
  if (tm < 2 || tm >= E.MONTHS - 1) return;
  if (s.ceka.length && s.mjesec >= (s.zadnje || -9) + 1) {
    const [x, ...rest] = s.ceka;
    s.ceka = rest; s.zadnje = s.mjesec;
    if ((!x.uloge.partner || s.partneri[x.uloge.partner]) && (!x.uloge.res || s.min[x.uloge.res].id)) { open(s, x.id, x.uloge); return; }
  }
  if (s.mjesec < s.sljedece) return;
  s.sljedece = s.mjesec + 4; s.zadnje = s.mjesec;
  // One affair per term, in four chapters. The accused are always invented officials.
  if (!s.afera && tm >= 9) { const free = [...new Set(Object.values(PITANJA).map((q) => q.a).filter(Boolean))].filter((a) => !s.afereBile.includes(a)); if (free.length) { s.afera = { id: pick(s, free), c: 1, m: s.mjesec }; s.afereBile = [...s.afereBile, s.afera.id]; } }
  if (s.afera?.c <= 4 && s.mjesec >= s.afera.m) {
    const a = s.afera, id = Object.keys(PITANJA).find((k) => PITANJA[k].a === a.id && PITANJA[k].c === a.c);
    s.afera = { ...a, c: a.c + 1, m: s.mjesec + 7 };
    open(s, id, {}, a.c === 4 ? (E.rnd(s) < 0.65 ? 'osudjen' : 'osloboden') : 'vlada');
    return;
  }
  const pool = Object.keys(PITANJA).filter((id) => PITANJA[id].g === 'vlada' && !s.bila.includes(id));
  if (!pool.length) return;
  const w = pool.map((id) => 1 + 9 * trouble(s, topicOf(id)) ** 1.5 * (PITANJA[id].t === s.zadnjaTema ? 0.2 : 1));
  let x = E.rnd(s) * sum(w);
  const id = pool[w.findIndex((v) => (x -= v) <= 0)] || pool[0];
  s.zadnjaTema = PITANJA[id].t;
  open(s, id);
}
export function campaignQuestion(s) {
  let pool = Object.keys(PITANJA).filter((id) => PITANJA[id].g === 'kampanja' && !s.bila.includes(id));
  if (!pool.length) pool = Object.keys(PITANJA).filter((id) => PITANJA[id].g === 'kampanja');
  open(s, pick(s, pool));
}

// Effects of the main game in the language of the machine.
const HIT = { najam: { mladi: 1.7, umirovljenici: 0.6 }, cekanje: { umirovljenici: 1.5, poduzetnici: 0.5 }, umirovljenici: { umirovljenici: 1.8, poduzetnici: 0.5, mladi: 0.6 }, odlazak: { mladi: 1.6 }, mladi: { mladi: 1.6, javni: 1.3, umirovljenici: 0.6 }, rast: { poduzetnici: 1.5, radnici: 1.3, umirovljenici: 0.6 }, saldo: { poduzetnici: 1.4 }, inflacija: { radnici: 1.3, umirovljenici: 1.2 } };
export function translate(s, u, topic) {
  const n = (k) => u[k] || 0, camp = s.faza === 'kampanja';
  if (camp) return { kamp: n('rejting') * 2 + n('imidz') * 0.3 + n('jedinstvo') * 0.12 - n('protivnik') * 2 + n('javnost') * 0.3, snaga: n('budzet') * 0.3 + n('jedinstvo') * 0.15 + n('sabor') * 0.2 };
  return { biraci: n('javnost') * 0.6, saldo: n('proracun') * 0.05 + n('bruxelles') * 0.022 + n('deficit') * 0.8, rast: n('bdp') * 0.9 + n('radnici') * 0.012, odlazak: -n('migracije') * 0.7 - n('natalitet') * 0.6,
    partneri: n('sabor') * 1.3, partner: n('partner') * 0.9, snaga: n('jedinstvo') * 0.35 + n('delegati') * 0.15 + n('predsjednik') * 0.12 + (s.faza === 'pregovori' ? 0 : 0), dojam: s.faza === 'pregovori' ? n('sabor') * 0.8 : 0, topic };
}
function apply(s, u, { topic, naziv, partner }) {
  const f = translate(s, u, topic);
  if (f.kamp !== undefined) { s.kamp = clamp(s.kamp + f.kamp, -10, 10); s.snaga = clamp(s.snaga + f.snaga, 0, E.MAX_POWER); return; }
  if (f.biraci) E.hit(s, Object.fromEntries(E.VOTERS.map((g) => [g.id, f.biraci * (HIT[topic]?.[g.id] ?? 1)])));
  const x = Object.fromEntries(['saldo', 'rast', 'odlazak'].filter((k) => Math.abs(f[k]) >= 0.01).map((k) => [k, f[k]]));
  if (Object.keys(x).length) s.utjecaji = [...s.utjecaji, { naziv, x, do: s.mjesec + 12 }];
  for (const id of Object.keys(s.partneri)) feel(s, id, f.partneri);
  if (partner) feel(s, partner, f.partner);
  s.dojam = (s.dojam || 0) + f.dojam;
  s.snaga = clamp(s.snaga + f.snaga, 0, E.MAX_POWER);
}
// The consequences of an answer. Also used for the preview.
export function answerEffects(s, i) {
  const q = s.pitanje, e = PITANJA[q.id], o = variant(s).o[i], topic = topicOf(q.id), ctx = { topic, naziv: e.n, partner: q.uloge.partner };
  apply(s, o.u, ctx);
  if (o.r) {
    const res = o.r.l === 'nezadovoljnik' ? q.uloge.res : ROLE[o.r.l];
    if (res) E.mood(s, res, o.r.d * 1.2);
    if (o.r.l === 'partner') feel(s, q.uloge.partner, o.r.d * 0.5);
  }
  if (q.uloge.res && i === 1) E.vacate(s, q.uloge.res, true);
  if (o.z === 'ministar') { const r = { af2: 'promet', af1: 'zdravstvo', af4: 'gradnja' }[e.a]; if (r) E.vacate(s, r); }
  if (o.k) s.odgodjeno = [...s.odgodjeno, { m: s.mjesec + (s.faza === 'kampanja' ? 2 : 0) + o.k.n * 2, u: o.k.u, tekst: o.k.t, ...ctx, uloge: q.uloge }];
}
export function answer(s, i) {
  const o = variant(s).o[i], e = PITANJA[s.pitanje.id], text = o.r ? fill(s, o.r.t) : '', res = s.pitanje.uloge;
  answerEffects(s, i);
  s.odgovori = [{ mjesec: s.mjesec, naslov: fill(s, e.n), tekst: fill(s, o.t) }, ...s.odgovori].slice(0, 60);
  s.pitanje = null;
  s.reakcija = { tekst: text, lik: o.r ? person(s, o.r.l, res) : null };
  if (s.faza === 'kampanja') { s.tjedan++; if (s.tjedan > WEEKS) election(s); else campaignQuestion(s); }
}
function delayed(s) {
  for (const x of s.odgodjeno.filter((k) => k.m === s.mjesec)) { E.tell(s, fill(s, x.tekst, x.uloge), 'odjek'); apply(s, x.u, x); }
  s.odgodjeno = s.odgodjeno.filter((x) => x.m > s.mjesec);
  s.utjecaji = s.utjecaji.filter((x) => x.do > s.mjesec);
}
export function month(s, say) {
  delayed(s);
  monthOfPartners(s, say);
  if (!s.proba) monthOfQuestions(s);
}

/* ---------- people in texts ---------- */
export function person(s, key, uloge = s.pitanje?.uloge || {}) {
  if (!key) return null;
  if (key[0] === '@') return key.slice(1);
  if (key === 'partner') return PARTNER[uloge.partner]?.lik;
  if (key === 'nezadovoljnik') return s.min[uloge.res]?.id || s.min.uprava.id;
  if (ROLE[key]) return s.min[ROLE[key]].id;
  return ULOGE[key];
}
export const nameOf = (id) => (id === PREMIER.id ? PREMIER.ime : LIKOVI[id]?.ime || E.ACTING);
export function jobOf(s, id) {
  if (!id) return 'Resor čeka ministra';
  const m = E.MINISTRIES.find((x) => s.min[x.id].id === id), c = LIKOVI[id];
  if (m) return `${c.z ? 'Ministrica' : 'Ministar'} ${m.cega}`;
  return c ? c.f.replace(/^Resor /, c.z ? 'Ministrica, resor ' : 'Ministar, resor ') : '';
}
export function fill(s, text, uloge = s.pitanje?.uloge || {}) {
  return String(text || '').replace(/\{([^{}]+)\}/g, (all, k) => {
    if (k === 'Vok') return 'Premijeru';
    if (k === 'Predsjednik') return 'Predsjednik';
    if (k === 'partnerIme') return PARTNER[uloge.partner]?.naziv || 'Partner';
    if (k.startsWith('L:')) return k.slice(2).split('|')[0];
    return nameOf(person(s, k, uloge));
  });
}
