// Screens for elections between two parliamentary ones.
import { D, partyInfo } from '../engine/data.js';
import { candidateEffects, startingShare } from '../engine/midterm.js';
import { jobTitle, party } from '../engine/text.js';
import { countyMap } from './map.js';
import { button, chips, esc, footer, num, person, portrait, successors } from './parts.js';

const LOCAL = { naziv: 'Lokalne i nezavisne liste', boja: '#7d7d7d' };
export const listInfo = (id) => (id === 'LOKALNI' ? LOCAL : id === 'OSTALI' ? { naziv: 'Ostale liste', boja: '#a9a294' } : partyInfo(id));
const VERDICT = { dobro: 'Dobar rezultat za Vladu', osrednje: 'Ni pobjeda ni poraz', lose: 'Upozorenje Vladi' };
const VERDICT_OPP = { dobro: 'Dobar rezultat za oporbu', osrednje: 'Ni pobjeda ni poraz', lose: 'Oporba nije uvjerila' };
const TEXT_OPP = {
  dobro: 'Stranka opet zna kako izgleda pobjeda. Vlada kaže da su to samo lokalne okolnosti, sve odjednom.',
  osrednje: 'Svatko je pronašao brojku koja mu odgovara. Sutra se radi dalje.',
  lose: 'Birači su nezadovoljni Vladom, ali ni vama nisu dali ključ. Vaš suparnik javlja se na svaki poziv.',
};
const TEXT = {
  dobro: 'Stranka je mirnija, a protivnici u njoj tiši. Naslovnice kažu da Vlada ipak ima birače.',
  osrednje: 'Svatko je pronašao brojku koja mu odgovara. Sutra se radi dalje.',
  lose: 'Telefoni u stranci zvone cijelu noć. Vaš suparnik javlja se na svaki poziv.',
};
const bar = (id, v, max, extra = '') => `<div><span>${esc(listInfo(id).naziv)}</span><i><u style="width:${(v / max) * 100}%;background:${listInfo(id).boja}"></u></i><b>${num(v, v % 1 ? 1 : 0)}${extra}</b></div>`;

export function candidate(s) {
  return `<div class="list"><p class="rubrika">Predsjednički izbori</p><div class="naslov"><h1>Tko ide na Pantovčak?</h1><p>${s.faza === 'oporba' ? 'Birači rado biraju protutežu Vladi, pa oporbeni kandidat kreće s prednošću. Vaš predsjednik pomoći će i kad budete slagali novu većinu.' : 'Odaberite kandidata svoje stranke ili podržite partnera. Birači rado biraju protutežu Vladi, pa vaš kandidat kreće s minusom.'}</p></div>
  ${s.ekran.kandidati.map((c) => `<button type="button" class="kartica izbor" data-a="kandidat" data-v="${c.lik}">${person(c.lik, c.partner ? `<small class="oznaka">Zajednički kandidat · ${esc(partyInfo(c.partner).naziv)}</small>` : '', jobTitle(s, c.lik))}<small>Polazna potpora oko ${num(startingShare(c))} %</small>${chips(candidateEffects(s, c))}</button>`).join('')}</div>`;
}

export function round(s) {
  const e = s.ekran;
  const rows = e.redom.map((x) => `<div class="kandidat">${portrait(x.lik, 'mali')}<div><strong>${esc(D.lik[x.lik].ime)}</strong><i><u style="width:${x.udio}%"></u></i></div><b>${num(x.udio, 1)} %</b></div>`).join('');
  const text = e.kraj && s.faza === 'oporba' ? (e.pobjeda ? 'Na Pantovčaku je vaš kandidat, a u Banskim dvorima nije vaša Vlada. Premijer čestita kratko, u jednoj rečenici i dva zareza.'
    : 'Vladin tabor drži i Pantovčak. Protuteža ovaj put nije prošla.')
    : e.kraj ? (e.pobjeda ? 'Na Pantovčaku je vaš kandidat. Odnosi neće uvijek biti laki, ali vrata su otvorena.'
    : 'Na Pantovčak ulazi netko tko vam ništa ne duguje. Počinje kohabitacija: zakoni se mogu vraćati, imenovanja čekati, a kritike stizati uz jutarnju kavu.')
    : e.unutra ? 'Nitko nije prešao pola. Za dva tjedna slijedi drugi krug.' : 'Vaš kandidat ispao je u prvom krugu. Drugi krug gledate s tribine.';
  return `<div class="list"><p class="rubrika">Predsjednički izbori · ${e.krug}. krug</p><h1>${e.kraj ? `${esc(D.lik[e.redom[0].lik].ime)} na Pantovčaku` : 'Slijedi drugi krug'}</h1><div class="kartica">${rows}</div><p>${text}</p>${chips(e.promjene)}${successors(e.novi)}</div>${footer(button('Dalje', 'dalje'))}`;
}

export function raceResult(s) {
  const e = s.ekran;
  const own = party(s).lista;
  let body;
  if (e.izbori === 'lokalni') {
    const count = {};
    for (const z of e.zupanije) count[z.pobjednik] = (count[z.pobjednik] || 0) + 1;
    const line = (z) => `<tr class="${z.pobjednik === own ? 'hr' : ''}"><td>${esc(z.naziv)}</td><td><i class="tocka" style="background:${listInfo(z.pobjednik).boja}"></i>${esc(listInfo(z.pobjednik).naziv)}</td><td><b>${num(z.udjeli[z.pobjednik])} %</b></td></tr>`;
    const table = (list) => `<div class="kartica"><table class="ljestvica rezultati"><thead><tr><th>Mjesto</th><th>Pobjednik</th><th>Glasovi</th></tr></thead><tbody>${list.map(line).join('')}</tbody></table></div>`;
    const byCode = Object.fromEntries(e.zupanije.map((z) => [z.kod, z]));
    const map = countyMap('Pobjednici po županijama', (kod) => { const z = byCode[kod]; const w = listInfo(z.pobjednik); return { boja: w.boja, opis: `${z.naziv}: ${w.naziv} ${num(z.udjeli[z.pobjednik])} %` }; });
    body = `<div class="kartica">${map}<strong>Osvojene županije i Zagreb</strong><div class="trake">${Object.entries(count).sort((a, b) => b[1] - a[1]).map(([id, v]) => bar(id, v, 21)).join('')}</div><small>Vaša lista: ${e.osvojeno} od 21. Uobičajeno bi osvojila ${e.prije}.</small></div>
    <h2>Četiri najveća grada</h2>${table(e.gradovi)}<h2>Županije</h2>${table(e.zupanije)}`;
  } else {
    const order = Object.entries(e.udjeli).sort((a, b) => b[1] - a[1]);
    body = `<div class="kartica"><strong>Dvanaest mjesta u Europskom parlamentu</strong><div class="mjesta">${order.flatMap(([id]) => Array.from({ length: e.mjesta[id] || 0 }, () => `<i style="background:${listInfo(id).boja}" title="${esc(listInfo(id).naziv)}"></i>`)).join('')}</div>${order.filter(([id]) => e.mjesta[id]).map(([id]) => `<div class="stavka"><span><i class="tocka" style="background:${listInfo(id).boja}"></i>${esc(listInfo(id).naziv)}</span><b>${e.mjesta[id]}</b></div>`).join('')}</div>
    <h2>Glasovi u postocima</h2><div class="kartica trake">${order.map(([id, v]) => bar(id, v, 45)).join('')}<small>Prag je 5 %.</small></div>`;
  }
  return `<div class="list"><p class="rubrika">${e.izbori === 'lokalni' ? 'Lokalni izbori' : 'Izbori za Europski parlament'}</p><h1>${(s.faza === 'oporba' ? VERDICT_OPP : VERDICT)[e.ocjena]}</h1><p>${(e.izbori === 'europski' && e.ocjena === 'dobro' && s.faza === 'oporba' ? 'Birači su poslali Vladi razglednicu, a vama mjesta u Bruxellesu.' : (s.faza === 'oporba' ? TEXT_OPP : TEXT)[e.ocjena])}</p>${chips(e.promjene)}${body}</div>${footer(button('Dalje', 'dalje'))}`;
}
