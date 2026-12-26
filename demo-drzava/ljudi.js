// Six ministries, three people for each. Every style has one gain and one cost.
// Characters come from data/likovi.json; styles describe only how they do politics.
export const STYLES = {
  cuvar: { ime: ['Čuvar blagajne', 'Čuvarica blagajne'], plus: 'Proračun stoji bolje za 0,25 %.', minus: 'Svako povećanje troška stoji 1 snagu više.', saldo: 0.25, trosak: 1 },
  temeljit: { ime: ['Temeljit', 'Temeljita'], plus: 'Rezultati su 20 % bolji.', minus: 'Odluke se provode upola sporije.', ucinak: 0.2, brzina: 0.55 },
  brz: { ime: ['Brz', 'Brza'], plus: 'Odluke se provode gotovo dvostruko brže.', minus: 'Žurba stoji proračun 0,15 %.', brzina: 1.8, saldo: -0.15 },
  miritelj: { ime: ['Miritelj', 'Miriteljica'], plus: 'Odluke u ovom resoru stoje 1 snagu manje.', minus: 'Rezultati su 10 % slabiji.', cijena: -1, ucinak: -0.1 },
  omiljen: { ime: ['Miljenik kamera', 'Miljenica kamera'], plus: 'Svi birači malo su zadovoljniji (+1,5).', minus: 'Rezultati su 15 % slabiji, a odlazak se skupo plaća.', biraci: 1.5, ucinak: -0.15, kritika: 1.5 },
  strucnjak: { ime: ['Izvan stranke', 'Izvan stranke'], plus: 'Rezultati su 30 % bolji.', minus: 'Stranka gunđa: politička snaga raste sporije.', ucinak: 0.3, snaga: -0.13 },
};
// djeluje: which dials the ministry moves on its own, per unit of effect and lever step.
export const MINISTRIES = [
  { id: 'financije', naziv: 'Financije', cega: 'financija', poluge: ['pdv', 'dohodak', 'nekretnine'], djeluje: { saldo: 0.55, poduzetnici: 2.5 }, sto: 'naplata poreza' },
  { id: 'zdravstvo', naziv: 'Zdravstvo', cega: 'zdravstva', poluge: ['zdravstvo'], djeluje: { cekanje: -28 }, sto: 'čekanje na pregled' },
  { id: 'socijala', naziv: 'Rad i mirovine', cega: 'rada i mirovina', poluge: ['mirovine'], djeluje: { umirovljenici: 6, odlazak: -1.2 }, sto: 'umirovljenici i odlazak' },
  { id: 'uprava', naziv: 'Pravosuđe i uprava', cega: 'pravosuđa i uprave', poluge: ['place'], djeluje: { javni: 5, rast: 0.22 }, sto: 'javni sektor i rast' },
  { id: 'promet', naziv: 'Promet i ulaganja', cega: 'prometa', poluge: ['ulaganja'], djeluje: { rast: 0.42 }, sto: 'rast' },
  { id: 'gradnja', naziv: 'Graditeljstvo', cega: 'graditeljstva', poluge: ['stanovi'], djeluje: { najam: -1.4 }, sto: 'cijene stanova' },
];
export const M = Object.fromEntries(MINISTRIES.map((m) => [m.id, m]));
const row = (id, ime, z, resor, stil, opis) => ({ id, ime, izvorno: ime, z, resor, stil, opis });
// The first person of each ministry is there on day one.
export const PEOPLE = [
  row('tomislav-corak', 'Tomislav Ćorak', 0, 'financije', 'cuvar', 'Svaku novu potporu gleda kao rupu u tablici.'),
  row('marko-primozic', 'Marko Primožić', 0, 'financije', 'temeljit', 'Bivši ministar financija, veza s europskim bankama.'),
  row('dubravko-simlesa', 'Dubravko Šimleša', 0, 'financije', 'strucnjak', 'Ekonomist. Tablice čita kao drugi novine.'),
  row('irena-hrastic', 'Irena Hrastić', 1, 'zdravstvo', 'temeljit', 'Liječnica s najtežim resorom u Vladi.'),
  row('zeljimir-rajner-medic', 'Željimir Rajner Medić', 0, 'zdravstvo', 'omiljen', 'Liječnik i akademik u prvom redu stranke.'),
  row('nevenka-brkanac', 'Nevenka Brkanac', 1, 'zdravstvo', 'strucnjak', 'Zna koliko košta jedan zavoj i tko ga je naručio.'),
  row('alan-ruzman', 'Alan Ružman', 0, 'socijala', 'miritelj', 'Bolnički ravnatelj koji sada brine o mirovinama.'),
  row('margita-madaric', 'Margita Mađarić', 1, 'socijala', 'omiljen', 'Socijalne usluge prati od ureda do kućnog praga.'),
  row('ksenija-trstenjak', 'Ksenija Trstenjak', 1, 'socijala', 'strucnjak', 'Pročitala je cijeli mirovinski zakon, i to dvaput.'),
  row('damjan-habjanec', 'Damjan Habjanec', 0, 'uprava', 'brz', 'Mlađi ministar koji brani svoje reforme.'),
  row('ivan-malenic', 'Ivan Malenić', 0, 'uprava', 'temeljit', 'Pravnik koji voli digitalne obrasce.'),
  row('zeljko-turkovic', 'Željko Turković', 0, 'uprava', 'miritelj', 'Dugo u gradskoj upravi, poznaje svaki pravilnik.'),
  row('oleg-butorac', 'Oleg Butorac', 0, 'promet', 'omiljen', 'Voli rezati vrpce na velikim gradilištima.'),
  row('joso-bilavec', 'Joso Bilaveć', 0, 'promet', 'brz', 'Dolazi iz prometa i pomorstva, misli u rutama.'),
  row('agneza-kapelac', 'Agneza Kapelac', 1, 'promet', 'strucnjak', 'Inženjerka koja vozni red smatra obećanjem.'),
  row('branimir-bacelic', 'Branimir Bačelić', 0, 'gradnja', 'miritelj', 'Veteran s juga, vodi obnovu i stambenu politiku.'),
  row('ivo-celjanic', 'Ivo Celjanić', 0, 'gradnja', 'brz', 'Obnova je njegov kalendar, a gradilište ured.'),
  row('kresimir-ackovic', 'Krešimir Ačković', 0, 'gradnja', 'temeljit', 'Voli rokove i uredne trgove.'),
  // People of the partners. They come with an agreement and cannot be picked from the bench.
  { ...row('mladen-baracic', 'Mladen Baračić', 0, 'socijala', 'omiljen', 'Demografija i useljavanje njegove su teme.'), stranka: 'DP' },
  { ...row('matej-posavac', 'Matej Posavac', 0, 'promet', 'brz', 'Traži projekte za Međimurje i sjever.'), stranka: 'NPS' },
  { ...row('tena-grubesic-vuk', 'Tena Grubešić Vuk', 1, 'uprava', 'temeljit', 'Odvjetnica koja piše antikorupcijske zakone.'), stranka: 'MOST' },
];
export const P = Object.fromEntries(PEOPLE.map((x) => [x.id, x]));
export const PREMIER = { id: 'andrija-plencic', ime: 'Andrija Plenčić', izvorno: 'Andrija Plenčić' };

// Private names, same format as in the main game: "name in the game = my name".
export function applyNames(text, more = {}) {
  const all = {};
  for (const x of [...PEOPLE, PREMIER, ...Object.values(more)]) { x.izvorno ??= x.ime; x.ime = x.izvorno; (all[x.izvorno.toLowerCase()] ??= []).push(x); }
  let n = 0;
  for (const line of String(text || '').split('\n')) {
    const [from, to] = line.split('=').map((x) => x.replace(/[<>{}&"]/g, '').replace(/\s+/g, ' ').trim());
    for (const x of (to && all[from.toLowerCase()]) || []) { x.ime = to.slice(0, 40); n++; }
  }
  return n;
}
