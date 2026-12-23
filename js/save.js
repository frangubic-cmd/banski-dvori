// Saving in the browser (localStorage). Nothing is ever sent anywhere.
import { VERSION } from './engine/game.js';
const KEY = (slot) => `banski-dvori.${slot}`;
export const SLOTS = ['1', '2', '3'];

export function save(slot, state) {
  try { localStorage.setItem(KEY(slot), JSON.stringify({ kad: Date.now(), state })); return true; } catch { return false; }
}
export function load(slot) {
  try {
    const data = JSON.parse(localStorage.getItem(KEY(slot)));
    return valid(data) ? data : null;
  } catch { return null; }
}
export function remove(slot) { try { localStorage.removeItem(KEY(slot)); } catch { /* storage is off */ } }
// The player's own character names. Kept on this device, never part of a saved game.
export function names(text) {
  try {
    if (text === undefined) return localStorage.getItem('banski-dvori.imena') || '';
    if (text) localStorage.setItem('banski-dvori.imena', text); else localStorage.removeItem('banski-dvori.imena');
    return true;
  } catch { return text === undefined ? '' : false; }
}
// The short hint about the hub is shown once on a device.
export function hintRead(set = false) {
  try { if (set) localStorage.setItem('banski-dvori.savjet', '1'); return localStorage.getItem('banski-dvori.savjet') === '1'; } catch { return true; }
}
const valid = (d) => Boolean(d?.state?.ekran?.vrsta && d.state.verzija === VERSION);

// Text code for moving a game to another phone.
export function toCode(state) {
  const bytes = new TextEncoder().encode(JSON.stringify({ kad: Date.now(), state }));
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
export function fromCode(code) {
  try {
    const raw = atob(code.replace(/\s/g, ''));
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    return valid(data) ? data.state : null;
  } catch { return null; }
}

// Achievements belong to the device, not to one game: { id: time }.
export function achievements(add = []) {
  let mine = {};
  try { mine = JSON.parse(localStorage.getItem('banski-dvori.postignuca')) || {}; } catch { /* first time or storage is off */ }
  const fresh = add.filter((id) => !mine[id]);
  if (fresh.length) {
    for (const id of fresh) mine[id] = Date.now();
    try { localStorage.setItem('banski-dvori.postignuca', JSON.stringify(mine)); } catch { return { ...mine, novo: [] }; }
  }
  return add.length ? { ...mine, novo: fresh } : mine;
}
