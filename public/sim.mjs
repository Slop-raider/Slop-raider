// The walk itself: Gerald, a leash that is really there, and a street that would rather
// you'd stayed at home. No drawing and no sound in here; what happens is put in `events`.
import { KEYS, PER_HABIT, PER_WALK, freshScores, level, praise } from './habits.mjs';
import { GOAL, RAIL, build, random } from './street.mjs';

export const STEP = 1 / 120, TIME = 90, SLACK = 3.4, NODES = 24;
const STRETCH = 330, MOST = 560; // newtons per metre past slack, and what the leash can carry
const RANGE = [2.6, 4.3, 5.9, 7.7, 9.5], KEEN = [0.42, 0.7, 1, 1.4, 1.9], SPEED = [2.2, 2.7, 3.2, 3.8, 4.4];
const WALKER = 34, DOG = 46;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v), hyp = (x, y) => Math.sqrt(x * x + y * y);
const unit = (out, a, b) => { const x = b.x - a.x, y = b.y - a.y, L = hyp(x, y) || 1; out.x = x / L; out.y = y / L; };
const turnTo = (a, b, k) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};

// How long he spends on each thing by level, and how far through it the damage is done.
const ACTS = {
  pigeon: { dur: [0.5, 0.6, 0.7, 0.8, 0.8], fire: 0.1, pose: () => 'jump' },
  lady: { dur: [0.9, 1.7, 2.2, 2.6, 3], fire: 0.75, pose: () => 'greet', ring: 0.85 },
  sausage: { dur: [1.6, 1, 1.1, 1.3, 1.5], fire: 0.6, pose: (l) => (l ? 'jump' : 'stare') },
  puddle: { dur: [0.8, 1.1, 1.8, 2.4, 3], fire: 0.35, pose: (l) => ['sniff', 'stomp', 'roll', 'roll', 'roll'][l] },
  post: { dur: [0.7, 1, 1.4, 1.7, 2.1], fire: 0.8, pose: (l) => (l ? 'leg' : 'sniff') },
  cafe: { dur: [0.8, 1, 1.2, 1.3, 1.5], fire: 0.6, pose: (l) => (l ? 'jump' : 'sniff') },
  hat: { dur: [0.6, 0.6, 0.6, 0.6, 0.6], fire: 0.5, pose: (l) => (l ? 'jump' : 'stare') },
  flower: { dur: [0.8, 1.3, 1.9, 2.4, 2.8], fire: 0.6, pose: (l) => (l ? 'dig' : 'sniff') },
  door: { dur: [1.2, 1.3, 1.1, 0.9, 0.7], fire: 0.8, pose: () => 'scratch' },
  wedding: { dur: [1.8, 1, 1.2, 1.4, 1.6], fire: 0.6, pose: (l) => (l ? 'jump' : 'stare') },
  ladder: { dur: [0.9, 2, 2.6, 3.2, 4], fire: 0.05, pose: (l) => (l ? 'tug' : 'bark'), ring: 2.3 },
  sing: { dur: [1, 2, 2.8, 3.4, 4], fire: 0.4, pose: (l) => (l ? 'howl' : 'stare') },
};
const LIGHT = new Set(['chair', 'cone', 'bin', 'board']); // the leash can hook these

export class World {
  constructor({ seed = 1, scores = freshScores(), familiar = 0, worn = {}, tow = null, mouth = null, me = 1, from = 2, next = 3, fond = false } = {}) {
    Object.assign(this, build(seed));
    this.rnd = random(seed ^ 0x5bd1e995);
    Object.assign(this, { t: 0, debt: 0, left: TIME, phase: 'wait', familiar, input: { x: 0, y: 0 }, events: [], tally: {}, counts: {}, praised: 0, best: 0, T: 0, grip: 1, lastPraise: -9, wound: 0, caught: [], touched: [], looked: 0, dirDog: { x: 0, y: 0 }, dirHand: { x: 0, y: 0 } });
    this.setHabits(scores);
    const walker = (x, y, look, face) => ({ x, y, vx: 0, vy: 0, r: 0.25, m: WALKER, look, face, walk: 0, lean: 0, state: 'ok', t: 0, walker: true });
    this.me = walker(0, 5, me, -1);
    this.from = walker(-5.6, 5.2, from, 1);
    this.next = walker(GOAL, 4.4, next, -1);
    this.holder = this.from;
    this.dog = { x: -4.3, y: 5.5, vx: 0, vy: 0, r: 0.42, m: DOG, h: 0.25, stride: 0, state: 'idle', st: 0, act: null, pose: 'sit', lure: null, last: null, lastAt: -9, will: 0, strain: 0, haul: 0, ease: 0, quiet: 0, wait: 0, stuck: 0, shake: 0, shakeAt: 0, happy: 0, wet: 0, mud: 0, worn: { ...worn }, mouth, hidden: false, asleep: false, wag: 0, fond };
    const h = this.hand(), c = this.collar();
    this.rope = Array.from({ length: NODES }, (_, i) => { const k = i / (NODES - 1), x = c.x + (h.x - c.x) * k, y = c.y + (h.y - c.y) * k + Math.sin(k * 9) * 0.1; return { x, y, px: x, py: y }; });
    if (tow) {
      const n = this.rope[7], t = { id: 9999, kind: tow, x: n.x, y: n.y + 0.2, vx: 0, vy: 0, r: 0.2, m: 4, turn: 1, hook: 7 };
      this.things.push(t);
      this.caught.push(t);
    }
    this.pull();
  }
  setHabits(scores) {
    this.scores = { ...scores };
    this.lv = Object.fromEntries(KEYS.map((k) => [k, level(this.scores[k])]));
  }
  emit(type, more = {}) { if (this.events.length < 200) this.events.push({ type, x: this.dog.x, y: this.dog.y, ...more }); }
  note(k, n = 1) { this.tally[k] = (this.tally[k] || 0) + n; }
  collar() { const d = this.dog; return { x: d.x + Math.cos(d.h) * 0.36, y: d.y + Math.sin(d.h) * 0.36 }; }
  hand(p = this.holder) { return { x: p.x + (p.state === 'ok' ? p.face * 0.22 : 0), y: p.y + 0.04 }; }
  get loose() { return this.phase === 'walk' && !this.holder; }

  // ---------- what the player can do ----------
  go() {
    if (this.phase !== 'wait') return;
    this.phase = 'arrive';
    this.holder = null;
    this.dog.state = 'arrive';
    this.emit('bark');
  }
  start() {
    if (this.phase !== 'meet') return;
    this.phase = 'walk';
    Object.assign(this.dog, { state: 'trot', quiet: this.t + 0.4 });
    this.emit('off');
  }
  letGo(slipped = false) {
    if (this.phase !== 'walk' || !this.holder) return false;
    this.holder = null; this.looseAt = this.t; this.grip = 1;
    this.note('loose');
    Object.assign(this.dog, { strain: 0, wait: 0 });
    if (this.dog.state === 'sit') this.rise();
    if (slipped && this.me.state === 'ok') this.fall(this.me, 0.7);
    this.emit('loose', { slipped });
    return true;
  }
  // What he'd think you were praising.
  doing() {
    const d = this.dog;
    if (d.state === 'sit') return 'sit';
    if (d.state === 'flee') return 'umbrella';
    if (d.lure && ['want', 'do', 'in'].includes(d.state)) return d.lure.habit;
    if (d.last && this.t - d.lastAt < 1.3) return d.last;
    return this.loose ? 'loose' : 'heel';
  }
  praise() {
    if (this.phase !== 'walk' || this.t - this.lastPraise < 1) return null;
    this.lastPraise = this.t;
    const d = this.dog, habit = this.doing(), before = this.lv[habit], counted = (this.counts[habit] || 0) < PER_HABIT && this.praised < PER_WALK;
    if (counted) {
      this.counts[habit] = (this.counts[habit] || 0) + 1;
      this.praised++;
      praise(this.scores, habit);
      this.setHabits(this.scores);
    }
    d.happy = 1.4;
    if (habit === 'heel') d.quiet = Math.max(d.quiet, this.t + 2.6);
    else if (d.asleep) { d.asleep = false; d.ease = 9; } else d.will += 0.5;
    this.emit('praise', { habit, counted, level: this.lv[habit], up: this.lv[habit] > before });
    return { habit, counted };
  }

  // ---------- time ----------
  advance(dt) {
    this.debt = Math.min(0.12, this.debt + dt);
    while (this.debt >= STEP) { this.debt -= STEP; this.step(); }
  }
  step() {
    const dt = STEP, d = this.dog;
    this.t += dt;
    if (this.phase === 'walk') { this.left -= dt; if (this.left <= 0) { this.left = 0; this.finish(false); } }
    this.pull();
    this.walkers(dt);
    this.think(dt);
    this.moveDog(dt);
    this.crowd(dt);
    this.furniture(dt);
    this.collide();
    this.solveRope(dt);
    this.birds(dt);
    if (this.phase === 'walk') {
      this.ladder();
      const there = hyp(d.x - this.next.x, d.y - this.next.y) < 1.7;
      if (there && !d.hidden && (this.holder === this.me || hyp(this.me.x - d.x, this.me.y - d.y) < 2)) this.finish(true);
      else if ((this.looked += dt) > 0.2) { this.looked = 0; this.judge(); }
    } else if (this.phase === 'late' && hyp(d.x - this.next.x, d.y - this.next.y) < 1.4) {
      this.holder = this.next;
      this.phase = 'over';
      this.emit('fetched');
    }
  }
  finish(delivered) {
    const d = this.dog;
    this.result = { delivered, left: Math.round(this.left), tally: { ...this.tally }, worn: { ...d.worn }, tow: this.caught[0]?.kind || null, mouth: d.mouth, wet: d.wet > 0.35 };
    Object.assign(d, { state: 'idle', act: null, lure: null, asleep: false, hidden: false, happy: 3 });
    this.input = { x: 0, y: 0 };
    if (delivered) {
      this.phase = 'over';
      this.holder = this.next;
      this.emit('home');
    } else {
      this.phase = 'late';
      this.holder = null;
      if (this.next.x - d.x > 9) this.next.x = d.x + 9;
      this.emit('late');
    }
  }
  // The next walker takes him away.
  leave(mouth) {
    if (this.phase !== 'over') return;
    this.dog.mouth = mouth;
    this.phase = 'off';
    this.leftAt = this.t;
    this.dog.state = 'trot';
    this.emit('off');
  }

  // ---------- the leash ----------
  // How hard it is pulling right now, and which way at each end.
  pull() {
    const n = this.rope, h = this.holder, d = this.dog;
    let len = 0;
    for (let i = 1; i < NODES; i++) len += hyp(n[i].x - n[i - 1].x, n[i].y - n[i - 1].y);
    unit(this.dirDog, n[0], n[2]);
    unit(this.dirHand, n[NODES - 1], n[NODES - 3]);
    if (!h || (this.phase !== 'walk' && this.phase !== 'off')) { this.T = 0; return; }
    const parting = -(d.vx * this.dirDog.x + d.vy * this.dirDog.y) - (h.vx * this.dirHand.x + h.vy * this.dirHand.y);
    this.T = len > SLACK ? clamp((len - SLACK) * STRETCH + parting * 22, 0, MOST) : 0;
  }
  solveRope(dt) {
    const n = this.rope, last = NODES - 1, seg = SLACK / last, c = this.collar(), h = this.holder, near = [], tight = this.T > 25;
    let x0 = 1e9, x1 = -1e9;
    for (const p of n) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; }
    const close = (o) => o.x > x0 - 1 && o.x < x1 + 1 && !(o.free > this.t);
    for (const t of this.things) if (t.kind !== 'block' && t.hook === undefined && close(t)) near.push(t);
    if (tight) for (const p of this.people) if (p.state === 'ok' && close(p)) near.push(p); // a slack leash can be stepped over
    const keep = Math.exp(-7 * dt), end = h ? last : last + 1;
    for (let i = 1; i < end; i++) {
      const p = n[i], vx = (p.x - p.px) * keep, vy = (p.y - p.py) * keep;
      p.px = p.x; p.py = p.y; p.x += vx; p.y += vy;
    }
    n[0].x = n[0].px = c.x; n[0].y = n[0].py = c.y;
    if (h) { const at = this.hand(h); n[last].x = n[last].px = at.x; n[last].y = n[last].py = at.y; }
    for (let it = 0; it < 12; it++) {
      let off = 0;
      for (let j = 1; j < NODES; j++) {
        const i = it & 1 ? NODES - j : j, a = n[i - 1], b = n[i], dx = b.x - a.x, dy = b.y - a.y, L = hyp(dx, dy) || 1e-6;
        const wa = i === 1 ? 0 : 1, wb = i === last && h ? 0 : 1, w = wa + wb;
        if (!w || L < seg) continue; // rope pulls, it never pushes
        if (L - seg > off) off = L - seg;
        const k = (L - seg) / L / w;
        a.x += dx * k * wa; a.y += dy * k * wa; b.x -= dx * k * wb; b.y -= dy * k * wb;
      }
      if (it % 3 === 2) for (const o of near) this.around(o);
      else if (it > 2 && off < seg * 0.003) break; // lying quietly
    }
    for (let i = 1; i < end; i++) n[i].y = clamp(n[i].y, 0.05, RAIL);
    // What it leans on, it leans on with the whole weight of dog and walker.
    this.wound = 0;
    this.touched = [];
    if (!tight) return;
    for (const o of near) {
      let fx = 0, fy = 0, hits = 0, at = 0;
      for (let i = 1; i < last; i++) {
        const p = n[i];
        if (hyp(p.x - o.x, p.y - o.y) > o.r + 0.055) continue;
        const a = n[i - 1], b = n[i + 1], la = hyp(a.x - p.x, a.y - p.y) || 1, lb = hyp(b.x - p.x, b.y - p.y) || 1;
        fx += ((a.x - p.x) / la + (b.x - p.x) / lb) * this.T;
        fy += ((a.y - p.y) / la + (b.y - p.y) / lb) * this.T;
        hits++; at = i;
      }
      if (hits) { this.touched.push(o); this.press(o, fx, fy, hits, at, dt); }
    }
  }
  around(o) {
    const n = this.rope, r = o.r + 0.03, last = NODES - 1, free = this.holder ? last : NODES;
    for (let i = 1; i < NODES; i++) {
      const p = n[i], q = n[i - 1], dx = p.x - o.x, dy = p.y - o.y, d = hyp(dx, dy) || 1e-4;
      if (d < r && i < free) { p.x = o.x + (dx / d) * r; p.y = o.y + (dy / d) * r; }
      // the stretch between two knots mustn't slip through a thin post either
      const mx = (p.x + q.x) / 2 - o.x, my = (p.y + q.y) / 2 - o.y, m = hyp(mx, my);
      if (m < r * 0.92 && m > 1e-4) {
        const k = (r * 0.92 - m) / m;
        if (i > 1) { q.x += mx * k; q.y += my * k; }
        if (i < last) { p.x += mx * k; p.y += my * k; }
      }
    }
  }
  press(o, fx, fy, hits, at, dt) {
    const f = hyp(fx, fy);
    if (o.role && f > 45) return this.trip(o, Math.sign(fx) || 1);
    if (!o.m) { this.wound = Math.max(this.wound, hits); return; }
    o.vx += (fx / o.m) * dt; o.vy += (fy / o.m) * dt;
    if (o.kind === 'table') { if (o.cloth && f > 70) this.whip(o); if (f > 210 && !o.down) this.topple(o); } else if (LIGHT.has(o.kind) && f > 34 && this.caught.length < 4) this.hook(o, at);
  }
  hook(o, at) {
    o.hook = at;
    this.caught.push(o);
    if (o.id !== 9999) this.note('dragged');
    this.emit('caught', { kind: o.kind, x: o.x, y: o.y });
  }
  unhook(o) { delete o.hook; o.free = this.t + 1.5; this.caught = this.caught.filter((c) => c !== o); }
  // Off comes the tablecloth. Now and then nothing falls over.
  whip(t) {
    t.cloth = false;
    const trick = this.rnd() < 0.22;
    this.note(trick ? 'trick' : 'cloth');
    if (!trick) { t.food = false; t.bare = true; if (t.cake) t.cake--; }
    this.emit(trick ? 'trick' : 'crash', { x: t.x, y: t.y });
    this.emit('cloth', { x: t.x, y: t.y });
    this.dog.worn.back = 'cloth';
    this.stare(t.x, 6);
  }
  topple(t) { t.down = true; t.food = false; t.bare = true; this.emit('crash', { x: t.x, y: t.y }); this.stare(t.x, 6); }
  stare(x, r) { for (const p of this.people) if (p.state === 'ok' && Math.abs(p.x - x) < r) { p.gasp = this.t + 1.6; p.face = Math.sign(x - p.x) || 1; } }

  // ---------- people ----------
  fall(p, secs) { p.state = 'down'; p.t = secs; p.slide = false; }
  trip(p, side = 1) {
    if (p.state !== 'ok') return;
    p.free = this.t + 3;
    if (['lady', 'bride', 'vicar', 'ladder'].includes(p.role)) {
      p.state = 'twirl'; p.t = 1.5;
      this.emit('twirl', { x: p.x, y: p.y, role: p.role });
    } else {
      this.fall(p, 1.8);
      p.vx += side * 1.5; p.side = side;
      this.emit('fall', { x: p.x, y: p.y, role: p.role });
    }
    if (p.role === 'waiter') { this.note('waiter'); p.tray = false; this.emit('crash', { x: p.x, y: p.y }); }
    if (p.hat) { p.hat = false; this.emit('hatoff', { x: p.x, y: p.y }); }
    this.stare(p.x, 5);
  }
  crowd(dt) {
    // both of them inside the loop is the whole joke
    const bride = this.bride ??= this.people.find((p) => p.spouse);
    if (!this.tally.tied && this.phase === 'walk') {
      if (this.touched.includes(bride)) bride.held = this.t;
      if (this.touched.includes(bride.spouse)) bride.spouse.held = this.t;
      if (this.t - (bride.held ?? -9) < 0.8 && this.t - (bride.spouse.held ?? -9) < 0.8) { this.note('tied'); this.tiedAt = this.t; this.emit('tied', { x: bride.x, y: bride.y }); }
    }
    for (const p of this.people) {
      if (Math.abs(p.x - this.me.x) > 18 && p.role !== 'ladder') continue;
      if (p.state !== 'ok' && (p.t -= dt) <= 0) { if (p.state === 'down') p.cross = this.t + 2.6; p.state = 'ok'; }
      let wx = 0, wy = 0;
      if (p.state === 'ok' && !(p.cross > this.t) && !(p.gasp > this.t) && !(p.stopped > this.t)) {
        const to = (x, y, speed) => { const dx = x - p.x, dy = y - p.y, L = hyp(dx, dy); if (L < 0.14) return true; wx = (dx / L) * speed; wy = (dy / L) * speed; };
        if (p.path) {
          if (!(p.pause > this.t) && to(...p.path[p.leg || 0], 1.3)) { p.leg = ((p.leg || 0) + 1) % p.path.length; p.pause = this.t + 0.9; }
        } else if (p.stroll) {
          wx = p.stroll; wy = clamp(p.homeY - p.y, -0.4, 0.4);
          if (p.role !== 'ladder' && Math.abs(p.x - p.homeX) > 7) { p.homeX = p.x; p.stroll *= -1; }
        } else to(p.homeX, p.homeY, 0.8);
      }
      const k = Math.min(1, (p.state === 'down' ? 3 : 8) * dt);
      p.vx += (wx - p.vx) * k; p.vy += (wy - p.vy) * k;
      p.x += p.vx * dt; p.y = clamp(p.y + p.vy * dt, 0.35, RAIL - 0.3);
      p.walk += hyp(p.vx, p.vy) * dt;
      if (Math.abs(wx) > 0.2) p.face = Math.sign(wx);
    }
  }
  // Whoever holds the other end decides where a long ladder points.
  ladder() {
    const m = this.man ??= this.people.find((p) => p.role === 'ladder'), d = this.dog;
    if (!m.stroll && this.me.x > m.x - 15) m.stroll = -0.8;
    if (d.state === 'do' && d.act.habit === 'ladder' && d.act.lvl) { m.spin = 1; m.a = Math.atan2(d.y - m.y, d.x - m.x); m.stopped = this.t + 1.2; } else if (m.state === 'twirl' || m.spin > 0) {
      m.spin = m.state === 'twirl' ? 1 : Math.max(0, m.spin - STEP / 1.4);
      m.a += STEP * 3.2 * Math.max(0.2, m.spin); m.stopped = this.t + 0.4;
    } else m.a += (Math.round(m.a / Math.PI) * Math.PI - m.a) * STEP * 3;
    if (!(m.spin > 0)) return;
    const ux = Math.cos(m.a), uy = Math.sin(m.a), hit = (p) => {
      const dx = p.x - m.x, dy = p.y - m.y, along = Math.abs(dx * ux + dy * uy);
      return p.state === 'ok' && !(p.free > this.t) && along > 0.5 && along < m.len / 2 && Math.abs(dx * uy - dy * ux) < 0.25;
    };
    for (const p of this.people) if (p !== m && hit(p)) { this.emit('whack', { x: p.x, y: p.y }); this.trip(p, 1); this.whacked = this.t; }
    const me = this.me;
    if (hit(me)) { me.free = this.t + 2.5; this.fall(me, 0.9); this.emit('whack', { x: me.x, y: me.y, me: true }); this.whacked = this.t; }
  }
  walkers(dt) {
    const T = this.T, me = this.me, d = this.dog;
    for (const p of [me, this.from, this.next]) {
      let wx = 0, wy = 0, most = 60;
      const to = (x, y, speed) => { const dx = x - p.x, dy = y - p.y, L = hyp(dx, dy) || 1; wx = (dx / L) * speed; wy = (dy / L) * speed; most = 400; };
      if (p.state !== 'ok') { p.t -= dt; most = 95; if (p.t <= 0 && T < 260) { p.state = 'ok'; p.free = this.t + 1.2; } } else if (p === me && this.phase === 'walk') {
        const s = Math.min(1, hyp(this.input.x, this.input.y)), top = this.holder ? 3.1 : 4.7;
        if (s > 0.06) { wx = this.input.x * top; wy = this.input.y * top; most = 90 + 250 * s; }
      } else if (p === this.next && this.phase === 'off') { wx = 2.3; wy = (4.9 - p.y) * 0.5; most = 330; } else if (p === this.next && this.phase === 'late') to(d.x, d.y, 4.6);
      else if (p === this.from && this.phase === 'walk') { wx = -1.2; most = 200; }
      let ax = (wx - p.vx) * 9, ay = (wy - p.vy) * 9;
      const a = hyp(ax, ay), cap = most / p.m, held = p === this.holder;
      if (a > cap) { ax *= cap / a; ay *= cap / a; }
      if (held && T) { ax += (this.dirHand.x * T) / p.m; ay += (this.dirHand.y * T) / p.m; }
      p.vx += ax * dt; p.vy += ay * dt;
      p.x = clamp(p.x + p.vx * dt, -12, GOAL + 40); p.y = clamp(p.y + p.vy * dt, 0.45, RAIL - 0.25);
      const v = hyp(p.vx, p.vy), trying = hyp(wx, wy) > 0.3;
      p.walk += (trying ? v : v * 0.25) * dt;
      const look = held && T > 60 ? this.dirHand.x : trying ? wx : p === me && this.phase !== 'walk' ? d.x - p.x : 0;
      if (Math.abs(look) > 0.25) p.face = Math.sign(look);
      p.lean += ((held ? clamp((-this.dirHand.x * T) / 420, -0.7, 0.7) : 0) - p.lean) * Math.min(1, dt * 9);
      if (held && p === me && this.phase === 'walk' && p.state === 'ok') {
        p.yank = v > 3.7 && T > 150 && p.vx * wx + p.vy * wy <= 0 ? (p.yank || 0) + dt : 0;
        if (p.yank > 0.3 && !(p.free > this.t)) { this.fall(p, 1.1); p.slide = true; this.note('belly'); this.emit('slide', { x: p.x, y: p.y }); }
      }
    }
    if (this.phase !== 'walk') return;
    if (this.holder === me) {
      const hard = clamp((T - 300) / 240, 0, 1) * 0.9 + (d.state === 'sit' && T > 230 ? 0.36 : 0);
      this.grip = clamp(this.grip + (hard ? -hard : 0.5) * dt, 0, 1);
      if (this.grip <= 0) this.letGo(true);
    } else if (this.t - this.looseAt > 0.8 && me.state === 'ok') {
      const e = this.rope[NODES - 1];
      if (hyp(me.x - e.x, me.y - e.y) < 0.65 || (!d.hidden && hyp(me.x - d.x, me.y - d.y) < 0.85)) { this.holder = me; this.grip = 1; this.emit('grabbed'); }
    }
  }

  // ---------- Gerald ----------
  appeal(l) {
    const d = this.dog, lvl = this.lv[l.habit], at = l.at, dx = at.x - d.x, dist = hyp(dx, at.y - d.y);
    if (l.fear || l.left <= 0 || l.bored > this.t || this.t < d.quiet || dx < -2.2 || at.x > GOAL - 5) return 0;
    const range = RANGE[lvl] + (l.habit === 'pigeon' && at.hops === 0 && at.x < 12 ? 5 : 0); // everyone gets the first pigeon
    if (dist > range || (l.habit === 'hat' && !at.hat) || (at.state && at.state !== 'ok')) return 0;
    return KEEN[lvl] * (1 - (0.5 * dist) / range) * (1 - 0.07 * this.lv.heel) * (l.habit === 'post' ? 0.72 : 1) * (this.loose ? 1.2 : 1);
  }
  think(dt) {
    const d = this.dog, me = this.me, T = this.T, u = this.dirDog, lv = this.lv;
    d.st += dt;
    d.happy = Math.max(0, d.happy - dt);
    d.wag = d.happy > 0 ? 1 : d.wag * (1 - dt);
    d.shake = Math.max(0, d.shake - dt);
    if (d.shakeAt && this.t > d.shakeAt && d.state !== 'do') {
      d.shakeAt = 0; d.shake = 0.9; d.wet *= 0.7;
      this.emit('shake');
      for (const p of this.people) if (hyp(p.x - d.x, p.y - d.y) < 1.7) p.gasp = this.t + 1.2;
    }
    let vx = 0, vy = 0, most = 230; // where he'd like to be going, and how hard he means it
    const head = (x, y, speed) => { const dx = x - d.x, dy = y - d.y, L = hyp(dx, dy) || 1, s = Math.min(speed, L * 4); vx = (dx / L) * s; vy = (dy / L) * s; return L; };
    const face = (x, y, k) => { d.h = turnTo(d.h, Math.atan2(y - d.y, x - d.x), Math.min(1, dt * k)); };

    if (this.phase !== 'walk') {
      if (this.phase === 'arrive') {
        d.pose = null;
        if (head(me.x - 0.75, me.y + 0.35, 2.6 + Math.min(4.2, this.familiar * 0.55)) < 0.4) {
          this.phase = 'meet'; this.holder = me; d.state = 'idle'; d.happy = 3;
          if (this.familiar >= 3) this.fall(me, 1);
          this.emit('met');
        }
        most = 480;
      } else if (this.phase === 'off') {
        const p = this.next;
        d.pose = null; d.wag = 1;
        head(p.x + 2.2, p.y + 0.7 + Math.sin(this.t * 1.3) * 0.7, 3); most = 260;
      } else {
        const p = this.phase === 'wait' ? this.from : this.phase === 'meet' ? me : this.next;
        d.wag = 1; d.pose = 'sit';
        face(p.x, p.y + 0.9, 4);
        if (hyp(p.x - d.x, p.y - d.y) < 0.8) head(d.x * 2 - p.x, d.y + 0.4, 1);
      }
      d.want = { vx, vy, most };
      return;
    }

    // Being pulled about: a tug wears down whatever he wanted, a long hard pull offends him.
    const m = d.meant || { x: 1, y: 0 }, along = (m.x * u.x + m.y * u.y) / (hyp(m.x, m.y) || 1), against = T > 40 && along < 0.25 ? T / 330 : 0;
    if (d.state !== 'sit' && d.state !== 'in') {
      const pulling = hyp(this.input.x, this.input.y) > 0.22;
      d.haul += (T - d.haul) * dt * 1.5;
      const towed = pulling && d.haul > 45 && hyp(d.vx, d.vy) > 2.35 ? 0.24 + d.haul / 900 : 0; // he won't be hurried either
      d.strain = clamp(d.strain + (against > 0.42 && along < -0.1 && pulling ? (against - 0.3) * 0.95 : towed || -0.55) * dt, 0, 2);
      if (this.holder && d.strain > [1.2, 1.1, 0.95, 0.8, 0.65][lv.sit]) this.sit();
    }
    if ((d.state === 'want' || d.state === 'do') && against) { d.will -= Math.min(1.3, against) * 1.05 * dt; if (d.will <= 0) this.giveUp(); }
    // Umbrellas come first.
    if (!['sit', 'flee', 'in'].includes(d.state)) for (const l of this.lures) {
      if (!l.fear || l.bored > this.t || hyp(l.at.x - d.x, l.at.y - d.y) > [0.8, 1.6, 2.4, 3.1, 3.8][lv.umbrella]) continue;
      l.bored = this.t + 16;
      Object.assign(d, { state: 'flee', st: 0, scare: l.at, act: null, lure: null, fleeFor: [0.5, 1, 1.5, 2, 2.6][lv.umbrella] });
      this.note('hid');
      this.emit('scared');
      break;
    }

    if (d.state === 'trot') {
      d.pose = null;
      if (!(this.loose && d.wait > 0)) {
        let best = 0.3, pick = null;
        for (const l of this.lures) { const v = this.appeal(l); if (v > best) { best = v; pick = l; } }
        if (pick) { Object.assign(d, { state: 'want', st: 0, lure: pick, will: 0.45 + 0.42 * lv[pick.habit] }); this.emit('notice', { habit: pick.habit }); }
      }
      const pace = (2 + 0.13 * lv.heel) * (d.fond ? 1.08 : 1);
      if (this.loose) {
        const gap = hyp(d.x - me.x, d.y - me.y);
        if (d.wait > 0) { d.wait -= dt; d.pose = 'bow'; face(me.x, me.y, 6); if (gap < 2.1) d.wait = 0; } else if (d.x > GOAL - 3) head(this.next.x - 0.9, this.next.y + 0.5, 3);
        else if (gap > 6.5) { d.wait = 3.2; this.emit('bark'); } else { vx = 3.6; vy = Math.sin(this.t * 1.7) * 1.6; most = 330; }
      } else if (d.x > GOAL - 7) head(this.next.x - 0.9, this.next.y + 0.5, 2.6);
      else {
        const a = 0.42 * Math.sin(this.t * 0.6 + 1) + (5.2 - d.y) * 0.13;
        vx = Math.cos(a) * pace; vy = Math.sin(a) * pace;
        for (const t of this.things) {
          const dx = t.x - d.x, dy = t.y - d.y;
          if ((!t.m || t.m > 9) && dx > 0 && dx < 1.7 && Math.abs(dy) < t.r + 0.55) vy += (dy > 0 ? -1 : 1) * (1.7 - dx) * 1.5;
        }
      }
      d.meant = { x: vx, y: vy };
      if (T > 20) { const give = (d.quiet > this.t ? 2.6 : 1.7) * (T / 200); vx += u.x * give; vy += u.y * give; }
      // wound round a post and going nowhere: he follows the leash back
      d.stuck = this.wound && T > 110 && hyp(d.vx, d.vy) < 0.5 ? d.stuck + dt : 0;
      if (d.stuck > 1.6) Object.assign(d, { state: 'back', st: 0, stuck: 0 });
    } else if (d.state === 'back') {
      d.pose = null;
      const n = this.rope[4];
      head(n.x, n.y, 2); vx *= 3; vy *= 3;
      if (d.st > 1.5 || !this.wound) d.state = 'trot';
    } else if (d.state === 'want') {
      const l = d.lure, at = l.at, act = ACTS[l.habit], lvl = lv[l.habit], reach = l.reach + (act.ring && lvl ? act.ring * 0.5 : 0);
      const lead = at.vx ? Math.min(1, hyp(at.x - d.x, at.y - d.y) / 4) : 0;
      d.pose = null; most = 280 + 38 * lvl;
      const L = head(at.x + (at.vx || 0) * lead, at.y + (at.vy || 0) * lead, SPEED[lvl] * (this.loose ? 1.15 : 1));
      if (l.habit === 'hat' && !at.hat) this.giveUp(3);
      else if (L < (l.habit === 'pigeon' ? 1.7 : reach)) {
        Object.assign(d, { state: 'do', st: 0, act: { habit: l.habit, lvl, pose: act.pose(lvl), dur: act.dur[lvl], fired: false } });
        d.will += 0.25;
        this.emit('do', { habit: l.habit, pose: d.act.pose });
      } else if (d.st > 7) this.giveUp(6);
    } else if (d.state === 'do') {
      const a = d.act, l = d.lure, at = l.at, spec = ACTS[a.habit];
      d.pose = a.pose; most = 330 + 30 * a.lvl;
      if (spec.ring && a.lvl) {
        const helping = a.habit === 'ladder', turn = Math.atan2(d.y - at.y, d.x - at.x) + 0.8;
        head(at.x + Math.cos(turn) * spec.ring, at.y + Math.sin(turn) * spec.ring, helping ? 3.9 : 2.7); vx *= 1.4; vy *= 1.4;
      } else if (a.habit === 'pigeon') { vx = Math.cos(d.h) * 2; vy = Math.sin(d.h) * 2; } else {
        head(at.x, at.y + (a.habit === 'cafe' ? 0.75 : 0), 1.1);
        if (hyp(at.x - d.x, at.y - d.y) < l.reach * 0.8) vx = vy = 0;
        if (a.pose !== 'roll') face(at.x, at.y - 0.25, 7);
      }
      const every = (hz) => Math.floor(d.st * hz) !== Math.floor((d.st - dt) * hz);
      if (a.pose === 'dig' && every(7)) this.emit('soil');
      if (a.pose === 'roll' && every(5)) this.emit('splash', { big: false });
      if (!a.fired && d.st > a.dur * spec.fire) { a.fired = true; this.happen(a.habit, a.lvl, l); }
      if (d.state === 'do' && d.st > a.dur) {
        l.left = a.lvl ? l.left - 1 : 0;
        l.bored = this.t + 2.5;
        this.done(a.habit, 0.9 + this.rnd());
      }
    } else if (d.state === 'in') {
      d.hidden = true; d.pose = null;
      if (d.st > 1.5) {
        const l = d.lure;
        d.hidden = false; d.h = Math.PI / 2; d.y = 0.7;
        l.at.house.ajar = 0.6; l.left = 0;
        this.dress(l.gift);
        this.emit('out', { x: l.at.x, y: 0.6 });
        this.done('door', 1);
      }
    } else if (d.state === 'flee') { // behind you, usually the long way round
      const s = d.scare, dx = me.x - s.x, dy = me.y - s.y, L = hyp(dx, dy) || 1;
      d.pose = 'cower'; most = 470;
      if (head(me.x + (dx / L) * 0.75, me.y + (dy / L) * 0.75, 4.2) < 0.35) { vx = vy = 0; face(s.x, s.y, 6); }
      if (d.st > d.fleeFor) this.done('umbrella', 1);
    } else if (d.state === 'sit') {
      d.pose = d.asleep ? 'sleep' : 'sit'; most = 1500;
      if (d.asleep) { if (d.st > 4.2) { d.asleep = false; d.ease = 9; } } else d.ease = T < 60 ? d.ease + dt : Math.max(0, d.ease - dt);
      if (d.ease > 0.75 + 0.3 * lv.sit || d.st > 9) this.rise();
    }
    if (d.state !== 'trot') d.meant = { x: vx, y: vy };
    d.want = { vx, vy, most };
  }
  done(habit, quiet) { Object.assign(this.dog, { state: 'trot', act: null, lure: null, last: habit, lastAt: this.t, quiet: this.t + quiet }); }
  sit() {
    const d = this.dog;
    Object.assign(d, { state: 'sit', st: 0, act: null, lure: null, ease: 0, asleep: this.rnd() < 0.07 + 0.07 * this.lv.sit });
    this.note('sat');
    if (d.asleep) this.note('slept');
    this.emit('sat', { asleep: d.asleep });
  }
  rise() { Object.assign(this.dog, { strain: 0, asleep: false }); this.done('sit', 1.6); this.emit('rise'); }
  giveUp(bored = 11) {
    const d = this.dog;
    if (d.lure) d.lure.bored = this.t + bored;
    Object.assign(d, { state: 'trot', act: null, lure: null, quiet: this.t + 1.7, strain: d.strain * 0.5 });
    this.emit('fine');
  }
  // Puts something in his mouth, or failing that, on him.
  dress(item) {
    const d = this.dog;
    if (!d.mouth) d.mouth = item;
    else if (!d.worn.head) d.worn.head = 'lampshade';
    else if (!d.worn.back) d.worn.back = 'cardigan';
    else d.mouth = item;
  }
  // The moment it all goes wrong.
  happen(habit, lvl, l) {
    const d = this.dog, at = l.at;
    if (habit === 'pigeon') {
      this.flush(at, true);
      this.note('pigeons');
      if (lvl >= 3 && !d.worn.head && at.birds.length > 1 && this.rnd() < 0.6) { at.birds.pop(); d.worn.head = 'pigeon'; this.note('passenger'); this.emit('passenger'); }
      return;
    }
    if (habit === 'lady') {
      this.note('friends');
      at.fond = this.t + 4;
      this.emit('friend', { x: at.x, y: at.y });
      if (lvl >= 3) { at.state = 'twirl'; at.t = 1.2; }
      return;
    }
    if (habit === 'post') { this.note('posts'); if (lvl) this.emit('leg'); return; }
    if (habit === 'door') {
      if (lvl < 2) { this.note('scratched'); this.emit('knock'); return; }
      at.house.ajar = 1;
      this.note('visit');
      Object.assign(d, { state: 'in', st: 0, act: null });
      this.emit('in');
      return;
    }
    if (habit === 'puddle') {
      d.wet = Math.min(1, d.wet + 0.25 + 0.25 * lvl);
      if (lvl >= 2) d.mud = Math.min(1, d.mud + 0.35);
      this.note(lvl >= 2 ? 'rolled' : 'splashed');
      d.shakeAt = this.t + 2.4 + lvl * 0.5;
      this.emit('splash', { big: true });
      this.stare(d.x, 2.4);
      return;
    }
    if (!lvl) { if (habit === 'ladder') this.emit('bark'); return; } // for now he only looks
    if (habit === 'sausage') {
      const n = Math.min(at.stall.sausages, [0, 1, 4, 8, 8][lvl]), b = this.people.find((p) => p.role === 'butcher');
      if (!n) return;
      at.stall.sausages -= n;
      this.note('sausages', n);
      if (n > 1) { if (d.mouth) d.worn.neck = 'sausages'; else d.mouth = 'sausages'; }
      b.cross = this.t + 5;
      this.emit('munch', { n });
    } else if (habit === 'cafe') {
      if (at.down) return;
      if (at.food) { d.mouth ||= 'baguette'; this.note('baguette'); this.emit('munch', { n: 1 }); }
      at.food = false;
      if (lvl >= 2 && at.cloth) this.whip(at);
    } else if (habit === 'hat') {
      if (!at.hat) return;
      at.hat = false; at.cross = this.t + 3; at.face = Math.sign(d.x - at.x) || 1;
      if ((d.worn.head && d.mouth) || (lvl >= 2 && this.rnd() < 0.4)) { this.note('ateHat'); this.emit('munch', { n: 3 }); return; }
      if (d.worn.head) d.mouth = 'hat'; else d.worn.head = 'hat';
      this.note('tookHat');
      this.emit('hatoff', { x: at.x, y: at.y, taken: true });
    } else if (habit === 'flower') {
      at.dug = Math.min(1, at.dug + 0.35 + 0.2 * lvl);
      this.note('dug');
      if (lvl >= 2 && !d.mouth) { d.mouth = this.rnd.pick(['bone', 'gnome', 'stick']); this.emit('found'); }
      if (!d.worn.neck && this.rnd() < 0.5) d.worn.neck = 'flowers';
    } else if (habit === 'wedding') {
      if (at.bride.bouquet && lvl !== 2) { at.bride.bouquet = false; if (d.mouth) d.worn.neck = 'flowers'; else d.mouth = 'bouquet'; this.note('bouquet'); this.emit('found'); }
      if (lvl >= 2 && at.table.cake) { at.table.cake--; this.note('cake'); d.mouth ||= 'cake'; this.emit('munch', { n: 3 }); if (lvl >= 3 && !at.table.down) this.topple(at.table); }
      if (lvl >= 3 && !d.worn.head) { d.worn.head = 'veil'; at.bride.bare = true; } else d.worn.neck ||= 'bunting';
      this.stare(d.x, 9);
    } else if (habit === 'ladder') { this.note('ladder'); this.emit('grab'); } else if (habit === 'sing') { this.note('sang'); this.emit('howl', { dur: ACTS.sing.dur[lvl] }); }
  }
  moveDog(dt) {
    const d = this.dog, w = d.want;
    if (d.hidden) { d.vx = d.vy = 0; d.x += (d.lure.at.x - d.x) * dt * 8; d.y += (0.1 - d.y) * dt * 8; return; }
    let ax = (w.vx - d.vx) * 8, ay = (w.vy - d.vy) * 8;
    const a = hyp(ax, ay), cap = w.most / d.m, v0 = hyp(d.vx, d.vy);
    if (a > cap) { ax *= cap / a; ay *= cap / a; }
    if (this.T && d.state !== 'sit') { ax += (this.dirDog.x * this.T) / d.m; ay += (this.dirDog.y * this.T) / d.m; }
    if (this.caught.length && v0 > 0.1) { const f = Math.min((this.caught.reduce((kg, c) => kg + c.m, 0) * 2.6) / d.m, v0 / dt); ax -= (d.vx / v0) * f; ay -= (d.vy / v0) * f; }
    d.vx += ax * dt; d.vy += ay * dt;
    d.x += d.vx * dt; d.y = clamp(d.y + d.vy * dt, 0.4, RAIL - 0.35);
    const v = hyp(d.vx, d.vy), aim = hyp(w.vx, w.vy) > 0.3 ? [w.vx, w.vy, 7] : v > 1 ? [d.vx, d.vy, 3] : null;
    d.stride += v * dt * 1.15;
    if (aim) d.h = turnTo(d.h, Math.atan2(aim[1], aim[0]), Math.min(1, dt * aim[2]));
    for (const z of this.zones) if (z.kind === 'puddle' && v > 1.4 && hyp(z.x - d.x, z.y - d.y) < z.r && !(z.quiet > this.t)) { z.quiet = this.t + 0.45; d.wet = Math.min(1, d.wet + 0.08); this.emit('splash', { big: false }); }
  }

  // ---------- furniture and collisions ----------
  furniture(dt) {
    for (const t of this.things) {
      if (!t.m) continue;
      if (t.hook !== undefined) { // dragged along, somewhere behind him
        const spot = 5 + 3 * this.caught.indexOf(t);
        t.slide = (t.slide || 0) + dt;
        if (t.slide > 0.12) { t.slide = 0; t.hook += Math.sign(spot - t.hook); }
        const p = this.rope[t.hook], dx = t.x - p.x, dy = t.y - p.y, L = hyp(dx, dy), px = t.x, py = t.y;
        if (L > 1.1) { this.unhook(t); continue; }
        if (L > 0.26) { t.x = p.x + (dx / L) * 0.26; t.y = p.y + (dy / L) * 0.26; }
        t.vx = (t.x - px) / dt; t.vy = (t.y - py) / dt;
        const v = Math.min(8, hyp(t.vx, t.vy));
        t.turn += (clamp(t.vx, -8, 8) * 0.8 + Math.sin(this.t * 13 + t.id) * v * 0.5) * dt;
        if (v > 0.8 && this.rnd() < dt * 4) this.emit('scrape', { x: t.x, y: t.y });
        continue;
      }
      const v = hyp(t.vx, t.vy);
      if (v < 0.01) continue;
      const slow = Math.max(0, v - 5 * dt) / v;
      t.vx *= slow; t.vy *= slow; t.x += t.vx * dt; t.y = clamp(t.y + t.vy * dt, 0.3, RAIL - 0.2); t.turn += t.vx * dt * 0.5;
    }
  }
  collide() {
    const d = this.dog, me = this.me, cx = (d.x + me.x) / 2, near = (o) => Math.abs(o.x - cx) < 10;
    if (!(this.t < this.listed)) { this.listed = this.t + 0.1; this.handy = this.things.filter(near); this.bystanders = this.people.filter(near); }
    const things = this.handy, folk = this.bystanders;
    const push = (a, b, share) => { // share: how much of it a takes. Returns how hard they met.
      const dx = a.x - b.x, dy = a.y - b.y, L = hyp(dx, dy) || 1e-4, over = a.r + b.r - L;
      if (over <= 0) return 0;
      const nx = dx / L, ny = dy / L, v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, rest = 1 - share;
      a.x += nx * over * share; a.y += ny * over * share; b.x -= nx * over * rest; b.y -= ny * over * rest;
      if (v < 0) { a.vx -= nx * v * share; a.vy -= ny * v * share; b.vx += nx * v * rest; b.vy += ny * v * rest; }
      return Math.max(0.001, -v);
    };
    const share = (a, b) => (b.m ? b.m / (a.m + b.m) : 1);
    for (const t of things) {
      if (t.hook === undefined) {
        if (!d.hidden && !(d.act?.pose === 'jump' && d.lure?.at === t)) {
          const hit = push(d, t, share(d, t));
          if (hit > 1.2 && t.m) this.emit('bump', { x: t.x, y: t.y });
          if (hit > 2.7 && t.kind === 'table' && !t.down) { if (t.cloth) this.whip(t); this.topple(t); }
        }
        if (push(me, t, share(me, t)) > 2.7 && me.state === 'ok' && (!t.m || t.m > 12) && !(me.free > this.t)) {
          this.fall(me, 1.1);
          this.emit('bonk', { x: t.x, y: t.y });
          if (t.kind === 'table' && !t.down) this.topple(t);
        }
      }
      if (!t.m) continue;
      for (const o of things) if (o !== t && (!o.m || o.id > t.id) && !(o.hook !== undefined && t.hook !== undefined)) push(t, o, share(t, o));
      if (t.hook !== undefined && hyp(t.vx, t.vy) > 1.7) for (const p of folk) if (p.state === 'ok' && !(p.free > this.t) && hyp(p.x - t.x, p.y - t.y) < p.r + t.r) this.trip(p, Math.sign(t.vx) || 1);
    }
    for (const p of folk) {
      if (p.state === 'down') continue;
      if (!d.hidden && d.lure?.at !== p) {
        const v = hyp(d.vx, d.vy);
        if (push(d, p, 0.4) > 2.4 && v > 2.6 && p.state === 'ok' && !(p.free > this.t)) { this.note('bowled'); this.trip(p, Math.sign(d.vx) || 1); }
      }
      push(me, p, 0.5);
    }
    if (!d.hidden && (this.phase === 'walk' || this.phase === 'off')) push(d, me, 0.4);
  }

  // ---------- pigeons ----------
  flush(f, dog) {
    if (f.up > this.t) return;
    f.up = this.t + 1.7;
    f.hops++;
    this.emit('flutter', { x: f.x, y: f.y, n: f.birds.length, dog });
    const gone = f.hops > 3, nx = gone ? f.x + 26 : Math.min(GOAL - 6, f.x + this.rnd.range(7, 11)), ny = this.rnd.range(3.8, 7.4);
    for (const b of f.birds) b.fly = { x: b.x, y: b.y, tx: nx + this.rnd.range(-1, 1), ty: ny + this.rnd.range(-0.7, 0.7), t: -this.rnd() * 0.15, dur: gone ? 3 : 1.5 + this.rnd() * 0.3, high: gone ? 9 : 2.4 + this.rnd() };
    f.x = gone ? 999 : nx; f.y = ny;
  }
  birds(dt) {
    const d = this.dog, me = this.me;
    for (const f of this.flocks) {
      if (this.phase === 'walk' && !(f.up > this.t) && (hyp(f.x - d.x, f.y - d.y) < 1.3 || hyp(f.x - me.x, f.y - me.y) < 1)) this.flush(f, false);
      for (const b of f.birds) {
        b.t += dt;
        if (!b.fly) continue;
        const q = b.fly, k = clamp((q.t += dt) / q.dur, 0, 1), e = k * k * (3 - 2 * k), far = q.high > 5;
        b.x = q.x + (q.tx - q.x) * e; b.y = q.y + (q.ty - q.y) * e; b.z = far ? q.high * k : Math.sin(k * Math.PI) * q.high; b.face = q.tx > q.x ? 1 : -1;
        if (k >= 1) { b.fly = null; b.z = 0; b.gone = far; }
      }
    }
  }

  // ---------- the photograph ----------
  // How ridiculous it all looks this instant. A new record is worth a picture.
  judge() {
    const d = this.dog, me = this.me, down = this.people.filter((p) => p.state !== 'ok' && hyp(p.x - d.x, p.y - d.y) < 4.5), says = [];
    let s = 0;
    const add = (n, line) => { s += n; if (line) says.push([n, line]); };
    if (this.t - (this.tiedAt ?? -9) < 1.2) add(8, 'By the power vested in this leash.');
    if (this.t - (this.whacked ?? -9) < 0.8) add(6, 'Mind the ladder.');
    if (d.act?.habit === 'ladder' && d.act.lvl) add(3, 'He is helping.');
    if (me.state !== 'ok') add(me.slide ? 5 : 3.5, me.slide ? 'Who is walking whom?' : 'One of them is fine.');
    if (down.length) add(Math.min(3, down.length) * 2.2, down.some((p) => p.role === 'waiter') ? 'The soup was for table four.' : down.length > 1 ? 'A quiet walk.' : 'They had only popped out for milk.');
    if (this.caught.length) add(this.caught.length * 1.7, this.caught.length > 2 ? 'He is moving house.' : { chair: 'In case he wants to sit down.', bin: 'He takes the bins out now.', cone: 'Diversion ahead.', board: 'Today’s special.' }[this.caught[0].kind]);
    if (d.worn.back === 'cloth') add(1.4, 'Dressed for lunch.');
    if (d.worn.head) add(1.4, { pigeon: 'They have an understanding.', lampshade: 'Life of the party.', veil: 'Here comes the bride.', hat: 'It suits him better.', cone: 'Caution.' }[d.worn.head]);
    if (d.act?.pose === 'roll') add(2.6, 'He was clean this morning.');
    if (d.act?.pose === 'howl') add(2, 'The high note.');
    if (d.act?.pose === 'jump') add(0.8);
    if (d.state === 'sit') add(this.T > 150 ? 3 : 1.5, 'He is thinking about it.');
    if (d.state === 'flee') add(1.8, 'It was only an umbrella.');
    if (this.loose) add(1.5, 'He will be back. Probably.');
    if (this.wound > 3) add(Math.min(2, this.wound * 0.3), 'It went round the other way.');
    if (s <= this.best + 0.4) return;
    this.best = s;
    says.sort((a, b) => b[0] - a[0]);
    this.emit('moment', { score: s, caption: says[0]?.[1] || 'A lovely walk, considering.' });
  }
}
