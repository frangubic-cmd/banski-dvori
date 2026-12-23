// Fields added after the first release. New games and older saves both go through here,
// so a saved game always has everything the rules need.
import { upgrade as upgradeEurope } from './europe.js';
import { freshOpponent } from './opponent.js';
import { quarterName } from './government.js';
import { startPopulation } from './population.js';
import { startFinance } from './finance.js';
import { upgradeInbox } from './inbox.js';
import { upgradeEnergy } from './energy.js';

export function upgrade(state) {
  upgradeEurope(state);
  // Party delegates behind the rival, out of 1000.
  state.delegati ??= 280;
  state.ciljevi ??= { mandat: 0, sada: [], povijest: [] };
  state.suprotna ??= freshOpponent();
  // Decisions with a sequel, the sequels that wait, and when each reform was last tried.
  state.odluke ??= [];
  state.nastavci ??= [];
  state.pokusaji ??= {};
  state.zakon ??= null;
  state.zakoni ??= [];
  state.vodstvo ??= { zadnje: 0, duznost: null };
  state.predsjednik ??= { lik: 'zorislav-milanic', odnos: 'zatecen', sljedeci: 2029 };
  if (!state.fiskalno) startFinance(state);
  if (!state.stanovnistvo) startPopulation(state);
  // Affairs: running one, the ones already told, and the verdicts.
  state.afere ??= { sada: null, bile: [], sve: [], zadnja: -9 };
  state.tezina ??= 'normalno';
  state.oznake ??= {};
  // Older saves only remember the decisions of the current game.
  state.kronika ??= state.dnevnik.map((d) => ({ vrsta: 'odluka', kad: quarterName({ mandat: d.mandat }, d.kad), tekst: d.tekst }));
  state.utrka ??= null;
  // Opposition: first quarter of each term, terms governed in a row, terms lost in a row.
  state.pocetci ??= {};
  state.niz ??= state.mandat - 1;
  state.oporba ??= null;
  state.oporbaZaredom ??= 0;
  for (const k of ['oporba', 'oporbaZakoni', 'oporbaCiljevi', 'srusene', 'povratci']) state.brojac[k] ??= 0;
  state.medjuizbori ??= [];
  // Local power after elections in the game; null means the starting point from the data.
  state.lokalno ??= null;
  // The hub: items of the period, the open one, the resolved ones and the news.
  upgradeInbox(state);
  // Political energy, rests of the player's moves and what is known for certain.
  upgradeEnergy(state);
  state.suprotna.skriveno ??= null;
  return state;
}
