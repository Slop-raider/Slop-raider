// The small, blank, white creature: its poses, its paint, its blinks, and
// whether somebody just put a finger on it.
import { Pen, TAU, bricks, hash, leaf, shade, smooth, stripes, teapot, wool } from './brush.mjs';

const mirror = (r) => { const out = [...r]; for (let i = r.length - 2; i >= 0; i -= 2) if (r[i] !== 0) out.push(-r[i], r[i + 1]); return out; };
// Rings of points (y grows downwards, origin in the middle) and where the eyes sit.
export const POSES = {
  stand: { label: 'Stand', ring: mirror([0, -61, 22, -59, 35, -44, 35, -24, 30, -12, 38, 4, 44, 24, 34, 30, 28, 14, 30, 34, 30, 58, 8, 60, 5, 46, 0, 40]), eyes: [0, -34, 11] },
  curl: { label: 'Curl up', ring: [0, -42, 26, -40, 42, -22, 45, 4, 38, 26, 44, 38, 20, 40, -8, 42, -32, 38, -45, 16, -44, -10, -30, -34], eyes: [-6, -10, 11] },
  stretch: { label: 'Stretch', ring: mirror([0, -62, 12, -64, 14, -92, 30, -92, 28, -62, 25, -36, 23, 0, 25, 40, 28, 86, 6, 88, 5, 62, 0, 54]), eyes: [0, -44, 9] },
  hang: { label: 'Hang', ring: mirror([0, -40, 5, -48, 8, -62, 30, -62, 29, -36, 27, -14, 38, 6, 46, 34, 40, 50, 32, 34, 36, 48, 22, 64, 0, 66]), eyes: [0, 38, 11] },
  flat: { label: 'Lie flat', ring: [-60, -26, -30, -26, -10, -17, 30, -18, 70, -20, 84, -10, 78, 4, 84, 16, 70, 24, 20, 20, -20, 21, -50, 25, -78, 18, -86, -4, -78, -22], eyes: [-52, -4, 10] },
};
export const POSE_KEYS = Object.keys(POSES);
for (const p of Object.values(POSES)) {
  const xs = p.ring.filter((_, i) => i % 2 === 0), ys = p.ring.filter((_, i) => i % 2);
  p.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export const SIZES = [8, 16, 30];
export const STAMPS = ['stripes', 'bricks', 'wool', 'teapot', 'leaf', 'dots'];
export const MAX_OPS = 220, MAX_NUMBERS = 5200;

const inside = (ring, x, y) => {
  let hit = false;
  for (let i = 0, k = ring.length - 2; i < ring.length; k = i, i += 2) {
    const yi = ring[i + 1], yk = ring[k + 1];
    if (yi > y !== yk > y && x < ((ring[k] - ring[i]) * (y - yi)) / (yk - yi) + ring[i]) hit = !hit;
  }
  return hit;
};
// Distance from a point to a creature's outline; 0 when it is on the creature.
export function distanceTo(h, x, y) {
  const ring = (POSES[h.pose] || POSES.stand).ring, px = (x - h.x) * (h.flip ? -1 : 1), py = y - h.y;
  if (inside(ring, px, py)) return 0;
  let best = Infinity;
  for (let i = 0, k = ring.length - 2; i < ring.length; k = i, i += 2) {
    const ax = ring[k], ay = ring[k + 1], dx = ring[i] - ax, dy = ring[i + 1] - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(px - ax - dx * t, py - ay - dy * t));
  }
  return best;
}

// Paint arrives from strangers, so everything is checked and rounded here.
// A dab is {k: 'fill' | 'line' | stamp, c: '#rrggbb', s: 0-2, p: [x, y, ...], a?: angle}
export function cleanPaint(ops) {
  if (!Array.isArray(ops)) return [];
  const out = [];
  let left = MAX_NUMBERS;
  for (const o of ops.slice(0, MAX_OPS)) {
    if (!o || typeof o !== 'object' || typeof o.c !== 'string' || !/^#[0-9a-f]{6}$/.test(o.c)) continue;
    if (o.k === 'fill') { out.push({ k: 'fill', c: o.c }); continue; }
    if (o.k !== 'line' && !STAMPS.includes(o.k)) continue;
    if (!Array.isArray(o.p) || o.p.length < 2 || left < 2) continue;
    const most = o.k === 'line' ? Math.min(left, o.p.length, 600) & ~1 : 2;
    const p = o.p.slice(0, most).map((v) => Math.round(Math.max(-140, Math.min(140, Number(v) || 0))));
    left -= p.length;
    const dab = { k: o.k, c: o.c, s: [0, 1, 2].includes(o.s) ? o.s : 1, p };
    if (o.k !== 'line' && Number.isFinite(o.a)) dab.a = +Math.max(-7, Math.min(7, o.a)).toFixed(2);
    out.push(dab);
  }
  return out;
}

export function paintDab(pen, o) {
  const c = pen.c;
  pen.seed(11);
  if (o.k === 'fill') {
    c.fillStyle = o.c;
    c.fillRect(-150, -150, 300, 300);
    pen.rub(-95, -95, 190, 190, shade(o.c, -0.14), 9, false, 0.3);
    pen.rub(-95, -95, 190, 190, shade(o.c, 0.2), 8, false, 0.25);
    return;
  }
  if (o.k === 'line') {
    const w = SIZES[o.s] ?? 16, p = o.p.length === 2 ? [...o.p, o.p[0] + 0.1, o.p[1]] : o.p;
    pen.line(p, o.c, w);
    c.save();
    c.globalAlpha *= 0.35;
    c.translate(0, -w * 0.2); pen.line(p, shade(o.c, 0.22), w * 0.28);
    c.translate(0, w * 0.45); pen.line(p, shade(o.c, -0.22), w * 0.2);
    c.restore();
    return;
  }
  const s = [0.6, 1, 1.6][o.s] || 1;
  c.save();
  c.translate(o.p[0], o.p[1]);
  if (o.a) c.rotate(o.a);
  if (o.k === 'stripes') stripes(pen, -39 * s, -190, 39 * s, 190, o.c, { gap: 26 * s });
  else if (o.k === 'bricks') bricks(pen, -54 * s, -40 * s, 54 * s, 40 * s, o.c);
  else if (o.k === 'wool') wool(pen, 0, 0, 36 * s, 27 * s, o.c, 3);
  else if (o.k === 'teapot') teapot(pen, 0, 34 * s, s, o.c, 0);
  else if (o.k === 'leaf') leaf(pen, -42 * s, 0, 84 * s, 48 * s, 0, o.c);
  else for (let i = 0; i < 9; i++) pen.ell(((i % 3) - 1) * 22 * s, (Math.floor(i / 3) - 1) * 22 * s, 6 * s, 6 * s, o.c, null);
  c.restore();
}

// Traces the outline; clips to it unless only the outline is wanted.
export function clipBody(ctx, h, outline = false) {
  if (h.flip) ctx.scale(-1, 1);
  smooth(ctx, (POSES[h.pose] || POSES.stand).ring);
  if (h.flip) ctx.scale(-1, 1);
  if (!outline) ctx.clip();
}

// The painted body without its eyes. ghost lets the scene show through while
// painting, blank 0..1 washes the paint off again.
export function drawBody(ctx, h, { ghost = 0, blank = 0, edge = 0 } = {}) {
  const pose = POSES[h.pose] || POSES.stand, pen = new Pen(ctx, true);
  ctx.save();
  if (h.flip) ctx.scale(-1, 1);
  ctx.save();
  ctx.globalAlpha *= 1 - ghost;
  smooth(ctx, pose.ring);
  ctx.clip();
  if (h.flip) ctx.scale(-1, 1); // teapots and leaves stay the way they were painted
  ctx.fillStyle = '#fbfaf4';
  ctx.fillRect(-150, -150, 300, 300);
  if (!h.paint?.length) pen.line([-60, pose.box[3] - 5, 0, pose.box[3] - 1, 60, pose.box[3] - 7], '#dcdde4', 9);
  for (const o of h.paint || []) paintDab(pen, o);
  if (blank > 0) { ctx.globalAlpha = blank; ctx.fillStyle = '#fbfaf4'; ctx.fillRect(-150, -150, 300, 300); }
  ctx.restore();
  if (edge > 0) { smooth(ctx, pose.ring); ctx.globalAlpha = edge; ctx.strokeStyle = '#3b2f3a'; ctx.lineWidth = 2.2; ctx.stroke(); }
  ctx.restore();
}

// open: 0 closed .. 1 wide. Closed lids are the faintest pencil line.
export function drawEyes(c, h, { open = 0, look = [0, 0], lids = 0.2, joy = false } = {}) {
  const [ex, ey, gap] = (POSES[h.pose] || POSES.stand).eyes, ink = '#2b2028';
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = ink;
  for (const s of [-1, 1]) {
    const x = (ex + s * gap) * (h.flip ? -1 : 1), y = ey;
    c.beginPath();
    if (joy) { c.lineWidth = 3; c.arc(x, y + 3, 6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
    if (open <= 0.05) { c.save(); c.globalAlpha *= lids; c.lineWidth = 1.6; c.arc(x, y - 1, 5, 0.35, Math.PI - 0.35); c.stroke(); c.restore(); continue; }
    c.ellipse(x, y, 6.2, Math.max(0.6, 8 * open), 0, 0, TAU); c.fillStyle = '#fffefa'; c.fill(); c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.ellipse(x + look[0] * 2.4, y + look[1] * 3 * open, 3.1, Math.min(3.6, 8 * open), 0, 0, TAU); c.fillStyle = ink; c.fill();
  }
  c.restore();
}

// Museum bots wear a paper tag, so nobody mistakes one for a stranger.
export function drawTag(c, h) {
  const b = (POSES[h.pose] || POSES.stand).box;
  c.save();
  c.translate(b[2] * 0.45, Math.min(b[3] - 14, 14));
  c.rotate(0.14);
  c.strokeStyle = '#7a5a40'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, -9); c.stroke();
  c.fillStyle = '#fff6d8'; c.fillRect(-17, -9, 34, 17); c.strokeRect(-17, -9, 34, 17);
  c.fillStyle = '#a8402f'; c.font = '700 12px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BOT', 0, 0);
  c.restore();
}

// ---------- the giveaway ----------
const HOUR = 3600e3, DAY = 24 * HOUR;
const RESTLESS = [[0, 32], [HOUR, 27], [6 * HOUR, 22], [DAY, 17], [2 * DAY, 13], [3 * DAY, 10], [5 * DAY, 8], [8 * DAY, 6]];
export const GIGGLE_AFTER = 3 * DAY;
export function blinkEvery(age, bot) {
  let s = RESTLESS[0][1];
  for (const [a, t] of RESTLESS) if (age >= a) s = t;
  return bot ? Math.min(7, s) : s;
}

// Worked out from the clock, so the wall blinks for everybody at the same moment.
export function mood(h, now) {
  const age = Math.max(0, now - h.born), T = blinkEvery(age, h.bot) * 1000, seed = h.seed | 0;
  const at = now + (seed % 9973) * 7, n = Math.floor(at / T), t = at - n * T, k = n & 0xffff;
  const start = hash(k, seed, 1) * (T - 2600), len = 620, twice = hash(k, seed, 2) < 0.35;
  const wink = (u) => (u < 0 || u > len ? 0 : u < 90 ? u / 90 : u > len - 110 ? (len - u) / 110 : 1);
  const open = Math.max(wink(t - start), twice ? wink(t - start - 860) : 0);
  const giggle = age > GIGGLE_AFTER && n % 3 === 0 && t > start && t < start + 1700 ? 1 : 0;
  return { open: giggle ? 0 : open, look: [Math.round(hash(k, seed, 3) * 2) - 1, hash(k, seed, 4) < 0.3 ? -1 : 0], giggle, n };
}

export function lasted(ms) {
  const s = Math.max(1, Math.floor(ms / 1000)), say = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  if (s < 90) return say(s, 'second');
  if (s < 90 * 60) return say(Math.round(s / 60), 'minute');
  if (s < 36 * 3600) return say(Math.round(s / 3600), 'hour');
  return say(Math.round(s / 86400), 'day');
}
