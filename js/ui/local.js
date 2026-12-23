// Local power: the campaign plan, results of local elections and the browser of all units.
import { D, partyInfo } from '../engine/data.js';
import { camp, council, councilTitle, count, countyIndex, headOf, headTitle, holdings, kindName, ofCamp, seatsOf, strength } from '../engine/local.js';
import { party } from '../engine/text.js';
import { countyMap } from './map.js';
import { button, chips, esc, footer, num } from './parts.js';

const MORE = { NEZ: ['Nezavisne liste', '#8c8c8c'], OSTALI: ['Ostale stranke', '#b3aa93'], HNS: ['HNS', '#e08a3c'], FOKUS: ['Fokus', '#c0568c'], DOMINO: ['DOMiNO', '#7a3b52'] };
export const localList = (code) => (MORE[code] ? { naziv: MORE[code][0], boja: MORE[code][1] } : partyInfo(code));
const dot = (code) => `<i class="tocka" style="background:${localList(code).boja}"></i>`;
const MAIN = { HDZ: 'HDZ', LIJEVI: 'SDP + Možemo!', MOST: 'Most' };
const place = (kod) => (kod === 'GZ' ? 'Grad Zagreb' : `${D.lokalno[countyIndex(kod)].n} županija`);
const COUNTIES = () => Object.keys(D.karta.zupanije).sort((a, b) => place(a).localeCompare(place(b), 'hr'));

const headLine = (h, i) => { const c = headOf(h, i); return `${dot(c.lista)}${esc(c.ime)}, ${esc(localList(c.lista).naziv)}, ${num(h.udio[i], 1)} %`; };

export { countyIndex };

export function plan(s, ui) {
  const own = party(s).lista;
  const h = holdings(s);
  const max = D.izbori.lokalni.tezista;
  const list = Object.entries(s.ekran.snaga).sort((a, b) => b[1].udio - a[1].udio);
  const step = [[12, '#f0e4c8'], [22, '#cfdcea'], [32, '#9dbbdb'], [42, '#5b8abf'], [101, '#1d4a80']];
  const map = countyMap('Vaša snaga po županijama', (kod) => { const x = s.ekran.snaga[kod]; return { boja: step.find(([m]) => x.udio < m)[1], opis: `${place(kod)}: ${x.udio} % vijećnika` }; });
  return `<div class="list"><p class="rubrika">Lokalni izbori</p><div class="naslov"><h1>Gdje vodite kampanju?</h1><p>Odaberite do ${max} županije. Ondje dobivate više glasova, a drugdje malo manje. Najviše se isplati ondje gdje je utrka tijesna.</p></div>
  <div class="kartica">${map}<small>Tamnija boja znači više vijećnika vaše liste (${esc(MAIN[own])}).</small></div>
  ${list.map(([kod, x]) => `<button type="button" class="kartica izbor ${ui.tezista.includes(kod) ? 'on' : ''}" aria-pressed="${ui.tezista.includes(kod)}" data-a="teziste" data-v="${kod}"><strong>${esc(place(kod))}</strong><small>Vijećnici: ${x.udio} % · Gradovi i općine: ${x.celnika} od ${x.jedinica}</small><small>Sada vodi: ${headLine(h, countyIndex(kod))}</small></button>`).join('')}</div>${footer(button(`U kampanju (${ui.tezista.length}/${max})`, 'potvrdiTezista', '', '', !ui.tezista.length))}`;
}

const powerMap = (h) => countyMap('Tko vodi županije', (kod) => { const i = countyIndex(kod); const c = headOf(h, i); return { boja: localList(c.lista).boja, opis: `${place(kod)}: ${c.ime}, ${localList(c.lista).naziv}` }; });
const legend = (h) => `<div class="legenda">${[...new Set(COUNTIES().map((k) => headOf(h, countyIndex(k)).lista))].map((c) => `<span>${dot(c)}${esc(localList(c).naziv)}</span>`).join('')}</div>`;
function partyTable(c) {
  const codes = [...new Set([...Object.keys(c.z), ...Object.keys(c.g), ...Object.keys(c.o), ...Object.keys(c.v)])].sort((a, b) => (c.v[b] || 0) - (c.v[a] || 0));
  return `<div class="kartica lokalna"><table class="ljestvica"><thead><tr><th>Lista</th><th>Žup.</th><th>Grad.</th><th>Opć.</th><th>Vijeć.</th></tr></thead><tbody>${codes.map((k) => `<tr><td>${dot(k)}${esc(localList(k).naziv)}</td><td>${c.z[k] || 0}</td><td>${c.g[k] || 0}</td><td>${c.o[k] || 0}</td><td>${c.v[k] || 0}</td></tr>`).join('')}</tbody></table></div>`;
}

const VERDICT = { vlada: { dobro: 'Dobar rezultat za Vladu', osrednje: 'Ni pobjeda ni poraz', lose: 'Upozorenje Vladi' }, oporba: { dobro: 'Dobar rezultat za oporbu', osrednje: 'Ni pobjeda ni poraz', lose: 'Oporba nije uvjerila' } };
const TEXT = {
  vlada: { dobro: 'Stranka je mirnija, a protivnici u njoj tiši. Naslovnice kažu da Vlada ipak ima birače.', osrednje: 'Svatko je pronašao brojku koja mu odgovara. Sutra se radi dalje.', lose: 'Telefoni u stranci zvone cijelu noć. Vaš suparnik javlja se na svaki poziv.' },
  oporba: { dobro: 'Stranka opet zna kako izgleda pobjeda. Vlada kaže da su to samo lokalne okolnosti, sve odjednom.', osrednje: 'Svatko je pronašao brojku koja mu odgovara. Sutra se radi dalje.', lose: 'Birači su nezadovoljni Vladom, ali ni vama nisu dali ključ. Vaš suparnik javlja se na svaki poziv.' },
};
const diff = (a, b) => `<small class="${b > a ? 'plus' : b < a ? 'minus' : ''}">${b > a ? '+' : b < a ? '−' : '±'}${Math.abs(b - a)}</small>`;
export function localResult(s) {
  const e = s.ekran;
  // A result saved by an older version of the game.
  if (!e.sada) return `<div class="list"><p class="rubrika">Lokalni izbori</p><h1>${VERDICT.vlada[e.ocjena]}</h1><p>${TEXT.vlada[e.ocjena]}</p>${chips(e.promjene)}</div>${footer(button('Dalje', 'dalje'))}`;
  const side = s.faza === 'oporba' ? 'oporba' : 'vlada';
  const h = holdings(s);
  const row = (name, k, all) => `<div class="stavka"><span>${name}</span><b>${e.sada[k]} od ${all} ${diff(e.prije[k], e.sada[k])}</b></div>`;
  const big = D.lokalno.map((u, i) => [u, i]).filter(([u]) => u.t === 'g').sort((a, b) => b[0].b - a[0].b).slice(0, 10);
  return `<div class="list"><p class="rubrika">Lokalni izbori</p><h1>${VERDICT[side][e.ocjena]}</h1><p>${TEXT[side][e.ocjena]}</p>${chips(e.promjene)}
  <div class="kartica"><strong>Vaša lista: ${esc(MAIN[party(s).lista])}</strong>${row('Župani', 'z', 20)}${row('Gradonačelnici', 'g', 128)}${row('Načelnici općina', 'o', 428)}${row('Vijećnici', 'v', num(D.lokalno.reduce((n, u) => n + seatsOf(u), 0)))}</div>
  <h2>Tko vodi županije</h2><div class="kartica">${powerMap(h)}${legend(h)}</div>
  <h2>Deset najvećih gradova</h2><div class="kartica">${big.map(([u, i]) => unitRow(h, u, i)).join('')}</div>
  <h2>Sve liste</h2>${partyTable(e.stranke)}
  ${button('Pogledaj svaki grad i općinu', 'lokalno', '', 'sporedni')}</div>${footer(button('Dalje', 'dalje'))}`;
}
const unitRow = (h, u, i) => { const c = headOf(h, i); return `<button type="button" class="stavka redak" data-a="lokalnoMjesto" data-v="${i}"><span><b>${esc(u.t === 'z' ? place(u.z) : u.n)}</b><small>${dot(c.lista)}${esc(c.ime)}</small></span><span class="desno">${num(h.udio[i], 1)} %</span></button>`; };

// Page from the menu: all of Croatia, one county, one unit.
export function localPower(s, ui) {
  const h = holdings(s);
  const own = party(s).lista;
  if (ui.mjesto != null) return unit(h, Number(ui.mjesto));
  if (ui.zupanija) {
    const all = D.lokalno.map((u, i) => [u, i]).filter(([u]) => u.z === ui.zupanija).sort((a, b) => a[0].n.localeCompare(b[0].n, 'hr'));
    const part = (t, name) => { const l = all.filter(([u]) => u.t === t); return l.length ? `<h2>${name}</h2><div class="kartica">${l.map(([u, i]) => unitRow(h, u, i)).join('')}</div>` : ''; };
    return `<div class="list"><p class="rubrika">Lokalna vlast</p><h1>${esc(place(ui.zupanija))}</h1>${part('z', 'Županija')}${part('g', 'Gradovi')}${part('o', 'Općine')}</div>${footer(button('Natrag', 'lokalnoSve', '', 'sporedni'))}`;
  }
  const c = count(h);
  const st = strength(s, own);
  return `<div class="list"><div class="naslov"><h1>Lokalna vlast</h1><p>Stanje nakon izbora ${h.godina}. Dodirnite županiju, pa grad ili općinu.</p></div>
  <div class="kartica">${powerMap(h)}${legend(h)}</div>
  <div class="kartica"><strong>Vaša lista: ${esc(MAIN[own])}</strong><div class="stavka"><span>Župani</span><b>${ofCamp(c.z, own)} od 20</b></div><div class="stavka"><span>Gradonačelnici</span><b>${ofCamp(c.g, own)} od 128</b></div><div class="stavka"><span>Načelnici općina</span><b>${ofCamp(c.o, own)} od 428</b></div></div>
  <h2>Županije</h2><div class="kartica">${COUNTIES().map((k) => `<button type="button" class="stavka redak" data-a="lokalnoZupanija" data-v="${k}"><span><b>${esc(place(k))}</b><small>${dot(headOf(h, countyIndex(k)).lista)}${esc(headOf(h, countyIndex(k)).ime)}</small></span><span class="desno">vaših ${st[k].udio} %</span></button>`).join('')}</div>
  <h2>Sve liste</h2>${partyTable(c)}<p><small>Polazno stanje prati službene rezultate izbora 2025. Imena su izmišljena.</small></p></div>${footer(button('Natrag', 'natrag', '', 'sporedni'))}`;
}
function unit(h, i) {
  const u = D.lokalno[i];
  const c = headOf(h, i);
  const seats = seatsOf(u);
  const lists = council(h, i);
  return `<div class="list"><p class="rubrika">${kindName[u.t]}${u.t === 'z' || u.z === 'GZ' ? '' : ` · ${esc(place(u.z))}`}</p><h1>${esc(u.t === 'z' ? place(u.z) : u.n)}</h1>
  <div class="kartica"><strong>${headTitle(u, c.z)}</strong><p>${esc(c.ime)}</p><small>${dot(c.lista)}${esc(localList(c.lista).naziv)} · ${num(h.udio[i], 1)} % u ${h.krug[i]}. krugu · birača ${num(u.b)}</small></div>
  <h2>${councilTitle(u)}</h2><div class="kartica"><div class="vijece-mjesta">${lists.flatMap((l) => Array.from({ length: l.mjesta }, () => `<i style="background:${localList(l.lista).boja}"></i>`)).join('')}</div><small>${seats} mjesta, za većinu treba ${Math.floor(seats / 2) + 1}.</small></div>
  ${lists.map((l) => `<div class="kartica"><strong>${dot(l.lista)}${esc(localList(l.lista).naziv)}: ${l.mjesta}</strong><p class="imena">${l.ljudi.map(esc).join(', ')}</p></div>`).join('')}</div>${footer(button('Natrag', 'lokalnoNatrag', '', 'sporedni'))}`;
}
