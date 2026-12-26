// Automatic players for the whole circle: node demo-drzava/bots.mjs games [style] [seed]
// SAVE=file writes a position from the third term and stops.
import fs from 'fs';
import * as E from './engine.js';
import * as P from './politika.js';
const N = +process.argv[2] || 100, only = process.argv[3], SEED = +process.argv[4] || 1;
const r = (n) => Math.floor(Math.random() * n), pick = (a) => a[r(a.length)];
const value = (t) => {
  let x = Math.min(E.support(t), 60) * 1.6 + Math.min(0, t.v.saldo + 2.7) * 40;
  for (const id of t.obecanja) { const d = E.K[id]; x -= Math.max(0, d.dobro > 0 ? d.crta - t.v[id] : t.v[id] - d.crta) / (d.do - d.od) * 60; }
  for (const p of Object.values(t.partneri)) x -= Math.max(0, 35 - p.odnos) * 0.12 * p.mandati;
  return x - Math.max(0, 76 - P.hands(t)) * 4 + Math.min(t.snaga, 20) * 0.15;
};
// look: how carefully the player compares; noise: how badly they judge.
const STYLES = {
  pazljivo: { every: 3, tries: 16, noise: 0, people: 1, q: 0 }, prosjecno: { every: 2, tries: 4, noise: 6, people: 0.4, q: 5 }, povrsno: { every: 3, tries: 2, noise: 18, people: 0.1, q: 14 }, nasumicno: { every: 3, tries: 1, noise: 999, people: 0, q: 999 }, nista: { every: 0, q: 999 },
};
const horizon = (s) => Math.max(4, Math.min(14, E.left(s)));
function govern(s, st) {
  if (!st.every || E.term(s) % st.every) return;
  const n = horizon(s), now = value(E.ahead(s, n)), all = [];
  for (const l of E.LEVERS) for (const d of [-1, 1]) { const to = s.p[l.id] + d; if (to >= l.min && to <= l.max) all.push([l.id, to]); }
  let best = null, top = 0.4;
  const judge = (c, f) => { if (c > s.snaga) return; const g = (value(E.ahead(s, n, f)) - now + (Math.random() - 0.5) * st.noise) / Math.sqrt(c); if (g > top) { top = g; best = f; } };
  for (const m of all.sort(() => Math.random() - 0.5).slice(0, st.tries)) if (P.allowed(s, ...m)) judge(E.cost(s, ...m), (t) => E.set(t, ...m));
  if (Math.random() < st.people) {
    for (const { id } of E.MINISTRIES) { for (const x of E.candidates(s, id).slice(0, 2)) if (!E.P[s.min[id].id]?.stranka) judge(E.replaceCost(s, id), (t) => E.appoint(t, id, x.id)); if (!E.backBlocked(s, id) && s.min[id].odnos < 40) judge(3, (t) => E.back(t, id)); }
    for (const id of Object.keys(s.partneri)) if (s.partneri[id].odnos < 35 && !P.meetBlocked(s, id)) judge(3, (t) => P.meet(t, id));
    if (P.hands(s) < 76) for (const p of P.PARTNERS) if (!s.partneri[p.id] && !P.inviteBlocked(s, p.id)) { P.invite(s, p.id); break; }
  }
  if (best) best(s);
  if (E.left(s) < 6) E.measure(s, 'vrpca');
}
function reply(s, st) {
  const o = P.variant(s).o.map((_, i) => i), camp = s.faza !== 'vlada';
  const score = o.map((i) => { if (camp) { const t = { ...s }; P.answerEffects(t, i); return t.kamp * 2 + (t.dojam || 0) + (Math.random() - 0.5) * st.q; } return value(E.ahead(s, horizon(s), (t) => { t.snaga = s.snaga; P.answerEffects(t, i); })) + (Math.random() - 0.5) * st.q; });
  P.answer(s, score.indexOf(Math.max(...score)));
}
function talk(s) { // cheapest demands first, both sides of the quarrel about SDSS
  let best = null;
  for (const out of [['DP', 'SUVERENISTI', 'MOST'], ['SDSS', 'MOST'], ['SDSS']]) {
    const t = { ...s, ponuda: {}, potpisi: [] };
    for (const p of P.PARTNERS.filter((x) => !out.includes(x.id))) {
      if (P.talkHands(t) >= 78) break;
      for (const z of [...p.zahtjevi].sort((a, b) => !!a.resor - !!b.resor)) if (P.interest(t, p.id) < 60) P.toggleOffer(t, p.id, z.id);
      if (P.canSign(t, p.id)) P.sign(t, p.id);
    }
    if (P.talkHands(t) >= 76 && !best) best = t;
  }
  if (best) Object.assign(s, best);
  return !!best && P.formGovernment(s);
}
for (const [name, st] of Object.entries(STYLES)) {
  if (only && only !== name) continue;
  const t = { terms: [0, 0, 0, 0], early: 0, own: [], q: 0, months: 0, saldo: 0, kept: 0, proc: 0, sup: 0, ends: 0, part: 0 }, seen = {};
  for (let i = 0; i < N; i++) {
    const s = E.fresh(SEED * 100003 + i * 7919);
    for (;;) {
      const ids = E.PROMISES.map((d) => d.id).sort(() => Math.random() - 0.5);
      s.obecanja = ids.slice(0, 2);
      if (s.mandat) { t.ends++; t.saldo += s.v.saldo; t.kept += s.racun.kept.length; t.proc += s.stanja.includes('procedura'); t.sup += E.support(s); t.early += !!s.racun.prijevremeni; t.part += Object.keys(s.partneri).length; }
      P.campaignQuestion(s);
      while (s.pitanje) reply(s, st);
      (t.own[s.mandat] ??= []).push(s.vlastiti);
      if (s.mandat >= P.TERMS) { t.terms[3]++; break; }
      P.toTalks(s); reply(s, st);
      if (!talk(s)) { t.terms[Math.max(0, s.mandat - 1)] += 0; (seen.lost ??= [0, 0, 0, 0])[s.mandat]++; break; }
      (seen.won ??= [0, 0, 0, 0])[s.mandat]++;
      while (s.faza === 'vlada') { if (process.env.SAVE && s.mandat === 3 && E.term(s) === 40 && !s.pitanje) { fs.writeFileSync(process.env.SAVE, JSON.stringify(s)); process.exit(); } if (s.pitanje) { t.q++; reply(s, st); continue; } govern(s, st); E.tick(s); t.months++; }
    }
  }
  const avg = (a) => (a ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-'), w = seen.won || [0, 0, 0, 0];
  console.log(name.padEnd(10), `won 1st ${Math.round(100 * w[1] / N)}%  2nd ${Math.round(100 * w[2] / N)}%  3rd ${Math.round(100 * w[3] / N)}%  seats ${t.own.map(avg).join('/')}  end of term: support ${(t.sup / t.ends).toFixed(0)} saldo ${(t.saldo / t.ends).toFixed(1)} kept ${(t.kept / t.ends).toFixed(1)} procedure ${Math.round(100 * t.proc / t.ends)}% early ${Math.round(100 * t.early / t.ends)}% partners ${(t.part / t.ends).toFixed(1)}  questions/term ${(t.q / t.ends).toFixed(1)}`);
}
