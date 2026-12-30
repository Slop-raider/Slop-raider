// Deterministic 2D rigid-body stacking physics engine (SAT + 2-point contact clipping
// + Sequential Impulse solver + whole-tower structural balance & hinge topple).
// Coordinates: +x right, +y UP, ground grass at y = 0, foundation pedestal top at y = PEDESTAL_H.

import { buildBodyGeometry, getItemSpec } from './items.mjs';

export const GRAVITY = 14.0;
export const PEDESTAL_W = 6.6;
export const PEDESTAL_H = 0.7;
export const ACTIVE_LAYERS = 7;
export const SUBSTEPS = 2;
export const SOLVER_ITERS = 20;

const PEDESTAL_VERTS = [
  [-PEDESTAL_W / 2, 0],
  [PEDESTAL_W / 2, 0],
  [PEDESTAL_W / 2, PEDESTAL_H],
  [-PEDESTAL_W / 2, PEDESTAL_H],
];

const GROUND_VERTS = [
  [-60, -2.0],
  [60, -2.0],
  [60, 0],
  [-60, 0],
];

export const STATIC_GROUND = Object.freeze({
  id: -1,
  isStatic: true,
  isGround: true,
  x: 0, y: 0, a: 0,
  vx: 0, vy: 0, va: 0,
  invMass: 0, invInertia: 0,
  friction: 0.75, restitution: 0.15,
  worldVerts: GROUND_VERTS,
  aabb: { minX: -60, maxX: 60, minY: -2, maxY: 0 },
});

export const STATIC_PEDESTAL = Object.freeze({
  id: -2,
  isStatic: true,
  isPedestal: true,
  x: 0, y: 0, a: 0,
  vx: 0, vy: 0, va: 0,
  invMass: 0, invInertia: 0,
  friction: 0.88, restitution: 0.04,
  worldVerts: PEDESTAL_VERTS,
  aabb: { minX: -PEDESTAL_W / 2, maxX: PEDESTAL_W / 2, minY: 0, maxY: PEDESTAL_H },
});

export function createBody({
  id,
  type,
  x,
  y,
  a = 0,
  vx = 0,
  vy = 0,
  va = 0,
  glued = false,
  planked = false,
  ownerId = '',
  ownerName = 'GUEST',
  isBot = false,
  placedAt = 0,
  frozen = false,
}) {
  const geom = buildBodyGeometry(type, { planked, glued });
  const body = {
    id,
    type,
    x,
    y,
    a,
    vx,
    vy,
    va,
    mass: geom.mass,
    invMass: 1 / geom.mass,
    inertia: geom.inertia,
    invInertia: 1 / geom.inertia,
    friction: geom.friction,
    restitution: geom.restitution,
    verts: geom.verts,
    glued,
    planked,
    ownerId,
    ownerName,
    isBot,
    placedAt,
    frozen,
    isStatic: false,
    restingX: x,
    restingY: y,
    restingA: a,
    missed: false,
    worldVerts: [],
    aabb: { minX: 0, maxX: 0, minY: 0, maxY: 0 },
  };
  updateTransform(body);
  return body;
}

export function updateTransform(b) {
  const c = Math.cos(b.a);
  const s = Math.sin(b.a);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const wv = b.worldVerts;
  const verts = b.verts;
  wv.length = verts.length;
  for (let i = 0; i < verts.length; i++) {
    const lx = verts[i][0];
    const ly = verts[i][1];
    const wx = b.x + lx * c - ly * s;
    const wy = b.y + lx * s + ly * c;
    wv[i] = [wx, wy];
    if (wx < minX) minX = wx;
    if (wx > maxX) maxX = wx;
    if (wy < minY) minY = wy;
    if (wy > maxY) maxY = wy;
  }
  b.aabb.minX = minX;
  b.aabb.maxX = maxX;
  b.aabb.minY = minY;
  b.aabb.maxY = maxY;
}

function aabbOverlap(a, b) {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
}

// Find minimum separation axis from A's edges against B's vertices.
function findAxisLeastPenetration(vertsA, vertsB) {
  let bestDist = -Infinity;
  let bestIdx = -1;
  let bestNx = 0;
  let bestNy = 0;
  const nA = vertsA.length;
  const nB = vertsB.length;

  for (let i = 0; i < nA; i++) {
    const p1 = vertsA[i];
    const p2 = vertsA[(i + 1) % nA];
    const ex = p2[0] - p1[0];
    const ey = p2[1] - p1[1];
    const len = Math.hypot(ex, ey);
    if (len < 1e-8) continue;
    // Outward normal for CCW polygon: (ey, -ex) / len
    const nx = ey / len;
    const ny = -ex / len;

    // Support point on B in direction -normal
    let minProj = Infinity;
    for (let j = 0; j < nB; j++) {
      const q = vertsB[j];
      const proj = (q[0] - p1[0]) * nx + (q[1] - p1[1]) * ny;
      if (proj < minProj) minProj = proj;
    }

    if (minProj > 0) return null; // Separating axis found!
    if (minProj > bestDist) {
      bestDist = minProj;
      bestIdx = i;
      bestNx = nx;
      bestNy = ny;
    }
  }
  return { dist: bestDist, idx: bestIdx, nx: bestNx, ny: bestNy };
}

function clipSegmentToLine(vIn, nx, ny, offset) {
  const out = [];
  if (vIn.length < 2) return out;
  const d0 = vIn[0][0] * nx + vIn[0][1] * ny - offset;
  const d1 = vIn[1][0] * nx + vIn[1][1] * ny - offset;
  if (d0 <= 0) out.push(vIn[0]);
  if (d1 <= 0) out.push(vIn[1]);
  if (d0 * d1 < 0) {
    const t = d0 / (d0 - d1);
    out.push([
      vIn[0][0] + t * (vIn[1][0] - vIn[0][0]),
      vIn[0][1] + t * (vIn[1][1] - vIn[0][1]),
    ]);
  }
  return out;
}

// Compute 1-2 contact points between two CCW convex polygons.
// Normal points from A to B.
export function collidePolygons(bodyA, bodyB) {
  if (!aabbOverlap(bodyA.aabb, bodyB.aabb)) return null;
  const vertsA = bodyA.worldVerts;
  const vertsB = bodyB.worldVerts;

  const axisA = findAxisLeastPenetration(vertsA, vertsB);
  if (!axisA) return null;
  const axisB = findAxisLeastPenetration(vertsB, vertsA);
  if (!axisB) return null;

  let refVerts, incVerts, refIdx, flip;
  // Bias slightly toward A to avoid axis flipping jitter
  if (axisA.dist >= axisB.dist - 0.002) {
    refVerts = vertsA;
    incVerts = vertsB;
    refIdx = axisA.idx;
    flip = false;
  } else {
    refVerts = vertsB;
    incVerts = vertsA;
    refIdx = axisB.idx;
    flip = true;
  }

  const v1 = refVerts[refIdx];
  const v2 = refVerts[(refIdx + 1) % refVerts.length];
  let tx = v2[0] - v1[0];
  let ty = v2[1] - v1[1];
  const tLen = Math.hypot(tx, ty) || 1;
  tx /= tLen;
  ty /= tLen;
  const refNx = ty;
  const refNy = -tx;

  // Find incident face on incVerts (most anti-parallel to refNormal)
  let bestDot = Infinity;
  let incIdx = 0;
  const nInc = incVerts.length;
  for (let i = 0; i < nInc; i++) {
    const p1 = incVerts[i];
    const p2 = incVerts[(i + 1) % nInc];
    const ex = p2[0] - p1[0];
    const ey = p2[1] - p1[1];
    const len = Math.hypot(ex, ey) || 1;
    const dot = (ey / len) * refNx + (-ex / len) * refNy;
    if (dot < bestDot) {
      bestDot = dot;
      incIdx = i;
    }
  }

  let clip = [incVerts[incIdx], incVerts[(incIdx + 1) % nInc]];
  // Clip against side plane 1 (passing through v1, normal = -t)
  clip = clipSegmentToLine(clip, -tx, -ty, -(v1[0] * tx + v1[1] * ty));
  if (clip.length < 2) return null;
  // Clip against side plane 2 (passing through v2, normal = +t)
  clip = clipSegmentToLine(clip, tx, ty, v2[0] * tx + v2[1] * ty);
  if (clip.length < 2) return null;

  const refOffset = v1[0] * refNx + v1[1] * refNy;
  const contacts = [];
  for (let i = 0; i < clip.length; i++) {
    const sep = clip[i][0] * refNx + clip[i][1] * refNy - refOffset;
    if (sep <= 0.002) {
      contacts.push({
        x: clip[i][0],
        y: clip[i][1],
        penetration: Math.max(0, -sep),
        jn: 0,
        jt: 0,
      });
    }
  }
  if (!contacts.length) return null;

  return {
    a: bodyA,
    b: bodyB,
    nx: flip ? -refNx : refNx,
    ny: flip ? -refNy : refNy,
    contacts,
  };
}

// Compute effective top height & center X of a list of tower bodies.
export function measureTower(bodies) {
  let topY = PEDESTAL_H;
  let topX = 0;
  let topSumW = 0;
  let topWeightedX = 0;
  for (const b of bodies) {
    if (b.aabb.maxY > topY) topY = b.aabb.maxY;
  }
  const topBand = Math.max(PEDESTAL_H, topY - 2.4);
  for (const b of bodies) {
    if (b.aabb.maxY >= topBand) {
      const w = b.mass;
      topWeightedX += b.x * w;
      topSumW += w;
    }
  }
  if (topSumW > 0) topX = topWeightedX / topSumW;
  const heightMetres = Math.max(0, +(topY - PEDESTAL_H).toFixed(2));
  return { topY, topX, heightMetres };
}

// Compute whole-tower structural balance & stress at every layer.
// Returns { maxStress, leanDir, hingeIndex, hingeBodyId, centerOfMassX, perBodyStress }.
export function analyzeStructure(bodies) {
  if (!bodies.length) {
    return { maxStress: 0, leanDir: 0, hingeIndex: -1, hingeBodyId: null, centerOfMassX: 0 };
  }
  // Sort bottom-to-top by vertical center
  const sorted = [...bodies].sort((a, b) => a.y - b.y);
  let maxStress = 0;
  let leanDir = 0;
  let hingeIndex = -1;
  let hingeBodyId = null;

  let totalMass = 0;
  let totalMx = 0;
  for (const b of sorted) {
    totalMass += b.mass;
    totalMx += b.x * b.mass;
  }

  // First check base load against pedestal
  const pedHalf = PEDESTAL_W * 0.5;
  if (totalMass > 0) {
    const baseCm = totalMx / totalMass;
    const baseStress = Math.abs(baseCm) / (pedHalf * 0.96);
    if (baseStress > maxStress) {
      maxStress = baseStress;
      leanDir = Math.sign(baseCm);
      hingeIndex = 0;
      hingeBodyId = sorted[0].id;
    }
  }

  // Check each level's support span for everything resting above it
  for (let i = 0; i < sorted.length; i++) {
    const support = sorted[i];
    let aboveMass = 0;
    let aboveMx = 0;
    // Collect everything whose center is clearly above this layer
    for (let j = i + 1; j < sorted.length; j++) {
      const upper = sorted[j];
      if (upper.aabb.minY >= support.y - 0.15) {
        aboveMass += upper.mass;
        aboveMx += upper.x * upper.mass;
      }
    }
    if (aboveMass <= 0) continue;

    // Effective horizontal support span at this layer (include any siblings at similar height)
    let spanMin = support.aabb.minX;
    let spanMax = support.aabb.maxX;
    for (let k = 0; k < sorted.length; k++) {
      if (k === i) continue;
      const other = sorted[k];
      if (Math.abs(other.y - support.y) < 0.75) {
        if (other.aabb.minX < spanMin) spanMin = other.aabb.minX;
        if (other.aabb.maxX > spanMax) spanMax = other.aabb.maxX;
      }
    }

    // Glue adds a tiny bit of extra tensile grip margin
    const glueBonus = support.glued ? 0.14 : 0;
    const mid = (spanMin + spanMax) * 0.5;
    const halfSpan = Math.max(0.32, (spanMax - spanMin) * 0.5 + glueBonus);
    const cmX = aboveMx / aboveMass;
    const offset = cmX - mid;
    // Also factor in support's own tilt
    const tiltPenalty = Math.min(0.35, Math.abs(Math.sin(support.a)) * 0.45);
    const stress = Math.abs(offset) / halfSpan + tiltPenalty * 0.5;

    if (stress > maxStress) {
      maxStress = stress;
      leanDir = Math.sign(offset || Math.sin(support.a) || 1);
      hingeIndex = i + 1;
      hingeBodyId = sorted[i + 1]?.id ?? support.id;
    }
  }

  return {
    maxStress: +maxStress.toFixed(3),
    leanDir,
    hingeIndex,
    hingeBodyId,
    centerOfMassX: totalMass > 0 ? totalMx / totalMass : 0,
  };
}

// Freeze deeply buried layers during normal turns so tall 60+ stacks stay crisp & fast.
export function setActiveZone(bodies, activeCount = ACTIVE_LAYERS) {
  if (bodies.length <= activeCount) {
    for (const b of bodies) b.frozen = false;
    return;
  }
  const byHeight = [...bodies].sort((a, b) => b.y - a.y);
  const awakeSet = new Set(byHeight.slice(0, activeCount).map((b) => b.id));
  for (const b of bodies) {
    b.frozen = !awakeSet.has(b.id);
    if (b.frozen) {
      b.vx = 0;
      b.vy = 0;
      b.va = 0;
    }
  }
}

// Step all bodies forward by dt seconds. Returns notable collision impacts for audio/FX.
export function stepPhysics(bodies, dt, { activeDrop = null, dropSafeCutY = -Infinity, collapseMode = false } = {}) {
  const h = dt / SUBSTEPS;
  const impacts = [];
  const all = activeDrop && !bodies.includes(activeDrop) ? [...bodies, activeDrop] : bodies;

  for (let step = 0; step < SUBSTEPS; step++) {
    // 1. Integrate gravity & mild air damping
    for (const b of all) {
      if (b.frozen || b.isStatic) continue;
      b.vy -= GRAVITY * h;
      const linDamp = collapseMode ? 0.999 : 0.996;
      const angDamp = collapseMode ? 0.997 : 0.985;
      b.vx *= linDamp;
      b.vy *= linDamp;
      b.va *= angDamp;
    }

    // 2. Collect manifolds
    const manifolds = [];
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      const aStatic = a.frozen || a.isStatic;

      // Ground & Pedestal collisions
      if (!aStatic) {
        const mg = collidePolygons(STATIC_GROUND, a);
        if (mg) manifolds.push(mg);
        if (!a.missed) {
          const mp = collidePolygons(STATIC_PEDESTAL, a);
          if (mp) manifolds.push(mp);
        }
      }

      // Pairwise body collisions
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j];
        const bStatic = b.frozen || b.isStatic;
        if (aStatic && bStatic) continue;
        // Missed drop ghosts cleanly past lower tower blocks so spoilers can't side-bomb!
        if (a.missed || b.missed) continue;
        // Before activeDrop has ever touched the tower top, ignore blocks far below top
        if (activeDrop && !activeDrop._touchedTower) {
          if (a === activeDrop && b.aabb.maxY < dropSafeCutY) continue;
          if (b === activeDrop && a.aabb.maxY < dropSafeCutY) continue;
        }
        const m = collidePolygons(a, b);
        if (m) manifolds.push(m);
      }
    }

    // Track first contacts & strong impacts
    for (const m of manifolds) {
      const a = m.a, b = m.b;
      if (activeDrop && !activeDrop._touchedTower) {
        if ((a === activeDrop && !b.isGround) || (b === activeDrop && !a.isGround)) {
          activeDrop._touchedTower = true;
        }
      }
      if (step === 0) {
        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const vn = -(rvx * m.nx + rvy * m.ny);
        if (vn > 1.8) {
          const subject = b.isStatic ? a : (a.isStatic ? b : (Math.abs(b.vy) >= Math.abs(a.vy) ? b : a));
          impacts.push({
            bodyId: subject.id,
            type: subject.type,
            speed: vn,
            x: m.contacts[0].x,
            y: m.contacts[0].y,
            hitGround: a.isGround || b.isGround,
          });
        }
      }
    }

    // 3. Sequential Impulse velocity resolution
    const slop = 0.006;
    const baumgarte = collapseMode ? 0.16 : 0.24;

    for (let iter = 0; iter < SOLVER_ITERS; iter++) {
      const rev = (iter & 1) === 1;
      for (let mi = 0; mi < manifolds.length; mi++) {
        const m = manifolds[rev ? manifolds.length - 1 - mi : mi];
        const a = m.a, b = m.b;
        const invMa = a.frozen || a.isStatic ? 0 : a.invMass;
        const invMb = b.frozen || b.isStatic ? 0 : b.invMass;
        const invIa = a.frozen || a.isStatic ? 0 : a.invInertia;
        const invIb = b.frozen || b.isStatic ? 0 : b.invInertia;
        const nx = m.nx, ny = m.ny;
        const tx = -ny, ty = nx;
        const mu = Math.sqrt(a.friction * b.friction);
        const e = Math.max(a.restitution, b.restitution);

        const nc = m.contacts.length;
        for (let ci = 0; ci < nc; ci++) {
          const c = m.contacts[rev ? nc - 1 - ci : ci];
          const rax = c.x - a.x, ray = c.y - a.y;
          const rbx = c.x - b.x, rby = c.y - b.y;

          const vax = a.vx - a.va * ray;
          const vay = a.vy + a.va * rax;
          const vbx = b.vx - b.va * rby;
          const vby = b.vy + b.va * rbx;
          const rvx = vbx - vax;
          const rvy = vby - vay;

          const vn = rvx * nx + rvy * ny;
          const rAcn = rax * ny - ray * nx;
          const rBcn = rbx * ny - rby * nx;
          const kNorm = invMa + invMb + rAcn * rAcn * invIa + rBcn * rBcn * invIb;
          if (kNorm <= 1e-10) continue;

          const bias = (baumgarte / h) * Math.max(0, c.penetration - slop);
          const bounce = vn < -1.3 ? -e * vn : 0;
          let djn = (-(vn - bounce) + bias) / kNorm;
          const prevJn = c.jn;
          c.jn = Math.max(0, prevJn + djn);
          djn = c.jn - prevJn;

          const px = djn * nx;
          const py = djn * ny;
          if (invMa) {
            a.vx -= px * invMa;
            a.vy -= py * invMa;
            a.va -= (rax * py - ray * px) * invIa;
          }
          if (invMb) {
            b.vx += px * invMb;
            b.vy += py * invMb;
            b.va += (rbx * py - rby * px) * invIb;
          }

          // Tangent (Coulomb friction)
          const vax2 = a.vx - a.va * ray;
          const vay2 = a.vy + a.va * rax;
          const vbx2 = b.vx - b.va * rby;
          const vby2 = b.vy + b.va * rbx;
          const vt = (vbx2 - vax2) * tx + (vby2 - vay2) * ty;
          const rAct = rax * ty - ray * tx;
          const rBct = rbx * ty - rby * tx;
          const kTan = invMa + invMb + rAct * rAct * invIa + rBct * rBct * invIb;
          if (kTan <= 1e-10) continue;

          let djt = -vt / kTan;
          const maxF = mu * c.jn;
          const prevJt = c.jt;
          c.jt = Math.max(-maxF, Math.min(maxF, prevJt + djt));
          djt = c.jt - prevJt;

          const fx = djt * tx;
          const fy = djt * ty;
          if (invMa) {
            a.vx -= fx * invMa;
            a.vy -= fy * invMa;
            a.va -= (rax * fy - ray * fx) * invIa;
          }
          if (invMb) {
            b.vx += fx * invMb;
            b.vy += fy * invMb;
            b.va += (rbx * fy - rby * fx) * invIb;
          }
        }
      }
    }

    // 4. Gentle direct positional projection to stop heavy-on-light sinking
    for (const m of manifolds) {
      const a = m.a, b = m.b;
      const invMa = a.frozen || a.isStatic ? 0 : a.invMass;
      const invMb = b.frozen || b.isStatic ? 0 : b.invMass;
      const totalInv = invMa + invMb;
      if (totalInv <= 0) continue;
      let maxPen = 0;
      for (const c of m.contacts) if (c.penetration > maxPen) maxPen = c.penetration;
      if (maxPen > 0.014) {
        const corr = ((maxPen - 0.012) * 0.45) / totalInv;
        if (invMa) {
          a.x -= m.nx * corr * invMa;
          a.y -= m.ny * corr * invMa;
        }
        if (invMb) {
          b.x += m.nx * corr * invMb;
          b.y += m.ny * corr * invMb;
        }
      }
    }

    // 5. Integrate positions & update world vertices
    for (const b of all) {
      if (b.frozen || b.isStatic) continue;
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.a += b.va * h;
      // Keep inside wide world bounds
      if (b.x < -30) { b.x = -30; b.vx = Math.abs(b.vx) * 0.3; }
      if (b.x > 30) { b.x = 30; b.vx = -Math.abs(b.vx) * 0.3; }
      updateTransform(b);
    }
  }

  return impacts;
}

// Compute kinetic energy / maximum speed of active bodies to know if settled.
export function maxMotion(bodies) {
  let m = 0;
  for (const b of bodies) {
    if (b.frozen) continue;
    const sp = Math.hypot(b.vx, b.vy) + Math.abs(b.va) * 0.6;
    if (sp > m) m = sp;
  }
  return m;
}
