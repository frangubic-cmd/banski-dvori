// The hub: news, categories, the open category and the way to the next period.
import { D } from '../engine/data.js';
import { describe, nextItem, ready, required } from '../engine/inbox.js';
import { canEnd } from '../engine/game.js';
import { quarterName } from '../engine/government.js';
import { timeline } from '../engine/timeline.js';
import { newsList, quarterBody, unanswered, weekBody } from './screens.js';
import { quarterBody as oppositionBody } from './opposition.js';
import { themePanel, terrainPanel } from './campaign.js';
import { statusPages } from './status.js';
import { growsWorse, price } from '../engine/neglect.js';
import { allMoves, cost, meter, moves, movesLeft } from './actions.js';
import { can, carried } from '../engine/energy.js';
import { icon } from './icons.js';
import { button, chips, esc, portrait } from './parts.js';

const K = () => D.kategorije;
const ALL = 'potezi'; // the list of every own move, opened from the energy meter
export const topics = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'tema' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'teme' : 'tema'}`;
// Items that are worked on inside the category itself, without a screen of their own.
const PANELS = { tema: themePanel, teren: terrainPanel };
export const isPanel = (item) => item.vrsta in PANELS;

const SHORT = { proljeće: 'Proljeće', ljeto: 'Ljeto', jesen: 'Jesen', zima: 'Zima' };
export function timelineStrip(s) {
  const cell = (x) => {
    const [name, year = ''] = SHORT[x.naziv.split(' ')[0]] ? [SHORT[x.naziv.split(' ')[0]], x.naziv.split(' ')[1]] : [x.naziv];
    return `<li class="${x.sada ? 'sada' : ''}" ${x.sada ? 'aria-current="date"' : ''}><b>${esc(name)}${year ? ` <small>${esc(year)}</small>` : ''}</b>${x.oznake.map((o) => `<span class="znak z-${o.vrsta}">${icon(o.vrsta)}${esc(o.naziv)}</span>`).join('') || '<span class="znak prazan">·</span>'}</li>`;
  };
  return `<ol class="vrpca" tabindex="0" aria-label="Što dolazi">${timeline(s).map(cell).join('')}</ol>`;
}

const HINT = `<div class="kartica savjet"><strong>Ovo je vaš radni stol</strong><p>Gore je vrpca: što dolazi. Ispod nje je stanje, a zatim područja. Crvena brojka znači da vas ondje nešto čeka. “Dalje” se otključa kad je obavezno riješeno. Ostalo možete preskočiti, ali svaka tema ima rok i cijenu šutnje. Neobavezne teme i vlastiti potezi troše energiju: dodirni mjerač iznad gumba “Dalje” i vidjet ćeš sve moguće poteze.</p>${button('Razumijem', 'savjetProcitan', '', 'maleni')}</div>`;

// The overview of the period behind us.
function news(s) {
  const n = s.novosti;
  if (!n) return '';
  const title = n.vrsta === 'tjedan' ? `Kraj ${s.tjedan - 1}. tjedna` : n.vrsta === 'pocetak' ? 'Ranije odluke' : `Kraj razdoblja: ${quarterName(s, Math.max(1, s.vlada.tromjesecje - 1))}`;
  if (n.procitano) return `<button type="button" class="kartica novosti-red" data-a="novosti">${icon('mediji')}<span>Novosti<small>${esc(title)}</small></span><b>Otvori</b></button>`;
  const body = { tjedan: weekBody, tromjesecje: quarterBody, tromjesecjeOporbe: oppositionBody }[n.vrsta]?.(s, n, true) || newsList(s, n.vijesti);
  return `<section class="novosti"><header>${icon('mediji')}<h2>Novosti</h2><small>${esc(title)}</small></header>${unanswered(s, n.zanemareno)}${body}${button('Zatvori novosti', 'novosti', '', 'sporedni')}</section>`;
}

export function tiles(s, at) {
  return `<div class="plocice">${K().faze[s.faza].map((id) => {
    const c = K().kategorije[id];
    const open = s.inbox.filter((x) => x.kategorija === id);
    const must = open.filter((x) => x.obavezno).length;
    return `<button type="button" class="plocica-kat ${open.length ? '' : 'mirna'} ${at === id ? 'on' : ''}" data-a="kategorija" data-v="${id}" aria-label="${esc(c.naziv)}, ${open.length ? topics(open.length) : 'nema otvorenih tema'}">${icon(c.ikona)}<strong>${esc(c.naziv)}</strong><small>${esc(c.opis)}</small>${open.length ? `<b class="znacka ${must ? 'mora' : ''}">${open.length}</b>` : movesLeft(s, id) ? '<b class="znacka moze" title="Ima mogućih poteza">⚡</b>' : ''}</button>`;
  }).join('')}</div>`;
}

export const deadline = (s, x) => `još ${x.rok} ${s.faza === 'kampanja' ? (x.rok === 1 ? 'tjedan' : 'tjedna') : x.rok === 1 ? 'tromjesečje' : 'tromjesečja'}`;
// What happens when nobody answers.
const silence = (s, x) => {
  const cost = chips(price(s, x));
  return `<small class="sutnja">${cost ? `Bez odgovora: ${cost}` : 'Bez odgovora: bez posljedica'}${growsWorse(x) ? '<b>Može prerasti u veću nevolju.</b>' : ''}</small>`;
};
function card(s, x) {
  const d = describe(s, x);
  const open = ready(s, x);
  const before = open ? null : describe(s, s.inbox.find((y) => y.id === x.nakon));
  const tag = x.obavezno ? '<i class="oznaka-obavezno">obavezno</i>' : `<i class="oznaka-rok">${icon('rok')}${deadline(s, x)}</i>${cost(x.cijena)}`;
  const tired = !can(s, x.cijena);
  const silent = x.obavezno ? '' : silence(s, x);
  if (open && isPanel(x)) return `<section class="kartica ploca"><h2>${esc(d.naslov)} ${tag}</h2><p>${esc(d.uvod)}</p>${silent}${PANELS[x.vrsta](s, s.uiPloca)}</section>`;
  return `<button type="button" class="kartica izbor tema-kartica" data-a="otvori" data-v="${x.id}" ${open && !tired ? '' : 'disabled'}>${d.lik ? portrait(d.lik, 'mali') : `<span class="tema-ikona">${icon(K().kategorije[x.kategorija].ikona)}</span>`}<span><strong>${esc(d.naslov)}</strong><small>${esc(d.uvod)}</small>${before ? `<small class="oznaka">Prvo: ${esc(before.naslov)}</small>` : ''}${tag}${tired ? '<small class="minus">Nema dovoljno energije.</small>' : ''}${silent}</span></button>`;
}
function category(s, ui, id) {
  const c = K().kategorije[id];
  const list = s.inbox.filter((x) => x.kategorija === id);
  const done = s.rijeseno.filter((x) => x.kategorija === id);
  const view = Object.create(s, { uiPloca: { value: ui } });
  return `<div class="kategorija"><header class="kat-naslov">${icon(c.ikona)}<div><h1>${esc(c.naziv)}</h1><small>${esc(c.opis)}</small></div></header>
  ${list.map((x) => card(view, x)).join('')}
  ${moves(s, ui, id)}
  ${done.length ? `<details class="kartica"><summary>Riješeno: ${done.length}</summary>${done.map((x) => `<div class="stavka"><span>${esc(x.naslov)}<small>${esc(x.odgovor)}</small></span></div>`).join('')}</details>` : ''}
  ${statusPages(s, ui, id)}</div>`;
}

export function endButton(s) {
  if (canEnd(s)) return button(`Dalje${s.energija.ima ? `<small>Prenosi se energije: ${carried(s)}</small>` : ''}`, 'zakljuci');
  const list = required(s);
  const where = [...new Set(list.map((x) => K().kategorije[x.kategorija].naziv))];
  return button(`Još ${topics(list.length)}<small>${esc(where.join(' · '))}</small>`, 'zakljuci', '', 'glavni ceka', true);
}
export function hub(s, ui, { kat, savjet }) {
  const at = K().faze[s.faza].includes(kat) || kat === ALL ? kat : null;
  return `<div class="srediste ${at ? 'ima-kat' : ''}"><div class="stupac-novosti">${savjet ? HINT : ''}${news(s)}</div>${tiles(s, at)}${at === ALL ? allMoves(s, ui) : at ? category(s, ui, at) : ''}</div><div class="podnozje">${meter(s, at === ALL)}${at && (!nextItem(s) || s.inbox.some((x) => x.kategorija === at)) ? button('Natrag', 'kategorija', '', 'sporedni uski') : nextItem(s) ? button('Sljedeća tema', 'sljedeca', '', 'sporedni uski') : ''}${endButton(s)}</div>`;
}
