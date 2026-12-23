// Connects the engine and the screens: one click = one action = one redraw.
import { D, applyNames, loadData } from './engine/data.js';
import * as Game from './engine/game.js';
import * as S from './ui/screens.js';
import * as Save from './save.js';
import { europeScreen, eurostatScreen, readChart } from './ui/europe.js';
import { forming } from './ui/cabinet.js';
import { assign } from './engine/cabinet.js';
import { achievementList, chronicle } from './ui/chronicle.js';
import { reached } from './engine/chronicle.js';
import { partyVote } from './ui/leadership.js';
import { law, lawList, lawVote } from './ui/laws.js';
import { chooseGoals, judgement } from './ui/goals.js';
import * as Loc from './ui/local.js';
import * as Mid from './ui/midterm.js';
import * as Opp from './ui/opposition.js';
import { header } from './ui/parts.js';
import { upgradePortraits } from './ui/avatar.js';

const app = document.getElementById('app');
let state = null;
let overlay = ['menu']; // pages above the running game; empty = the game itself
let ui = {};

function resetUi() {
  const e = state?.ekran;
  ui = {};
  if (e?.vrsta === 'priprema') ui = { korak: 0, partneri: [], nositelji: { ...state.nositelji }, teme: [], ton: 'pozitivan' };
  if (e?.vrsta === 'sastav') ui = { kabinet: { ...e.gov.cabinet }, biraj: null };
  if (e?.vrsta === 'ciljevi') ui = { ciljevi: [] };
  if (e?.vrsta === 'oporbaPocetak') ui = { ciljevi: [] };
  if (e?.vrsta === 'oporbaRad') ui = { rad: [] };
  if (e?.vrsta === 'lokalniPlan') ui = { tezista: [] };
  if (e?.vrsta === 'zakon') ui = { ustupci: [] };
  if (e?.vrsta === 'teren') ui = { plan: structuredClone(e.plan), jedinica: Math.max(0, e.plan.findIndex((p) => p.posjet)) };
  if (e?.vrsta === 'proracun') ui = { proracun: e.plan ? { ...e.plan } : { ...Object.fromEntries(D.resori.resori.map((r) => [r.id, 0])), porezi: 0 } };
}

const PAGES = { lokalno: () => Loc.localPower(state, ui), menu: S.menu, imena: () => S.ownNames(ui), europa: () => europeScreen(state), pomoc: S.help, spremljeno: () => S.saves(ui, state), izbornik: S.gameMenu, kronika: () => chronicle(state, ui), postignuca: achievementList, predaja: S.confirmQuit, stranka: () => S.partySelect(ui), stanje: () => S.overview(state, ui) };
const SCREENS = { lokalniPlan: Loc.plan, priprema: S.preparation, tema: S.theme, dogadjaj: S.event, ishod: S.outcome, vijesti: S.news, poruka: S.message, teren: S.terrain, tjedan: S.week, izbornaNoc: S.electionNight, pregovori: S.talks, sastanak: S.meeting, sastav: forming, stranacki: partyVote, ciljevi: chooseGoals, ocjenaMandata: judgement, zakoni: lawList, zakon: law, glasanje: lawVote, reforme: S.reforms, proracun: S.budget, eurostat: eurostatScreen, kandidat: Mid.candidate, krug: Mid.round, izboriRezultat: Mid.raceResult, tromjesecje: S.quarter, kraj: S.ending, poraz: Opp.defeat, oporbaPocetak: Opp.start, oporbaRad: Opp.work, oporbaIshod: Opp.workResult, tromjesecjeOporbe: Opp.quarter, padVlade: Opp.fallen, ocjenaOporbe: Opp.judged };

function render(toTop = true) {
  const page = overlay.at(-1);
  const talking = !page && state.ekran.vrsta === 'pregovori' && ui.akter;
  const body = page ? PAGES[page]() : (talking ? S.negotiation : SCREENS[state.ekran.vrsta])(state, ui);
  app.innerHTML = `${page ? '' : header(state)}<main tabindex="-1" class="${toTop ? 'ulaz' : ''}">${body}</main>`;
  if (toTop) { window.scrollTo(0, 0); app.querySelector('main').focus({ preventScroll: true }); }
  upgradePortraits(app);
}

// Runs an engine step, saves the game and draws the new screen.
function play(step) {
  step();
  Save.save('auto', state);
  resetUi();
  // An outcome opens under its question, so the page stays and moves only to the answer.
  const inPlace = state.ekran.vrsta === 'ishod' && state.ekran.prije;
  render(!inPlace);
  if (inPlace) { const h = app.querySelector('.tvoj-odgovor'); h.scrollIntoView({ block: 'start' }); h.focus({ preventScroll: true }); }
  celebrate(Save.achievements(reached(state)).novo);
}
// Short message at the top when an achievement is reached for the first time on this device.
let timer;
function celebrate(ids) {
  if (!ids?.length) return;
  const box = document.getElementById('dojava');
  box.textContent = `★ ${ids.length > 1 ? 'Postignuća' : 'Postignuće'}: ${ids.map((id) => D.postignuca.find((p) => p.id === id).naziv).join(', ')}`;
  box.className = 'vidi';
  clearTimeout(timer);
  timer = setTimeout(() => { box.className = ''; }, 5000);
}
const toggle = (list, id, max) => (list.includes(id) ? list.filter((x) => x !== id) : list.length < max ? [...list, id] : list);
const open = (page) => { overlay.push(page); render(); };
function begin(loaded) { state = Game.upgrade(loaded); overlay = []; resetUi(); render(); }

const ACTIONS = {
  // Menus
  nastavi: () => begin(Save.load('auto').state),
  nova: () => { overlay = ['menu', 'stranka']; render(); },
  spremljeno: () => { ui.poruka = ''; ui.kod = ''; open('spremljeno'); },
  pomoc: () => open('pomoc'),
  imena: () => { ui.poruka = ''; ui.imena = Save.names(); open('imena'); },
  spremiImena: () => {
    ui.imena = document.getElementById('imena').value;
    const saved = Save.names(ui.imena.trim());
    const r = applyNames(ui.imena);
    ui.poruka = `Promijenjeno imena: ${r.promijenjeno}.${r.nepoznato.length ? ` Nije prepoznato: ${r.nepoznato.slice(0, 5).join('; ')}${r.nepoznato.length > 5 ? ' …' : ''}.` : ''}${saved ? '' : ' Preglednik ne dopušta spremanje, pa vrijedi samo dok je stranica otvorena.'}`;
    render();
  },
  vratiImena: () => { Save.names(''); applyNames(''); ui.imena = ''; ui.poruka = 'Vraćena su izvorna imena.'; render(); },
  izbornik: () => open('izbornik'),
  stanje: () => { ui.promjene = null; ui.novi = null; open('stanje'); },
  europa: () => open('europa'),
  kronika: () => { ui.filtar = ''; open('kronika'); },
  filtar: (f) => { ui.filtar = f || ''; render(false); },
  postignuca: () => open('postignuca'),
  predaja: () => open('predaja'),
  lokalno: () => { ui.zupanija = null; ui.mjesto = null; open('lokalno'); },
  lokalnoSve: () => { ui.zupanija = null; render(); },
  lokalnoZupanija: (k) => { if (k === 'GZ') ui.mjesto = Loc.countyIndex(k); else ui.zupanija = k; render(); },
  lokalnoMjesto: (i) => { ui.mjesto = i; if (overlay.at(-1) === 'lokalno') render(); else { ui.izravno = true; open('lokalno'); } },
  lokalnoNatrag: () => { ui.mjesto = null; if (ui.izravno) { ui.izravno = false; overlay.pop(); } render(); },
  teziste: (k) => { ui.tezista = toggle(ui.tezista, k, D.izbori.lokalni.tezista); render(false); },
  potvrdiTezista: () => play(() => Game.localPlan(state, ui.tezista)),
  natrag: () => { overlay.pop(); render(); },
  glavni: () => { overlay = ['menu']; render(); },
  tezina: (id) => { ui.tezina = id; render(false); },
  stranka: (id) => { const tezina = ui.tezina || 'normalno'; overlay = []; play(() => { state = Game.newGame(id, undefined, tezina); }); },
  predajaDa: () => { overlay = []; play(() => Game.giveUp(state)); },
  spremi: (slot) => { ui.poruka = Save.save(slot, state) ? `Spremljeno na mjesto ${slot}.` : 'Preglednik ne dopušta spremanje.'; render(false); },
  ucitaj: (slot) => { const d = Save.load(slot); if (d) { begin(d.state); Save.save('auto', state); } },
  izvezi: () => { ui.kod = Save.toCode(state); ui.poruka = 'Kôd je spreman. Označi ga i kopiraj.'; render(false); const t = document.getElementById('kod'); t.focus(); t.select(); },
  uvezi: () => { const code = document.getElementById('kod').value; const s = Save.fromCode(code); if (s) { begin(s); Save.save('auto', state); } else { ui.kod = code; ui.poruka = 'Kôd nije ispravan. Kopiraj ga cijelog.'; render(false); } },
  // Preparation
  korak: (n) => { ui.korak = Number(n); ui.biraj = 0; render(); },
  partner: (id) => { ui.partneri = toggle(ui.partneri, id, D.partneri.najvise); render(false); },
  biraj: (n) => { ui.biraj = Number(n); render(); },
  nositelj: (id) => {
    // If the person already leads another list, the two swap places.
    const old = Object.keys(ui.nositelji).find((d) => ui.nositelji[d] === id);
    if (old) ui.nositelji[old] = ui.nositelji[ui.biraj];
    ui.nositelji[ui.biraj] = id; ui.biraj = 0; render();
  },
  glavnaTema: (id) => { ui.teme = toggle(ui.teme, id, 3); render(false); },
  ton: (id) => { ui.ton = id; render(false); },
  kreni: () => play(() => Game.startCampaign(state, ui)),
  // Campaign
  tema: (id) => { ui.tema = id; render(false); },
  potez: (id) => { ui.potez = ui.potez === id ? null : id; render(false); },
  potvrdiTemu: () => play(() => Game.pickTheme(state, ui.tema, ui.potez || null)),
  odgovor: (i) => play(() => Game.answer(state, Number(i))),
  nastaviKorak: () => play(() => Game.continueGame(state)),
  dalje: () => play(() => Game.next(state)),
  jedinica: (i) => { ui.jedinica = Number(i); render(false); },
  posjet: (i) => { ui.plan[i].posjet = ui.plan[i].posjet ? 0 : 1; render(false); },
  novacPlus: (i) => { ui.plan[i].novac++; render(false); },
  novacMinus: (i) => { ui.plan[i].novac--; render(false); },
  potvrdiTeren: () => play(() => Game.confirmTerrain(state, ui.plan)),
  // Election and talks
  jedinicaDalje: () => { state.ekran.otkriveno++; Save.save('auto', state); render(false); },
  sveJedinice: () => { state.ekran.otkriveno = 10; Save.save('auto', state); render(false); },
  pantovcak: () => play(() => Game.openPresident(state)),
  akter: (id) => { ui.akter = id; ui.prihvat = []; render(); },
  odustani: () => { ui.akter = null; render(); },
  zahtjev: (id) => { ui.prihvat = toggle(ui.prihvat, id, 9); render(false); },
  ponuda: () => play(() => Game.talk(state, ui.akter, ui.prihvat)),
  prebjeg: (id) => play(() => Game.askDefector(state, id)),
  // Kept for saves made on the old meeting screens.
  zaStolSastanak: () => play(() => Game.backToTalks(state)),
  zaStol: () => play(() => Game.toTalks(state)),
  krug: () => play(() => Game.closeRound(state)),
  vlast: () => play(() => Game.takeOffice(state)),
  kandidat: (id) => play(() => Game.chooseCandidate(state, id)),
  birajResor: (id) => { ui.biraj = id || null; render(); },
  ministar: (id) => { ui.kabinet = assign(ui.kabinet, state.ekran.gov.fromPartners, ui.biraj, id); ui.biraj = null; render(); },
  potvrdiVladu: () => play(() => Game.confirmCabinet(state, ui.kabinet)),
  // Governing
  cilj: (id) => { ui.ciljevi = toggle(ui.ciljevi, id, D.ciljevi.pravila.bira); render(false); },
  potvrdiCiljeve: () => play(() => Game.chooseGoals(state, ui.ciljevi)),
  uPripremu: () => play(() => Game.toPreparation(state)),
  // Opposition
  uOporbu: () => play(() => Game.enterOpposition(state)),
  zavrsiOvdje: () => play(() => Game.endHere(state)),
  ciljOporbe: (id) => { ui.ciljevi = toggle(ui.ciljevi, id, D.oporba.ciljeva); render(false); },
  potvrdiOporbu: () => play(() => Game.oppositionGoals(state, ui.ciljevi)),
  radOporbe: (id) => {
    if (ui.rad.some((x) => x.id === id)) ui.rad = ui.rad.filter((x) => x.id !== id);
    else ui.rad.push({ id, cilj: { zakon: D.teme.teme[0].id, partner: Object.keys(state.oporba.partneri)[0] }[id] });
    render(false);
  },
  metaPoteza: (v) => { const [id, cilj] = v.split(':'); ui.rad.find((x) => x.id === id).cilj = cilj; render(false); },
  kreniOporba: () => play(() => Game.oppositionWork(state, ui.rad)),
  novaVecina: () => play(() => Game.newMajority(state)),
  raniIzbori: () => play(() => Game.earlyElection(state)),
  reforma: (id) => play(() => Game.startReform(state, id || null)),
  predloziZakon: (id) => play(() => Game.proposeLaw(state, id || null)),
  ustupak: (k) => { ui.ustupci = toggle(ui.ustupci, k, 3); render(false); },
  povuciZakon: () => play(() => Game.withdrawLaw(state)),
  glasajZakon: () => play(() => Game.submitLaw(state, ui.ustupci)),
  resor: (v) => { const [id, n] = v.split(':'); ui.proracun[id] = Number(n); render(false); },
  glasajProracun: () => play(() => Game.submitBudget(state, ui.proracun)),
  odaberiResor: (id) => { ui.resor = id || null; render(); },
  zamijeni: (id) => { ui.promjene = Game.reshuffle(state, ui.resor, id); ui.novi = id; ui.resor = null; Save.save('auto', state); render(); },
};

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (el && !el.disabled) ACTIONS[el.dataset.a]?.(el.dataset.v);
});

for (const type of ['pointerdown', 'pointermove']) app.addEventListener(type, (e) => {
  const svg = e.target.closest('[data-graf]');
  if (svg) readChart(state, svg, e.clientX);
});

try {
  await loadData(async (name) => {
    const r = await fetch(`data/${name}.json`, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`data/${name}.json (${r.status})`);
    try { return await r.json(); } catch (err) { throw new Error(`Greška u datoteci data/${name}.json: ${err.message}`); }
  });
  applyNames(Save.names());
  render();
} catch (err) {
  app.innerHTML = '<main class="list"><h1>Igra se ne može učitati</h1><p></p><p>Ako si upravo uređivao datoteke u mapi data, provjeri zareze i navodnike.</p></main>';
  app.querySelector('p').textContent = err.message;
}
