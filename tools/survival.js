// Who finishes the first term: node tools/survival.js [games per row] [levels] [styles]
// Example: node tools/survival.js 100 normalno,tesko dobar. Uses all processor cores.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { load, play } from '../tests/bots.js';

const PARTIES = ['HDZ', 'SDP', 'MOZEMO', 'MOST'];
if (isMainThread) {
  const n = Number(process.argv[2]) || 100;
  const levels = (process.argv[3] || 'lako,normalno,tesko').split(',');
  const styles = (process.argv[4] || 'dobar,prosjecan,nasumican,los').split(',');
  const cores = Math.min(availableParallelism(), 8);
  const won = {};
  await Promise.all(Array.from({ length: cores }, (_, k) => new Promise((ok, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { n, levels, styles, k, cores } });
    w.on('message', (part) => { for (const [key, v] of Object.entries(part)) won[key] = (won[key] || 0) + v; });
    w.on('error', fail);
    w.on('exit', ok);
  })));
  for (const l of levels) for (const st of styles) {
    const row = PARTIES.map((p) => Math.round((100 * (won[`${l} ${st} ${p}`] || 0)) / n));
    console.log(l.padEnd(9), st.padEnd(10), row.map((x, i) => `${PARTIES[i]} ${x}%`.padEnd(12)).join(''), `average ${Math.round(row.reduce((a, b) => a + b, 0) / 4)}%`);
  }
} else {
  await load();
  const { n, levels, styles, k, cores } = workerData;
  const won = {};
  for (const l of levels) for (const st of styles) for (const p of PARTIES) for (let i = k; i < n; i += cores) {
    const s = play(p, i + 501, st, { level: l, until: (x) => x.mandat > 1 });
    if (s.mandat > 1) won[`${l} ${st} ${p}`] = (won[`${l} ${st} ${p}`] || 0) + 1;
  }
  parentPort.postMessage(won);
}
