// Pace report: node tools/pace.js [games per row] [lako|normalno|tesko]
// Counts what the player really sees: an outcome shown in place of the question is not a new screen.
import { load, play } from '../tests/bots.js';
import { tapCounter } from './taps.js';
await load();
const n = Number(process.argv[2]) || 12;
const level = process.argv[3] || 'normalno';
const avg = (a, b) => (b ? (a / b).toFixed(1) : '-');
const share = ([a, b]) => (b ? `${Math.round((100 * a) / b)}%` : '-');
for (const p of ['HDZ', 'SDP', 'MOZEMO', 'MOST']) for (const style of ['usmjeren', 'dobar', 'prosjecan']) {
  let screens = 0; let events = 0; let quarters = 0; let before = 0; let opp = 0; let oppQ = 0;
  const taps = {};
  const again = [[0, 0], [0, 0], [0, 0]];
  for (let i = 1; i <= n; i++) {
    const seen = new Set();
    let last = null; let started = false;
    const count = tapCounter(taps);
    play(p, i, style, { level, maxSteps: 2500, oporba: true, onAct: (s, a) => { if (s.mandat <= 3) count.act(s, a); }, onStep: (s) => {
      const e = s.ekran;
      if (e === last || s.mandat > 3) return;
      last = e;
      count(s);
      if (e.vrsta === 'pregled') return; // the hub stands in for the overview, which is counted once a period
      if (s.faza === 'vladanje') started = true;
      if (e.vrsta === 'ishod' && e.prije) return;
      if (s.faza === 'oporba') { opp++; if (e.vrsta === 'tromjesecjeOporbe') oppQ++; return; }
      if (s.faza !== 'vladanje') { if (!started) before++; return; }
      screens++;
      if (e.vrsta === 'tromjesecje') quarters++;
      if (e.vrsta === 'dogadjaj') { const t = again[s.mandat - 1]; events++; t[1]++; if (seen.has(e.id)) t[0]++; seen.add(e.id); }
    } });
  }
  const perPeriod = (f) => avg(taps[f]?.taps || 0, taps[f]?.periods);
  console.log(p.padEnd(7), style.padEnd(10), `taps week/quarter/opposition ${['kampanja', 'vladanje', 'oporba'].map(perPeriod).join(' / ')}`.padEnd(50), `screens/quarter ${avg(screens, quarters)}`.padEnd(22), `events/quarter ${avg(events, quarters)}`.padEnd(20),
    `before government ${avg(before, n)}`.padEnd(24), `repeated by term ${again.map(share).join(' / ')}`.padEnd(36), oppQ ? `opposition screens/quarter ${avg(opp, oppQ)}` : '');
}
