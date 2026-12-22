// Chronicle of the game and the achievements collected on this device.
import { D } from '../engine/data.js';
import { button, esc, footer } from './parts.js';
import { achievements } from '../save.js';

const NAMES = { izbori: 'Izbori', koalicija: 'Vlada', sabor: 'Sabor', reforma: 'Reforma', afera: 'Afera', europa: 'Europa', svijet: 'Svijet', odluka: 'Odluka', stranka: 'Stranka', zakon: 'Zakon', kraj: 'Kraj' };
export function chronicleList(state, filter = '') {
  const list = state.kronika.filter((x) => !filter || (filter === 'vazno' ? !['odluka', 'svijet'].includes(x.vrsta) : x.vrsta === filter));
  if (!list.length) return '<p>Prve stranice još su prazne.</p>';
  const groups = [];
  for (const x of [...list].reverse()) (groups.at(-1)?.kad === x.kad ? groups.at(-1) : (groups.push({ kad: x.kad, s: [] }), groups.at(-1))).s.push(x);
  return groups.map((g) => `<section class="kron"><h3>${esc(g.kad[0].toUpperCase() + g.kad.slice(1))}</h3>${g.s.map((x) => `<p><b class="vrsta-${x.vrsta}">${NAMES[x.vrsta] || ''}</b>${esc(x.tekst)}</p>`).join('')}</section>`).join('');
}
export function chronicle(state, ui) {
  const tab = (id, name) => `<button type="button" class="${(ui.filtar || '') === id ? 'on' : ''}" aria-pressed="${(ui.filtar || '') === id}" data-a="filtar" data-v="${id}">${name}</button>`;
  return `<div class="list"><div class="naslov"><h1>Kronika</h1><p>Sve što se dogodilo, od najnovijeg prema starijem.</p></div><div class="segment">${tab('', 'Sve')}${tab('vazno', 'Važno')}${tab('izbori', 'Izbori')}</div>${chronicleList(state, ui.filtar)}</div>${footer(button('Natrag', 'natrag'))}`;
}
export function achievementList() {
  const mine = achievements();
  const got = D.postignuca.filter((p) => mine[p.id]);
  const row = (p) => `<div class="postignuce ${mine[p.id] ? 'ima' : ''}"><i aria-hidden="true">${mine[p.id] ? '★' : '☆'}</i><div><strong>${esc(p.naziv)}</strong><small>${esc(p.opis)}</small>${mine[p.id] ? `<small class="plus">Osvojeno ${new Date(mine[p.id]).toLocaleDateString('hr-HR')}</small>` : ''}</div></div>`;
  return `<div class="list"><div class="naslov"><h1>Postignuća</h1><p>${got.length} od ${D.postignuca.length}. Čuvaju se na ovom uređaju, za sve partije zajedno.</p></div><div class="kartica">${got.map(row).join('')}${D.postignuca.filter((p) => !mine[p.id]).map(row).join('')}</div></div>${footer(button('Natrag', 'natrag'))}`;
}
