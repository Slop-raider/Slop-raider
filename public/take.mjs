// What a performance is: everything you did to six props in thirty seconds, as text.
// Shared by the browser and the server.
export const LENGTH = 30; // seconds of film
export const PROPS = ['coconut', 'pig', 'cutlery', 'sponge', 'thunder', 'whistle'];
export const [COCONUT, PIG, CUTLERY, SPONGE, THUNDER, WHISTLE] = [0, 1, 2, 3, 4, 5];
export const [DOWN, MOVE, UP] = [0, 1, 2];
export const MOST = 1400; // events in a take
export const FILMS = 7;
export const DAY = 864e5, PREMIERE = Math.floor(Date.UTC(2026, 11, 31) / DAY);
export const dayOf = (ms) => Math.floor(ms / DAY);
export const filmOf = (day) => (((day - PREMIERE) % FILMS) + FILMS) % FILMS;

// Five letters an event: what (prop and kind), milliseconds since the last one (two), x, y.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', WAIT = 18;
const VALUE = new Map([...ABC].map((c, i) => [c, i]));
export function pack(events) {
  let out = '', last = 0;
  for (const e of events) {
    let gap = Math.max(0, e.t - last);
    while (gap > 4095) { out += ABC[WAIT] + '__AA'; gap -= 4095; }
    out += ABC[e.p * 3 + e.k] + ABC[gap >> 6] + ABC[gap & 63] + ABC[e.x] + ABC[e.y];
    last = Math.max(last, e.t);
  }
  return out;
}
// Gives back [{t, p, k, x, y}], or null if it isn't a take.
export function unpack(text) {
  if (typeof text !== 'string' || text.length % 5 || text.length > (MOST + 10) * 5) return null;
  const out = [], held = [0, 0, 0, 0, 0, 0];
  let t = 0;
  for (let i = 0; i < text.length; i += 5) {
    const v = [0, 1, 2, 3, 4].map((n) => VALUE.get(text[i + n]));
    if (v.includes(undefined) || v[0] > WAIT) return null;
    t += v[1] * 64 + v[2];
    if (t > LENGTH * 1000) return null;
    if (v[0] === WAIT) continue;
    const p = Math.floor(v[0] / 3), k = v[0] % 3;
    if (k === DOWN ? held[p] : !held[p]) return null; // no letting go of what you aren't holding
    held[p] = k === UP ? 0 : 1;
    out.push({ t, p, k, x: v[3], y: v[4] });
  }
  return out;
}

// Writes a performance down as it happens. What it hands back is what gets played,
// so the recording and the original are the same thing.
export class Recorder {
  // off: nobody is recording, so there's no limit and nothing is kept.
  constructor(off = false) { Object.assign(this, { off, events: [], held: Array(6).fill(null), last: 0 }); }
  note(ms, p, k, x, y) {
    x = Math.max(0, Math.min(63, Math.round(x * 63))); y = Math.max(0, Math.min(63, Math.round(y * 63)));
    const h = this.held[p], t = Math.max(this.last, Math.min(this.off ? Infinity : LENGTH * 1000, Math.round(ms)));
    if (k !== DOWN && !h) return [];
    if (k === MOVE && (t - h.t < 38 || Math.hypot(x - h.x, y - h.y) < 1.5 || this.events.length > MOST - 150)) return [];
    if (k === DOWN && this.events.length > MOST - 20) return [];
    const got = [];
    if (k === DOWN && h) got.push({ t, p, k: UP, x: h.x, y: h.y }); // a second finger takes over
    got.push({ t, p, k, x, y });
    this.held[p] = k === UP ? null : { t, x, y };
    this.last = t;
    if (!this.off) this.events.push(...got);
    return got;
  }
  finish() { for (let p = 0; p < 6; p++) if (this.held[p]) this.note(LENGTH * 1000, p, UP, this.held[p].x / 63, this.held[p].y / 63); return this.events; }
}
// The liveliest stretch of a take, for when there isn't time for all of it.
export function bestBit(events, seconds) {
  let best = 0, at = 0;
  for (let s = 0; s <= LENGTH - seconds; s += 0.5) {
    const hits = events.filter((e) => e.k !== MOVE && e.t >= s * 1000 && e.t < (s + seconds) * 1000), n = hits.length + new Set(hits.map((e) => e.p)).size * 4;
    if (n > best) { best = n; at = s; }
  }
  return at;
}
