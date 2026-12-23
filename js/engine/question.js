// Question time in the Sabor: every second question returns to something the player said or did.
import { D } from './data.js';
import { rand } from './rng.js';
import { party } from './text.js';
import { drawEvent } from './events.js';
import { quarterName } from './government.js';
import * as O from './opponent.js';

const PARTY_IDS = { Most: 'MOST', DP: 'DP', HDS: 'HDS', DOSIP: 'DOSIP', HDZ: 'HDZ', SDP: 'SDP', 'Možemo!': 'MOZEMO', GLAS: 'GLAS' };
const insideGovernment = (partners, id) => Boolean(partners[PARTY_IDS[D.lik[id].stranka]]);

// Returns the drawn event with its roles and texts.
export function questionTime(state) {
  if (O.remembers(state) && rand(state) < D.protivnik.pamti.pitanje) return O.drawMemory(state, 'pitanje');
  const open = state.obecanja.filter((o) => o.status !== 'ispunjeno');
  const kept = state.obecanja.filter((o) => o.status === 'ispunjeno');
  const past = state.dnevnik.filter((d) => d.mandat < state.mandat || d.kad < state.vlada.tromjesecje);
  const ok = (e) => !e.uvjet || (e.uvjet === 'neispunjeno' && open.length && state.vlada.tromjesecje > 3)
    || (e.uvjet === 'ispunjeno' && kept.length) || (e.uvjet === 'ranije' && past.length);
  const wantMemory = state.vlada.tromjesecje % 2 === 0;
  const memory = D.aktualni_sat.filter((e) => e.uvjet && ok(e));
  const id = drawEvent(state, 'aktualni_sat', wantMemory && memory.length ? (e) => e.uvjet && ok(e) : (e) => !e.uvjet);
  const askers = D.stranke.ispitivaci[party(state).lista].filter((a) => !insideGovernment(state.vlada.partneri, a));
  const oporba = askers[Math.floor(rand(state) * askers.length)];
  const promise = D.dogadjaj[id].uvjet === 'ispunjeno' ? kept : open;
  const old = past.length ? past[Math.floor(rand(state) * past.length)] : null;
  return { id, kind: 'aktualni', roles: { oporba }, tokens: {
    obecanje: promise.length ? promise[Math.floor(rand(state) * promise.length)].tekst : '',
    ranije: old?.tekst || '', ranijeKad: old ? quarterName({ ...state, mandat: old.mandat }, old.kad) : '',
  } };
}
