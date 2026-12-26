// Draws the prototype and turns taps into calls of engine.js.
import * as E from './engine.js';
import { PORTRETI } from './portreti.js';

const $ = (id) => document.getElementById(id);
const KEY = 'slaganje-zakona';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let s, ui, shown = null;

const sign = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const cls = (n) => (n > 0 ? 'plus' : n < 0 ? 'minus' : '');
const hands = (n) => { const a = Math.abs(n) % 100, b = a % 10; return b === 1 && a !== 11 ? 'ruka' : b >= 2 && b <= 4 && (a < 12 || a > 14) ? 'ruke' : 'ruku'; };
const half = (n) => (n > 0 ? Math.ceil(n) : Math.floor(n)); // half a hand is still an undecided hand
const first = (m) => E.M[m].ime.split(' ')[0];
const TO = { HSS: 'HSS-u', HSLS: 'HSLS-u', MANJINE: 'manjinama', NEOVISNI: 'neovisnima' };
const effect = (now, then, chosen) => {
  const parts = [[half(then.izgledno - now.izgledno), (n) => `${sign(n)} ${hands(n)}`], [then.usteda - now.usteda, (n) => `${sign(n)} mil. €`], [then.javnost - now.javnost, (n) => `javnost ${sign(n)}`]];
  const text = parts.filter(([n]) => n).map(([n, f]) => `<em style="font-style:normal" class="${chosen ? '' : cls(n)}">${f(n)}</em>`).join('');
  return `<span>${text || 'ništa se ne mijenja'}</span>`;
};

// Half circle: 151 seats in six rows, filled group by group from left to right.
const SEATS = [17, 20, 23, 27, 30, 34].flatMap((n, r) => Array.from({ length: n }, (_, i) => ({ a: (Math.PI * i) / (n - 1), r: 78 + r * 20 }))).sort((x, y) => x.a - y.a || x.r - y.r);
const chamber = (states) => `<svg viewBox="0 0 400 202" role="img" aria-label="Sabor, 151 mjesto">${SEATS.map((p, i) => `<circle class="s ${states[i]}" cx="${(200 - Math.cos(p.a) * p.r).toFixed(1)}" cy="${(192 - Math.sin(p.a) * p.r).toFixed(1)}" r="5.6" stroke-width="2.2"/>`).join('')}</svg>`;

function top(v) {
  const states = v.skupine.flatMap((g) => g.mjesta);
  const moved = shown ? v.skupine.map((g, i) => half(g.za + g.mozda / 2 - shown[i])) : [];
  shown = v.skupine.map((g) => g.za + g.mozda / 2);
  if (!$('vrh').firstChild) $('vrh').innerHTML = `<div class="red"><h1>Mirovinska reforma</h1><span id="tjedan"></span></div><div class="neodlucne" id="neodlucne"></div><div class="dvorana">${chamber(states)}<div class="broj" id="broj"></div></div><div class="klubovi" id="klubovi"></div><div class="mjere" id="mjere"></div>`;
  document.querySelectorAll('#vrh .s').forEach((c, i) => c.setAttribute('class', `s ${states[i]}`));
  $('tjedan').textContent = s.tjedan < E.WEEKS ? `${s.tjedan}. tjedan od ${E.WEEKS}` : 'Dan glasanja';
  $('broj').className = `broj ${v.za >= E.NEED ? 'dosta' : ''}`;
  $('broj').innerHTML = `<b>${v.za}</b><small>treba ${E.NEED}</small>`;
  $('neodlucne').innerHTML = v.mozda ? `<b>+${v.mozda}?</b>${{ ruka: 'neodlučna', ruke: 'neodlučne', ruku: 'neodlučnih' }[hands(v.mozda)]}` : '';
  $('klubovi').innerHTML = v.skupine.map((g, i) => `<div>${moved[i] ? `<i class="${moved[i] > 0 ? 'gor' : 'dol'}">${sign(moved[i])}</i>` : ''}<b>${g.za}/${g.ukupno}</b>${E.G[g.id].kratko}</div>`).join('');
  const bar = (name, value, unit, goal, max) => `<div class="${value >= goal ? 'ok' : ''}"><span>${name}<b>${value < 0 ? sign(value) : value}${unit}</b></span><i><u style="width:${Math.max(0, Math.min(100, (100 * value) / max))}%"></u><em style="left:${(100 * goal) / max}%"></em></i></div>`;
  $('mjere').innerHTML = bar('Ušteda', v.usteda, ` / ${E.TARGET} mil. €`, E.TARGET, 320) + bar('Javnost', v.javnost, ' / 45', 45, 100);
}

function threatCard() {
  const t = E.threat(s);
  if (!t) return '<div class="prijetnja mirna"><h3>Zadnji dan</h3><p>Ministri su svoje odradili. Još možeš promijeniti zakon ili sklopiti dogovor, a onda se glasa.</p></div>';
  return `<div class="prijetnja ${t.odbijeno ? 'mirna' : ''}"><small>${t.odbijeno ? 'Obranjeno, ako ovako ostane' : 'Oporba na kraju tjedna'}</small><h3>${t.naziv}</h3><p>${t.opis}</p>${t.odbijeno ? '' : `<p><b>Obrana:</b> ${t.obrana}</p>`}</div>`;
}
const debtCards = () => E.dueDebts(s).map((d) => `<div class="dug"><h3>Dug stiže na naplatu</h3><p>${E.G[d.skupina].naziv} ${d.trazi}.</p><div class="izlazi"><button class="gumb" data-a="dug" data-g="${d.skupina}" data-v="novac">Plati<small>−${E.DEBT_PRICE} mil. € uštede</small></button>${s.tjedan < E.WEEKS ? `<button class="gumb" data-a="dug" data-g="${d.skupina}" data-v="${ui.ministar}">Pošalji: ${first(ui.ministar)}<small>ovaj tjedan radi samo to</small></button>` : ''}<button class="gumb" data-a="dug" data-g="${d.skupina}" data-v="odbij">Odbij<small>odnos −26, ostali −4</small></button></div></div>`).join('');

function lawTab(v) {
  const free = s.tjedan === 1 ? 'Prvi tjedan mijenjaš zakon koliko hoćeš.' : s.blokada ? 'Tisuću amandmana blokira zakon do kraja tjedna.' : `Jedna izmjena tjedno je besplatna. Svaka iduća: javnost −4.${v.kazna ? ` Sada gubiš ${v.kazna}.` : ''}`;
  const combos = v.spojevi.map((c) => `<div class="spoj ${c.naziv === 'Čvrsta ruka' ? 'los' : ''}"><b>Spoj: ${c.naziv}</b><p>${c.opis}</p></div>`).join('');
  return `<p class="uvod">${free}</p>${combos ? `<div class="spojevi">${combos}</div>` : ''}${E.CLAUSES.map((c) => `<section class="kartica"><h2>${c.naziv}</h2><div class="opcije">${c.opcije.map((x, i) => {
    const on = s.zakon[c.id] === i, word = E.promised(s, c.id, i);
    return `<button class="opcija" data-a="clanak" data-g="${c.id}" data-v="${i}" aria-pressed="${on}" ${!on && !E.canChange(s, c.id, i) ? 'disabled' : ''}><b>${x.naziv}</b>${on ? '<span>Piše u zakonu</span>' : word ? `<span>Ne može, dana je riječ ${TO[word.skupina]}</span>` : effect(v, E.tryClause(s, c.id, i))}</button>`;
  }).join('')}</div></section>`).join('')}`;
}

function peopleTab(v) {
  const group = (id) => v.skupine.find((g) => g.id === id);
  return `<p class="uvod">Svaka stranka prihvaća najviše dva dogovora. Drugi vrijedi upola manje.</p>${Object.entries(E.DEALS).map(([id, deals]) => {
    const g = group(id), done = s.cjenkano[id];
    return `<section class="kartica"><div class="glava"><h2>${E.G[id].naziv}</h2><span>${g.za} od ${g.ukupno} za</span></div><p>${E.G[id].zeli}</p>${done ? `<p><b>${done === 'da' ? 'Cjenkanje je uspjelo: upola jeftinije.' : 'Cjenkanje nije uspjelo: skuplje je za 10.'}</b></p>` : ''}<div class="opcije">${deals.map((d, i) => {
      const no = E.dealBlocked(s, id, i), cost = E.price(s, id, i);
      const card = `<button class="opcija" data-a="dogovor" data-g="${id}" data-v="${i}" aria-pressed="${no === 'Dogovoreno'}" ${no ? 'disabled' : ''}><b>${d.naziv}${cost ? `, ${cost} mil. €` : ''}</b>${no ? `<span>${no}</span>` : `${effect(v, E.tryDeal(s, id, i))}${d.vrsta === 'dug' ? '<span>Naplaćuju za dva tjedna.</span>' : ''}`}</button>`;
      return d.vrsta === 'novac' && !done && !no ? `<div class="dogovor">${card}<button class="gumb" data-a="cjenkaj" data-g="${id}">Cjenkaj se<small>uspjeh ${Math.round(100 * E.haggleChance(s, id))} %</small></button></div>` : card;
    }).join('')}</div></section>`;
  }).join('')}<section class="kartica"><h2>Oporba</h2><p>${E.G.OPORBA.zeli} S njima nema trgovanja, ali ih zakon i dobar pregovarač mogu uvjeriti.</p></section>`;
}

function ministersTab() {
  if (s.tjedan >= E.WEEKS) return '<p class="uvod">Danas se glasa. Ministri sjede u klupama i gledaju u strop.</p>';
  const m = ui.ministar, x = E.M[m], tired = E.tired(s, m);
  const skill = (name, k) => `<div>${name}<i>${[1, 2, 3].map((n) => `<u class="${n <= Math.max(0, x[k] - (tired ? 1 : 0)) ? 'on' : ''}"></u>`).join('')}</i></div>`;
  const placeName = (id) => (s.raspored[id] === 'dug' ? 'Vraća uslugu' : s.raspored[id] ? E.PLACES.find((p) => p.id === s.raspored[id]).naziv : '');
  const t = s.oporba, target = t.id === 'kava' ? t.skupina : t.id === 'amandmani' ? 'struka' : ['megafon', 'curenje'].includes(t.id) ? 'mediji' : '';
  return `<div class="ministri">${E.MINISTERS.map((q) => `<button class="ministar ${s.raspored[q.id] ? 'radi' : ''}" data-a="ministar" data-v="${q.id}" aria-pressed="${q.id === m}">${PORTRETI[q.id]}<b>${first(q.id)}</b><small>${s.raspored[q.id] ? placeName(q.id) : E.tired(s, q.id) ? 'Umor' : 'Čeka'}</small></button>`).join('')}</div>
  <section class="kartica"><div class="glava"><h2>${x.ime}</h2><span>${x.uloga}</span></div><div class="vjestine">${skill('Pregovori', 'pregovor')}${skill('Mediji', 'mediji')}${skill('Struka', 'struka')}</div><p>${tired ? 'Umor nakon dva tjedna rada: snaga −1 dok se ne odmori. ' : ''}${x.osobina}</p></section>
  <div class="mjesta">${E.openPlaces(s).map((p) => {
    const on = s.raspored[m] === p.id, f = E.forecast(s, m, p.id), who = E.at(s, p.id).filter((q) => q !== m);
    const gain = on ? 'Radi ovdje' : !E.strength(s, m, p.id) ? 'Ovdje ne pomaže' : f.snaga ? `snaga ${E.power(s, 'strajk') + f.snaga} od 3` : f.javnost ? `javnost +${f.javnost}` : f.usteda !== undefined ? `+${f.usteda} mil. €` : `odnos +${f.odnos}${half(f.ruke) ? `, oko ${sign(half(f.ruke))} ${hands(half(f.ruke))}` : ''}`;
    return `<button class="mjesto ${target === p.id ? 'meta' : ''}" data-a="mjesto" data-v="${p.id}" aria-pressed="${on}" ${E.away(s, m) ? 'disabled' : ''}><b>${p.naziv}</b><span>${gain}</span>${who.length ? `<span class="tko">${who.map(first).join(', ')}</span>` : ''}</button>`;
  }).join('')}</div><p class="uvod">Ministri rade na kraju tjedna. Tko radi dva tjedna zaredom, treći tjedan je umoran. Partneri koje nitko ne posjeti hlade se (odnos −${E.DRIFT}).</p>`;
}

function render() {
  const v = E.view(s);
  top(v);
  const idle = E.MINISTERS.filter((m) => !s.raspored[m.id]).length, last = s.tjedan >= E.WEEKS, due = E.dueDebts(s).length;
  const tab = (id, name, note) => `<button data-a="kartica" data-v="${id}" aria-pressed="${ui.kartica === id}">${name}${note ? ` <small>${note}</small>` : ''}</button>`;
  $('tijelo').innerHTML = `${threatCard()}${debtCards()}<nav>${tab('zakon', 'Zakon')}${tab('stranke', 'Stranke')}${tab('ministri', 'Ministri', !last && idle ? `(${idle})` : '')}</nav>${{ zakon: lawTab, stranke: peopleTab, ministri: ministersTab }[ui.kartica](v)}`;
  $('dno').innerHTML = `${last ? '' : `<button class="gumb ${idle ? '' : 'glavni'}" id="kraj-tjedna" data-a="tjedan" ${due ? 'disabled' : ''}>Završi tjedan<small>${due ? 'najprije riješi dug' : idle ? `${idle === 1 ? '1 ministar čeka' : `${idle} ministra čekaju`}` : 'svi imaju posao'}</small></button>`}<button class="gumb crveni" id="glasaj" data-a="glasaj" ${due ? 'disabled' : ''}>${last ? 'Glasaj' : 'Glasaj odmah'}<small>${v.za >= E.NEED ? 'imaš dovoljno' : v.za + v.mozda >= E.NEED ? 'ovisi o neodlučnima' : 'nema dovoljno ruku'}</small></button>`;
  save();
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ s, ui })); } catch { /* private window */ } };

function open(html, night) { const d = $('prozor'); d.className = night ? 'noc' : ''; d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
const close = () => { $('prozor').close(); $('prozor').innerHTML = ''; };

function intro() {
  open(`<h2>Složi zakon koji može proći</h2><p>Vlada mora promijeniti mirovine. Bruxelles traži uštedu od ${E.TARGET} milijuna eura godišnje. Nacrt ministarstva to ispunjava, ali za njega nema ni svih tvojih ruku.</p><ol class="koraci"><li><b>Zakon.</b> Mijenjaj članke i gledaj kako se ruke dižu i spuštaju.</li><li><b>Stranke.</b> Kupi, obećaj ili ostani dužan. Dug se vraća.</li><li><b>Ministri.</b> Svaki tjedan ih četvero šalješ na posao.</li><li><b>Oporba.</b> Uvijek vidiš što sprema za kraj tjedna.</li></ol><p>Imaš četiri tjedna, a u petom se glasa. Treba ti ${E.NEED} od 151 ruke. Pun krug je sigurna ruka, prazan je neodlučna.</p><button class="gumb glavni" data-a="zatvori">Počni</button>`);
}

function report(r) {
  const d = half(r.poslije - r.prije);
  open(`<h2>Kraj ${s.tjedan - 1}. tjedna</h2><p>${d ? `Izgledi: <b class="${cls(d)}">${sign(d)} ${hands(d)}</b>.` : 'Broj ruku je ostao isti.'}</p><ul class="zapis">${r.log.map((x) => `<li class="${x.dobro ? '' : 'minus'}">${x.tekst}</li>`).join('')}</ul><button class="gumb glavni" data-a="zatvori">${s.tjedan < E.WEEKS ? 'Idući tjedan' : 'Dan glasanja'}</button>`);
}

let timer = 0;
function voting() {
  const k = s.kraj, order = k.skupine.flatMap((g) => g.mjesta.map((m, i) => ({ g: g.id, m, live: E.view(s).skupine.find((x) => x.id === g.id).mjesta[i] })));
  open(`<h2>Glasanje</h2><p>Tko je za Zakon o mirovinama?</p><div class="dvorana">${chamber(order.map(() => 'ne'))}<div class="broj" id="zbroj"><b>0</b><small>treba ${E.NEED}</small></div></div><p class="sada" id="sada"></p><button class="gumb" data-a="preskoci">Preskoči</button>`, true);
  const seats = [...document.querySelectorAll('#prozor .s')];
  let i = 0, za = 0;
  const step = () => {
    if (i >= order.length || !$('zbroj')) { timer = setTimeout(result, 1100); return; }
    const x = order[i];
    seats[i].setAttribute('class', `s ${x.m}`);
    if (x.m === 'za') za++;
    $('zbroj').className = `broj ${za >= E.NEED ? 'dosta' : ''}`;
    $('zbroj').firstChild.textContent = za;
    $('sada').textContent = x.live === 'mozda' ? `${E.G[x.g].naziv}: neodlučna ruka… ${x.m === 'za' ? 'diže se!' : 'ostaje dolje.'}` : E.G[x.g].naziv;
    i++;
    timer = setTimeout(step, x.live === 'mozda' ? 620 : x.m === 'za' ? 34 : 12);
  };
  if (calm) result(); else timer = setTimeout(step, 700);
}

function result() {
  clearTimeout(timer);
  const k = s.kraj, stars = k.zvjezdice.filter(Boolean).length, short = E.NEED - k.za;
  const title = !k.zvjezdice[0] ? (short <= 3 ? `Za dlaku: reformi ${short === 1 ? 'nedostajala jedna ruka' : `nedostajale ${short} ruke`}` : 'Reforma pala, ministri traže krivca') : stars === 3 ? 'Reforma izglasana, trgovi prazni' : !k.zvjezdice[1] ? 'Zakon prošao, ušteda ostala u hodniku' : 'Reforma izglasana, trgovi puni';
  const last = E.CLAUSES.map((c) => `<li>${c.naziv}: ${c.opcije[s.zakon[c.id]].naziv.toLowerCase()}</li>`).join('');
  const mark = (ok, text) => `<li class="${ok ? 'ok' : ''}"><b>${ok ? 'Uspjeh' : 'Ne'}</b><span>${text}</span></li>`;
  open(`<p>Sutrašnja naslovnica</p><div class="naslovnica">${title}</div><ul class="ocjene">${mark(k.zvjezdice[0], `U Saboru ${k.za} ${hands(k.za)} za, a trebalo je ${E.NEED}.`)}${mark(k.zvjezdice[1], k.zvjezdice[0] ? `Ušteda ${k.usteda < 0 ? sign(k.usteda) : k.usteda} milijuna eura, a Bruxelles traži ${E.TARGET}.` : 'Bruxelles ne priznaje zakon koji nije prošao.')}${mark(k.zvjezdice[2], k.zvjezdice[0] ? `Javnost ${k.javnost}, a za mir na ulicama treba 45.` : 'Javnost pamti samo da nije prošlo.')}</ul>${k.dugovi.length ? `<p><b>Ostaje dug:</b> ${k.dugovi.map((g) => E.G[g].naziv).join(', ')}. U pravoj igri to bi stiglo na naplatu.</p>` : ''}<p><b>Tvoj zakon</b></p><ul class="zapis" style="margin-bottom:4px">${last.replaceAll('<li>', '<li style="padding-left:0" class="bez">')}</ul><button class="gumb glavni" data-a="ispocetka">Igraj ponovno</button>`);
}

const ACT = {
  kartica: (v) => { ui.kartica = v; },
  clanak: (v, g) => E.choose(s, g, +v),
  dogovor: (v, g) => E.makeDeal(s, g, +v),
  cjenkaj: (v, g) => { E.haggle(s, g); },
  dug: (v, g) => E.payDebt(s, g, v),
  ministar: (v) => { ui.ministar = v; },
  mjesto: (v) => { E.assign(s, ui.ministar, v); if (s.raspored[ui.ministar]) ui.ministar = E.MINISTERS.find((m) => !s.raspored[m.id])?.id || ui.ministar; },
  tjedan: () => { ui.ministar = 'stipe'; report(E.endWeek(s)); if (s.tjedan >= E.WEEKS) ui.kartica = 'zakon'; $('tijelo').scrollTop = 0; },
  glasaj: () => {
    if (s.tjedan >= E.WEEKS) { ACT.potvrdi(); return; }
    const v = E.view(s);
    open(`<h2>Glasati već sada?</h2><p>Imaš ${v.za} ${v.za % 10 === 1 && v.za % 100 !== 11 ? 'sigurnu ruku' : hands(v.za) === 'ruke' ? 'sigurne ruke' : 'sigurnih ruku'} i ${v.mozda} ${{ ruka: 'neodlučnu', ruke: 'neodlučne', ruku: 'neodlučnih' }[hands(v.mozda)]}. Treba ti ${E.NEED}. Glasanje se ne može poništiti.</p><button class="gumb crveni" data-a="potvrdi">Glasaj</button><button class="gumb" data-a="zatvori">Još ne</button>`);
  },
  potvrdi: () => { E.vote(s); voting(); },
  preskoci: () => result(),
  zatvori: () => { ui.uvod = true; close(); },
  ispocetka: () => { start({}); ui.uvod = true; close(); },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const { a, v, g } = b.dataset, y = $('tijelo').scrollTop;
  ACT[a](v, g);
  if (a === 'preskoci') return;
  render();
  $('tijelo').scrollTop = ['tjedan', 'ispocetka'].includes(a) ? 0 : y;
  if (!$('prozor').open) [...document.querySelectorAll(`#tijelo [data-a="${a}"]`)].find((x) => x.dataset.v === v && x.dataset.g === g)?.focus({ preventScroll: true });
});
$('prozor').addEventListener('cancel', (e) => { if (s.kraj) e.preventDefault(); else ui.uvod = true; });

function start(data) {
  let old = data?.s ? data : null;
  if (data && !data.s && !Object.keys(data).length && !s) try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing saved */ }
  if (old?.s?.zakon) ({ s, ui } = old); else { s = E.fresh((Date.now() ^ (Math.random() * 1e9)) | 0); ui = { kartica: 'zakon', ministar: 'stipe', uvod: false }; }
  shown = null;
  render();
  if (s.kraj) result(); else if (!ui.uvod) intro();
}
window.claude?.hot?.snapshot?.(() => ({ s, ui }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
