// What the player sees of a night: camera, light, eased poses, sparks, gazes and words.
import { W, FLOOR, H, SPOTS, topAt } from './room.mjs';
import { EYES, GRACE, DECIDE, TWITCH, REACH, STRIKES, SLEEP } from './night.mjs';
import { HOUSE_COAT, HOUSE_NAME, WIGGLE } from './visitor.mjs';
import { EDGE, paintRoom, drawNight, feather, COATS } from './scene.mjs';
import { ink, setLamp, round, oval, shape, line, bitOf } from './things.mjs';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SANS = 'ui-rounded, "Nunito", "Trebuchet MS", sans-serif';
const pick = (list, n) => list[Math.abs(n) % list.length];
const MUMBLES = ['mmf.', 'nnn…', 'five more…', 'zzhh?', 'no, you drive', 'mmh.'];
const SAYS = {
  cat: ['Cat! I SAW that.', 'CAT. Last warning.', 'Out. OUT.'],
  dog: ['Biscuit! Bad dog!', 'Biscuit, no…', 'Oh, Biscuit.'],
  wind: ['That window again.', 'Just the wind.'],
  house: ['…this old house.', 'The pipes. Surely.', 'Hm. Ghosts.'],
  guest: ['You. Whose cat ARE you?', 'YOU again. Not my cat.', 'Right. Out you go.'],
};

const blink0 = (t) => ((t + 2.1) % 5.1 < 0.13 ? 1 : 0);

export class View {
  // visitor: { name, coat } of tonight's other cat.
  constructor(visitor = null) {
    const { name = HOUSE_NAME, coat = HOUSE_COAT } = visitor || {};
    this.other = { name, pose: { pose: 'sit', face: 1, t: 0, look: [0, 0], wide: 0.4, shut: 0, ears: 0, vx: 0, vy: 0, lean: 0, squash: 0, wiggle: 0, coat: COATS[coat] || COATS[0] }, squash: 0, arm: null, tag: 0 };
    this.t = 0; this.light = 0; this.sit = 0; this.eyes = 0; this.gaze = [0, 0]; this.cross = 0; this.mouth = 0;
    this.sparks = []; this.rings = []; this.words = []; this.shake = 0; this.squash = 0; this.drip = 0;
    this.pose = { pose: 'sit', face: 1, t: 0, look: [0, 0], wide: 0.4, shut: 0, ears: 0, vx: 0, vy: 0, lean: 0 };
    this.cam = null; this.pan = 0; this.hover = null; this.near = new Set(); this.fresh = {};
    this.talk = 0; this.lost = []; this.hint = ''; this.hintK = 0; this.size = [0, 0];
  }

  // ---------- Camera ----------
  frame(w, h, n, dt) {
    const wide = Math.min(w / (h < 480 ? 1300 : W), h / (h < 480 ? 790 : 870));
    let s = Math.max(wide, Math.min(w / 660, h / 1050)), x = n.cat.x + this.pan, y = H + 24 - h / s / 2;
    const l = n.look;
    if (l && l.t > 6 && w / s < W - 60) {
      // Keep both the sleepy eyes and what they're looking at in view.
      const [gx] = this.target(n), a = Math.min(EYES.x, gx), b = Math.max(EYES.x, gx);
      s = clamp(w / (b - a + 430), w / W, s); x = (a + b) / 2; y = H + 24 - h / s / 2;
      this.pan = 0;
    } else if (n.human.state === 'twitch') this.pan *= 0.9;
    const half = w / s / 2;
    const fix = (cx, hw) => (hw * 2 > W - 20 ? W / 2 : clamp(cx, hw - 6, W + 6 - hw));
    x = fix(x, half);
    if (h / s < H - 60) y = clamp(n.cat.y - 60, h / s / 2 + 60, H + 24 - h / s / 2);
    if (!this.cam) this.cam = { x, y, s };
    const k = 1 - Math.exp(-dt * (l ? 5 : 4.2));
    this.cam.x += (x - this.cam.x) * k; this.cam.y += (y - this.cam.y) * k; this.cam.s += (s - this.cam.s) * k;
    this.size = [w, h];
    return this.cam;
  }
  toRoom(px, py) { const { x, y, s } = this.cam, [w, h] = this.size; return [(px - w / 2) / s + x, (py - h / 2) / s + y]; }
  toScreen(x, y) { const c = this.cam, [w, h] = this.size; return [(x - c.x) * c.s + w / 2, (y - c.y) * c.s + h / 2]; }

  // ---------- News from the night ----------
  hear(e, n) {
    const word = (text, x, y, more = {}) => this.words.push({ text, x, y, t: 0, long: 1.5, ...more });
    if (e.t === 'twitch' || e.t === 'verdict') this.words = this.words.filter((w) => w.who !== 'human');
    if (e.t === 'smash') {
      this.shake = 1;
      for (let i = 0; i < 26; i++) this.sparks.push({ x: e.x, y: e.y - 6, vx: (Math.random() - 0.5) * 620, vy: -Math.random() * 520 - 60, a: Math.random() * 6, w: (Math.random() - 0.5) * 20, r: 3 + Math.random() * 8, col: Math.random() < 0.3 ? '#ffffff' : bitOf(e.item), kind: e.wet && i % 2 ? 'drop' : 'bit', t: 0, long: 1.1 });
      if (e.y < FLOOR - 120 && e.wet && e.x > 900 && e.x < 1066) this.drip = 9;
    } else if (e.t === 'noise') this.rings.push({ x: e.x, y: e.y, r: 20 + e.loud * 3.4, t: 0 });
    else if (e.t === 'mumble') { if (!this.words.some((w) => w.who === 'human')) word(pick(MUMBLES, n.tick), EYES.x - 10, 560, { who: 'human', soft: true }); }
    else if (e.t === 'verdict') {
      this.talk = 1.4;
      const text = n.look?.red === 'thread' ? 'Red yarn. In your MOUTH. OUT.' : e.who === 'cat' ? SAYS.cat[Math.min(2, n.strikes - 1)] : e.who === 'guest' && n.sleep > 0 ? SAYS.guest[Math.min(2, n.guest.strikes - 1)] : e.lost && n.sleep <= 0 ? 'Fine. FINE. I’m up.' : pick(SAYS[e.who], n.crimes.length);
      word(text, EYES.x - 20, EYES.y - 62, { who: 'human', long: 2.2, loud: true });
      for (let i = 0; i < e.lost; i++) this.lost.push({ i: n.sleep + i, t: -i * 0.25 });
      if (e.alibi && e.who !== 'cat') word('Perfect alibi', n.cat.x, n.cat.y - 150, { long: 2, gold: true });
      if (e.framed && !e.alibi) word('You framed ' + this.other.name, n.cat.x, n.cat.y - 150, { long: 2, gold: true });
      if (e.held) word('The last Z has to be your own work', n.cat.x, n.cat.y - 150, { long: 2.6, gold: true });
    } else if (e.t === 'bark') word('WOOF', e.x - 30, FLOOR - 130, { loud: true });
    else if (e.t === 'squeak') word('squeak', n.dog.x, FLOOR - 150, { soft: true });
    else if (e.t === 'ouch') word('ow', e.x, e.y - 40, { soft: true });
    else if (e.t === 'yank') { this.shake = 0.45; word('urk!', e.x, e.y - 60, { soft: true, long: 1.1 }); }
    else if (e.t === 'snag') this.rings.push({ x: e.x, y: e.y, r: 44, t: 0, col: '#ff7068' });
    else if (e.t === 'redthread') word('…what’s that red string?', EYES.x - 20, EYES.y - 68, { who: 'human', soft: true, long: 1.5 });
    else if (e.t === 'time') word('You broke time. +30 min', n.cat.x, n.cat.y - 170, { gold: true, long: 2.2 });
    else if (e.t === 'sticky') word('sticky!', e.x, e.y - 120, { soft: true, long: 0.8 });
    else if (e.t === 'spritz') { word('psst!', e.x, e.y - 40, { soft: true }); for (let i = 0; i < 16; i++) this.sparks.push({ x: e.x, y: e.y, vx: ((e.to ?? n.cat.x) - e.x) * 2 + (Math.random() - 0.5) * 200, vy: -Math.random() * 200, a: 0, w: 0, r: 2.5, col: '#9fd8ea', kind: 'drop', t: 0, long: 0.7 }); }
    else if (e.t === 'feathers' || e.t === 'dogfeathers') for (let i = 0; i < 14; i++) this.sparks.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 260, a: Math.random() * 6, w: (Math.random() - 0.5) * 5, r: 1, kind: 'feather', t: 0, long: 2.6 });
    else if (e.t === 'land') { if (e.guest) this.other.squash = 1; else this.squash = 1; }
    else if (e.t === 'huff') word('excuse me', e.x, e.y - 128, { soft: true, long: 1 });
    else if (e.t === 'air') { if (n.guest.at % 3 !== 1) word('…meant to do that', n.guest.x, n.guest.y - 128, { soft: true, long: 1.2 }); }
    else if (e.t === 'arrive') word('mrrp?', e.x, e.y - 128, { soft: true, long: 1.5 });
    else if (e.t === 'sing') for (let i = 0; i < 3; i++) word(i % 2 ? '♪' : '♫', e.x - 20 + i * 24, e.y + 30 - i * 34, { soft: true, long: 2.2, t: -i * 0.3 });
    else if (e.t === 'proof') word('…couldn’t have been the cat', EYES.x - 60, EYES.y - 100, { soft: true, long: 1.6 });
  }

  // Where the sleepy eyes are pointing, in the order they wonder about it.
  target(n) {
    const l = n.look, i = n.incident;
    if (!l || !i) return [EYES.x, EYES.y + 200];
    if (l.red === 'thread' && !l.verdict && l.threadPts?.length >= 2) {
      // Follow the taut red thread corner by corner from the wreckage to the cat's mouth!
      const pts = l.threadPts;
      let total = 0;
      const segs = [];
      for (let k = 0; k < pts.length - 1; k++) { const d = Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); segs.push(d); total += d; }
      let want = clamp((l.t - 14) / 74, 0, 1) * total;
      this.watching = want > total * 0.7 ? 'cat' : 'crime';
      for (let k = 0; k < segs.length; k++) {
        if (want <= segs[k] || k === segs.length - 1) {
          const u = segs[k] > 0.01 ? clamp(want / segs[k], 0, 1) : 1;
          return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u];
        }
        want -= segs[k];
      }
    }
    const at = { crime: [i.x, i.y], cat: [n.cat.x, n.cat.y - 50], dog: [n.dog.x, FLOOR - 40], wind: [190, 330], house: [EYES.x - 130, 250], guest: n.guest ? [n.guest.x, n.guest.y - 50] : [0, 0] };
    const who = l.verdict?.who;
    const now = who || (n.guest?.here ? (l.t < 50 ? 'crime' : l.t < 80 ? 'cat' : l.t < 104 ? 'dog' : l.t < 142 ? 'guest' : '') : l.t < 62 ? 'crime' : l.t < 106 ? 'cat' : l.t < 144 ? 'dog' : '') || ( l.seen?.who || 'cat');
    this.watching = now;
    return at[now];
  }

  update(dt, n) {
    this.t += dt;
    const go = (from, to, rate) => from + (to - from) * (1 - Math.exp(-dt * rate));
    const state = n.human.state, l = n.look, up = state === 'look';
    this.light = go(this.light, up ? 1 : 0, up ? 22 : 7);
    if (up && l.t < 12) this.light *= Math.random() < 0.3 ? 0.75 : 1;
    this.sit = go(this.sit, up ? 1 : 0, 9);
    this.eyes = go(this.eyes, up ? (l.t < 24 ? 0.25 : l.verdict ? (l.verdict.who === 'cat' || l.verdict.who === 'guest' ? 0.9 : 0.4) : 0.62) : 0, 9);
    const [gx, gy] = this.target(n), dx = gx - EYES.x, dy = gy - EYES.y, d = Math.hypot(dx, dy) || 1;
    this.gaze = [go(this.gaze[0], dx / d, 7), go(this.gaze[1], dy / d, 7)];
    this.beam = this.beam ? [go(this.beam[0], gx, 7), go(this.beam[1], gy, 7)] : [gx, gy];
    this.cross = ['cat', 'guest'].includes(l?.verdict?.who) ? 1 : 0;
    this.point = l && (n.human.torch || (l.verdict && ['cat', 'dog', 'guest'].includes(l.verdict.who))) && l.t > 20 ? [this.beam[0], this.beam[1]] : null;
    this.talk = Math.max(0, this.talk - dt); this.mouth = this.talk ? Math.abs(Math.sin(this.t * 14)) : 0;
    this.drip = Math.max(0, this.drip - dt);
    this.shake = Math.max(0, this.shake - dt * 3); this.squash = Math.max(0, this.squash - dt * 5);
    this.gust = n.gustAt();
    const lure = !n.started && (n.items.find((b) => b.slot === 'edge') || n.items.find((b) => b.item === 'marble'));
    this.point0 = lure ? [lure.x, lure.y] : null;

    // The cat.
    const k = n.cat, p = this.pose, spot = SPOTS[k.spot], paw = n.paw, out = paw.on || paw.pat > 0;
    p.t = this.t; p.face = k.face; p.squash = this.squash;
    p.pose = k.jump && k.jump.t > 0 && !k.jump.walk ? 'jump' : k.jump ? 'sit' : spot.innocent || (k.rest > 300 && k.spot === 'floor' ? 'loaf' : 'sit');
    if (k.jump?.t > 0) { const j = k.jump, q = j.t / j.long; p.vx = j.x1 - j.x0; p.vy = j.y1 - j.y0 - 4 * j.up * (1 - 2 * q); }
    p.lean = go(p.lean, out ? 1 : 0, 14);
    p.feathers = !!k.feathers; p.wet = !!k.wet; p.moonlit = n.guest ? 1 - this.light : 0;
    if (n.guest) this.company(dt, n, go, blink0(this.t));
    let tx = Math.sin(this.t * 0.4), ty = 0.1;
    if (out) { tx = (paw.x - k.x) / 90; ty = (paw.y - k.y + 90) / 90; } else if (up) { tx = (EYES.x - k.x) / 300; ty = (EYES.y - k.y) / 400; } else if (this.hover) { tx = (this.hover[0] - k.x) / 200; ty = (this.hover[1] - k.y + 80) / 200; }
    p.look = [go(p.look[0], clamp(tx, -1, 1), 10), go(p.look[1], clamp(ty, -1, 1), 10)];
    p.wide = go(p.wide, out ? 1 : state === 'twitch' ? 0.9 : up ? 0.15 : 0.45, 9);
    const blink = this.t % 4.3 < 0.13 ? 1 : 0, doze = spot.innocent && !up && k.rest > 90 ? 0.45 : 0;
    p.shut = go(p.shut, k.blink ? 1 : up && spot.innocent ? 0.85 : Math.max(blink, doze), 18);
    p.ears = go(p.ears, l?.verdict?.who === 'cat' ? 1 : state === 'twitch' ? 0.35 : 0, 10);
    if (out) {
      const want = paw.pat ? Math.sin((1 - paw.pat / 16) * Math.PI) : 1, sx = k.x + k.face * 20, sy = k.y - 46;
      this.arm = [sx + (paw.x - sx) * (0.25 + want * 0.75), sy + (paw.y - sy) * (0.25 + want * 0.75), paw.grab ? 2 : 0];
    } else this.arm = null;
    this.near.clear();
    if (!k.jump && !up && !out) for (const b of n.items) if (!b.gone) {
      const sx = k.x, sy = k.y - 48, ex = clamp(sx, b.x0, b.x1) - sx, ey = clamp(sy, b.y0, b.y1) - sy;
      if (Math.hypot(ex, ey) < REACH) this.near.add(b);
    }

    for (const s of this.sparks) {
      s.t += dt;
      if (s.kind === 'feather') { s.vx *= 1 - dt * 2; s.vy = go(s.vy, 42, 3); s.x += (s.vx + Math.sin(this.t * 4 + s.a) * 30) * dt; s.y += s.vy * dt; s.a += Math.sin(this.t * 3 + s.r) * dt; if (s.y > FLOOR + 10) s.y = FLOOR + 10; } else { s.vy += 1400 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.w * dt; if (s.y > FLOOR + 24) { s.y = FLOOR + 24; s.vy *= -0.3; s.vx *= 0.6; } }
    }
    this.sparks = this.sparks.filter((s) => s.t < s.long).slice(-220);
    for (const r of this.rings) r.t += dt; this.rings = this.rings.filter((r) => r.t < 0.8);
    for (const w of this.words) w.t += dt; this.words = this.words.filter((w) => w.t < w.long);
    for (const z of this.lost) z.t += dt; this.lost = this.lost.filter((z) => z.t < 1.4);
  }

  // The other cat, eased the same way.
  company(dt, n, go, blink) {
    const o = this.other, g = n.guest, p = o.pose, spot = SPOTS[g.spot], { paw } = g, out = paw.on || paw.pat > 0, up = n.human.state === 'look', j = g.jump, l = n.look;
    o.squash = Math.max(0, o.squash - dt * 5);
    p.t = this.t + 1.7; p.face = g.face; p.feathers = !!g.feathers; p.wet = !!g.wet;
    p.pose = j && j.t > 0 && !j.walk ? 'jump' : j || g.aim || g.huff ? 'sit' : spot.innocent || (g.rest > 300 && g.spot === 'floor' ? 'loaf' : 'sit');
    if (j?.t > 0) { const q = j.t / j.long; p.vx = j.x1 - j.x0; p.vy = j.y1 - j.y0 - 4 * j.up * (1 - 2 * q); }
    p.lean = go(p.lean, out ? 1 : 0, 14);
    p.wiggle = go(p.wiggle, g.aim ? 1 : 0, 10);
    p.squash = Math.max(o.squash, p.wiggle * 0.75);
    let tx = Math.sin(this.t * 0.33), ty = 0.1;
    if (g.aim) { tx = (g.aim.x - g.x) / 120; ty = (g.aim.y - g.y) / 160; } else if (g.huff) { tx = (n.cat.x - g.x) / 30; ty = 0; } else if (out) { tx = (paw.x - g.x) / 90; ty = (paw.y - g.y + 90) / 90; } else if (up) { tx = (EYES.x - g.x) / 300; ty = (EYES.y - g.y) / 400; }
    p.look = [go(p.look[0], clamp(tx, -1, 1), 10), go(p.look[1], clamp(ty, -1, 1), 10)];
    p.wide = go(p.wide, out || g.aim ? 1 : up ? 0.9 : 0.45, 9);
    p.shut = go(p.shut, g.huff ? 0.5 : up && spot.innocent ? 0.85 : Math.max(blink, spot.innocent && !up && g.rest > 90 ? 0.45 : 0), 18);
    p.ears = go(p.ears, g.huff || l?.verdict?.who === 'guest' ? 1 : 0, 10);
    if (out) {
      const want = paw.pat ? Math.sin((1 - paw.pat / 16) * Math.PI) : 1, sx = g.x + g.face * 20, sy = g.y - 46;
      o.arm = [sx + (paw.x - sx) * (0.25 + want * 0.75), sy + (paw.y - sy) * (0.25 + want * 0.75), paw.grab ? 2 : 0];
    } else o.arm = null;
  }

  // ---------- Painting ----------
  layers(make, s) {
    // The two still pictures are remade only when the zoom really changes.
    const q = clamp(s, 0.3, 2), x = EDGE.x0, y = EDGE.y0, w = EDGE.x1 - x, h = EDGE.y1 - y;
    const room = Math.min(q, Math.sqrt(5.2e6 / (w * h)));
    if (this.still && Math.abs(this.still.room - room) < room * 0.2) return this.still.list;
    const list = [0, 1].map((lit, i) => {
      const el = this.still?.list[i].el || make();
      el.width = Math.ceil(w * room); el.height = Math.ceil(h * room);
      const c = el.getContext('2d');
      c.setTransform(room, 0, 0, room, -x * room, -y * room);
      paintRoom(c, lit);
      return { el, x, y, w: el.width / room, h: el.height / room };
    });
    this.still = { room, list };
    return list;
  }

  draw(c, w, h, dpr, n, make) {
    const { x, y, s } = this.cam, jx = Math.sin(this.t * 70) * this.shake * 5, jy = Math.cos(this.t * 83) * this.shake * 4;
    const base = Math.max(Math.min(w / (h < 480 ? 1300 : W), h / (h < 480 ? 790 : 870)), Math.min(w / 660, h / 1050));
    const layers = this.layers(make, base * dpr);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#070b20'; c.fillRect(0, 0, w * dpr, h * dpr);
    c.setTransform(s * dpr, 0, 0, s * dpr, (w / 2 - x * s + jx) * dpr, (h / 2 - y * s + jy) * dpr);
    drawNight(c, n, this, layers);
    this.extras(c, n);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.screen(c, w, h, n);
    setLamp(0);
  }

  extras(c, n) {
    const { t } = this, state = n.human.state, l = n.look;
    for (const r of this.rings) { const k = r.t / 0.8; oval(c, r.x, r.y, r.r * (0.25 + k)); c.lineWidth = 3 * (1 - k); c.strokeStyle = r.col ? `rgba(255,112,104,${0.7 * (1 - k)})` : `rgba(214,232,255,${0.5 * (1 - k)})`; c.stroke(); }
    for (const s of this.sparks) {
      const a = Math.min(1, (s.long - s.t) * 2);
      if (s.kind === 'feather') { feather(c, s.x, s.y, s.a, 1, Math.round(a * 10) / 10); continue; }
      c.globalAlpha = a;
      if (s.kind === 'drop') { oval(c, s.x, s.y, s.r * 0.5, s.r * 0.7); c.fillStyle = ink('#bfe6f2'); c.fill(); } else { c.save(); c.translate(s.x, s.y); c.rotate(s.a); shape(c, [[-s.r, s.r * 0.5], [0, -s.r], [s.r, s.r * 0.4]]); c.fillStyle = ink(s.col); c.fill(); c.restore(); }
      c.globalAlpha = 1;
    }
    // A draught you can see coming.
    const soon = n.gustIn() / 60, g = n.gustAt();
    if (n.started && (g >= 0 || soon < 1.4)) for (let i = 0; i < 5; i++) { const k = ((t * 1.5 + i * 0.23) % 1), yy = 380 + i * 24; line(c, [[130 + k * 240, yy], [170 + k * 260, yy - 4]], 2, `rgba(214,232,255,${0.4 * Math.sin(k * Math.PI)})`); }
    // Floating Zs over whoever still sleeps.
    if (state === 'asleep' || state === 'settle') for (let i = 0; i < n.sleep; i++) { const k = (t * 0.28 + i / 3) % 1; c.globalAlpha = Math.sin(k * Math.PI) * 0.85; this.text(c, 'z', 972 - k * 46 + Math.sin(k * 7) * 8, 560 - k * 92, 20 + k * 22, '#cfe2ff'); c.globalAlpha = 1; }
    // Innocent places glow when it matters.
    if (state === 'twitch' || (!n.started && this.teach > 1)) for (const [k, s] of Object.entries(SPOTS)) if (s.innocent && k !== n.cat.spot) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 12), yy = k === 'basket' ? 745 : k === 'foot' ? 648 : s.y;
      oval(c, s.x0, yy, 66 + pulse * 10, 17 + pulse * 3); c.lineWidth = 4; c.strokeStyle = `rgba(255,236,160,${0.35 + pulse * 0.5})`; c.stroke();
    }
    // Whose cat that is, and where it is looking.
    const o = n.guest;
    if (o?.here) {
      const a = o.aim;
      if (a) {
        const k = Math.min(1, a.t / 12), x0 = o.x, y0 = o.y - 70, mx = (x0 + a.x) / 2, my = Math.min(y0, a.y) - 60;
        c.setLineDash([2, 12]); c.lineDashOffset = -t * 50; c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = `rgba(255,226,170,${0.6 * k})`;
        c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, a.x, a.y - 10); c.stroke(); c.setLineDash([]);
        oval(c, a.x, a.y - 6, 40, 10); c.lineWidth = 3; c.strokeStyle = `rgba(255,226,170,${(0.35 + 0.35 * Math.sin(t * 10)) * k})`; c.stroke();
      }
      const jump = o.jump && !o.jump.walk, top = o.y - (jump ? 96 : SPOTS[o.spot].innocent === 'curl' ? 86 : SPOTS[o.spot].innocent === 'stare' ? 140 : SPOTS[o.spot].innocent ? 110 : 134);
      if (!l || l.t < 66) this.nametag(c, this.other.name, o.x, top);
    }
    // Warn the cat to drop the red yarn before the light catches it!
    if (state === 'twitch' && n.string?.state === 'paying') {
      const pulse = 0.5 + 0.5 * Math.sin(t * 18);
      oval(c, n.cat.x, n.cat.y - 44, 52 + pulse * 8, 52 + pulse * 8);
      c.lineWidth = 4; c.strokeStyle = `rgba(255,96,86,${0.55 + pulse * 0.4})`; c.stroke();
    }
    if (this.hover && state !== 'look' && !n.cat.jump && !this.arm) {
      const k = n.spotAt(this.hover[0], this.hover[1]), s = SPOTS[k];
      if (!n.under(this.hover[0], this.hover[1]) && (k !== n.cat.spot || s.x1 - s.x0 > 20)) { const hx = clamp(this.hover[0], s.x0, s.x1), hy = (s.tilt ? topAt(k, hx) : s.y) - 7; c.fillStyle = 'rgba(214,232,255,.5)'; oval(c, hx, hy, 8, 5); c.fill(); for (const i of [-1, 0, 1]) { oval(c, hx + i * 7, hy - 8 + Math.abs(i) * 2, 3, 3.4); c.fill(); } }
    }
    if (state === 'twitch') { const k = n.human.t / TWITCH; this.text(c, '!', 930, 520 - Math.abs(Math.sin(k * 12)) * 14, 62, '#ffe08a', true); }
    // The line of sight, and what it notices.
    if (l && l.t > 20 && n.incident && o?.state !== 'carried') {
      const [gx, gy] = this.beam, now = this.watching, sx = EYES.x + this.gaze[0] * 30, sy = EYES.y + this.gaze[1] * 30;
      if (now !== 'house') {
        c.setLineDash([3, 13]); c.lineDashOffset = -t * 60; line(c, [[sx, sy], [gx, gy]], 4, 'rgba(255,246,214,.85)'); c.setLineDash([]);
        oval(c, gx, gy, 62 + Math.sin(t * 6) * 3, 52); c.lineWidth = 3; c.strokeStyle = l.verdict?.who === now && now === 'cat' ? 'rgba(255,110,90,.95)' : 'rgba(255,246,214,.7)'; c.stroke();
      }
      const say = l.verdict || l.seen;
      if (say && l.t > 66) this.tags(c, say.why, n.cat.x, n.cat.y - 142, '#ffb39a');
      if (say && o?.here && l.t > 104) this.tags(c, say.guestWhy, o.x, o.y - 142, '#ffe08a');
      if (say && l.t > (o?.here ? 80 : 110)) this.tags(c, say.dogWhy, n.dog.x, FLOOR - 142, '#ffe08a');
    }
    for (const w of this.words) if (w.t >= 0) this.bubble(c, w);
  }
  nametag(c, name, x, y) {
    c.font = `900 17px ${SANS}`;
    const w = c.measureText(name).width + 20, half = this.size[0] / this.cam.s / 2, at = x;
    // Out of sight is not out of the room: the tag waits at the edge and points.
    x = clamp(x, this.cam.x - half + w / 2 + 16, this.cam.x + half - w / 2 - 16);
    if (Math.abs(at - x) > 30) { const d = at < x ? -1 : 1, e = x + d * (w / 2 + 2); shape(c, [[e, y - 8], [e + d * 11, y], [e, y + 8]]); c.fillStyle = 'rgba(244,199,82,.94)'; c.fill(); }
    round(c, x - w / 2, y - 12, w, 24, 7); c.fillStyle = 'rgba(244,199,82,.94)'; c.fill();
    this.text(c, name, x, y + 1, 17, '#3a2b18', true);
  }
  tags(c, list, x, y, col) { (list || []).forEach((s, i) => { c.font = `800 19px ${SANS}`; const w = c.measureText(s).width + 22, half = this.size[0] / this.cam.s / 2; x = clamp(x, this.cam.x - half + w / 2 + 6, this.cam.x + half - w / 2 - 6); round(c, x - w / 2, y - 15 - i * 33, w, 29, 14); c.fillStyle = 'rgba(22,15,34,.86)'; c.fill(); this.text(c, s, x, y - i * 33, 19, col); }); }
  text(c, s, x, y, size, col, heavy) { c.font = `${heavy ? 900 : 800} ${size}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); }
  bubble(c, w) {
    const k = Math.min(1, w.t * 7), out = Math.min(1, (w.long - w.t) * 4), size = w.loud ? 32 : w.gold ? 27 : 24, rise = w.t * (w.soft ? 18 : 6);
    c.globalAlpha = Math.min(k, out); c.font = `800 ${size}px ${SANS}`;
    const wide = c.measureText(w.text).width + size * 1.3, tall = size * 1.75, half = this.size[0] / this.cam.s / 2;
    const x = clamp(w.x, this.cam.x - half + wide / 2 + 8, this.cam.x + half - wide / 2 - 8), y = w.y - rise;
    if (w.soft || w.gold) { c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = 'rgba(12,10,30,.7)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(w.text, x, y); this.text(c, w.text, x, y, size, w.gold ? '#ffe08a' : '#dbe8ff'); }
    else { round(c, x - wide / 2, y - tall / 2, wide, tall, tall / 2); c.fillStyle = '#fff8e8'; c.fill(); shape(c, [[w.x - 8, y + tall / 2 - 3], [w.x + 12, y + tall / 2 - 3], [w.x + 8, y + tall / 2 + 15]]); c.fill(); this.text(c, w.text, x, y + 1, size, '#33202e'); }
    c.globalAlpha = 1;
  }

  // ---------- On the glass: sleep left, the clock, strikes, one line of advice ----------
  screen(c, w, h, n) {
    const { t } = this, state = n.human.state, small = w < 520, u = small ? 0.86 : 1;
    if (state === 'twitch' || (n.look && !n.look.verdict)) { const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.72); g.addColorStop(0, 'rgba(255,120,80,0)'); g.addColorStop(1, state === 'twitch' ? `rgba(255,140,80,${0.16 + 0.16 * Math.sin(t * 20)})` : 'rgba(255,170,90,.2)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    c.save(); c.translate(14, 12); c.scale(u, u);
    round(c, 0, 0, 132, 46, 23); c.fillStyle = 'rgba(8,10,34,.62)'; c.fill();
    for (let i = 0; i < SLEEP; i++) { const on = i < n.sleep, wob = on ? Math.sin(t * 2 + i) * 1.5 + (n.stir > 20 ? Math.sin(t * 30 + i) * n.stir * 0.02 : 0) : 0; this.text(c, 'Z', 28 + i * 38, 23 + wob, 29, on ? '#cfe2ff' : 'rgba(207,226,255,.16)', true); }
    // With company, the last Z is yours to take: a small paw until you've done some of the work.
    if (n.guest && !n.mine && n.sleep > 0) { c.fillStyle = '#ffe08a'; oval(c, 39, 34, 4, 3.4); c.fill(); for (const q of [-4, 0, 4]) { oval(c, 39 + q, 28.5 - (q ? 0 : 1.5), 1.7, 2); c.fill(); } }
    if (n.stir > 2) { c.fillStyle = 'rgba(207,226,255,.18)'; c.fillRect(18, 41, 96, 2.5); c.fillStyle = '#ffce7a'; c.fillRect(18, 41, 96 * Math.min(1, n.stir / 100), 2.5); }
    for (const z of this.lost) if (z.t > 0) { c.globalAlpha = Math.max(0, 1 - z.t / 1.4); this.text(c, 'Z', 28 + z.i * 38, 23 + z.t * 60, 29 + z.t * 34, '#ffe08a', true); c.globalAlpha = 1; }
    // Strikes: three cats, each crossed out in turn.
    round(c, 0, 53, 132, 36, 18); c.fillStyle = 'rgba(8,10,34,.62)'; c.fill();
    for (let i = 0; i < STRIKES; i++) { const X = 28 + i * 38, hit = i < n.strikes; c.fillStyle = hit ? '#ff8a72' : 'rgba(207,226,255,.3)'; oval(c, X, 73, 11, 9); c.fill(); shape(c, [[X - 11, 72], [X - 10, 59], [X - 2, 66]]); c.fill(); shape(c, [[X + 11, 72], [X + 10, 59], [X + 2, 66]]); c.fill(); c.fillStyle = '#10122c'; for (const s of [-4, 4]) { oval(c, X + s, 73, 1.7, hit ? 0.8 : 2.4); c.fill(); } if (hit) line(c, [[X - 13, 84], [X + 13, 60]], 3.4, '#ff5a48'); }
    c.restore();
    const mins = 240 + Math.floor(n.tick / 60), left = (n.alarm - n.tick) / 60, time = Math.floor(mins / 60) + ':' + String(mins % 60).padStart(2, '0');
    const cx = small ? w / 2 + 14 : w / 2; round(c, cx - 50 * u, 12, 100 * u, 46 * u, 23 * u); c.fillStyle = 'rgba(8,10,34,.62)'; c.fill();
    this.text(c, time, cx - 8 * u, 12 + 23.5 * u, 24 * u, left < 15 && n.started ? (Math.sin(t * 8) > 0 ? '#ff9a7c' : '#ffe08a') : '#e8f0ff', true); this.text(c, 'AM', cx + 34 * u, 12 + 25 * u, 11 * u, '#9fb6e8');
    if (!n.started) this.title(c, w, h);
    const hint = this.hint;
    this.hintK = hint ? Math.min(1, this.hintK + 0.08) : 0;
    if (hint) {
      const size = small ? 16 : 20; c.font = `800 ${size}px ${SANS}`; const lines = this.wrap(c, hint, w - 56), wide = Math.max(...lines.map((s) => c.measureText(s).width)) + 40, tall = lines.length * size * 1.35 + 18, y = n.started ? (small ? 96 : 68) : h - tall - 20;
      c.globalAlpha = this.hintK; round(c, w / 2 - wide / 2, y, wide, tall, 20); c.fillStyle = 'rgba(8,10,34,.8)'; c.fill();
      lines.forEach((s, i) => this.text(c, s, w / 2, y + 9 + size * 0.7 + i * size * 1.35, size, this.hintHot ? '#ffe08a' : '#e8f0ff')); c.globalAlpha = 1;
    }
  }
  wrap(c, s, most) { const out = ['']; for (const word of s.split(' ')) { const next = (out[out.length - 1] + ' ' + word).trim(); if (c.measureText(next).width > most && out[out.length - 1]) out.push(word); else out[out.length - 1] = next; } return out; }
  title(c, w, h) {
    const tall = w < 620, size = tall ? Math.min(44, w / 9.5) : Math.min(48, h / 13, w / 24), sub = Math.min(19, w / 20);
    const x = tall ? w / 2 : w * 0.51, y = tall ? Math.max(112, h * 0.165) : h * 0.45;
    const big = tall ? ['Breakfast', 'Without Blame'] : ['Breakfast Without Blame'];
    const write = (s, yy, px, col) => { c.font = `900 ${px}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = px * 0.2; c.strokeStyle = 'rgba(8,10,34,.72)'; c.strokeText(s, x, yy); this.text(c, s, x, yy, px, col, true); };
    big.forEach((s, i) => write(s, y + i * size * 1.05, size, '#f4f7ff'));
    c.font = `800 ${sub}px ${SANS}`;
    this.wrap(c, 'It’s 4 AM. The bowl is empty. You have a paw.', w - 40).forEach((s, i) => write(s, y + big.length * size * 1.0 + 4 + i * sub * 1.35, sub, '#cfe0ff'));
    // A finger's worth of help over the glass.
    const g = this.point0; if (g) { const [gx, gy] = this.toScreen(...g), b = Math.abs(Math.sin(this.t * 3.4)) * 9; shape(c, [[gx - 10, gy - 30 - b], [gx + 10, gy - 30 - b], [gx, gy - 15 - b]]); c.fillStyle = '#ffe08a'; c.fill(); oval(c, gx, gy, 30 + b, 30 + b); c.lineWidth = 3; c.strokeStyle = 'rgba(255,224,138,.55)'; c.stroke(); }
  }
}
