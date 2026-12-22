// Goals of the term: choosing, following and the final judgement.
import { D } from '../engine/data.js';
import { goalName, goalText, progress, reward } from '../engine/goals.js';
import { button, esc, footer, signed } from './parts.js';

const LEVEL = { 1: 'Lakši', 2: 'Srednji', 3: 'Težak' };
const dots = (n) => `<span class="letvica" aria-label="${LEVEL[n]} cilj">${'●'.repeat(n)}${'○'.repeat(3 - n)} ${LEVEL[n]}</span>`;
export function chooseGoals(s, ui) {
  const max = D.ciljevi.pravila.bira;
  const n = ui.ciljevi.length;
  return `<div class="list"><div class="naslov"><h1>Ciljevi mandata</h1><p>Odaberi ${max} cilja. Na kraju mandata birači ih čitaju redom. Teži cilj vrijedi više.</p></div>
  ${s.ekran.ponuda.map((g) => { const on = ui.ciljevi.includes(g.id); const r = reward(g); return `<button type="button" class="kartica izbor ${on ? 'on' : ''}" aria-pressed="${on}" data-a="cilj" data-v="${g.id}" ${!on && n >= max ? 'disabled' : ''}>${dots(g.tezina)}<strong>${esc(goalName(g))}</strong><p>${esc(goalText(g))}</p><small>${esc(progress(s, g).tekst)}</small><small>Ispunjen: ${r.bodovi} bodova i kampanja ${signed(r.kampanja.da)}. Neispunjen: kampanja ${signed(r.kampanja.ne)}.</small></button>`; }).join('')}</div>${footer(button(n < max ? `Odabrano ${n} od ${max}` : 'Potvrdi ciljeve', 'potvrdiCiljeve', '', 'glavni', n < max))}`;
}
const state = (g) => (g.postignuto ? (g.cuva ? 'Drži se' : 'Na cilju') : g.propalo ? 'Propalo' : 'U tijeku');
const row = (g) => `<div class="stavka"><span>${esc(g.naziv)}<small>${esc(g.tekst)}</small></span><b class="${g.postignuto ? 'plus' : g.propalo ? 'minus' : ''}">${state(g)}</b></div>`;
export const goalRows = (list) => list.map(row).join('');
export function goalCard(s) {
  const c = s.ciljevi;
  if (c.mandat !== s.mandat || !c.sada.length) return '';
  return `<h2>Ciljevi mandata</h2><div class="kartica">${goalRows(c.sada.map((g) => ({ naziv: goalName(g), ...progress(s, g) })))}</div>`;
}
export function judgement(s) {
  const e = s.ekran;
  const n = e.popis.filter((g) => g.postignuto).length;
  return `<div class="list"><p class="rubrika">Kraj ${e.mandat}. mandata</p><div class="naslov"><h1>${['Popis je ostao prazan', 'Jedan cilj, i to je nešto', 'Dva cilja od tri', 'Sve je precrtano'][n]}</h1><p>Birači su dobili popis s početka mandata i olovku.</p></div>
  <div class="kartica">${e.popis.map((g) => `<div class="stavka"><span>${esc(g.naziv)}<small>${esc(g.tekst)}</small></span><b class="${g.postignuto ? 'plus' : 'minus'}">${g.postignuto ? `Ispunjeno, +${g.bodovi}` : 'Nije ispunjeno'}</b></div>`).join('')}</div>
  <p class="obavijest">Polazište nove kampanje: <b>${signed(e.bonus)}</b>. Osvojeni bodovi: <b>${e.bodovi}</b>.</p></div>${footer(button('U novu kampanju', 'uPripremu'))}`;
}
