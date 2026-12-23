import { splitActive } from './leadership.js';
import { D } from './data.js';
import { apportion, between, clamp, rand, round1 } from './rng.js';
import { party } from './text.js';
import { applyEffects, takeDueDelayed } from './effects.js';

export const WEEKS = 8;
export const list = (state) => D.stranke.liste[party(state).lista];
export const WEEKLY_INCOME = 6;
export const MONEY_STEP = 3; // campaign budget spent per money unit
export const VISITS = 3; // leader visits per week

// Characters that can lead a district list for the player's list.
export function candidatePool(state) {
  const p = party(state);
  const parties = p.lista === 'LIJEVI' ? ['SDP', 'Možemo!'] : [p.naziv];
  const extra = D.stranke.dodatniKandidati[p.lista];
  return D.likovi.filter((c) => c.id !== state.predsjednik?.lik && !(state.napustili || []).includes(c.id) && ((parties.includes(c.stranka) && !c.izmisljen) || extra.includes(c.id)));
}

// Sensible default: everyone at home first, then the best known names.
export function suggestCandidates(state) {
  const pool = [...candidatePool(state)].sort((a, b) => b.poznatost - a.poznatost || a.rizik - b.rizik);
  const chosen = {};
  const used = new Set();
  const take = (d, c) => { if (c) { chosen[d] = c.id; used.add(c.id); } };
  for (const c of [party(state).lider, ...(party(state).lista === 'LIJEVI' ? ['tomo-tomasic', 'sasa-hajdin-doncevic'] : [])]) {
    const lik = D.lik[c];
    if (!used.has(c) && !chosen[lik.jedinica]) take(lik.jedinica, lik);
  }
  for (let d = 1; d <= 10; d++) if (!chosen[d]) take(d, pool.find((c) => c.jedinica === d && !used.has(c.id)));
  for (let d = 1; d <= 10; d++) if (!chosen[d]) take(d, pool.find((c) => !used.has(c.id)));
  return chosen;
}

export function candidateValue(state, district) {
  const c = D.lik[state.nositelji[district]];
  return c ? c.poznatost + (c.jedinica === Number(district) ? 1 : 0) : 0;
}

// Effects of the preparation choices.
export function applyPreparation(state) {
  for (const id of state.partneri) {
    const p = D.partneri.partneri.find((x) => x.id === id);
    applyEffects(state, { rejting: p.rejting, jedinstvo: p.jedinstvo }, { soften: false });
    state.odgode.push({ faza: 'vladanje', kad: 1, ucinci: p.ucinciVlade, izvor: 'Predizborni sporazum',
      tekst: `${p.naziv} naplaćuje predizborni sporazum: ${p.trazi}` });
  }
  for (const id of state.teme) {
    const t = D.tema[id];
    state.obecanja.push({ tema: id, tekst: t.obecanje, status: 'otvoreno', glavno: true });
  }
  state.anketa = [state.rejting];
}

export function themeGain(state, id) {
  const used = state.tjedneTeme.filter((t) => t === id).length;
  const base = 0.3 + 0.14 * party(state).afinitet[id] + (state.teme.includes(id) ? 0.25 : 0);
  return round1(base * 0.6 ** used);
}

export function chooseTheme(state, id) {
  const changes = applyEffects(state, { rejting: themeGain(state, id) }, { soften: false });
  if (party(state).afinitet[id] < 0) Object.assign(changes, applyEffects(state, { imidz: -1 }));
  state.tjedneTeme.push(id);
  return changes;
}
// One shortcut a week at most, and the portal only once in a campaign.
export function dirtyBlocked(state, id) {
  const move = D.teme.prljaviPotezi.find((m) => m.id === id);
  if (state.prljavo.some((m) => m.tjedan === state.tjedan)) return 'Jedan prečac tjedno je dovoljan. I previše.';
  if (id === 'portal' && state.prljavo.some((m) => m.id === 'portal')) return 'Portal je već plaćen.';
  if (state.budzet < -move.ucinci.budzet) return 'Nema dovoljno novca.';
  return '';
}
export function playDirty(state, id) {
  const move = D.teme.prljaviPotezi.find((m) => m.id === id);
  state.prljavo.push({ id, tjedan: state.tjedan, otkriveno: false });
  return applyEffects(state, move.ucinci, { soften: false });
}

// Hidden chance that a dirty move comes out. It grows with every new move.
export function exposure(state) {
  const open = state.prljavo.filter((m) => !m.otkriveno && m.tjedan < state.tjedan);
  for (const m of open) {
    const isPortal = m.id === 'portal';
    if (isPortal && state.tjedan < WEEKS) continue;
    const chance = isPortal ? 0.45 + 0.1 * state.prljavo.length : 0.07 + 0.06 * state.prljavo.length;
    if (rand(state) < chance) {
      m.otkriveno = true;
      return D.teme.prljaviPotezi.find((x) => x.id === m.id).dogadjaj;
    }
  }
  return null;
}

export function defaultTerrain(state) {
  const strength = list(state).snagaPoJedinicama;
  const order = [...strength.keys()].sort((a, b) => strength[b] - strength[a]
    || state.teren[a].posjeti - state.teren[b].posjeti);
  const start = ((state.tjedan - 1) * 3) % 10;
  const plan = Array.from({ length: 10 }, () => ({ posjet: 0, novac: 0 }));
  for (let i = 0; i < VISITS; i++) plan[order[(start + i) % 10]].posjet = 1;
  let money = Math.min(3, Math.floor(state.budzet / MONEY_STEP));
  for (let i = 0; money > 0; i++, money--) plan[order[(start + i) % 10]].novac = 1;
  return plan;
}

// One move on the ground. Every repeated visit to the same district is worth less, and so is more money.
export function districtGain(state, i, visit, base) {
  const t = state.teren[i];
  const gain = base / (visit ? 1 + 0.45 * t.posjeti : 1 + 0.35 * t.novac);
  if (visit) t.posjeti++; else t.novac++;
  return round1(gain);
}
export function applyTerrain(state, plan) {
  let gain = 0;
  let spent = 0;
  plan.forEach((p, i) => {
    const t = state.teren[i];
    // Every repeated visit to the same district is worth less.
    if (p.posjet) gain += 0.12 / (1 + 0.45 * t.posjeti);
    for (let n = 0; n < p.novac; n++) gain += 0.08 / (1 + 0.22 * (t.novac + n));
    t.posjeti += p.posjet;
    t.novac += p.novac;
    spent += p.novac * MONEY_STEP;
  });
  return applyEffects(state, { rejting: round1(gain * 10) / 10, budzet: -spent }, { soften: false });
}

// Closes the week: rivals campaign too, donors pay, polls are noisy.
export function closeWeek(state) {
  const before = state.anketa.at(-1);
  const notes = [];
  const wear = party(state).polazno.trosenje;
  const drift = -round1(between(state, wear - 0.4, wear + 0.4) + state.niz * 0.15);
  applyEffects(state, { rejting: drift }, { soften: false });
  notes.push({ tekst: 'Protivnička kampanja i umor birača', promjene: { rejting: drift } });
  // Headlines fade: image slowly returns to the middle, unity to its usual level.
  const fade = { imidz: round1((50 - state.imidz) * 0.12), jedinstvo: round1((60 - state.jedinstvo) * 0.08) };
  applyEffects(state, fade);
  notes.push({ tekst: 'Prošlotjedni dojmovi blijede', promjene: fade });
  if (state.ton === 'pozitivan') { applyEffects(state, { imidz: 1 }); notes.push({ tekst: 'Pozitivan ton', promjene: { imidz: 1 } }); }
  if (state.ton === 'napadacki') {
    applyEffects(state, { imidz: -1, protivnik: -0.2 });
    notes.push({ tekst: 'Napadački ton', promjene: { imidz: -1, protivnik: -0.2 } });
  }
  if (state.prljavo.some((m) => m.id === 'portal' && !m.otkriveno && m.tjedan < state.tjedan)) {
    applyEffects(state, { rejting: 0.3 }, { soften: false });
    notes.push({ tekst: 'Naklonjeni članci na portalu', promjene: { rejting: 0.3 } });
  }
  if (state.jedinstvo < 40) {
    applyEffects(state, { rejting: -0.5 }, { soften: false });
    notes.push({ tekst: 'Javni sukobi u stranci', promjene: { rejting: -0.5 } });
  }
  if (state.imidz < 30) {
    applyEffects(state, { rejting: -0.3 }, { soften: false });
    notes.push({ tekst: 'Neprijateljski naslovi', promjene: { rejting: -0.3 } });
  }
  if (state.budzet < 5 && state.tjedan >= 7) {
    applyEffects(state, { rejting: -0.8 }, { soften: false });
    notes.push({ tekst: 'Prazna blagajna u završnici', promjene: { rejting: -0.8 } });
  }
  const income = WEEKLY_INCOME + (state.imidz > 60 ? 2 : 0);
  applyEffects(state, { budzet: income });
  notes.push({ tekst: 'Donacije i članarine', promjene: { budzet: income } });
  state.anketa.push(state.rejting);
  return { prije: before, poslije: state.rejting, stavke: notes };
}

// Final campaign score 0-100, the number that decides seats.
export function campaignScore(state) {
  const names = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => candidateValue(state, d));
  const lists = (names.reduce((a, b) => a + b, 0) / 10 - 4) * 2.5;
  const split = splitActive(state) ? D.vodstvo_pravila.raskol.ocjena : 0; // the new party takes some of the voters
  const score = 50 + D.tempo.osnovaKampanje + split + state.pocetniBonus
    + 3 * (state.rejting - state.polazniRejting)
    - 1.8 * (state.protivnik - state.polazniProtivnik)
    + 0.22 * (state.imidz - 50)
    + 0.18 * (state.jedinstvo - 60)
    + lists;
  return Math.round(clamp(score));
}

export { apportion, takeDueDelayed };
