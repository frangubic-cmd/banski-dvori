// Headlines and comments of ordinary people after a decision. They only colour what
// already happened, so they are made while drawing and never touch the game's own dice.
import { D } from '../engine/data.js';
import { rand } from '../engine/rng.js';
import { esc } from './parts.js';

const hash = (t) => [...t].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 17);
const take = (dice, list) => list.splice(Math.floor(rand(dice) * list.length), 1)[0];

export function buildFeed(state, title, answer, changes) {
  const o = D.odjeci;
  const dice = { rng: hash(title + answer) ^ state.rng }; // same screen, same comments
  // Strongest effects first. bdp and deficit move in small steps, so they are weighed up.
  const weight = ([k, v]) => Math.abs(v) * ({ bdp: 15, deficit: 12, delegati: 0.08, sabor: 0.9 }[k] || 1);
  const keys = Object.entries(changes || {}).filter(([k, v]) => v && o.naslovi[k + (v > 0 ? '+' : '-')]).sort((a, b) => weight(b) - weight(a)).map(([k, v]) => k + (v > 0 ? '+' : '-'));
  if (!keys.length) return null;
  const media = [...D.mediji];
  const people = [...o.ljudi];
  const count = 1 + Math.floor(rand(dice) * 3);
  const headlines = keys.slice(0, count).map((k) => take(dice, [...o.naslovi[k]]));
  if (headlines.length < count) headlines.push(take(dice, [...o.opci]).replace('{t}', title));
  const pools = keys.filter((k) => o.komentari[k]).map((k) => [...o.komentari[k]]);
  const comments = [];
  const wanted = 2 + Math.floor(rand(dice) * 3);
  for (let i = 0; comments.length < wanted; i++) {
    const pool = i < 6 && pools.length ? pools[i % pools.length] : null;
    // One remark in five has little to do with the matter, as always.
    if (pool?.length && rand(dice) > 0.2) comments.push(take(dice, pool));
    else if (!comments.some((c) => o.usput.includes(c)) || i > 12) comments.push(take(dice, o.usput.filter((c) => !comments.includes(c))));
  }
  return {
    naslovi: headlines.map((tekst) => ({ medij: take(dice, media).naziv, tekst })),
    komentari: comments.map((tekst) => ({ ...take(dice, people), tekst })),
  };
}

export function feed(state, title, answer, changes) {
  const f = buildFeed(state, title, answer, changes);
  if (!f) return '';
  return `<section class="odjeci"><h2>Naslovnice</h2><div class="kartica">${f.naslovi.map((n) => `<p class="naslov-medija"><small>${esc(n.medij)}</small>${esc(n.tekst)}</p>`).join('')}</div>
  <details class="kartica"><summary>Na mrežama: ${f.komentari.length} komentara</summary>${f.komentari.map((c) => `<div class="objava"><i aria-hidden="true">${esc([...c.ime][0])}</i><p><b>${esc(c.ime)}</b> <small>${esc(c.opis)}</small>${esc(c.tekst)}</p></div>`).join('')}</details></section>`;
}
