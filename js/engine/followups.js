// Decisions that come back. Every important answer is kept with its date, and a follow-up
// event may return 4 to 24 quarters later, in a version that depends on the answer.
import { D } from './data.js';
import { openEvent } from './events.js';
import { rand } from './rng.js';
import { mark } from './chronicle.js';
import { absolute } from './time.js';

const LIMIT = 24; // quarters
export const today = absolute;
const variant = (ev, index) => Object.keys(ev.inacice).find((k) => k === 'sve' || k.split('+').includes(String(index)));
const children = (id) => D.nastavci.filter((e) => e.od === id);
export const hasFollowUp = (id) => children(id).length > 0;

const SEASON = ['Proljeće', 'Ljeto', 'Jesen'];
// "Ljeto 2029." for the reminder.
function when(d) {
  const q = ((d.kad - 1) % 16) + 1;
  const year = 2028 + Math.floor((d.kad - 1) / 16) * 4 + Math.floor((q + 1) / 4) - (q % 4 === 3 ? 1 : 0);
  return q % 4 === 3 ? `Zima ${year}./${year + 1}.` : `${SEASON[q % 4]} ${year}.`;
}

export function remember(state, id, index, naslov, tekst) {
  const next = children(id).filter((e) => variant(e, index) && !state.odigrano.includes(e.id));
  if (!next.length || state.faza !== 'vladanje') return;
  const d = { id, izbor: index, kad: today(state), naslov, tekst: tekst.replace(/^“|”$/g, '') };
  state.odluke = [...state.odluke.filter((x) => x.id !== id), d];
  for (const e of next) {
    state.nastavci = state.nastavci.filter((x) => x.id !== e.id);
    state.nastavci.push({ id: e.id, od: id, kad: d.kad + e.min + Math.floor(rand(state) * (e.max - e.min + 1)) });
  }
}

// Follow-ups that can be played now, the oldest first. Those that waited too long are forgotten.
export function due(state, where = 'vladanje') {
  const now = today(state);
  const age = (x) => now - state.odluke.find((d) => d.id === x.od).kad;
  state.nastavci = state.nastavci.filter((x) => age(x) <= LIMIT);
  return state.nastavci.filter((x) => (D.dogadjaj[x.id].gdje || 'vladanje') === where && (where === 'kampanja' ? age(x) >= 4 : x.kad <= now)).sort((a, b) => a.kad - b.kad);
}
export const stillDue = (state, id) => { const x = state.nastavci.find((y) => y.id === id); return Boolean(x) && today(state) - state.odluke.find((d) => d.id === x.od).kad >= 4; };
// The version that follows from the old answer, with the reminder.
export function versionOf(state, id) {
  const d = state.odluke.find((y) => y.id === state.nastavci.find((x) => x.id === id).od);
  const end = /[.!?…]$/.test(d.tekst) ? '' : '.';
  return { kind: 'nastavak', variant: variant(D.dogadjaj[id], d.izbor), podsjetnik: `${when(d)} “${d.naslov}”. Vaša odluka: ${d.tekst}${end}` };
}
export const openFollowUp = (state, id) => openEvent(state, id, versionOf(state, id));
// Once answered, it never returns.
export function closeFollowUp(state, id) {
  state.nastavci = state.nastavci.filter((y) => y.id !== id);
  state.odigrano.push(id);
  mark(state, 'nastavak');
}
// Finishing a half-done reform counts as the full reform.
export function finishes(id, index) { return index === 0 ? D.dogadjaj[id]?.dovrsava : null; }
