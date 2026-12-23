// The opposition leader in the government overview and in the quarterly report.
import { D } from '../engine/data.js';
import { hint } from '../engine/opponent.js';
import { opponentLeader } from '../engine/text.js';
import { knows } from '../engine/energy.js';
import { chips, esc, person } from './parts.js';

const MOVES = { slabost: 'napad na najslabije mjesto Vlade', partner: 'udvaranje tvojem partneru', obecanja: 'prozivanje zbog obećanja', opstrukcija: 'opstrukcija u Saboru', nepovjerenje: 'prijedlog o nepovjerenju', program: 'vlastiti program', nista: 'ništa. Barem zasad' };

export function opponentCard(s) {
  const o = s.suprotna;
  const h = hint(s);
  const exact = knows(s, 'protivnik') || knows(s, 'anketa');
  const word = o.snaga >= 70 ? 'velika' : o.snaga >= 40 ? 'srednja' : 'mala';
  return `<h2>Protivnik</h2><div class="kartica">${person(opponentLeader(s), '<small class="oznaka">Vodi oporbu</small>')}${exact ? `<div class="interes snaga"><i><u style="width:${o.snaga}%"></u></i><small>Snaga za nove poteze: ${Math.round(o.snaga)}/100, ${word}</small></div>` : `<p>Snaga za nove poteze: <b>${word}</b></p>`}${o.skriveno ? `<p><b>Naši izvori:</b> za idući put sprema se ${MOVES[o.skriveno]}.</p>` : ''}<p>${h ? `<b>Šuška se:</b> ${esc(h)}` : 'Zasad je tiho. Ne predugo.'}</p>${o.pamti.length ? `<details><summary>Što oporba pamti: ${o.pamti.length}</summary><ul>${o.pamti.map((m) => `<li>${esc(m.tekst[0].toUpperCase() + m.tekst.slice(1))}</li>`).join('')}</ul></details>` : ''}</div>`;
}
export const opponentNews = (list) => (list?.length ? `<div class="kartica"><strong>Iz oporbe</strong>${list.map((x) => `<p>${x.najava ? '<b>Šuška se:</b> ' : ''}${esc(x.tekst)}</p>${chips(x.promjene)}`).join('')}</div>` : '');
