import { D } from './data.js';

export function party(state) {
  const p = D.stranka[state.stranka];
  // After a split somebody else becomes the rival.
  return state.suparnik ? { ...p, rival: state.suparnik } : p;
}

// Character currently holding a role ("financije", "rival", "stozer" ...).
export function roleHolder(state, role) {
  if (role.startsWith('@')) return role.slice(1);
  const p = party(state);
  if (role === 'lider') return p.lider;
  if (role === 'rival') return p.rival;
  if (role === 'predsjednik') return state.predsjednik.lik;
  if (role === 'protivnik') return opponentLeader(state);
  if (state.ekran?.uloge?.[role]) return state.ekran.uloge[role];
  if (state.kabinet?.[role]) return state.kabinet[role];
  // Without a named person: the minister who gets along with us the least.
  if (role === 'nezadovoljnik') return Object.values(state.kabinet || {}).sort((a, b) => (state.odnosi[a] || 0) - (state.odnosi[b] || 0))[0] || p.rival;
  return p.osoblje[role] || p.kabinet[role] || role;
}

// Job shown under a name: the ministry a person leads now, not the one from the character file.
export function jobTitle(state, id) {
  const c = D.lik[id];
  const woman = c.spol === 'z';
  if (id === state.predsjednik.lik) return woman ? 'Predsjednica Republike' : 'Predsjednik Republike';
  if (id === 'zorislav-milanic') return 'Bivši predsjednik Republike';
  if (!state.kabinet) return state.faza === 'oporba' && c.funkcija.startsWith('Resor ') ? `${woman ? 'Ministrica' : 'Ministar'} u sjeni` : c.funkcija;
  const held = Object.keys(state.kabinet).filter((r) => state.kabinet[r] === id);
  if (state.raskol?.lik === id) return woman ? 'Predsjednica stranke “Novi stol”' : 'Predsjednik stranke “Novi stol”';
  if (state.vodstvo?.duznost && party(state).rival === id && !held.length) return `${woman ? 'Potpredsjednica' : 'Potpredsjednik'} ${state.vodstvo.duznost}`;
  if (held.length) return `${woman ? 'Ministrica' : 'Ministar'} ${held.map((r) => D.resori.titule[r]).join(', ')}`;
  return c.funkcija.startsWith('Resor ') ? (woman ? 'Bivša ministrica' : 'Bivši ministar') : c.funkcija;
}

// Once a party governs together with its former rival, the opponent changes.
export function opponentLeader(state) {
  const p = party(state);
  if (state.stranka === 'MOST' && state.faza === 'vladanje') return 'sasa-hajdin-doncevic';
  return state.oporba?.premijer || p.protivnik;
}

export function vocative(state) {
  const v = party(state).vokativ;
  if (state.faza === 'vladanje') return state.premijer ? v.vlada : v.potpredsjednik;
  if (!state.naVlasti) return v.oporba;
  return state.premijer ? v.vlada : v.potpredsjednik;
}

// Replaces {Vok}, {L:m|f}, {@character-id}, {role} and custom tokens.
export function fill(state, text, extra = {}) {
  if (!text) return '';
  const female = D.lik[party(state).lider].spol === 'z';
  return text.replace(/\{([^{}]+)\}/g, (whole, key) => {
    if (key === 'Vok') return vocative(state);
    if (key === 'Predsjednik') return D.lik[state.predsjednik.lik].spol === 'z' ? 'Predsjednica' : 'Predsjednik';
    if (key.startsWith('L:')) return key.slice(2).split('|')[female ? 1 : 0];
    if (extra[key] !== undefined) return extra[key];
    const c = D.lik[roleHolder(state, key)];
    return c ? c.ime : whole;
  });
}
