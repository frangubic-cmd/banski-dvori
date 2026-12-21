// Balance report: node tools/simulate.js [games per row]
import { load, play } from '../tests/bots.js';
await load();
const n = Number(process.argv[2]) || 200;
const avg = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-');
for (const p of ['HDZ', 'SDP', 'MOZEMO', 'MOST']) for (const style of ['dobar', 'nasumican', 'los']) {
  const games = Array.from({ length: n }, (_, i) => play(p, i + 1, style));
  const causes = {};
  games.forEach((g) => { causes[g.ekran.uzrok || 'BESKONACNO'] = (causes[g.ekran.uzrok || 'BESKONACNO'] || 0) + 1; });
  const gov = games.filter((g) => g.brojac.tromjesecja > 0 || g.vlada);
  console.log(p.padEnd(7), style.padEnd(10), `vlada ${((100 * gov.length) / n).toFixed(0)}%`.padEnd(11),
    `premijer ${((100 * gov.filter((g) => g.premijer).length) / n).toFixed(0)}%`.padEnd(14),
    `tromj. ${avg(gov.map((g) => g.brojac.tromjesecja))}`.padEnd(13), `>=16: ${((100 * games.filter((g) => g.brojac.tromjesecja >= 16).length) / n).toFixed(0)}%`.padEnd(11),
    `ocjena ${avg(games.map((g) => g.prvaOcjena ?? g.izbori?.ocjena ?? 0))}`.padEnd(13), `bodovi ${avg(games.map((g) => g.ekran.bodovi?.ukupno || 0))}`.padEnd(14), JSON.stringify(causes));
}
