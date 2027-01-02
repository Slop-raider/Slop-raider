// One suitcase on the desk: real things with real weight, a tray for what stays, and a hand.
import { Body, World, touch } from './physics.mjs';
import { KINDS } from './kinds.mjs';
import { dice, clamp } from './ink.mjs';
import { makeLetter, weigh } from './shift.mjs';

const GRIP = { cloth: 0.95, paper: 0.7, rubber: 0.9, glass: 0.35, metal: 0.45, bell: 0.45, wet: 0.2, bouncy: 0.7, stone: 0.7 };
const STEP = 1 / 120;

export class Bench {
  constructor(trip, L, tell = () => {}) {
    Object.assign(this, { trip, L, tell, t: 0, late: 0, depth: 0, gone: new Set(), parked: new Set(), open: new Set(), bodies: new Map(), coming: [], burped: false, held: null, surged: 0 });
    this.things = [...trip.things]; this.roll = dice(trip.slot * 977 + trip.things.length * 31 + 5);
    this.world = new World({ ignore: (A, B) => this.pass(A, B), onhit: (A, B, v, x) => this.hit(A, B, v, x) });
    this.walls();
    // Packed long before it gets here: everything has already settled.
    let y = L.floor - 60; this.quiet = true;
    for (const o of this.loose(0)) { const k = KINDS[o.kind], room = (L.cr - L.cl) / 2 - Math.hypot(k.w, k.h) / 2 - 4; this.spawn(o, L.cx + (this.roll() * 2 - 1) * Math.max(0, room), y, (this.roll() - 0.5) * 0.5); y -= k.h * 0.55; for (let i = 0; i < 24; i++) this.world.step(STEP); y = Math.min(y + 40, L.floor - 60); }
    for (let i = 0; i < 260; i++) this.world.step(STEP);
    this.quiet = false;
  }
  loose(wave) { return this.things.filter((o) => o.wave === wave && !o.within && !this.bodies.has(o.id)); }
  walls() {
    const { L, world } = this, add = (x0, y0, x1, y1, tag) => world.add(new Body([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { fixed: true, grip: 0.6, tag }));
    world.walls = [];
    add(L.tl - 400, L.floor, L.cr + 400, L.floor + 160, 'floor'); add(L.tl - 200, L.floor - 1400, L.tl, L.floor + 5, 'side'); add(L.tr, L.floor - 1400, L.cl, L.floor + 5, 'side'); add(L.cr, L.floor - 1400, L.cr + 200, L.floor + 5, 'side');
  }
  move(L) { // the window changed shape
    const old = this.L; this.L = L; this.walls(); this.world.pairs.clear();
    for (const b of this.world.bodies) { const tray = b.x < (old.tr + old.cl) / 2; b.x += tray ? L.tl - old.tl : L.cl - old.cl; b.y += L.floor - old.floor; if (b.home) { b.home = null; b.x = L.cx; } b.x = tray ? clamp(b.x, L.tl + 30, L.tr - 30) : clamp(b.x, L.cl + 40, L.cr - 40); b.place(); }
    this.drop();
  }
  pass(A, B) { if (A.home || B.home) return true; if (B.fixed) return A.held && B.tag !== 'floor'; return !!(A.ghost || B.ghost); }
  spawn(o, x, y, a = 0, v = [0, 0]) {
    const k = KINDS[o.kind], b = new Body(k.hull, { mass: 0.45 + this.mass(o) * 0.55, x, y, a, grip: GRIP[k.mat] ?? 0.55, bounce: k.bounce ?? (k.mat === 'cloth' ? 0 : 0.06) });
    Object.assign(b, { thing: o, kind: k, vx: v[0], vy: v[1], squash: 0, sag: 0, shaken: 0 }); this.bodies.set(o.id, b); this.world.add(b); return b;
  }
  // A thing weighs what it weighs, plus whatever is hiding in it. That is often how you find out.
  mass(o) { return Math.round((o.kg + this.things.filter((i) => i.within === o.id).reduce((s, i) => s + i.kg, 0)) * 100) / 100; }
  side(b) { return (b.home ? b.home[0] : b.x) < (this.L.tr + this.L.cl) / 2 ? 'tray' : 'case'; }
  // Everything that would travel if the case were closed now.
  kept() {
    const keep = new Set();
    for (const o of this.things) {
      if (o.within === 'belly') { keep.add(o.id); continue; }
      const top = o.within ? this.things.find((h) => h.id === o.within) : o, b = this.bodies.get(top.id);
      if (this.gone.has(top.id) || this.parked.has(top.id)) continue;
      if (b ? !b.held && this.side(b) === 'case' : top.wave > this.depth || this.coming.some((c) => c.o === top)) keep.add(o.id);
    }
    return keep;
  }
  get weight() { return weigh(this.things, this.kept()); }

  at(x, y) { const all = this.world.bodies; for (let slack = 0; slack <= 16; slack += 8) for (let i = all.length - 1; i >= 0; i--) if (!all[i].home && all[i].has(x, y, slack)) return all[i]; return null; }
  down(x, y) {
    const b = this.at(x, y); if (!b) return null;
    const { bodies } = this.world; bodies.splice(bodies.indexOf(b), 1); bodies.push(b); // picked up last is drawn last
    this.from = this.side(b); this.world.grab(b, x, y); this.held = b; this.press = { x, y, t: this.t, far: 0, dir: 0, lx: x, ly: y }; b.still = 0;
    this.tell('lift', b.thing, b); return b;
  }
  drag(x, y) {
    const h = this.world.hand, p = this.press; if (!h) return;
    p.far = Math.max(p.far, Math.hypot(x - p.x, y - p.y)); h.x = x; h.y = y;
    const dx = x - p.lx, dy = y - p.ly;
    if (Math.hypot(dx, dy) > 16) { const way = Math.atan2(dy, dx); if (p.dir !== null && p.far > 20 && Math.cos(way - p.dir) < -0.3) { this.held.shaken += 0.28; this.tell('shake', this.held.thing, this.held); } p.dir = way; p.lx = x; p.ly = y; if (this.held.shaken >= 1) this.unpack(this.held, 'shake'); }
  }
  // back: it was only borrowed for a listen, so it returns to where it was.
  drop(toss = true, back = false) {
    const b = this.held; if (!b) return null; const { L } = this, p = this.press; this.world.release(); this.held = null;
    const tap = p.far < 9 && this.t - p.t < 0.35, reach = (b.r - b.l) / 2 + 4, tray = b.x < (L.tr + L.cl) / 2, lo = tray ? L.tl : L.cl, hi = tray ? L.tr : L.cr, x = hi - lo > reach * 2 ? clamp(b.x, lo + reach, hi - reach) : (lo + hi) / 2;
    if (back) { const was = this.from === 'tray'; b.home = [was ? (L.tl + L.tr) / 2 : clamp(b.x, L.cl + reach, L.cr - reach), L.rim + 10]; } else if (Math.abs(x - b.x) > 3 || b.y > L.floor) b.home = [x, Math.min(b.y, L.floor - (b.b - b.t) / 2 - 6)];
    if (!toss) { b.vx = 0; b.vy = 0; }
    b.ghost = Math.max(b.ghost, 0.3); if (tap) this.tap(b);
    const now = this.side(b); if (now !== this.from) { b.news = now; }
    return b;
  }
  tap(b) {
    if (!b.kind.opens || this.open.has(b.thing.id)) { b.vy -= 190; b.w += (this.roll() - 0.5) * 3; this.tell('nudge', b.thing, b); return; }
    if (b.kind.opens === 'shake') { b.shaken += 0.6; b.vy -= 240; b.w += this.roll() < 0.5 ? -4 : 4; this.tell('shake', b.thing, b); if (b.shaken >= 1) this.unpack(b, 'shake'); } else this.unpack(b, b.kind.opens);
  }
  unpack(b, how) {
    if (!b.kind.opens || this.open.has(b.thing.id)) { b.shaken = 0; return; }
    this.open.add(b.thing.id); const [x, y] = b.mid, inner = this.things.filter((o) => o.within === b.thing.id);
    for (const o of inner) { o.within = ''; const s = this.spawn(o, x, y - 30, 0, [(this.roll() - 0.5) * 260, -560]); s.ghost = 0.35; }
    b.mass = 0.45 + b.thing.kg * 0.55; b.im = 1 / b.mass;
    this.tell('open', b.thing, b, inner, how);
  }
  // Something arrives from outside: from the mountain, or from somebody's stomach.
  toss(o, x, y) { if (!this.things.includes(o)) this.things.push(o); o.within = ''; const k = KINDS[o.kind], b = this.spawn(o, x, y); b.home = [this.L.cx + (this.roll() - 0.5) * 160, this.L.rim - k.h / 2 + 30]; return b; }
  // Hand something across the counter to the traveller, return it, or unfold a ban into a legal letter.
  park(b) {
    if (!b) return null;
    if (this.held === b) { this.world.release(); this.held = null; }
    this.world.remove(b); this.bodies.delete(b.thing.id); this.parked.add(b.thing.id);
    return b.thing;
  }
  unpark(o, x, y, side = 'case') {
    this.parked.delete(o.id);
    const { L } = this, b = this.spawn(o, x, y);
    if (side === 'hand') return b;
    const tx = side === 'tray' ? (L.tl + L.tr) / 2 : L.cx + (this.roll() - 0.5) * 140;
    b.home = [tx, L.rim + 22]; b.ghost = 0.25;
    return b;
  }
  unfold(ban, x, y) {
    this.parked.delete(ban.id);
    const i = this.things.indexOf(ban);
    if (i >= 0) this.things.splice(i, 1);
    const letter = makeLetter(ban);
    this.things.push(letter);
    const b = this.spawn(letter, x, y, (this.roll() - 0.5) * 0.2);
    b.home = [this.L.cx, this.L.rim + 28]; b.ghost = 0.25;
    return { letter, body: b };
  }
  hit(A, B, v, x) {
    const soft = (b) => b.kind?.mat === 'cloth'; for (const b of [A, B]) if (b.kind) b.squash = Math.min(0.2, v / 3600 * (soft(b) ? 1.5 : 0.35));
    if (!this.quiet) this.tell('hit', A.thing, A, B, v, x);
  }
  update(dt) {
    this.late = Math.min(0.05, this.late + dt);
    while (this.late >= STEP) {
      this.late -= STEP; this.t += STEP; const h = this.world.hand;
      if (h) { const b = h.body, far = Math.hypot(h.x - b.x, h.y - b.y) - b.radius; h.far = far > 46 ? h.far + STEP : 0; if (h.far > 0.22) b.ghost = 0.25; }
      for (const b of this.world.bodies) {
        if (b.home) { const dx = b.home[0] - b.x, dy = b.home[1] - b.y, d = Math.hypot(dx, dy), v = Math.min(1900, d * 13); b.vx = dx / (d || 1) * v; b.vy = dy / (d || 1) * v - 2300 * STEP; b.w *= 0.9; b.flew = (b.flew || 0) + STEP; if (d < 16 || b.flew > 1.2) { if (b.flew > 1.2) { [b.x, b.y] = b.home; } b.home = null; b.flew = 0; b.vx *= 0.2; b.vy = 0; b.ghost = Math.max(b.ghost, 0.2); } }
        if (b.ghost > 0 && !b.held) { b.ghost -= STEP; if (b.ghost <= 0) b.ghost = 0; else if (b.ghost < 0.15 && !this.world.bodies.some((o) => o !== b && !o.home && touch(o, b))) b.ghost = 0; }
      }
      this.world.step(STEP);
    }
    const { L } = this;
    for (const b of this.world.bodies) {
      b.squash *= Math.exp(-dt * 9); b.sag += ((b.held && b.kind.mat === 'cloth' ? 1 : 0) - b.sag) * Math.min(1, dt * 9); b.shaken = Math.max(0, b.shaken - dt * 0.25);
      if (b.y > L.floor + 120 || b.y < L.floor - 1500 || !Number.isFinite(b.x)) { if (!Number.isFinite(b.x)) { b.x = L.cx; b.y = L.rim; b.vx = b.vy = b.w = b.a = 0; } b.home = [this.side(b) === 'tray' ? (L.tl + L.tr) / 2 : L.cx, L.rim]; }
      if (b.news && !b.home && !b.held) { const n = b.news; b.news = ''; if (n === this.side(b)) this.tell(n, b.thing, b); }
      if (b.kind.lively && !b.held && !b.home) { b.urge = (b.urge ?? 0.8 + this.roll()) - dt; if (b.urge < 0) { b.urge = 1.1 + this.roll() * 2; b.vy -= b.kind.lively === 'hop' ? 560 : 380; b.vx += (this.roll() - 0.5) * 340; b.w += (this.roll() - 0.5) * (b.kind.lively === 'hop' ? 2 : 9); this.tell('lively', b.thing, b); } }
    }
    // A bigger case than it looks: when it's nearly empty, more comes up from below.
    const deeper = this.things.some((o) => o.wave > this.depth), inside = this.world.bodies.filter((b) => !b.held && this.side(b) === 'case').length;
    if (deeper && inside <= 1 && !this.coming.length && !this.held) { this.depth++; this.coming = this.loose(this.depth).map((o, i) => ({ o, at: this.t + 0.25 + i * 0.16 })); this.tell('surge'); }
    while (this.coming.length && this.coming[0].at <= this.t) { const { o } = this.coming.shift(), k = KINDS[o.kind], m = Math.hypot(k.w, k.h) / 2, b = this.spawn(o, clamp(L.cl + (L.cr - L.cl) * this.roll(), L.cl + m, L.cr - m), L.floor + 90, (this.roll() - 0.5) * 0.6); b.home = [b.x, L.rim + 50]; this.tell('rise', o, b); }
    // A full tray empties through the hatch onto the mountain.
    const pile = this.world.bodies.filter((b) => !b.held && !b.home && this.side(b) === 'tray');
    if (pile.length > 3 && Math.min(...pile.map((b) => b.t)) < L.rim - 60 && pile.every((b) => b.still > 0.3)) { const keyId = this.things.find((i) => i.mend)?.mend.keyId; const b = pile.filter((o) => !o.thing.heart && !o.thing.mended && o.thing.id !== keyId && !this.things.some((i) => (i.heart || i.id === keyId) && i.within === o.thing.id)).sort((p, q) => q.b - p.b)[0]; if (b) { this.world.remove(b); this.bodies.delete(b.thing.id); this.gone.add(b.thing.id); this.tell('hatch', b.thing, b); } }
  }
  draw(p, side, t) {
    const tie = (b) => { const { c } = p; if (b.thing.stranger) { c.save(); c.rotate(-b.a + 0.25); p.line('M0 0 L16 24', '#d8c39a', 3); p.d('M6 24 L28 20 L34 50 L12 54 Z', '#a8e0d8', 3); c.restore(); } };
    for (const b of this.world.bodies) {
      if (side === 'held' ? !b.held && !b.home : b.held || b.home || this.side(b) !== side) continue;
      const [x, y] = b.mid, o = b.thing, s = b.squash, { c } = p; c.save(); c.translate(x, y); c.rotate(b.a); c.scale(1 + s - b.sag * 0.06, 1 - s + b.sag * 0.13);
      b.kind.draw(p, o.hue, { t: t + o.id.length, open: this.open.has(o.id), held: b.held, word: o.word }); tie(b); c.restore();
    }
  }
}
