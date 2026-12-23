// Choosing ministers, when the government is formed and at every reshuffle.
import { D, partyInfo } from '../engine/data.js';
import { eligible, traits } from '../engine/cabinet.js';
import { jobTitle, party } from '../engine/text.js';
import { button, esc, footer, person, portrait } from './parts.js';

const RISK = { nizak: 'plus', srednji: '', visok: 'minus' };
export function traitLine(s, id, resor) {
  const t = traits(s, id, resor);
  return `<div class="osobine"><span>Sposobnost <b>${t.sposobnost}/5</b></span><span>Odanost <b>${t.odanost}/5</b></span><span>Rizik u resoru <b class="${RISK[t.rizik]}">${t.rizik}</b></span></div>`;
}
export const candidateCard = (s, id, resor, action, extra = '', on = false) => `<button type="button" class="kartica izbor ${on ? 'on' : ''}" data-a="${action}" data-v="${id}">${person(id, extra, D.lik[id].stranka === 'Nestranački' ? `Nestranački stručnjak · ${D.lik[id].funkcija}` : (s.smijenjeni || []).includes(id) ? 'Ranije u Vladi' : jobTitle(s, id))}${traitLine(s, id, resor)}</button>`;

// The player's party first, then the allied party, outside experts last. The best of each group.
const OUT = 'Nestranački';
export function candidateGroups(s, ids, card) {
  const own = D.lik[party(s).lider].stranka;
  const names = [...new Set(ids.map((id) => D.lik[id].stranka))].sort((a, b) => (b === own) - (a === own) || (a === OUT) - (b === OUT));
  return names.map((n) => `<h2>${n === OUT ? 'Nestranački stručnjaci' : `Iz stranke: ${esc(n)}`}</h2>${ids.filter((id) => D.lik[id].stranka === n).slice(0, n === own ? 15 : n === OUT ? 5 : 8).map(card).join('')}`).join('');
}

export function forming(s, ui) {
  const from = s.ekran.gov.fromPartners;
  const names = D.resori.ministarstva;
  if (ui.biraj) {
    const r = ui.biraj;
    const list = eligible(s, r, from[r]);
    const at = (id) => { const o = Object.keys(ui.kabinet).find((x) => ui.kabinet[x] === id); return o && o !== r ? `<small class="oznaka">Sada: ${esc(names[o])}. Zamijenit će se.</small>` : ''; };
    return `<div class="list"><div class="naslov"><h1>${esc(names[r])}</h1><p>${from[r] ? `Resor je obećan partneru: ${esc(partyInfo(from[r]).naziv)}.` : 'Tko preuzima resor?'}</p></div>${candidateGroups(s, list, (id) => candidateCard(s, id, r, 'ministar', at(id), ui.kabinet[r] === id))}</div>${footer(button('Natrag', 'birajResor', '', 'sporedni'))}`;
  }
  return `<div class="list"><p class="rubrika">Nova vlada</p><div class="naslov"><h1>Tko sjeda za stol?</h1><p>Sposobni ministri izvlače više iz dobrih odluka. Odani čuvaju mir u stranci. Dodirni resor za promjenu.</p></div>
  ${Object.keys(names).map((r) => `<button type="button" class="kartica resor-izbor" data-a="birajResor" data-v="${r}">${portrait(ui.kabinet[r], 'mali')}<span><small>${esc(names[r])}${from[r] ? ` · <b class="oznaka">${esc(partyInfo(from[r]).naziv)}</b>` : ''}</small><strong>${esc(D.lik[ui.kabinet[r]].ime)}</strong>${traitLine(s, ui.kabinet[r], r)}</span></button>`).join('')}</div>${footer(button('Predstavi vladu', 'potvrdiVladu'))}`;
}
