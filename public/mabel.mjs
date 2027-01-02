// Mabel. A soft body: a ring of jelly round a middle that carries the weight, a head on a
// springy neck, and a trunk and tail made of rope. Coordinates are room units, y goes down.
const N = 26;
export const TRUNK = 11, SEG = 17, TAIL = 6, TSEG = 13;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// How she arranges herself: half-width, half-height, height of her middle above the ground,
// where her head goes, how big the legs look, and a lean.
export const POSES = {
  stand: { rx: 142, ry: 104, h: 176, hx: 150, hy: -58, legs: 1, lean: 0 },
  sit: { rx: 118, ry: 118, h: 122, hx: 86, hy: -116, legs: 0.35, lean: -0.1 },
  tall: { rx: 92, ry: 148, h: 152, hx: 44, hy: -158, legs: 0.3, lean: 0 },
  flat: { rx: 168, ry: 80, h: 84, hx: 172, hy: -26, legs: 0, lean: 0 },
  bath: { rx: 122, ry: 92, h: 92, hx: 92, hy: -92, legs: 0, lean: -0.12 },
};
// Names for places on her outline, as angles on the ring (facing right, clockwise from the nose end).
const SPOT = { front: 0, belly: 0.25, rump: 0.5, back: 0.75 };

export class Mabel {
  constructor(x, ground) {
    this.dir = -1; this.face = -1; this.pose = 'stand'; this.p = { ...POSES.stand };
    this.c = { x, y: ground - POSES.stand.h, vx: 0, vy: 0, a: 0 };
    this.pts = Array.from({ length: N }, (_, i) => { const [a, b] = this.rest(i); return { x: x + a, y: this.c.y + b, vx: 0, vy: 0 }; });
    this.head = { x: x - 150, y: this.c.y - 58, vx: 0, vy: 0, a: 0 };
    this.trunk = Array.from({ length: TRUNK }, (_, i) => ({ x: this.head.x - 50, y: this.head.y + i * SEG, px: this.head.x - 50, py: this.head.y + i * SEG }));
    this.tail = Array.from({ length: TAIL }, (_, i) => ({ x: x + 140, y: this.c.y + i * TSEG, px: x + 140, py: this.c.y + i * TSEG }));
    this.feet = [-96, -52, 62, 104].map((o) => ({ x: x + o, y: ground, from: x + o, to: x + o, t: 1 }));
    this.ground = ground; this.t = 0; this.want = 0; this.squash = 0; this.weight = 0;
    this.reach = null; // where the tip of her trunk is being pulled to, or wants to go
    this.grabbed = false; this.curl = 0; this.snorkel = 0; this.duck = 0;
    this.blink = 0; this.nextBlink = 2; this.shut = 0; this.holding = 0; this.puff = 0;
    this.wag = 0; this.flap = 0; this.ear = 0; this.earV = 0; this.blush = 0; this.joy = 0; this.sulk = 0; this.sneeze = 0;
    this.eye = { x: 0, y: 0 }; this.lookAt = null; this.step = 0; this.onstep = null; this.rumbling = 0;
  }
  rest(i, p = this.p) {
    const a = (i / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 0.86;
    // A rounded loaf: heavier at the rump, fuller below.
    const x = Math.sign(c) * Math.abs(c) ** e * p.rx * (c < 0 ? 1.05 : 1), y = Math.sign(s) * Math.abs(s) ** e * p.ry * (s > 0 ? 1.04 : 1) * (c < 0 && s < 0 ? 0.97 : 1);
    return [x * (this.face || 1), y];
  }
  // A point on her skin. u runs round the ring, v from 1 at the skin to 0 at her middle.
  skin(u, v = 1) {
    const f = (((u % 1) + 1) % 1) * N, i = Math.floor(f), t = f - i, a = this.pts[i % N], b = this.pts[(i + 1) % N];
    return { x: lerp(this.c.x, lerp(a.x, b.x, t), v), y: lerp(this.c.y, lerp(a.y, b.y, t), v) };
  }
  // Ring angle when she may face either way.
  around(u) { return this.dir > 0 ? u : 0.5 - u; }
  get rump() { return this.skin(this.around(SPOT.rump)); }
  get back() { return this.skin(this.around(SPOT.back)); }
  get top() { let y = this.head.y - 70; for (const p of this.pts) y = Math.min(y, p.y); return y; }
  get bounds() {
    let a = this.head.x - 74, b = this.head.x + 74;
    for (const p of this.pts) { a = Math.min(a, p.x); b = Math.max(b, p.x); }
    return [a, b];
  }
  inside(x, y, pad = 0) {
    if (Math.hypot(x - this.head.x, y - this.head.y) < 72 + pad) return 'head';
    let hit = false;
    for (let i = 0, j = N - 1; i < N; j = i++) {
      const a = this.pts[i], b = this.pts[j];
      if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
    }
    if (hit) return 'body';
    if (pad) for (const p of this.pts) if (Math.hypot(x - p.x, y - p.y) < pad) return 'body';
    if (y > this.c.y && y < this.ground + 8 && Math.abs(x - this.c.x) < 130 && this.p.legs > 0.5) return 'body';
    return null;
  }
  nearTrunk(x, y) {
    let best = 1e9;
    for (let i = 3; i < TRUNK; i++) best = Math.min(best, Math.hypot(x - this.trunk[i].x, y - this.trunk[i].y));
    return best;
  }
  nudge(x, y, fx, fy, r = 90) {
    for (const p of this.pts) { const d = Math.hypot(p.x - x, p.y - y); if (d < r) { const k = 1 - d / r; p.vx += fx * k; p.vy += fy * k; } }
  }
  place(x, ground) {
    const dx = x - this.c.x, dy = ground - this.ground;
    this.ground = ground;
    for (const p of [this.c, this.head, ...this.pts]) { p.x += dx; p.y += dy; }
    for (const p of [...this.trunk, ...this.tail]) { p.x += dx; p.px += dx; p.y += dy; p.py += dy; }
    for (const f of this.feet) { f.x += dx; f.from += dx; f.to += dx; f.y = ground; }
  }

  // env: { ground, box: [x0, x1, top] soft walls, lintel: { x, y, r }, hand: { x, y, r } }
  update(dt, env) {
    this.t += dt;
    const target = POSES[this.pose], k = ease(7, dt);
    for (const f in target) this.p[f] = lerp(this.p[f], target[f], k);
    this.face = lerp(this.face, this.dir, ease(9, dt));
    this.ground = env.ground;
    const steps = Math.max(1, Math.ceil(dt / 0.009));
    for (let i = 0; i < steps; i++) this.sub(dt / steps, env);
    this.limbs(dt, env);
    this.moods(dt);
  }
  sub(dt, env) {
    const { c, p, pts } = this;
    const sag = 1 - this.weight * 0.16, crouch = this.duck;
    const h = p.h * sag * (1 - 0.24 * crouch), hold = this.holding ? 1.045 : 1;
    const breathe = 1 + (this.holding ? 0.0 : 0.013 * Math.sin(this.t * (this.joy > 0.5 ? 5 : 2.1)));
    c.vx += clamp(this.want - c.vx, -900 * dt, 900 * dt);
    c.vy += ((env.ground - h - c.y) * 150 - c.vy * 13) * dt;
    c.vy = clamp(c.vy, -1500, 1500);
    c.x += c.vx * dt; c.y += c.vy * dt;
    c.a = lerp(c.a, p.lean * this.dir + clamp(c.vx * 0.0004, -0.08, 0.08) + (env.slope || 0), ease(6, dt));
    let area = 0, want = 0;
    const ca = Math.cos(c.a), sa = Math.sin(c.a), aim = this.aim || (this.aim = pts.map(() => [0, 0]));
    for (let i = 0; i < N; i++) {
      const [x, y] = this.rest(i), s = breathe * hold;
      aim[i][0] = c.x + (x * ca - y * sa) * s; aim[i][1] = c.y + (x * sa + y * ca) * s * sag;
    }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      area += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
      want += aim[i][0] * aim[j][1] - aim[j][0] * aim[i][1];
    }
    const sign = want < 0 ? -1 : 1, press = clamp(((want - area) * sign) / 2, -30000, 30000) * 0.085;
    let sx = 0, sy = 0;
    for (let i = 0; i < N; i++) {
      const q = pts[i], a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
      const nx = (b.y - a.y) * sign, ny = (a.x - b.x) * sign, nl = Math.hypot(nx, ny) || 1;
      q.vx += ((aim[i][0] - q.x) * 260 + ((a.x + b.x) / 2 - q.x - (aim[(i + N - 1) % N][0] + aim[(i + 1) % N][0]) / 2 + aim[i][0]) * 120 + (nx / nl) * press - (q.vx - c.vx) * 9) * dt;
      q.vy += ((aim[i][1] - q.y) * 260 + ((a.y + b.y) / 2 - q.y - (aim[(i + N - 1) % N][1] + aim[(i + 1) % N][1]) / 2 + aim[i][1]) * 120 + (ny / nl) * press - (q.vy - c.vy) * 9) * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
      const ox = q.x, oy = q.y;
      this.solid(q, env);
      sx += q.x - ox; sy += q.y - oy;
    }
    c.x += (sx / N) * 0.8; c.y += (sy / N) * 0.25;
    this.squash = lerp(this.squash, Math.min(1, (Math.abs(sx) + Math.abs(sy)) / 120), ease(10, dt));
    // Head on its neck.
    const hd = this.head, droop = this.sulk * 26, bob = Math.sin(this.step * 2) * 5 * Math.min(1, Math.abs(c.vx) / 60);
    const hx = c.x + p.hx * this.face, hy = c.y + (p.hy + droop + crouch * 52 + bob) * sag + (this.sneeze > 0 ? -18 * this.sneeze : 0);
    hd.vx += ((hx - hd.x) * 190 - (hd.vx - c.vx) * 17) * dt; hd.vy += ((hy - hd.y) * 190 - (hd.vy - c.vy) * 17) * dt;
    hd.x += hd.vx * dt; hd.y += hd.vy * dt;
    this.solid(hd, env, 62);
    hd.a = lerp(hd.a, clamp((hd.vx - c.vx) * 0.0015, -0.2, 0.2) + this.sulk * 0.16 * this.dir + Math.sin(this.t * 0.9) * (this.holding ? 0 : 0.025), ease(8, dt));
  }
  solid(q, env, r = 0) {
    if (q.y > env.ground - r - 1) { q.y = env.ground - r - 1; if (q.vy > 0) q.vy = 0; }
    const b = env.box;
    if (b) { // a wardrobe or a tub: firm, but she is firmer
      const give = 0.78;
      if (q.x < b[0] + r) { q.x += (b[0] + r - q.x) * give; q.vx *= 0.5; }
      if (q.x > b[1] - r) { q.x += (b[1] - r - q.x) * give; q.vx *= 0.5; }
      if (b[2] != null && q.y < b[2] + r) { q.y += (b[2] + r - q.y) * give; q.vy *= 0.5; }
    }
    const l = env.lintel;
    if (l && Math.abs(q.x - l.x) < l.r + r && q.y < l.y + l.r + r) {
      const dy = Math.max(0, q.y - l.y), dx = q.x - l.x, R = l.r + r, d = Math.hypot(dx, dy);
      if (d < R) {
        if (q.y > l.y - 46) { // squeeze underneath rather than round
          const ny = l.y + Math.sqrt(Math.max(0, R * R - dx * dx)); q.y = lerp(q.y, ny, 0.9); if (q.vy < 0) q.vy = 0;
        } else q.x += (Math.sign(dx) || 1) * (R - d) * 0.5;
      }
    }
    const h = env.hand;
    if (h && !r) { const dx = q.x - h.x, dy = q.y - h.y, d = Math.hypot(dx, dy) || 1; if (d < h.r) { q.x += (dx / d) * (h.r - d) * 0.7; q.y += (dy / d) * (h.r - d) * 0.7; } }
    for (const w of env.walls || []) { if (w.side < 0 ? q.x < w.x + r : q.x > w.x - r) { q.x = lerp(q.x, w.x - w.side * r, 0.8); q.vx *= 0.4; } }
  }
  get mouth() { const a = this.head.a, f = this.face, x = 52 * f, y = 20; return { x: this.head.x + x * Math.cos(a) - y * Math.sin(a), y: this.head.y + x * Math.sin(a) + y * Math.cos(a) }; }
  get tip() { return this.trunk[TRUNK - 1]; }
  limbs(dt, env) {
    const m = this.mouth, T = this.trunk, f = this.face;
    // Trunk: a rope that wants to hold a shape.
    T[0].x = m.x; T[0].y = m.y;
    let ang = Math.PI / 2 - f * 0.55;
    for (let i = 1; i < TRUNK; i++) {
      const q = T[i], u = i / (TRUNK - 1), vx = (q.x - q.px) * 0.9, vy = (q.y - q.py) * 0.9;
      q.px = q.x; q.py = q.y; q.x += clamp(vx, -40, 40); q.y += clamp(vy, -40, 40) + 900 * dt * dt;
      const bend = this.snorkel ? lerp(-0.1, -0.42, u) * f : (this.curl ? 0.5 + u * 0.35 : Math.sin(this.t * 1.3 + u * 2) * 0.05 + 0.02 - (u > 0.6 ? 0.28 : 0)) * f;
      ang += bend;
      const stiff = this.reach ? 0.015 : 0.16 + this.snorkel * 0.25 + this.curl * 0.2;
      q.x = lerp(q.x, T[i - 1].x + Math.cos(ang) * SEG, stiff); q.y = lerp(q.y, T[i - 1].y + Math.sin(ang) * SEG, stiff);
    }
    const r = this.reach;
    for (let n = 0; n < 7; n++) {
      if (r) { const t = this.tip, far = Math.hypot(r.x - m.x, r.y - m.y), most = SEG * (TRUNK - 1) * (this.grabbed ? 1.28 : 1), s = far > most ? most / far : 1; const gx = m.x + (r.x - m.x) * s, gy = m.y + (r.y - m.y) * s, k = this.grabbed ? 0.7 : 0.12; t.x = lerp(t.x, gx, k); t.y = lerp(t.y, gy, k); }
      const stretch = r && this.grabbed ? clamp(Math.hypot(this.tip.x - m.x, this.tip.y - m.y) / (SEG * (TRUNK - 1)), 1, 1.3) : 1;
      for (let i = 1; i < TRUNK; i++) {
        const a = T[i - 1], b = T[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, e = (d - SEG * stretch) / d, w = i === 1 ? 0 : i === TRUNK - 1 && this.grabbed ? 0.8 : 0.5;
        a.x += dx * e * w; a.y += dy * e * w; b.x -= dx * e * (1 - w); b.y -= dy * e * (1 - w);
      }
      T[0].x = m.x; T[0].y = m.y;
      for (let i = 1; i < TRUNK; i++) if (T[i].y > env.ground - 9) T[i].y = env.ground - 9;
    }
    // Tail.
    const root = this.rump, L = this.tail; root.y -= 26 * this.p.ry / 104;
    L[0].x = root.x; L[0].y = root.y;
    const wag = Math.sin(this.t * (6 + this.wag * 8)) * (0.12 + this.wag * 0.9);
    let ta = Math.PI / 2 + f * 0.5;
    for (let i = 1; i < TAIL; i++) {
      const q = L[i], vx = (q.x - q.px) * 0.88, vy = (q.y - q.py) * 0.88;
      q.px = q.x; q.py = q.y; q.x += clamp(vx, -30, 30); q.y += clamp(vy, -30, 30) + 700 * dt * dt;
      ta += wag * 0.5;
      q.x = lerp(q.x, L[i - 1].x + Math.cos(ta) * TSEG, 0.2); q.y = lerp(q.y, L[i - 1].y + Math.sin(ta) * TSEG, 0.2);
    }
    for (let n = 0; n < 4; n++) for (let i = 1; i < TAIL; i++) {
      const a = L[i - 1], b = L[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, e = (d - TSEG) / d;
      if (i > 1) { a.x += dx * e * 0.4; a.y += dy * e * 0.4; } b.x -= dx * e * 0.6; b.y -= dy * e * 0.6;
    }
    // Feet: each stays put until her middle has gone on without it.
    const near = [-98, -46, 60, 108], speed = Math.abs(this.c.vx);
    this.step += speed * dt * 0.022;
    const busy = this.feet.filter((q) => q.t < 1).length;
    let moved = busy;
    this.feet.forEach((q, i) => {
      const home = this.c.x + near[this.dir > 0 ? i : 3 - i] * (this.dir > 0 ? 1 : -1) * (this.p.rx / 142);
      if (q.t >= 1 && Math.abs(home - q.x) > 34 && moved < 2) { q.from = q.x; q.to = home + Math.sign(this.c.vx) * Math.min(38, speed * 0.3); q.t = 0; moved++; }
      if (q.t < 1) {
        q.t = Math.min(1, q.t + dt * (3.4 + speed * 0.02)); q.x = lerp(q.from, q.to, q.t); q.y = env.ground - Math.sin(q.t * Math.PI) * 20;
        if (q.t === 1 && this.p.legs > 0.6) this.onstep?.(q.x);
      } else q.y = env.ground;
      if (Math.abs(home - q.x) > 130) { q.x = q.from = q.to = home; q.t = 1; }
    });
  }
  moods(dt) {
    this.nextBlink -= dt;
    if (this.nextBlink < 0) { this.blink = 1; this.nextBlink = 1.6 + Math.random() * 3.4; }
    this.blink = Math.max(0, this.blink - dt * 7);
    this.puff = lerp(this.puff, this.holding ? 1 : 0, ease(8, dt));
    const earWant = (this.flap ? Math.sin(this.t * 16) * 0.6 : Math.sin(this.t * 1.1) * 0.05) - clamp(this.c.vx * this.dir * 0.0012, -0.2, 0.3) + this.sulk * 0.25;
    this.earV += ((earWant - this.ear) * 90 - this.earV * 9) * dt; this.ear += this.earV * dt;
    for (const k of ['joy', 'blush', 'sneeze', 'rumbling']) this[k] = Math.max(0, this[k] - dt * (k === 'sneeze' ? 1.4 : 0.35));
    this.wag = Math.max(0, this.wag - dt * 0.25);
    let ex = this.dir * 3, ey = 0;
    if (this.lookAt) { const dx = this.lookAt.x - this.head.x, dy = this.lookAt.y - this.head.y, d = Math.hypot(dx, dy) || 1; ex = (dx / d) * 5; ey = (dy / d) * 5; }
    this.eye.x = lerp(this.eye.x, ex, ease(9, dt)); this.eye.y = lerp(this.eye.y, ey, ease(9, dt));
  }
}

// ---------- Drawing ----------
const INK = '#3d2c45';
export const GREY = { base: '#a9a6bd', light: '#cfcbdc', dark: '#817c9b', deep: '#69638a', pink: '#eab4bd', pink2: '#d98c9f' };
function blob(ctx, pts) {
  const n = pts.length;
  ctx.beginPath();
  let a = pts[n - 1], b = pts[0];
  ctx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2);
  for (let i = 0; i < n; i++) { a = pts[i]; b = pts[(i + 1) % n]; ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); }
  ctx.closePath();
}
// A tapering tube along some points.
export function tube(ctx, pts, r0, r1, fill, line = 4) {
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, r = lerp(r0, r1, i / (n - 1));
    L.push([pts[i].x - (dy / d) * r, pts[i].y + (dx / d) * r]); R.push([pts[i].x + (dy / d) * r, pts[i].y - (dx / d) * r]);
  }
  const walk = (s) => { for (let i = 1; i < n; i++) ctx.quadraticCurveTo(s[i - 1][0], s[i - 1][1], (s[i - 1][0] + s[i][0]) / 2, (s[i - 1][1] + s[i][1]) / 2); ctx.lineTo(s[n - 1][0], s[n - 1][1]); };
  const e = pts[n - 1], q = pts[n - 2], ea = Math.atan2(e.y - q.y, e.x - q.x);
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); walk(L);
  ctx.arc(e.x, e.y, r1, ea + Math.PI / 2, ea - Math.PI / 2, true);
  R.reverse(); ctx.lineTo(R[0][0], R[0][1]); walk(R);
  ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke(); }
}
function leg(ctx, x0, y0, x1, y1, w, far) {
  ctx.fillStyle = far ? GREY.dark : GREY.base; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x0 - w, y0); ctx.quadraticCurveTo(x1 - w * 0.8, (y0 + y1) / 2, x1 - w * 1.02, y1 - 7); ctx.quadraticCurveTo(x1 - w, y1, x1 - w * 0.8, y1);
  ctx.lineTo(x1 + w * 0.8, y1); ctx.quadraticCurveTo(x1 + w, y1, x1 + w * 1.02, y1 - 7); ctx.quadraticCurveTo(x1 + w * 0.8, (y0 + y1) / 2, x0 + w, y0); ctx.fill(); ctx.stroke();
}
function toes(ctx, x, y, w, dir) {
  ctx.fillStyle = '#f08ea2'; ctx.strokeStyle = '#a24f6c'; ctx.lineWidth = 2;
  for (const o of [-0.48, 0.02, 0.5]) { ctx.beginPath(); ctx.ellipse(x + o * w + dir * w * 0.16, y - 6, w * 0.2, 6.5, 0, Math.PI, 2 * Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke(); }
}
// One ear, hinged at (x, y). dir is which way it hangs out.
export function drawEar(ctx, x, y, s, dir, swing = 0, far = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s); ctx.rotate(swing);
  ctx.beginPath(); ctx.moveTo(4, -40); ctx.bezierCurveTo(40, -82, 104, -72, 108, -14); ctx.bezierCurveTo(112, 34, 78, 88, 42, 84); ctx.bezierCurveTo(18, 80, 8, 44, 2, 24); ctx.closePath();
  ctx.fillStyle = far ? GREY.dark : GREY.base; ctx.strokeStyle = INK; ctx.lineWidth = 4 / s; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, -32); ctx.bezierCurveTo(46, -60, 90, -54, 92, -12); ctx.bezierCurveTo(94, 26, 70, 68, 46, 66); ctx.bezierCurveTo(28, 62, 22, 34, 16, 14); ctx.closePath();
  ctx.fillStyle = far ? '#c8899c' : GREY.pink; ctx.fill();
  ctx.strokeStyle = 'rgba(190,104,128,.45)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(30, -18); ctx.quadraticCurveTo(64, -30, 78, 0); ctx.moveTo(30, 2); ctx.quadraticCurveTo(54, 2, 62, 30); ctx.stroke();
  ctx.restore();
}
export function drawTailTip(ctx, x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#5b4a63'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-4, -5); ctx.quadraticCurveTo(20, -16, 34, 2); ctx.quadraticCurveTo(24, 4, 30, 12); ctx.quadraticCurveTo(12, 14, -4, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
export function drawTrunk(ctx, m) {
  const g = GREY.base; tube(ctx, m.trunk, 29, 14, g);
  ctx.strokeStyle = 'rgba(105,99,138,.55)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 2; i < TRUNK - 1; i++) {
    const a = m.trunk[i - 1], b = m.trunk[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (-(b.y - a.y) / d) * m.face, ny = ((b.x - a.x) / d) * m.face, r = lerp(29, 14, i / (TRUNK - 1)) - 4, p = m.trunk[i];
    ctx.beginPath(); ctx.moveTo(p.x - nx * r, p.y - ny * r); ctx.quadraticCurveTo(p.x + (b.x - a.x) * 0.12, p.y + (b.y - a.y) * 0.12, p.x + nx * r * 0.1, p.y + ny * r * 0.1); ctx.stroke();
  }
  const t = m.tip, q = m.trunk[TRUNK - 2], a = Math.atan2(t.y - q.y, t.x - q.x);
  ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(a); ctx.fillStyle = GREY.pink2; ctx.beginPath(); ctx.ellipse(8, 0, 5, 9, 0, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(9, -3.5, 1.8, 2.3, 0, 0, 7); ctx.ellipse(9, 3.5, 1.8, 2.3, 0, 0, 7); ctx.fill(); ctx.restore();
}
function eye(ctx, x, y, m, s = 1) {
  const shut = Math.max(m.blink, m.shut, m.holding ? 1 : 0, m.joy > 0.6 ? 1 : 0);
  ctx.strokeStyle = INK; ctx.lineCap = 'round';
  if (shut > 0.6) {
    const up = m.joy > 0.6 && !m.shut && !m.holding ? -1 : 1;
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 12 * s, y); ctx.quadraticCurveTo(x, y + 9 * up, x + 12 * s, y); ctx.stroke();
    ctx.lineWidth = 2.5; for (const o of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(x + o * s, y + 4 * up); ctx.lineTo(x + o * 1.45 * s, y + (4 + 7) * up); ctx.stroke(); }
    return;
  }
  ctx.fillStyle = '#fffaf0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, 12 * s, 14 * (1 - shut * 0.7), 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#33223c'; ctx.beginPath(); ctx.arc(x + m.eye.x, y + m.eye.y * 0.8, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + m.eye.x + 2.4, y + m.eye.y * 0.8 - 2.6, 2.5, 0, 7); ctx.fill();
  ctx.lineWidth = 3; for (const o of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(x + o * 8 * s, y - 12); ctx.lineTo(x + (o * 13 + 2 * m.dir) * s, y - 21 + Math.abs(o) * 3); ctx.stroke(); }
}

// Body, then whatever is worn on it, then the head. The caller puts things in between.
export function drawBody(ctx, m, { legs = true, tail = true } = {}) {
  const { c, pts, p } = m;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const show = legs && p.legs > 0.45, w = 31 * Math.sqrt(p.rx / 142);
  if (show) for (const i of [0, 2]) { const f = m.feet[i]; leg(ctx, lerp(f.x, c.x, 0.1), c.y + p.ry * 0.3, f.x, f.y - 7, w * 0.94, true); toes(ctx, f.x, f.y - 7, w * 0.94, m.face); }
  const L = m.tail; if (tail) tube(ctx, L, 9, 4.5, GREY.dark, 3.5); const e = L[TAIL - 1], q = L[TAIL - 2]; if (tail) drawTailTip(ctx, e.x, e.y, Math.atan2(e.y - q.y, e.x - q.x));
  blob(ctx, pts);
  const g = ctx.createRadialGradient(c.x - 30, c.y - p.ry * 0.75, 12, c.x, c.y, p.rx * 1.35);
  g.addColorStop(0, '#d5d1e2'); g.addColorStop(0.45, GREY.base); g.addColorStop(1, '#8580a2');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(92,80,130,.2)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + p.ry * 1.02, p.rx * 1.1, p.ry * 0.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,250,255,.2)'; ctx.beginPath(); ctx.ellipse(c.x - 22 * m.face, c.y - p.ry * 0.7, p.rx * 0.56, p.ry * 0.2, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(96,88,128,.42)'; ctx.lineWidth = 3;
  const k = m.face;
  ctx.beginPath(); ctx.moveTo(c.x + 62 * k, c.y - p.ry * 0.6); ctx.quadraticCurveTo(c.x + 84 * k, c.y, c.x + 58 * k, c.y + p.ry * 0.55);
  ctx.moveTo(c.x - 78 * k, c.y - p.ry * 0.5); ctx.quadraticCurveTo(c.x - 60 * k, c.y - 8, c.x - 82 * k, c.y + p.ry * 0.35);
  ctx.moveTo(c.x - 94 * k, c.y - p.ry * 0.3); ctx.quadraticCurveTo(c.x - 82 * k, c.y - 4, c.x - 98 * k, c.y + p.ry * 0.2); ctx.stroke();
  ctx.restore();
  if (m.rumbling > 0) { ctx.strokeStyle = 'rgba(120,70,110,' + Math.min(0.7, m.rumbling) + ')'; ctx.lineWidth = 4; for (let i = 0; i < 3; i++) { const r = 22 + ((m.t * 50 + i * 22) % 66); ctx.beginPath(); ctx.arc(c.x - 10 * k, c.y + 24, r, -0.7, 0.7); ctx.stroke(); ctx.beginPath(); ctx.arc(c.x - 10 * k, c.y + 24, r, Math.PI - 0.7, Math.PI + 0.7); ctx.stroke(); } }
  if (show) for (const i of [1, 3]) {
    const f = m.feet[i]; leg(ctx, lerp(f.x, c.x, 0.08), c.y + p.ry * 0.5, f.x, f.y + 2, w, false); toes(ctx, f.x, f.y + 2, w, m.face);
    ctx.fillStyle = GREY.base; ctx.beginPath(); ctx.ellipse(lerp(f.x, c.x, 0.08), c.y + p.ry * 0.48, w * 0.94, p.ry * 0.28, 0, 0, 7); ctx.fill();
  } else if (legs && p.legs > 0.1) { // sitting: two feet stuck out in front
    for (const o of [0.34, -0.3]) { const fx = c.x + (p.rx * 0.5 * (o > 0 ? 1 : 0.1) + o * 40) * k, fy = m.ground - 24; ctx.fillStyle = GREY.base; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(fx, fy, 30, 25, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#f08ea2'; for (const a of [-2.2, -1.57, -0.94]) { ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 20, fy + Math.sin(a) * 16, 5.5, 0, 7); ctx.fill(); } }
  }
  ctx.restore();
}
export function drawHead(ctx, m, { trunk = true, ears = true, face = true, wear = null } = {}) {
  const h = m.head, f = m.face, wide = Math.max(0.35, Math.abs(f));
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (ears) { ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.a); drawEar(ctx, 20 * f, -8, 0.72, Math.sign(f) || 1, -0.5 + m.ear * 0.5, true); ctx.restore(); }
  ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.a); ctx.scale(1 + m.puff * 0.05, 1 + m.puff * 0.03);
  const g = ctx.createRadialGradient(-10 * f, -40, 8, 0, 0, 92); g.addColorStop(0, '#dad6e6'); g.addColorStop(0.5, GREY.base); g.addColorStop(1, '#8f8aab');
  ctx.beginPath(); ctx.moveTo(-58 * f, 20); ctx.bezierCurveTo(-76 * f, -50, -34 * f, -80, 6 * f, -74); ctx.bezierCurveTo(46 * f, -72, 74 * f, -36, 74 * f, 2); ctx.bezierCurveTo(78 * f, 44, 36 * f, 70, -2 * f, 64); ctx.bezierCurveTo(-34 * f, 62, -52 * f, 44, -58 * f, 20); ctx.closePath();
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
  ctx.lineWidth = 3.5; ctx.beginPath(); for (const o of [-8, 0, 9]) { ctx.moveTo((6 + o) * f, -73); ctx.quadraticCurveTo((8 + o * 1.4) * f, -86, (2 + o * 2.3) * f, -94 + Math.abs(o) * 0.6); } ctx.stroke();
  if (face) {
    const mx = 30 * f; // smile, tusk, cheek
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath();
    if (m.sulk > 0.4) { ctx.moveTo(mx - 24 * f, 50); ctx.quadraticCurveTo(mx - 6 * f, 38, mx + 10 * f, 46); } else { ctx.moveTo(mx - 28 * f, 38); ctx.quadraticCurveTo(mx - 10 * f, 58 + m.joy * 6, mx + 10 * f, 46); } ctx.stroke();
    ctx.fillStyle = `rgba(240,132,150,${0.42 + m.blush * 0.35 + m.puff * 0.3})`; ctx.beginPath(); ctx.ellipse(4 * f, 24, 17 * wide + m.puff * 6, 11 + m.puff * 5, 0, 0, 7); ctx.fill();
    eye(ctx, 26 * f, -14, m, wide); if (wide > 0.5) eye(ctx, 60 * f, -14, m, 0.62);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; const br = m.sulk * 8 - m.joy * 5 - m.holding * 6; ctx.beginPath(); ctx.moveTo(12 * f, -40 - br * 0.4 + m.sulk * 2); ctx.quadraticCurveTo(26 * f, -47 + br, 40 * f, -40 + br * 0.9); ctx.stroke();
  }
  ctx.restore();
  if (trunk) {
    drawTrunk(ctx, m);
    const mo = m.mouth; ctx.save(); ctx.translate(mo.x, mo.y); ctx.rotate(h.a); ctx.fillStyle = GREY.base; ctx.beginPath(); ctx.ellipse(-3 * f, -7, 25, 21, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff4dd'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-27 * f, 8); ctx.quadraticCurveTo(-22 * f, 36, 2 * f, 37); ctx.quadraticCurveTo(-8 * f, 22, -11 * f, 9); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  wear?.();
  if (ears) { ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.a); drawEar(ctx, -18 * f, -12, 0.98, -(Math.sign(f) || 1), -0.05 - m.ear * 0.5 - m.puff * 0.1); ctx.restore(); }
  ctx.restore();
}
