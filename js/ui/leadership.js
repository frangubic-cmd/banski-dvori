// Delegates behind the leader and the rival, and the result of the party vote.
import { D } from '../engine/data.js';
import { jobTitle, party } from '../engine/text.js';
import { button, chips, esc, footer, person, successors } from './parts.js';

const bar = (s, mine) => `<div class="delegati" role="img" aria-label="Uz vas ${mine}, uz suparnika ${1000 - mine} od 1000 delegata"><i style="width:${mine / 10}%;background:${party(s).boja}"></i><u></u></div>`;
export function delegates(s) {
  const p = party(s);
  const next = 12 - s.vlada.tromjesecje;
  return `<h2>Vodstvo stranke</h2><div class="kartica">${person(p.rival, '<small class="oznaka">Suparnik u stranci</small>', jobTitle(s, p.rival))}<div class="dva-broja"><span>Uz vas <b>${1000 - s.delegati}</b></span><span>Uz suparnika <b class="${s.delegati >= 450 ? 'minus' : ''}">${s.delegati}</b></span></div>${bar(s, 1000 - s.delegati)}<small>${next > 0 ? `Redovni izbori za ${next} ${next % 10 === 1 && next !== 11 ? 'tromjesečje' : 'tromjesečja'}. ` : next === 0 ? 'Izbori su u ovom tromjesečju. ' : 'Redovni izbori sljedeći su put u idućem mandatu. '}Suparnik ih može izazvati i ranije ako skupi ${D.vodstvo_pravila.rani} delegata. Potpora mu raste kad padaju Javnost i jedinstvo.</small></div>`;
}
export function partyVote(s) {
  const e = s.ekran;
  return `<div class="list"><p class="rubrika">Izbori za vodstvo stranke</p><h1>${e.pobjeda ? 'Dvorana je ostala vaša' : 'Dvorana je promijenila stranu'}</h1><p>${e.pobjeda ? (e.protiv < 300 ? 'Rezultat je bio jasan prije nego što su zatvorene kutije.' : 'Bilo je tijesno, ali dovoljno. Suparnik čestita i ne sjeda.') : 'Delegati su glasali za promjenu. Ključevi se predaju večeras.'}</p>
  <div class="kartica">${person(party(s).lider, `<b class="veliki-broj">${e.za}</b>`)}${bar(s, e.za)}${person(e.rival, `<b class="veliki-broj">${e.protiv}</b>`)}</div>${chips(e.promjene)}${e.odlazi ? `<p class="obavijest">${esc(D.lik[e.rival].ime)} napušta stranku. Novi suparnik: ${esc(D.lik[party(s).rival].ime)}.</p>` : ''}${successors(e.novi)}</div>${footer(button(e.pobjeda ? 'Dalje' : 'Kraj', 'nastaviKorak'))}`;
}
