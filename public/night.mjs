// One night, 4:00 to 6:00 at a minute a second. Everything follows from the layout and what
// the paw did, tick by tick, so the server can live through the same night from a short tape.
import { Space, box, ball, sincos, G } from './phys.mjs';
import { W, FLOOR, SOLID, SPOTS, ITEMS, SLOTS, LOOSE, GUARD, TILT, topAt, readLayout } from './room.mjs';
import { Visitor, splitGuest, CARRY } from './visitor.mjs';
import { Reader, Writer } from './letters.mjs';
import { SPOOL, SLACK_SET, anchorPos, itemLocal, sameAnchor, ropePoints, ropeLength, updateWrap, solveString } from './yarn.mjs';

export const TICKS = 60, ALARM = 120 * TICKS, TWITCH = 60, GRACE = 12, DECIDE = 168, DONE = 236;
export const REACH = 190, CRASH = 45, STRIKES = 3, SLEEP = 3, HOME = 1556, EYES = { x: 992, y: 548 };
// With two cats in the room, neither is trusted quite as far.
const WARY = 10;
const GUST = 16 * TICKS, GUST_AT = 11 * TICKS, GUST_LONG = 84;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist = (x, y) => Math.sqrt(x * x + y * y);

export class Night {
  constructor(layout) {
    this.layout = layout;
    const [base, guest] = splitGuest(layout);
    this.plan = readLayout(base);
    this.tick = 0;
    this.started = false;
    this.over = null;
    this.events = [];
    this.sleep = SLEEP;
    this.strikes = 0;
    this.stir = 0;
    this.human = { state: 'asleep', t: 0, torch: false };
    this.incident = null;
    this.look = null;
    this.alarm = ALARM;
    this.cat = { x: 880, y: topAt('shelf', 880), spot: 'shelf', face: 1, jump: null, next: null, rest: 999, feathers: 0, wet: 0, stick: 0, blink: 0, pickYarn: false, snagNext: null };
    this.catVx = 0; this.catVy = 0;
    this.paw = { on: false, x: 0, y: 0, tx: 0, ty: 0, grab: null, pat: 0, body: null, held: 0, tug: 0, yarn: false };
    this.dog = { x: HOME, face: -1, state: 'lie', want: null, t: 0, feathers: false, chew: 0, yelp: 0, vx: 0, wander: 0 };
    this.curtain = { x: 318, y: 472, vx: 0, vy: 0, blow: 0 };
    this.string = null;
    this.stringTrail = [];
    this.used = {};
    this.crimes = [];
    this.smashed = [];
    this.perches = {};
    this.mess = [];
    this.alibis = 0;
    this.trails = new Map();
    this.catTrail = [[0, this.cat.x, SPOTS.shelf.z]];
    this.looks = [];
    this.dogTrail = [[0, this.dog.x]];
    this.space = new Space((...a) => this.hit(...a));
    for (const [tag, x, y, w, h, a, soft] of SOLID) this.space.add(h ? box(w, h) : ball(w), { x, y, a, tag, soft, fr: tag === 'shelf' ? 0.55 : 0.5, solid: true });
    for (const [item, on, x] of LOOSE) this.put(item, on, x);
    for (const [slot, s] of Object.entries(SLOTS)) {
      const { item, condition } = this.plan.slots[slot];
      if (condition < 3) this.put(item, s.on, s.x, { slot, condition });
    }
    if (this.plan.spray) this.put('spray', this.plan.spray, GUARD[this.plan.spray], { guard: this.plan.spray });
    this.items = this.space.bodies.filter((b) => b.item);
    // What this cat did, for the day it goes visiting itself. Timed by the seconds nobody was looking.
    this.steps = [];
    this.dark = 0;
    this.pullStep = null;
    this.mine = 0;      // wakings that were this cat's own work
    this.guest = guest ? new Visitor(this, guest) : null;
  }

  put(item, on, x, more = {}) {
    const k = ITEMS[item];
    const a = on === 'shelf' && k.shape.v ? TILT : 0;
    const b = this.space.add(k.shape, { x, y: 0, a, mass: k.mass, fr: k.fr, re: k.re ?? 0.08, drag: k.drag || 0, awake: !!k.awake, item, kind: k, home: { on, x }, condition: 0, quiet: 0, by: '', near: 0, who: '', key: more.slot || (item === 'yarn' ? '' : item === 'book' && x > 630 ? 'book2' : item), ...more });
    b.y = topAt(on, x) - k.shape.bottom - 0.1;
    b.home.y = b.y;
    this.space.pose(b);
    return b;
  }

  say(t, more = {}) { this.events.push({ t, ...more }); }
  note(kind, more) { if (this.steps.length < 90) { const s = { at: this.dark, kind, ...more }; this.steps.push(s); return s; } return null; }
  // A paw was on it: where from, when, and whose.
  touched(b, k, who) { b.by = k.spot; b.near = this.tick; b.who = who; }
  get awakeNow() { return this.human.state === 'look'; }
  gustAt(t = this.tick) { const k = t - GUST_AT; return k < 0 ? -1 : k % GUST < GUST_LONG ? (k % GUST) / GUST_LONG : -1; }
  gustIn() { const k = this.tick - GUST_AT; return k < 0 ? -k : GUST - (k % GUST); }
  shoulder() { return [this.cat.x, this.cat.y - 48]; }
  catMouth() {
    const k = this.cat, spot = SPOTS[k.spot];
    if (k.jump && k.jump.t > 0 && !k.jump.walk) return [k.x + k.face * 42, k.y - 44];
    if (!k.jump && spot.innocent === 'loaf') return [k.x + k.face * 28, k.y - 48];
    if (!k.jump && spot.innocent === 'curl') return [k.x - 24, k.y - 24];
    if (!k.jump && spot.innocent === 'stare') return [k.x, k.y - 74];
    return [k.x + k.face * 14, k.y - 72];
  }
  dogCollar() {
    const d = this.dog;
    if (d.state === 'lie') return [d.x + d.face * 44, FLOOR - 8 - (d.perk ? 12 : 0)];
    if (d.state === 'sniff' || d.state === 'chew') return [d.x + d.face * 54, FLOOR - 16];
    return [d.x + d.face * 50, FLOOR - 44];
  }
  yarnBall() { return this.items.find((b) => b.item === 'yarn' && !b.gone) || null; }
  isYarnAt(x, y, pad = 26) {
    const b = this.yarnBall();
    return !!b && dist(x - b.x, y - b.y) < b.shape.r + pad;
  }
  snagTargetAt(x, y, { reach = REACH, ignore = null, allowFar = false } = {}) {
    const [sx, sy] = this.shoulder();
    let best = null, close = 30;
    for (const b of this.items) {
      if (b.gone || b.item === 'yarn') continue;
      if (ignore?.kind === 'item' && ignore.b === b) continue;
      const nx = clamp(x, b.x0, b.x1), ny = clamp(y, b.y0, b.y1), d = dist(x - nx, y - ny);
      const r = dist(clamp(sx, b.x0, b.x1) - sx, clamp(sy, b.y0, b.y1) - sy);
      if ((allowFar || r < reach) && d < close) {
        const [lx, ly] = itemLocal(b);
        best = { kind: 'item', b, lx, ly };
        close = d;
      }
    }
    if (best) return best;
    if (ignore?.kind !== 'dog') {
      const [cx, cy] = this.dogCollar();
      const hitDog = Math.abs(x - (this.dog.x + this.dog.face * 18)) < 82 && y > FLOOR - 105 && y < FLOOR + 35;
      if (hitDog && (allowFar || dist(cx - sx, cy - sy) < reach + 55)) return { kind: 'dog' };
    }
    if (ignore?.kind !== 'curtain') {
      const hitCurtain = x > 296 && x < 430 && y > 180 && y < 580;
      if (hitCurtain && (allowFar || dist(this.curtain.x - sx, this.curtain.y - sy) < reach + 45)) return { kind: 'curtain' };
    }
    return null;
  }
  takeYarn() {
    this.string = { state: 'carry', pts: [], len: 0, nowLen: 0, slack: SPOOL, taut: false, tension: 0, pulled: false, wasTaut: false };
    this.say('snag', { x: this.cat.x, y: this.cat.y - 60, what: 'yarn' });
  }
  snagFirst(target) {
    const s = { state: 'paying', a: target, b: { kind: 'cat' }, pts: [], len: 0, nowLen: 0, slack: SLACK_SET, taut: false, tension: 0, pulled: false, wasTaut: false, nearTick: this.tick, prevA: null, prevB: null };
    const pts = ropePoints(this, s), d = ropeLength(pts);
    s.len = clamp(d + SLACK_SET, 32, SPOOL);
    s.nowLen = d; s.slack = s.len - d;
    s.prevA = pts[0]; s.prevB = pts[pts.length - 1];
    this.string = s;
    if (target.kind === 'item') this.touched(target.b, this.cat, 'me');
    if (target.kind === 'dog') this.dog.wander = 1;
    this.say('snag', { x: pts[0][0], y: pts[0][1], what: target.kind });
    this.trackString(true);
  }
  snagSecond(target) {
    const s = this.string;
    if (!s || s.state !== 'paying' || sameAnchor(s.a, target)) return false;
    s.b = target;
    s.state = 'linked';
    updateWrap(this, s);
    const pts = ropePoints(this, s), d = ropeLength(pts);
    s.len = clamp(d + SLACK_SET, 32, SPOOL);
    s.nowLen = d; s.slack = s.len - d;
    s.nearTick = this.tick;
    if (target.kind === 'item') this.touched(target.b, this.cat, 'me');
    if (target.kind === 'dog' || s.a.kind === 'dog') this.dog.wander = 1;
    this.say('snag', { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1], what: target.kind, linked: true });
    this.trackString(true);
    return true;
  }
  dropYarn() {
    const s = this.string;
    if (!s) return false;
    if (s.state === 'carry') {
      this.string = null;
      this.say('drop_yarn', { x: this.cat.x, y: this.cat.y - 60 });
      this.trackString(true);
      return true;
    }
    if (s.state === 'paying') {
      const [mx, my] = this.catMouth();
      s.b = { kind: 'dropped', x: mx, y: Math.min(FLOOR - 4, this.cat.y - 4) };
      s.state = 'dropped';
      s.len = Math.max(s.len, (s.nowLen || 0) + 40);
      s.taut = false; s.tension = 0;
      this.say('drop_yarn', { x: mx, y: my });
      this.trackString(true);
      return true;
    }
    return false;
  }
  leapToTarget(target) {
    if (target.kind === 'dog') {
      const tx = clamp(this.dog.x + (this.cat.x < this.dog.x ? -90 : 90), SPOTS.floor.x0, SPOTS.floor.x1);
      return this.go(tx, 'floor');
    }
    if (target.kind === 'curtain') return this.go(295, 'sill');
    if (target.kind === 'item') return this.leap(target.b.x, target.b.y, target.b);
  }
  holdingYarn() { return this.string?.state === 'carry' || this.string?.state === 'paying'; }
  redThreadToMouth() {
    const s = this.string, i = this.incident;
    if (!s || s.state !== 'paying' || s.b.kind !== 'cat' || !i) return false;
    const pts = ropePoints(this, s), nowLen = ropeLength(pts), slack = s.len - nowLen;
    if (slack > 28 && !s.taut) return false;
    if (s.a.kind === 'wreck') return true;
    if (s.a.kind === 'item' && (s.a.b.item === i.item || dist(s.a.b.x - i.x, s.a.b.y - i.y) < 120)) return true;
    return false;
  }
  threadConnects(kind) {
    const s = this.string, i = this.incident;
    if (!s || (s.state !== 'linked' && s.state !== 'dropped') || !i) return false;
    const other = s.a.kind === kind ? s.b : s.b.kind === kind ? s.a : null;
    if (!other) return false;
    if (other.kind === 'wreck') return true;
    if (other.kind === 'item' && (other.b.item === i.item || dist(other.b.x - i.x, other.b.y - i.y) < 140)) return true;
    return false;
  }
  trackString(force = false) {
    const s = this.string;
    if (!s || s.state === 'carry') {
      const last = this.stringTrail[this.stringTrail.length - 1];
      if (last && last[1]) this.stringTrail.push([this.tick, null, false]);
      return;
    }
    if (!force && this.tick % 8 !== 0) return;
    const pts = ropePoints(this, s).map(([x, y]) => [Math.round(x), Math.round(y)]);
    this.stringTrail.push([this.tick, pts, !!s.taut]);
  }
  // The thing nearest a fingertip, if the paw can get to it.
  under(x, y, pad = 24) {
    const [sx, sy] = this.shoulder();
    let best = null, close = pad;
    for (const b of this.items) {
      if (b.gone) continue;
      const nx = clamp(x, b.x0, b.x1), ny = clamp(y, b.y0, b.y1), d = dist(x - nx, y - ny);
      const reach = dist(clamp(sx, b.x0, b.x1) - sx, clamp(sy, b.y0, b.y1) - sy);
      if (reach < REACH && d < close) { best = b; close = d; }
    }
    return best;
  }
  spotAt(x, y) {
    let best = 'floor', low = 1e9;
    for (const [k, s] of Object.entries(SPOTS)) {
      if (k === 'floor') continue;
      const [a, b, c, d] = s.box, off = dist(x - clamp(x, a, c), y - clamp(y, b, d)) + (s.innocent ? 0 : 1);
      if (off < low) { low = off; best = k; }
    }
    return low < (y > FLOOR - 40 ? 8 : 70) || y < FLOOR - 120 ? best : 'floor';
  }

  // ---------- Input: T tap, D paw down, M paw moves, U paw up ----------
  act(kind, x = 0, y = 0) {
    if (this.over) return;
    this.started = true;
    const late = this.look && this.look.t >= DECIDE;
    if (late) { if (kind === 'U') this.letGo(); return; }
    const { cat, paw } = this;
    if (kind === 'T') {
      const onCat = Math.abs(x - cat.x) < 46 && y < cat.y + 14 && y > cat.y - 104;
      if (onCat && this.holdingYarn()) {
        this.dropYarn();
        cat.blink = 32;
        if (this.look && !this.look.blinked) this.look.blinked = true;
        return;
      }
      if (!cat.jump && onCat && !this.under(x, y, 1)) {
        cat.blink = 40;
        this.say('blink');
        if (this.look && !this.look.blinked) this.look.blinked = true;
        return;
      }
      if (!cat.jump && this.holdingYarn()) {
        const yb = this.under(x, y, 24);
        if (yb?.item === 'yarn') { this.touchy(); this.takeYarn(); return; }
        const ignore = this.string.state === 'paying' ? this.string.a : null;
        const target = this.snagTargetAt(x, y, { ignore });
        if (target) {
          this.touchy();
          if (this.string.state === 'carry') this.snagFirst(target);
          else this.snagSecond(target);
          return;
        }
        const farTarget = this.snagTargetAt(x, y, { ignore, allowFar: true });
        if (farTarget && (farTarget.kind === 'dog' || farTarget.kind === 'curtain')) {
          cat.pickYarn = false; cat.snagNext = null;
          this.leapToTarget(farTarget);
          return;
        }
      }
      const b = !cat.jump && this.under(x, y);
      if (b) {
        if (b.item === 'yarn') { this.touchy(); this.takeYarn(); return; }
        return this.pat(b);
      }
      let far = null;
      for (const o of this.items) if (!o.gone && x > o.x0 - 14 && x < o.x1 + 14 && y > o.y0 - 14 && y < o.y1 + 14) far = o;
      cat.pickYarn = far?.item === 'yarn';
      cat.snagNext = null;
      this.leap(x, y, far);
    } else if (kind === 'D') {
      if (cat.jump) return;
      if (this.isYarnAt(x, y, 26)) {
        const yb = this.yarnBall();
        this.touchy();
        Object.assign(paw, { on: true, tx: x, ty: y, x: yb.x, y: yb.y, held: 0, tug: 0, pat: 0, grab: null, yarn: true });
        cat.face = x < cat.x ? -1 : 1;
        return;
      }
      this.touchy();
      Object.assign(paw, { on: true, tx: x, ty: y, held: 0, tug: 0, pat: 0, yarn: false });
      const [sx, sy] = this.shoulder(), b = this.under(x, y);
      cat.face = x < cat.x ? -1 : 1;
      if (b) {
        paw.x = clamp(x, b.x0 + 3, b.x1 - 3); paw.y = clamp(y, b.y0 + 3, b.y1 - 3);
        this.grabWith(cat, paw, b, 'me');
        this.pullStep = b.key ? { s: this.note('pull', { key: b.key, long: 6, dx: 0, dy: 0 }), x: paw.x, y: paw.y, far: 0 } : null;
      } else {
        const d = dist(x - sx, y - sy), k = d > REACH ? REACH / d : 1;
        paw.grab = null;
        paw.x = sx + (x - sx) * k; paw.y = sy + (y - sy) * k;
        paw.body = this.space.add(ball(12), { x: paw.x, y: paw.y, paw: true, fr: 0.5, tag: 'paw' });
      }
    } else if (kind === 'M') {
      if (paw.on) { paw.tx = x; paw.ty = y; this.touchy(); }
    } else if (kind === 'U') {
      if (paw.on && paw.yarn) {
        const yb = this.yarnBall(), tx = paw.tx, ty = paw.ty;
        const target = this.snagTargetAt(tx, ty, { allowFar: true });
        this.letGo();
        if (yb) {
          const [sx, sy] = this.shoulder();
          const nearBall = dist(sx - yb.x, sy - yb.y) < REACH + 60;
          if (target) {
            const [ax, ay] = anchorPos(this, target);
            if (nearBall && dist(sx - ax, sy - ay) < REACH + 170) {
              this.snagFirst(target);
            } else if (nearBall) {
              this.takeYarn();
              cat.snagNext = target;
              this.leapToTarget(target);
            } else {
              cat.pickYarn = true;
              cat.snagNext = target;
              this.leap(yb.x, yb.y, yb);
            }
          } else if (dist(tx - yb.x, ty - yb.y) > 22) {
            if (nearBall) this.takeYarn();
            else { cat.pickYarn = true; cat.snagNext = null; this.leap(yb.x, yb.y, yb); }
          }
        }
        return;
      }
      this.letGo();
    }
  }
  grabWith(k, paw, b, who) {
    const [S, C] = sincos(b.a), dx = paw.x - b.x, dy = paw.y - b.y;
    paw.grab = { b, lx: dx * C + dy * S, ly: dy * C - dx * S };
    this.touched(b, k, who);
    this.space.wake(b);
    this.say('touch', { item: b.item, x: paw.x, y: paw.y, guest: who === 'guest' });
  }
  touchy() {
    this.cat.rest = 0;
    if (this.look && this.look.t > GRACE) this.caught('paw');
  }
  caught(why) { const l = this.look; if (l && !l.red && l.t < DECIDE) { l.red = why; l.t = DECIDE - 1; } }
  letGo() {
    const { paw } = this;
    if (paw.body) this.space.remove(paw.body);
    Object.assign(paw, { on: false, grab: null, body: null, yarn: false });
    this.pullStep = null;
  }
  pat(b) {
    this.touchy();
    this.letGo();
    if (b.key) this.note('pat', { key: b.key });
    this.patWith(this.cat, this.paw, b, 'me');
  }
  patWith(cat, paw, b, who) {
    const way = b.x < cat.x ? -1 : 1;
    cat.face = way;
    Object.assign(paw, { pat: 16, x: b.x - way * b.shape.wide * 0.6, y: (b.y0 * 2 + b.y1) / 3 });
    this.space.wake(b);
    const k = b.shape.v ? 64 / (0.5 + b.mass * 0.28) : 140;
    b.vx += way * k; b.w += way * k * 0.006;
    this.touched(b, cat, who);
    this.say('touch', { item: b.item, x: paw.x, y: paw.y, pat: true, guest: who === 'guest' });
    if (b.kind.feathers) this.pluck(160, cat, paw);
  }
  leap(x, y, near) {
    const { cat } = this;
    let spot = this.spotAt(x, y), tx = x;
    if (near) {
      // Land beside the thing, not in it.
      const mid = (near.y0 + near.y1) / 2;
      spot = this.spotAt(near.x, mid > FLOOR - 120 ? FLOOR + 20 : mid);
      const s = SPOTS[spot], room = (s.x0 + s.x1) / 2;
      tx = near.x + (near.x > room ? -86 : 86);
    }
    if (cat.jump) { cat.next = [tx, spot]; return; }
    this.go(tx, spot);
  }
  go(tx, spot) {
    const { cat } = this, s = SPOTS[spot], x = clamp(tx, s.x0, s.x1), y = s.tilt ? topAt(spot, x) : s.y;
    const d = dist(x - cat.x, y - cat.y);
    if (d < 6) return;
    this.letGo();
    this.touchy();
    this.note('hop', { spot, x: Math.round(x) });
    this.paw.pat = 0;
    const stuck = cat.spot === this.plan.tape ? 16 : 0;
    if (stuck) this.say('sticky', { x: cat.x, y: cat.y });
    const long = spot === cat.spot ? Math.ceil(6 + d / 9) : Math.ceil(10 + d / 26);
    cat.jump = { x0: cat.x, y0: cat.y, x1: x, y1: y, t: -stuck, long, spot, walk: spot === cat.spot, up: 46 + d * 0.13 };
    cat.face = x < cat.x ? -1 : 1;
    this.catTrail.push([this.tick, cat.x, SPOTS[cat.spot].z], [this.tick + stuck + long, x, s.z]);
    if (!cat.jump.walk) this.say('jump', { stuck });
  }
  pluck(n, cat, paw) {
    paw.tug += n;
    if (paw.tug > 300) {
      paw.tug = 0;
      cat.feathers = 1;
      this.say('feathers', { x: paw.x, y: paw.y });
    }
  }

  // ---------- Noise ----------
  noise(loud, x, y, b, did, who = b?.who || '') {
    if (loud < 5) return;
    this.say('noise', { loud, x, y });
    const crash = loud >= CRASH;
    if (this.human.state === 'asleep' || this.human.state === 'settle') {
      if (crash) this.rouse(loud, x, y, b, did, who);
      else {
        this.stir += loud * 0.9;
        this.human.mumble = 50;
        this.say('mumble', { loud });
        if (this.stir >= 100) this.rouse(CRASH, x, y, b, did, who);
      }
    } else if (this.incident && (crash || (loud > 30 && this.human.state === 'twitch'))) {
      const i = this.incident;
      if (crash && this.look && this.look.t > GRACE && this.look.t < DECIDE && b?.near !== this.tick) { i.proof = true; if (who !== 'guest') i.scheme = true; this.say('proof'); }
      if (who === 'me' && loud > 30) i.mine = true;
      i.total += loud;
      if (did && loud > 30 && !i.did.some((d) => d.did === did)) i.did.push({ did, by: who });
      if (loud > i.loud) Object.assign(i, { loud, x, y, who, item: b?.item || i.item, from: b?.home?.on || i.from });
      if (crash && b?.by && who !== 'guest') this.perches[b.by] = (this.perches[b.by] || 0) + 1;
    }
  }
  rouse(loud, x, y, b, did, who = b?.who || '') {
    const alibi = this.cat.rest >= 60 && loud >= CRASH && !!b && who !== 'guest';
    this.incident = { x, y, loud, total: loud, item: b?.item || '', did: did ? [{ did, by: who }] : [], from: b?.home?.on || '', alibi, proof: false, scheme: false, who, mine: who === 'me', tick: this.tick };
    if (b?.by && who !== 'guest') this.perches[b.by] = (this.perches[b.by] || 0) + 1;
    this.human = { ...this.human, state: 'twitch', t: 0 };
    this.stir = 0;
    this.say('twitch', { x, y, alibi, who });
  }
  hit(A, B, v, x, y) {
    for (const [b, o] of [[A, B], [B, A]]) {
      if (!b.item || b.gone) continue;
      if (o.item && o.near > b.near) { b.by = o.by; b.near = o.near; b.who = o.who; }
      if (o.paw) {
        // A swipe from empty air is as good as a pat, seen from another bedroom.
        if (b.key && (b.who !== 'me' || this.tick - b.near > 30)) this.note('pat', { key: b.key });
        this.touched(b, this.cat, 'me');
        continue;
      }
      const k = b.kind, give = 1 - (o.soft || 0), onDog = this.dogBelow(b, v, o);
      if (onDog) return this.yelp(b);
      const onHuman = o.tag === 'human' && v > 260;
      const firm = b.condition === 2 ? 1e9 : (k.tough || 1e9) * (b.condition === 1 ? 0.7 : 1);
      const felt = onHuman ? 0.8 * v : v * give;
      if (felt > firm) { this.smash(b, x, y, onHuman); continue; }
      if (b.quiet > this.tick) continue;
      b.quiet = this.tick + 5;
      const plastic = b.condition === 2 ? 0.85 : 1;
      let loud = v / 900 * Math.sqrt(b.mass) * k.ring * 24 * give * plastic;
      if (onHuman) loud = Math.max(loud, k.ring > 0.2 ? 26 + b.mass * 9 * v / 800 : 6);
      if (k.squeak && v > 200) { loud = Math.max(loud, 16); this.say('squeak'); }
      this.say('knock', { item: b.item, v, loud, x, y, soft: o.soft || 0, on: o.item || o.tag });
      if (loud >= 30 && b.slot && b.who !== 'guest' && !this.smashed.includes(b.slot)) this.smashed.push(b.slot);
      const did = (onHuman ? 'dropped the ' + k.name + ' on the human' : (b.slot ? 'knocked over the ' : 'knocked down the ') + k.name);
      this.noise(loud, x, y, b, did);
      if (o.tag === 'floor' && v > 120) this.tempt(b);
    }
  }
  smash(b, x, y, onHuman) {
    const k = b.kind;
    b.broken = true;
    this.space.remove(b);
    if (this.paw.grab?.b === b) this.letGo();
    if (this.guest?.paw.grab?.b === b) this.guest.letGo();
    if (b.slot && b.who !== 'guest' && !this.smashed.includes(b.slot)) this.smashed.push(b.slot);
    // Shards settle on whatever is underneath.
    let rest = FLOOR;
    for (const [tag, cx, cy, w, h] of SOLID) if (h && tag !== 'wall' && Math.abs(x - cx) <= w / 2 && cy - h / 2 >= y - 26) rest = Math.min(rest, cy - h / 2);
    if (this.string) {
      if (this.string.a?.kind === 'item' && this.string.a.b === b) this.string.a = { kind: 'wreck', x, y: rest - 4, item: b.item, tick: this.tick };
      if (this.string.b?.kind === 'item' && this.string.b.b === b) this.string.b = { kind: 'wreck', x, y: rest - 4, item: b.item, tick: this.tick };
    }
    this.mess.push({ item: b.item, x, y: rest, t: this.tick });
    this.track(b, x, y);
    this.say('smash', { item: b.item, x, y, wet: k.wet });
    if (b.slot === 'lamp') this.human.torch = true;
    if (b.slot === 'clock') { this.alarm = ALARM + 30 * TICKS; this.say('time'); }
    this.noise(k.crash + (onHuman ? 20 : 0), x, y, b, onHuman ? 'dropped the ' + k.name + ' on the human' : 'broke the ' + k.name);
    this.dogHears(x, 1, b);
  }

  // ---------- The dog. He is a good dog. ----------
  dogBelow(b, v, o) { return o.tag === 'floor' && v > 420 && Math.abs(b.x - this.dog.x) < 62 && !this.dog.yelp && b.kind.ring > 0.2; }
  yelp(b) {
    const { dog } = this;
    dog.yelp = 600;
    b.vy *= -0.25;
    this.say('bark', { x: dog.x });
    this.noise(58, dog.x, FLOOR - 50, b, 'dropped the ' + b.kind.name + ' on the dog');
  }
  tempt(b) { this.dogHears(b.x, b.kind.squeak || b.kind.feathers ? 3 : 1, b); }
  dogHears(x, pull, b) {
    const { dog } = this;
    if (dog.want && dog.want.pull > pull) return;
    dog.want = { x: clamp(x + (x < dog.x ? 44 : -44), 110, 1600), at: x, pull, b, wait: 50 };
  }
  walkDog() {
    const { dog } = this;
    if (dog.yelp) dog.yelp--;
    if (this.awakeNow) { if (dog.state !== 'lie') dog.state = 'guilty'; return; }
    const w = dog.want;
    if (w && w.wait > 0) { w.wait--; dog.perk = true; return; }
    dog.perk = false;
    if (w) {
      const d = w.x - dog.x;
      if (Math.abs(d) > 4) { dog.state = 'walk'; dog.face = d < 0 ? -1 : 1; dog.x += clamp(d, -3.1, 3.1); dog.t = 0; return; }
      dog.face = w.at < dog.x ? -1 : 1;
      dog.state = w.pull > 1 ? 'chew' : 'sniff';
      dog.t++;
      if (w.b?.kind.feathers && !w.b.gone && dog.t === 50) { dog.feathers = true; this.say('dogfeathers', { x: dog.x + dog.face * 50, y: FLOOR - 30 }); }
      if (dog.t > (w.pull > 1 ? 1300 : 440)) dog.want = null;
      return;
    }
    const d = HOME - dog.x;
    if (Math.abs(d) > 4) { dog.state = 'walk'; dog.face = d < 0 ? -1 : 1; dog.x += clamp(d, -2, 2); } else {
      dog.state = 'lie'; dog.face = -1;
      const tied = this.string && (this.string.state === 'linked' || this.string.state === 'paying') && (this.string.a.kind === 'dog' || this.string.b.kind === 'dog');
      if (tied && !this.cat.jump) {
        if (++dog.wander >= 220) {
          dog.wander = 0;
          const dest = dog.x > 900 ? 340 : HOME;
          dog.want = { x: dest, at: dest, pull: 1, b: null, wait: 35, stroll: true };
        }
      } else if (!tied) dog.wander = 0;
    }
  }

  // ---------- The verdict, from what sleepy eyes can see ----------
  judge() {
    const i = this.incident, { cat, dog } = this;
    const near = (x, y) => clamp(1 - dist(x - i.x, y - i.y) / 540, 0, 1);
    const other = this.guest?.here ? this.guest : null, guestWhy = [];
    const C = near(cat.x, cat.y - 30), D = near(dog.x, FLOOR - 30), G = other ? near(other.x, other.y - 30) : 0;
    const why = [], dogWhy = ['always looks guilty'];
    // Each waking leaves them a little more alert, and an old house can only take so much blame.
    let d = 20 + 62 * D;
    if (C > D && C > G && C > 0.45) why.push('closest');
    else if (D > C && D > G && D > 0.35) dogWhy.push('closest');
    else if (G > C && G > D && G > 0.45) guestWhy.push('closest');
    // One cat is judged exactly like another.
    const suspect = (k, near, used, strikes, list) => {
      const spot = SPOTS[k.spot];
      let c = 14 + (other ? WARY : 0) + 60 * near + strikes * 4 + (SLEEP - this.sleep) * 7;
      if (k.jump) { c += 46; list.push('moving'); }
      else if (spot.innocent) {
        const again = used[k.spot] || 0;
        c -= [30, 12, 0][Math.min(2, again)];
        if (again > 1) list.push('the ' + spot.name + ' again?');
      } else c += 8;
      if (!k.jump && k.spot === i.from) { c += 20; list.push('right where it stood'); }
      if (k.feathers) { c += 42; list.push('feathers in mouth'); }
      if (k.wet) { c += 14; list.push('wet'); }
      if (this.human.torch) c -= 8;
      return c;
    };
    let c = suspect(cat, C, this.used, this.strikes, why);
    let g = other ? suspect(other, G, other.used, other.strikes, guestWhy) : -99;
    if (this.look?.blinked) c -= 8;
    if (dog.feathers) { d += 42; dogWhy.push('feathers in mouth'); }
    if (this.threadConnects('dog')) { d += 52; dogWhy.push('tangled in red yarn'); }
    if (i.item && this.dog.yelp > 420) { d += 40; dogWhy.push('barked'); }
    let wind = -99;
    const since = this.tick - GUST_AT >= 0 ? (i.tick - GUST_AT) % GUST : 1e9;
    if (since < GUST_LONG + 70) wind = 22 + 50 * clamp(1 - dist(i.x - 260, i.y - 600) / 420, 0, 1);
    if (this.threadConnects('curtain') && since < GUST_LONG + 180) wind = Math.max(wind, 82);
    if (i.proof) { c = -50; why.length = 0; if (other && !other.jump) { g = -50; guestWhy.length = 0; } }
    const sum = { cat: c, dog: d, wind, house: 31 - 9 * (this.used.house || 0), guest: g };
    let who = 'house';
    for (const k of ['wind', 'dog', 'guest', 'cat']) if (sum[k] > sum[who]) who = k;
    if (who === 'cat' && !why.length) why.push('who else?');
    if (who === 'guest' && !guestWhy.length) guestWhy.push('who let that in?');
    return { who, sum, why, dogWhy, guestWhy };
  }

  lookAround() {
    const l = this.look, { cat } = this;
    l.t++;
    if (l.red === 'thread' && l.t === 98) l.t = DECIDE;
    if (l.t <= GRACE || (l.t < DECIDE && !l.red && l.t % 10 === 0)) {
      if (l.t === GRACE && this.redThreadToMouth()) {
        l.red = 'thread';
        l.threadPts = ropePoints(this, this.string);
        this.say('redthread');
        return;
      }
      if (l.t === GRACE && this.guest?.here && (this.guest.paw.on || this.guest.paw.pat > 4)) l.guestRed = true;
      if (l.t === GRACE && (this.paw.on || this.paw.pat > 4)) return this.caught('paw');
      if (l.t <= GRACE) l.seen = this.judge();
      else if (this.incident.proof || l.blinked) {
        const fresh = this.judge();
        if (this.incident.proof || fresh.who !== 'cat') l.seen = fresh;
      }
    }
    if (l.t === DECIDE) {
      const v = l.seen || this.judge();
      if (l.red) {
        v.who = 'cat';
        v.why = [l.red === 'thread' ? 'red thread to mouth' : l.red === 'paw' ? 'paw in the air' : 'moving'];
      } else if (l.guestRed) { v.who = 'guest'; v.guestWhy = ['paw in the air']; }
      l.verdict = v;
      const i = this.incident;
      const at = Math.floor(i.tick / TICKS);
      for (const { did, by } of i.did) if (this.crimes.length < 12) this.crimes.push({ did, blamed: v.who, at, by });
      const { guest } = this;
      const pose = SPOTS[cat.spot].innocent;
      if (pose) this.used[cat.spot] = (this.used[cat.spot] || 0) + 1;
      if (guest?.here && SPOTS[guest.spot].innocent) guest.used[guest.spot] = (guest.used[guest.spot] || 0) + 1;
      if (v.who === 'house') this.used.house = (this.used.house || 0) + 1;
      if (v.who === 'guest') guest.strikes++;
      if (v.who === 'cat') {
        this.strikes = l.red === 'thread' ? STRIKES : this.strikes + 1;
        this.letGo();
      } else {
        const big = i.proof || i.total >= 150;
        l.lost = Math.min(this.sleep, big ? 2 : 1);
        if (i.mine) this.mine++;
        // With company, the last Z only goes to a cat who did some of the work.
        if (guest && !this.mine && l.lost >= this.sleep) { l.lost = this.sleep - 1; l.held = true; }
        this.sleep -= l.lost;
        l.alibi = i.alibi || (i.proof && i.scheme);
        l.framed = v.who === 'guest' && i.who === 'me';
        if (l.alibi) this.alibis++;
      }
      this.looks.push({ on: this.tick - DECIDE, off: this.tick + DONE - DECIDE, x: i.x, y: i.y, item: i.item, who: v.who, did: i.did[0]?.did || '', by: i.who, lost: l.lost || 0 });
      this.say('verdict', { who: v.who, lost: l.lost || 0, alibi: !!l.alibi, held: !!l.held, framed: !!l.framed, by: i.who });
    }
    if (l.t === DECIDE + 34 && l.verdict.who === 'cat' && this.strikes < STRIKES) {
      cat.jump = null; cat.next = null;
      cat.jump = { x0: cat.x, y0: cat.y, x1: 560, y1: 850, t: 0, long: 26, spot: 'floor', walk: false, up: 90 };
      this.catTrail.push([this.tick, cat.x, SPOTS[cat.spot].z], [this.tick + 26, 560, SPOTS.floor.z]);
      this.say('shoo');
    }
    if (l.t === DECIDE + 34 && l.verdict.who === 'guest') {
      const g = this.guest;
      if (g.strikes < STRIKES) { g.shoo(); this.say('shoo', { guest: true }); }
      else if (this.sleep > 0) {
        // Out to the hallway, at arm's length.
        g.letGo(); g.state = 'carried'; g.t = 0; g.jump = null; l.carry = CARRY;
        g.trail.push([this.tick, g.x, SPOTS[g.spot].z], [this.tick + CARRY, 1562, 590]);
        this.say('carried');
      }
    }
    if (l.t >= DONE + (l.carry || 0)) {
      if (this.sleep <= 0) return this.end('breakfast');
      if (this.strikes >= STRIKES) return this.end('hallway');
      this.look = null; this.incident = null;
      cat.wet = 0; this.dog.feathers = false;
      if (this.guest) this.guest.wet = 0;
      this.human = { ...this.human, state: 'settle', t: 0 };
      this.say('lampoff');
    }
  }
  end(how) { this.over = how; this.letGo(); this.say('over', { how }); }

  track(b, x = b.x, y = b.y) {
    let t = this.trails.get(b);
    if (!t) this.trails.set(b, t = [[0, b.home.x, b.home.y]]);
    const last = t[t.length - 1];
    if (dist(last[1] - x, last[2] - y) > 5 || b.broken) t.push([this.tick, Math.round(x), Math.round(y)]);
  }

  // The spray bottle stands guard, and does not ask whose cat it is.
  squirt(k, who) {
    const g = this.plan.spray === k.spot && this.items.find((b) => b.guard);
    if (!g || g.gone || g.home.on !== k.spot || Math.abs(g.y - g.home.y) >= 12) return;
    k.wet = 1;
    this.say('spritz', { x: g.x, y: g.y - 30, to: k.x });
    this.noise(13, g.x, g.y, null, 'argued with the spray bottle', who);
  }

  // ---------- One sixtieth of a second ----------
  step() {
    if (this.over || !this.started) return;
    this.tick++;
    const { cat, paw, human } = this;
    human.t++;
    if (human.mumble) human.mumble--;
    if (cat.blink) cat.blink--;

    const prevCatX = cat.x, prevCatY = cat.y, prevDogX = this.dog.x;
    if (cat.jump) {
      const j = cat.jump;
      cat.rest = 0;
      if (this.look && this.look.t > GRACE && this.look.t < DECIDE && j.t <= 0 && !this.look.red) this.caught('moving');
      if (++j.t > 0) {
        const k = j.t / j.long;
        cat.x = j.x0 + (j.x1 - j.x0) * k;
        cat.y = j.y0 + (j.y1 - j.y0) * k - (j.walk ? 0 : 4 * j.up * k * (1 - k));
        if (j.t >= j.long) {
          cat.x = j.x1; cat.y = j.y1; cat.spot = j.spot; cat.jump = null;
          if (!j.walk) {
            this.say('land', { spot: j.spot });
            this.squirt(cat, 'me');
          }
          if (this.look) { cat.pickYarn = false; cat.snagNext = null; }
          if (cat.pickYarn) {
            cat.pickYarn = false;
            this.takeYarn();
            if (cat.snagNext) {
              const target = cat.snagNext;
              const [ax, ay] = anchorPos(this, target), [sx, sy] = this.shoulder();
              if (dist(sx - ax, sy - ay) < REACH + 170) { cat.snagNext = null; this.snagFirst(target); }
              else this.leapToTarget(target);
            }
          } else if (cat.snagNext) {
            const target = cat.snagNext; cat.snagNext = null;
            if (target.kind !== 'item' || !target.b.gone) this.snagFirst(target);
          } else if (cat.next) { const [tx, spot] = cat.next; cat.next = null; this.go(tx, spot); }
        }
      }
    } else if (!paw.on && !paw.pat) {
      cat.rest++;
      if (cat.rest === 200 && cat.feathers) { cat.feathers = 0; this.say('groom'); }
    }
    if (paw.pat) paw.pat--;
    if (paw.on) { this.movePaw(cat, paw, 'me'); this.notePull(); }
    this.guest?.step();
    if (human.state !== 'look') this.dark++;
    this.walkDog();
    this.catVx = (cat.x - prevCatX) * TICKS; this.catVy = (cat.y - prevCatY) * TICKS;
    this.dog.vx = (this.dog.x - prevDogX) * TICKS;

    const gust = this.gustAt();
    if (gust === 0) this.say('gust');
    const blow = gust >= 0 ? 4 * gust * (1 - gust) : 0;
    const oldCx = this.curtain.x, oldCy = this.curtain.y;
    const targetCx = 318 + blow * 115, targetCy = 472 - blow * 24;
    this.curtain.x += (targetCx - this.curtain.x) * 0.22;
    this.curtain.y += (targetCy - this.curtain.y) * 0.22;
    this.curtain.vx = (this.curtain.x - oldCx) * TICKS;
    this.curtain.vy = (this.curtain.y - oldCy) * TICKS;
    this.curtain.blow = blow;

    const s = this.string;
    if (s && (s.state === 'paying' || s.state === 'linked')) {
      if (updateWrap(this, s)) this.say('wrap', { x: s.pts[0]?.x || cat.x, y: s.pts[0]?.y || cat.y });
      if (s.state === 'paying' && ((cat.jump && !cat.jump.yanked) || paw.grab)) {
        const d = ropeLength(ropePoints(this, s));
        if (d + 16 > s.len && s.len < SPOOL) s.len = Math.min(SPOOL, d + 16);
      }
    }

    if (blow > 0) for (const b of this.items) if (!b.gone && b.asleep && b.x > 262 && b.x < 352 && b.y > 360 && b.y < 500) this.space.wake(b);
    let yankInfo = null;
    const theirs = this.guest?.paw.grab ? this.guest.paw : null;
    const hasJoint = paw.grab || theirs || (s && (s.state === 'paying' || s.state === 'linked'));
    this.space.step((b, h) => {
      if (blow > 0 && b.item && b.x > 262 && b.x < 352 && b.y > 360 && b.y < 500 && b.vx < 150) { b.vx += 1250 * blow * h; b.w += 2.2 * blow * h; }
    }, hasJoint ? (h) => {
      if (paw.grab) this.drag(h, paw);
      if (theirs) this.drag(h, theirs);
      if (s && (s.state === 'paying' || s.state === 'linked')) {
        const r = solveString(this, s, h);
        if (r && r.taut && (!yankInfo || r.tension > yankInfo.tension)) yankInfo = r;
      }
    } : null);

    if (s && (s.state === 'paying' || s.state === 'linked')) {
      if (s.taut && !s.wasTaut && s.tension > 260) this.say('taut', { x: cat.x, y: cat.y - 40 });
      s.wasTaut = s.taut;
      if (s.state === 'paying' && !cat.jump && yankInfo && yankInfo.tension > 650 && yankInfo.stretch > 4) {
        const a = s.a;
        const moving = (a.kind === 'item' && !a.b.gone && a.b.vy > 80) || (a.kind === 'wreck' && this.tick - a.tick <= 5 && yankInfo.stretch > 12) || (a.kind === 'dog' && Math.abs(this.dog.vx) > 30) || (a.kind === 'curtain' && blow > 0.25);
        if (moving) {
          const [ux] = yankInfo.uB;
          const pullX = clamp(cat.x + (ux < 0 ? -1 : 1) * clamp(Math.abs(ux) * 160, 80, 180), 140, W - 140);
          cat.rest = 0; cat.next = null; cat.pickYarn = false; cat.snagNext = null;
          cat.jump = { x0: cat.x, y0: cat.y, x1: pullX, y1: SPOTS.floor.y, t: 0, long: 16, spot: 'floor', walk: false, up: 36, yanked: true };
          this.catTrail.push([this.tick, cat.x, SPOTS[cat.spot].z], [this.tick + 16, pullX, SPOTS.floor.z]);
          this.say('yank', { x: cat.x, y: cat.y - 40 });
        }
      }
      this.trackString();
    }

    for (const b of this.items) {
      if (b.gone || b.asleep) continue;
      if (this.tick % 5 === 0) this.track(b);
      if (b.y > FLOOR + 200 || b.x < 0 || b.x > W) { b.x = clamp(b.x, 60, W - 60); b.y = 300; b.vx = b.vy = 0; }
    }
    if (this.tick % 5 === 0) {
      const d = this.dogTrail[this.dogTrail.length - 1];
      if (Math.abs(d[1] - this.dog.x) > 4) this.dogTrail.push([this.tick, Math.round(this.dog.x)]);
    }

    if (human.state === 'twitch' && human.t >= TWITCH) {
      human.state = 'look'; human.t = 0;
      this.look = { t: 0, seen: null, verdict: null, red: '', blinked: false };
      this.say('lampon', { torch: human.torch });
    } else if (human.state === 'look') this.lookAround();
    else if (human.state === 'settle' && human.t > 70) { human.state = 'asleep'; human.t = 0; }
    if (this.stir > 0) this.stir = Math.max(0, this.stir - 4 / TICKS);
    if (!this.over && this.tick >= this.alarm && human.state !== 'twitch' && human.state !== 'look') this.end('alarm');
  }

  // Remember the furthest this pull got, and how long it took.
  notePull() {
    const p = this.pullStep, { paw } = this;
    if (!p?.s || !paw.grab) return;
    const dx = paw.tx - p.x, dy = paw.ty - p.y, d = dist(dx, dy);
    if (d > p.far) { p.far = d; Object.assign(p.s, { long: clamp(paw.held, 6, 300), dx: Math.round(clamp(dx, -600, 600)), dy: Math.round(clamp(dy, -600, 600)) }); }
  }
  movePaw(cat, paw, who) {
    const s = SPOTS[cat.spot];
    paw.held++;
    cat.rest = 0;
    if (paw.yarn) {
      cat.face = paw.tx < cat.x ? -1 : 1;
      const [sx, sy] = this.shoulder();
      let tx = paw.tx - sx, ty = paw.ty - sy;
      const far = dist(tx, ty);
      if (far > REACH) { tx *= REACH / far; ty *= REACH / far; }
      paw.x += (sx + tx - paw.x) * 0.4; paw.y += (sy + ty - paw.y) * 0.4;
      return;
    }
    if (!cat.jump && Math.abs(paw.tx - cat.x) > 120 && s.x1 > s.x0) {
      const step = clamp(paw.tx - cat.x, -2.2, 2.2), nx = clamp(cat.x + step, s.x0, s.x1);
      cat.x = nx;
      if (s.tilt) cat.y = topAt(cat.spot, nx);
    }
    const sx = cat.x, sy = cat.y - 48;
    let tx = paw.tx - sx, ty = paw.ty - sy;
    const far = dist(tx, ty);
    if (far > REACH) { tx *= REACH / far; ty *= REACH / far; }
    const dx = sx + tx - paw.x, dy = sy + ty - paw.y, d = dist(dx, dy), k = d > 13 ? 13 / d : 1;
    if (paw.body) {
      paw.body.vx = dx * k * 60; paw.body.vy = dy * k * 60;
      paw.x = paw.body.x; paw.y = paw.body.y;
      paw.body.x += dx * k; paw.body.y += dy * k;
      this.space.pose(paw.body);
    }
    paw.x += dx * k; paw.y += dy * k;
    const g = paw.grab;
    if (!g) return;
    if (g.b.gone) { paw.grab = null; return; }
    this.touched(g.b, cat, who);
    this.space.wake(g.b);
    if (g.b.kind.feathers) this.pluck(d * k, cat, paw);
    const [ax, ay] = this.anchor(g);
    if (g.b.kind.prickly && paw.held > 16 && d > 1) {
      // A cactus goes exactly where you hoped it wouldn't.
      const way = dx < 0 ? 1 : -1;
      g.b.vx = way * 150; g.b.vy = -60;
      paw.grab = null;
      this.say('ouch', { x: paw.x, y: paw.y });
    } else if (dist(ax - paw.x, ay - paw.y) > 74 || dist(ax - sx, ay - sy) > REACH + 46) { paw.grab = null; this.say('slip'); }
  }
  anchor(g) { const [S, C] = sincos(g.b.a); return [g.b.x + g.lx * C - g.ly * S, g.b.y + g.lx * S + g.ly * C]; }
  // The paw pulls firmly sideways but a cat cannot lift.
  drag(h, paw) {
    const g = paw.grab;
    if (!g || g.b.gone) return;
    const b = g.b, [ax, ay] = this.anchor(g), rx = ax - b.x, ry = ay - b.y;
    const k = b.im + b.ii * (rx * rx + ry * ry) * 0.5;
    const vx = b.vx - b.w * ry, vy = b.vy + b.w * rx;
    const most = 4200 * h, lift = b.mass * G * 0.6 * h;
    const jx = clamp(((paw.x - ax) * 13 - vx) / k * 0.4, -most, most);
    const jy = clamp(((paw.y - ay) * 13 - vy) / k * 0.4, -lift, lift * 0.4);
    b.vx += jx * b.im; b.vy += jy * b.im;
    b.w += b.ii * (rx * jy - ry * jx);
  }

  result() {
    return {
      over: this.over, ticks: this.tick, sleep: this.sleep, strikes: this.strikes, alibis: this.alibis,
      crimes: this.crimes, smashed: this.smashed, perches: this.perches,
      guest: this.guest && { vid: this.guest.vid, strikes: this.guest.strikes, state: this.guest.state }, mine: this.mine, looks: this.looks,
      vote: this.over === 'breakfast', idea: this.over === 'breakfast' && this.alibis > 0,
    };
  }
}

// ---------- Tapes ----------
// A tape is a list of [tick, kind, x, y] packed into letters: small steps take few of them.
const KINDS = 'TDMU';
export function packTape(tape) {
  const w = new Writer();
  let t = 0, px = 0, py = 0;
  for (const [tick, kind, x, y] of tape) {
    w.num((tick - t) * 4 + KINDS.indexOf(kind)); t = tick;
    if (kind === 'U') continue;
    w.signed(x - px); w.signed(y - py); px = x; py = y;
  }
  return w.out;
}
export function readTape(text) {
  const r = new Reader(text), tape = [];
  let t = 0, x = 0, y = 0;
  while (r.more) {
    const n = r.num(), kind = KINDS[n % 4];
    t += Math.floor(n / 4);
    if (kind !== 'U') { x += r.signed(); y += r.signed(); }
    if (t > ALARM * 2 || x < -500 || x > 2500 || y < -1500 || y > 2500) throw Error('tape out of the room');
    tape.push(kind === 'U' ? [t, kind] : [t, kind, x, y]);
  }
  return tape;
}
// Lives through a night again, yielding now and then so a server can do other things meanwhile.
export function* relive(layout, tape, batch = 400, n = new Night(layout)) {
  n.started = true;
  let at = 0;
  for (let guard = 0; guard < ALARM * 2 && !n.over; guard++) {
    while (at < tape.length && tape[at][0] <= n.tick) { const [, kind, x, y] = tape[at++]; n.act(kind, x, y); }
    n.step();
    n.events.length = 0;
    if (guard % batch === batch - 1) yield n;
  }
  return n;
}
export function replay(layout, tape) {
  const it = relive(layout, tape);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}
