// Laws in the Sabor: bills from reforms and from the ministries, expected votes,
// concessions, obstruction, the vote itself and the president's objections.
import { D, partyInfo } from './data.js';
import { rand, round1, round2 } from './rng.js';
import { party, fill } from './text.js';
import { applyEffects, bumpPartner } from './effects.js';
import { answerEvent, drawEvent, openEvent } from './events.js';
import { settlePromises } from './government.js';
import { level } from './difficulty.js';
import { remember } from './opponent.js';
import { mark, note } from './chronicle.js';

const P = () => D.zakoni.pravila;
const attitude = (stav, id) => stav[id] ?? (['SDP', 'MOZEMO'].includes(id) ? stav.LIJEVI : 0);

// Everybody in the chamber: own party, partners, single supporters and the opposition. Always 151.
export function chamber(state) {
  const v = state.vlada;
  const p = party(state);
  const r = state.izbori;
  const groups = [{ id: p.id, naziv: p.naziv, mandati: v.vlastiti, uloga: 'vlastiti' }];
  for (const [id, x] of Object.entries(v.partneri)) groups.push({ id, naziv: partyInfo(id).naziv, mandati: x.mandati, uloga: 'partner' });
  if (v.potpora) groups.push({ id: 'POTPORA', naziv: 'Pojedinačna potpora', mandati: v.potpora, uloga: 'potpora' });
  const opposition = [];
  const add = (id, mandati) => { if (mandati > 0 && !v.partneri[id]) opposition.push({ id, naziv: partyInfo(id).naziv, mandati, uloga: 'oporba' }); };
  for (const [id, n] of Object.entries(r.mandati)) {
    if (id === p.lista) { if (id === 'LIJEVI') { const other = p.id === 'SDP' ? 'MOZEMO' : 'SDP'; add(other, r[other]); } } else add(id, n);
  }
  if (state.raskol?.mandat === state.mandat) add('NOVISTOL', state.raskol.ruke);
  // Defectors sit with the government now, so the largest opposition groups are smaller.
  let extra = [...groups, ...opposition].reduce((s, g) => s + g.mandati, 0) - 151;
  opposition.sort((a, b) => b.mandati - a.mandati);
  for (const g of opposition) { if (extra > 0) { const cut = Math.min(extra, g.mandati - 1); g.mandati -= cut; extra -= cut; } }
  if (extra < 0) { if (opposition[0]) opposition[0].mandati -= extra; else groups[0].mandati -= extra; }
  return [...groups, ...opposition];
}

function stance(state, g, stav) {
  const r = P();
  if (g.uloga === 'partner') return r.partner.osnova + attitude(stav, g.id) * r.partner.stav + (state.vlada.partneri[g.id].zadovoljstvo - 50) * r.partner.zadovoljstvo - level(state).prag;
  const lead = partyInfo(g.id).lider || partyInfo(g.id).celnik || D.akter[g.id]?.lik;
  return r.oporba.osnova + state.suprotna.opstrukcija + attitude(stav, g.id) * r.oporba.stav + (state.vlada.javnost - 50) * r.oporba.javnost + (state.odnosi[lead] || 0) * r.oporba.odnos - level(state).prag;
}
// Which group a concession is aimed at: the largest one that is not yet for the law.
function target(kind, rows, already) {
  const open = rows.filter((g) => ['partner', 'oporba'].includes(g.uloga) && g.bod < P().neodlucno && !already.includes(g.id));
  if (kind === 'regije') return rows.filter((g) => ['partner', 'oporba'].includes(g.uloga) && D.zakoni.regije.includes(g.id)).map((g) => g.id);
  if (kind === 'svi') return rows.filter((g) => ['partner', 'oporba'].includes(g.uloga)).map((g) => g.id);
  const list = open.filter((g) => kind !== 'partner' || g.uloga === 'partner').filter((g) => g.bod > -30).sort((a, b) => b.mandati - a.mandati || b.bod - a.bod);
  return list.length ? [list[0].id] : [];
}

// Expected votes with the chosen concessions. Undecided groups are counted apart.
export function forecast(state, stav, concessions = []) {
  const r = P();
  const rows = chamber(state).map((g) => ({ ...g, bod: ['partner', 'oporba'].includes(g.uloga) ? stance(state, g, stav) + state.energija.lobi : 99 }));
  const own = rows[0];
  const rebels = Math.min(own.mandati, Math.max(0, Math.ceil((r.vlastiti.jedinstvo - state.jedinstvo) / r.vlastiti.poRuci)) + Math.max(0, -attitude(stav, party(state).lista)) * r.vlastiti.stav);
  own.protiv = rebels;
  const ciljevi = {};
  for (const kind of Object.keys(r.ustupci)) {
    const taken = Object.entries(ciljevi).filter(([k]) => concessions.includes(k) && ['jedan', 'partner'].includes(r.ustupci[k].cilj)).flatMap(([, x]) => x);
    ciljevi[kind] = target(r.ustupci[kind].cilj, rows, taken);
    if (concessions.includes(kind)) for (const g of rows) if (ciljevi[kind].includes(g.id)) g.bod += r.ustupci[kind].bod;
  }
  let za = 0;
  let neodlucno = 0;
  for (const g of rows) {
    g.glas = g.bod >= r.neodlucno ? 'za' : g.bod > -r.neodlucno ? 'neodlucno' : 'protiv';
    if (g.glas === 'za') za += g.mandati - (g.protiv || 0);
    if (g.glas === 'neodlucno') neodlucno += g.mandati;
  }
  return { redovi: rows, za, neodlucno, protiv: 151 - za - neodlucno, ciljevi };
}

export const availableLaws = (state) => D.zakoni.zakoni.filter((z) => !state.zakoni.some((x) => x.id === z.id));

// ---- Opening a bill -------------------------------------------------------
export function openLaw(state, id) {
  const z = D.zakoni.zakoni.find((x) => x.id === id);
  const lik = state.kabinet[z.resor];
  state.zakon = {
    id, naziv: z.naziv, opis: z.opis, stav: z.stav, kljucni: false, ustupci: [], vracen: false, snaga: 1,
    ekran: { vrsta: 'dogadjaj', id, uloge: {}, partner: null, podvrsta: 'zakon', resor: z.resor, naslov: z.naziv, odgovori: [{
      tekst: 'Zakon je izglasan.', odmah: z.odmah, odgodjeno: { uvjet: null, nakon: z.kasnije.nakon, ucinci: z.kasnije.ucinci, tekst: z.kasnije.tekst },
      reakcija: { lik, odnos: 4, tekst: `${D.lik[lik].ime} ${z.reakcija}` }, obecanje: null,
    }] }, odabir: 0,
  };
  showLaw(state);
}
export function openReformLaw(state, index) {
  const e = state.ekran;
  const tema = D.dogadjaj[e.id].tema;
  state.zakon = { id: e.id, naziv: e.naslov, opis: e.odgovori[index].tekst, stav: D.zakoni.reforme[tema], tema, kljucni: true, ustupci: [], vracen: false, snaga: 1, ekran: structuredClone(e), odabir: index };
  showLaw(state);
}
export function showLaw(state) { state.ekran = { vrsta: 'zakon', naziv: state.zakon.naziv }; }

export function withdraw(state) {
  note(state, 'zakon', `Vlada je povukla prijedlog: ${state.zakon.naziv}.`);
  const promjene = applyEffects(state, P().povlacenje, { soften: false });
  state.zakon = null;
  state.ekran = { vrsta: 'poruka', slika: 'sabor', naslov: 'Prijedlog je povučen', tekst: 'Zakon se vraća u ladicu. Ladica je puna, ali se još uvijek zatvara.', promjene, gumb: 'Dalje' };
}

// Pays for the concessions and opens the vote, sometimes after an obstruction.
export function submitLaw(state, concessions) {
  const r = P();
  const z = state.zakon;
  const f = forecast(state, z.stav, concessions);
  const list = concessions.filter((k) => f.ciljevi[k].length).slice(0, r.najviseUstupaka);
  z.cijena = {};
  for (const k of list) {
    const u = r.ustupci[k];
    for (const [key, v] of Object.entries(applyEffects(state, u.cijena, { soften: false }))) z.cijena[key] = round2((z.cijena[key] || 0) + v);
    if (u.ostali) for (const id of Object.keys(state.vlada.partneri)) if (!f.ciljevi[k].includes(id)) bumpPartner(state, id, u.ostali);
    if (u.razvodni) z.snaga *= u.razvodni;
  }
  z.ustupci = list;
  z.prognoza = f.redovi.map((g) => ({ id: g.id, naziv: g.naziv, mandati: g.mandati, uloga: g.uloga, bod: round1(g.bod), protiv: g.protiv || 0 }));
  const strong = f.redovi.filter((g) => g.uloga === 'oporba' && g.glas === 'protiv').reduce((s, g) => s + g.mandati, 0);
  if (strong >= 40 && rand(state) < r.opstrukcija) {
    state.red.unshift({ k: 'zakonGlasanje' });
    openEvent(state, drawEvent(state, 'sabor', (e) => e.vrsta === 'opstrukcija'), { kind: 'opstrukcija' });
  } else voteLaw(state);
}

export function voteLaw(state) {
  const r = P();
  const z = state.zakon;
  let za = 0;
  const redovi = z.prognoza.map((g) => {
    if (g.uloga === 'vlastiti' || g.uloga === 'potpora') { const yes = g.mandati - g.protiv; za += yes; return { naziv: g.naziv, za: yes, protiv: g.mandati - yes }; }
    // Clear positions hold, undecided groups may go either way.
    const chance = g.bod >= r.neodlucno ? 1 : g.bod <= -r.neodlucno ? 0 : 0.5 + g.bod / (2 * r.neodlucno);
    const yes = rand(state) < chance ? g.mandati : 0;
    za += yes;
    return { naziv: g.naziv, za: yes, protiv: g.mandati - yes };
  });
  const proslo = za >= r.potrebno;
  note(state, 'zakon', `${z.naziv}: ${za} glasova za, ${proslo ? 'zakon je izglasan' : 'zakon je pao'}.`);
  const promjene = proslo ? null : applyEffects(state, z.kljucni ? r.pad.kljucni : r.pad.obicni, { soften: false });
  state.ekran = { vrsta: 'glasanje', naziv: z.naziv, za, redovi, proslo, promjene, cijena: z.cijena, potrebno: r.potrebno };
  state.suprotna.opstrukcija = 0; // announced obstruction is used up
  if (!proslo) { remember(state, 'zakon', `zakon “${z.naziv}”, koji nije prošao`); mark(state, 'zakonPao'); state.zakon = null; state.red.unshift({ k: 'provjera' }); return; }
  if (returned(state)) return;
  // Signed at once: the vote and what it brings share one screen.
  const vote = state.ekran;
  enact(state);
  state.ekran = { ...vote, ishod: state.ekran };
}

// An opposing president may send a law back, once.
function returned(state) {
  const z = state.zakon;
  if (state.predsjednik.odnos !== 'kohabitacija' || z.vracen || rand(state) >= P().veto) return false;
  z.vracen = true;
  state.ekran.vraca = true;
  return true;
}
// After the vote: signature, or back to the Sabor when an opposing president objects.
export function afterVote(state) {
  if (!state.zakon) return false;
  const z = state.zakon;
  if (state.ekran.vraca) {
    note(state, 'zakon', `Predsjednik je vratio zakon Saboru: ${z.naziv}.`);
    openEvent(state, drawEvent(state, 'sabor', (e) => e.vrsta === 'veto'), { kind: 'veto' });
    return true;
  }
  enact(state);
  return true;
}
export function afterVetoAnswer(state, id, index) {
  const tag = D.dogadjaj[id].inacice.vlada.odgovori[index].oznaka;
  if (tag === 'povuci') { note(state, 'zakon', `Vlada je povukla zakon: ${state.zakon.naziv}.`); state.zakon = null; return; }
  if (tag === 'ublazi') state.zakon.snaga *= P().ublazen;
  state.red.unshift({ k: tag === 'ponovi' ? 'zakonGlasanje' : 'zakonPotpis' });
}

// The law comes into force: effects now and later, promises kept, one more line in the legacy.
export function enact(state) {
  const z = state.zakon;
  const scale = (effects) => Object.fromEntries(Object.entries(effects).map(([k, v]) => [k, v > 0 === (k !== 'deficit') ? (['bdp', 'deficit', 'natalitet'].includes(k) ? round2(v * z.snaga) : round1(v * z.snaga)) : v]));
  const e = structuredClone(z.ekran);
  const a = e.odgovori[z.odabir];
  a.odmah = scale(a.odmah);
  a.odgodjeno.ucinci = scale(a.odgodjeno.ucinci);
  a.tekst = fill(state, a.tekst);
  state.ekran = e;
  answerEvent(state, z.odabir);
  state.ekran.zakon = true;
  if (z.tema) state.ekran.ispunjeno = settlePromises(state, z.tema, z.odabir);
  state.zakoni.push({ id: z.id, naziv: z.naziv, mandat: state.mandat, q: state.vlada.tromjesecje });
  mark(state, 'zakon');
  state.zakon = null;
  state.red.unshift({ k: 'provjera' });
}
