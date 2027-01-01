// A small 2D rigid-body engine: convex polygons and circles, friction, tipping and rolling.
// The browser and the server must agree to the last bit, so nothing here uses a maths
// function whose answer may differ between engines: only + - * / and sqrt.
export const G = 1400;
const SUB = 2, H = 1 / 60 / SUB, ITER = 8, SLOP = 0.4;
const PI = 3.141592653589793;

export function sincos(a) {
  a -= Math.floor(a / (2 * PI) + 0.5) * 2 * PI;
  let flip = 1;
  if (a > PI / 2) { a = PI - a; flip = -1; } else if (a < -PI / 2) { a = -PI - a; flip = -1; }
  const q = a * a;
  return [
    a * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156)))))),
    flip * (1 - q / 2 * (1 - q / 12 * (1 - q / 30 * (1 - q / 56 * (1 - q / 90 * (1 - q / 132)))))),
  ];
}

// Points go clockwise on screen (y down). They are shifted so the centre of mass is at 0,0.
export function polygon(points) {
  let area = 0, cx = 0, cy = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const [x, y] = points[i], [X, Y] = points[(i + 1) % n], k = x * Y - X * y;
    area += k / 2; cx += (x + X) * k / 6; cy += (y + Y) * k / 6;
  }
  cx /= area; cy /= area;
  const v = points.map(([x, y]) => [x - cx, y - cy]);
  let inertia = 0;
  for (let i = 0; i < n; i++) {
    const [x, y] = v[i], [X, Y] = v[(i + 1) % n];
    inertia += (x * Y - X * y) * (x * x + x * X + X * X + y * y + y * Y + Y * Y) / 12;
  }
  let bottom = -1e9, top = 1e9, wide = 0;
  for (const [x, y] of v) { bottom = Math.max(bottom, y); top = Math.min(top, y); wide = Math.max(wide, Math.abs(x)); }
  return { v, unit: inertia / area, bottom, top, wide, off: [cx, cy] };
}
export const box = (w, h) => polygon([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]);
export const ball = (r) => ({ r, unit: r * r / 2, bottom: r, top: -r, wide: r, off: [0, 0] });

export class Space {
  constructor(onHit) { this.bodies = []; this.touch = new Map(); this.onHit = onHit; this.next = 1; }

  add(shape, o = {}) {
    const m = o.mass || 0;
    const b = {
      id: this.next++, shape, x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, fr: 0.5, re: 0.1, drag: 0,
      im: m ? 1 / m : 0, ii: m ? 1 / (m * shape.unit) : 0, mass: m,
      asleep: !!m && o.awake !== true, still: 0, gone: false, paw: false, soft: 0, tag: '',
      wv: shape.v ? shape.v.map(() => [0, 0]) : null, wn: shape.v ? shape.v.map(() => [0, 0]) : null,
      x0: 0, x1: 0, y0: 0, y1: 0, ...o,
    };
    this.pose(b);
    this.bodies.push(b);
    return b;
  }

  pose(b) {
    const s = b.shape;
    if (!s.v) { b.x0 = b.x - s.r; b.x1 = b.x + s.r; b.y0 = b.y - s.r; b.y1 = b.y + s.r; return; }
    const [S, C] = sincos(b.a), n = s.v.length;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < n; i++) {
      const [x, y] = s.v[i], p = b.wv[i];
      p[0] = b.x + x * C - y * S; p[1] = b.y + x * S + y * C;
      if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
    }
    for (let i = 0; i < n; i++) {
      const p = b.wv[i], q = b.wv[(i + 1) % n], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.sqrt(ex * ex + ey * ey);
      b.wn[i][0] = ey / l; b.wn[i][1] = -ex / l;
    }
    b.x0 = x0; b.x1 = x1; b.y0 = y0; b.y1 = y1;
  }

  wake(b) { if (b.im) { b.asleep = false; b.still = 0; } }
  wakeNear(x, y, r) { for (const b of this.bodies) if (b.im && b.x1 > x - r && b.x0 < x + r && b.y1 > y - r && b.y0 < y + r) this.wake(b); }
  remove(b) {
    b.gone = true;
    this.bodies = this.bodies.filter((o) => o !== b);
    this.wakeNear(b.x, b.y, 130);
  }

  // force(b) may change a waking body's speed before each half step; joint() pulls with the paw.
  step(force, joint) {
    for (let s = 0; s < SUB; s++) this.half(force, joint);
    for (const b of this.bodies) {
      if (!b.im || b.asleep) continue;
      if (b.vx * b.vx + b.vy * b.vy < 30 && b.w * b.w < 0.012) { if (++b.still > 24) { b.asleep = true; b.vx = b.vy = b.w = 0; } } else b.still = 0;
    }
  }

  half(force, joint) {
    const all = this.bodies;
    for (const b of all) if (b.im && !b.asleep) {
      b.vy += G * H;
      if (b.drag) { b.vx *= 1 - b.drag * H; b.w *= 1 - b.drag * H; }
      b.w *= 1 - 0.25 * H;
      force?.(b, H);
    }
    joint?.(H);
    const list = [], fresh = new Map(), hits = [];
    for (let i = 0; i < all.length; i++) {
      const A = all[i];
      for (let j = i + 1; j < all.length; j++) {
        const B = all[j];
        if ((!A.im || A.asleep) && (!B.im || B.asleep)) continue;
        if (A.x0 > B.x1 || B.x0 > A.x1 || A.y0 > B.y1 || B.y0 > A.y1) continue;
        if ((A.paw && !B.im) || (B.paw && !A.im)) continue;
        const m = collide(A, B);
        if (!m) continue;
        const key = A.id * 4096 + B.id, old = this.touch.get(key);
        m.A = A; m.B = B; m.old = !!old;
        if (A.im && A.asleep && (B.paw || speed(B) > 9)) this.wake(A);
        if (B.im && B.asleep && (A.paw || speed(A) > 9)) this.wake(B);
        for (const c of m.c) {
          const was = old?.c.find((o) => o.id === c.id);
          c.pn = was ? was.pn : 0; c.pt = was ? was.pt : 0;
          this.prepare(m, c);
        }
        if (!old) hits.push([A, B, m.fast, m.c[0].x, m.c[0].y]);
        fresh.set(key, m); list.push(m);
      }
    }
    this.touch = fresh;
    for (const m of list) for (const c of m.c) this.push(m, c, c.pn * m.nx - c.pt * m.ny, c.pn * m.ny + c.pt * m.nx);
    for (let it = 0; it < ITER; it++) for (const m of list) for (const c of m.c) this.solve(m, c);
    for (const b of all) if (b.im && !b.asleep) {
      const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (v > 1900) { b.vx *= 1900 / v; b.vy *= 1900 / v; }
      if (b.w > 25) b.w = 25; else if (b.w < -25) b.w = -25;
      b.x += b.vx * H; b.y += b.vy * H; b.a += b.w * H;
      this.pose(b);
    }
    for (const h of hits) if (h[2] > 30 && !h[0].gone && !h[1].gone) this.onHit?.(...h);
  }

  prepare(m, c) {
    const { A, B, nx, ny } = m, ia = A.asleep ? 0 : A.im, ib = B.asleep ? 0 : B.im, ja = A.asleep ? 0 : A.ii, jb = B.asleep ? 0 : B.ii;
    c.ax = c.x - A.x; c.ay = c.y - A.y; c.bx = c.x - B.x; c.by = c.y - B.y;
    const an = c.ax * ny - c.ay * nx, bn = c.bx * ny - c.by * nx, at = c.ax * nx + c.ay * ny, bt = c.bx * nx + c.by * ny;
    c.mn = 1 / (ia + ib + ja * an * an + jb * bn * bn || 1);
    c.mt = 1 / (ia + ib + ja * at * at + jb * bt * bt || 1);
    const vn = this.along(m, c, nx, ny);
    m.fast = Math.max(m.fast || 0, -vn);
    c.bias = Math.min(170, 0.2 / H * Math.max(0, -c.sep - SLOP));
    c.bounce = vn < -70 ? -vn * Math.max(A.re, B.re) : 0;
    m.fr = Math.sqrt(A.fr * B.fr);
  }
  along(m, c, nx, ny) {
    const { A, B } = m;
    return (B.vx - B.w * c.by - A.vx + A.w * c.ay) * nx + (B.vy + B.w * c.bx - A.vy - A.w * c.ax) * ny;
  }
  push(m, c, px, py) {
    const { A, B } = m;
    if (A.im && !A.asleep) { A.vx -= px * A.im; A.vy -= py * A.im; A.w -= A.ii * (c.ax * py - c.ay * px); }
    if (B.im && !B.asleep) { B.vx += px * B.im; B.vy += py * B.im; B.w += B.ii * (c.bx * py - c.by * px); }
  }
  solve(m, c) {
    const { nx, ny } = m;
    let d = c.mn * (-this.along(m, c, nx, ny) + Math.max(c.bias, c.bounce));
    const pn = Math.max(0, c.pn + d);
    d = pn - c.pn; c.pn = pn;
    this.push(m, c, d * nx, d * ny);
    d = -c.mt * this.along(m, c, -ny, nx);
    const most = m.fr * c.pn, pt = Math.max(-most, Math.min(most, c.pt + d));
    d = pt - c.pt; c.pt = pt;
    this.push(m, c, -d * ny, d * nx);
  }
}
const speed = (b) => b.vx * b.vx + b.vy * b.vy + b.w * b.w * 200;

// Each answers { nx, ny (from A to B), c: [{ x, y, sep, id }] } or null.
function collide(A, B) {
  if (A.wv && B.wv) return polyPoly(A, B);
  if (A.wv) return polyBall(A, B, 1);
  if (B.wv) return polyBall(B, A, -1);
  const dx = B.x - A.x, dy = B.y - A.y, r = A.shape.r + B.shape.r, q = dx * dx + dy * dy;
  if (q > r * r) return null;
  const d = Math.sqrt(q) || 1, nx = dx / d, ny = dy / d;
  return { nx, ny, c: [{ x: A.x + nx * A.shape.r, y: A.y + ny * A.shape.r, sep: d - r, id: 0 }] };
}
function polyBall(P, C, way) {
  const n = P.wv.length, r = C.shape.r;
  let best = -1e9, k = 0;
  for (let i = 0; i < n; i++) {
    const s = (C.x - P.wv[i][0]) * P.wn[i][0] + (C.y - P.wv[i][1]) * P.wn[i][1];
    if (s > r) return null;
    if (s > best) { best = s; k = i; }
  }
  const p = P.wv[k], q = P.wv[(k + 1) % n], ex = q[0] - p[0], ey = q[1] - p[1];
  const t = ((C.x - p[0]) * ex + (C.y - p[1]) * ey) / (ex * ex + ey * ey);
  let nx = P.wn[k][0], ny = P.wn[k][1], sep = best - r;
  if (best > 0 && (t < 0 || t > 1)) {
    const c = t < 0 ? p : q, dx = C.x - c[0], dy = C.y - c[1], d = Math.sqrt(dx * dx + dy * dy);
    if (d > r) return null;
    if (d > 1e-6) { nx = dx / d; ny = dy / d; sep = d - r; }
  }
  return { nx: nx * way, ny: ny * way, c: [{ x: C.x - nx * r, y: C.y - ny * r, sep, id: 0 }] };
}
function gap(A, B) {
  let best = -1e9, k = 0;
  for (let i = 0; i < A.wv.length; i++) {
    const nx = A.wn[i][0], ny = A.wn[i][1], px = A.wv[i][0], py = A.wv[i][1];
    let low = 1e9;
    for (const q of B.wv) { const s = (q[0] - px) * nx + (q[1] - py) * ny; if (s < low) low = s; }
    if (low > best) { best = low; k = i; if (low > 0) break; }
  }
  return [best, k];
}
function polyPoly(A, B) {
  const [sa, ka] = gap(A, B);
  if (sa > 0) return null;
  const [sb, kb] = gap(B, A);
  if (sb > 0) return null;
  const turn = sb > sa + 0.15, R = turn ? B : A, I = turn ? A : B, k = turn ? kb : ka;
  const nx = R.wn[k][0], ny = R.wn[k][1], r0 = R.wv[k], r1 = R.wv[(k + 1) % R.wv.length];
  let low = 1e9, j = 0;
  for (let i = 0; i < I.wn.length; i++) { const d = I.wn[i][0] * nx + I.wn[i][1] * ny; if (d < low) { low = d; j = i; } }
  let p = [I.wv[j][0], I.wv[j][1], 0], q = [I.wv[(j + 1) % I.wv.length][0], I.wv[(j + 1) % I.wv.length][1], 1];
  const tx = -ny, ty = nx;
  for (const [cx, cy, s, id] of [[r0[0], r0[1], 1, 2], [r1[0], r1[1], -1, 4]]) {
    const dp = ((p[0] - cx) * tx + (p[1] - cy) * ty) * s, dq = ((q[0] - cx) * tx + (q[1] - cy) * ty) * s;
    if (dp < 0 && dq < 0) return null;
    if (dp < 0 || dq < 0) {
      const t = dp / (dp - dq), c = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, id];
      if (dp < 0) p = c; else q = c;
    }
  }
  const c = [];
  for (const o of [p, q]) {
    const sep = (o[0] - r0[0]) * nx + (o[1] - r0[1]) * ny;
    if (sep <= 0) c.push({ x: o[0] - nx * sep / 2, y: o[1] - ny * sep / 2, sep, id: o[2] + (turn ? 8 : 0) + k * 16 + j * 256 });
  }
  return c.length ? { nx: turn ? -nx : nx, ny: turn ? -ny : ny, c } : null;
}
