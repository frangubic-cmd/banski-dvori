// Every function returns the HTML of one screen. No game rules live here.
import { D, partyInfo } from '../engine/data.js';
import * as C from '../engine/campaign.js';
import * as K from '../engine/coalition.js';
import * as G from '../engine/government.js';
import { availableReforms } from '../engine/game.js';
import { fill, jobTitle, party } from '../engine/text.js';
import { eurostatCard } from './europe.js';
import { quartersText } from '../engine/ending.js';
import { SCENES, coat, hemicycle, sceneFor } from './art.js';
import { SLOTS, load, names } from '../save.js';
import { candidateCard, candidateGroups } from './cabinet.js';
import { chronicleList } from './chronicle.js';
import { goalRows } from './goals.js';
import { opponentNews } from './opponent.js';
import { terrainPanel, themePanel } from './campaign.js';
import { pollChart } from './status.js';
import { feed } from './feed.js';
import { nightMap } from './map.js';
import { ready } from '../engine/inbox.js';
import { knows } from '../engine/energy.js';
import { button, chips, esc, footer, hints, num, person, portrait, rating, signed, successors } from './parts.js';

const title = (t, sub = '') => `<div class="naslov"><h1>${esc(t)}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;
const when = (ms) => new Date(ms).toLocaleString('hr-HR', { dateStyle: 'short', timeStyle: 'short' });

// ---- Menu -----------------------------------------------------------------
export function menu() {
  const auto = load('auto');
  return `<div class="izbornik">${SCENES.dvori()}<div class="izbornik-tijelo">${coat}<h1>Banski dvori</h1><p class="podnaslov">Kampanja, koalicija i vlast.<br>Do izbora je osam tjedana.</p>
  ${auto ? button(`Nastavi igru<small>${esc(D.stranka[auto.state.stranka].naziv)} · ${when(auto.kad)}</small>`, 'nastavi') : ''}
  ${button('Nova igra', 'nova', '', auto ? 'sporedni' : 'glavni')}${button('Spremljene igre', 'spremljeno', '', 'sporedni')}${button('Postignuća', 'postignuca', '', 'sporedni')}${button('Vlastita imena', 'imena', '', 'sporedni')}${button('Kako se igra', 'pomoc', '', 'tekst')}
  <p class="napomena">${names() ? 'Ovo je fikcija. Imena su promijenjena samo na ovom uređaju, a događaji, afere i izjave su izmišljeni.' : 'Ovo je fikcija. Likovi su izmišljeni i nadahnuti javnim ulogama, a događaji, afere i izjave nisu stvarni.'}</p></div></div>`;
}
export function help() {
  return `<div class="list">${title('Kako se igra')}
  <h2>Radni stol</h2><p>Svaki tjedan kampanje i svako tromjesečje počinju na radnom stolu. Na vrhu je vrpca s onim što dolazi, ispod nje stanje, a zatim područja: Vlada, Sabor, Proračun, Mediji i ostala. Brojka na području znači da te ondje nešto čeka, a crvena da se to mora riješiti. Redoslijed je tvoj. U svakom području ispod tema stoje i pregledi: ministri, zakoni, partneri, karta, kronika. Otvorenu temu možeš vratiti na stol sve do odgovora. “Sljedeća tema” vodi ravno do iduće. Kad je obavezno gotovo, otključava se gumb “Dalje”. Novosti na početku razdoblja govore što se dogodilo u prošlom.</p>
  <h2>Rokovi i šutnja</h2><p>Obavezno se mora riješiti prije “Dalje”: proračun, krize, afere, glasanja i izbori. Sve ostalo možeš ostaviti. Na kartici piše koliko tema još čeka i što se gubi ako ostane bez odgovora. Kad rok istekne, tema se riješi sama, a ishod stoji u Novostima. Neke zanemarene teme prerastu u krizu, aferu ili ultimatum.</p>
  <h2>Energija i vlastiti potezi</h2><p>Mjerač uz gumb “Dalje” pokazuje koliko energije imaš. Obavezne teme su besplatne, neobavezna tema stoji 1, a vlastiti potezi od 1 do 3. Potezi stoje u svakom području ispod tema, s cijenom, učinkom i rizikom. Neki se mogu ponoviti tek nakon stanke. Više energije donose složna stranka, dobra anketa ili javnost i imidž lidera, a dugo vladanje je troši. U sljedeće razdoblje prenosi se najviše 3. Dodirni mjerač: otvara se popis svih mogućih poteza i vidi se odakle energija dolazi. Svaki potez već nudi metu, a možeš odabrati i drugu.</p>
  <h2>Što se zna, a što naslućuje</h2><p>Rejting je bez ankete samo raspon, a raspoloženje partnera i snaga oporbe samo riječ. Naručena anketa (područje Mediji) na tri razdoblja otkriva točne brojke. Izvidi otkrivaju što oporba sprema. Ruke u Saboru uvijek su točne.</p>
  <h2>Kampanja</h2><p>Osam tjedana odgovaraš na događaje, biraš temu i vučeš vlastite poteze: dolaske na teren, oglase, skupove, spotove, gostovanja. Strelice uz odgovore pokazuju što se mijenja odmah. Odgođene posljedice stižu poslije i ne vide se unaprijed.</p>
  <h2>Izbori i pregovori</h2><p>Kampanja daje ocjenu od 0 do 100, a ocjena mandate. Nijedna lista ne može sama do 76. Imaš šest krugova da skupiš potpise, a protivnik pregovara u isto vrijeme.</p>
  <h2>Vladanje</h2><p>Mandat traje 16 tromjesečja. Pazi na Sabor, Javnost, Proračun i Bruxelles. BDP pokazuje koliko je Hrvatska blizu prosjeku EU-a (100). Oznaka “Rast kasnije” znači da će odluka za jednu do dvije godine ubrzati ili usporiti gospodarstvo. Usporedba s drugim državama je u području Vanjska politika i EU, a ministre mijenjaš u području Vlada.</p>
  <h2>Zakoni</h2><p>Reforme i zakoni trebaju 76 glasova. Prije glasanja vidiš tko je za, tko protiv, a tko neodlučan. Ustupci donose glasove, ali koštaju.</p>
  <h2>Stranka</h2><p>Suparnik u stranci skuplja delegate kad su Javnost i jedinstvo niski. Izbori za vodstvo su svake četiri godine, a mogu doći i ranije. Broj delegata vidiš u području Stranka i partneri.</p>
  <h2>Ciljevi, protivnik i stare odluke</h2><p>Na početku mandata biraš tri cilja, a na kraju ih birači ocjenjuju. Vođa oporbe sprema poteze: u području Mediji piše što se šuška. Važne odluke vraćaju se godinama kasnije, uz podsjetnik što je odlučeno.</p>
  <h2>Oporba</h2><p>Izgubljeni izbori, propali pregovori ili izglasano nepovjerenje nisu kraj. Iz oporbe napadaš ministre, predlažeš zakone, udvaraš se partnerima Vlade i pišeš program. I ti potezi troše energiju. Druga Vlada za to vrijeme mijenja državu koju ćeš naslijediti. I iz oporbe vodiš kampanje za lokalne, europske i predsjedničke izbore. Birači vole protutežu Vladi, pa je Pantovčak iz oporbe lakše osvojiti. Nakon dva poraza zaredom stranka bira vodstvo.</p>
  <h2>Kraj</h2><p>Partiju završavaš sam ili je završava poraz u stranci. Bodove nose mandati, tromjesečja na vlasti, reforme, ispunjena obećanja, ciljevi i stanje države. Oporba nosi manje.</p>
  <h2>Spremanje</h2><p>Igra se sama sprema u ovom pregledniku nakon svakog poteza.</p></div>${footer(button('Natrag', 'natrag'))}`;
}
export function saves(ui, state) {
  const row = (slot) => {
    const d = load(slot);
    return `<div class="red-spremanja"><div><strong>Mjesto ${slot}</strong><small>${d ? `${esc(D.stranka[d.state.stranka].naziv)} · ${when(d.kad)}` : 'Prazno'}</small></div><div>${state ? button('Spremi', 'spremi', slot, 'maleni') : ''}${d ? button('Učitaj', 'ucitaj', slot, 'maleni') : ''}</div></div>`;
  };
  return `<div class="list">${title('Spremljene igre')}${SLOTS.map(row).join('')}
  <h2>Prijenos na drugi uređaj</h2><p>Kopiraj kôd i zalijepi ga u igru na drugom uređaju.</p>
  <textarea id="kod" rows="4" aria-label="Kôd spremljene igre" placeholder="Ovdje zalijepi kôd">${ui.kod ? esc(ui.kod) : ''}</textarea>
  <div class="dvoje">${state ? button('Izradi kôd', 'izvezi', '', 'sporedni') : ''}${button('Učitaj kôd', 'uvezi', '', 'sporedni')}</div>${ui.poruka ? `<p class="obavijest" role="status">${esc(ui.poruka)}</p>` : ''}</div>${footer(button('Natrag', 'natrag'))}`;
}
export function ownNames(ui) {
  return `<div class="list">${title('Vlastita imena', 'Likovima možeš dati druga imena. Vide se samo u ovom pregledniku, a spremljena igra ostaje ista.')}
  ${ui.poruka ? `<p class="obavijest" role="status">${esc(ui.poruka)}</p>` : ''}
  <p>Svako ime ide u svoj red: ime iz igre, znak =, pa tvoje ime.</p>
  <textarea id="imena" rows="10" aria-label="Popis imena" autocapitalize="words" spellcheck="false" placeholder="Vedran Skok = Pero Perić">${esc(ui.imena)}</textarea>
  ${button('Spremi imena', 'spremiImena')}${button('Vrati izvorna imena', 'vratiImena', '', 'sporedni')}</div>${footer(button('Natrag', 'natrag', '', 'sporedni'))}`;
}
export function gameMenu() {
  return `<div class="list">${title('Izbornik')}${button('Nastavi', 'natrag')}${button('Spremi ili učitaj', 'spremljeno', '', 'sporedni')}${button('Vlastita imena', 'imena', '', 'sporedni')}${button('Kako se igra', 'pomoc', '', 'sporedni')}${button('Glavni izbornik', 'glavni', '', 'sporedni')}${button('Povuci se iz politike', 'predaja', '', 'tekst')}</div>`;
}
export function confirmQuit() {
  return `<div class="list">${title('Povlačiš se?', 'Partija završava i odmah dobivaš završnu ocjenu.')}${button('Da, povlačim se', 'predajaDa', '', 'opasni')}${button('Ostajem', 'natrag', '', 'sporedni')}</div>`;
}
export function partySelect(ui) {
  const at = ui.tezina || 'normalno';
  return `<div class="list">${title('Nova igra', 'Odaberi težinu i stranku. Preuzimaš njezina lidera u proljeće 2028.')}
  <h2>Težina</h2><div class="segment">${Object.entries(D.tezine).map(([id, t]) => `<button type="button" class="${id === at ? 'on' : ''}" aria-pressed="${id === at}" data-a="tezina" data-v="${id}">${t.naziv}</button>`).join('')}</div><p>${esc(D.tezine[at].opis)}</p><h2>Stranka</h2>
  ${D.stranke.igrive.map((p) => `<button type="button" class="stranka" style="--boja:${p.boja}" data-a="stranka" data-v="${p.id}">${portrait(p.lider, 'srednji')}<span><strong>${esc(p.naziv)}</strong><em>${esc(D.lik[p.lider].ime)} · početak: ${p.tezina.toLowerCase()}</em><small>${esc(p.opis)}</small></span></button>`).join('')}</div>${footer(button('Natrag', 'glavni', '', 'sporedni'))}`;
}

// ---- Preparation ----------------------------------------------------------
export function preparation(s, ui) {
  const p = party(s);
  const step = ui.korak || 0;
  const dots = `<p class="koraci">Priprema · korak ${step + 1} od 4</p>`;
  if (step === 0) {
    const all = D.partneri.partneri.filter((x) => x.lista === p.lista);
    return `<div class="list">${dots}${title(s.mandat > 1 ? 'Nova kampanja' : 'Predizborna koalicija', `Odaberi najviše ${D.partneri.najvise} partnera. Svaki donosi glasove i svaki nešto traži.`)}
    ${s.mandat > 1 ? `<p class="obavijest">Četiri godine su prošle. Birači ocjenjuju vaš mandat: polazna anketa je ${rating(s)}.</p>` : ''}
    ${all.map((x) => { const on = ui.partneri.includes(x.id); return `<button type="button" class="kartica izbor ${on ? 'on' : ''}" aria-pressed="${on}" data-a="partner" data-v="${x.id}" ${!on && ui.partneri.length >= D.partneri.najvise ? 'disabled' : ''}>${person(x.lik, `<small class="oznaka">${esc(x.naziv)}</small>`)}<p>“${esc(x.citat)}”</p><p><b>Traži:</b> ${esc(x.trazi)}</p>${chips({ rejting: x.rejting, jedinstvo: x.jedinstvo })}<small>Najmanje mandata +${x.minimum}, jači u ${x.jedinica}. jedinici</small></button>`; }).join('')}</div>${footer(button(ui.partneri.length ? 'Dalje' : 'Dalje bez partnera', 'korak', 1))}`;
  }
  if (step === 1) {
    if (ui.biraj) {
      const pool = C.candidatePool(s).sort((a, b) => (b.jedinica === ui.biraj) - (a.jedinica === ui.biraj) || b.poznatost - a.poznatost);
      return `<div class="list">${title(`${ui.biraj}. ${D.jedinice[ui.biraj - 1].naziv}`, 'Tko nosi listu?')}${pool.map((c) => { const at = Object.keys(ui.nositelji).find((d) => ui.nositelji[d] === c.id); return `<button type="button" class="kartica izbor ${ui.nositelji[ui.biraj] === c.id ? 'on' : ''}" data-a="nositelj" data-v="${c.id}">${person(c.id, `<small>Poznatost ${'●'.repeat(c.poznatost)}${'○'.repeat(5 - c.poznatost)} · Rizik ${'●'.repeat(c.rizik)}${'○'.repeat(5 - c.rizik)}</small>${at ? `<small class="oznaka">Sada u ${at}. jedinici</small>` : c.jedinica === ui.biraj ? '<small class="oznaka">Domaći teren</small>' : ''}`)}</button>`; }).join('')}</div>${footer(button('Natrag', 'biraj', 0, 'sporedni'))}`;
    }
    return `<div class="list">${dots}${title('Nositelji lista', 'Poznato lice donosi glasove, a domaći teren pomaže. Dodirni jedinicu za promjenu.')}
    ${D.jedinice.map((j) => `<button type="button" class="kartica nositelj" data-a="biraj" data-v="${j.broj}"><b>${j.broj}</b>${portrait(ui.nositelji[j.broj], 'mali')}<span><strong>${esc(D.lik[ui.nositelji[j.broj]].ime)}</strong><small>${esc(j.naziv)}</small></span><em>${'●'.repeat(D.lik[ui.nositelji[j.broj]].poznatost)}</em></button>`).join('')}</div>${footer(button('Natrag', 'korak', 0, 'sporedni') + button('Dalje', 'korak', 2))}`;
  }
  if (step === 2) {
    return `<div class="list">${dots}${title('Tri glavne teme', 'Svaka tema je i obećanje. Kad dođeš na vlast, netko će ga izvaditi iz ladice.')}
    ${D.teme.teme.map((t) => { const on = ui.teme.includes(t.id); const a = p.afinitet[t.id]; return `<button type="button" class="kartica izbor ${on ? 'on' : ''}" aria-pressed="${on}" data-a="glavnaTema" data-v="${t.id}" ${!on && ui.teme.length >= 3 ? 'disabled' : ''}><strong>${esc(t.naziv)}</strong><small>“${esc(t.obecanje)}”</small><small class="${a > 0 ? 'plus' : a < 0 ? 'minus' : ''}">${a > 1 ? 'Vaša najjača tema' : a > 0 ? 'Birači vam vjeruju' : a === 0 ? 'Birači su neodlučni' : 'Birači vam ne vjeruju'}</small></button>`; }).join('')}</div>${footer(button('Natrag', 'korak', 1, 'sporedni') + button(`Dalje (${ui.teme.length}/3)`, 'korak', 3, 'glavni', ui.teme.length !== 3))}`;
  }
  return `<div class="list">${dots}${title('Ton kampanje', 'Kako će vas ljudi zapamtiti?')}${D.teme.tonovi.map((t) => `<button type="button" class="kartica izbor ${ui.ton === t.id ? 'on' : ''}" aria-pressed="${ui.ton === t.id}" data-a="ton" data-v="${t.id}"><strong>${t.naziv}</strong><small>${t.opis}</small></button>`).join('')}</div>${footer(button('Natrag', 'korak', 2, 'sporedni') + button('Kreni u kampanju', 'kreni'))}`;
}

// ---- Campaign -------------------------------------------------------------
// The theme and the terrain are panels on the hub. These two screens stay for older saves.
export const theme = (s, ui) => `<div class="list">${title('Tema tjedna', `${s.tjedan}. tjedan. O čemu ovaj tjedan govori cijela stranka?`)}${themePanel(s, ui)}</div>`;
export const terrain = (s, ui) => `<div class="list">${title('Teren', 'Tri dolaska lidera i novac po jedinicama. Prvi dolazak vrijedi najviše.')}${terrainPanel(s, ui)}</div>`;

const KIND = { kampanja: '', nastup: 'Medijski nastup', debata: 'TV sučeljavanje', kriza: 'Kriza', konferencija: 'Konferencija za medije', aktualni: 'Aktualni sat', reforma: 'Reforma', rast: 'Razvoj', proracun: 'Proračun', posebni: 'Izvanredno', predsjednik: 'Pantovčak', pantovcak: 'Pantovčak', utrka: 'Kampanja', fiskalno: 'Europska komisija', afera: 'Afera', vanjska: 'Vanjska politika', demografija: 'Stanovništvo', vodstvo: 'Stranački izbori', opstrukcija: 'Opstrukcija', veto: 'Vraćen zakon', potez: 'Potez oporbe', nastavak: 'Stara odluka se vraća', oporba: 'Oporba' };
const quote = (t) => (/[“”]/.test(t) ? esc(t) : `“${esc(t)}”`);
// The upper part of an event: who came, what happened and what is asked.
function question(s, e) {
  const c = D.lik[e.donosi];
  return `<div class="pozornica">${sceneFor(e.podrucje, e.podvrsta)}${portrait(e.donosi, 'veliki')}<div class="plocica"><strong>${esc(c.ime)}</strong><small>${esc(jobTitle(s, e.donosi))}</small></div></div>
  <div class="tijelo"><p class="rubrika">${esc([KIND[e.podvrsta], e.podrucje].filter((x, i, a) => x && a.indexOf(x) === i).join(' · '))}${e.afera ? ` · ${esc(e.afera.naziv)}, ${e.afera.poglavlje}. poglavlje` : ''}${e.podvrsta === 'debata' && D.debata.some((d) => d.id === e.id) ? ` · ${D.debata.findIndex((d) => d.id === e.id) + 1}/7` : ''}</p><h1>${esc(e.naslov)}</h1>${e.podsjetnik ? `<p class="podsjetnik">${esc(e.podsjetnik)}</p>` : ''}<p>${esc(e.situacija)}</p><blockquote>${quote(e.pitanje)}</blockquote>`;
}
export function event(s) {
  const e = s.ekran;
  return `<article class="dogadjaj">${question(s, e)}
  <div class="odgovori">${e.odgovori.map((a, i) => `<button type="button" class="odgovor" data-a="odgovor" data-v="${i}"><span>${esc(a.tekst)}</span>${hints(a.odmah, a.odgodjeno?.ucinci?.bdp)}</button>`).join('')}</div></div></article>`;
}
// What an answer brought. Used under the question and under the vote on a law.
export function result(s, e) {
  const r = e.reakcija;
  return `${chips(e.promjene)}
  <div class="reakcija">${portrait(r.lik, 'srednji')}<div><strong>${esc(D.lik[r.lik].ime)}</strong><p>${esc(r.tekst)}</p><small class="${r.odnos > 0 ? 'plus' : 'minus'}">Odnos ${signed(r.odnos)}</small></div></div>
  ${e.obecanje ? `<p class="obavijest"><b>Novo obećanje:</b> ${esc(e.obecanje.tekst)}. Birači pamte.</p>` : ''}${e.ispunjeno?.length ? `<p class="obavijest"><b>${e.odabir === 0 ? 'Ispunjeno' : 'Djelomično ispunjeno'}:</b> ${esc(e.ispunjeno.join('; '))}</p>` : ''}
  ${e.ministar && e.ministar.sposobnost !== 3 ? `<p class="obavijest">${esc(D.lik[e.ministar.id].ime)} vodi provedbu. ${e.ministar.sposobnost > 3 ? 'Sposobnost resora pojačala je dobro i ublažila loše.' : 'Resor se nije snašao, pa je ishod slabiji od očekivanog.'}</p>` : ''}${successors(e.novi)}
  <p class="odgoda">${e.odgoda === 'pobjeda' ? 'Ova odluka može doći na naplatu ako uđeš u vladu.' : 'Ova odluka imat će posljedice i kasnije.'}</p>${feed(s, e.naslov, e.odgovor, e.promjene)}`;
}
// After a decision: straight to the next open item, or back to the hub.
export function after(s, label = 'Dalje') {
  const free = label === 'Dalje' && s.razdoblje && s.otvorena && !s.red.some((x) => x.k !== 'provjera') && !s.ekran.prekid;
  if (!free) return footer(button(label, 'nastaviKorak'));
  const rest = s.inbox.filter((x) => x.id !== s.otvorena);
  const more = rest.some((x) => ready(s, x) && x.cijena <= s.energija.ima);
  // Nothing required is left and nothing else can be opened, so the period may end from here.
  if (!more && !rest.some((x) => x.obavezno)) return footer(button('Na radni stol', 'nastaviKorak', '', 'sporedni uski') + button(s.faza === 'kampanja' ? 'Završi tjedan' : 'Završi tromjesečje', 'zavrsiRazdoblje'));
  return footer(button(more ? 'Natrag' : 'Na radni stol', 'nastaviKorak', '', more ? 'sporedni uski' : 'glavni') + (more ? button('Sljedeća tema', 'sljedeca') : ''));
}
export function outcome(s) {
  const e = s.ekran;
  const next = after(s, e.glasanje ? 'Na glasanje' : 'Dalje');
  // The outcome opens in place: same question, only the chosen answer, then the effects.
  if (e.prije) return `<article class="dogadjaj">${question(s, { ...e, ...e.prije })}<div class="ishod"><h2 class="tvoj-odgovor" tabindex="-1">${esc(e.odgovor)}</h2>${result(s, e)}</div></div></article>${next}`;
  return `<div class="list ishod"><p class="rubrika">${esc(e.naslov)}</p><h2 class="tvoj-odgovor" tabindex="-1">${esc(e.odgovor)}</h2>${result(s, e)}</div>${next}`;
}
const newsItem = (s, n) => `<section><small>${esc(n.izvor)}</small><p>${esc(fill(s, n.tekst))}</p>${chips(n.promjene)}</section>`;
// The two strongest consequences stand in front, the others open on tap.
// Topics nobody answered in time.
export const unanswered = (s, list) => (list?.length ? `<div class="kartica zanemareno"><strong>Bez odgovora</strong>${list.map((x) => `<p><small>${esc(x.izvor)}</small>${esc(x.tekst)}</p>${chips(x.promjene)}${x.dalje ? '<p class="odgoda">Ovo još nije gotovo.</p>' : ''}`).join('')}</div>` : '');
export function newsList(s, list) {
  if (!list?.length) return '';
  const weight = (n) => Object.entries(n.promjene || {}).reduce((t, [k, v]) => t + Math.abs(v) * ({ bdp: 15, deficit: 12, delegati: 0.05 }[k] || 1), 0);
  const sorted = [...list].sort((p, q) => weight(q) - weight(p));
  const rest = sorted.slice(2);
  return `<div class="novine"><p class="rubrika">Ranije odluke stigle su na naplatu</p>${sorted.slice(0, 2).map((n) => newsItem(s, n)).join('')}${rest.length ? `<details><summary>Još posljedica: ${rest.length}</summary>${rest.map((n) => newsItem(s, n)).join('')}</details>` : ''}</div>`;
}
export function news(s) {
  return `<div class="list"><div class="novine"><p class="rubrika">Jutarnji pregled</p><h1>Ranije odluke stigle su na naplatu</h1>${s.ekran.stavke.map((x) => `<section><small>${esc(x.izvor)}</small><p>${esc(fill(s, x.tekst))}</p>${chips(x.promjene)}</section>`).join('')}</div></div>${footer(button('Dalje', 'dalje'))}`;
}
export function message(s) {
  const e = s.ekran;
  return `<div class="poruka">${SCENES[e.slika || 'ured']()}<div class="tijelo"><h1>${esc(e.naslov)}</h1><p>${esc(e.tekst)}</p>${chips(e.promjene)}${s.faza === 'vladanje' ? feed(s, e.naslov, e.tekst, e.promjene) : ''}</div></div>${footer(button(e.gumb, e.cilj === 'pregovori' ? 'zaStol' : 'dalje'))}`;
}
// The body of an overview stands on its own screen at the end of a term and on the hub as news.
export function weekBody(s, e) {
  const diff = e.poslije - e.prije;
  // Without a poll only the direction is known.
  const change = knows(s, 'anketa') ? signed(Math.round(diff * 10) / 10) : diff > 0.3 ? 'raste' : diff < -0.3 ? 'pada' : 'stoji';
  return `<div class="kartica"><p class="velika-brojka">${rating(s)} <small class="${diff >= 0 ? 'plus' : 'minus'}">${change}</small></p>${pollChart(s)}</div>
  ${newsList(s, e.vijesti)}<details class="kartica"><summary>Što je pomaknulo anketu</summary>${e.stavke.map((n) => `<div class="stavka"><span>${esc(n.tekst)}</span>${chips(n.promjene)}</div>`).join('')}</details>`;
}
export const week = (s) => `<div class="list">${title(`Kraj ${s.tjedan}. tjedna`, 'Nova anketa je stigla.')}${unanswered(s, s.ekran.zanemareno)}${weekBody(s, s.ekran)}</div>${footer(button(s.tjedan < 8 ? 'Sljedeći tjedan' : 'Prema sučeljavanju', 'dalje'))}`;

// ---- Election night -------------------------------------------------------
export function electionNight(s) {
  const e = s.ekran;
  const r = s.izbori;
  const own = party(s).lista;
  const n = e.otkriveno;
  const N = D.izborna_noc;
  const totals = {};
  r.jedinice.slice(0, n).forEach((d) => Object.entries(d).forEach(([id, v]) => { totals[id] = (totals[id] || 0) + v; }));
  const done = n >= 10;
  const show = done ? r.mandati : totals;
  const order = ['LIJEVI', 'IDS', 'HSS', 'NPS', 'SDSS', 'MANJINE', 'NEZAVISNI', 'MOST', 'HSLS', 'SUVERENISTI', 'DP', 'HDZ'];
  const groups = order.filter((id) => show[id]).map((id) => ({ id, broj: show[id], ...partyInfo(id) })).map((g) => ({ ...g, broj: show[g.id] }));
  let comment = N.uvod[1];
  let who = N.analiticar;
  let last = '';
  if (n > 0) {
    const d = r.jedinice[n - 1];
    const expected = (D.stranke.liste[own].sredina * D.stranke.liste[own].snagaPoJedinicama[n - 1]) / D.stranke.liste[own].snagaPoJedinicama.reduce((a, b) => a + b, 0);
    const delta = (d[own] || 0) - expected;
    const set = delta > 0.75 ? N.iznad : delta < -0.75 ? N.ispod : N.prosjek;
    comment = set[(n + r.ocjena) % set.length];
    who = n % 3 === 0 ? N.voditelj : N.analiticar;
    last = `<div class="kartica"><strong>${n}. ${esc(D.jedinice[n - 1].naziv)}</strong><div class="trake">${Object.entries(d).sort((a, b) => b[1] - a[1]).map(([id, v]) => `<div><span>${esc(partyInfo(id).naziv)}</span><i><u style="width:${(v / 14) * 100}%;background:${partyInfo(id).boja}"></u></i><b>${v}</b></div>`).join('')}</div></div>`;
  }
  const exit = `<div class="kartica"><strong>Izlazne ankete</strong><div class="trake">${Object.entries(r.izlazna).map(([id, v]) => `<div><span>${esc(partyInfo(id).naziv)}</span><i><u style="width:${(v / 76) * 100}%;background:${partyInfo(id).boja}"></u></i><b>${v}</b></div>`).join('')}</div></div>`;
  const final = done ? `<div class="kartica"><strong>Konačan raspored: 151 mandat</strong><small>Uključena su 3 mandata dijaspore i 8 manjinskih.</small><p>Ocjena kampanje: <b>${r.ocjena}/100</b></p>${own === 'LIJEVI' ? `<p>Unutar zajedničke liste: SDP <b>${r.SDP}</b>, Možemo! <b>${r.MOZEMO}</b>.</p>` : ''}<h2>Moguće većine</h2>${e.vecine.map((m) => `<div class="stavka"><span>${esc(m.naziv)}</span><b class="${m.moguce ? 'plus' : 'minus'}">${m.ruke}${m.moguce ? '' : ', premalo'}</b></div>`).join('')}</div>` : '';
  return `<div class="noc"><p class="uzivo">Izborna noć · ${n}/10 jedinica</p>${hemicycle(groups)}<div class="legenda">${groups.sort((a, b) => b.broj - a.broj).map((g) => `<span><i style="background:${g.boja}"></i>${esc(g.naziv)} <b>${g.broj}</b></span>`).join('')}</div></div>
  <div class="list">${n === 0 ? `<p>${esc(N.uvod[0])}</p>${exit}` : `${last}<div class="kartica">${nightMap(r.jedinice.slice(0, n))}<small>Boja pobjednika i njegovi mandati u svakoj jedinici (od 14).</small></div>`}<div class="reakcija">${portrait(who, 'mali')}<p>${esc(comment)}</p></div>${final}</div>${footer(done ? button('Idemo po potpise', 'pantovcak') : button('Pokaži sve', 'sveJedinice', '', 'sporedni') + button(n ? 'Sljedeća jedinica' : 'Prva jedinica', 'jedinicaDalje'))}`;
}

// ---- Coalition talks ------------------------------------------------------
export function talks(s) {
  const t = s.pregovori;
  const hands = K.handsNow(t);
  const rival = K.rivalHands(t);
  const status = { potpisao: 'Potpisano', protivniku: 'Potpisali s protivnikom', odbio: 'Napustili stol' };
  const pct = (v) => Math.min(100, (v / 90) * 100);
  return `<div class="list"><p class="rubrika">Krug ${t.krug} od ${D.pregovori.krugovi} · sastanaka u krugu: ${t.sastanci}</p>${title('Do 76 potpisa')}
  ${s.ekran.zadnje ? `<div class="reakcija" role="status">${portrait(s.ekran.zadnje.lik, 'srednji')}<div><strong>${s.ekran.zadnje.potpis ? 'Potpisano' : 'Još bez potpisa'}: ${esc(D.lik[s.ekran.zadnje.lik].ime)}</strong><p>${esc(s.ekran.zadnje.tekst)}</p></div></div>` : ''}${s.ekran.vijest ? `<p class="obavijest"><b>Novi krug.</b> ${esc(s.ekran.vijest)}</p>` : ''}
  <div class="kartica utrka"><div><span>Vi</span><i><u style="width:${pct(hands)}%;background:${party(s).boja}"></u></i><b>${hands}</b></div><div><span>${esc(partyInfo(t.protivnik.lista).naziv)}</span><i><u style="width:${pct(rival)}%;background:${partyInfo(t.protivnik.lista).boja}"></u></i><b>${rival}</b></div></div>
  ${hands >= 76 ? `<p class="obavijest">Imate većinu. ${t.sastanci ? 'Možete odmah na Pantovčak ili potražiti još koji potpis za svaki slučaj.' : 'Vrijeme je za Pantovčak.'}</p>` : ''}
  ${Object.entries(t.akteri).map(([id, a]) => {
    const block = a.status === 'otvoren' && K.blockedBy(s, id);
    const cur = K.currentInterest(s, id);
    const off = a.status !== 'otvoren' || block || t.sastanci < 1;
    return `<button type="button" class="kartica izbor akter ${a.status === 'potpisao' ? 'on' : ''}" data-a="akter" data-v="${id}" ${off ? 'disabled' : ''}>${person(D.akter[id].lik, `<small class="oznaka">${esc(partyInfo(id).naziv)} · ${a.mandati} ${a.mandati === 1 ? 'mandat' : 'mandata'}</small>`)}${a.status !== 'otvoren' ? `<small>${status[a.status]}</small>` : block ? `<small class="minus">Ne može u većinu: ${esc(block)}</small>` : `<div class="interes"><i><u style="width:${cur}%"></u><s></s></i><small>Spremnost za potpis ${num(cur)}/60${a.protivnik > 45 ? ' · <b class="minus">naginje protivniku</b>' : ''}</small></div>`}</button>`;
  }).join('')}
  <h2>Prebjezi iz drugih klubova</h2>${D.pregovori.prebjezi.map((d) => `<button type="button" class="kartica izbor ${t.prebjezi[d.id] === 'da' ? 'on' : ''}" data-a="prebjeg" data-v="${d.id}" ${t.prebjezi[d.id] || t.sastanci < 1 ? 'disabled' : ''}>${person(d.id)}<p>${esc(d.tekst)}</p>${t.prebjezi[d.id] ? `<small>${t.prebjezi[d.id] === 'da' ? (D.lik[d.id].spol === 'z' ? 'Prešla k vama' : 'Prešao k vama') : 'Ostaje u svom klubu'}</small>` : chips(d.ucinci)}</button>`).join('')}</div>
  ${footer(hands >= 76 ? button('Predaj potpise i preuzmi vlast', 'vlast') : button('Zaključi krug', 'krug', '', 'sporedni'))}`;
}
export function negotiation(s, ui) {
  const id = ui.akter;
  const a = s.pregovori.akteri[id];
  const def = D.akter[id];
  const chosen = def.zahtjevi.filter((z) => ui.prihvat.includes(z.id)).reduce((x, z) => x + z.vrijednost, 0);
  const cur = K.currentInterest(s, id);
  const type = { ministarstvo: 'Ministarstvo', novac: 'Novac za kraj', program: 'Program', funkcija: 'Funkcija' };
  return `<article class="dogadjaj"><div class="pozornica niska">${SCENES.ured()}${portrait(def.lik, 'veliki')}<div class="plocica"><strong>${esc(D.lik[def.lik].ime)}</strong><small>${esc(partyInfo(id).naziv)} · ${a.mandati} ${a.mandati === 1 ? 'mandat' : 'mandata'}</small></div></div><div class="tijelo"><p>${esc(fill(s, def.uvod))}</p>
  <div class="interes"><i><u class="ponuda" style="width:${Math.min(100, cur + chosen)}%"></u><u style="width:${cur}%"></u><s></s></i><small>${num(cur)}${chosen ? ` + ${chosen}` : ''} od potrebnih 60</small></div><h2>Što prihvaćate?</h2>
  ${def.zahtjevi.map((z) => { const had = a.prihvaceno.includes(z.id); const on = had || ui.prihvat.includes(z.id); return `<button type="button" class="kartica izbor ${on ? 'on' : ''}" aria-pressed="${on}" data-a="zahtjev" data-v="${z.id}" ${had ? 'disabled' : ''}><small class="oznaka">${type[z.vrsta]} · +${z.vrijednost}</small><strong>${esc(z.tekst)}</strong>${had ? '<small>Već prihvaćeno</small>' : chips(z.ucinci)}</button>`; }).join('')}</div></article>${footer(button('Odustani', 'odustani', '', 'sporedni') + button('Pošalji ponudu', 'ponuda'))}`;
}
export function meeting(s) {
  const e = s.ekran;
  const who = e.lik || D.akter[e.akter].lik;
  return `<div class="list sredina">${portrait(who, 'veliki')}<h1>${e.potpis ? 'Potpisano' : 'Još bez potpisa'}</h1><p>${esc(e.tekst)}</p><p class="velika-brojka">${K.handsNow(s.pregovori)}<small> od 76</small></p></div>${footer(button('Natrag za stol', 'zaStolSastanak'))}`;
}

// ---- Governing ------------------------------------------------------------
export function reforms(s) {
  const open = availableReforms(s);
  const promised = (t) => s.obecanja.some((o) => o.tema === t.id && o.status !== 'ispunjeno');
  open.sort((a, b) => promised(b) - promised(a));
  return `<div class="list">${title('Velika reforma godine', 'Jednom godišnje Vlada može otvoriti jednu veliku temu. Puna reforma ispunjava obećanja i ostaje iza vas. Polovična se kasnije vraća sama. Prije toga mora proći u Saboru.')}${open.map((t) => `<button type="button" class="kartica izbor" data-a="reforma" data-v="${t.id}"><strong>${esc(D.dogadjaj[t.reforma].naslov)}</strong><small>${esc(t.naziv)}</small>${promised(t) ? '<small class="oznaka">Obećano biračima</small>' : ''}</button>`).join('')}</div>${footer(button('Ove godine ništa', 'reforma', '', 'sporedni'))}`;
}
const LEVEL = { '-1': 'Manje', 0: 'Isto', 1: 'Više' };
export function budget(s, ui) {
  const e = s.ekran;
  const plan = ui.proracun;
  const { ucinci, partneri } = G.budgetEffects(s, plan);
  const vote = G.budgetVotes(s, plan);
  const growth = Math.round(G.budgetGrowth(plan).reduce((x, g) => x + g.ucinci.bdp, 0) * 100) / 100;
  const row = (id, name, labels) => `<div class="resor"><strong>${esc(name)}</strong><div class="segment" role="group" aria-label="${esc(name)}">${[-1, 0, 1].map((v) => `<button type="button" class="${plan[id] === v ? 'on' : ''}" aria-pressed="${plan[id] === v}" data-a="resor" data-v="${id}:${v}">${labels[v]}</button>`).join('')}</div></div>`;
  return `<div class="list">${title('Državni proračun', e.citanje === 2 ? 'Drugo čitanje. Ako ni sada ne prođe, Vlada pada.' : 'Rasporedi novac po resorima. Bez 76 glasova Vlada pada nakon drugog čitanja.')}
  ${e.propao ? `<p class="obavijest los">Prvo čitanje nije prošlo: ${e.propao.za} glasova za. Protiv: ${esc(e.propao.protiv.join(', ') || 'nedostaje ruku')}.</p>` : ''}
  <div class="kartica">${D.resori.resori.map((r) => row(r.id, r.naziv, LEVEL)).join('')}${row('porezi', 'Porezi', { '-1': 'Niži', 0: 'Isti', 1: 'Viši' })}</div>
  <div class="kartica"><strong>Procjena</strong>${chips(ucinci)}<div class="stavka"><span>Rast kasnije<small>Znanje, infrastruktura i porezi vide se za jednu do dvije godine</small></span><b class="${growth > 0 ? 'plus' : growth < 0 ? 'minus' : ''}">BDP ${signed(growth)}</b></div><div class="stavka"><span>Glasova za</span><b class="${vote.za >= 76 ? 'plus' : 'minus'}">${vote.za} / 76</b></div>${Object.entries(partneri).map(([id, d]) => { const now = s.vlada.partneri[id].zadovoljstvo; return `<div class="stavka"><span>${esc(partyInfo(id).naziv)}</span><b class="${now + d < 30 ? 'minus' : ''}">${now + d < 30 ? 'protiv' : 'za'}${d ? ` (${signed(d)})` : ''}</b></div>`; }).join('')}</div></div>${footer(button('Pošalji u Sabor', 'glasajProracun', '', vote.za >= 76 ? 'glavni' : 'opasni'))}`;
}
// `brief`: on the hub the Eurostat article opens on tap.
export function quarterBody(s, e, brief = false) {
  const h = s.vlada.povijest.slice(-8);
  const line = (key, color) => `<polyline points="${h.map((p, i) => `${14 + (i * 372) / Math.max(1, h.length - 1)},${104 - p[key]}`).join(' ')}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linejoin="round"/>`;
  return `${e.ukupno ? `<div class="kartica"><strong>Promjena na kraju tromjesečja</strong>${chips(e.ukupno) || '<p>Sve je ostalo kako je bilo.</p>'}</div>` : ''}
  ${e.ciljevi ? `<div class="kartica"><strong>Pola mandata: gdje su ciljevi</strong>${goalRows(e.ciljevi)}</div>` : ''}
  ${e.izvjesce && !brief ? eurostatCard(e.izvjesce) : ''}${opponentNews(e.oporba)}${newsList(s, e.vijesti)}${e.izvjesce && brief ? `<details class="kartica"><summary>Eurostat: ${esc(e.izvjesce.naslov)}</summary>${eurostatCard(e.izvjesce)}</details>` : ''}
  <details class="kartica" ${e.ukupno ? '' : 'open'}><summary>Odakle promjene</summary>${h.length > 1 ? `<svg class="graf" viewBox="0 0 400 112" role="img" aria-label="Kretanje pokazatelja"><path d="M14 54H386" stroke="#d9ccb1" stroke-width="1.5"/>${line('javnost', '#a63228')}${line('proracun', '#b98a2f')}${line('bruxelles', '#23477a')}</svg><div class="legenda"><span><i style="background:#a63228"></i>Javnost</span><span><i style="background:#b98a2f"></i>Proračun</span><span><i style="background:#23477a"></i>Bruxelles</span></div>` : ''}${e.stavke.map((n) => `<div class="stavka"><span>${esc(n.tekst)}</span>${chips(n.promjene) || '<small>bez promjene</small>'}</div>`).join('')}</details>`;
}
export const quarter = (s) => `<div class="list">${title('Kraj tromjesečja', esc(G.quarterName(s)))}${unanswered(s, s.ekran.zanemareno)}${quarterBody(s, s.ekran)}</div>${footer(button(s.vlada.tromjesecje < 16 ? 'Sljedeće tromjesečje' : 'Raspiši izbore', 'dalje'))}`;
// Who takes over a ministry. Opened from the list of ministers.
export const replaceMinister = (s, ui) => `<div class="list">${title(D.resori.ministarstva[ui.resor], 'Tko dolazi umjesto dosadašnjeg ministra? Smijenjeni se neće razveseliti.')}${candidateGroups(s, G.replacements(s, ui.resor).map((c) => c.id), (id) => candidateCard(s, id, ui.resor, 'zamijeni'))}</div>${footer(button('Odustani', 'natrag', '', 'sporedni'))}`;

// ---- Ending ---------------------------------------------------------------
export function ending(s) {
  const e = s.ekran;
  const b = e.bodovi;
  const row = (n, v, d) => `<div class="stavka"><span>${n}<small>${d}</small></span><b>${v}</b></div>`;
  return `<div class="list"><div class="novine kraj"><p class="rubrika">${esc(e.medij)} · izmišljeni članak</p><h1>${esc(e.naslov)}</h1>${portrait(party(s).lider, 'veliki')}${e.clanak.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
  <div class="kartica ocjena"><small>Ocjena vladavine</small><h1>${esc(e.ocjena.naziv)}</h1><p>${esc(e.ocjena.opis)}</p><p class="velika-brojka">${b.ukupno}<small> bodova</small></p>${b.tezina ? `<p>Težina: <b>${esc(b.tezina)}</b>${b.mnozitelj !== 1 ? ` (bodovi × ${num(b.mnozitelj, 1)})` : ''}</p>` : ''}</div>
  <div class="kartica">${row('Mandati', b.mandati, `ukupno osvojeno: ${s.brojac.mandati}`)}${row('Vladanje', b.vladanje, quartersText(s.brojac.tromjesecja))}${row('Nasljedstvo', b.nasljedstvo, `${b.rast ? `rast BDP-a ${signed(b.rast.rast)} i prekretnice (${b.rast.prekretnice}): ${b.rast.bodovi} bodova, ` : ''}${s.ciljevi?.povijest.length ? `ciljevi mandata: ${s.ciljevi.povijest.reduce((a, c) => a + c.bodovi, 0)} bodova, ` : ''}reformi: ${s.reforme.length}, ispunjenih obećanja: ${s.obecanja.filter((o) => o.status === 'ispunjeno').length}`)}${b.oporba ? row('Oporba', b.oporba, `${quartersText(s.brojac.oporba)}, zakona: ${s.brojac.oporbaZakoni}, povrataka na vlast: ${s.brojac.povratci}`) : ''}${row('Stanje države', b.stanje, 'Javnost, Proračun i Bruxelles')}</div><details class="kartica"><summary>Kronika ove partije</summary>${chronicleList(s, 'vazno')}</details>${button('Cijela kronika', 'kronika', '', 'sporedni')}${button('Postignuća', 'postignuca', '', 'sporedni')}</div>${footer(button('Nova igra', 'nova') + button('Izbornik', 'glavni', '', 'sporedni'))}`;
}
