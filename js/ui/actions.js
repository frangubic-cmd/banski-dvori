// "Potezi": the player's own moves in a category, and the energy next to the end of the period.
import { D } from '../engine/data.js';
import * as A from '../engine/actions.js';
import * as X from '../engine/opposition.js';
import { chips, esc, hints, signed } from './parts.js';

const points = (n) => `${n} ${n === 1 ? 'energija' : 'energije'}`;
export const cost = (n) => `<i class="cijena-energije" title="Energija">⚡ ${n}</i>`;
const percent = (x) => `${Math.round(x * 100)} %`;
// Chances of the opposition's moves depend on the state of things.
const odds = (s, id) => ({ ministar: () => `Izgledi: ${percent(X.attackChance(s))}.`, zakon: () => `Izgledi: ${percent(X.lawChance(s))}.`, sjena: () => `Složeno ${s.oporba.sjena} od 4.`, program: () => `Napisano ${s.oporba.program} od 4.`,
  nepovjerenje: () => { const o = X.noConfidenceOdds(s); return `Sigurnih ruku: ${o.ruke} od 76. Izgledi: ${percent(o.sansa)}.`; } }[id]?.() || '');

const LABEL = { partner: 'Koji partner?', partnerVlade: 'Kome se javljaš?', resor: 'Koje ministarstvo?', tema: 'Koja tema?', zupanija: 'Koja županija?', jedinica: 'Koja jedinica?' };
function card(s, a, open) {
  const why = A.blocked(s, a.id);
  const own = a.oporbeni ? X.move(a.oporbeni) : a;
  const effects = A.effectsOf(s, a);
  const dirty = a.prljavo ? D.teme.prljaviPotezi.find((x) => x.id === a.prljavo).cijena : '';
  const extra = [a.oporbeni ? odds(s, a.oporbeni) : a.rizik ? `Rizik: ${percent(a.rizik)}.` : '', a.hladenje > 1 ? `Opet za ${a.hladenje} ${s.faza === 'kampanja' ? 'tjedna' : 'tromjesečja'}.` : '', dirty].filter(Boolean).join(' ');
  // One tap goes to the offered target; the list is there for any other. A new minister is always chosen from the list.
  const pickOnly = a.ekran === 'kabinet';
  const list = why ? null : A.targets(s, pickOnly ? { meta: 'resor' } : a);
  const first = why || pickOnly || !a.meta ? null : A.suggested(s, a);
  const others = first ? list.length > 1 : pickOnly && !why;
  return `<div class="potez ${open ? 'on' : ''}"><button type="button" class="kartica izbor potez-kartica" data-a="akcija" data-v="${a.id}${first ? `:${first[0]}` : ''}" ${pickOnly ? `aria-expanded="${Boolean(open)}"` : ''} ${why ? 'disabled' : ''}><strong>${esc(own.naziv)}</strong>${cost(a.cijena)}<p>${esc(own.opis)}</p>${Object.keys(effects).length ? hints(effects, a.kasnije?.ucinci.bdp) : ''}<small>${esc(why || extra)}</small>${first ? `<span class="cilj-poteza">→ ${esc(first[1])}</span>` : ''}</button>${first && others ? `<button type="button" class="drugi-cilj" data-a="ciljevi" data-v="${a.id}" aria-expanded="${Boolean(open)}">${LABEL[a.meta]} Odaberi drugo</button>` : ''}${open && others ? `<div class="mete">${list.map(([k, name]) => `<button type="button" data-a="akcija" data-v="${a.id}:${k}">${esc(name)}</button>`).join('')}</div>` : ''}</div>`;
}
const done = (x) => `<div class="kartica ucinjeno"><p class="rubrika ${x.uspjeh ? '' : 'minus'}">${esc(x.naziv)}${x.cilj ? ` · ${esc(x.cilj)}` : ''}${x.uspjeh ? '' : ' · nije uspjelo'}</p><p>${esc(x.tekst)}</p>${chips(x.promjene)}</div>`;
const free = (s) => (a) => !A.blocked(s, a.id);
const unavailable = (s, list, open) => (list.length ? `<details class="kartica" ${open ? 'open' : ''}><summary>Zasad nije moguće: ${list.length}</summary>${list.map((a) => card(s, a, false)).join('')}</details>` : '');
const made = (s, kat) => s.energija.ucinjeno.filter((x) => !kat || x.kategorija === kat).map(done).reverse().join('');
export function moves(s, ui, kat) {
  const list = A.actionsOf(s, kat);
  if (!list.length) return '';
  const can = list.filter(free(s));
  return `<section class="potezi"><h2>Potezi</h2>${made(s, kat)}${can.map((a) => card(s, a, ui.akcija === a.id)).join('')}${unavailable(s, list.filter((a) => !can.includes(a)), !can.length)}</section>`;
}
// Every move that can be made now, by category, with the source of energy on top.
export function allMoves(s, ui) {
  const e = s.energija;
  const can = A.actionsOf(s).filter(free(s));
  return `<div class="kategorija"><header class="kat-naslov"><div><h1>Vlastiti potezi</h1><small>Energija: ${e.ima}</small></div></header>
  <div class="kartica energija-opis">${e.prihod.map(([k, n], i) => `<span>${esc(k)} <b>${i ? signed(n) : n}</b></span>`).join('')}<small>Obavezne teme su besplatne, ostale stoje ${D.akcije.energija.tema}, a potezi od 1 do 3. U sljedeće razdoblje prenosi se najviše ${D.akcije.energija.prenosi}.</small></div>
  ${made(s)}${D.kategorije.faze[s.faza].map((kat) => { const list = can.filter((a) => a.kategorija[s.faza] === kat); return list.length ? `<section class="potezi"><h2>${esc(D.kategorije.kategorije[kat].naziv)}</h2>${list.map((a) => card(s, a, ui.akcija === a.id)).join('')}</section>` : ''; }).join('')}
  ${unavailable(s, A.actionsOf(s).filter((a) => !can.includes(a)), false)}</div>`;
}
export const movesLeft = (s, kat) => A.actionsOf(s, kat).some(free(s));

// The meter next to the end of the period: what is left. A tap opens the list of moves.
export function meter(s, on) {
  const e = s.energija;
  const max = Math.max(e.ima, e.prihod.reduce((t, [, n]) => t + n, 0));
  return `<button type="button" class="energija" data-a="kategorija" data-v="${on ? '' : 'potezi'}" aria-label="Energija: ${points(e.ima)}. Vlastiti potezi"><span>Energija</span><b>${'●'.repeat(e.ima)}<i>${'●'.repeat(Math.max(0, max - e.ima))}</i></b><strong>${on ? 'Zatvori' : 'Potezi ›'}</strong></button>`;
}
