// The house players: who you hear when there aren't enough strangers yet. They only
// know the films' cue lists, and none of them is very good.
import { COCONUT, CUTLERY, DOWN, LENGTH, MOVE, PIG, Recorder, SPONGE, THUNDER, UP, WHISTLE, pack } from './take.mjs';
import { CAT } from './artist.mjs';
import { hash } from './pen.mjs';

// How somebody who knew what they were doing would make each kind of noise.
const press = (p, t, len, x = 0.5, y = 0.4) => [[t, p, DOWN, x, y], [t + len, p, UP, x, y]];
const rub = (p, t, len, wide = 0.7) => { const out = [[t, p, DOWN, 0.2, 0.4]]; for (let v = 0.045, n = 0; v < len; v += 0.045, n++) out.push([t + v, p, MOVE, 0.5 + (n % 2 ? 0.5 : -0.5) * wide, 0.3 + (n % 3) * 0.15]); return [...out, [t + len, p, UP, 0.5, 0.5]]; };
const slide = (t, len, a, b) => { const out = [[t, WHISTLE, DOWN, 0.5, a]]; for (let v = 0.05; v < len; v += 0.05) out.push([t + v, WHISTLE, MOVE, 0.5, a + (b - a) * (v / len)]); return [...out, [t + len, WHISTLE, UP, 0.5, b]]; };
const WAYS = {
  step: (t) => press(COCONUT, t, 0.07), thud: (t) => press(THUNDER, t, 0.08, 0.5, 0.8), bang: (t) => press(THUNDER, t, 0.1, 0.5, 0.2), thunder: (t) => rub(THUNDER, t, 0.9),
  clink: (t) => press(CUTLERY, t, 0.06), crash: (t) => rub(CUTLERY, t, 0.5), squeak: (t) => press(PIG, t, 0.22), wet: (t) => press(SPONGE, t, 0.12), drip: (t) => press(SPONGE, t, 0.06, 0.9), splash: (t) => press(SPONGE, t, 0.15, 0.1),
  kiss: (t) => press(SPONGE, t - 0.8, 0.8), whistle: (t) => slide(t, 0.8, 0.5, 0.1), rise: (t) => slide(t, 1, 0.9, 0.05), fall: (t) => slide(t, 1, 0.05, 0.95), slide: (t) => slide(t, 0.7, 0.6, 0.2),
};
const instead = (kind) => (cues) => cues.flatMap(([t]) => WAYS[kind](t));
const PLAYERS = [
  { name: 'BISCUIT', about: 'the studio cat', look: CAT, play: (cues, salt) => { const out = []; for (let t = 0.6, n = 0; t < 28.5; n++) { const p = Math.floor(hash(n, salt) * 6), len = 0.08 + hash(n, salt, 2) * 0.6; out.push(...(hash(n, salt, 3) < 0.45 ? rub(p, t, len, 0.4) : press(p, t, len, hash(n, salt, 4), hash(n, salt, 5)))); t += len + (hash(n, salt, 6) < 0.25 ? 1.8 : 0.12); } return out; } },
  { name: 'THE INTERN', about: 'first day', look: 1207, play: (cues) => cues.flatMap(([t, k]) => WAYS[k](t + 0.75)) },
  { name: 'AUNTIE OINK', about: 'only plays the pig', look: 318, play: instead('squeak') },
  { name: 'MR DRIP', about: 'only plays the sponge', look: 2044, play: instead('wet') },
  { name: 'THE COLONEL', about: 'fond of thunder', look: 4481, play: (cues) => cues.flatMap(([t], n) => WAYS[n % 4 ? 'bang' : 'thunder'](t)) },
];
export function houseTake(film, n, salt = 1) {
  const who = PLAYERS[((n % PLAYERS.length) + PLAYERS.length) % PLAYERS.length], r = new Recorder();
  for (const [t, p, k, x, y] of who.play(film.cues, salt).filter((e) => e[0] >= 0 && e[0] < LENGTH - 1).sort((a, b) => a[0] - b[0])) r.note(t * 1000, p, k, x, y);
  return { id: 'house' + n, house: true, name: who.name, about: who.about, look: who.look, data: pack(r.finish()) };
}
