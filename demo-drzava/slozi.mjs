// Builds podaci.js and portreti.js from the files of the main game: node demo-drzava/slozi.mjs
import fs from 'fs';
const root = new URL('../', import.meta.url).pathname, here = new URL('./', import.meta.url).pathname;
const { loadData, D } = await import(`${root}js/engine/data.js`);
await loadData(async (n) => JSON.parse(fs.readFileSync(`${root}data/${n}.json`)));
const { avatarSvg } = await import(`${root}js/ui/avatar.js`);
const { PEOPLE, PREMIER } = await import('./ljudi.js');
const { PARTNERS } = await import('./partneri.js');

const party = D.stranka.HDZ;
const ULOGE = { ...party.kabinet, ...party.osoblje, rival: party.rival, protivnik: party.protivnik, oporba: party.protivnik, predsjednik: 'zorislav-milanic' };
// group -> files. Special ones are asked only when the machine or the coalition calls for them.
const SPECIAL = ['k28', 'k29', 'k40', 'g1', 'g2', 'k31', 'k32', 'fi1', 'fi2', 'x-mandat', 'x-ministar', 'x-ministar3', 'x-partner', 'x-partner2', 'x-partner3', 'x-prosvjed', 'x-prosvjed2', 'x-prosvjed3'];
const GROUPS = { vlada: ['krize', 'vanjska', 'rast', 'demografija', 'sabor', 'reforme', 'konferencije', 'aktualni_sat', 'fiskalno', 'posebni'], afera: ['afere'], kampanja: ['kampanja_fiksni', 'kampanja_nasumicni', 'debata', 'nastupi'] };
const known = new Set([...Object.keys(ULOGE), 'Vok', 'Predsjednik', 'partner', 'partnerIme', 'nezadovoljnik']);
const PITANJA = {}, used = new Set([...PEOPLE.map((p) => p.id), PREMIER.id, ...PARTNERS.map((p) => p.lik), ...Object.values(ULOGE)]);
for (const [group, files] of Object.entries(GROUPS)) for (const f of files) for (const e of D[f]) {
  if (['fiskalno', 'posebni'].includes(f) && !SPECIAL.includes(e.id)) continue;
  if (e.uvjet && f === 'aktualni_sat') continue; // needs the memory of the main game
  const v = {};
  for (const [k, x] of Object.entries(e.inacice)) if (['vlada', 'sve', 'osudjen', 'osloboden'].includes(k)) v[k] = { d: x.donosi, s: x.situacija, p: x.pitanje, o: x.odgovori.map((o) => ({ t: o.tekst, u: o.odmah, ...(o.odgodjeno ? { k: { n: o.odgodjeno.nakon, u: o.odgodjeno.ucinci, t: o.odgodjeno.tekst } } : {}), ...(o.reakcija ? { r: { l: o.reakcija.lik, d: o.reakcija.odnos, t: o.reakcija.tekst } } : {}), ...(o.oznaka ? { z: o.oznaka } : {}) })) };
  const text = JSON.stringify(v), bad = [...text.matchAll(/\{([^{}":,]+)\}/g)].map((m) => m[1]).filter((k) => !k.startsWith('@') && !k.startsWith('L:') && !known.has(k));
  if (bad.length || !Object.keys(v).length) { console.log('left out', e.id, bad.join()); continue; }
  for (const m of text.matchAll(/@([a-z-]+)/g)) used.add(m[1]);
  PITANJA[e.id] = { g: SPECIAL.includes(e.id) ? 'posebno' : group, t: e.podrucje, n: e.naslov, ...(e.afera ? { a: e.afera, c: e.poglavlje } : {}), v };
}
const LIKOVI = Object.fromEntries([...used].sort().map((id) => [id, { ime: D.lik[id].ime, z: D.lik[id].spol === 'z' ? 1 : 0, f: D.lik[id].funkcija }]));
const js = (x) => JSON.stringify(x, null, 0).replace(/\},"/g, '},\n"');
fs.writeFileSync(`${here}podaci.js`, `// Built by slozi.mjs from /data of the main game. Do not edit by hand.\nexport const ULOGE = ${JSON.stringify(ULOGE)};\nexport const LIKOVI = ${js(LIKOVI)};\nexport const PITANJA = ${js(PITANJA)};\n`);
const svg = Object.fromEntries(Object.keys(LIKOVI).map((id) => [id, avatarSvg(id).replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"').replace(/ xmlns="[^"]*"/, '')]));
fs.writeFileSync(`${here}portreti.js`, `// Portraits drawn with js/ui/avatar.js of the main game. Built by slozi.mjs.\nexport const PORTRETI = ${JSON.stringify(svg, null, 0).replace(/","/g, '",\n"')};\n`);
const count = {}; for (const q of Object.values(PITANJA)) count[q.g] = (count[q.g] || 0) + 1;
console.log(count, 'people', Object.keys(LIKOVI).length, 'KB', ['podaci.js', 'portreti.js'].map((f) => Math.round(fs.statSync(here + f).size / 1024)).join('+'));
