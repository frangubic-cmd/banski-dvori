// Draws the demo and turns touches into calls of engine.js.
import * as E from './engine.js';
import * as P from './politika.js';
import { PREMIER, applyNames } from './ljudi.js';
import { PORTRETI } from './portreti.js';

const $ = (id) => document.getElementById(id);
const KEY = 'drzava-kao-stroj-mandati', NAMES_KEY = 'drzava-imena', PACE = { 1: 1900, 2: 750 };
const NAMES = ['siječanj', 'veljača', 'ožujak', 'travanj', 'svibanj', 'lipanj', 'srpanj', 'kolovoz', 'rujan', 'listopad', 'studeni', 'prosinac'];
const date = (m) => `${NAMES[m % 12]} ${2029 + Math.floor(m / 12)}.`;
const big = (t) => t[0].toUpperCase() + t.slice(1);
const minus = (v, n = 1) => { const x = +v.toFixed(n); return `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x).toFixed(n).replace('.', ',')}`; };
let s, ui, timer;

/* ---------- machine ---------- */
const AT = { saldo: [62, 44], rast: [180, 44], inflacija: [298, 44], najam: [62, 124], odlazak: [180, 124], cekanje: [298, 124], umirovljenici: [324, 207], radnici: [252, 207], poduzetnici: [180, 207], mladi: [108, 207], javni: [36, 207] };
const PIPES = [['rast', 'saldo'], ['rast', 'inflacija'], ['rast', 'najam'], ['rast', 'odlazak'], ['najam', 'odlazak'], ['inflacija', 'umirovljenici'], ['inflacija', 'radnici'], ['inflacija', 'javni'], ['cekanje', 'umirovljenici'], ['cekanje', 'radnici'], ['rast', 'poduzetnici'], ['rast', 'radnici'], ['najam', 'mladi'], ['odlazak', 'mladi']];
const pipe = ([a, b]) => { const [x, y] = AT[a], [u, w] = AT[b]; const m = (y + w) / 2; return y === w ? `M${x} ${y}H${u}` : `M${x} ${y}C${x} ${m + 8} ${u} ${m - 8} ${u} ${w}`; };
const arc = (r, a, b) => { const p = (t) => `${(-Math.cos(Math.PI * t) * r).toFixed(1)} ${(-Math.sin(Math.PI * t) * r).toFixed(1)}`; return `M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`; };
const place = (d, v) => Math.max(0.03, Math.min(0.97, (v - d.od) / (d.do - d.od)));
const dial = (d) => { const [x, y] = AT[d.id], c = place(d, d.crta), up = d.dobro > 0; return `<g class="brojac" id="b-${d.id}" data-a="zasto" data-v="${d.id}" role="button" tabindex="0" aria-label="${d.naziv}" transform="translate(${x} ${y})"><rect x="-50" y="-42" width="100" height="80" fill="transparent"/><path class="kuciste" d="M-33 5V0A33 33 0 0 1 33 0V5Z"/><path class="${up ? 'lose' : 'dobro'}" d="${arc(25, 0.03, c)}"/><path class="${up ? 'dobro' : 'lose'}" d="${arc(25, c, 0.97)}"/><line class="igla" x1="0" y1="0" x2="-22" y2="0"/><circle r="3.6" fill="#1b2130"/><text class="v" y="20"></text><text y="34">${d.naziv}</text><text class="promjena" x="46" y="-12"></text><path class="zvijezda" d="M-42 -40l2.6 5.4 6 .8-4.4 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9-4.4-4.1 6-.8z"/></g>`; };
const HEAD = {
  umirovljenici: ['#f0cfb1', '<path d="M-14 -4Q-15 -18 0 -18Q15 -18 14 -4Q10 -11 0 -11Q-10 -11 -14 -4Z" fill="#c9cbd0"/><g fill="none" stroke="#1b2130" stroke-width="1.4"><circle cx="-5" cy="-1" r="4"/><circle cx="5" cy="-1" r="4"/></g>'],
  radnici: ['#dba983', '<path d="M-17 -6H17Q15 -10 13 -10Q12 -20 0 -20Q-12 -20 -13 -10Q-15 -10 -17 -6Z" fill="#e3b04b"/>'],
  poduzetnici: ['#f3d6bb', '<path d="M-14 -3Q-16 -17 -2 -17Q15 -18 14 -3Q10 -10 -4 -11Q-12 -9 -14 -3Z" fill="#4c3020"/><path d="M0 14L-4 19L0 27L4 19Z" fill="#cf4b3d"/>'],
  mladi: ['#ecc3a0', '<path d="M-14 -6Q-13 -19 0 -19Q13 -19 14 -6Z" fill="#3b78bd"/><path d="M8 -7H22Q20 -11 13 -11Z" fill="#2b5c96"/>'],
  javni: ['#e5b591', '<path d="M-15 6Q-18 -19 0 -18Q18 -19 15 6Q12 -8 0 -10Q-12 -8 -15 6Z" fill="#7d3820"/>'],
};
const face = (g) => { const [x, y] = AT[g.id], [skin, hat] = HEAD[g.id]; return `<g class="lice" id="b-${g.id}" data-a="zasto" data-v="${g.id}" role="button" tabindex="0" aria-label="${g.naziv}" transform="translate(${x} ${y})"><rect x="-35" y="-28" width="70" height="80" fill="transparent"/><path d="M-18 26Q-17 13 0 13Q17 13 18 26Z" fill="#475472"/><circle class="koza" r="14.5" fill="${skin}"/>${hat}<circle cx="-5" cy="-1" r="1.6" fill="#1b2130"/><circle cx="5" cy="-1" r="1.6" fill="#1b2130"/><path class="usta"/><text class="v" x="0" y="41"></text><text y="55">${g.kratko}</text><text class="promjena" x="25" y="-12"></text></g>`; };
const MACHINE = `<svg viewBox="0 0 360 266" role="group" aria-label="Brojčanici i birači">${PIPES.map((p) => `<path class="cijev" data-p="${p.join('-')}" d="${pipe(p)}"/>`).join('')}${E.DIALS.map(dial).join('')}${E.VOTERS.map(face).join('')}</svg>`;
let shown = '';
const stage = (key, html) => { if (shown !== key) { $('stroj').innerHTML = html; shown = key; } };

/* ---------- Parliament ---------- */
const ORDER = ['LIJEVI', 'IDS', 'HSS', 'SDSS', 'MANJINE', 'NEZAVISNI', 'NPS', 'HSLS', 'HDZ', 'DP', 'SUVERENISTI', 'MOST'];
const party = (id) => (id === 'HDZ' ? P.OWN : P.PARTNER[id] || P.LISTS.find((x) => x.id === id));
const SPOTS = (() => { const rows = [66, 82, 98, 114, 130, 146, 162], all = rows.reduce((a, b) => a + b, 0), out = []; let left = 151; rows.forEach((q, i) => { const n = i === 6 ? left : Math.round((151 * q) / all); left -= n; for (let k = 0; k < n; k++) { const a = Math.PI * (k / (n - 1)); out.push([180 - Math.cos(a) * q, 176 - Math.sin(a) * q, a]); } }); return out.sort((a, b) => a[2] - b[2]); })();
// inside: parties that vote with the government; the rest are pale.
function chamber(seats, inside, big, small, live = false) {
  const list = ORDER.flatMap((id) => Array(seats[id] || 0).fill(id));
  return `<svg viewBox="0 0 360 192" class="sabor ${live ? 'zivo' : ''}" role="img" aria-label="${big} ${small}">${SPOTS.map(([x, y], i) => { const q = party(list[i] || 'LIJEVI'); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${q.boja}" ${inside.includes(list[i]) ? 'class="nas"' : ''} style="--i:${i}"/>`; }).join('')}<text x="180" y="160" class="veliko">${big}</text><text x="180" y="180">${small}</text></svg>`;
}
const seatsNow = () => s.rezultat || { HDZ: s.vlastiti };

function machine() {
  if (s.faza === 'izbori') return stage(`izbori${s.arhiva.length}`, chamber(s.rezultat, ['HDZ'], s.vlastiti, 'tvojih mandata', true));
  if (s.faza === 'pregovori' && !s.pitanje) { const n = P.talkHands(s); return stage(`talk${s.potpisi.join()}`, chamber(s.rezultat, ['HDZ', ...s.potpisi], `${n} / 76`, n >= 76 ? 'većina je tu' : 'ruku za Vladu')); }
  stage('stroj', MACHINE);
  const old = s.povijest.at(-4) || s.povijest[0], plan = ui.prijedlog && s.faza === 'vlada' && preview();
  const moved = {}, scale = (id) => (E.K[id] ? (E.K[id].do - E.K[id].od) / 100 : 1);
  for (const d of [...E.DIALS, ...E.VOTERS]) {
    const id = d.id, now = E.K[id] ? s.v[id] : s.b[id], el = $(`b-${id}`), delta = plan ? plan[id] : 0;
    moved[id] = plan ? Math.abs(delta) > scale(id) * 0.8 : Math.abs(now - old[id]) > scale(id) * 2;
    if (E.K[id]) { el.classList.toggle('obecano', s.obecanja.includes(id)); el.classList.toggle('ispunjeno', E.kept(s, id)); }
    el.classList.toggle('on', ui.kartica === 'zasto' && ui.zasto === id);
    el.querySelector('.v').textContent = E.K[id] ? d.pise(now) : `${Math.round(now)} %`;
    if (E.K[id]) el.querySelector('.igla').style.transform = `rotate(${place(d, now) * 180}deg)`;
    else { const m = Math.max(-6, Math.min(6, (now - 48) / 3)); el.querySelector('.usta').setAttribute('d', `M-6 ${(7 - m / 3).toFixed(1)}Q0 ${(7 + m).toFixed(1)} 6 ${(7 - m / 3).toFixed(1)}`); }
    const p = el.querySelector('.promjena'), show = plan && Math.abs(delta) >= (E.K[id] ? (id === 'cekanje' || id === 'odlazak' ? 0.6 : 0.05) : 0.5);
    p.textContent = show ? minus(delta, !E.K[id] || id === 'cekanje' || id === 'odlazak' ? 0 : 1) : '';
    p.setAttribute('class', `promjena ${delta * (d.dobro || 1) > 0 ? 'p' : 'm'}`);
  }
  document.querySelectorAll('.cijev').forEach((c) => { const [a, b] = c.dataset.p.split('-'); c.classList.toggle('zivo', moved[a] && moved[b]); });
}
// What the open proposal would change in a year, compared with leaving things alone.
const apply = (t, x) => (x.odg !== undefined ? ((t.snaga = s.snaga), P.answerEffects(t, x.odg)) : x.lik ? E.appoint(t, x.res, x.lik) : E.set(t, x.id, x.na));
function preview() {
  const n = Math.max(1, Math.min(12, E.left(s)));
  const a = E.ahead(s, n), b = E.ahead(s, n, (t) => apply(t, ui.prijedlog));
  return { ...Object.fromEntries(E.DIALS.map((d) => [d.id, b.v[d.id] - a.v[d.id]])), ...Object.fromEntries(E.VOTERS.map((g) => [g.id, b.b[g.id] - a.b[g.id]])), podrska: E.support(b) - E.support(a), n };
}

/* ---------- top ---------- */
const ICON = { 0: '<path d="M5 3h5v14H5zM12 3h5v14h-5z"/>', 1: '<path d="M5 2l13 8-13 8z"/>', 2: '<path d="M1 3l9 7-9 7zM10 3l9 7-9 7z"/>' };
$('vrh').innerHTML = `<div class="datum"><span id="datum"></span><small id="ostalo"></small></div><div class="snaga"><b id="snaga"></b>pol. snaga</div><div class="sat">${[0, 1, 2].map((n) => `<button data-a="brzina" data-v="${n}" aria-label="${['Pauza', 'Pusti vrijeme', 'Brže'][n]}"><svg viewBox="0 0 20 20">${ICON[n]}</svg></button>`).join('')}</div>`;
function top() {
  const gov = s.faza === 'vlada';
  document.querySelector('.sat').hidden = !gov;
  $('datum').textContent = gov ? big(date(s.mjesec)) : { kampanja: 'Kampanja', izbori: 'Izborna noć', pregovori: 'Pregovori' }[s.faza] || 'Kraj';
  $('ostalo').textContent = gov ? `${s.mandat}. mandat, još ${E.left(s)} mj.` : s.faza === 'kampanja' ? `tjedan ${Math.min(s.tjedan, P.WEEKS)} od ${P.WEEKS}` : s.faza === 'izbori' ? 'svi su glasovi prebrojani' : 'treba ti 76 ruku';
  $('snaga').textContent = Math.floor(s.snaga);
  document.querySelectorAll('.sat button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === (ui.prijedlog || ui.najava || s.pitanje ? 0 : ui.brzina)));
  const box = (ok, name, now) => `<div class="cilj ${ok ? 'ok' : ''}">${name}<b>${now}</b></div>`;
  const p = E.support(s), h = P.hands(s), k = s.obecanja.filter((id) => E.kept(s, id)).length, seats = P.poll(s);
  $('ciljevi').innerHTML = gov ? box(p >= E.WIN, 'Podrška', `${Math.round(p)} %`) + box(h >= P.MAJORITY, 'Sabor', `${h} / 76`) + box(E.balanced(s), 'Proračun', `${E.num(s.v.saldo)} / −3`) + box(k === 2, 'Obećanja', `${k} / 2`)
    : s.faza === 'kampanja' ? box(p >= E.WIN, 'Podrška', `${Math.round(p)} %`) + box(seats >= 60, 'Anketa', `${seats} mand.`) + box(s.kamp >= 0, 'Kampanja', minus(s.kamp)) + box(true, 'Tjedan', `${Math.min(s.tjedan, P.WEEKS)} / ${P.WEEKS}`)
      : box(s.vlastiti >= 60, 'HDZ', s.vlastiti) + box(P.talkHands(s) >= 76, 'Ruke', `${P.talkHands(s)} / 76`) + box(s.potpisi?.length, 'Potpisi', s.potpisi?.length || 0) + box(s.dojam >= 0, 'Dojam', minus(s.dojam || 0, 0));
}

/* ---------- news and tabs ---------- */
function news() {
  const x = ui.najava, last = s.vijesti[0], re = s.reakcija?.tekst && s.reakcija, away = s.pitanje && ui.kartica !== 'pitanje';
  $('vijest').className = x ? x.vrsta : '';
  $('vijest').innerHTML = x ? `<div><b>${x.tekst}</b><small>${x.opis || ''}</small></div><button class="gumb" id="nastavi" data-a="nastavi">Dalje</button>`
    : away ? '<div><b>Vrijeme čeka tvoj odgovor</b></div><button class="gumb" data-a="kartica" data-v="pitanje">Na pitanje</button>'
      : re ? `${photo(re.lik)}<div><small class="tamno">${re.tekst}</small></div>`
        : `<div><b>${last?.tekst || 'Kampanja počinje. Plakati su već krivo zalijepljeni.'}</b>${ui.brzina || ui.prijedlog || s.pitanje || s.faza !== 'vlada' ? '' : '<small>Vrijeme stoji. Pomakni polugu ili pritisni ▶.</small>'}</div>`;
  $('kartice').hidden = !['vlada', 'kampanja'].includes(s.faza);
  $('kartice').innerHTML = [['poluge', 'Poluge'], ['vlada', 'Vlada'], ['sabor', 'Sabor'], ['zasto', 'Zašto'], ['vijesti', 'Vijesti']].map(([id, n]) => `<button data-a="kartica" data-v="${id}" aria-pressed="${ui.kartica === id}">${n}</button>`).join('');
}
const tag = (v, good, text) => `<span class="${v * good > 0 ? 'plus' : 'minus'}">${text}</span>`;
function proposal(l) {
  if (ui.prijedlog?.id !== l.id) return '';
  const { na } = ui.prijedlog, c = E.cost(s, l.id, na), slow = l.brzina * (E.style(s, E.holder(l.id)).brzina || 1) < 0.15 ? ' Ova poluga djeluje polako.' : '';
  const said = {}, add = (n, text, good) => { (said[n] ??= []).push(tag(good, 1, text)); };
  for (const x of E.reactions(s, l.id, na)) add(E.nameOf(s, x.res), x.d > 0 ? 'za' : s.min[x.res].odnos + x.d <= E.QUITS ? 'protiv, napustit će Vladu' : 'protiv', x.d);
  for (const [n, v] of E.costParts(s, l.id, na).slice(1)) add(n, `cijena ${minus(v, 0)}`, -v);
  const need = P.needsVote(s, l.id, na), v = P.vote(s, l.id, na), stop = need && !v.prolazi;
  for (const k of P.crossed(s, l.id, na)) add(P.PARTNER[k].naziv, 'crvena crta', -1);
  const sabor = need ? `<p class="ljudi">Sabor: ${tag(v.prolazi ? 1 : -1, 1, `${v.za} ruku za`)}, treba 76.${v.protiv.length ? ` Protiv: ${v.protiv.map((k) => P.PARTNER[k].naziv).join(', ')}.` : ''}</p>` : '';
  const people = Object.entries(said).map(([n, x]) => `${n}: ${x.join(', ')}`);
  return `<div class="prijedlog"><p>${inYear()}${slow}</p>${people.length ? `<p class="ljudi">${people.join('<br>')}</p>` : ''}${sabor}${decide('Donesi', c, stop && 'Nema većine u Saboru')}</div>`;
}
const decide = (word, c, no) => `<div class="gumbi"><button class="gumb glavni" data-a="donesi" ${no || c > s.snaga ? 'disabled' : ''}>${no || (c > s.snaga ? `Premalo snage, treba ${c}` : `${word}, cijena ${c}`)}</button><button class="gumb" data-a="odustani">Odustani</button></div>`;
function inYear() {
  const p = preview(), parts = [];
  if (Math.abs(p.podrska) >= 0.1) parts.push(tag(p.podrska, 1, `podrška ${minus(p.podrska)}`));
  if (Math.abs(p.saldo) >= 0.05) parts.push(tag(p.saldo, 1, `proračun ${minus(p.saldo)}`));
  const size = (d) => Math.abs(p[d.id]) / (d.do - d.od), d = E.DIALS.filter((x) => x.id !== 'saldo').sort((x, y) => size(y) - size(x))[0];
  if (size(d) > 0.01) parts.push(tag(p[d.id], d.dobro, `${d.naziv.toLowerCase()} ${minus(p[d.id], d.id === 'cekanje' || d.id === 'odlazak' ? 0 : 1)}`));
  return `${p.n === 12 ? 'Za godinu dana' : 'Do izbora'}: ${parts.join(', ') || 'gotovo ništa'}. Ostalo piše na stroju.`;
}
const lever = (l) => { const n = s.p[l.id], v = ui.prijedlog?.id === l.id ? ui.prijedlog.na : n; return `<div class="poluga ${ui.prijedlog?.id === l.id ? 'otvorena' : ''}" id="p-${l.id}"><div class="red"><strong>${l.naziv}</strong><span>${l.pise(v)}</span></div><input type="range" id="r-${l.id}" min="${l.min}" max="${l.max}" step="1" value="${v}" data-v="${l.id}" aria-label="${l.naziv}" aria-valuetext="${l.pise(v)}"><div class="crtice">${Array.from({ length: l.max - l.min + 1 }, (_, i) => `<i class="${i + l.min === n ? 'sada' : ''}"></i>`).join('')}</div><div class="mjesto">${proposal(l)}</div></div>`; };

/* ---------- government ---------- */
const photo = (id) => `<span class="slika">${PORTRETI[id] || '<b>?</b>'}</span>`;
const styleName = (id) => E.STYLES[E.P[id].stil].ime[E.P[id].z];
const mood = (m) => { const o = Math.round(m.odnos), c = o < E.ANGRY ? 'los' : o < 45 ? 'mlak' : 'dobar'; return `<span class="odnos ${c}"><i><u style="width:${o}%"></u></i><small>${m.id ? (o < E.ANGRY ? 'prkosi' : o < 45 ? 'nezadovoljstvo' : o < 65 ? 'u redu' : 'odano') : ''}</small></span>`; };
const wishRow = (m) => (m.zelja ? `<div class="zelja">Želi: <b>${E.wishText(m.zelja)}</b> · još ${m.zelja.do - s.mjesec} mj.</div>` : '');
// The head of a ministry: who holds the levers below it. Touching it opens the person.
function head(res) {
  const m = s.min[res];
  return `<div class="celo" id="m-${res}"><button data-a="osoba" data-v="${res}">${photo(m.id)}<span class="tko"><small>${E.M[res].naziv}${E.P[m.id]?.stranka ? ` · ${P.PARTNER[E.P[m.id].stranka].naziv}` : ''}${s.prioritet === res ? ' · prioritet' : ''}</small><b>${E.nameOf(s, res)}</b><small>${m.id ? styleName(m.id) : 'Imenuj ministra'}</small></span>${m.id ? mood(m) : ''}</button>${wishRow(m)}</div>`;
}
const pct = (v) => `${minus(v * 100, 0)} %`;
function person(res) {
  const m = s.min[res], x = E.P[m.id], M = E.M[res], list = E.effectParts(s, res), total = E.effect(s, res), pool = E.candidates(s, res), k = E.critic(s, res), st = x && E.STYLES[x.stil];
  const act = (a, no, text) => `<button class="gumb" data-a="${a}" data-v="${res}" ${no ? 'disabled' : ''}>${no || text}</button>`;
  const candidate = (c) => { const on = ui.prijedlog?.lik === c.id, q = E.STYLES[c.stil]; return `<div class="kandidat ${on ? 'otvorena' : ''}"><div class="red2">${photo(c.id)}<span class="tko"><b>${c.ime}</b><small>${styleName(c.id)}</small></span></div><p>${c.opis}</p><p><span class="plus">+</span> ${q.plus}<br><span class="minus">−</span> ${q.minus}</p>${on ? `<p>${inYear()}</p><p class="sitno">Prvih šest mjeseci uhodava se i radi slabije.</p>${decide('Imenuj', E.replaceCost(s, res))}` : `<button class="gumb" data-a="kandidat" data-v="${c.id}">Pogledaj što bi se promijenilo</button>`}</div>`; };
  return `<button class="gumb natrag" data-a="ekipa">‹ Cijela Vlada</button>
  <section class="kartica">${x ? `<div class="red2 veliko">${photo(m.id)}<span class="tko"><small>${M.naziv}</small><b>${x.ime}</b><small>${styleName(m.id)}</small></span></div><p>${x.opis}</p><p><span class="plus">+</span> ${st.plus}<br><span class="minus">−</span> ${st.minus}</p>${wishRow(m)}` : `<h2>${M.naziv}: nema ministra</h2><p>Resor vode službenici i radi slabije. Imenuj nekoga.</p>`}</section>
  <section class="kartica"><div class="red"><h3>Učinak resora</h3><span class="${total >= 0 ? 'plus' : 'minus'}">${pct(total)}</span></div><p class="sitno">Nula je običan ministar. Ovdje to osjećaš kroz: ${M.sto}.</p><ul class="razlozi">${list.map(([n, v]) => `<li><span>${n}</span><i><u style="${v > 0 ? 'left' : 'right'}:50%;width:${Math.min(50, Math.abs(v) * 110)}%;background:${v > 0 ? 'var(--green)' : 'var(--red)'}"></u></i><b>${pct(v)}</b></li>`).join('') || '<li>Ništa posebno.</li>'}</ul>
  <div class="gumbi dva">${act('podrzi', E.backBlocked(s, res), `Javna podrška, cijena ${E.PEOPLE_COST.podrzi}`)}${act('prioritet', E.focusBlocked(s, res), `Vladin prioritet, cijena ${E.PEOPLE_COST.prioritet}`)}</div><p class="sitno">Podrška popravlja odnos. Prioritet diže učinak za 20 % i ubrzava resor, a ostali se malo naljute.</p></section>
  <h3>${x ? 'Tko bi mogao preuzeti resor' : 'Kandidati'}</h3>${x && pool.length ? `<p class="sitno">${k ? `Pazi: ${x.ime} nakon smjene godinu dana javno kritizira Vladu.` : `Odnos je dobar, pa bi ${x.ime} Vladu napustio bez buke.`.replace('napustio', x.z ? 'napustila' : 'napustio')} Tko ode, ne vraća se.${x.stranka ? ` Taj resor pripada partneru (${P.PARTNER[x.stranka].naziv}) i smjena može srušiti dogovor.` : ''}</p>` : ''}${pool.map(candidate).join('') || '<p class="sitno">Klupa je prazna. Čuvaj koga imaš.</p>'}`;
}
const team = () => `<p class="sitno">Ti si ${PREMIER.ime}, predsjednik Vlade. Ovih šest ljudi drži tvoje poluge. Dodirni nekoga za detalje i smjenu.</p>${E.MINISTRIES.map((m) => `<section class="kartica resor">${head(m.id)}<p class="ucinak">Učinak <b class="${E.effect(s, m.id) >= 0 ? 'plus' : 'minus'}">${pct(E.effect(s, m.id))}</b> · ${m.sto}</p></section>`).join('')}${s.kritika.length ? `<section class="kartica alarm"><h3>Kritiziraju te</h3><p>${s.kritika.map((k) => `${E.P[k.id].ime}, još ${k.do - s.mjesec} mj.`).join('<br>')}</p></section>` : ''}<button class="gumb" data-a="imena">Vlastita imena</button>`;

/* ---------- questions ---------- */
function chips(o) {
  const f = P.translate(s, o.u, P.topicOf(s.pitanje.id)), out = [], add = (v, name, good = 1, n = 0) => { if (v && Math.abs(v) >= (n === 2 ? 0.015 : n ? 0.05 : 0.5)) out.push(tag(v, good, `${name} ${minus(v, n === 2 ? 2 : n)}`)); };
  if (f.kamp !== undefined) { add(f.kamp, 'kampanja', 1, 1); add(f.snaga, 'pol. snaga', 1, 1); return out.join(' · ') || 'bez većih posljedica'; }
  add(f.biraci, 'birači', 1, 1); add(f.saldo, 'proračun', 1, 2); add(f.rast, 'rast', 1, 2); add(f.odlazak, 'odlazak', -1, 1);
  if (s.pitanje.uloge.partner) add(f.partner, P.PARTNER[s.pitanje.uloge.partner].naziv); if (s.faza === 'vlada') add(f.partneri, 'partneri', 1, 1); add(f.dojam, 'dojam u pregovorima', 1, 1); add(f.snaga, 'pol. snaga', 1, 1);
  return out.join(' · ') || 'bez većih posljedica';
}
const REASON = { sabor: () => 'partneri su nezadovoljni' };
function question() {
  if (!s.pitanje) return '';
  const q = P.PITANJA[s.pitanje.id], v = P.variant(s), who = P.person(s, v.d), z = s.pitanje.zasto, d = z && (E.K[z] || E.VOTERS.find((g) => g.id === z));
  const reason = z ? (REASON[z] ? REASON[z]() : `${d.naziv.toLowerCase()}, sada ${E.K[z] ? d.pise(s.v[z]) : `${Math.round(s.b[z])} %`}`) : '';
  return `<article class="kartica pitanje"><p class="sitno">${q.t}${q.a ? ', afera u nastavcima' : ''}${reason ? ` · Povod: ${reason}` : ''}</p><h2>${P.fill(s, q.n)}</h2><div class="red2">${photo(who)}<span class="tko"><b>${P.nameOf(who)}</b><small>${P.jobOf(s, who)}</small></span></div><p>${P.fill(s, v.s)}</p><p class="citat">${P.fill(s, v.p)}</p>
  <div class="odgovori">${v.o.map((o, i) => { const on = ui.prijedlog?.odg === i; return `<div class="${on ? 'otvorena' : ''}"><button data-a="biraj" data-v="${i}" aria-expanded="${on}">${P.fill(s, o.t)}</button>${on ? `<p>Odmah: ${chips(o)}</p>${s.faza === 'vlada' ? `<p>${inYear()}</p>` : ''}<button class="gumb glavni" data-a="odgovori" data-v="${i}">To je moj odgovor</button>` : ''}</div>`; }).join('')}</div></article>`;
}

/* ---------- election and talks ---------- */
const swatch = (id) => `<i class="boja" style="background:${party(id).boja}"></i>`;
const table = () => `<ul class="stranke">${ORDER.filter((id) => s.rezultat[id]).sort((a, b) => s.rezultat[b] - s.rezultat[a]).map((id) => `<li>${swatch(id)}<span>${party(id).naziv}</span><b>${s.rezultat[id]}</b></li>`).join('')}</ul>`;
const parts = (list) => `<ul class="razlozi">${list.map(([n, v]) => `<li><span>${n}</span><i><u style="${v > 0 ? 'left' : 'right'}:50%;width:${Math.min(50, Math.abs(v))}%;background:${v > 0 ? 'var(--green)' : 'var(--red)'}"></u></i><b>${n === 'Podrška birača' ? Math.round(v) : minus(v)}</b></li>`).join('')}</ul>`;
function night() {
  const over = s.mandat >= P.TERMS, can = P.possible(s), n = s.vlastiti, old = s.arhiva.at(-2)?.mandati;
  const title = n >= 66 ? 'Slavlje do zore, konfeti do proljeća' : n >= 60 ? 'Prvi smo, a sada treba i brojiti' : n >= 54 ? 'Pobjeda koja se slavi šapatom' : 'U stožeru se prvo ugasila glazba';
  return `<div class="naslovnica mala">${title}</div><section class="kartica"><h3>${n} ${n % 10 === 1 ? 'mandat' : 'mandata'} od 151${old ? `, prošli put ${old}` : ''}</h3><p>${over ? 'Treći mandat je iza tebe. Vrijeme je za knjigu memoara.' : can ? `Za Vladu treba 76 ruku. Nedostaje ih ${76 - n}, pa slijede pregovori.` : 'Ni sa svima koji s tobom žele razgovarati ne dolaziš do 76 ruku.'}</p>${table()}</section>
  <section class="kartica"><h3>Zašto baš toliko</h3>${parts(s.bodovi)}</section><button class="gumb glavni" data-a="${over || !can ? 'kraj' : 'naPantovcak'}">${over ? 'Pogledaj cijelu priču' : can ? 'Na razgovor na Pantovčak' : 'Predaj ključeve Banskih dvora'}</button>`;
}
const effectOf = (z) => (z.resor ? `Resor ${E.M[z.resor].cega} vodi ${E.P[z.osoba].ime}` : z.saldo ? `Proračun ${minus(z.saldo, 2)} %, dvije i pol godine` : z.poluga ? `${E.L[z.poluga[0]].naziv} ${z.poluga[1] > 0 ? 'gore' : 'dolje'}, rok 18 mj.` : `Politička snaga ${minus(z.snaga, 0)}`);
function talks() {
  const n = P.talkHands(s), can = P.possible(s);
  const one = (p) => {
    const m = P.seatsOf(s, p.id), signed = s.potpisi.includes(p.id), offer = s.ponuda[p.id] || [], x = P.interest(s, p.id), no = P.blockedBy(s, p.id);
    if (!m) return '';
    return `<section class="kartica stranka ${signed ? 'potpis' : ''}" id="s-${p.id}"><div class="red2">${photo(p.lik)}<span class="tko"><small>${P.nameOf(p.lik)}</small><b>${p.naziv}</b></span><b class="ruke">${m}</b></div>${no ? `<p>Ne sjedi za isti stol kao ${P.PARTNER[no].naziv}.</p>` : `<p class="citat">${p.uvod}</p><div class="zahtjevi">${p.zahtjevi.map((z) => { const busy = z.resor && P.taken(s, z); return `<button data-a="ponudi" data-v="${p.id}:${z.id}" aria-pressed="${offer.includes(z.id)}" ${signed || busy ? 'disabled' : ''}><b>${z.tekst}</b><small>${busy ? 'Resor je već obećan' : effectOf(z)}</small></button>`; }).join('')}</div><div class="spremnost"><i><u style="width:${Math.max(0, Math.min(100, (x / P.SIGN) * 100))}%"></u></i><small>${signed ? 'Potpisano' : x >= P.SIGN ? 'Spremni su potpisati' : `Još ${P.SIGN - x} do potpisa`}</small></div><p class="sitno">Crvena crta: ${p.crta[2]}.${p.pamti ? ' Pamte svako prošlo obećanje koje je ispunjeno.' : ''}</p><button class="gumb ${signed ? '' : 'glavni'}" data-a="potpisi" data-v="${p.id}" ${signed || P.canSign(s, p.id) ? '' : 'disabled'}>${signed ? 'Povuci potpis' : 'Potpiši sporazum'}</button>`}</section>`;
  };
  return `<p class="sitno">Prihvati zahtjeve dok stranka ne bude spremna potpisati. Sve što obećaš platit ćeš tijekom mandata.</p>${P.PARTNERS.map(one).join('')}<div class="dno"><button class="gumb glavni" data-a="sastavi" ${n >= 76 ? '' : 'disabled'}>${n >= 76 ? `Sastavi Vladu, ${n} ruku` : `Nedostaje ${76 - n} ruku`}</button><button class="gumb" data-a="kraj">Odlazim u oporbu</button></div>`;
}
function saborTab() {
  if (s.faza !== 'vlada') return '<p>Sabor je raspušten. Nakon izbora ovdje će biti tvoji partneri.</p>';
  const h = P.hands(s), out = P.PARTNERS.filter((p) => !s.partneri[p.id] && P.seatsOf(s, p.id));
  return `<section class="kartica tamna">${chamber(seatsNow(), ['HDZ', ...Object.keys(s.partneri)], `${h} / 76`, 'ruku za Vladu')}</section><p class="sitno">Porezi i rezovi prolaze samo sa 76 ruku. Da su izbori danas, tvoja bi stranka imala ${P.poll(s)} mandata.</p>`
    + (s.manjina ? `<section class="kartica alarm"><h3>Vlada nema većinu</h3><p>Još ${5 - s.manjina} mj. do pada. Popravi odnose ili pozovi nekoga u većinu.</p></section>` : '')
    + Object.entries(s.partneri).map(([id, p]) => { const q = P.PARTNER[id], no = P.meetBlocked(s, id); return `<section class="kartica stranka"><div class="red2">${photo(q.lik)}<span class="tko"><small>${P.nameOf(q.lik)}</small><b>${q.naziv}, ${p.mandati}</b></span>${mood({ id, odnos: p.odnos })}</div><p class="sitno">Crvena crta: ${q.crta[2]}.</p>${p.uvjeti.map((u) => `<div class="zelja">Dogovor: <b>${u.tekst}</b> (${E.L[u.poluga].naziv}: ${E.L[u.poluga].pise(u.na)}) · još ${u.do - s.mjesec} mj.</div>`).join('')}<button class="gumb" data-a="sastanak" data-v="${id}" ${no ? 'disabled' : ''}>${no || `Sastanak uz kavu, cijena ${P.MEET}`}</button></section>`; }).join('')
    + (out.length ? `<h3>Izvan većine</h3>${out.map((q) => { const no = P.inviteBlocked(s, q.id); return `<section class="kartica stranka"><div class="red2">${photo(q.lik)}<span class="tko"><small>${P.nameOf(q.lik)}</small><b>${q.naziv}, ${P.seatsOf(s, q.id)}</b></span></div><button class="gumb" data-a="pozovi" data-v="${q.id}" ${no ? 'disabled' : ''}>${no || `Pozovi u većinu, cijena ${P.INVITE}`}</button>${no ? '' : '<p class="sitno">Ulaze sa svim svojim zahtjevima.</p>'}</section>`; }).join('')}` : '');
}
const alarms = () => s.stanja.map((id) => `<div class="kartica alarm"><h3>${E.STATE[id].naziv}</h3><p>${E.STATE[id].opis}</p></div>`).join('');

function line(id, goal) {
  const a = s.povijest.map((x) => x[id]), all = goal === undefined ? a : [...a, goal], lo = Math.min(...all), hi = Math.max(...all, lo + 1), y = (v) => (70 - ((v - lo) / (hi - lo)) * 66).toFixed(1);
  return `<svg class="graf" viewBox="0 0 ${Math.max(E.MONTHS, a.length - 1)} 74" preserveAspectRatio="none" role="img" aria-label="Kretanje kroz mandat">${goal === undefined ? '' : `<line x1="0" x2="${Math.max(E.MONTHS, a.length - 1)}" y1="${y(goal)}" y2="${y(goal)}"/>`}<path d="M${a.map((v, i) => `${i} ${y(v)}`).join('L')}"/></svg>`;
}
function whyTab() {
  const id = ui.zasto, d = E.K[id], g = E.VOTERS.find((x) => x.id === id), good = d?.dobro || 1, round = id === 'cekanje' || id === 'odlazak' || g ? 0 : 1;
  const parts = E.why(s, id), base = parts[0][1], rows = parts.slice(1).filter(([, v]) => Math.abs(v) >= (round ? 0.05 : 0.5)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), max = Math.max(...rows.map(([, v]) => Math.abs(v)), 0.01);
  const now = d ? d.pise(s.v[id]) : `${Math.round(s.b[id])} %`, goal = parts.reduce((t, [, v]) => t + v, 0);
  const goalText = d ? d.pise(goal) : `${Math.round(goal)} %`;
  return `<div class="birac">${[...E.DIALS, ...E.VOTERS].map((x) => `<button data-a="zasto" data-v="${x.id}" aria-pressed="${x.id === id}">${x.naziv}</button>`).join('')}</div>
  <section class="kartica"><div class="red"><h2>${(d || g).naziv}</h2><span>${now}</span></div><p>${d ? d.opis : `Čine ${Math.round(g.udio * 100)} % birača.`} ${goalText === now ? 'Ako ništa ne diraš, ostaje tako.' : `Ako ništa ne diraš, ide prema <b>${goalText}</b>.`}</p>${line(id, d ? d.crta : E.WIN)}<p class="sitno">Crvena crta: ${d ? `granica, ${d.pise(d.crta)}` : `${E.WIN} %`}</p></section>
  <section class="kartica"><h3>Što ga pomiče</h3><p class="sitno">Polazna vrijednost je ${d ? d.pise(base) : `${Math.round(base)} %`}. Zeleno je dobro za tebe, crveno nije.</p><ul class="razlozi">${rows.map(([n, v]) => { const w = (Math.abs(v) / max) * 50; return `<li><span>${n}</span><i><u style="${v > 0 ? 'left' : 'right'}:50%;width:${w}%;background:${v * good > 0 ? 'var(--green)' : 'var(--red)'}"></u></i><b>${minus(v, round)}</b></li>`; }).join('') || '<li>Zasad ništa.</li>'}</ul></section>`;
}
const quick = () => `<h3>Brzi potezi</h3><p class="sitno">Mjere za teške trenutke. Ne rješavaju uzrok.</p>${E.MEASURES.map((m) => { const no = E.measureBlocked(s, m.id); return `<section class="kartica"><h2>${m.naziv}</h2><p>${m.opis}</p><button class="gumb glavni" data-a="mjera" data-v="${m.id}" ${no ? 'disabled' : ''}>${no || `Učini, cijena ${m.cijena}`}</button></section>`; }).join('')}`;
const TAB = {
  poluge: () => `${alarms()}${E.MINISTRIES.map((m) => `<section class="resor kartica">${head(m.id)}${m.poluge.map((id) => lever(E.L[id])).join('')}</section>`).join('')}${quick()}`,
  vlada: () => (ui.osoba ? person(ui.osoba) : team()),
  zasto: whyTab,
  sabor: saborTab,
  pitanje: question,
  vijesti: () => `<ul class="vijesti">${s.vijesti.map((x) => `<li><small>${big(date(x.mjesec))}</small>${x.tekst}</li>`).join('') || '<li>Još nema vijesti. Uživaj dok traje.</li>'}</ul>${s.odgovori.length ? `<h3>Tvoji odgovori</h3><ul class="vijesti">${s.odgovori.map((x) => `<li><small>${x.naslov}</small>${x.tekst}</li>`).join('')}</ul>` : ''}`,
};
const panel = () => { const x = $('tijelo').querySelector('.birac')?.scrollLeft; $('tijelo').innerHTML = s.faza === 'izbori' ? night() : s.faza === 'pregovori' && !s.pitanje ? talks() : s.faza === 'kampanja' && ui.kartica === 'poluge' ? '<p>U kampanji poluge miruju. Odluke čekaju novu Vladu.</p>' : TAB[ui.kartica](); if (x && ui.kartica === 'zasto') $('tijelo').querySelector('.birac').scrollLeft = x; };
function render(all = true) {
  if (ui.kartica === 'pitanje' && !s.pitanje) ui.kartica = 'poluge';
  $('app').dataset.faza = s.faza;
  top(); machine(); news();
  if (all || ui.kartica !== 'poluge') panel();
  else for (const { id } of E.MINISTRIES) { const el = $(`m-${id}`), html = head(id); if (el && ui.glave?.[id] !== html) { el.outerHTML = html; ui.glave = { ...ui.glave, [id]: html }; } }
  save();
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ s, ui })); } catch { /* private window */ } };

/* ---------- time ---------- */
function run() {
  clearTimeout(timer);
  if (!ui.brzina || ui.prijedlog || ui.najava || s.pitanje || s.faza !== 'vlada' || $('prozor').open) return;
  timer = setTimeout(() => {
    if (!document.hidden) {
      const before = s.stanja.join(), x = E.tick(s);
      if (x.length) ui.najava = x.find((n) => n.vrsta === 'lose') || x[0];
      if (x.length || s.vijesti[0]?.mjesec === s.mjesec) s.reakcija = null;
      if (s.pitanje) { ui.kartica = 'pitanje'; ui.osoba = null; }
      const y = s.pitanje ? 0 : $('tijelo').scrollTop;
      render(before !== s.stanja.join());
      $('tijelo').scrollTop = y;
      if (s.faza === 'kampanja') { ui.najava = null; intro(); render(); return; }
    }
    run();
  }, PACE[ui.brzina]);
}

/* ---------- windows ---------- */
function open(html) { const d = $('prozor'); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
const close = () => { $('prozor').close(); $('prozor').innerHTML = ''; };
const pickPromises = () => `<div class="obecanja">${E.PROMISES.map((d) => `<button data-a="obecaj" data-v="${d.id}" aria-pressed="${s.obecanja.includes(d.id)}">${d.cilj} <small class="sada">(sada ${d.pise(s.v[d.id])})</small></button>`).join('')}</div>`;
const mark = (ok, t) => `<li class="${ok ? 'ok' : ''}"><b>${ok ? 'Uspjeh' : 'Ne'}</b><span>${t}</span></li>`;
const teamAtEnd = () => `<div class="ekipa">${E.MINISTRIES.map((m) => `<div>${photo(s.min[m.id].id)}<b>${E.nameOf(s, m.id)}</b><small>učinak ${pct(E.effect(s, m.id))}</small></div>`).join('')}</div>`;
// Opens every campaign: the first time with the rules, later with the account of the term.
function intro() {
  const start = `<button class="gumb glavni" id="pocni" data-a="pocni" ${s.obecanja.length === 2 ? '' : 'disabled'}>${s.obecanja.length === 2 ? 'U kampanju' : `Odaberi još ${2 - s.obecanja.length}`}</button>`;
  if (!s.mandat) { open(`<h2>Država kao stroj</h2><p>Ti si premijer ${PREMIER.ime}. Pred tobom su izbori, pregovori o većini i četiri godine vladanja, pa sve ispočetka, <b>do tri mandata</b>.</p><p>U Vladi pomičeš <b>poluge</b>, a vrijeme teče. Stanje stroja donosi <b>pitanja</b> na tvoj stol, a tvoji odgovori opet pomiču stroj.</p><p>Birači će ti brojiti dva obećanja. Na stroju ih označava zvjezdica. Koja biraš?</p>${pickPromises()}${start}<button class="gumb" data-a="imena">Vlastita imena</button>`); return; }
  const r = s.racun, p = E.support(s);
  open(`<p class="sitno">${r.prijevremeni ? 'Prijevremeni izbori' : `Kraj ${s.mandat}. mandata`}</p><div class="naslovnica">${r.prijevremeni ? 'Vlada pala, stolice još tople' : r.kept.length === 2 ? 'Obećano, učinjeno, izmjereno' : r.kept.length ? 'Pola obećanja živo i zdravo' : 'Obećanja ostala na plakatu'}</div>${r.prijevremeni ? `<p>${r.prijevremeni}</p>` : ''}<ul class="ocjene">${mark(p >= E.WIN, `Podrška ${Math.round(p)} %.`)}${mark(E.balanced(s), `Proračun ${E.num(s.v.saldo)} %, a granica je −3 %.`)}${r.od.map((id) => mark(r.kept.includes(id), `${E.K[id].cilj}: na kraju ${E.K[id].pise(s.v[id])}.`)).join('')}</ul><h3>Podrška do danas</h3>${line('podrska', E.WIN)}<h3 style="margin-top:14px">Što obećavaš sada?</h3>${pickPromises()}${start}`);
}
function finish() {
  const n = s.mandat, last = s.arhiva.at(-1), months = s.arhiva.reduce((t, x) => t + x.do - x.od, 0);
  const title = n >= 3 ? 'Tri mandata, jedna fotelja, novi tapecirung' : n === 2 ? 'Dva mandata i dugačak ispraćaj' : n === 1 ? 'Jedan mandat, dva sanduka fascikala' : 'Najkraća primopredaja u povijesti';
  const kept = s.arhiva.reduce((t, x) => t + x.obecanja, 0), all = s.arhiva.reduce((t, x) => t + x.od2, 0);
  open(`<p class="sitno">${last ? `Zadnji izbori: ${last.mandati} mandata` : ''}</p><div class="naslovnica">${title}</div><ul class="ocjene">${mark(n >= 3, `Mandata na vlasti: ${n} od ${P.TERMS}, ukupno ${months} mj.`)}${mark(all && kept / all >= 0.5, `Ispunjena obećanja: ${kept} od ${all}.`)}${mark(E.balanced(s), `Proračun koji ostavljaš: ${E.num(s.v.saldo)} %.`)}</ul><h3>Izbori</h3><ul class="stranke">${s.arhiva.map((x, i) => `<li><i class="boja" style="background:${P.OWN.boja}"></i><span>${i + 1}. izbori${x.prijevremeni ? ', prijevremeni' : ''}</span><b>${x.mandati}</b></li>`).join('')}</ul><h3 style="margin-top:14px">Podrška kroz godine</h3>${line('podrska', E.WIN)}<h3 style="margin-top:14px">Vlada na kraju</h3>${teamAtEnd()}<button class="gumb glavni" data-a="ispocetka">Igraj ponovno</button>`);
}
const readNames = () => { try { return localStorage.getItem(NAMES_KEY) || ''; } catch { return ''; } };
const names = () => open(`<h2>Vlastita imena</h2><p>U svaki red upiši ime iz igre, znak = i svoje ime. Možeš zalijepiti i cijeli popis iz prave igre, uzet će se samo imena koja ovdje postoje. Vide se samo u ovom pregledniku.</p><textarea id="popis" rows="8" aria-label="Popis imena" placeholder="Tomislav Ćorak = Ime Prezime"></textarea><div class="gumbi"><button class="gumb glavni" data-a="spremiImena">Spremi</button><button class="gumb" data-a="zatvori">Odustani</button></div>`) || ($('popis').value = readNames());

/* ---------- input ---------- */
const ACT = {
  brzina: (v) => { if (ui.najava) ui.najava = null; if (+v) ui.prijedlog = null; ui.brzina = +v; },
  nastavi: () => { ui.najava = null; },
  kartica: (v) => { ui.kartica = v; ui.osoba = null; ui.prijedlog = null; $('tijelo').scrollTop = 0; },
  zasto: (v) => { ui.kartica = 'zasto'; ui.zasto = v; ui.prijedlog = null; },
  donesi: () => { const x = ui.prijedlog; ui.prijedlog = null; if (apply(s, x) && x.lik) $('tijelo').scrollTop = 0; },
  osoba: (v) => { ui.kartica = 'vlada'; ui.osoba = v; ui.prijedlog = null; },
  ekipa: () => { ui.osoba = null; ui.prijedlog = null; },
  kandidat: (v) => { ui.prijedlog = { res: ui.osoba, lik: v }; },
  podrzi: (v) => { E.back(s, v); },
  prioritet: (v) => { E.focus(s, v); },
  imena: () => { ui.brzina = 0; names(); },
  spremiImena: () => { const v = $('popis').value; try { localStorage.setItem(NAMES_KEY, v); } catch { /* private window */ } applyNames(v, P.LIKOVI); close(); if (!ui.uvod) intro(); },
  zatvori: () => { close(); if (!ui.uvod) intro(); },
  odustani: () => { ui.prijedlog = null; },
  mjera: (v) => { E.measure(s, v); },
  obecaj: (v) => { s.obecanja = s.obecanja.includes(v) ? s.obecanja.filter((x) => x !== v) : [...s.obecanja, v].slice(-2); intro(); $('prozor').querySelector(`[data-v="${v}"]`)?.focus(); },
  pocni: () => { ui.uvod = true; close(); if (!s.pitanje && s.faza === 'kampanja') P.campaignQuestion(s); ui.kartica = 'pitanje'; },
  biraj: (v) => { ui.prijedlog = ui.prijedlog?.odg === +v ? null : { odg: +v }; },
  odgovori: (v) => { ui.prijedlog = null; ui.najava = null; P.answer(s, +v); ui.kartica = s.pitanje ? 'pitanje' : 'poluge'; $('tijelo').scrollTop = 0; },
  naPantovcak: () => { P.toTalks(s); ui.kartica = 'pitanje'; $('tijelo').scrollTop = 0; },
  ponudi: (v) => { P.toggleOffer(s, ...v.split(':')); },
  potpisi: (v) => { P.sign(s, v); },
  sastavi: () => { if (P.formGovernment(s)) { ui.kartica = 'poluge'; s.reakcija = null; $('tijelo').scrollTop = 0; } },
  sastanak: (v) => { P.meet(s, v); },
  pozovi: (v) => { P.invite(s, v); },
  kraj: () => { s.faza = 'kraj'; finish(); },
  ispocetka: () => { fresh(); close(); intro(); },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const y = $('tijelo').scrollTop, { a, v } = b.dataset;
  ACT[a](v);
  render();
  if (['osoba', 'ekipa', 'odgovori', 'naPantovcak', 'sastavi', 'pocni'].includes(a)) $('tijelo').scrollTop = 0; else if (!['kartica', 'zasto'].includes(a) && !(a === 'donesi' && ui.kartica === 'vlada')) $('tijelo').scrollTop = y;
  if (a === 'biraj') $('tijelo').querySelector('.odgovori .otvorena')?.scrollIntoView({ block: 'nearest' });
  if (a === 'zasto') { $('tijelo').scrollTop = 0; $('tijelo').querySelector('.birac [aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  run();
});
// Moving a lever opens a proposal. The slider itself is never redrawn while a finger is on it.
document.addEventListener('input', (e) => {
  const id = e.target.dataset?.v, l = E.L[id];
  if (!l) return;
  const na = +e.target.value, old = ui.prijedlog?.id;
  ui.prijedlog = na === s.p[id] ? null : { id, na };
  if (old && old !== id && $(`p-${old}`)) $(`p-${old}`).outerHTML = lever(E.L[old]);
  const box = $(`p-${id}`);
  box.classList.toggle('otvorena', !!ui.prijedlog);
  box.querySelector('.red span').textContent = l.pise(na);
  e.target.setAttribute('aria-valuetext', l.pise(na));
  box.querySelector('.mjesto').innerHTML = proposal(l);
  top(); machine(); news(); run();
});
document.addEventListener('change', (e) => { if (E.L[e.target.dataset?.v] && ui.prijedlog) $(`p-${e.target.dataset.v}`).scrollIntoView({ block: 'nearest' }); });
document.addEventListener('keydown', (e) => {
  const g = e.target.closest?.('g[data-a]');
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (e.key === ' ' && !e.target.closest?.('button,input,textarea') && !$('prozor').open) { e.preventDefault(); ACT.brzina(ui.brzina ? 0 : 1); render(); run(); }
});
$('prozor').addEventListener('cancel', (e) => e.preventDefault());

function fresh() { s = E.fresh((Date.now() ^ (Math.random() * 1e9)) | 0); ui = { kartica: 'pitanje', zasto: 'saldo', brzina: 0, osoba: null, prijedlog: null, najava: null, uvod: false }; }
function start(data) {
  applyNames(readNames(), P.LIKOVI);
  let old = data?.s ? data : null;
  if (!old) try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing saved */ }
  if (old?.s?.arhiva && old.ui) { ({ s, ui } = old); ui.brzina = 0; ui.prijedlog = null; } else fresh();
  render();
  if (s.faza === 'kraj') finish(); else if (!ui.uvod || (s.faza === 'kampanja' && !s.pitanje)) intro();
}
window.claude?.hot?.snapshot?.(() => ({ s, ui }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
