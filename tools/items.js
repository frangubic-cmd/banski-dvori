// Required and optional items a period: node tools/items.js [games]
import { load, play } from '../tests/bots.js';
await load();
const n = Number(process.argv[2]) || 6;
const c = {};
for (const p of ['HDZ', 'SDP', 'MOZEMO', 'MOST']) for (let i = 1; i <= n; i++) {
  let kad = ''; let seen = new Set();
  play(p, i, 'prosjecan', { maxSteps: 1500, oporba: true, onStep: (s) => {
    if (s.ekran.vrsta !== 'pregled') return;
    const t = (c[s.faza] ??= { periods: 0, required: 0, new: 0, open: 0, ignored: 0 });
    const now = `${s.faza}${s.mandat}/${s.tjedan}/${s.vlada?.tromjesecje}`;
    if (now !== kad) { kad = now; t.periods++; t.open += s.inbox.filter((x) => !x.obavezno).length; t.ignored += s.novosti?.zanemareno?.length || 0; }
    for (const x of s.inbox) if (!seen.has(x.id)) { seen.add(x.id); t[x.obavezno ? 'required' : 'new']++; }
  } });
}
for (const [f, t] of Object.entries(c)) console.log(f.padEnd(10), ['required', 'new', 'open', 'ignored'].map((k) => `${k} ${(t[k] / t.periods).toFixed(1)}`).join('  '), ` (${t.periods} periods)`);
