// Panels of a campaign week: theme, terrain, shortcuts. Rules are in js/engine/campaign.js.
import { D } from '../engine/data.js';
import * as C from '../engine/campaign.js';
import { button, esc, num, person, signed } from './parts.js';

export function themePanel(s, ui) {
  const sorted = [...D.teme.teme].sort((a, b) => C.themeGain(s, b.id) - C.themeGain(s, a.id));
  return `<div class="mreza">${sorted.map((t) => `<button type="button" class="kartica izbor ${ui.tema === t.id ? 'on' : ''}" aria-pressed="${ui.tema === t.id}" data-a="tema" data-v="${t.id}"><strong>${esc(t.naziv)}</strong>${s.teme.includes(t.id) ? '<small class="oznaka">Glavna tema</small>' : ''}<small>Rejting ${signed(C.themeGain(s, t.id))}</small></button>`).join('')}</div>${button(ui.tema ? `Potvrdi: ${esc(D.tema[ui.tema].naziv)}` : 'Odaberi temu', 'potvrdiTemu', '', 'glavni razmak', !ui.tema)}`;
}
export function terrainPanel(s, ui) {
  const { plan } = ui;
  const visits = plan.reduce((a, x) => a + x.posjet, 0);
  const money = plan.reduce((a, x) => a + x.novac, 0);
  const max = Math.floor(s.budzet / C.MONEY_STEP);
  return `<div class="karta">${D.jedinice.map((j, i) => `<button type="button" class="polje ${ui.jedinica === i ? 'on' : ''} ${plan[i].posjet ? 'posjet' : ''}" style="grid-row:${j.red};grid-column:${j.stupac}" data-a="jedinica" data-v="${i}" aria-label="${esc(j.naziv)}"><b>${j.broj}</b><small>${esc(j.kratko)}</small><i>${plan[i].posjet ? '★' : ''}${'€'.repeat(plan[i].novac)}</i></button>`).join('')}</div>
  <div class="kartica teren-ploca"><strong>${esc(D.jedinice[ui.jedinica].naziv)}</strong><small>Dosad: ${s.teren[ui.jedinica].posjeti} dolazaka, ${s.teren[ui.jedinica].novac * C.MONEY_STEP} iz budžeta</small>
  <div class="dvoje">${button(plan[ui.jedinica].posjet ? 'Otkaži dolazak' : 'Pošalji lidera', 'posjet', ui.jedinica, 'maleni', !plan[ui.jedinica].posjet && visits >= C.VISITS)}<div class="brojac">${button('−', 'novacMinus', ui.jedinica, 'okrugli', !plan[ui.jedinica].novac)}<span>€ ${plan[ui.jedinica].novac * C.MONEY_STEP}</span>${button('+', 'novacPlus', ui.jedinica, 'okrugli', plan[ui.jedinica].novac >= 3 || money >= max)}</div></div></div>
  <p class="sazetak">Dolasci <b>${visits}/${C.VISITS}</b> · Trošak <b>${money * C.MONEY_STEP}</b> od <b>${num(s.budzet)}</b></p>${button('Potvrdi plan', 'potvrdiTeren')}`;
}
export function dirtyPanel(s) {
  return `<div class="kartica">${person('vedran-skok')}<p>“Nitko neće doznati. Gotovo nikad ne doznaju.” Rizik raste sa svakim novim potezom.</p></div>
  ${D.teme.prljaviPotezi.map((m) => { const why = C.dirtyBlocked(s, m.id); return `<button type="button" class="kartica izbor prljavi-potez" data-a="potez" data-v="${m.id}" ${why ? 'disabled' : ''}><strong>${esc(m.naziv)}</strong><small>${esc(m.opis)}</small><small class="minus">${esc(why || m.cijena)}</small></button>`; }).join('')}
  ${s.prljavo.length ? `<p class="mali-tekst">Dosad obavljeno: ${s.prljavo.map((m) => `${esc(D.teme.prljaviPotezi.find((x) => x.id === m.id).naziv.toLowerCase())}${m.otkriveno ? ' (otkriveno)' : ''}`).join(', ')}.</p>` : ''}`;
}
export function themeTable(s) {
  return `<h2>Vaše tri glavne teme</h2><div class="kartica">${s.teme.map((id) => `<div class="stavka"><span>${esc(D.tema[id].naziv)}<small>“${esc(D.tema[id].obecanje)}”</small></span></div>`).join('')}</div>${s.tjedneTeme.length ? `<h2>Teme po tjednima</h2><div class="kartica">${s.tjedneTeme.map((id, i) => `<div class="stavka"><span>${i + 1}. tjedan</span><b>${esc(D.tema[id].naziv)}</b></div>`).join('')}</div>` : ''}`;
}
export function terrainTable(s) {
  return `<h2>Dosad na terenu</h2><div class="kartica">${D.jedinice.map((j, i) => `<div class="stavka"><span>${j.broj}. ${esc(j.naziv)}</span><b>${s.teren[i].posjeti ? `${'★'.repeat(s.teren[i].posjeti)}` : '–'}${s.teren[i].novac ? ` € ${s.teren[i].novac * C.MONEY_STEP}` : ''}</b></div>`).join('')}</div>`;
}
