// Growth report: node tools/growth.js [games per row]
// Where does Croatia's GDP index (EU27 = 100) stand after one and two terms?
import { load, play } from '../tests/bots.js';
import { rank } from '../js/engine/europe.js';
await load();
const n = Number(process.argv[2]) || 60;
const at = (a, p) => a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1) : '-';
for (const p of process.argv[3] ? [process.argv[3]] : ['HDZ', 'SDP', 'MOZEMO', 'MOST']) for (const style of ['rast', 'prosjecan', 'dobar', 'nasumican', 'protiv']) {
  const after = { 16: [], 32: [] }; const ranks = []; const pace = [];
  for (let i = 1; i <= n; i++) {
    let first = null;
    const s = play(p, i, style, { maxSteps: 900, onStep: (x) => {
      first ??= x.bdp;
      const q = x.brojac.tromjesecja;
      if (x.ekran.vrsta === 'tromjesecje' && after[q] && after[q].at(-1)?.i !== i) { after[q].push({ i, v: x.bdp }); if (q === 32) ranks.push(rank(x)); }
    } });
    if (s.brojac.tromjesecja >= 6) pace.push(((s.bdp - first) / s.brojac.tromjesecja) * 4);
  }
  const v = (q) => after[q].map((x) => x.v);
  console.log(p.padEnd(7), style.padEnd(10), `1. mandat ${v(16).length}x ${at(v(16), 0.5)}`.padEnd(22), `2. mandat ${v(32).length}x ${at(v(32), 0.1)} / ${at(v(32), 0.5)} / ${at(v(32), 0.9)}`.padEnd(38), `rang ${at(ranks, 0.5)}`.padEnd(11), `bodova/god ${at(pace, 0.5)}`);
}
