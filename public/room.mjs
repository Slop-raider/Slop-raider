// The bedroom everybody shares: its furniture, its temptations, and how the human remembers.
import { ball, box, polygon } from './phys.mjs';

// The shelf hangs a little crooked. Marbles know.
export const W = 1650, FLOOR = 820, H = 940, TILT = 0.03;

// Solid furniture: [name, centre x, centre y, width, height, turn, softness].
// Softness 1 swallows all sound. No height means a ball: the saucer's rim is a low round bump.
export const SOLID = [
  ['floor', W / 2, FLOOR + 50, W + 200, 100, 0, 0],
  ['wall', -20, 300, 80, 1600, 0, 0],
  ['wall', W + 20, 300, 80, 1600, 0, 0],
  ['sill', 190, 498, 280, 16, 0, 0],
  ['shelf', 810, 330, 420, 16, TILT, 0],
  ['high', 1310, 250, 190, 14, 0, 0],
  ['bed', 660, 738, 90, 166, 0, 1],
  ['human', 825, 724, 242, 194, 0, 0.75],
  ['human', 1003, 711, 120, 220, 0, 0.6],
  ['nightstand', 1131, 731, 130, 178, 0, 0],
  ['dresser', 1365, 645, 200, 350, 0, 0],
  ['basket', 225, 785, 110, 70, 0, 1],
  ['saucer', 690, 346.1, 30, 0, 0, 0],
];

// Where a cat can be. z: how far from the back wall, for the view from the ceiling. box: what you tap; x0..x1: where paws fit; innocent spots calm the human.
export const SPOTS = {
  sill: { z: 24, name: 'windowsill', box: [30, 150, 350, 512], x0: 75, x1: 310, y: 490 },
  shelf: { z: 34, name: 'shelf', box: [585, 190, 1035, 350], x0: 625, x1: 985, y: 322, tilt: TILT },
  high: { z: 34, name: 'top shelf', box: [1195, 110, 1425, 275], x0: 1235, x1: 1385, y: 243 },
  foot: { z: 250, name: 'foot of the bed', box: [610, 560, 1065, 815], x0: 662, x1: 662, y: 655, innocent: 'curl' },
  nightstand: { z: 84, name: 'nightstand', box: [1066, 470, 1196, 820], x0: 1095, x1: 1170, y: 642 },
  dresser: { z: 90, name: 'dresser', box: [1255, 300, 1475, 820], x0: 1300, x1: 1432, y: 470 },
  basket: { z: 120, name: 'laundry', box: [160, 690, 290, 825], x0: 225, x1: 225, y: 760, innocent: 'curl' },
  rug: { z: 500, name: 'rug', box: [610, 815, 1010, 960], x0: 780, x1: 780, y: 866, innocent: 'loaf' },
  corner: { z: 330, name: 'corner', box: [20, 620, 150, 960], x0: 72, x1: 72, y: 846, innocent: 'stare' },
  floor: { z: 360, name: 'floor', box: [20, 512, W, 960], x0: 160, x1: 1560, y: 846 },
};
export const PERCHES = ['sill', 'shelf', 'high', 'nightstand', 'dresser'];

const tub = (top, base, h) => [[-top / 2, -h], [top / 2, -h], [base / 2, 0], [-base / 2, 0]];
// tough: how fast it must land to break. crash: how loud that is. ring: how loud a mere knock is.
export const ITEMS = {
  glass: { name: 'glass of water', shape: polygon(tub(32, 24, 44)), mass: 1.1, tough: 300, crash: 62, ring: 1.1, fr: 0.2, wet: true },
  snowglobe: { name: 'snow globe', shape: polygon([[-13, -52], [13, -52], [24, -34], [20, 0], [-20, 0], [-24, -34]]), mass: 2, tough: 330, crash: 70, ring: 1.1, fr: 0.34, wet: true },
  vase: { name: 'vase', shape: polygon([[-13, -88], [13, -88], [25, -50], [15, 0], [-15, 0], [-25, -50]]), mass: 2.5, tough: 300, crash: 76, ring: 1, fr: 0.36 },
  ship: { name: 'half-built ship in a bottle', shape: polygon([[-46, -38], [32, -38], [46, -25], [38, 0], [-38, 0], [-46, -10]]), mass: 2, tough: 300, crash: 72, ring: 1.1, fr: 0.32 },
  piggy: { name: 'piggy bank', shape: polygon([[-22, -42], [18, -42], [31, -26], [20, 0], [-20, 0], [-31, -20]]), mass: 2.6, tough: 330, crash: 74, ring: 1.1, fr: 0.36 },
  trophy: { name: 'bowling trophy', shape: polygon([[-24, -78], [24, -78], [15, 0], [-15, 0]]), mass: 2.8, tough: 380, crash: 72, ring: 1.3, fr: 0.36 },
  teapot: { name: 'good teapot', shape: polygon([[-17, -46], [15, -46], [32, -30], [17, 0], [-17, 0], [-32, -18]]), mass: 2, tough: 290, crash: 70, ring: 1.1, fr: 0.34 },
  cake: { name: 'wedding cake', shape: polygon([[-19, -88], [19, -88], [46, 0], [-46, 0]]), mass: 4, tough: 240, crash: 64, ring: 0.5, fr: 0.36 },
  cactus: { name: 'cactus', shape: polygon([[-13, -76], [13, -76], [19, -30], [13, 0], [-13, 0], [-19, -30]]), mass: 2.2, tough: 320, crash: 66, ring: 1, fr: 0.36, prickly: true },
  gnome: { name: 'garden gnome', shape: polygon([[-5, -82], [5, -82], [20, -34], [17, 0], [-17, 0], [-20, -34]]), mass: 2.8, tough: 340, crash: 70, ring: 1, fr: 0.38 },
  lamp: { name: 'bedside lamp', shape: polygon([[-19, -88], [19, -88], [28, -44], [14, 0], [-14, 0], [-28, -44]]), mass: 1.7, tough: 320, crash: 72, ring: 1, fr: 0.38 },
  lava: { name: 'lava lamp', shape: polygon([[-9, -92], [9, -92], [19, -28], [14, 0], [-14, 0], [-19, -28]]), mass: 2.2, tough: 320, crash: 74, ring: 1, fr: 0.38, wet: true },
  clock: { name: 'alarm clock', shape: polygon([[-15, -44], [15, -44], [23, -24], [15, 0], [-15, 0], [-23, -24]]), mass: 1.3, tough: 520, crash: 66, ring: 1.5, fr: 0.34 },
  rooster: { name: 'rooster clock', shape: polygon([[-12, -58], [14, -58], [22, -28], [15, 0], [-15, 0], [-22, -28]]), mass: 1.5, tough: 520, crash: 68, ring: 1.5, fr: 0.34 },
  marble: { name: 'marble', shape: ball(11), mass: 3.4, ring: 0.8, fr: 0.5, re: 0.35, awake: true },
  book: { name: 'book', shape: polygon(tub(18, 18, 84)), mass: 2.6, ring: 1.05, fr: 0.4 },
  flatbook: { name: 'heavy book', shape: box(84, 20), mass: 3.4, ring: 1.15, fr: 0.3 },
  pencil: { name: 'pencil', shape: box(50, 8), mass: 0.35, ring: 1.3, fr: 0.14 },
  yarn: { name: 'ball of yarn', shape: ball(20), mass: 0.7, ring: 0.08, fr: 0.6, drag: 0.5 },
  bone: { name: 'squeaky bone', shape: polygon([[-26, -14], [26, -14], [26, 0], [-26, 0]]), mass: 0.6, ring: 1.1, fr: 0.3, squeak: true },
  pillow: { name: 'pillow', shape: polygon([[-36, -30], [36, -30], [46, -14], [40, 0], [-40, 0], [-46, -14]]), mass: 1, ring: 0.03, fr: 0.4, feathers: true },
  spray: { name: 'spray bottle', shape: polygon([[-9, -56], [12, -56], [14, 0], [-14, 0]]), mass: 1, ring: 0.9, fr: 0.36 },
};

// Each temptation slot has a line of things waiting to stand in it.
export const SLOTS = {
  edge: { on: 'shelf', x: 1003, line: ['glass', 'snowglobe'] },
  dresser: { on: 'dresser', x: 1294, line: ['vase', 'ship'] },
  corner: { on: 'dresser', x: 1428, line: ['piggy', 'trophy'] },
  high: { on: 'high', x: 1292, line: ['teapot', 'cake'] },
  sill: { on: 'sill', x: 240, line: ['cactus', 'gnome'] },
  lamp: { on: 'nightstand', x: 1114, line: ['lamp', 'lava'] },
  clock: { on: 'nightstand', x: 1170, line: ['clock', 'rooster'] },
};
// Things nobody minds losing: [item, perch, x].
export const LOOSE = [
  ['book', 'shelf', 616], ['book', 'shelf', 638], ['marble', 'shelf', 670],
  ['pencil', 'dresser', 1362], ['bone', 'high', 1372], ['yarn', 'sill', 78], ['flatbook', 'sill', 144], ['pillow', 'foot', 660],
];
export const GUARD = { sill: 204, shelf: 850, high: 1228, nightstand: 1142, dresser: 1372 };
export const topAt = (perch, x) => perch === 'foot' ? 655 : perch === 'shelf' ? 322 + (x - 810) * TILT : { sill: 490, high: 243, nightstand: 642, dresser: 470 }[perch];

// ---------- What the human remembers ----------
// Condition: 0 as new, 1 glued, 2 wrapped in plastic, 3 not there at all.
export const GLUED = 3, WRAPPED = 6, BANNED = 9, NIGHTS_BARE = 2;

export function freshMemory() {
  return {
    nights: 0, breakfasts: 0, framed: 0,
    slots: Object.fromEntries(Object.keys(SLOTS).map((k) => [k, { i: 0, hits: 0, bare: 0, age: 0 }])),
    perches: Object.fromEntries(PERCHES.map((k) => [k, 0])),
    crimes: [],
  };
}
const whole = (v, most) => (Number.isInteger(v) && v >= 0 ? Math.min(v, most) : 0);
export function readMemory(saved) {
  const m = freshMemory();
  if (!saved || typeof saved !== 'object') return m;
  for (const k of ['nights', 'breakfasts', 'framed']) m[k] = whole(saved[k], 1e9);
  for (const k of Object.keys(SLOTS)) {
    const s = saved.slots?.[k];
    if (s) m.slots[k] = { i: whole(s.i, SLOTS[k].line.length - 1), hits: whole(s.hits, BANNED), bare: whole(s.bare, NIGHTS_BARE), age: whole(s.age, 1e6) };
  }
  for (const k of PERCHES) if (Number.isFinite(saved.perches?.[k])) m.perches[k] = Math.max(0, saved.perches[k]);
  if (Array.isArray(saved.crimes)) m.crimes = saved.crimes.filter((c) => c && typeof c.cat === 'string' && typeof c.did === 'string' && typeof c.blamed === 'string').slice(0, 40);
  return m;
}
export const conditionOf = (s) => (s.bare || s.hits >= BANNED ? 3 : s.hits >= WRAPPED ? 2 : s.hits >= GLUED ? 1 : 0);

// The layout is a short text that says everything about tonight's room, so a night can be replayed from it.
export function layoutOf(m) {
  const parts = Object.keys(SLOTS).map((k) => k + '=' + SLOTS[k].line[m.slots[k].i] + '.' + conditionOf(m.slots[k]));
  const fond = PERCHES.filter((k) => m.perches[k] >= 4).sort((a, b) => m.perches[b] - m.perches[a] || (a < b ? -1 : 1));
  return [...parts, 'tape=' + (fond[0] || ''), 'spray=' + (fond[1] || '')].join(';');
}
export function readLayout(text) {
  const got = Object.fromEntries(String(text).split(';').map((p) => p.split('=')));
  const out = { slots: {}, tape: PERCHES.includes(got.tape) ? got.tape : '', spray: PERCHES.includes(got.spray) ? got.spray : '' };
  for (const k of Object.keys(SLOTS)) {
    const [item, c] = String(got[k] || '').split('.');
    out.slots[k] = { item: SLOTS[k].line.includes(item) ? item : SLOTS[k].line[0], condition: Math.min(3, Math.max(0, Number(c) | 0)) };
  }
  return out;
}

// One finished night changes the room for whoever plays next. visitor: { cat, id } of the other cat, if there was one.
export function remember(m, result, cat, id = '', visitor = null) {
  m.nights++;
  if (result.over === 'breakfast') m.breakfasts++;
  for (const k of Object.keys(SLOTS)) {
    const s = m.slots[k];
    s.age++;
    if (s.bare) {
      if (--s.bare === 0) Object.assign(s, { i: (s.i + 1) % SLOTS[k].line.length, hits: 0, age: 0 });
    } else if (result.smashed.includes(k)) {
      if (++s.hits >= BANNED) s.bare = NIGHTS_BARE;
    }
  }
  for (const k of PERCHES) {
    m.perches[k] = Math.round((m.perches[k] * 0.9 + (result.perches[k] || 0)) * 1000) / 1000;
  }
  for (const c of result.crimes) {
    const me = { cat, id }, doer = c.by === 'guest' && visitor ? visitor : me, on = c.blamed === 'cat' ? me : c.blamed === 'guest' && visitor ? visitor : null;
    if (on !== doer) m.framed++;
    m.crimes.unshift({ cat: doer.cat, id: doer.id, did: c.did, blamed: c.blamed, at: c.at, ...(on ? { on: on.cat, onId: on.id } : {}) });
  }
  m.crimes.length = Math.min(m.crimes.length, 40);
  return m;
}
