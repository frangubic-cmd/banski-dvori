// Seeded random generator. The seed lives in the saved state, so a reload
// never changes an outcome that was already decided.
export function rand(state) {
  state.rng = (state.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(state.rng ^ (state.rng >>> 15), 1 | state.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const between = (state, min, max) => min + rand(state) * (max - min);
export const pick = (state, list) => list[Math.floor(rand(state) * list.length)];
export const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));
export const round1 = (value) => Math.round(value * 10) / 10;
export const round2 = (value) => Math.round(value * 100) / 100;

export function shuffle(state, list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand(state) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Splits `total` whole seats by weight (largest remainder method).
export function apportion(total, weights) {
  const ids = Object.keys(weights);
  const sum = ids.reduce((s, id) => s + weights[id], 0) || 1;
  const exact = ids.map((id) => ({ id, value: (total * weights[id]) / sum }));
  const result = Object.fromEntries(exact.map((e) => [e.id, Math.floor(e.value)]));
  let left = total - Object.values(result).reduce((a, b) => a + b, 0);
  exact.sort((a, b) => (b.value % 1) - (a.value % 1) || (a.id < b.id ? -1 : 1));
  for (let i = 0; left > 0; i = (i + 1) % exact.length, left--) result[exact[i].id]++;
  return result;
}
