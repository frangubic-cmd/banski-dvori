// The opposition leader in the government overview and in the quarterly report.
import { D } from '../engine/data.js';
import { hint } from '../engine/opponent.js';
import { opponentLeader } from '../engine/text.js';
import { chips, esc, person } from './parts.js';

export function opponentCard(s) {
  const o = s.suprotna;
  const h = hint(s);
  const word = o.snaga >= 70 ? 'velika' : o.snaga >= 40 ? 'srednja' : 'mala';
  return `<h2>Protivnik</h2><div class="kartica">${person(opponentLeader(s), '<small class="oznaka">Vodi oporbu</small>')}<div class="interes snaga"><i><u style="width:${o.snaga}%"></u></i><small>Snaga za nove poteze: ${word}</small></div><p>${h ? `<b>Šuška se:</b> ${esc(h)}` : 'Zasad je tiho. Ne predugo.'}</p>${o.pamti.length ? `<details><summary>Što oporba pamti: ${o.pamti.length}</summary><ul>${o.pamti.map((m) => `<li>${esc(m.tekst[0].toUpperCase() + m.tekst.slice(1))}</li>`).join('')}</ul></details>` : ''}</div>`;
}
export const opponentNews = (list) => (list?.length ? `<div class="kartica"><strong>Iz oporbe</strong>${list.map((x) => `<p>${x.najava ? '<b>Šuška se:</b> ' : ''}${esc(x.tekst)}</p>${chips(x.promjene)}`).join('')}</div>` : '');
