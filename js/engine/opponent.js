// The leader of the opposition plans, prepares and strikes. Same dice and same rules for everybody:
// every move costs strength, is announced a quarter earlier, and can be answered.
import { D, partyInfo } from './data.js';
import { between, clamp, pick, rand, round1 } from './rng.js';
import { fill } from './text.js';
import { applyEffects, bumpPartner, parliamentHands } from './effects.js';
import { drawEvent } from './events.js';
import { level } from './difficulty.js';
import { mark, note } from './chronicle.js';
import { absolute } from './time.js';

const R = () => D.protivnik;
export const freshOpponent = () => ({ snaga: R().pocetak, plan: null, zadnji: null, zadnjeGlasanje: -9, pamti: [], opstrukcija: 0, program: 0, skriveno: null });
const now = absolute;
const skill = (state) => level(state).protivnik;
export const strength = (state, by) => { state.suprotna.snaga = clamp(round1(state.suprotna.snaga + by), 0, R().najvise); };

// ---- Memory: broken promises, failed laws, affairs, lost elections --------
export function remember(state, vrsta, tekst) {
  const m = state.suprotna.pamti;
  if (m.some((x) => x.tekst === tekst)) return;
  m.push({ vrsta, tekst, kad: now(state), put: 0 });
  if (m.length > R().pamti.najvise) m.shift();
}
// The least used memory first, so the opponent does not repeat the same line.
function recall(state) {
  const m = state.suprotna.pamti;
  if (!m.length) return null;
  const least = Math.min(...m.map((x) => x.put));
  const x = pick(state, m.filter((y) => y.put === least));
  x.put++;
  return x.tekst;
}
export const remembers = (state) => state.suprotna.pamti.length > 0;
export function drawMemory(state, vrsta) {
  const sjecanje = recall(state);
  return { id: drawEvent(state, 'potezi', (e) => e.vrsta === vrsta), kind: { pitanje: 'aktualni', debata: 'debata' }[vrsta] || 'kampanja', tokens: { sjecanje } };
}

// ---- Choosing the next move -----------------------------------------------
const weakest = (state) => ['javnost', 'proracun', 'bruxelles'].sort((a, b) => state.vlada[a] - state.vlada[b])[0];
export const shakiest = (state) => Object.keys(state.vlada.partneri).sort((a, b) => state.vlada.partneri[a].zadovoljstvo - state.vlada.partneri[b].zadovoljstvo)[0];
const broken = (state) => state.obecanja.filter((o) => ['otvoreno', 'iznevjereno'].includes(o.status));

// The opponent prefers a trick nobody has seen yet.
const fresh = (state, vrsta) => D.potezi.some((e) => e.vrsta === vrsta && !state.odigrano.includes(e.id));

// How attractive every move is now. Only moves that make sense and can be paid are listed.
export function options(state) {
  const v = state.vlada;
  const o = state.suprotna;
  const q = v.tromjesecje;
  const partner = shakiest(state);
  const mood = partner ? v.partneri[partner].zadovoljstvo : 100;
  const hands = parliamentHands(state);
  const list = {
    slabost: 1 + Math.max(0, 45 - v[weakest(state)]) / 15,
    partner: partner ? 1 + Math.max(0, 62 - mood) / 12 : 0,
    obecanja: q >= 4 && broken(state).length ? 0.8 + 0.3 * broken(state).length : 0,
    opstrukcija: q % 2 === 1 || q % 4 === 0 ? 1.5 : 0,
    nepovjerenje: q >= 3 && q < 14 && now(state) - o.zadnjeGlasanje >= R().nepovjerenje.razmak ? Math.max(0, 0.3 + (80 - hands) * 0.25 + (50 - mood) / 9) : 0,
    program: q >= 12 ? 2.4 : 0,
  };
  return Object.fromEntries(Object.entries(list).filter(([k, x]) => x > 0 && o.snaga >= R().cijena[k]).map(([k, x]) => [k, x * (k === o.zadnji ? 0.4 : 1) * (fresh(state, k) ? 1 : 0.4)]));
}
const planFor = (state, vrsta) => ({ vrsta, partner: vrsta === 'partner' ? shakiest(state) : null, najava: Math.floor(rand(state) * 2), odgovor: null });
// Intelligence: the next move is decided now, so the player can hear of it before the rumour.
export function peek(state) {
  const list = Object.entries(options(state)).sort((a, b) => b[1] - a[1]);
  state.suprotna.skriveno = list.length && rand(state) <= skill(state).sansa ? list[0][0] : 'nista';
}
function choose(state) {
  const secret = state.suprotna.skriveno;
  state.suprotna.skriveno = null;
  if (secret === 'nista') return null;
  if (secret && options(state)[secret]) return planFor(state, secret);
  const list = Object.entries(options(state)).map(([k, x]) => [k, x * between(state, 0.7, 1.3)]).sort((a, b) => b[1] - a[1]);
  if (!list.length || rand(state) > skill(state).sansa) return null;
  return planFor(state, list[0][0]);
}
const tokens = (state, plan) => ({ partnerIme: plan.partner ? partyInfo(plan.partner).naziv : '', slabost: R().slabosti[weakest(state)], ruke: parliamentHands(state) });
// The rumour the player hears a quarter before the move.
export function hint(state) {
  const p = state.suprotna.plan;
  return p && !p.odgovor ? fill(state, R().najava[p.vrsta][p.najava], tokens(state, p)) : '';
}

// ---- The player's turn ----------------------------------------------------
export const moveDue = (state) => {
  const p = state.suprotna.plan;
  if (!p || p.odgovor) return false;
  // The partner may have left, or the promise may have been kept in the meantime.
  if ((p.partner && !state.vlada.partneri[p.partner]) || (p.vrsta === 'obecanja' && !broken(state).length)) { state.suprotna.plan = null; return false; }
  return true;
};
export function drawMove(state) {
  const p = state.suprotna.plan;
  const promise = p.vrsta === 'obecanja' ? pick(state, broken(state)).tekst : '';
  const roles = p.partner ? { partner: state.vlada.partneri[p.partner].lik } : {};
  return { id: drawEvent(state, 'potezi', (e) => e.vrsta === p.vrsta), kind: 'potez', roles, partner: p.partner, tokens: { ...tokens(state, p), obecanje: promise } };
}
export function afterMoveAnswer(state, id, index) {
  const tag = D.dogadjaj[id].inacice.vlada.odgovori[index].oznaka;
  state.suprotna.plan.odgovor = tag;
  strength(state, R().trosakOdgovora[tag]);
  mark(state, `potez-${tag}`);
}

// ---- End of the quarter: strike, then plan again ---------------------------
export function closeOpponent(state) {
  const o = state.suprotna;
  const out = [];
  if (o.plan?.odgovor) { out.push(strike(state, o.plan)); o.zadnji = o.plan.vrsta; o.plan = null; }
  // Against a popular government the opposition pulls together; against a weak one it already quarrels about ministries.
  strength(state, Math.max(0, skill(state).prihod + clamp((state.vlada.javnost - 48) * R().popularnost, -7, 7)));
  if (!o.plan && state.vlada.tromjesecje < 15) o.plan = choose(state);
  if (o.plan) out.push({ tekst: hint(state), najava: true });
  return out;
}
function strike(state, plan) {
  const r = R();
  const u = r.ucinak;
  const force = skill(state).vjestina * r.odgovor[plan.odgovor] * between(state, 0.85, 1.15);
  const t = tokens(state, plan);
  const scaled = (effects) => Object.fromEntries(Object.entries(effects).map(([k, v]) => [k, round1(v * force)]));
  strength(state, -r.cijena[plan.vrsta]);
  let promjene = {};
  const hit = (effects) => { promjene = applyEffects(state, scaled(effects), { soften: false }); };
  if (plan.vrsta === 'slabost') {
    const w = weakest(state);
    hit(w === 'javnost' ? { javnost: u.slabost.javnost + u.slabost.pokazatelj } : { javnost: u.slabost.javnost, [w]: u.slabost.pokazatelj });
  } else if (plan.vrsta === 'partner') {
    if (state.vlada.partneri[plan.partner]) { bumpPartner(state, plan.partner, u.partner * force); promjene = { partner: round1(u.partner * force) }; }
  } else if (plan.vrsta === 'obecanja') {
    hit({ javnost: u.obecanja.javnost + u.obecanja.poKomadu * Math.min(u.obecanja.najviseKomada, broken(state).length), jedinstvo: u.obecanja.jedinstvo });
  } else if (plan.vrsta === 'opstrukcija') {
    hit({ sabor: u.opstrukcija.sabor });
    state.suprotna.opstrukcija = round1(u.opstrukcija.glasovi * force);
  } else if (plan.vrsta === 'nepovjerenje') {
    state.suprotna.zadnjeGlasanje = now(state);
    state.red.unshift({ k: 'oporbenoGlasanje', force: round1(force * 100) / 100 });
  } else {
    hit({ javnost: u.program.javnost });
    state.suprotna.program = round1(state.suprotna.program + u.program.kampanja * force);
  }
  note(state, 'sabor', `Potez oporbe: ${fill(state, r.ishod[plan.vrsta], t)}`);
  return { tekst: fill(state, r.ishod[plan.vrsta], t), promjene };
}

// Motion of no confidence. Unhappy partners may stay away; a few hands can still be found.
export function noConfidence(state, force) {
  const r = R();
  const u = r.ucinak.nepovjerenje;
  const v = state.vlada;
  const limit = u.prag + u.poSnazi * force;
  const away = Object.keys(v.partneri).filter((id) => rand(state) < (limit - v.partneri[id].zadovoljstvo) / u.raspon);
  let hands = parliamentHands(state) - away.reduce((s, id) => s + v.partneri[id].mandati, 0);
  const chance = clamp(0.2 + v.javnost / 170, 0.2, 0.7);
  for (let i = 0; i < 4 && hands < 76; i++) if (rand(state) < chance) hands++;
  v.glasanja = (v.glasanja || 0) + 1;
  return { ruke: hands, prosla: hands >= 76, izostali: away.map((id) => partyInfo(id).naziv) };
}
export function survived(state) {
  strength(state, R().nepovjerenje.gubitakSnage);
  return applyEffects(state, R().nepovjerenje.prezivio, { soften: false });
}
