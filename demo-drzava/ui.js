// Draws the demo and turns touches into calls of engine.js.
import * as E from './engine.js';
import { PREMIER, applyNames } from './ljudi.js';
import { PORTRETI } from './portreti.js';

const $ = (id) => document.getElementById(id);
const KEY = 'drzava-kao-stroj-vlada', NAMES_KEY = 'drzava-imena', PACE = { 1: 1900, 2: 750 };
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
const dial = (d) => { const [x, y] = AT[d.id], c = place(d, d.crta), up = d.dobro > 0; return `<g class="brojac" id="b-${d.id}" data-a="zasto" data-v="${d.id}" role="button" tabindex="0" aria-label="${d.naziv}" transform="translate(${x} ${y})"><rect x="-50" y="-42" width="100" height="80" fill="transparent"/><path class="kuciste" d="M-33 5V0A33 33 0 0 1 33 0V5Z"/><path class="${up ? 'lose' : 'dobro'}" d="${arc(25, 0.03, c)}"/><path class="${up ? 'dobro' : 'lose'}" d="${arc(25, c, 0.97)}"/><line class="igla" x1="0" y1="0" x2="-22" y2="0"/><circle r="3.6" fill="#1b2130"/><text class="v" y="20"></text><text y="34">${d.naziv}</text><text class="promjena" x="46" y="-12"></text></g>`; };
const HEAD = {
  umirovljenici: ['#f0cfb1', '<path d="M-14 -4Q-15 -18 0 -18Q15 -18 14 -4Q10 -11 0 -11Q-10 -11 -14 -4Z" fill="#c9cbd0"/><g fill="none" stroke="#1b2130" stroke-width="1.4"><circle cx="-5" cy="-1" r="4"/><circle cx="5" cy="-1" r="4"/></g>'],
  radnici: ['#dba983', '<path d="M-17 -6H17Q15 -10 13 -10Q12 -20 0 -20Q-12 -20 -13 -10Q-15 -10 -17 -6Z" fill="#e3b04b"/>'],
  poduzetnici: ['#f3d6bb', '<path d="M-14 -3Q-16 -17 -2 -17Q15 -18 14 -3Q10 -10 -4 -11Q-12 -9 -14 -3Z" fill="#4c3020"/><path d="M0 14L-4 19L0 27L4 19Z" fill="#cf4b3d"/>'],
  mladi: ['#ecc3a0', '<path d="M-14 -6Q-13 -19 0 -19Q13 -19 14 -6Z" fill="#3b78bd"/><path d="M8 -7H22Q20 -11 13 -11Z" fill="#2b5c96"/>'],
  javni: ['#e5b591', '<path d="M-15 6Q-18 -19 0 -18Q18 -19 15 6Q12 -8 0 -10Q-12 -8 -15 6Z" fill="#7d3820"/>'],
};
const face = (g) => { const [x, y] = AT[g.id], [skin, hat] = HEAD[g.id]; return `<g class="lice" id="b-${g.id}" data-a="zasto" data-v="${g.id}" role="button" tabindex="0" aria-label="${g.naziv}" transform="translate(${x} ${y})"><rect x="-35" y="-28" width="70" height="80" fill="transparent"/><path d="M-18 26Q-17 13 0 13Q17 13 18 26Z" fill="#475472"/><circle class="koza" r="14.5" fill="${skin}"/>${hat}<circle cx="-5" cy="-1" r="1.6" fill="#1b2130"/><circle cx="5" cy="-1" r="1.6" fill="#1b2130"/><path class="usta"/><text class="v" x="0" y="41"></text><text y="55">${g.kratko}</text><text class="promjena" x="25" y="-12"></text></g>`; };
$('stroj').innerHTML = `<svg viewBox="0 0 360 266" role="group" aria-label="Brojčanici i birači">${PIPES.map((p) => `<path class="cijev" data-p="${p.join('-')}" d="${pipe(p)}"/>`).join('')}${E.DIALS.map(dial).join('')}${E.VOTERS.map(face).join('')}</svg>`;

function machine() {
  const old = s.povijest.at(-4) || s.povijest[0], plan = ui.prijedlog && preview();
  const moved = {}, scale = (id) => (E.K[id] ? (E.K[id].do - E.K[id].od) / 100 : 1);
  for (const d of [...E.DIALS, ...E.VOTERS]) {
    const id = d.id, now = E.K[id] ? s.v[id] : s.b[id], el = $(`b-${id}`), delta = plan ? plan[id] : 0;
    moved[id] = plan ? Math.abs(delta) > scale(id) * 0.8 : Math.abs(now - old[id]) > scale(id) * 2;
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
const apply = (t, x) => (x.lik ? E.appoint(t, x.res, x.lik) : E.set(t, x.id, x.na));
function preview() {
  const n = Math.max(1, Math.min(12, E.MONTHS - s.mjesec));
  const a = E.ahead(s, n), b = E.ahead(s, n, (t) => apply(t, ui.prijedlog));
  return { ...Object.fromEntries(E.DIALS.map((d) => [d.id, b.v[d.id] - a.v[d.id]])), ...Object.fromEntries(E.VOTERS.map((g) => [g.id, b.b[g.id] - a.b[g.id]])), podrska: E.support(b) - E.support(a), n };
}

/* ---------- top ---------- */
const ICON = { 0: '<path d="M5 3h5v14H5zM12 3h5v14h-5z"/>', 1: '<path d="M5 2l13 8-13 8z"/>', 2: '<path d="M1 3l9 7-9 7zM10 3l9 7-9 7z"/>' };
$('vrh').innerHTML = `<div class="datum"><span id="datum"></span><small id="ostalo"></small></div><div class="snaga"><b id="snaga"></b>pol. snaga</div><div class="sat">${[0, 1, 2].map((n) => `<button data-a="brzina" data-v="${n}" aria-label="${['Pauza', 'Pusti vrijeme', 'Brže'][n]}"><svg viewBox="0 0 20 20">${ICON[n]}</svg></button>`).join('')}</div>`;
function top() {
  $('datum').textContent = big(date(s.mjesec));
  $('ostalo').textContent = s.mjesec < E.MONTHS ? `izbori za ${E.MONTHS - s.mjesec} mj.` : 'dan izbora';
  $('snaga').textContent = Math.floor(s.snaga);
  document.querySelectorAll('.sat button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === (ui.prijedlog || ui.najava ? 0 : ui.brzina)));
  const box = (ok, name, now) => `<div class="cilj ${ok ? 'ok' : ''}">${name}<b>${now}</b></div>`;
  const p = E.support(s);
  $('ciljevi').innerHTML = box(p >= E.WIN, 'Podrška', `${Math.round(p)} / ${E.WIN}`) + box(E.balanced(s), 'Proračun', `${E.num(s.v.saldo)} / −3`)
    + s.obecanja.map((id) => box(E.kept(s, id), id === 'najam' ? 'Stanovi' : E.K[id].naziv, `${id === 'cekanje' || id === 'odlazak' ? Math.round(s.v[id]) : E.num(s.v[id])} / ${String(E.K[id].crta).replace('.', ',')}`)).join('');
}

/* ---------- news and tabs ---------- */
function news() {
  const x = ui.najava, last = s.vijesti[0];
  $('vijest').className = x ? x.vrsta : '';
  $('vijest').innerHTML = x ? `<div><b>${x.tekst}</b><small>${x.opis || ''}</small></div><button class="gumb" id="nastavi" data-a="nastavi">Dalje</button>`
    : `<div>${last ? `<b>${last.tekst}</b>` : '<b>Vlada je položila prisegu. Stroj čeka.</b>'}${ui.brzina || ui.prijedlog ? '' : '<small>Vrijeme stoji. Pomakni polugu ili pritisni ▶.</small>'}</div>`;
  $('kartice').innerHTML = [['poluge', 'Poluge'], ['vlada', 'Vlada'], ['zasto', 'Zašto'], ['mjere', 'Mjere'], ['vijesti', 'Vijesti']].map(([id, n]) => `<button data-a="kartica" data-v="${id}" aria-pressed="${ui.kartica === id}">${n}</button>`).join('');
}
const tag = (v, good, text) => `<span class="${v * good > 0 ? 'plus' : 'minus'}">${text}</span>`;
function proposal(l) {
  if (ui.prijedlog?.id !== l.id) return '';
  const { na } = ui.prijedlog, c = E.cost(s, l.id, na), slow = l.brzina * (E.style(s, E.holder(l.id)).brzina || 1) < 0.15 ? ' Ova poluga djeluje polako.' : '';
  const said = {}, add = (n, text, good) => { (said[n] ??= []).push(tag(good, 1, text)); };
  for (const x of E.reactions(s, l.id, na)) add(E.nameOf(s, x.res), x.d > 0 ? 'za' : s.min[x.res].odnos + x.d <= E.QUITS ? 'protiv, napustit će Vladu' : 'protiv', x.d);
  for (const [n, v] of E.costParts(s, l.id, na).slice(1)) add(n, `cijena ${minus(v, 0)}`, -v);
  const people = Object.entries(said).map(([n, x]) => `${n}: ${x.join(', ')}`);
  return `<div class="prijedlog"><p>${inYear()}${slow}</p>${people.length ? `<p class="ljudi">${people.join('<br>')}</p>` : ''}${decide('Donesi', c)}</div>`;
}
const decide = (word, c) => `<div class="gumbi"><button class="gumb glavni" data-a="donesi" ${c > s.snaga ? 'disabled' : ''}>${c > s.snaga ? `Premalo snage, treba ${c}` : `${word}, cijena ${c}`}</button><button class="gumb" data-a="odustani">Odustani</button></div>`;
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
  return `<div class="celo" id="m-${res}"><button data-a="osoba" data-v="${res}">${photo(m.id)}<span class="tko"><small>${E.M[res].naziv}${s.prioritet === res ? ' · prioritet' : ''}</small><b>${E.nameOf(s, res)}</b><small>${m.id ? styleName(m.id) : 'Imenuj ministra'}</small></span>${m.id ? mood(m) : ''}</button>${wishRow(m)}</div>`;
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
  <h3>${x ? 'Tko bi mogao preuzeti resor' : 'Kandidati'}</h3>${x && pool.length ? `<p class="sitno">${k ? `Pazi: ${x.ime} nakon smjene godinu dana javno kritizira Vladu.` : `Odnos je dobar, pa bi ${x.ime} Vladu napustio bez buke.`.replace('napustio', x.z ? 'napustila' : 'napustio')} Tko ode, ne vraća se.</p>` : ''}${pool.map(candidate).join('') || '<p class="sitno">Klupa je prazna. Čuvaj koga imaš.</p>'}`;
}
const team = () => `<p class="sitno">Ti si ${PREMIER.ime}, predsjednik Vlade. Ovih šest ljudi drži tvoje poluge. Dodirni nekoga za detalje i smjenu.</p>${E.MINISTRIES.map((m) => `<section class="kartica resor">${head(m.id)}<p class="ucinak">Učinak <b class="${E.effect(s, m.id) >= 0 ? 'plus' : 'minus'}">${pct(E.effect(s, m.id))}</b> · ${m.sto}</p></section>`).join('')}${s.kritika.length ? `<section class="kartica alarm"><h3>Kritiziraju te</h3><p>${s.kritika.map((k) => `${E.P[k.id].ime}, još ${k.do - s.mjesec} mj.`).join('<br>')}</p></section>` : ''}<button class="gumb" data-a="imena">Vlastita imena</button>`;
const alarms = () => s.stanja.map((id) => `<div class="kartica alarm"><h3>${E.STATE[id].naziv}</h3><p>${E.STATE[id].opis}</p></div>`).join('');

function line(id, goal) {
  const a = s.povijest.map((x) => x[id]), all = goal === undefined ? a : [...a, goal], lo = Math.min(...all), hi = Math.max(...all, lo + 1), y = (v) => (70 - ((v - lo) / (hi - lo)) * 66).toFixed(1);
  return `<svg class="graf" viewBox="0 0 ${E.MONTHS} 74" preserveAspectRatio="none" role="img" aria-label="Kretanje kroz mandat">${goal === undefined ? '' : `<line x1="0" x2="${E.MONTHS}" y1="${y(goal)}" y2="${y(goal)}"/>`}<path d="M${a.map((v, i) => `${i} ${y(v)}`).join('L')}"/></svg>`;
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
const TAB = {
  poluge: () => `${alarms()}${E.MINISTRIES.map((m) => `<section class="resor kartica">${head(m.id)}${m.poluge.map((id) => lever(E.L[id])).join('')}</section>`).join('')}`,
  vlada: () => (ui.osoba ? person(ui.osoba) : team()),
  zasto: whyTab,
  mjere: () => `<p class="sitno">Brzi potezi za teške trenutke. Ne rješavaju uzrok.</p>${E.MEASURES.map((m) => { const no = E.measureBlocked(s, m.id); return `<section class="kartica"><h2>${m.naziv}</h2><p>${m.opis}</p><button class="gumb glavni" data-a="mjera" data-v="${m.id}" ${no ? 'disabled' : ''}>${no || `Učini, cijena ${m.cijena}`}</button></section>`; }).join('')}`,
  vijesti: () => `<ul class="vijesti">${s.vijesti.map((x) => `<li><small>${big(date(x.mjesec))}</small>${x.tekst}</li>`).join('') || '<li>Još nema vijesti. Uživaj dok traje.</li>'}</ul>`,
};
const panel = () => { const x = $('tijelo').querySelector('.birac')?.scrollLeft; $('tijelo').innerHTML = TAB[ui.kartica](); if (x && ui.kartica === 'zasto') $('tijelo').querySelector('.birac').scrollLeft = x; };
function render(all = true) {
  top(); machine(); news();
  if (all || ui.kartica !== 'poluge') panel();
  else for (const { id } of E.MINISTRIES) { const el = $(`m-${id}`), html = head(id); if (el && ui.glave?.[id] !== html) { el.outerHTML = html; ui.glave = { ...ui.glave, [id]: html }; } }
  save();
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ s, ui })); } catch { /* private window */ } };

/* ---------- time ---------- */
function run() {
  clearTimeout(timer);
  if (!ui.brzina || ui.prijedlog || ui.najava || s.kraj || $('prozor').open) return;
  timer = setTimeout(() => {
    if (!document.hidden) {
      const before = s.stanja.join(), x = E.tick(s);
      if (x.length) ui.najava = x.find((n) => n.vrsta === 'lose') || x[0];
      const y = $('tijelo').scrollTop;
      render(before !== s.stanja.join());
      $('tijelo').scrollTop = y;
      if (s.kraj) { finish(); return; }
    }
    run();
  }, PACE[ui.brzina]);
}

/* ---------- windows ---------- */
function open(html) { const d = $('prozor'); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
const close = () => { $('prozor').close(); $('prozor').innerHTML = ''; };
function intro() {
  open(`<h2>Država kao stroj</h2><p>Ti si premijer ${PREMIER.ime}. Državu pokreće osam poluga, a drži ih <b>šest ministara</b>. Svatko od njih ima svoj stil i svoje želje. Vrijeme teče, a zaustaviš ga kad želiš.</p><p>Pobjeđuješ ako nakon četiri godine imaš <b>${E.WIN} % glasova</b>, manjak <b>najviše 3 %</b> i <b>oba obećanja</b>. Što obećavaš?</p><div class="obecanja">${E.PROMISES.map((d) => `<button data-a="obecaj" data-v="${d.id}" aria-pressed="${s.obecanja.includes(d.id)}">${d.cilj} <small class="sada">(sada ${d.pise(s.v[d.id])})</small></button>`).join('')}</div><p class="sitno">Odluke i smjene troše političku snagu, koja se polako vraća. Dodirni brojčanik, birača ili ministra i vidjet ćeš zašto je tako.</p><button class="gumb glavni" id="pocni" data-a="pocni" ${s.obecanja.length === 2 ? '' : 'disabled'}>${s.obecanja.length === 2 ? 'Preuzmi poluge' : `Odaberi još ${2 - s.obecanja.length}`}</button>`);
}
function finish() {
  const k = s.kraj, n = k.uspjeh.filter(Boolean).length;
  const title = k.pad ? 'Vlada pala, stolice još tople' : n === 3 ? 'Drugi mandat, i to pošteno' : k.uspjeh[0] ? (k.uspjeh[1] ? 'Pobjeda! Obećanja ostala na plakatu' : 'Pobjeda na kredit, račun stiže u siječnju') : k.glasovi > 47 ? 'Poraz za dlaku, čestitka kroz zube' : 'Birači povukli svoju polugu';
  const mark = (ok, t) => `<li class="${ok ? 'ok' : ''}"><b>${ok ? 'Uspjeh' : 'Ne'}</b><span>${t}</span></li>`;
  open(`<p class="sitno">${k.pad ? `Pad vlade, ${date(s.mjesec)}` : 'Jutro nakon izbora'}</p><div class="naslovnica">${title}</div><ul class="ocjene">${mark(k.uspjeh[0], k.pad ? 'Vlada nije dočekala izbore.' : `Osvojeno ${E.num(k.glasovi)} % glasova, trebalo je ${E.WIN} %. Svako obećanje nosi ili odnosi 2 %.`)}${mark(k.uspjeh[1], `Proračun ${E.num(s.v.saldo)} %, a granica je −3 %.`)}${s.obecanja.map((id) => mark(k.obecanja.includes(id), `${E.K[id].cilj}: na kraju ${E.K[id].pise(s.v[id])}.`)).join('')}</ul><h3>Podrška kroz mandat</h3>${line('podrska', E.WIN)}<ul class="razlozi" style="margin-top:12px">${E.VOTERS.map((g) => `<li><span>${g.naziv}</span><i style="background:#e6dabd"><u style="left:0;width:${s.b[g.id]}%;background:${s.b[g.id] >= E.WIN ? 'var(--green)' : 'var(--red)'}"></u></i><b>${Math.round(s.b[g.id])} %</b></li>`).join('')}</ul><h3 style="margin-top:14px">Vlada na kraju</h3><div class="ekipa">${E.MINISTRIES.map((m) => `<div>${photo(s.min[m.id].id)}<b>${E.nameOf(s, m.id)}</b><small>učinak ${pct(E.effect(s, m.id))}</small></div>`).join('')}</div>${s.bivsi.length ? `<p class="sitno">Otišli su: ${s.bivsi.map((id) => E.P[id].ime).join(', ')}.</p>` : ''}<button class="gumb glavni" data-a="ispocetka">Igraj ponovno</button>`);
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
  spremiImena: () => { const v = $('popis').value; try { localStorage.setItem(NAMES_KEY, v); } catch { /* private window */ } applyNames(v); close(); },
  zatvori: () => close(),
  odustani: () => { ui.prijedlog = null; },
  mjera: (v) => { E.measure(s, v); },
  obecaj: (v) => { s.obecanja = s.obecanja.includes(v) ? s.obecanja.filter((x) => x !== v) : [...s.obecanja, v].slice(-2); intro(); $('prozor').querySelector(`[data-v="${v}"]`)?.focus(); },
  pocni: () => { ui.uvod = true; close(); },
  ispocetka: () => { fresh(); close(); intro(); },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const y = $('tijelo').scrollTop, { a, v } = b.dataset;
  ACT[a](v);
  render();
  if (['osoba', 'ekipa'].includes(a)) $('tijelo').scrollTop = 0; else if (!['kartica', 'zasto'].includes(a) && !(a === 'donesi' && ui.kartica === 'vlada')) $('tijelo').scrollTop = y;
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

function fresh() { s = E.fresh((Date.now() ^ (Math.random() * 1e9)) | 0, []); ui = { kartica: 'poluge', zasto: 'saldo', brzina: 0, osoba: null, prijedlog: null, najava: null, uvod: false }; }
function start(data) {
  applyNames(readNames());
  let old = data?.s ? data : null;
  if (!old) try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing saved */ }
  if (old?.s?.min && old.ui) { ({ s, ui } = old); ui.brzina = 0; ui.prijedlog = null; } else fresh();
  render();
  if (s.kraj) finish(); else if (!ui.uvod) intro();
}
window.claude?.hot?.snapshot?.(() => ({ s, ui }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
