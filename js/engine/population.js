// Population, migration and foreign workers. All numbers are in thousands of people.
import { D } from './data.js';
import { between, clamp, round1, round2 } from './rng.js';
import { applyEffects } from './effects.js';

export function startPopulation(state) {
  const p = D.stanovnistvo.pocetak;
  state.stanovnistvo = { ...p, politika: 0, povijest: [] };
  remember(state);
}
function remember(state) {
  const s = state.stanovnistvo;
  s.povijest.push({ m: state.mandat, q: state.vlada?.tromjesecje || 0, b: round1(s.broj), n: round1(s.migracije), r: Math.round(s.radnici) });
}

// Effects of events: 'migracije' shifts net migration for years, 'radnici' and 'natalitet' act at once.
export function changePopulation(state, key, value) {
  const s = state.stanovnistvo;
  const r = D.stanovnistvo;
  if (key === 'migracije') { s.politika = round2(s.politika + value); s.migracije = round2(clamp(s.migracije + value, ...r.migracije.granice)); }
  if (key === 'radnici') s.radnici = round1(clamp(s.radnici + value, ...r.radnici.granice));
  if (key === 'natalitet') s.prirodno = round2(clamp(s.prirodno + value, ...r.prirodno.granice));
}

// One quarter. Returns notes for the quarterly report.
export function closePopulation(state) {
  const s = state.stanovnistvo;
  const r = D.stanovnistvo;
  const m = r.migracije;
  const before = s.broj;
  const target = m.osnova + (state.bdp - m.sredinaBdpa) * m.poBodu + (state.vlada.javnost - m.sredinaJavnosti) * m.poJavnosti + s.politika;
  s.migracije = round2(clamp(s.migracije + (target - s.migracije) * m.brzina + between(state, -m.slucajno, m.slucajno), ...m.granice));
  s.politika = round2(s.politika * (1 - m.slabljenje));
  s.prirodno = round2(s.prirodno + (r.pocetak.prirodno - s.prirodno) * r.prirodno.povratak);
  s.radnici = round1(clamp(s.radnici + r.radnici.rast, ...r.radnici.granice));
  s.broj = round2(s.broj + (s.migracije + s.prirodno) / 4);
  remember(state);

  const notes = [{ tekst: 'Stanovništvo (tisuće)', promjene: { stanovnici: round1(s.broj - before) } }];
  const v = r.veze;
  const add = (tekst, effects) => { if (Math.abs(Object.values(effects)[0]) >= 0.1) notes.push({ tekst, promjene: applyEffects(state, effects) }); };
  add('Mirovine i broj stanovnika', { proracun: round1(clamp(((r.pocetak.broj - s.broj) / 10) * v.mirovinePo10, -v.mirovineGranica, v.mirovineGranica)) });
  if (s.radnici > v.raspravaOd) add('Rasprava o stranim radnicima', { javnost: round1(Math.max(-v.raspravaGranica, ((s.radnici - v.raspravaOd) / 10) * v.raspravaPo10)) });
  return notes;
}
// More hands at work speed growth up a little, fewer slow it down.
export function labourGrowth(state) {
  const s = state.stanovnistvo;
  const v = D.stanovnistvo.veze;
  return clamp((s.migracije - D.stanovnistvo.pocetak.migracije) * v.bdpMigracije + (s.radnici - D.stanovnistvo.pocetak.radnici) * v.bdpRadnici, -v.bdpGranica, v.bdpGranica);
}
