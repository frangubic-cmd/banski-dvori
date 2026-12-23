// Screens of life in opposition. Rules are in js/engine/opposition.js.
import { D, partyInfo } from '../engine/data.js';
import * as X from '../engine/opposition.js';
import { quartersText } from '../engine/ending.js';
import { quarterName } from '../engine/government.js';
import { party } from '../engine/text.js';
import { SCENES } from './art.js';
import { after, unanswered } from './screens.js';
import { feed } from './feed.js';
import { button, chips, esc, footer, num, person, signed } from './parts.js';

const title = (t, sub = '') => `<div class="naslov"><h1>${esc(t)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`;
const row = (name, value, small = '', tone = '') => `<div class="stavka"><span>${esc(name)}${small ? `<small>${esc(small)}</small>` : ''}</span><b class="${tone}">${esc(value)}</b></div>`;
const percent = (x) => `${Math.round(x * 100)} %`;
const dots = (n, max) => `${'●'.repeat(Math.max(0, Math.min(n, max)))}${'○'.repeat(Math.max(0, max - n))}`;

// ---- After the loss -------------------------------------------------------
export function defeat(s) {
  const e = s.ekran;
  const again = s.oporbaZaredom >= 1;
  return `<div class="poruka">${SCENES[e.faza === 'vladanje' ? 'sabor' : 'studio']()}<div class="tijelo"><h1>${esc(D.kraj.naslovi[e.uzrok][0])}</h1><p>${esc(D.kraj.uzroci[e.uzrok])}${e.ruke ? ` Uz Vladu je ostalo ${e.ruke} ruku, a trebalo je 76.` : ''}</p>
  <p>Igra se može nastaviti iz oporbe. Druga Vlada vodi državu, a ti radiš na povratku.</p>${again ? '<p class="obavijest los">Ovo je drugi poraz zaredom. Stranka odmah bira vodstvo, a poraz na tom glasanju završava igru.</p>' : ''}
  <div class="kartica">${row('Bodovi sada', e.bodovi, 'Oporba donosi manje bodova od vlasti')}</div></div></div>${footer(button('Nastavi u oporbi', 'uOporbu') + button('Završi igru', 'zavrsiOvdje', '', 'sporedni'))}`;
}

const mood = (p) => (p.zadovoljstvo < 28 ? 'Pred izlaskom' : p.zadovoljstvo < 42 ? 'Nezadovoljan' : p.zadovoljstvo < 60 ? 'Suzdržan' : 'Zadovoljan');
export function rivalsCard(s) {
  const o = s.oporba;
  return `<div class="kartica">${person(o.premijer, '<small class="oznaka">Vodi Vladu</small>', '')}${row(partyInfo(o.lista).naziv, o.mandati)}${Object.entries(o.partneri).map(([id, p]) => row(partyInfo(id).naziv, p.mandati, `${mood(p)}${p.naklonost ? ` · sklon vama ${dots(p.naklonost, 3)}` : ''}`)).join('')}${o.potpora ? row('Pojedinačni glasovi', o.potpora) : ''}${row('Ukupno', `${X.rivalHands(o)} / 76`)}</div>`;
}
const goalRow = (s) => (g) => { const now = X.goalNow(s, g); return row(X.goalTitle(g), X.goalMet(s, g) ? 'Na cilju' : 'U tijeku', `Sada: ${num(now, Number.isInteger(now) ? 0 : 1)}`, X.goalMet(s, g) ? 'plus' : ''); };

export function start(s, ui) {
  const max = D.oporba.ciljeva;
  const n = ui.ciljevi.length;
  return `<div class="list"><p class="rubrika">Oporba</p>${title('Druga strana sabornice', `Nova Vlada ima većinu. Do izbora je ${quartersText(16 - s.vlada.tromjesecje)}, ako izdrži.`)}${rivalsCard(s)}
  <h2>Ciljevi u oporbi</h2><p>Odaberi ${max} cilja. Svaki ispunjeni nosi ${D.oporba.bodovi.cilj} bodova i pomaže u kampanji.</p>
  ${s.ekran.ponuda.map((g) => { const on = ui.ciljevi.includes(g.id); return `<button type="button" class="kartica izbor ${on ? 'on' : ''}" aria-pressed="${on}" data-a="ciljOporbe" data-v="${g.id}" ${!on && n >= max ? 'disabled' : ''}><strong>${esc(X.goalTitle(g))}</strong></button>`; }).join('')}</div>${footer(button(n < max ? `Odabrano ${n} od ${max}` : 'Na posao', 'potvrdiOporbu', '', 'glavni', n < max))}`;
}

// ---- The quarter ----------------------------------------------------------
const odds = (s, id) => ({ ministar: () => `Izgledi: ${percent(X.attackChance(s))}.`, zakon: () => `Izgledi: ${percent(X.lawChance(s))}.`, sjena: () => `Složeno ${s.oporba.sjena} od 4.`, program: () => `Napisano ${s.oporba.program} od 4.`,
  nepovjerenje: () => { const o = X.noConfidenceOdds(s); return `Sigurnih ruku: ${o.ruke} od 76. Izgledi: ${percent(o.sansa)}.`; } }[id]?.() || '');
function target(s, x) {
  const list = x.id === 'zakon' ? D.teme.teme.map((t) => [t.id, t.naziv]) : x.id === 'partner' ? Object.entries(s.oporba.partneri).map(([id, p]) => [id, `${partyInfo(id).naziv} · ${mood(p).toLowerCase()}`]) : null;
  if (!list) return '';
  return `<div class="mete"><small>${x.id === 'zakon' ? 'O čemu je zakon?' : 'Kome se javljaš?'}</small>${list.map(([id, name]) => `<button type="button" class="${x.cilj === id ? 'on' : ''}" aria-pressed="${x.cilj === id}" data-a="metaPoteza" data-v="${x.id}:${id}">${esc(name)}</button>`).join('')}</div>`;
}
export function workPanel(s, ui) {
  const r = D.oporba;
  const o = s.oporba;
  const spent = ui.rad.reduce((t, x) => t + X.move(x.id).snaga, 0);
  const money = ui.rad.reduce((t, x) => t + X.move(x.id).budzet, 0);
  const left = o.snaga - spent;
  return `<div class="kartica snaga-stranke"><span>Snaga</span><b aria-label="Preostalo ${left} od ${r.snaga.najvise}">${dots(left, r.snaga.najvise)}</b></div>
  ${r.potezi.map((p) => {
    const x = ui.rad.find((y) => y.id === p.id);
    const why = x ? '' : X.blocked(s, p.id) || (ui.rad.length >= r.potezaPoTromjesecju ? 'Već su odabrana dva poteza.' : p.snaga > left ? 'Nema dovoljno snage.' : p.budzet > s.budzet - money ? 'Nema dovoljno novca.' : '');
    return `<div class="potez ${x ? 'on' : ''}"><button type="button" class="kartica izbor ${x ? 'on' : ''}" aria-pressed="${Boolean(x)}" data-a="radOporbe" data-v="${p.id}" ${why ? 'disabled' : ''}><strong>${esc(p.naziv)}</strong><span class="cijena">Snaga ${p.snaga} · Budžet ${p.budzet}</span><p>${esc(p.opis)}</p><small>${esc(why || odds(s, p.id))}</small></button>${x ? target(s, x) : ''}</div>`;
  }).join('')}${button(ui.rad.length ? `Kreni (${ui.rad.length})` : 'Odmori stranku (+1 snaga)', 'kreniOporba', '', `${ui.rad.length ? 'glavni' : 'sporedni'} razmak`)}`;
}
// The old screen of its own, for saves that stand on it.
export const work = (s, ui) => `<div class="list">${title('Što radi oporba?', `Do ${D.oporba.potezaPoTromjesecju} poteza u tromjesečju. Snaga stranke obnavlja se po ${D.oporba.snaga.prihod}.`)}${workPanel(s, ui)}</div>`;
export function workResult(s) {
  const e = s.ekran;
  if (e.odmor) return `<div class="poruka">${SCENES.ured()}<div class="tijelo"><h1>Mirno tromjesečje</h1><p>Stranka se odmara. Klub je prvi put ručao za istim stolom i nitko nije ustao prije kave.</p></div></div>${after(s)}`;
  const best = e.stavke.find((x) => x.uspjeh) || e.stavke[0];
  return `<div class="list">${title(e.stavke.some((x) => x.pad) ? 'Vlada je pala' : 'Što je ispalo')}${e.stavke.map((x) => `<div class="kartica"><p class="rubrika ${x.uspjeh ? '' : 'minus'}">${esc(x.naziv)}${x.uspjeh ? '' : ' · nije uspjelo'}</p><p>${esc(x.tekst)}</p>${chips(x.promjene)}</div>`).join('')}${feed(s, best.naziv, best.tekst, best.promjene)}</div>${after(s)}`;
}
export const quarterBody = (s, e) => `${e.pad ? '<p class="obavijest"><b>Vlada nema većinu.</b> Sljedeći potez je vaš.</p>' : ''}
  <div class="novine"><p class="rubrika">Vlada je odlučila</p><h2>${esc(e.odluka.naslov)}</h2><p>${esc(e.odluka.tekst)}</p>${chips(e.odluka.promjene)}</div>
  ${e.vijesti.length ? `<div class="kartica"><strong>Još se dogodilo</strong>${e.vijesti.map((x) => `<p>${x.izvor ? `<small>${esc(x.izvor)}</small>` : ''}${esc(x.tekst)}</p>${chips(x.promjene)}`).join('')}</div>` : ''}
  <div class="kartica"><strong>Vi i država u ovom tromjesečju</strong>${chips(e.ukupno) || '<p>Sve je ostalo kako je bilo.</p>'}</div>`;
export function quarter(s) {
  const e = s.ekran;
  return `<div class="list">${title('Kraj tromjesečja', quarterName(s).replace(/^./, (c) => c.toUpperCase()))}${unanswered(s, e.zanemareno)}${quarterBody(s, e)}
  <div class="kartica"><strong>Vlada danas</strong>${row('Javnost', num(s.vlada.javnost), 'Što je niža, lakša je tvoja kampanja')}${row('Ruke u Saboru', `${X.rivalHands(s.oporba)} / 76`)}</div></div>${footer(button(e.pad ? 'Dalje' : s.vlada.tromjesecje < 16 ? 'Sljedeće tromjesečje' : 'Na izbore', 'dalje'))}`;
}

// ---- The government fell, elections ----------------------------------------
export function fallen(s) {
  const late = s.ekran.kasno;
  return `<div class="poruka">${SCENES.sabor()}<div class="tijelo"><h1>Stolci su prazni</h1><p>${s.ekran.kako === 'raspad' ? 'Partneri su otišli, a Vlada za njima.' : 'Sabor je izglasao nepovjerenje.'} ${late ? 'Do redovnih izbora ostalo je premalo da itko slaže novu većinu.' : 'Sada možeš sam skupljati 76 potpisa u ovom sazivu ili tražiti izbore na proljeće.'}</p>
  ${late ? '' : '<p>Nova većina naslijedila bi ostatak mandata. Ako pregovori propadnu, ista stranka sastavlja drugu Vladu.</p>'}</div></div>${footer((late ? '' : button('Pokušaj složiti većinu', 'novaVecina')) + button(late ? 'Na izbore' : 'Traži prijevremene izbore', 'raniIzbori', '', late ? 'glavni' : 'sporedni'))}`;
}
export function judged(s) {
  const e = s.ekran;
  const d = e.dijelovi;
  return `<div class="list"><p class="rubrika">${e.prijevremeni ? 'Prijevremeni izbori' : 'Redovni izbori'}</p>${title('Povratak je na papiriću', 'Sve što je oporba napravila sada ulazi u kampanju.')}
  ${e.popis.length ? `<div class="kartica"><strong>Ciljevi</strong>${e.popis.map((g) => row(g.naziv, g.postignuto ? 'Ispunjeno' : 'Nije ispunjeno', `Na kraju: ${num(g.sada, Number.isInteger(g.sada) ? 0 : 1)}`, g.postignuto ? 'plus' : 'minus')).join('')}</div>` : ''}
  <div class="kartica"><strong>Polazište kampanje</strong>${row('Kako stoji Vlada', signed(d.vlada))}${row('Tvoj rejting', signed(d.rejting))}${row('Program', signed(d.program))}${row('Ciljevi', signed(d.ciljevi))}${row('Ukupno', signed(e.bonus), 'Zbroj ima gornju i donju granicu')}</div></div>${footer(button('U novu kampanju', 'uPripremu'))}`;
}

// ---- Status pages ----------------------------------------------------------
export const oppositionGoals = (s) => (s.oporba.ciljevi.length ? `<h2>Ciljevi</h2><div class="kartica">${s.oporba.ciljevi.map(goalRow(s)).join('')}</div>` : '');
export const ownWork = (s) => { const o = s.oporba; return `<h2>Dosadašnji rad</h2><div class="kartica">${row('Vlastiti zakoni', o.zakoni)}${row('Program', `${o.program} / 4`)}${row('Kabinet u sjeni', `${o.sjena} / 4`)}${row('Obilasci regija', o.regije)}${row('U oporbi', quartersText(o.tromjesecja))}</div>`; };
export const countryCard = (s) => `<div class="kartica">${row('Javnost Vlade', num(s.vlada.javnost), 'Što je niža, lakša je tvoja kampanja')}${row('Državni proračun', num(s.vlada.proracun))}${row('Bruxelles', num(s.vlada.bruxelles))}</div>`;
export const leadershipCard = (s) => `<h2>Vodstvo stranke</h2><div class="kartica">${row('Jedinstvo stranke', `${num(s.jedinstvo)}/100`)}${person(party(s).rival, '<small class="oznaka">Suparnik u stranci</small>')}${row('Delegati uz suparnika', s.delegati, `S ${D.oporba.delegati.pragIzbora} traži nove izbore. Poraz na njima završava igru.`, s.delegati >= 450 ? 'minus' : '')}</div>`;
