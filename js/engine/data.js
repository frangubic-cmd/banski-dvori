// Game content. All text and numbers live in /data as JSON files.
export const FILES = [
  'likovi', 'stranke', 'partneri', 'pregovori', 'teme', 'jedinice', 'mediji', 'resori', 'kraj', 'izborna_noc', 'bdp', 'izbori', 'lokalno', 'financije', 'stanovnistvo', 'karta', 'odjeci', 'postignuca', 'tezine', 'vodstvo_pravila', 'zakoni', 'tempo', 'ciljevi', 'protivnik', 'oporba', 'kategorije', 'zanemareno', 'akcije',
  'kampanja_fiksni', 'kampanja_nasumicni', 'nastupi', 'debata', 'krize', 'konferencije',
  'aktualni_sat', 'proracun', 'reforme', 'posebni', 'rast', 'medjuizbori', 'predsjednik', 'fiskalno', 'afere', 'vanjska', 'demografija', 'vodstvo', 'sabor', 'potezi', 'nastavci', 'oporba_dogadjaji', 'eskalacije',
];
export const D = {};

export async function loadData(readJson) {
  const parts = await Promise.all(FILES.map((name) => readJson(name)));
  FILES.forEach((name, i) => { D[name] = parts[i]; });
  D.lik = Object.fromEntries(D.likovi.map((c) => [c.id, c]));
  D.stranka = Object.fromEntries(D.stranke.igrive.map((p) => [p.id, p]));
  D.akter = Object.fromEntries(D.pregovori.akteri.map((a) => [a.id, a]));
  D.tema = Object.fromEntries(D.teme.teme.map((t) => [t.id, t]));
  D.dogadjaj = {};
  for (const pool of EVENT_POOLS) for (const ev of D[pool]) D.dogadjaj[ev.id] = ev;
  return D;
}
export const EVENT_POOLS = ['kampanja_fiksni', 'kampanja_nasumicni', 'nastupi', 'debata', 'krize',
  'konferencije', 'aktualni_sat', 'proracun', 'reforme', 'posebni', 'rast', 'medjuizbori', 'predsjednik', 'fiskalno', 'afere', 'vanjska', 'demografija', 'vodstvo', 'sabor', 'potezi', 'nastavci', 'oporba_dogadjaji', 'eskalacije'];

// Private names: lines "name in the game = my name". They only change what is shown on
// this device; character ids, and therefore saved games, stay the same.
export function applyNames(text) {
  const byName = {};
  for (const c of D.likovi) { c.izvornoIme ??= c.ime; c.ime = c.izvornoIme; byName[c.izvornoIme.toLowerCase()] = c; }
  const nepoznato = [];
  let promijenjeno = 0;
  for (const line of String(text || '').split('\n')) {
    if (!line.trim()) continue;
    const [from, to] = line.split('=').map((x) => x.replace(/[<>{}]/g, '').replace(/\s+/g, ' ').trim());
    const c = byName[from.toLowerCase()];
    if (c && to) { c.ime = to.slice(0, 60); promijenjeno++; } else nepoznato.push(line.trim());
  }
  return { promijenjeno, nepoznato };
}

// Name and colour of any party, list or group, whatever file it comes from.
export function partyInfo(id) {
  if (D.stranke.liste[id]) return D.stranke.liste[id];
  if (D.stranka[id]) return D.stranka[id];
  return [...D.stranke.ostale, ...D.stranke.manjine].find((p) => p.id === id)
    || D.partneri.partneri.find((p) => p.id === id) || { naziv: id, boja: '#777' };
}
