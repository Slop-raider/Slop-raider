// Catalogue of stackable silly things: convex hulls (CCW, metres, +y up),
// physical traits, googly-eye anchors, and gift modifications.

export const ITEM_ORDER = [
  'bathtub', 'cow', 'piano', 'cake', 'canoe',
  'fridge', 'cheese', 'duck', 'sofa', 'anvil',
  'bookshelf', 'suitcase',
];

// Compute convex hull (Andrew's monotone chain, strictly CCW).
export function convexHull(points) {
  const pts = points.map(([x, y]) => [x, y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length <= 2) return pts;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 1e-6) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 1e-6) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

// Area, geometric centroid, and unit-density moment of inertia around origin.
export function polyProps(verts) {
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  const n = verts.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = verts[i];
    const [x1, y1] = verts[(i + 1) % n];
    const c = x0 * y1 - x1 * y0;
    area2 += c;
    cx += (x0 + x1) * c;
    cy += (y0 + y1) * c;
  }
  const area = Math.abs(area2) * 0.5 || 1;
  cx /= (3 * area2 || 1);
  cy /= (3 * area2 || 1);
  return { area, cx, cy };
}

export function polyInertia(verts, mass) {
  let num = 0;
  let den = 0;
  const n = verts.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = verts[i];
    const [x1, y1] = verts[(i + 1) % n];
    const c = Math.abs(x0 * y1 - x1 * y0);
    num += c * (x0 * x0 + x0 * x1 + x1 * x1 + y0 * y0 + y0 * y1 + y1 * y1);
    den += c;
  }
  return Math.max(0.2, (mass * num) / (6 * (den || 1)));
}

function rectVerts(w, h) {
  const hw = w / 2, hh = h / 2;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
}

function defineItem(spec) {
  const raw = convexHull(spec.verts);
  const { cx, cy } = polyProps(raw);
  const shiftX = cx + (spec.comShiftX || 0);
  const shiftY = cy + (spec.comShiftY || 0);
  // Translate vertices so physical center of mass is at local (0, 0)
  const verts = raw.map(([x, y]) => [+(x - shiftX).toFixed(4), +(y - shiftY).toFixed(4)]);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of verts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const w = +(maxX - minX).toFixed(3);
  const h = +(maxY - minY).toFixed(3);
  const eyes = (spec.eyes || [[-0.22, 0.14], [0.22, 0.14]]).map(([ex, ey]) => [
    +(ex - shiftX).toFixed(3),
    +(ey - shiftY).toFixed(3),
  ]);
  return Object.freeze({
    id: spec.id,
    name: spec.name,
    article: spec.article,
    trait: spec.trait,
    mass: spec.mass,
    friction: spec.friction,
    restitution: spec.restitution ?? 0.06,
    verts,
    w,
    h,
    minX,
    maxX,
    minY,
    maxY,
    artOffset: [-shiftX, -shiftY],
    eyes,
    eyeRadius: spec.eyeRadius || 0.16,
    sound: spec.sound || 'wood',
    color: spec.color,
    weightRank: spec.weightRank ?? 1,
  });
}

export const ITEMS = Object.freeze({
  stone: defineItem({
    id: 'stone',
    name: 'first stone',
    article: 'a first stone',
    trait: 'SOLID BASE',
    mass: 10.5,
    friction: 0.90,
    restitution: 0.03,
    verts: [[-1.7, -0.55], [1.7, -0.55], [1.62, 0.55], [-1.62, 0.55]],
    eyes: [[-0.36, 0.10], [0.36, 0.10]],
    eyeRadius: 0.17,
    sound: 'stone',
    color: '#8f969e',
    weightRank: 3,
  }),
  bathtub: defineItem({
    id: 'bathtub',
    name: 'bathtub',
    article: 'a bathtub',
    trait: 'STURDY',
    mass: 4.8,
    friction: 0.60,
    restitution: 0.06,
    verts: [[-1.08, -0.56], [1.08, -0.56], [1.34, 0.34], [1.26, 0.54], [-1.26, 0.54], [-1.34, 0.34]],
    eyes: [[-0.34, 0.06], [0.34, 0.06]],
    eyeRadius: 0.16,
    sound: 'porcelain',
    color: '#f7f9fc',
    weightRank: 2,
  }),
  cow: defineItem({
    id: 'cow',
    name: 'sleeping cow',
    article: 'a sleeping cow',
    trait: 'SLIPPERY',
    mass: 5.2,
    friction: 0.15,
    restitution: 0.07,
    verts: [[-0.92, -0.60], [0.92, -0.60], [1.20, -0.22], [1.14, 0.34], [0.76, 0.62], [-0.76, 0.62], [-1.18, 0.30], [-1.20, -0.22]],
    eyes: [[-0.78, 0.18], [-0.46, 0.18]],
    eyeRadius: 0.14,
    sound: 'cow',
    color: '#fffdf7',
    weightRank: 2,
  }),
  piano: defineItem({
    id: 'piano',
    name: 'grand piano',
    article: 'a grand piano',
    trait: 'HEAVY',
    mass: 8.8,
    friction: 0.56,
    restitution: 0.05,
    comShiftX: -0.14,
    verts: [[-1.25, -0.68], [1.18, -0.68], [1.28, 0.14], [0.42, 0.72], [-1.18, 0.72], [-1.28, 0.24]],
    eyes: [[-0.48, 0.20], [0.06, 0.20]],
    eyeRadius: 0.16,
    sound: 'piano',
    color: '#22242c',
    weightRank: 3,
  }),
  cake: defineItem({
    id: 'cake',
    name: 'wedding cake',
    article: 'a wedding cake',
    trait: 'TALL & LIGHT',
    mass: 1.9,
    friction: 0.65,
    restitution: 0.04,
    comShiftY: 0.06,
    verts: [[-0.92, -0.84], [0.92, -0.84], [0.84, -0.12], [0.56, 0.84], [-0.56, 0.84], [-0.84, -0.12]],
    eyes: [[-0.26, -0.22], [0.26, -0.22]],
    eyeRadius: 0.15,
    sound: 'cake',
    color: '#ffe6ef',
    weightRank: 1,
  }),
  canoe: defineItem({
    id: 'canoe',
    name: 'canoe',
    article: 'a canoe',
    trait: 'TIPPY!',
    mass: 2.7,
    friction: 0.48,
    restitution: 0.08,
    comShiftY: 0.14,
    verts: [[-0.20, -0.46], [0.20, -0.46], [1.10, -0.18], [1.74, 0.42], [-1.74, 0.42], [-1.10, -0.18]],
    eyes: [[-0.36, 0.08], [0.36, 0.08]],
    eyeRadius: 0.15,
    sound: 'wood',
    color: '#d9483b',
    weightRank: 1,
  }),
  fridge: defineItem({
    id: 'fridge',
    name: 'retro fridge',
    article: 'a retro fridge',
    trait: 'TALL & CHUNKY',
    mass: 6.2,
    friction: 0.56,
    restitution: 0.05,
    verts: rectVerts(1.52, 2.08),
    eyes: [[-0.26, 0.46], [0.26, 0.46]],
    eyeRadius: 0.16,
    sound: 'metal',
    color: '#8de0c6',
    weightRank: 2,
  }),
  cheese: defineItem({
    id: 'cheese',
    name: 'giant cheese',
    article: 'a giant cheese',
    trait: 'SLOPED',
    mass: 3.4,
    friction: 0.48,
    restitution: 0.06,
    verts: [[-1.12, -0.56], [1.12, -0.56], [1.12, 0.64], [-1.12, 0.06]],
    eyes: [[0.14, -0.02], [0.58, 0.08]],
    eyeRadius: 0.15,
    sound: 'cake',
    color: '#ffca3a',
    weightRank: 1,
  }),
  duck: defineItem({
    id: 'duck',
    name: 'rubber ducky',
    article: 'a rubber ducky',
    trait: 'BOUNCY',
    mass: 1.7,
    friction: 0.52,
    restitution: 0.34,
    verts: [[-0.78, -0.70], [0.78, -0.70], [1.02, -0.18], [0.78, 0.58], [0.18, 0.78], [-0.46, 0.76], [-0.94, 0.28], [-0.96, -0.26]],
    eyes: [[-0.30, 0.34], [0.06, 0.34]],
    eyeRadius: 0.15,
    sound: 'duck',
    color: '#ffe033',
    weightRank: 1,
  }),
  sofa: defineItem({
    id: 'sofa',
    name: 'velvet sofa',
    article: 'a velvet sofa',
    trait: 'GRIPPY',
    mass: 4.5,
    friction: 0.80,
    restitution: 0.05,
    verts: [[-1.44, -0.58], [1.44, -0.58], [1.48, 0.46], [1.26, 0.62], [-1.26, 0.62], [-1.48, 0.46]],
    eyes: [[-0.38, 0.16], [0.38, 0.16]],
    eyeRadius: 0.16,
    sound: 'cake',
    color: '#c9384a',
    weightRank: 2,
  }),
  anvil: defineItem({
    id: 'anvil',
    name: 'iron anvil',
    article: 'an iron anvil',
    trait: 'SUPER HEAVY',
    mass: 9.2,
    friction: 0.66,
    restitution: 0.04,
    verts: [[-0.86, -0.56], [0.86, -0.56], [1.08, 0.54], [-1.06, 0.54]],
    eyes: [[-0.28, 0.06], [0.28, 0.06]],
    eyeRadius: 0.15,
    sound: 'metal',
    color: '#4e5561',
    weightRank: 3,
  }),
  bookshelf: defineItem({
    id: 'bookshelf',
    name: 'bookshelf',
    article: 'a bookshelf',
    trait: 'FLAT & STEADY',
    mass: 5.0,
    friction: 0.72,
    restitution: 0.04,
    verts: rectVerts(1.92, 1.78),
    eyes: [[-0.34, 0.36], [0.34, 0.36]],
    eyeRadius: 0.16,
    sound: 'wood',
    color: '#a36636',
    weightRank: 2,
  }),
  suitcase: defineItem({
    id: 'suitcase',
    name: 'travel trunk',
    article: 'a travel trunk',
    trait: 'COMPACT',
    mass: 3.7,
    friction: 0.68,
    restitution: 0.06,
    verts: rectVerts(2.10, 1.24),
    eyes: [[-0.34, 0.12], [0.34, 0.12]],
    eyeRadius: 0.15,
    sound: 'wood',
    color: '#8f562e',
    weightRank: 2,
  }),
});

export function getItemSpec(type) {
  return ITEMS[type] || ITEMS.suitcase;
}

// Compute effective hull & physics properties with optional Plank / Glue gifts.
export function buildBodyGeometry(type, { planked = false, glued = false } = {}) {
  const spec = getItemSpec(type);
  let verts = spec.verts;
  let friction = spec.friction;
  let restitution = spec.restitution;
  let mass = spec.mass;

  if (planked) {
    // Lash a wide flat wooden plank onto the bottom so even tippy canoes sit flat.
    const halfW = Math.max(1.38, (spec.maxX - spec.minX) * 0.56);
    const botY = spec.minY - 0.16;
    const topY = spec.minY + 0.04;
    verts = convexHull([
      ...spec.verts,
      [-halfW, botY],
      [halfW, botY],
      [halfW, topY],
      [-halfW, topY],
    ]);
    friction = Math.max(friction, 0.80);
    restitution = Math.min(restitution, 0.05);
    mass += 0.9;
  }

  if (glued) {
    friction = Math.min(1.6, Math.max(friction * 2.2, 1.25));
    restitution = 0.02;
  }

  const inertia = polyInertia(verts, mass);
  return { verts, mass, inertia, friction, restitution };
}

export function pickRandomItem(random = Math.random, recent = []) {
  // Bias slightly away from repeating the last 2 items; make the 5 iconic items pop up often!
  const iconic = ['bathtub', 'cow', 'piano', 'cake', 'canoe'];
  const pool = [...ITEM_ORDER, ...iconic];
  const filtered = pool.filter((t) => !recent.slice(-2).includes(t));
  const list = filtered.length ? filtered : ITEM_ORDER;
  return list[Math.floor(random() * list.length)];
}
