// Life in opposition: node tools/opposition.js [games per row] [lako|normalno|tesko] [styles, comma separated]
import { load, play } from '../tests/bots.js';
await load();
const n = Number(process.argv[2]) || 10;
const level = process.argv[3] || 'normalno';
for (const p of ['HDZ', 'SDP', 'MOZEMO', 'MOST']) for (const style of (process.argv[4] || 'dobar,prosjecan,nasumican').split(',')) {
  let entered = 0; let back = 0; let falls = 0; let contests = 0; let screens = 0; let quarters = 0; let gov = 0; let lost = 0;
  for (let i = 1; i <= n; i++) {
    let last = null;
    const s = play(p, i + 900, style, { level, maxSteps: 1500, oporba: true, onStep: (x) => {
      const e = x.ekran;
      if (e === last) return;
      last = e;
      if (x.faza === 'oporba' && !['ishod', 'pregled'].includes(e.vrsta)) screens++;
      if (e.vrsta === 'tromjesecjeOporbe') quarters++;
      if (e.vrsta === 'oporbaPocetak') entered++;
      if (e.vrsta === 'padVlade') falls++;
      if (e.vrsta === 'stranacki' && x.faza === 'oporba') contests++;
    } });
    back += s.brojac.povratci; gov += s.brojac.tromjesecja; lost += s.ekran.uzrok === 'vodstvoOporba' ? 1 : 0;
  }
  console.log(`| ${level} | ${p} | ${style} | ${entered} | ${entered ? Math.round((100 * back) / entered) : '-'}% | ${falls} | ${contests} | ${lost} | ${(screens / Math.max(1, quarters)).toFixed(1)} | ${(gov / n).toFixed(0)} / ${(quarters / n).toFixed(0)} |`);
}
