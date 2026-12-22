// The calendar. A term normally has 16 quarters, but early elections can end it sooner,
// so the first quarter of every term is written down in state.pocetci.
export const before = (state, mandat = state.mandat) => state.pocetci?.[mandat] ?? (mandat - 1) * 16;
export const running = (state) => ['vladanje', 'oporba'].includes(state.faza);
export const absolute = (state) => before(state) + (running(state) ? state.vlada.tromjesecje : 0);
// Closes the books of this term and opens the next one.
export function nextTerm(state) {
  const start = before(state) + state.vlada.tromjesecje;
  state.mandat++;
  state.pocetci = { ...state.pocetci, [state.mandat]: start };
}
