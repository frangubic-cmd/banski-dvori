import { D } from './data.js';
import { pick, shuffle } from './rng.js';
import { applyEffects, changeRelation, scheduleDelayed, clock } from './effects.js';
import { fill, roleHolder } from './text.js';
import { byDifficulty } from './difficulty.js';
import { note } from './chronicle.js';
import { remember } from './followups.js';
import { byCompetence, traits } from './cabinet.js';

// Returns the next unused event id from a pool. When all were played, one of those played longest ago
// returns: `odigrano` is kept in the order of playing.
export function drawEvent(state, pool, filter = () => true) {
  // Some events need a president from another camp.
  const candidates = D[pool].filter((e) => filter(e) && !(e.bezNasega && state.predsjednik?.odnos === 'nas'));
  let unused = candidates.filter((e) => !state.odigrano.includes(e.id));
  if (!unused.length) {
    unused = [...candidates].sort((a, b) => state.odigrano.lastIndexOf(a.id) - state.odigrano.lastIndexOf(b.id)).slice(0, Math.ceil(candidates.length / 3));
  }
  const ev = pick(state, unused);
  state.odigrano = [...state.odigrano.filter((id) => id !== ev.id), ev.id];
  return ev.id;
}

// Builds the event screen: picks the variant and freezes names and tokens.
export function openEvent(state, id, options) { state.ekran = buildEvent(state, id, options); }
export function buildEvent(state, id, { roles = {}, tokens = {}, partner = null, kind = '', variant = null, podsjetnik = '' } = {}) {
  const ev = D.dogadjaj[id];
  const inGov = state.faza === 'vladanje' || state.naVlasti;
  const v = ev.inacice[variant] || ev.inacice.sve || ev.inacice[inGov ? 'vlada' : 'oporba'];
  const e = { vrsta: 'dogadjaj', id, uloge: roles, partner, podvrsta: kind };
  if (podsjetnik) e.podsjetnik = podsjetnik;
  const before = state.ekran;
  state.ekran = e; // roles of this event count while its texts are filled in
  // The ministry that brings the matter also carries it out.
  if (state.faza === 'vladanje' && state.kabinet[v.donosi]) e.resor = v.donosi;
  const f = (t) => fill(state, t, tokens);
  Object.assign(e, {
    naslov: f(ev.naslov), podrucje: ev.podrucje, donosi: roleHolder(state, v.donosi),
    situacija: f(v.situacija), pitanje: f(v.pitanje),
    odgovori: v.odgovori.map((a) => ({
      tekst: f(a.tekst), odmah: a.odmah, odgodjeno: { ...a.odgodjeno, tekst: f(a.odgodjeno.tekst) },
      reakcija: { ...a.reakcija, lik: roleHolder(state, a.reakcija.lik), tekst: f(a.reakcija.tekst) },
      obecanje: a.obecanje || null,
    })),
  });
  state.ekran = before;
  return e;
}

export function answerEvent(state, index) {
  const s = state.ekran;
  let a = s.odgovori[index];
  let ministar = null;
  if (s.resor && state.kabinet?.[s.resor]) {
    const id = state.kabinet[s.resor];
    const { sposobnost } = traits(state, id, s.resor);
    ministar = { id, resor: s.resor, sposobnost };
    a = { ...a, odmah: byCompetence(a.odmah, sposobnost), odgodjeno: { ...a.odgodjeno, ucinci: byCompetence(a.odgodjeno.ucinci, sposobnost) } };
  }
  a = { ...a, odmah: byDifficulty(state, a.odmah), odgodjeno: { ...a.odgodjeno, ucinci: byDifficulty(state, a.odgodjeno.ucinci) } };
  const changes = applyEffects(state, a.odmah, { partner: s.partner });
  scheduleDelayed(state, a.odgodjeno, s.naslov);
  changeRelation(state, a.reakcija.lik, a.reakcija.odnos);
  if (a.obecanje) addPromise(state, a.obecanje);
  remember(state, s.id, index, s.naslov, a.tekst);
  if (['kriza', 'reforma', 'proracun', 'rast', 'nastavak'].includes(s.podvrsta)) {
    state.dnevnik.push({ tekst: a.tekst.replace(/^“|”$/g, ''), kad: clock(state), mandat: state.mandat });
  }
  if (state.faza === 'vladanje' && !['konferencija', 'aktualni', 'pantovcak', 'utrka', 'zakon', 'veto', 'opstrukcija', 'potez'].includes(s.podvrsta)) {
    note(state, { afera: 'afera', fiskalno: 'europa', vanjska: 'svijet', reforma: 'reforma' }[s.podvrsta] || 'odluka', `${s.naslov}: ${a.tekst.replace(/^“|”$/g, '')}`);
  }
  state.ekran = {
    vrsta: 'ishod', naslov: s.naslov, odgovor: a.tekst, promjene: changes, reakcija: a.reakcija,
    obecanje: a.obecanje, dogadjaj: s.id, odabir: index, partner: s.partner, podvrsta: s.podvrsta, ministar,
    // The question stays on the screen above the outcome.
    prije: { podsjetnik: s.podsjetnik, podrucje: s.podrucje, donosi: s.donosi, situacija: s.situacija, pitanje: s.pitanje, afera: s.afera, id: s.id },
    odgoda: a.odgodjeno.uvjet === 'pobjeda' ? 'pobjeda' : 'kasnije',
  };
}

export function addPromise(state, promise) {
  if (!state.obecanja.some((o) => o.tekst === promise.tekst)) {
    state.obecanja.push({ ...promise, status: 'otvoreno' });
  }
}
export { shuffle };
