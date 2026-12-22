// Ministers: who may lead a ministry, how capable and how loyal they are.
import { D, partyInfo } from './data.js';
import { between, clamp, rand, round1 } from './rng.js';
import { applyEffects } from './effects.js';
import { party } from './text.js';

const hash = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
// Ministries that belong to a person's known field of work.
let fields = null;
function fieldOf(id) {
  if (!fields) {
    fields = {};
    for (const p of D.stranke.igrive) for (const [r, who] of Object.entries(p.kabinet)) (fields[who] ??= new Set()).add(r);
    for (const c of D.likovi) for (const r of c.resori || []) (fields[c.id] ??= new Set()).add(r);
  }
  return fields[id] || new Set();
}
const NEAR = [['financije', 'gospodarstvo', 'eufondovi'], ['obrazovanje', 'kultura', 'socijala'], ['obrana', 'policija', 'branitelji', 'vanjski'], ['graditeljstvo', 'promet', 'okolis'], ['turizam', 'poljoprivreda', 'gospodarstvo'], ['zdravstvo', 'socijala'], ['pravosudje', 'policija']];

// Competence depends on the field, loyalty on the party and past relations. The risk is not
// about the person: it says how likely an unknown official in the ministry causes trouble.
export function traits(state, id, resor) {
  const c = D.lik[id];
  const f = fieldOf(id);
  const known = f.has(resor);
  const near = !known && NEAR.some((g) => g.includes(resor) && g.some((r) => f.has(r)));
  const h = hash(id);
  const sposobnost = clamp((known ? 4 : near ? 3 : 2) + (h % 3 === 0 ? 1 : 0) - (h % 5 === 0 ? 1 : 0), 1, 5);
  const p = party(state);
  const own = c.stranka === p.naziv;
  let odanost = own ? 4 : 3;
  if (id === p.rival) odanost = 1;
  if (Object.values(p.osoblje).includes(id)) odanost = 5;
  if ((state.smijenjeni || []).includes(id)) odanost -= 1;
  odanost = Math.round(clamp(odanost + (state.odnosi[id] || 0) / 14 - (h % 4 === 1 ? 1 : 0), 1, 5));
  const risk = c.rizik + (hash(id + resor) % 3) - 1;
  return { sposobnost, odanost, rizik: risk <= 1 ? 'nizak' : risk <= 3 ? 'srednji' : 'visok' };
}

const FROM = { NEZAVISNI: ['Nezavisni'], MANJINE: ['Manjine'], SUVERENISTI: ['Hrvatski suverenisti'], MOZEMO: ['Možemo!'], MOST: ['Most'] };
export function partnerPeople(id) {
  const leader = D.akter[id]?.lik;
  const parties = FROM[id] || [id];
  return [...new Set([...(partyInfo(id).kadar || []), leader, ...D.likovi.filter((c) => parties.includes(c.stranka)).map((c) => c.id)])]
    .filter((x) => x && !(id === 'HDZ' && x === D.stranka.HDZ.lider));
}
const total = (state, id, r) => { const t = traits(state, id, r); return t.sposobnost * 1.2 + t.odanost + (t.rizik === 'nizak' ? 0.6 : t.rizik === 'visok' ? -1.2 : 0); };

// Everybody who may lead this ministry, best first.
export function eligible(state, resor, partner = null) {
  const p = party(state);
  let list;
  if (partner) list = partnerPeople(partner);
  else {
    const own = p.lista === 'LIJEVI' ? ['SDP', 'Možemo!'] : p.id === 'MOST' ? ['Most', 'HDZ'] : ['HDZ'];
    const out = [p.lider, p.protivnik, ...(p.lista === 'LIJEVI' ? [D.stranka.SDP.lider] : []), ...['klub', 'sabor', 'glasnogovornik'].map((r) => p.osoblje[r])];
    list = [...D.likovi.filter((c) => (own.includes(c.stranka) || c.stranka === 'Nestranački' || Object.values(p.kabinet).includes(c.id)) && c.poznatost > 1).map((c) => c.id)].filter((id) => !out.includes(id));
  }
  return list.filter((id) => id !== state.predsjednik.lik && !(state.napustili || []).includes(id)).sort((a, b) => total(state, b, resor) - total(state, a, resor));
}

// First proposal: the usual team, with nobody leading two ministries.
export function proposeCabinet(state, cabinet, fromPartners) {
  const used = new Set();
  const result = {};
  const order = Object.keys(cabinet).sort((a, b) => Boolean(fromPartners[b]) - Boolean(fromPartners[a]));
  for (const r of order) {
    const list = eligible(state, r, fromPartners[r]);
    const usual = cabinet[r];
    const fits = usual && !used.has(usual) && list.includes(usual);
    result[r] = fits ? usual : list.find((id) => !used.has(id) && !Object.values(cabinet).includes(id)) || list.find((id) => !used.has(id)) || usual;
    used.add(result[r]);
  }
  return Object.fromEntries(Object.keys(cabinet).map((r) => [r, result[r]]));
}
// Puts a person in a ministry; if they already lead another one, the two swap.
export function assign(cabinet, fromPartners, resor, id) {
  const next = { ...cabinet };
  const other = Object.keys(next).find((r) => next[r] === id);
  if (other && (fromPartners[other] || '') === (fromPartners[resor] || '')) next[other] = next[resor];
  next[resor] = id;
  return next;
}

// A capable minister gets more out of a good answer and softens a bad one.
const BAD = ['protivnik', 'delegati', 'deficit'];
export function byCompetence(effects, sposobnost) {
  const f = (sposobnost - 3) * 0.08;
  return Object.fromEntries(Object.entries(effects).map(([k, v]) => {
    if (['kampanja', 'delegati', 'predsjednik', 'radnici', 'natalitet'].includes(k)) return [k, v];
    const good = BAD.includes(k) ? v < 0 : v > 0;
    const g = k === 'bdp' ? f / 2 : f; // later growth depends less on one person
    const x = v * (good ? 1 + g : 1 - g);
    return [k, ['bdp', 'deficit'].includes(k) ? Math.round(x * 100) / 100 : round1(x)];
  }));
}

// Loyal ministers hold the party together, disloyal ones drift to the rival.
export function closeCabinet(state, mine) {
  const notes = [];
  const list = [...new Set(mine.map((r) => state.kabinet[r]))].filter((id) => id !== party(state).rival);
  if (!list.length) return notes;
  const t = list.map((id) => ({ id, o: traits(state, id, 'x').odanost }));
  const mean = t.reduce((s, x) => s + x.o, 0) / t.length;
  const unity = round1((mean - 3.4) * 0.6);
  if (unity) notes.push({ tekst: unity > 0 ? 'Odani ministri' : 'Ministri gledaju na svoju stranu', promjene: applyEffects(state, { jedinstvo: unity }) });
  const weak = t.filter((x) => x.o <= 2);
  if (weak.length && rand(state) < 0.12 * weak.length) {
    const who = weak[Math.floor(rand(state) * weak.length)].id;
    notes.push({ tekst: `${D.lik[who].ime} viđa se sa suparnikom`, promjene: applyEffects(state, { delegati: Math.round(between(state, 12, 26)) }) });
  }
  return notes;
}
