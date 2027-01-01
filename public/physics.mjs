// Small rigid bodies that pile up: convex shapes, stacked contacts, and a hand that pulls.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Body {
  constructor(hull, { mass = 1, x = 0, y = 0, a = 0, fixed = false, grip = 0.5, bounce = 0.04, tag = '' } = {}) {
    let area = 0, cx = 0, cy = 0, inertia = 0;
    for (let i = 0; i < hull.length; i++) { const [ax, ay] = hull[i], [bx, by] = hull[(i + 1) % hull.length], k = ax * by - ay * bx; area += k / 2; cx += (ax + bx) * k / 6; cy += (ay + by) * k / 6; }
    if (area < 0) { hull = [...hull].reverse(); area = -area; cx = -cx; cy = -cy; }
    cx /= area; cy /= area;
    const pts = hull.map(([u, v]) => [u - cx, v - cy]);
    for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; inertia += (ax * by - ay * bx) * (ax * ax + ax * bx + bx * bx + ay * ay + ay * by + by * by) / 12; }
    // The drawing is centred on the hull's own origin, which may differ from the centre of mass.
    Object.assign(this, { pts, ox: cx, oy: cy, x: x + cx, y: y + cy, a, vx: 0, vy: 0, w: 0, fixed, grip, bounce, tag, mass, im: fixed ? 0 : 1 / mass, ii: fixed ? 0 : area / (mass * inertia * 1.15), verts: [], norms: [], held: false, ghost: 0, still: 0 });
    this.radius = Math.max(...pts.map(([u, v]) => Math.hypot(u, v)));
    this.place();
  }
  place() {
    const c = Math.cos(this.a), s = Math.sin(this.a), { pts, verts, norms } = this, n = pts.length;
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
    for (let i = 0; i < n; i++) { const x = this.x + pts[i][0] * c - pts[i][1] * s, y = this.y + pts[i][0] * s + pts[i][1] * c; verts[i] = [x, y]; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
    for (let i = 0; i < n; i++) { const p = verts[i], q = verts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], k = Math.hypot(dx, dy) || 1; norms[i] = [dy / k, -dx / k]; }
    this.l = l; this.r = r; this.t = t; this.b = b;
  }
  // Where the drawing's middle is now.
  get mid() { const c = Math.cos(this.a), s = Math.sin(this.a); return [this.x - this.ox * c + this.oy * s, this.y - this.ox * s - this.oy * c]; }
  has(x, y, slack = 0) { return this.norms.every((n, i) => (x - this.verts[i][0]) * n[0] + (y - this.verts[i][1]) * n[1] <= slack); }
  local(x, y) { const c = Math.cos(this.a), s = Math.sin(this.a), dx = x - this.x, dy = y - this.y; return [dx * c + dy * s, -dx * s + dy * c]; }
  world([u, v]) { const c = Math.cos(this.a), s = Math.sin(this.a); return [this.x + u * c - v * s, this.y + u * s + v * c]; }
}

function deepest(A, B) { // the face of A that B pokes through least
  let best = -Infinity, face = 0;
  for (let i = 0; i < A.verts.length; i++) {
    const n = A.norms[i], v = A.verts[i];
    let low = Infinity;
    for (const q of B.verts) { const d = (q[0] - v[0]) * n[0] + (q[1] - v[1]) * n[1]; if (d < low) low = d; }
    if (low > best) { best = low; face = i; }
  }
  return [best, face];
}
export function touch(A, B) {
  if (A.r < B.l || B.r < A.l || A.b < B.t || B.b < A.t) return null;
  const [da, fa] = deepest(A, B); if (da > 0) return null;
  const [db, fb] = deepest(B, A); if (db > 0) return null;
  const flip = db > da * 0.95 + 0.4, R = flip ? B : A, I = flip ? A : B, f = flip ? fb : fa, n = R.norms[f];
  let g = 0, most = Infinity;
  for (let i = 0; i < I.norms.length; i++) { const d = I.norms[i][0] * n[0] + I.norms[i][1] * n[1]; if (d < most) { most = d; g = i; } }
  const r1 = R.verts[f], r2 = R.verts[(f + 1) % R.verts.length], tx = -n[1], ty = n[0];
  let p = I.verts[g], q = I.verts[(g + 1) % I.verts.length];
  const s1 = r1[0] * tx + r1[1] * ty, s2 = r2[0] * tx + r2[1] * ty, lo = Math.min(s1, s2), hi = Math.max(s1, s2);
  const cut = (a, b) => { const sa = a[0] * tx + a[1] * ty, sb = b[0] * tx + b[1] * ty, want = clamp(sa, lo, hi); if (want === sa || Math.abs(sb - sa) < 1e-9) return a; const k = clamp((want - sa) / (sb - sa), 0, 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  const pc = cut(p, q), qc = cut(q, p), out = [];
  for (const [c, id] of [[pc, 0], [qc, 1]]) { const d = (c[0] - r1[0]) * n[0] + (c[1] - r1[1]) * n[1]; if (d <= 0) out.push({ x: c[0], y: c[1], d, id: (flip ? 1e4 : 0) + f * 100 + g * 2 + id, pn: 0, pt: 0 }); }
  return out.length ? { nx: flip ? -n[0] : n[0], ny: flip ? -n[1] : n[1], points: out } : null;
}

export class World {
  constructor({ gravity = 2300, ignore = () => false, onhit = () => {} } = {}) { Object.assign(this, { gravity, ignore, onhit, bodies: [], walls: [], pairs: new Map(), hand: null, ids: 0 }); }
  add(b) { b.id = ++this.ids; (b.fixed ? this.walls : this.bodies).push(b); return b; }
  remove(b) { this.bodies = this.bodies.filter((o) => o !== b); for (const [k, p] of this.pairs) if (p.A === b || p.B === b) this.pairs.delete(k); if (this.hand?.body === b) this.release(); }
  grab(body, x, y) { this.release(); body.held = true; this.hand = { body, grip: body.local(x, y), x, y, px: 0, py: 0, far: 0 }; }
  release() { const h = this.hand; if (h) { h.body.held = false; const v = Math.hypot(h.body.vx, h.body.vy), most = 1500; if (v > most) { h.body.vx *= most / v; h.body.vy *= most / v; } } this.hand = null; }

  step(dt) {
    const { bodies, walls, pairs, hand } = this, g = this.gravity;
    for (const b of bodies) {
      b.vy += g * dt;
      if (b.held) { b.w *= 1 - 7 * dt; b.w -= Math.sin(b.a) * 22 * dt; } else { const k = 1 - 0.35 * dt; b.vx *= k; b.w *= 1 - 0.9 * dt; }
    }
    const seen = new Set();
    for (let i = 0; i < bodies.length; i++) {
      const A = bodies[i];
      for (let j = i + 1; j < bodies.length + walls.length; j++) {
        const B = j < bodies.length ? bodies[j] : walls[j - bodies.length];
        if (A.r < B.l || B.r < A.l || A.b < B.t || B.b < A.t || this.ignore(A, B)) continue;
        const hit = touch(A, B); if (!hit) continue;
        const key = A.id * 4096 + B.id, old = pairs.get(key);
        seen.add(key);
        if (old) for (const c of hit.points) { const was = old.points.find((o) => o.id === c.id); if (was) { c.pn = was.pn; c.pt = was.pt; } }
        Object.assign(hit, { A, B, fresh: !old, mu: Math.sqrt(A.grip * B.grip), e: Math.max(A.bounce, B.bounce) });
        pairs.set(key, hit);
      }
    }
    for (const k of pairs.keys()) if (!seen.has(k)) pairs.delete(k);

    for (const h of pairs.values()) {
      const { A, B, nx, ny } = h;
      for (const c of h.points) {
        c.ax = c.x - A.x; c.ay = c.y - A.y; c.bx = c.x - B.x; c.by = c.y - B.y;
        const an = c.ax * ny - c.ay * nx, bn = c.bx * ny - c.by * nx, tx = -ny, ty = nx, at = c.ax * ty - c.ay * tx, bt = c.bx * ty - c.by * tx;
        c.mn = 1 / (A.im + B.im + A.ii * an * an + B.ii * bn * bn); c.mt = 1 / (A.im + B.im + A.ii * at * at + B.ii * bt * bt);
        const v = (B.vx - B.w * c.by - A.vx + A.w * c.ay) * nx + (B.vy + B.w * c.bx - A.vy - A.w * c.ax) * ny;
        c.bias = Math.min(420, 0.16 / dt * Math.max(0, -c.d - 0.7));
        if (v < -160 && h.fresh) c.bias = Math.max(c.bias, -v * h.e);
        if (h.fresh && v < -60) this.onhit(A, B, -v, c.x, c.y);
        this.push(A, B, c, nx * c.pn + tx * c.pt, ny * c.pn + ty * c.pt);
      }
    }
    if (hand) {
      const b = hand.body, m = b.mass;
      [hand.wx, hand.wy] = b.world(hand.grip);
      hand.rx = hand.wx - b.x; hand.ry = hand.wy - b.y;
      // Heavy things follow more slowly: that is most of what weight feels like.
      const hz = clamp(9.5 - m * 0.42, 3.2, 9), om = 2 * Math.PI * hz, d = 2 * m * 0.9 * om, k = m * om * om;
      hand.gamma = 1 / (dt * (d + dt * k)); hand.beta = dt * k * hand.gamma;
      const { rx, ry } = hand, k11 = b.im + b.ii * ry * ry + hand.gamma, k12 = -b.ii * rx * ry, k22 = b.im + b.ii * rx * rx + hand.gamma, det = k11 * k22 - k12 * k12;
      hand.inv = [k22 / det, -k12 / det, k11 / det];
      hand.cx = clamp((hand.wx - hand.x) * hand.beta, -2200, 2200); hand.cy = clamp((hand.wy - hand.y) * hand.beta, -2200, 2200);
      hand.px *= 0.95; hand.py *= 0.95; hand.most = (m + 3) * g * 4 * dt;
      b.vx += hand.px * b.im; b.vy += hand.py * b.im; b.w += b.ii * (rx * hand.py - ry * hand.px);
    }
    for (let it = 0; it < 9; it++) {
      if (hand) {
        const b = hand.body, { rx, ry } = hand, vx = b.vx - b.w * ry + hand.cx + hand.gamma * hand.px, vy = b.vy + b.w * rx + hand.cy + hand.gamma * hand.py, [i11, i12, i22] = hand.inv;
        let px = hand.px - (i11 * vx + i12 * vy), py = hand.py - (i12 * vx + i22 * vy);
        const l = Math.hypot(px, py); if (l > hand.most) { px *= hand.most / l; py *= hand.most / l; }
        const dx = px - hand.px, dy = py - hand.py; hand.px = px; hand.py = py;
        b.vx += dx * b.im; b.vy += dy * b.im; b.w += b.ii * (rx * dy - ry * dx);
      }
      for (const h of pairs.values()) {
        const { A, B, nx, ny } = h, tx = -ny, ty = nx;
        for (const c of h.points) {
          let dx = B.vx - B.w * c.by - A.vx + A.w * c.ay, dy = B.vy + B.w * c.bx - A.vy - A.w * c.ax;
          const pn = Math.max(0, c.pn + c.mn * (c.bias - dx * nx - dy * ny)), dn = pn - c.pn; c.pn = pn;
          this.push(A, B, c, nx * dn, ny * dn);
          dx = B.vx - B.w * c.by - A.vx + A.w * c.ay; dy = B.vy + B.w * c.bx - A.vy - A.w * c.ax;
          const most = h.mu * c.pn, pt = clamp(c.pt - c.mt * (dx * tx + dy * ty), -most, most), d = pt - c.pt; c.pt = pt;
          this.push(A, B, c, tx * d, ty * d);
        }
      }
    }
    for (const b of bodies) {
      const v = Math.hypot(b.vx, b.vy), most = 2600; if (v > most) { b.vx *= most / v; b.vy *= most / v; } b.w = clamp(b.w, -14, 14);
      // Things that have nearly stopped may as well stop.
      if (!b.held && v < 14 && Math.abs(b.w) < 0.12) { b.still += dt; if (b.still > 0.25) { b.vx *= 0.8; b.vy *= 0.8; b.w *= 0.8; } } else b.still = 0;
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
      b.place();
    }
  }
  push(A, B, c, ix, iy) {
    A.vx -= ix * A.im; A.vy -= iy * A.im; A.w -= A.ii * (c.ax * iy - c.ay * ix);
    B.vx += ix * B.im; B.vy += iy * B.im; B.w += B.ii * (c.bx * iy - c.by * ix);
  }
}
