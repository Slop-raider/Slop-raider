// The other cat. It lives through a routine: where somebody hopped, and what they patted or pulled,
// taken from their own night and timed by the seconds the human was not looking.
// Like the rest of the night it uses only + - * / and sqrt, so every machine agrees on what it did.
import { SPOTS, SLOTS, FLOOR, topAt } from './room.mjs';
import { REACH, GRACE } from './night.mjs';
import { Reader, Writer } from './letters.mjs';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist = (x, y) => Math.sqrt(x * x + y * y);
const PLACES = ['sill', 'shelf', 'high', 'foot', 'nightstand', 'dresser', 'basket', 'rug', 'corner', 'floor'];
// Everything a visitor can touch, by where it belongs. The red yarn is not on the list.
const KEYS = [...Object.keys(SLOTS), 'marble', 'book', 'book2', 'pencil', 'bone', 'flatbook', 'pillow', 'spray'];
const KINDS = ['hop', 'pat', 'pull'];
export const WIGGLE = 60, LAG = 150, CARRY = 150, MOST_STEPS = 64, DOOR = 1562;
const LATEST = 7200, QUICK = 18, GAP = 84, REST = 300;
const ASIDE = { rug: [904, 'rug'], foot: [552, 'floor'], basket: [345, 'floor'], corner: [190, 'floor'] };

// ---------- Routines: [{ at, kind: 'hop', spot, x } | { kind: 'pat', key } | { kind: 'pull', key, long, dx, dy }] ----------
export function packRoutine(steps) {
  const w = new Writer();
  let t = 0;
  for (const s of steps) {
    w.num((s.at - t) * 3 + KINDS.indexOf(s.kind)); t = s.at;
    if (s.kind === 'hop') { w.num(PLACES.indexOf(s.spot)); w.num(s.x); } else w.num(KEYS.indexOf(s.key));
    if (s.kind === 'pull') { w.num(s.long); w.signed(s.dx); w.signed(s.dy); }
  }
  return w.out;
}
export function readRoutine(text) {
  const r = new Reader(text), steps = [];
  let at = 0;
  while (r.more) {
    const n = r.num(), kind = KINDS[n % 3];
    at += Math.floor(n / 3);
    if (at > LATEST * 2 || steps.length >= MOST_STEPS) throw Error('routine too long');
    if (kind === 'hop') {
      const spot = PLACES[r.num()], x = r.num();
      if (!spot) throw Error('no such place');
      steps.push({ at, kind, spot, x: clamp(x, SPOTS[spot].x0, SPOTS[spot].x1) });
    } else {
      const key = KEYS[r.num()];
      if (!key) throw Error('no such thing');
      steps.push(kind === 'pat' ? { at, kind, key } : { at, kind, key, long: Math.min(300, r.num()), dx: clamp(r.signed(), -600, 600), dy: clamp(r.signed(), -600, 600) });
    }
  }
  return steps;
}
// What is worth showing in somebody else's bedroom. Null for a cat who hardly got up.
export function routineOf(night) {
  const all = night.steps.filter((s) => s.at < LATEST).slice(0, MOST_STEPS - 1);
  if (all.filter((s) => s.kind === 'hop').length < 2 || !all.some((s) => s.kind !== 'hop')) return null;
  // Every night starts on the shelf, and a visitor has to get there first.
  return packRoutine([{ at: 0, kind: 'hop', spot: 'shelf', x: 880 }, ...all.map((s) => ({ ...s, at: s.at + 30 }))]);
}

// ---------- The cat from the lit window across the road, for when no stranger's night is around ----------
const hop = (at, spot, x = SPOTS[spot].x0) => ({ at, kind: 'hop', spot, x });
const pat = (at, key) => ({ at, kind: 'pat', key });
const pull = (at, key, dx, long = 50) => ({ at, kind: 'pull', key, long, dx, dy: 0 });
export const HOUSE_NAME = 'DUCHESS', HOUSE_COAT = 5;
export const HOUSE = [
  // The dresser, the teapot, and a rest among the laundry.
  [hop(90, 'high', 1380), hop(420, 'dresser', 1380), pull(600, 'dresser', -110), hop(672, 'rug'), hop(1200, 'high', 1380), pull(1340, 'high', -120), hop(1425, 'corner'), hop(2050, 'nightstand', 1095), pull(2200, 'clock', 90), hop(2270, 'basket'), hop(2900, 'dresser', 1340), pull(3040, 'corner', 110), hop(3110, 'floor', 1180)],
  // Strolls along the shelf with the marble and stays to watch.
  [hop(60, 'shelf', 625), pat(330, 'marble'), hop(520, 'high', 1260), pat(640, 'bone'), pat(700, 'bone'), hop(900, 'foot'), pull(1100, 'pillow', -100), hop(1260, 'nightstand', 1170), pull(1420, 'lamp', -90), hop(1480, 'rug'), hop(2100, 'sill', 150), pat(2220, 'flatbook'), pat(2280, 'flatbook'), hop(2500, 'shelf', 900), pull(2640, 'edge', 80), hop(2710, 'floor', 1300)],
  // All bluster: many pats, little shame, usually in the wrong place.
  [hop(60, 'sill', 160), pat(180, 'sill'), pat(230, 'sill'), pat(280, 'sill'), hop(560, 'dresser', 1400), pat(680, 'pencil'), pat(740, 'pencil'), pull(860, 'corner', 120), hop(1150, 'high', 1330), pull(1290, 'high', -130), hop(1600, 'nightstand', 1140), pat(1700, 'lamp'), pat(1750, 'lamp'), pull(1850, 'lamp', -100), hop(2100, 'shelf', 860), pull(2250, 'edge', 90)],
].map((steps, i) => ({ vid: 'h' + i, routine: packRoutine(steps) }));

// ---------- The layout's last part: who is visiting ----------
export const withGuest = (base, { vid, routine }, late = false) => base + ';guest=' + vid + '.' + routine + (late ? '.late' : '');
export function splitGuest(layout) {
  const i = layout.indexOf(';guest=');
  if (i < 0) return [layout, null];
  const [vid = '', routine = '', late = ''] = layout.slice(i + 7).split('.');
  return [layout.slice(0, i), { vid, routine, late: late === 'late' }];
}

// ---------- The visitor in the room ----------
export class Visitor {
  constructor(night, { vid, routine, late }) {
    Object.assign(this, {
      n: night, vid, steps: readRoutine(routine), late, state: late ? 'away' : 'here', t: 0,
      x: 310, y: 490, spot: 'sill', face: 1, jump: null, rest: 999, feathers: 0, wet: 0, strikes: 0, used: {},
      clock: -LAG, at: 0, closer: -1, busy: 0, aim: null, huff: 0, singAt: 0,
      paw: { on: false, x: 0, y: 0, tx: 0, ty: 0, grab: null, pat: 0, held: 0, tug: 0, yarn: false },
      trail: late ? [] : [[0, 310, SPOTS.sill.z]],
    });
  }
  get here() { return this.state === 'here'; }
  get moving() { return !!this.jump; }
  say(t, more = {}) { this.n.say(t, { guest: true, ...more }); }

  // Somebody else has your spot? Then beside it, or down on the floor.
  clearOf(spot, x) {
    const { cat } = this.n, there = cat.jump ? cat.jump.spot : cat.spot, cx = cat.jump ? cat.jump.x1 : cat.x;
    if (there !== spot || Math.abs(x - cx) >= GAP) return [x, spot];
    if (ASIDE[spot]) return ASIDE[spot];
    const s = SPOTS[spot], a = Math.max(s.x0, cx - GAP), b = Math.min(s.x1, cx + GAP);
    const to = Math.abs(a - cx) < 60 ? b : Math.abs(b - cx) < 60 ? a : Math.abs(a - x) < Math.abs(b - x) ? a : b;
    return Math.abs(to - cx) >= 60 ? [to, spot] : [clamp(cx + 130, SPOTS.floor.x0, SPOTS.floor.x1), 'floor'];
  }
  // False if it is there already.
  go(tx, place) {
    const [x, spot] = this.clearOf(place, clamp(tx, SPOTS[place].x0, SPOTS[place].x1)), s = SPOTS[spot];
    const y = s.tilt ? topAt(spot, x) : s.y, d = dist(x - this.x, y - this.y);
    this.aim = null;
    if (d < 6) return false;
    this.letGo();
    const stuck = this.spot === this.n.plan.tape ? 16 : 0, walk = spot === this.spot;
    const long = walk ? Math.ceil(6 + d / 9) : Math.ceil(10 + d / 26);
    if (stuck) this.say('sticky', { x: this.x, y: this.y });
    this.jump = { x0: this.x, y0: this.y, x1: x, y1: y, t: -stuck, long, spot, walk, up: 46 + d * 0.13 };
    this.face = x < this.x ? -1 : 1;
    this.rest = 0;
    this.trail.push([this.n.tick, this.x, SPOTS[this.spot].z], [this.n.tick + stuck + long, x, s.z]);
    if (!walk) this.say('jump');
    return true;
  }
  shoo() {
    this.letGo();
    this.aim = null;
    const spot = SPOTS.floor;
    this.jump = { x0: this.x, y0: this.y, x1: 680, y1: spot.y, t: 0, long: 26, spot: 'floor', walk: false, up: 90 };
    this.trail.push([this.n.tick, this.x, SPOTS[this.spot].z], [this.n.tick + 26, 680, spot.z]);
  }
  letGo() { Object.assign(this.paw, { on: false, grab: null }); }
  reach(b) {
    const sx = this.x, sy = this.y - 48;
    return dist(clamp(sx, b.x0, b.x1) - sx, clamp(sy, b.y0, b.y1) - sy) < REACH;
  }

  // ---------- One sixtieth of a second ----------
  step() {
    const { n } = this, looking = n.human.state === 'look';
    if (this.huff) this.huff--;
    if (this.state === 'away') {
      // In through the curtain, once the first fuss is over.
      if (n.looks.length && !looking) { this.state = 'here'; this.trail.push([n.tick, this.x, SPOTS.sill.z]); this.say('arrive', { x: this.x, y: this.y }); }
      return;
    }
    if (this.state === 'carried') {
      if (++this.t >= CARRY) { this.state = 'hall'; this.singAt = n.tick + 90; }
      return;
    }
    if (this.state === 'hall') {
      if (n.tick >= this.singAt) { this.singAt = n.tick + 420; this.say('sing', { x: DOOR, y: 560 }); }
      return;
    }
    const j = this.jump;
    if (j) {
      this.rest = 0;
      if (++j.t > 0) {
        const k = j.t / j.long;
        this.x = j.x0 + (j.x1 - j.x0) * k;
        this.y = j.y0 + (j.y1 - j.y0) * k - (j.walk ? 0 : 4 * j.up * k * (1 - k));
        if (j.t >= j.long) {
          this.x = j.x1; this.y = j.y1; this.spot = j.spot; this.jump = null; this.busy = 6;
          if (!j.walk) { this.say('land', { spot: j.spot }); n.squirt(this, 'guest'); }
        }
      }
    } else if (!this.paw.on && !this.paw.pat) {
      if (++this.rest === 200 && this.feathers) this.feathers = 0;
    } else this.rest = 0;
    if (this.paw.pat) this.paw.pat--;
    // Light on: whatever it was doing, it stops, and hopes.
    if (looking) { this.aim = null; if (n.look.t > GRACE) this.letGo(); return; }
    this.clock++;
    if (this.jump) return;
    if (this.paw.on) return this.pulling();
    if (this.paw.pat || (this.busy && this.busy-- > 0)) return;
    if (this.crowded()) return;
    this.next();
  }
  // You landed on it. It will mention this later.
  crowded() {
    const { cat } = this.n;
    if (cat.jump || cat.spot !== this.spot || Math.abs(cat.x - this.x) >= 60) return false;
    if (!this.huff) { this.huff = 70; this.aim = null; this.face = cat.x < this.x ? -1 : 1; this.say('huff', { x: this.x, y: this.y }); }
    if (this.huff < 50) this.go(this.x, this.spot);
    return true;
  }
  next() {
    const s = this.steps[this.at], after = this.steps[this.at + 1];
    if (!s) {
      // All done. A pause, a think, and then once more from the top.
      if (this.steps.length) { this.at = 0; this.clock = -REST; this.closer = -1; }
      return;
    }
    const due = s.at - this.clock;
    if (s.kind !== 'hop') { if (due <= 0) this.touch(s); return; }
    if (due <= 0 && after?.kind === 'hop' && after.at <= this.clock) { this.at++; this.aim = null; return; }
    if (!this.aim && due <= WIGGLE) {
      const [x, spot] = this.clearOf(s.spot, s.x), p = SPOTS[spot], y = p.tilt ? topAt(spot, x) : p.y;
      if (dist(x - this.x, y - this.y) < 6) { if (due <= 0) this.at++; return; }
      this.aim = { x, y, spot, t: 0 };
      this.face = x < this.x ? -1 : 1;
      this.say('aim', { spot });
    }
    if (this.aim && ++this.aim.t >= QUICK && due <= 0) { this.at++; this.go(s.x, s.spot); }
  }
  touch(s) {
    const { n, paw } = this, b = n.items.find((o) => o.key === s.key);
    if (b && !b.gone && !this.reach(b) && this.closer !== this.at) {
      // A step along the furniture may be all it takes.
      this.closer = this.at;
      const p = SPOTS[this.spot], x = clamp(b.x + (b.x > (p.x0 + p.x1) / 2 ? -86 : 86), p.x0, p.x1);
      if (Math.abs(b.y - this.y) < REACH && Math.abs(x - this.x) > 20 && this.go(x, this.spot)) return;
    }
    this.at++;
    this.rest = 0;
    if (!b || b.gone || !this.reach(b)) {
      // Nothing there. Naturally that was the plan.
      const home = b?.home || { x: this.x + this.face * 90, y: this.y - 30 }, dx = home.x - this.x, dy = home.y - this.y + 48, d = dist(dx, dy), k = d > 110 ? 110 / d : 1;
      this.face = dx < 0 ? -1 : 1;
      Object.assign(paw, { pat: 16, x: this.x + dx * k, y: this.y - 48 + dy * k });
      this.busy = 20;
      this.say('air', { x: paw.x, y: paw.y });
      return;
    }
    if (s.kind === 'pat') { n.patWith(this, paw, b, 'guest'); this.busy = 8; return; }
    const way = s.dx < 0 ? -1 : 1, gx = b.x, gy = (b.y0 * 2 + b.y1) / 3;
    this.face = b.x < this.x ? -1 : 1;
    Object.assign(paw, { on: true, x: gx, y: gy, tx: gx, ty: gy, held: 0, tug: 0, pat: 0, way, from: [gx, gy], to: [s.dx, s.dy], long: Math.max(6, s.long) });
    n.grabWith(this, paw, b, 'guest');
  }
  pulling() {
    const { paw, n } = this, k = Math.min(1, paw.held / paw.long);
    paw.tx = paw.from[0] + paw.to[0] * k; paw.ty = paw.from[1] + paw.to[1] * k;
    n.movePaw(this, paw, 'guest');
    if (!paw.grab || paw.held > paw.long + 12) { this.letGo(); this.busy = 4; }
  }
}
