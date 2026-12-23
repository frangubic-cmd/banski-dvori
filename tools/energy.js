// Where energy goes: node tools/energy.js [games] [level] [style]
import { load, play } from '../tests/bots.js';
await load();
const n = Number(process.argv[2]) || 6;
const level = process.argv[3] || 'normalno';
const style = process.argv[4] || 'dobar';
const spent = {}; const stats = {};
for (const p of ['HDZ', 'SDP', 'MOZEMO', 'MOST']) for (let i = 1; i <= n; i++) {
  let period = -1;
  play(p, i, style, { level, maxSteps: 1200, oporba: true,
    onAct: (s, a) => { const t = (spent[s.faza] ??= {}); t[a.id] = (t[a.id] || 0) + a.cijena; },
    onStep: (s) => {
      if (s.ekran.vrsta !== 'pregled' || s.energija.razdoblje === period) return;
      period = s.energija.razdoblje;
      const t = (stats[s.faza] ??= { periods: 0, energy: 0 });
      t.periods++; t.energy += s.energija.ima;
    } });
}
const total = Object.values(spent).flatMap((t) => Object.values(t)).reduce((a, b) => a + b, 0);
const all = {};
for (const [f, t] of Object.entries(spent)) {
  const sum = Object.values(t).reduce((a, b) => a + b, 0);
  for (const [k, v] of Object.entries(t)) all[k] = (all[k] || 0) + v;
  console.log(`${f}: ${(stats[f].energy / stats[f].periods).toFixed(1)} energy at the start, ${(sum / stats[f].periods).toFixed(1)} spent a period`);
  console.log('  ', Object.entries(t).sort((a, b) => b[1] - a[1]).filter(([, v]) => v).map(([k, v]) => `${k} ${Math.round((100 * v) / sum)}%`).join(', '));
}
const own = Object.entries(all).filter(([k]) => !k.startsWith('tema:'));
const ownSum = own.reduce((s, [, v]) => s + v, 0);
console.log('most used move:', own.sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${Math.round((100 * v) / total)}% of all, ${Math.round((100 * v) / ownSum)}% of own moves`).join('; '));
