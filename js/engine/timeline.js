// The strip at the top of the hub: this period and the next ones, with what is already known.
import { D } from './data.js';
import { quarterName, QUARTERS } from './government.js';
import { dueElections } from './midterm.js';
import * as O from './opponent.js';

const LENGTH = 9;
const mark = (vrsta, naziv) => ({ vrsta, naziv });
const RACES = { lokalni: 'Lokalni', europski: 'EU izbori', predsjednicki: 'Pantovčak' };

export function timeline(state) {
  const out = state.faza === 'kampanja' ? weeks(state) : quarters(state);
  // How many optional topics run out in this period and in the next ones.
  out.forEach((x, i) => {
    const n = state.inbox.filter((y) => !y.obavezno && y.rok === i + 1).length;
    if (n) x.oznake.push(mark('rok', n === 1 ? 'Ističe 1 tema' : n < 5 ? `Ističu ${n} teme` : `Ističe ${n} tema`));
  });
  return out;
}
function weeks(state) {
  const out = [];
  for (let w = state.tjedan; w <= 8; w++) out.push({ naziv: `${w}. tjedan`, sada: w === state.tjedan, oznake: [] });
  out.push({ naziv: 'Završnica', sada: false, oznake: [mark('debata', 'Sučeljavanje'), mark('izbori', 'Izbori')] });
  return out;
}
function quarters(state) {
  const now = state.vlada.tromjesecje;
  const governing = state.faza === 'vladanje';
  const out = [];
  for (let q = now; q <= QUARTERS && out.length < LENGTH; q++) {
    const oznake = [];
    if (governing && q % 4 === 2) oznake.push(mark('proracun', 'Proračun'));
    for (const vrsta of dueElections({ ...state, vlada: { ...state.vlada, tromjesecje: q } })) oznake.push(mark('izbori', RACES[vrsta]));
    if (governing && q === D.vodstvo_pravila.redovni) oznake.push(mark('stranka', 'Stranka bira'));
    if (governing && q % 4 === 0) oznake.push(mark('eurostat', 'Eurostat'));
    if (governing && q === now && O.moveDue(state)) oznake.push(mark('protivnik', 'Potez oporbe'));
    if (q === QUARTERS) oznake.push(mark('kraj', 'Kraj mandata'));
    out.push({ q, naziv: quarterName(state, q), sada: q === now, oznake });
  }
  return out;
}
