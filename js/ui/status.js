// Status pages of the categories: what the player can read between decisions. Keys are used in data/kategorije.json.
import { D, partyInfo } from '../engine/data.js';
import * as G from '../engine/government.js';
import * as X from '../engine/opposition.js';
import { parliamentHands } from '../engine/effects.js';
import { rank } from '../engine/europe.js';
import { summerYear } from '../engine/midterm.js';
import { quartersText } from '../engine/ending.js';
import { jobTitle, party } from '../engine/text.js';
import { traitLine } from './cabinet.js';
import { chart, finance, population } from './europe.js';
import { delegates } from './leadership.js';
import { goalCard } from './goals.js';
import { opponentCard } from './opponent.js';
import { oppositionGoals, ownWork, rivalsCard, countryCard, leadershipCard } from './opposition.js';
import { supportMap } from './map.js';
import { feed } from './feed.js';
import { dirtyPast, terrainTable, themeTable } from './campaign.js';
import { chronicleList } from './chronicle.js';
import { action, blocked } from '../engine/actions.js';
import { knows } from '../engine/energy.js';
import { button, chips, esc, num, person, rating, signed } from './parts.js';

const row = (name, value, small = '', tone = '') => `<div class="stavka"><span>${esc(name)}${small ? `<small>${esc(small)}</small>` : ''}</span><b class="${tone}">${esc(value)}</b></div>`;
const mood = (v) => (v < 30 ? 'Prijeti izlaskom' : v < 45 ? 'Nezadovoljan' : v < 62 ? 'Suzdržan' : 'Zadovoljan');
const known = (s, what) => { const n = s.energija.zna[what] - s.energija.razdoblje + 1; return `${n} ${s.faza === 'kampanja' ? (n === 1 ? 'tjedan' : 'tjedna') : n === 1 ? 'tromjesečje' : 'tromjesečja'}`; };
const KEPT = { otvoreno: 'Otvoreno', ispunjeno: 'Ispunjeno', djelomicno: 'Djelomično', iznevjereno: 'Iznevjereno' };

export function pollChart(s) {
  const v = s.anketa;
  if (!v.length) return '';
  const lo = Math.min(...v, s.polazniRejting) - 1;
  const hi = Math.max(...v, s.polazniRejting) + 1;
  const x = (i) => 14 + (i * 372) / 8;
  const y = (n) => 100 - ((n - lo) / (hi - lo)) * 84;
  return `<svg class="graf" viewBox="0 0 400 112" role="img" aria-label="Kretanje rejtinga"><path d="M14 ${y(s.polazniRejting)}H386" stroke="#b9a98a" stroke-dasharray="5 5" stroke-width="2"/><polyline points="${v.map((n, i) => `${x(i)},${y(n)}`).join(' ')}" fill="none" stroke="${party(s).boja}" stroke-width="4" stroke-linejoin="round"/>${v.map((n, i) => `<circle cx="${x(i)}" cy="${y(n)}" r="5" fill="${party(s).boja}"/>`).join('')}</svg><small>Isprekidana crta je polazna anketa (${num(s.polazniRejting, 1)} %). Protivnik: ${rating(s, 'protivnik')}.</small>`;
}
function cabinet(s, ui) {
  const why = blocked(s, 'rekonstrukcija');
  const may = !why;
  return `<h2>Ministri</h2><p class="mali-tekst">${may ? `Jednom u tromjesečju možete zamijeniti jednog ministra, za ${action(s, 'rekonstrukcija').cijena} energiju. Ministre partnera biraju partneri.` : esc(why)}</p>${ui.smjena ? `<p class="obavijest" role="status"><b>${esc(D.lik[ui.smjena.novi].ime)}</b>: ${esc(jobTitle(s, ui.smjena.novi))}</p>${chips(ui.smjena.promjene)}` : ''}<div class="kartica">${Object.keys(D.resori.ministarstva).map((id) => { const m = s.kabinet[id]; const o = s.odnosi[m] || 0; return `<div class="ministar">${person(m, `<small class="${o < 0 ? 'minus' : o > 0 ? 'plus' : ''}">Odnos ${signed(o)}</small>${traitLine(s, m, id)}`, jobTitle(s, m))}${G.canReplace(s, id) ? button('Zamijeni', 'odaberiResor', id, 'maleni', !may) : '<small>Partner</small>'}</div>`; }).join('')}</div>`;
}
function hands(s) {
  const total = parliamentHands(s);
  return `<h2>Ruke u Saboru</h2><div class="kartica"><p class="velika-brojka">${total}<small> od 151, potrebno 76</small></p>${row('Vaša stranka', s.vlada.vlastiti)}${Object.entries(s.vlada.partneri).map(([id, p]) => row(partyInfo(id).naziv, p.mandati)).join('')}${s.vlada.potpora ? row('Pojedinačna potpora', s.vlada.potpora) : ''}${s.jedinstvo < 30 ? row('Nestašni zastupnici', total - s.vlada.vlastiti - s.vlada.potpora - Object.values(s.vlada.partneri).reduce((t, p) => t + p.mandati, 0), 'Nisko jedinstvo stranke', 'minus') : ''}</div>`;
}
const laws = (s) => `<h2>Izglasani zakoni</h2><div class="kartica">${s.zakoni.length ? [...s.zakoni].reverse().map((z) => `<div class="stavka"><span>${esc(z.naziv)}</span><b>${z.mandat}. mandat</b></div>`).join('') : '<p>Još nijedan. Narodne novine za sada tiskaju samo oglase.</p>'}</div>`;
const economy = (s) => `<h2>Gospodarstvo</h2><div class="kartica">${row('BDP po stanovniku', num(s.bdp, 1), `Prosjek EU-a je 100. Mjesto u Uniji: ${rank(s)}. od 27`)}</div>${finance(s)}`;
const partners = (s) => `<h2>Koalicija</h2><div class="kartica">${row('Vaša stranka', `${num(s.jedinstvo)}/100`, 'Jedinstvo', s.jedinstvo < 30 ? 'minus' : '')}${Object.entries(s.vlada.partneri).map(([id, p]) => row(partyInfo(id).naziv, knows(s, 'anketa') ? `${num(p.zadovoljstvo)}/100` : mood(p.zadovoljstvo), knows(s, 'anketa') ? mood(p.zadovoljstvo) : '', p.zadovoljstvo < 45 ? 'minus' : '')).join('')}</div>${knows(s, 'anketa') ? `<p class="mali-tekst">Brojke su točne još ${known(s, 'anketa')}.</p>` : '<p class="mali-tekst">Točne brojke daje anketa iz područja Mediji.</p>'}`;
const headlines = (s) => (s.naslovnice.length ? [...s.naslovnice].reverse().slice(0, 2).map((n) => feed({ rng: n.rng }, n.naslov, n.odgovor, n.promjene)).join('') : '<h2>Naslovnice</h2><div class="kartica"><p>Novinari još pišu. Prva odluka bit će i prva naslovnica.</p></div>');
function calendar(s) {
  const I = D.izbori;
  const now = summerYear(s);
  const list = [['Lokalni izbori', I.lokalni, 0], ['Izbori za Europski parlament', I.europski, 0]].map(([name, d]) => { let y = d.prva; while (y < now) y += d.svakih; return [name, y]; });
  list.push(['Predsjednički izbori', s.predsjednik.sljedeci]);
  const KIND = { lokalni: 'Lokalni', europski: 'Europski', predsjednicki: 'Predsjednički' };
  const GRADE = { dobro: ['dobar rezultat', 'plus'], osrednje: ['osrednji rezultat', ''], lose: ['loš rezultat', 'minus'] };
  return `<h2>Sljedeći izbori</h2><div class="kartica">${list.sort((a, b) => a[1] - b[1]).map(([n, y]) => row(n, `${y}.`)).join('')}${row('Izbori za Sabor', `za ${quartersText(Math.max(0, 16 - s.vlada.tromjesecje))}`)}</div>
  ${s.medjuizbori.length ? `<h2>Dosadašnji rezultati</h2><div class="kartica">${[...s.medjuizbori].reverse().map((x) => { const [t, c] = GRADE[x.ocjena]; return `<div class="stavka"><span>${KIND[x.vrsta]}<small>${esc(G.quarterName({ ...s, mandat: x.mandat }, x.q))}</small></span><b class="${c}">${t}</b></div>`; }).join('')}</div>` : ''}
  ${button('Lokalna vlast', 'lokalno', '', 'sporedni')}`;
}
export function promises(s) {
  return `<h2>Obećanja</h2><div class="kartica">${s.obecanja.length ? s.obecanja.map((o) => `<div class="stavka"><span>${esc(o.tekst)}<small>${esc(D.tema[o.tema].naziv)}</small></span><b class="${o.status === 'ispunjeno' ? 'plus' : o.status === 'iznevjereno' ? 'minus' : ''}">${KEPT[o.status]}</b></div>`).join('') : '<p>Još ništa niste obećali.</p>'}</div>`;
}
const europe = (s) => `<h2>Hrvatska i najbliži susjedi na ljestvici</h2><div class="kartica">${chart(s)}</div>${button('Hrvatska u Europi: sve tablice', 'europa', '', 'sporedni')}`;
const story = (s) => `<h2>Kronika</h2><details class="kartica"><summary>Važni događaji</summary>${chronicleList(s, 'vazno')}</details>${button('Cijela kronika', 'kronika', '', 'sporedni')}${button('Postignuća', 'postignuca', '', 'sporedni')}`;
const rival = (s) => `<h2>Stranka</h2><div class="kartica">${row('Jedinstvo', `${num(s.jedinstvo)}/100`)}${person(party(s).rival, `<small class="oznaka">Suparnik u stranci</small><small>Odnos: ${signed(s.odnosi[party(s).rival] || 0)}</small>`)}</div>${s.partneri.length ? `<h2>Predizborni partneri</h2><div class="kartica">${s.partneri.map((id) => { const p = D.partneri.partneri.find((x) => x.id === id); return row(p.naziv, `+${p.minimum}`, `Traži: ${p.trazi}`); }).join('')}</div>` : ''}`;

const PAGES = {
  kabinet: cabinet, ruke: hands, zakoni: laws, gospodarstvo: economy, partneri: partners, delegati: delegates, naslovnice: headlines, protivnik: opponentCard,
  kalendar: calendar, karta: (s) => (s.izbori?.jedinice ? `<h2>Potpora po regijama</h2>${supportMap(s)}` : ''), europa: europe, stanovnistvo: population, ciljevi: goalCard, obecanja: promises, kronika: story,
  rival, anketa: (s) => `<h2>Anketa</h2><div class="kartica"><p class="velika-brojka">${rating(s)}</p><small>${knows(s, 'anketa') ? `Brojke su točne još ${known(s, 'anketa')}.` : `Točne brojke daje samo naručena anketa.`}</small>${pollChart(s)}</div>`, teme: themeTable, teren: terrainTable, prljavi: dirtyPast,
  tudjaVlada: (s) => `<h2>Vlada</h2>${rivalsCard(s)}${countryCard(s)}`, vodstvo: leadershipCard, rad: ownWork, ciljeviOporbe: oppositionGoals,
};
export const pageNames = Object.keys(PAGES);
export const statusPage = (id, s, ui) => PAGES[id](s, ui);
export const statusPages = (s, ui, kat) => (D.kategorije.kategorije[kat].stranice[s.faza] || []).map((id) => PAGES[id](s, ui)).join('');
