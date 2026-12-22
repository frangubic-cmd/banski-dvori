// Map of Croatia: by county or by electoral district. Four districts share the city of
// Zagreb, so the city is also drawn enlarged in the free space south of Slavonia.
import { D, partyInfo } from '../engine/data.js';
import { regionalSupport } from '../engine/government.js';
import { esc } from './parts.js';

const EMPTY = '#d9ceb4';
const ZAGREB = [[1, 'M236 178V146A32 32 0 0 0 204 178Z', 221, 168], [2, 'M236 178H268A32 32 0 0 0 236 146Z', 251, 168], [7, 'M236 178H204A32 32 0 0 0 236 210Z', 221, 196], [6, 'M236 178V210A32 32 0 0 0 268 178Z', 251, 196]];
const label = (x, y, text, dark) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" class="${dark ? 'na-tamnom' : ''}">${text}</text>`;
const frame = (name, inner) => { const m = D.karta; return `<svg class="hrvatska" viewBox="0 0 ${m.sirina} ${m.visina}" role="img" aria-label="${esc(name)}">${inner}</svg>`; };

// value(code) returns { boja, opis } for a county.
export function countyMap(name, value) {
  const all = Object.entries(D.karta.zupanije);
  return frame(name, all.map(([kod, z]) => { const v = value(kod); return `<path d="${z.d}" fill="${v.boja}" stroke="#fffaf0" stroke-width="1"><title>${esc(v.opis)}</title></path>`; }).join(''));
}
// value(number) returns { boja, opis, broj, tamno } or null while there is no result.
export function districtMap(name, value) {
  const m = D.karta;
  const v = (n) => value(n) || { boja: EMPTY, opis: `${n}. jedinica`, broj: n };
  const land = Object.values(m.zupanije).map((z) => { const x = v(z.jedinica); return `<path d="${z.d}" fill="${x.boja}" stroke="${x.boja}" stroke-width=".7"><title>${esc(x.opis)}</title></path>`; }).join('');
  const labels = Object.entries(m.jedinice).filter(([n]) => ![2, 6, 7].includes(Number(n))).map(([n, [x, y]]) => label(x, y, v(Number(n)).broj, v(Number(n)).tamno)).join('');
  const city = `<path d="M152 66L212 157" stroke="#6b6250" stroke-dasharray="2 3" fill="none"/>${ZAGREB.map(([n, d, x, y]) => `<path d="${d}" fill="${v(n).boja}" stroke="#fffaf0" stroke-width="1.5"><title>${esc(v(n).opis)}</title></path>${label(x, y, v(n).broj, v(n).tamno)}`).join('')}<text x="236" y="222" text-anchor="middle" class="mali">Zagreb i okolica</text>`;
  return frame(name, `${land}<path d="${m.granice}" fill="none" stroke="#fffaf0" stroke-width="1.6"/>${labels}${city}`);
}

const LIGHT = ['MOST'];
// Winner of every counted district on election night.
export function nightMap(counted) {
  return districtMap('Pobjednici po izbornim jedinicama', (n) => {
    const d = counted[n - 1];
    if (!d) return null;
    const [id, seats] = Object.entries(d).sort((a, b) => b[1] - a[1])[0];
    return { boja: partyInfo(id).boja, opis: `${D.jedinice[n - 1].naziv}: ${partyInfo(id).naziv} ${seats} od 14`, broj: seats, tamno: !LIGHT.includes(id) };
  });
}

const STEPS = [[30, '#dbe6f2', 'ispod 30'], [40, '#b3cbe5', '30–39'], [50, '#7fa6d1', '40–49'], [60, '#4377af', '50–59'], [101, '#1d4a80', '60 i više']];
export function supportMap(state) {
  const r = regionalSupport(state);
  const step = (x) => STEPS.findIndex(([max]) => x < max);
  return `<div class="kartica">${districtMap('Potpora Vladi po regijama', (n) => { const x = r[n - 1]; return { boja: STEPS[step(x)][1], opis: `${D.jedinice[n - 1].naziv}: potpora ${x}`, broj: x, tamno: step(x) > 2 }; })}<div class="legenda">${STEPS.map(([, boja, t]) => `<span><i style="background:${boja}"></i>${t}</span>`).join('')}</div><details><summary>Popis po jedinicama</summary>${D.jedinice.map((j, i) => `<div class="stavka"><span>${j.broj}. ${esc(j.naziv)}</span><b>${r[i]}</b></div>`).join('')}</details></div>`;
}
