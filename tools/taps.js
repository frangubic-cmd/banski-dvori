// How many taps a focused player needs. Used by tools/pace.js.
// A screen costs one tap, a screen where something is put together costs a few. On the hub one tap
// on "Sljedeća tema" (or on a card) opens an item; after an outcome the same button does it at once.
import * as Game from '../js/engine/game.js';

const COST = { tema: 2, oporbaRad: 3, lokalniPlan: 4, proracun: 2, zakon: 2 };
const PANELS = ['tema', 'teren', 'oporbaRad'];
const OVERVIEWS = ['tjedan', 'tromjesecje', 'tromjesecjeOporbe'];

// Returns a function for `onStep`; `total` holds taps and periods by phase.
export function tapCounter(total) {
  let last = null;
  let kat = null;
  let hasHub = false;
  return (s) => {
    const e = s.ekran;
    if (e === last) return;
    const before = last;
    last = e;
    const t = (total[s.faza] ??= { taps: 0, periods: 0 });
    if (OVERVIEWS.includes(e.vrsta)) { t.periods++; if (!hasHub) t.taps++; return; }
    if (e.vrsta !== 'pregled') { t.taps += COST[e.vrsta] || 1; return; }
    hasHub = true;
    if (!s.inbox.some((x) => x.kategorija === kat)) kat = null;
    const item = Game.nextItem(s, kat);
    if (!item) { t.taps++; return; }
    const direct = ['ishod', 'glasanje', 'oporbaIshod'].includes(before?.vrsta) && !before.prekid;
    if (!direct) t.taps += item.kategorija === kat && PANELS.includes(item.vrsta) ? 0 : 1;
    kat = item.kategorija;
  };
}
