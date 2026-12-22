// Easy, normal, hard: numbers in data/tezine.json. Normal changes nothing.
import { D } from './data.js';
import { round1 } from './rng.js';

export const level = (state) => D.tezine[state.tezina] || D.tezine.normalno;

const BAD = ['protivnik', 'delegati'];
const KEEP = ['bdp', 'deficit', 'migracije', 'radnici', 'natalitet', 'kampanja', 'predsjednik'];
// Good sides of an answer weigh more on easy and less on hard. The harm is the same everywhere.
export function byDifficulty(state, effects) {
  const f = level(state).dobro;
  if (f === 1) return effects;
  return Object.fromEntries(Object.entries(effects).map(([k, v]) => [k, !KEEP.includes(k) && (BAD.includes(k) ? v < 0 : v > 0) ? round1(v * f) : v]));
}
