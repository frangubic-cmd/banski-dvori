// "Hrvatska u Europi": ranking tables, line chart and the yearly Eurostat report.
import { D } from '../engine/data.js';
import { neighbours, rank, ranking } from '../engine/europe.js';
import { quarterName } from '../engine/government.js';
import { button, chips, esc, footer, num, signed } from './parts.js';

const COLORS = ['#2a6fb5', '#a87412', '#2f8a5f', '#8a55b8']; // checked for colour blindness on the card colour
const HR = '#c8322b';
const W = 360, H = 230, L = 30, R = 62, T = 12, B = 26;
const pointName = (state, p) => (p.q ? quarterName({ ...state, mandat: p.m }, p.q) : p.m === 1 ? 'početak' : 'prije ulaska u igru');

function chartData(state) {
  const e = state.europa;
  const near = neighbours(state);
  const order = e.redoslijed.filter((k) => near.includes(k)); // colour does not depend on the current place
  const series = [...order.map((kod, i) => ({ kod, boja: COLORS[i] })), { kod: 'HR', boja: HR }]
    .map((x) => ({ ...x, naziv: D.bdp.drzave.find((c) => c.kod === x.kod).naziv, v: e.povijest.map((p) => p.v[e.redoslijed.indexOf(x.kod)] / 10) }));
  const n = e.povijest.length;
  return { series, n, x: (i) => L + (i * (W - L - R)) / Math.max(1, n - 1) };
}

function chart(state) {
  const { series, n, x } = chartData(state);
  const points = state.europa.povijest;
  if (n < 2) return '<p>Graf se pojavljuje na kraju prvog tromjesečja.</p>';
  const all = series.flatMap((s) => s.v);
  const span = Math.max(...all) - Math.min(...all);
  const step = span > 12 ? 5 : span > 5 ? 2 : 1;
  const lo = Math.floor((Math.min(...all) - 0.3) / step) * step;
  const hi = Math.ceil((Math.max(...all) + 0.3) / step) * step;
  const y = (v) => T + ((hi - v) * (H - T - B)) / (hi - lo);
  const ticks = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  // Labels at the right end, pushed apart so they never overlap.
  const ends = series.map((s) => ({ ...s, last: s.v.at(-1), y: y(s.v.at(-1)) })).sort((a, b) => a.y - b.y);
  ends.forEach((s, i) => { if (i) s.y = Math.max(s.y, ends[i - 1].y + 15); });
  const over = ends.at(-1).y - (H - B + 4);
  if (over > 0) for (let i = ends.length - 1, max = H - B + 4; i >= 0; i--, max -= 15) ends[i].y = Math.min(ends[i].y, max);
  const terms = points.map((p, i) => (i && p.m !== points[i - 1].m ? i : 0)).filter(Boolean);
  return `<svg class="graf" data-graf viewBox="0 0 ${W} ${H}" role="img" aria-label="BDP po stanovniku kroz tromjesečja: ${esc(series.map((s) => `${s.naziv} ${num(s.v[0], 1)} do ${num(s.v.at(-1), 1)}`).join('; '))}">
    ${ticks.map((v) => `<path d="M${L} ${y(v)}H${W - R}" stroke="#e4d9c0"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
    ${terms.map((i) => `<path d="M${x(i) - (x(1) - x(0)) / 2} ${T}V${H - B}" stroke="#9b917c" stroke-dasharray="3 3"/><text x="${x(i)}" y="${T + 6}">${points[i].m}. mandat</text>`).join('')}
    ${series.map((s) => `<polyline points="${s.v.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${s.boja}" stroke-width="${s.kod === 'HR' ? 3.5 : 2}" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
    ${ends.map((s) => `<circle cx="${x(n - 1)}" cy="${y(s.last)}" r="4" fill="${s.boja}" stroke="#fffaf0" stroke-width="2"/><text class="kraj-crte" x="${x(n - 1) + 9}" y="${s.y + 4}" ${s.kod === 'HR' ? 'font-weight="700"' : ''}>${s.kod} ${num(s.last, 1)}</text>`).join('')}
    <text x="${L}" y="${H - 6}">${esc(pointName(state, points[0]))}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${esc(pointName(state, points.at(-1)))}</text>
    <path id="graf-crta" d="" stroke="#1f2433"/>
  </svg>
  <div class="legenda">${[...series].reverse().map((s) => `<span><i style="background:${s.boja}"></i>${esc(s.naziv)}</span>`).join('')}</div>
  <p class="mali-tekst graf-ocitanje" id="graf-ocitanje" aria-live="off">Dodirni graf za vrijednosti u pojedinom tromjesečju.</p>`;
}

// Finger or mouse on the chart: show the values of the nearest quarter.
export function readChart(state, svg, clientX) {
  const box = svg.getBoundingClientRect();
  const { series, n, x } = chartData(state);
  const at = ((clientX - box.left) / box.width) * W;
  const i = Math.min(n - 1, Math.max(0, Math.round(((at - L) / (W - L - R)) * (n - 1))));
  svg.querySelector('#graf-crta').setAttribute('d', `M${x(i)} ${T}V${H - B}`);
  const values = [...series].sort((a, b) => b.v[i] - a.v[i]).map((s) => `${s.naziv} ${num(s.v[i], 1)}`).join(', ');
  const name = pointName(state, state.europa.povijest[i]);
  document.getElementById('graf-ocitanje').textContent = `${name[0].toUpperCase()}${name.slice(1)}: ${values}.`;
}

const table = (rows, places) => `<table class="ljestvica"><thead><tr>${places ? '<th>Mj.</th>' : ''}<th>Država</th><th>2025.</th><th>Sada</th></tr></thead><tbody>${rows.map((c, i) => `<tr${c.kod === 'HR' ? ' class="hr"' : ''}>${places ? `<td>${i + 1}.</td>` : ''}<td>${esc(c.naziv)}</td><td>${c.v2025}</td><td><b>${num(c.sada, 1)}</b></td></tr>`).join('')}</tbody></table>`;

export function europeScreen(state) {
  const from = state.europa.pocetak;
  const now = rank(state);
  const change = Math.round((Math.round(state.bdp * 10) - Math.round(from.bdp * 10))) / 10;
  return `<div class="list"><div class="naslov"><h1>Hrvatska u Europi</h1><p>BDP po stanovniku prema kupovnoj moći. Prosjek EU-a je 100.</p></div>
  <div class="kartica bdp-glavno"><p class="velika-brojka">${num(state.bdp, 1)}</p><p><b>${now}. od 27</b> u EU-u<small>Na početku ${num(from.bdp, 1)} i ${from.rang}. mjesto. Promjena: ${signed(change)}</small></p></div>
  <h2>Hrvatska i najbliži susjedi na ljestvici</h2><div class="kartica">${chart(state)}</div>
  <p class="obavijest">${esc(D.bdp.napomena)}</p>
  <h2>Europska unija</h2><div class="kartica">${table(ranking(state), true)}</div>
  <h2>Izvan Europske unije</h2><div class="kartica">${table(ranking(state, false), false)}</div>
  <p class="mali-tekst">Izvor za 2025.: ${esc(D.bdp.izvor)}.</p></div>${footer(button('Natrag', 'natrag'))}`;
}

export function eurostatScreen(state) {
  const e = state.ekran;
  const move = e.rang < e.prije ? `Hrvatska je s ${e.prije}. mjesta došla na ${e.rang}.` : e.rang > e.prije ? `Hrvatska je s ${e.prije}. mjesta pala na ${e.rang}.` : `Hrvatska je i dalje na ${e.rang}. mjestu.`;
  return `<div class="list"><div class="novine"><p class="rubrika">${esc(e.medij)} · izmišljeni članak</p><h1>${esc(e.naslov)}</h1>
  <section><p>Eurostat je objavio nove brojke: BDP po stanovniku iznosi ${num(e.bdp, 1)} posto europskog prosjeka, ${e.promjena ? `${signed(e.promjena)} u odnosu na prošlo izvješće` : 'isto kao u prošlom izvješću'}. ${move}</p></section>
  ${e.prestigla ? `<section><small>Prestigli smo</small><p>${esc(e.prestigla)}</p></section>` : ''}${e.prestignuta ? `<section><small>Ispred nas su sada</small><p>${esc(e.prestignuta)}</p></section>` : ''}
  ${e.prekretnice.length ? `<section><small>Prekretnica</small><p>${esc(e.prekretnice.join('. '))}.</p></section>` : ''}${chips(e.promjene)}</div>
  <br>${button('Hrvatska u Europi', 'europa', '', 'sporedni')}</div>${footer(button('Dalje', 'dalje'))}`;
}
