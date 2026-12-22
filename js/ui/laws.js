// Bills: choosing a law, collecting votes and the result of the vote.
import { D, partyInfo } from '../engine/data.js';
import { availableLaws, forecast } from '../engine/laws.js';
import { result } from './screens.js';
import { button, chips, esc, footer, hints, portrait } from './parts.js';

const need = () => D.zakoni.pravila.potrebno;
const later = (z) => z.kasnije.ucinci.bdp || 0;
export function lawList(s) {
  const list = availableLaws(s).map((z) => ({ z, f: forecast(s, z.stav) }));
  return `<div class="list"><div class="naslov"><h1>Novi zakon</h1><p>Jednom na godinu jedan resor može predložiti svoj zakon. Za prolaz treba ${need()} glasova.</p></div>
  ${list.map(({ z, f }) => `<button type="button" class="kartica izbor zakon-izbor" data-a="predloziZakon" data-v="${z.id}">${portrait(s.kabinet[z.resor], 'mali')}<span><small>${esc(D.resori.ministarstva[z.resor])}</small><strong>${esc(z.naziv)}</strong><p>${esc(z.opis)}</p>${hints(z.odmah, later(z))}<small>Glasova za: <b class="${f.za >= need() ? 'plus' : 'minus'}">${f.za}</b>${f.neodlucno ? `, neodlučnih ${f.neodlucno}` : ''}</small></span></button>`).join('')}</div>${footer(button('Ove zime ništa', 'predloziZakon', '', 'sporedni'))}`;
}
const ROLE = { vlastiti: 'vaša stranka', partner: 'partner', potpora: 'pojedinačno', oporba: 'oporba' };
const VOTE = { za: 'za', neodlucno: 'neodlučno', protiv: 'protiv' };
function scale(za, maybe) {
  const w = (n) => `${(n / 151) * 100}%`;
  return `<div class="vaga" role="img" aria-label="Za ${za}, neodlučno ${maybe}, potrebno ${need()}"><i class="za" style="width:${w(za)}"></i><i class="mozda" style="width:${w(maybe)}"></i><u style="left:${w(need())}"></u></div>`;
}
export function law(s, ui) {
  const z = s.zakon;
  const r = D.zakoni.pravila;
  const chosen = ui.ustupci || [];
  const f = forecast(s, z.stav, chosen);
  const sure = f.za >= need();
  const names = (ids) => ids.map((id) => partyInfo(id).naziv).join(', ');
  return `<div class="list"><p class="rubrika">${z.kljucni ? 'Reforma u Saboru' : 'Zakon u Saboru'}</p><div class="naslov"><h1>${esc(z.naziv)}</h1><p>${esc(z.opis)}</p></div>
  <div class="kartica"><div class="dva-broja"><span>Za <b class="${sure ? 'plus' : 'minus'}">${f.za}</b></span><span>Neodlučno <b>${f.neodlucno}</b></span><span>Protiv <b>${f.protiv}</b></span></div>${scale(f.za, f.neodlucno)}<small>Potrebno je ${need()}. ${sure ? 'Prolaz je siguran, osim ako netko promijeni mišljenje u hodniku.' : f.za + f.neodlucno >= need() ? 'Odlučuju neodlučni.' : 'Ovako zakon ne prolazi.'}</small>
  ${s.suprotna.opstrukcija ? '<p class="minus">Oporba je najavila opstrukciju, pa je njezinih glasova manje.</p>' : ''}<details><summary>Tko kako glasa</summary>${f.redovi.map((g) => `<div class="stavka"><span>${esc(g.naziv)}<small>${ROLE[g.uloga]}${g.protiv ? `, protiv ili odsutno: ${g.protiv}` : ''}</small></span><b class="${g.glas === 'za' ? 'plus' : g.glas === 'protiv' ? 'minus' : ''}">${g.mandati} ${VOTE[g.glas]}</b></div>`).join('')}</details></div>
  <h2>Ustupci</h2><p>Najviše ${r.najviseUstupaka}. Svaki donosi glasove i nešto košta.</p>
  ${Object.entries(r.ustupci).map(([k, u]) => { const on = chosen.includes(k); const who = f.ciljevi[k]; return `<button type="button" class="kartica izbor ${on ? 'on' : ''}" aria-pressed="${on}" data-a="ustupak" data-v="${k}" ${!on && (!who.length || chosen.length >= r.najviseUstupaka) ? 'disabled' : ''}><strong>${esc(u.naziv)}</strong><small>${who.length ? `Za: ${esc(u.cilj === 'svi' ? 'sve klubove' : names(who))}` : 'Trenutačno nema komu'}</small><p>${esc(u.opis)}</p>${chips(u.cijena)}</button>`; }).join('')}
  ${z.kljucni ? '<p class="obavijest">Ako reforma padne, padaju i Javnost i jedinstvo stranke.</p>' : ''}</div>${footer(button('Povuci', 'povuciZakon', '', 'sporedni') + button('Na glasanje', 'glasajZakon', '', sure ? 'glavni' : 'opasni'))}`;
}
export function lawVote(s) {
  const e = s.ekran;
  return `<div class="list"><p class="rubrika">Glasanje u Saboru</p><h1>${e.proslo ? 'Zakon je izglasan' : 'Zakon je pao'}</h1><p>${esc(e.naziv)}</p>
  <div class="kartica"><p class="velika-brojka">${e.za}<small> za, potrebno ${e.potrebno}</small></p>${scale(e.za, 0)}<details ${e.proslo ? '' : 'open'}><summary>Tko je kako glasao</summary>${e.redovi.map((g) => `<div class="stavka"><span>${esc(g.naziv)}</span><b class="${g.za ? 'plus' : 'minus'}">${g.za ? `${g.za} za` : ''}${g.za && g.protiv ? ', ' : ''}${g.protiv ? `${g.protiv} protiv` : ''}</b></div>`).join('')}</details></div>
  ${Object.keys(e.cijena || {}).length ? `<p>Cijena ustupaka</p>${chips(e.cijena)}` : ''}${e.promjene ? `<p>Oporba plješće, a vaši gledaju u pod.</p>${chips(e.promjene)}` : ''}${e.vraca ? '<p class="obavijest">S Pantovčaka javljaju da zakon neće biti potpisan bez razgovora.</p>' : ''}${e.ishod ? `<h2>Zakon stupa na snagu</h2><div class="ishod">${result(s, e.ishod)}</div>` : ''}</div>${footer(button('Dalje', 'nastaviKorak'))}`;
}
