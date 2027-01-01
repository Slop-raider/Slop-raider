// Lays out one walk's worth of street. x runs along it in metres, y is depth from the
// house fronts (0) to the park railing (9.6).
import { INDOORS } from './habits.mjs';

export const GOAL = 98, KERB = 3.2, FARKERB = 7.2, RAIL = 9.6;

export function random(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  next.range = (lo, hi) => lo + next() * (hi - lo);
  next.pick = (l) => l[Math.floor(next() * l.length)];
  next.shuffle = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  return next;
}

const BODY = { // radius, weight (0 is bolted down)
  post: [0.15, 0], block: [0.34, 0], postbox: [0.27, 0], stall: [0.4, 0], bench: [0.36, 0], altar: [0.4, 0],
  table: [0.42, 16], chair: [0.22, 5], cone: [0.17, 3], bin: [0.24, 9], board: [0.2, 6], pot: [0.24, 22],
};

export function build(seed) {
  const r = random(seed), things = [], people = [], lures = [], flocks = [], zones = [], houses = [];
  let id = 0;
  const thing = (kind, x, y, more = {}) => { const [rad, m] = BODY[kind]; const t = { id: ++id, kind, x, y, vx: 0, vy: 0, r: rad, m, turn: 0, ...more }; things.push(t); return t; };
  const person = (role, x, y, more = {}) => { const p = { id: ++id, role, x, y, vx: 0, vy: 0, r: 0.23, m: 30, look: Math.floor(r() * 4096), face: r() < 0.5 ? -1 : 1, walk: 0, state: 'ok', t: 0, homeX: x, homeY: y, ...more }; people.push(p); return p; };
  const lure = (habit, at, reach, more = {}) => { const l = { id: ++id, habit, at, reach, left: 1, bored: 0, ...more }; lures.push(l); return l; };
  const flock = (x, y, n = 5) => {
    const f = { x, y, hops: 0, birds: Array.from({ length: n }, (_, i) => ({ x: x + r.range(-0.9, 0.9), y: y + r.range(-0.6, 0.6), z: 0, face: r() < 0.5 ? -1 : 1, t: r() * 9, grey: i % 3, fly: null })) };
    flocks.push(f);
    lure('pigeon', f, 0.7, { left: 4 });
  };
  const cafe = (x, name) => {
    houses.push({ x: x - 0.6, w: 7.4, kind: 'cafe', name });
    for (const [dx, y] of [[0.6, 2.35], [2.9, 2.05], [5.1, 2.5]]) {
      const t = thing('table', x + dx, y, { cloth: true, food: true });
      thing('chair', x + dx - 0.78, y + 0.1, { turn: 1 });
      thing('chair', x + dx + 0.8, y - 0.12, { turn: -1 });
      lure('cafe', t, 0.95);
    }
    thing('board', x + 6.6, 3.0);
    person('waiter', x + 1.7, 3.0, { path: [[x + 1.7, 3.3], [x + 1.7, 1.2], [x + 4.1, 1.3], [x + 4.1, 3.4]], tray: true });
    person('diner', x + 5.1, 1.5);
  };
  const gent = (x, y, v) => { const p = person('gent', x, y, { hat: true, stroll: v }); lure('hat', p, 0.7); };
  const brolly = (x, y, v) => { const p = person('brolly', x, y, { stroll: v }); lure('umbrella', p, 0, { fear: true }); };
  const lady = (x, y, v = 0) => { const p = person('lady', x, y, { stroll: v }); lure('lady', p, 1.0); };

  // The first few metres are always the same: a pigeon, a lamppost in between, a café to regret.
  thing('postbox', -2.2, 1.2);
  thing('post', 4.4, 4.0);
  flock(8.2, 4.7, 6);
  cafe(8.6, 'CAFÉ GRISELDA');
  lady(14.8, 7.9);

  const scenes = [
    [8, (x) => { // sausages
      houses.push({ x: x + 0.3, w: 5.6, kind: 'butcher' });
      const s = thing('stall', x + 3, 1.7, { sausages: 8 });
      thing('block', x + 2.2, 1.6); thing('block', x + 3.8, 1.6);
      person('butcher', x + 3, 0.8);
      lure('sausage', { x: x + 3, y: 2.35, stall: s }, 0.55);
      thing('bin', x + 5.4, 2.5);
    }],
    [9, (x) => { // rain got here first
      for (const [dx, y, w] of [[1.6, 5.2, 1.25], [4.9, 6.4, 1.0], [7.3, 4.6, 0.8]]) { const z = { kind: 'puddle', x: x + dx, y, r: w }; zones.push(z); lure('puddle', z, 0.4); }
      brolly(x + 7, 4.4, -0.55);
      gent(x + 3, 8.4, 0.4);
    }],
    [9, (x) => { // the council's flowers
      for (const dx of [1.4, 5.4]) { const z = { kind: 'bed', x: x + dx, y: 8.5, r: 1.0, dug: 0 }; zones.push(z); lure('flower', z, 0.45); }
      thing('bench', x + 3.1, 8.6); thing('bench', x + 3.7, 8.6, { ghost: true });
      lady(x + 3.4, 7.8);
      lady(x + 7.2, 5.2, -0.3);
    }],
    [7, (x) => { // music
      const b = person('busker', x + 3, 8.4);
      lure('sing', b, 1.3);
      person('guest', x + 1.6, 7.7, { face: 1 });
      person('guest', x + 4.5, 7.6, { face: -1 });
      thing('bin', x + 5.8, 8.9);
    }],
    [15, (x) => { // a wedding
      houses.push({ x, w: 11, kind: 'church' });
      zones.push({ kind: 'carpet', x: x + 5.5, y: 1.7, r: 1 });
      const bride = person('bride', x + 5.2, 2.7, { face: 1, bouquet: true }), groom = person('groom', x + 5.9, 2.7, { face: -1 });
      Object.assign(bride, { spouse: groom });
      person('vicar', x + 5.55, 1.5);
      for (const [dx, y] of [[2.6, 2.4], [3.3, 3.4], [7.7, 3.5], [8.4, 2.3], [4.0, 4.3]]) person('guest', x + dx, y, { face: dx < 5.5 ? 1 : -1, smart: true });
      const cake = thing('table', x + 10.2, 2.4, { cake: 3, cloth: true, r: 0.46 });
      lure('wedding', { x: x + 9.4, y: 2.9, table: cake, bride }, 0.6);
      person('photographer', x + 5.6, 5.5, { face: -1 });
    }],
    [8, (x) => { // the road is up
      zones.push({ kind: 'hole', x: x + 3.4, y: 5.4, r: 0.9 });
      for (const [dx, y] of [[2.0, 4.6], [2.1, 6.3], [4.7, 4.5], [4.8, 6.2], [3.4, 4.2]]) thing('cone', x + dx, y);
      thing('bin', x + 6.2, 2.7);
      thing('board', x + 0.6, 7.8);
      gent(x + 5.8, 3.6, -0.5);
    }],
    [7, (x) => { flock(x + 3.4, 6.0, 5); thing('postbox', x + 5.6, 8.9); brolly(x + 6, 6.9, -0.45); }],
    [8, (x) => { cafe(x + 0.3, 'BAR MOMENTO'); }],
  ];
  // Sausages turn up early, the wedding never first.
  let order = r.shuffle(scenes.slice(1));
  while (order[0][0] === 15) order = r.shuffle(order);
  order.splice(Math.floor(r() * 2), 0, scenes[0]);
  let x = 17;
  for (const [w, make] of order) { make(x); x += w; }

  // A man, and a very long ladder.
  const man = person('ladder', 56, 5.6, { stroll: 0, a: 0, spin: 0, face: -1, len: 5.4 });
  lure('ladder', man, 1.0);

  // Lampposts, wherever nothing else is.
  const clear = (px, py, d) => things.every((t) => Math.hypot(t.x - px, t.y - py) > d) && people.every((p) => Math.hypot(p.x - px, p.y - py) > d) && zones.every((z) => Math.hypot(z.x - px, z.y - py) > z.r + 0.4);
  for (let i = 0, px = 13.5; px < GOAL - 3; px += r.range(4.6, 6.6), i++) { const y = i % 2 ? 3.45 : 7.35; if (clear(px, y, 0.75)) thing('post', px, y); }
  for (const t of things) if (t.kind === 'post' && t.x > 10) lure('post', t, 0.62);

  // Houses fill the gaps. A few doors look interesting.
  houses.sort((a, b) => a.x - b.x);
  const fronts = [];
  let at = -17;
  const fill = (to) => { while (to - at > 3.4) { const gap = to - at, w = gap < 10.5 ? (gap > 7.4 ? gap / 2 : gap) : r.range(4.6, 6.4); fronts.push({ x: at, w, kind: 'house', tone: Math.floor(r() * 6), tall: r.range(4.6, 6), door: r.range(0.25, 0.75), seed: Math.floor(r() * 1e6) }); at += w; } };
  for (const h of houses) { fill(h.x); if (h.x > at) fronts.push({ x: at, w: h.x - at, kind: 'wall' }); fronts.push({ ...h, seed: Math.floor(r() * 1e6), tall: h.kind === 'church' ? 6.4 : r.range(5, 5.8) }); at = h.x + h.w; }
  fill(GOAL + 26);
  let since = 0;
  for (const h of fronts) {
    if (h.kind !== 'house') continue;
    h.doorX = h.x + h.w * h.door;
    if (h.x < 16 || h.x > GOAL - 6 || h.doorX - since < 9 || !things.every((t) => t.y > 2.2 || Math.abs(t.x - h.doorX) > 0.9)) continue;
    since = h.doorX;
    h.ajar = 0;
    lure('door', { x: h.doorX, y: 0.55, house: h }, 0.5, { gift: r.pick(INDOORS) });
  }
  thing('pot', GOAL - 1.2, 1.0); thing('pot', GOAL + 1.6, 1.0);
  return { things, people, lures, flocks, zones, fronts };
}
