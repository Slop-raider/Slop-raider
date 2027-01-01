// One long piece of red yarn: corner wrapping around furniture, slack, and tension.
// Uses only + - * / and sqrt so browser and server stay bit-for-bit identical.
import { sincos } from './phys.mjs';
import { FLOOR, TILT, topAt } from './room.mjs';

export const SPOOL = 1060;        // total length of red yarn on the ball
export const SLACK_SET = 20;      // small curl of slack left when tying two things together
const PAD = 2.5;                  // outward offset so waypoints sit just outside corners
const MAX_PTS = 12;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist = (x, y) => Math.sqrt(x * x + y * y);
const cross2 = (ax, ay, bx, by) => ax * by - ay * bx;

// Convex furniture obstacles the yarn can wrap around (clockwise corners, y down).
// Top edges sit slightly below resting surfaces so standing items start outside them.
function rect(id, x0, y0, x1, y1) {
  return {
    id,
    v: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
    out: [[-PAD, -PAD], [PAD, -PAD], [PAD, PAD], [-PAD, PAD]],
    x0, y0, x1, y1,
  };
}
function shelfObs() {
  const x0 = 600, x1 = 1020, y0L = topAt('shelf', x0) + 3, y0R = topAt('shelf', x1) + 3;
  const v = [[x0, y0L], [x1, y0R], [x1, y0R + 15], [x0, y0L + 15]];
  return {
    id: 'shelf',
    v,
    out: [[-PAD, -PAD], [PAD, -PAD], [PAD, PAD], [-PAD, PAD]],
    x0, y0: y0L, x1, y1: y0R + 15,
  };
}

export const OBSTACLES = [
  rect('sill', 50, 493, 330, 509),
  shelfObs(),
  rect('high', 1215, 246, 1405, 260),
  rect('footpost', 598, 634, 620, FLOOR + 20),
  rect('headpost', 1046, 548, 1072, FLOOR + 20),
  rect('nightstand', 1066, 645, 1196, FLOOR + 20),
  rect('dresser', 1262, 473, 1468, FLOOR + 20),
  rect('basket', 168, 750, 282, FLOOR + 20),
];

// Anchor world position for any endpoint kind: item, cat, dog, curtain, wreck, dropped.
export function anchorPos(n, end) {
  if (end.kind === 'item') {
    const b = end.b;
    const [S, C] = sincos(b.a);
    return [b.x + end.lx * C - end.ly * S, b.y + end.lx * S + end.ly * C];
  }
  if (end.kind === 'cat') return n.catMouth();
  if (end.kind === 'dog') return n.dogCollar();
  if (end.kind === 'curtain') return [n.curtain.x, n.curtain.y];
  return [end.x, end.y];
}

// Local grab point on an item so the loop catches its handle/neck/upper body nicely.
export function itemLocal(b) {
  const s = b.shape;
  if (!s.v) return [0, 0];
  const lx = b.item === 'flatbook' ? 28 : 0;
  const ly = s.top + (s.bottom - s.top) * (b.item === 'flatbook' ? 0.35 : 0.28);
  return [lx, ly];
}

export function sameAnchor(a, b) {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'item') return a.b === b.b;
  return a.kind === 'curtain' || a.kind === 'dog' || a.kind === 'cat';
}

// Does segment AB intersect convex polygon v (strictly entering its interior)?
function segHitsPoly(ax, ay, bx, by, o) {
  const minX = ax < bx ? ax : bx, maxX = ax > bx ? ax : bx;
  const minY = ay < by ? ay : by, maxY = ay > by ? ay : by;
  if (maxX < o.x0 || minX > o.x1 || maxY < o.y0 || minY > o.y1) return false;
  // Liang-Barsky / Cyrus-Beck clipping against clockwise edges (inward normal is (-ey, ex) in y-down).
  const dx = bx - ax, dy = by - ay;
  let t0 = 0, t1 = 1;
  const v = o.v, m = v.length;
  for (let i = 0; i < m; i++) {
    const p = v[i], q = v[(i + 1) % m];
    const ex = q[0] - p[0], ey = q[1] - p[1];
    // Outward normal for clockwise polygon in y-down coords: (ey, -ex).
    const nx = ey, ny = -ex;
    const num = (ax - p[0]) * nx + (ay - p[1]) * ny;
    const den = dx * nx + dy * ny;
    if (den === 0) {
      if (num >= -0.5) return false;
    } else {
      const t = -num / den;
      if (den < 0) { if (t > t0) t0 = t; }
      else { if (t < t1) t1 = t; }
      if (t0 > t1 - 1e-4) return false;
    }
  }
  return t1 - t0 > 0.01 && t0 < 0.99 && t1 > 0.01;
}

function pointInPoly(x, y, o) {
  if (x < o.x0 || x > o.x1 || y < o.y0 || y > o.y1) return false;
  const v = o.v, m = v.length;
  for (let i = 0; i < m; i++) {
    const p = v[i], q = v[(i + 1) % m];
    if ((x - p[0]) * (q[1] - p[1]) - (y - p[1]) * (q[0] - p[0]) > 0.5) return false;
  }
  return true;
}

// Pick the best corner of obstacle o to wrap segment A->B around, preferring shortest valid detour.
function pickCorner(ax, ay, bx, by, pax, pay, pbx, pby, o) {
  const mx = (pax + pbx) * 0.5, my = (pay + pby) * 0.5;
  const dx = bx - ax, dy = by - ay;
  const prevSide = cross2(dx, dy, mx - ax, my - ay);
  let best = null, bestScore = 1e18;
  for (let i = 0; i < o.v.length; i++) {
    const cx = o.v[i][0] + o.out[i][0], cy = o.v[i][1] + o.out[i][1];
    if (cy > FLOOR + 4) continue; // never wrap underground
    const da = dist(cx - ax, cy - ay), db = dist(bx - cx, by - cy);
    if (da < 8 || db < 8) continue;
    const cSide = cross2(dx, dy, cx - ax, cy - ay);
    const sameSide = prevSide === 0 || (cSide * prevSide >= 0);
    // Shortest detour wins; slight preference for the side the rope swept from.
    const score = da + db + (sameSide ? 0 : 45);
    if (score < bestScore) {
      bestScore = score;
      const bend = cross2(cx - ax, cy - ay, bx - cx, by - cy);
      best = { x: cx, y: cy, obs: o.id, side: bend >= 0 ? 1 : -1 };
    }
  }
  return best;
}

export function ropePoints(n, s) {
  const a = anchorPos(n, s.a), b = anchorPos(n, s.b);
  const pts = [a];
  for (const p of s.pts) pts.push([p.x, p.y]);
  pts.push(b);
  return pts;
}

export function ropeLength(pts) {
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) total += dist(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  return total;
}

// Wrap around any furniture corners the string sweeps across, and unwrap corners it lifts off.
export function updateWrap(n, s) {
  const a = anchorPos(n, s.a), b = anchorPos(n, s.b);
  const pa = s.prevA || a, pb = s.prevB || b;
  let wrapped = false;

  // 1. Unwrap any corner where the bend straightened past 180 degrees.
  for (let pass = 0; pass < 4; pass++) {
    let removed = false;
    for (let i = 0; i < s.pts.length; i++) {
      const prev = i === 0 ? a : [s.pts[i - 1].x, s.pts[i - 1].y];
      const curr = s.pts[i];
      const next = i === s.pts.length - 1 ? b : [s.pts[i + 1].x, s.pts[i + 1].y];
      const bend = cross2(curr.x - prev[0], curr.y - prev[1], next[0] - curr.x, next[1] - curr.y);
      const dPrev = dist(curr.x - prev[0], curr.y - prev[1]);
      const dNext = dist(next[0] - curr.x, next[1] - curr.y);
      if (dPrev < 6 || dNext < 6 || bend * curr.side < -10) {
        const obs = OBSTACLES.find((o) => o.id === curr.obs);
        if (!obs || !segHitsPoly(prev[0], prev[1], next[0], next[1], obs) || dPrev < 6 || dNext < 6) {
          s.pts.splice(i, 1);
          removed = true;
          break;
        }
      }
    }
    if (!removed) break;
  }

  // 2. Wrap any segment that now crosses an obstacle.
  for (let pass = 0; pass < 3 && s.pts.length < MAX_PTS; pass++) {
    let added = false;
    const count = s.pts.length + 1;
    for (let i = 0; i < count; i++) {
      const u = i === 0 ? a : [s.pts[i - 1].x, s.pts[i - 1].y];
      const v = i === count - 1 ? b : [s.pts[i].x, s.pts[i].y];
      const pu = i === 0 ? pa : u;
      const pv = i === count - 1 ? pb : v;
      if (dist(v[0] - u[0], v[1] - u[1]) < 14) continue;
      for (const o of OBSTACLES) {
        if (pointInPoly(u[0], u[1], o) || pointInPoly(v[0], v[1], o)) continue;
        if (!segHitsPoly(u[0], u[1], v[0], v[1], o)) continue;
        const c = pickCorner(u[0], u[1], v[0], v[1], pu[0], pu[1], pv[0], pv[1], o);
        if (!c) continue;
        // Avoid duplicating an adjacent identical corner.
        const dupPrev = i > 0 && dist(s.pts[i - 1].x - c.x, s.pts[i - 1].y - c.y) < 10;
        const dupNext = i < s.pts.length && dist(s.pts[i].x - c.x, s.pts[i].y - c.y) < 10;
        if (dupPrev || dupNext) continue;
        s.pts.splice(i, 0, c);
        added = true;
        wrapped = true;
        break;
      }
      if (added) break;
    }
    if (!added) break;
  }

  s.prevA = a;
  s.prevB = b;
  return wrapped;
}

// Compute effective velocity along u and inverse mass of an endpoint.
function endProps(n, end, ux, uy) {
  if (end.kind === 'item') {
    const b = end.b;
    if (b.gone) return { v: 0, invM: 0, maxJ: 0 };
    const [ax, ay] = anchorPos(n, end);
    const rx = ax - b.x, ry = ay - b.y;
    const rc = rx * uy - ry * ux;
    const vx = b.vx - b.w * ry, vy = b.vy + b.w * rx;
    return { v: vx * ux + vy * uy, invM: b.im + b.ii * rc * rc, rx, ry, rc, b };
  }
  if (end.kind === 'dog') return { v: n.dog.vx * ux, invM: 0 };
  if (end.kind === 'curtain') return { v: n.curtain.vx * ux + n.curtain.vy * uy, invM: 0.06 };
  if (end.kind === 'cat') return { v: n.catVx * ux + n.catVy * uy, invM: n.cat.jump ? 0.04 : 0.28 };
  return { v: 0, invM: 0 }; // wreck or dropped
}

// Solve string tension for one physics substep h. Returns { taut, stretch, tension, uA, uB }.
export function solveString(n, s, h) {
  if (!s || (s.state !== 'paying' && s.state !== 'linked')) return null;
  if (s.b.kind === 'dropped') return { taut: false, stretch: 0, tension: 0 };
  const pts = ropePoints(n, s);
  const nowLen = ropeLength(pts);
  const stretch = nowLen - s.len;
  s.nowLen = nowLen;
  s.slack = s.len - nowLen;
  if (stretch <= 0) {
    s.taut = false;
    s.tension = 0;
    return { taut: false, stretch: 0, tension: 0 };
  }

  const p0 = pts[0], p1 = pts[1];
  const pm = pts[pts.length - 1], pm1 = pts[pts.length - 2];
  const dA = dist(p1[0] - p0[0], p1[1] - p0[1]) || 1;
  const dB = dist(pm1[0] - pm[0], pm1[1] - pm[1]) || 1;
  const uAx = (p1[0] - p0[0]) / dA, uAy = (p1[1] - p0[1]) / dA;
  const uBx = (pm1[0] - pm[0]) / dB, uBy = (pm1[1] - pm[1]) / dB;

  // Wake any sleeping items attached to the taut string.
  if (s.a.kind === 'item' && !s.a.b.gone) n.space.wake(s.a.b);
  if (s.b.kind === 'item' && !s.b.b.gone) n.space.wake(s.b.b);

  const A = endProps(n, s.a, uAx, uAy);
  const B = endProps(n, s.b, uBx, uBy);
  const invSum = A.invM + B.invM;
  if (invSum <= 0) {
    s.taut = true;
    s.tension = stretch * 80;
    return { taut: true, stretch, tension: s.tension, uA: [uAx, uAy], uB: [uBx, uBy] };
  }

  // Rate of length increase: -(vA·uA + vB·uB).
  const vSep = -(A.v + B.v);
  const bias = (stretch / h) * 0.32;
  let maxForce = 5600;
  if (s.a.kind === 'curtain' || s.b.kind === 'curtain') {
    maxForce = n.curtain.blow > 0.08 ? 3800 * (0.4 + 0.6 * n.curtain.blow) : 520;
  }
  const j = clamp((vSep + bias) / invSum, 0, maxForce * h);
  if (j > 0) {
    if (s.a.kind === 'item' && !s.a.b.gone) {
      const b = s.a.b;
      b.vx += j * uAx * b.im;
      b.vy += j * uAy * b.im;
      b.w += j * A.rc * b.ii;
      b.near = Math.max(b.near, s.nearTick || 0); b.who = 'me';
    }
    if (s.b.kind === 'item' && !s.b.b.gone) {
      const b = s.b.b;
      b.vx += j * uBx * b.im;
      b.vy += j * uBy * b.im;
      b.w += j * B.rc * b.ii;
      b.near = Math.max(b.near, s.nearTick || 0); b.who = 'me';
    }
    if (s.a.kind === 'curtain') { n.curtain.x += j * uAx * 0.015; n.curtain.y += j * uAy * 0.01; }
    if (s.b.kind === 'curtain') { n.curtain.x += j * uBx * 0.015; n.curtain.y += j * uBy * 0.01; }
  }

  const tension = j / h;
  s.taut = true;
  s.tension = tension;
  if (tension > 180) s.pulled = true;
  return { taut: true, stretch, tension, uA: [uAx, uAy], uB: [uBx, uBy] };
}
