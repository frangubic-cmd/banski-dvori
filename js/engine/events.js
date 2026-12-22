import { D } from './data.js';
import { pick, shuffle } from './rng.js';
import { applyEffects, changeRelation, scheduleDelayed, clock } from './effects.js';
import { fill, roleHolder } from './text.js';

// Returns the next unused event id from a pool; refills when all were played.
export function drawEvent(state, pool, filter = () => true) {
  // Some events need a president from another camp.
  const candidates = D[pool].filter((e) => filter(e) && !(e.bezNasega && state.predsjednik?.odnos === 'nas'));
  let unused = candidates.filter((e) => !state.odigrano.includes(e.id));
  if (!unused.length) {
    const ids = candidates.map((e) => e.id);
    state.odigrano = state.odigrano.filter((id) => !ids.includes(id));
    unused = candidates;
  }
  const ev = pick(state, unused);
  state.odigrano.push(ev.id);
  return ev.id;
}

// Builds the event screen: picks the variant and freezes names and tokens.
export function openEvent(state, id, { roles = {}, tokens = {}, partner = null, kind = '' } = {}) {
  const ev = D.dogadjaj[id];
  const inGov = state.faza === 'vladanje' || state.naVlasti;
  const v = ev.inacice.sve || ev.inacice[inGov ? 'vlada' : 'oporba'];
  state.ekran = { vrsta: 'dogadjaj', id, uloge: roles, partner, podvrsta: kind };
  const f = (t) => fill(state, t, tokens);
  Object.assign(state.ekran, {
    naslov: f(ev.naslov), podrucje: ev.podrucje, donosi: roleHolder(state, v.donosi),
    situacija: f(v.situacija), pitanje: f(v.pitanje),
    odgovori: v.odgovori.map((a) => ({
      tekst: f(a.tekst), odmah: a.odmah, odgodjeno: { ...a.odgodjeno, tekst: f(a.odgodjeno.tekst) },
      reakcija: { ...a.reakcija, lik: roleHolder(state, a.reakcija.lik), tekst: f(a.reakcija.tekst) },
      obecanje: a.obecanje || null,
    })),
  });
}

export function answerEvent(state, index) {
  const s = state.ekran;
  const a = s.odgovori[index];
  const changes = applyEffects(state, a.odmah, { partner: s.partner });
  scheduleDelayed(state, a.odgodjeno, s.naslov);
  changeRelation(state, a.reakcija.lik, a.reakcija.odnos);
  if (a.obecanje) addPromise(state, a.obecanje);
  if (['kriza', 'reforma', 'proracun', 'rast'].includes(s.podvrsta)) {
    state.dnevnik.push({ tekst: a.tekst.replace(/^“|”$/g, ''), kad: clock(state), mandat: state.mandat });
  }
  state.ekran = {
    vrsta: 'ishod', naslov: s.naslov, odgovor: a.tekst, promjene: changes, reakcija: a.reakcija,
    obecanje: a.obecanje, dogadjaj: s.id, odabir: index, partner: s.partner, podvrsta: s.podvrsta,
    odgoda: a.odgodjeno.uvjet === 'pobjeda' ? 'pobjeda' : 'kasnije',
  };
}

export function addPromise(state, promise) {
  if (!state.obecanja.some((o) => o.tekst === promise.tekst)) {
    state.obecanja.push({ ...promise, status: 'otvoreno' });
  }
}
export { shuffle };
