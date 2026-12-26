// Automatic players for the prototype: node proba/bots.mjs [games]
import * as E from './engine.js';
const N = +process.argv[2] || 300;
const rand = (n) => Math.floor(Math.random() * n);
const cost = (v) => Math.min(v.izgledno, 84) * 3 + Math.min(v.usteda, 215) * 0.16 + Math.min(v.javnost, 48) * 0.35;
export function bestLaw(s, moves) {
  for (let k = 0; k < moves; k++) {
    let best = null, score = cost(E.view(s)) + 0.01;
    for (const c of E.CLAUSES) c.opcije.forEach((_, i) => { if (i !== s.zakon[c.id] && E.canChange(s, c.id, i)) { const x = cost(E.tryClause(s, c.id, i)); if (x > score) { score = x; best = [c.id, i]; } } });
    if (!best) return; E.choose(s, ...best);
  }
}
const STYLES = {
  pazljivo(s) {
    for (const d of E.dueDebts(s)) E.payDebt(s, d.skupina, E.view(s).usteda >= E.TARGET + 45 ? 'novac' : 'tena');
    bestLaw(s, s.tjedan === 1 ? 9 : 1);
    for (const m of ['stipe', 'zlata', 'tena', 'vinko']) {
      if (E.away(s, m)) continue;
      let best = null, top = 0;
      for (const p of E.openPlaces(s)) {
        const was = E.threat(s)?.odbijeno, f = E.forecast(s, m, p.id);
        let x = (f.ruke || 0) * 3 + (f.odnos || 0) * 0.12 + (f.usteda || 0) * (E.view(s).usteda < 215 ? 0.16 : 0) + (f.javnost || 0) * 0.5 + (p.id === 'strajk' && E.power(s, 'strajk') < 3 ? 2 + 2 * f.snaga : 0);
        E.assign(s, m, p.id); if (!was && E.threat(s)?.odbijeno) x += 6; E.assign(s, m, null);
        if (x > top) { top = x; best = p.id; }
      }
      if (best) E.assign(s, m, best);
    }
    if (s.tjedan >= 2) for (const g of Object.keys(E.DEALS)) E.DEALS[g].forEach((d, i) => { if (!E.dealBlocked(s, g, i) && E.view(s).izgledno < 82 && cost(E.tryDeal(s, g, i)) > cost(E.view(s)) + (d.vrsta === 'dug' ? 4 : 1.5)) { if (d.vrsta === 'novac' && !s.cjenkano[g]) E.haggle(s, g); E.makeDeal(s, g, i); } });
  },
  // A person who is trying, but sees only part of it: half of the choices are merely fine.
  prosjecno(s) {
    for (const d of E.dueDebts(s)) E.payDebt(s, d.skupina, ['novac', 'tena', 'odbij'][rand(3)]);
    bestLaw(s, s.tjedan === 1 ? 3 : 1);
    for (const m of ['stipe', 'zlata', 'tena', 'vinko']) {
      if (E.away(s, m) || Math.random() < 0.15) continue;
      const good = E.openPlaces(s).filter((p) => E.strength(s, m, p.id) >= 2 || (m === 'tena' && p.id === 'mediji'));
      if (good.length) E.assign(s, m, good[rand(good.length)].id);
    }
    const g = Object.keys(E.DEALS)[rand(4)], i = rand(3);
    if (s.tjedan >= 2 && !E.dealBlocked(s, g, i) && E.view(s).za < E.NEED) E.makeDeal(s, g, i);
  },
  samoZakon(s) { for (const d of E.dueDebts(s)) E.payDebt(s, d.skupina, 'novac'); bestLaw(s, s.tjedan === 1 ? 9 : 1); },
  samoLjudi(s) { const z = s.zakon; STYLES.pazljivo(s); s.zakon = z; },
  nasumicno(s) {
    for (const d of E.dueDebts(s)) E.payDebt(s, d.skupina, ['novac', 'odbij', 'tena'][rand(3)]);
    for (let k = 0; k < 3; k++) { const c = E.CLAUSES[rand(5)]; E.choose(s, c.id, rand(3)); }
    for (const m of E.MINISTERS) { const p = E.openPlaces(s); E.assign(s, m.id, p[rand(p.length)].id); }
    const g = Object.keys(E.DEALS)[rand(4)]; E.makeDeal(s, g, rand(3));
  },
};
for (const [name, act] of Object.entries(STYLES)) {
  const r = { prosao: 0, dva: 0, tri: 0, za: 0, usteda: 0, javnost: 0, prvi: 0 };
  for (let i = 0; i < N; i++) {
    const s = E.fresh(i * 7919 + 13);
    while (s.tjedan < E.WEEKS) { act(s); if (s.tjedan === 1) r.prvi += E.view(s).izgledno; E.endWeek(s); }
    act(s); s.raspored = {};
    const k = E.vote(s); const n = k.zvjezdice.filter(Boolean).length;
    r.prosao += k.zvjezdice[0]; r.dva += n >= 2; r.tri += n === 3; r.za += k.za; r.usteda += k.usteda; r.javnost += k.javnost;
  }
  console.log(name.padEnd(11), `passed ${Math.round(100 * r.prosao / N)}%  2+ stars ${Math.round(100 * r.dva / N)}%  3 stars ${Math.round(100 * r.tri / N)}%  hands ${(r.za / N).toFixed(1)} (week 1 ${(r.prvi / N).toFixed(1)})  savings ${Math.round(r.usteda / N)}  public ${Math.round(r.javnost / N)}`);
}
