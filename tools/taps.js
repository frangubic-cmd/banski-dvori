// How many taps a focused player needs. Used by tools/pace.js.
// A screen costs one tap, a screen where something is put together costs a few. On the hub one tap on
// "Sljedeća tema" opens the next item; after an outcome the same button does it at once. Any other item costs
// the way to its category and the card, an own move one tap on the meter's list.
import * as Game from '../js/engine/game.js';

const COST = { tema: 2, lokalniPlan: 4, proracun: 2, zakon: 2 };
const OUTCOMES = ['ishod', 'glasanje', 'oporbaIshod'];

// Returns a function for `onStep`, with `act` for `onAct`; `total` holds taps and periods by phase.
export function tapCounter(total) {
  let last = null;
  let kat = null;
  let period = -1;
  let atEnd = false; // the period may end from the outcome
  let direct = false; // the outcome is still on the screen
  const of = (s) => (total[s.faza] ??= { taps: 0, periods: 0 });
  const act = (s, a) => {
    atEnd = false;
    // The meter in the footer opens the list of all moves; one more tap makes the move.
    if (!a.item) { of(s).taps += kat === 'potezi' ? 1 : 2; kat = 'potezi'; direct = false; return; }
    const to = a.item.kategorija;
    const way = kat === to ? 0 : kat ? 2 : 1;
    if (a.item === Game.nextItem(s, kat) && (direct || !kat || kat === 'potezi')) of(s).taps += direct ? 0 : 1;
    else of(s).taps += way + (a.item.vrsta === 'tema' ? 0 : 1);
    kat = to;
    direct = false;
  };
  const step = (s) => {
    const e = s.ekran;
    if (e === last) return;
    if (['tjedan', 'tromjesecje', 'tromjesecjeOporbe'].includes(e.vrsta) && (s.faza === 'kampanja' ? s.tjedan < 8 : s.vlada.tromjesecje < 16)) return; // stands on the hub as news
    if (e.vrsta !== 'pregled') atEnd = false;
    else if (!Game.nextItem(s, kat) && !s.inbox.some((x) => x.obavezno) && OUTCOMES.includes(last?.vrsta) && !last.prekid) atEnd = true;
    direct = e.vrsta === 'pregled' && OUTCOMES.includes(last?.vrsta) && !last.prekid;
    last = e;
    if (e.vrsta !== 'pregled') { of(s).taps += COST[e.vrsta] || 1; return; }
    if (!s.inbox.some((x) => x.kategorija === kat) && !(direct === false && kat === 'potezi')) kat = null;
    if (s.energija.razdoblje === period) return;
    period = s.energija.razdoblje;
    kat = null;
    direct = false;
    const t = of(s);
    t.periods++;
    if (!atEnd) t.taps++; // "Dalje"
    atEnd = false;
  };
  return Object.assign(step, { act });
}
