// The building, cut open: a cinema upstairs, and underneath it the cupboard where you
// work. `up` runs from 0 (you're at the desk) to 1 (you've gone upstairs to watch).
import { Pen, TAU, clamp, ease, hash } from './pen.mjs';
import { TAGS, drawProp } from './props.mjs';

const lerp = (a, b, v) => a + (b - a) * v;
export function layout(W, H, up = 0) {
  const tall = W / H < 0.9, side = !tall && H < 470;
  const desk = {}, seat = {};
  if (side) { desk.w = Math.min(W * 0.5 - 14, ((H - 46) * 4) / 3); desk.x = 8; desk.y = (H - desk.w * 0.75) / 2; } else { desk.w = Math.min(W - 12, H * (tall ? 0.43 : 0.52) * (4 / 3)); desk.x = (W - desk.w) / 2; desk.y = 10; }
  const floor = side ? 0 : desk.y + desk.w * 0.75 + 12;
  const area = side ? { x: desk.x + desk.w + 22, y: 6, w: W - desk.x - desk.w - 28, h: H - 12 } : { x: Math.max(6, (W - 1180) / 2), y: floor + 20, w: Math.min(W - 12, 1180), h: H - floor - 26 };
  const cols = area.w / area.h > 2.6 ? 6 : 3, rows = 6 / cols;
  seat.w = Math.min(W - 12, (H - (H < 470 ? 62 : 170)) * (4 / 3), 1100); seat.x = (W - seat.w) / 2; seat.y = tall ? Math.max(12, (H - seat.w * 0.75 - W * 0.6 - 120) * 0.4) : 10;
  const under = seat.y + seat.w * 0.75, wide = tall ? 3 : 6; // props in a row while you watch
  const strip = tall ? Math.min(W / 3.3, (H - under - 130) / 2) : Math.min((Math.min(W, 640) - 10) / 6, H < 470 ? 58 : 88), sy = Math.min(under + (tall ? 24 : H < 470 ? 0 : 34) + strip * 0.5, H - strip * 0.5 - 2);
  const e = ease(clamp(up)), screen = { x: lerp(desk.x, seat.x, e), y: lerp(desk.y, seat.y, e), w: lerp(desk.w, seat.w, e) };
  screen.h = screen.w * 0.75;
  const cells = TAGS.map((_, i) => {
    const w = area.w / cols, h = area.h / rows, cx = area.x + (i % cols + 0.5) * w, cy = area.y + (Math.floor(i / cols) + 0.5) * h, size = Math.min(w, h - 20, 250);
    return { x: cx - w / 2, y: cy - h / 2, w, h, cx: lerp(cx, W / 2 + ((i % wide) - (wide - 1) / 2) * strip, e), cy: lerp(cy - 7, sy + Math.floor(i / wide) * strip, e), size: lerp(size, strip, e), tag: cy + size * 0.5 - 4 };
  });
  return { W, H, tall, side, screen, floor: floor + e * (H - floor + 40), wall: area.x - 8, area, cells, up: e };
}
export function cellAt(l, x, y) { return l.cells.findIndex((c) => x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h); }

export function drawRoom(c, l, t, { glow = 0.5, rec = 0 } = {}) {
  const p = new Pen(c), { W, H, screen: s, floor } = l;
  p.sky('#4b1420', '#230a14', 0, H, 0, W);
  for (let i = 0, n = Math.ceil(W / 46); i <= n; i++) { p.c.fillStyle = i % 2 ? 'rgba(255,190,140,.035)' : 'rgba(0,0,0,.12)'; p.c.fillRect(i * 46, 0, 23, H); }
  p.glow(s.x + s.w / 2, s.y + s.h / 2, s.w * 0.95, '#ffdca8', 0.12 + glow * 0.2);
  // curtains
  for (const d of [-1, 1]) for (let i = 0; i < 9; i++) {
    const w = Math.max(16, s.w * 0.06), edge = d < 0 ? s.x - 6 : s.x + s.w + 6, x = edge + d * i * w;
    if (x < -w || x > W + w) break;
    p.box(Math.min(x, x + d * w), -10, w, s.y + s.h + 14 + Math.sin(t * 0.7 + i) * 2, i % 2 ? '#8c1f2c' : '#a52a35', w * 0.4, '#4a0f1a', 2.5);
  }
  p.box(s.x - 7, s.y - 7, s.w + 14, s.h + 14, '#c9973f', 5, '#3a2012', 2.5); p.box(s.x - 2.5, s.y - 2.5, s.w + 5, s.h + 5, '#120d12', 2, null);
  if (l.side) { if (l.up < 1) studio(p, l, l.wall + l.up * (W - l.wall + 40), 0, t, rec); } else if (floor < H + 20) studio(p, l, 0, floor, t, rec);
}
function studio(p, l, x0, y0, t, rec) {
  const { W, H, area: a } = l, w = W - x0, h = H - y0, top = y0 + Math.min(70, h * 0.2);
  p.box(x0 - 6, y0, w + 12, h + 10, '#2c5058', 0, null);
  for (let i = 0; i * 34 < w; i++) for (let j = 0; j < 3; j++) p.box(x0 + i * 34 + (j % 2) * 17 - 10, y0 + 18 + j * 24, 30, 20, null, 6, '#234249', 2.5); // egg boxes on the wall
  if (!l.side) { p.line([-10, y0 + 30, W * 0.14, y0 + 30, W * 0.14, y0 - 4], '#17262b', 15); p.line([-10, y0 + 30, W * 0.14, y0 + 30, W * 0.14, y0 - 4], '#8f6f4a', 9); }
  p.glow(a.x + a.w / 2, top + 10, Math.max(200, w * 0.5), '#ffd48a', 0.34);
  // the desk
  p.poly([Math.max(x0 - 4, a.x - 30), top, Math.min(W + 4, a.x + a.w + 30), top, W + 40, H + 10, x0 - (l.side ? 4 : 30), H + 10], '#a86a3d', '#3a2012', 4);
  for (let i = 1; i < 5; i++) p.line([x0 - 10, top + ((h * 0.95) * i) / 5, W + 10, top + ((h * 0.95) * i) / 5 + 2], '#935a32', 2.5);
  if (!l.side) { // floorboards, end on
    p.box(-8, y0 - 6, W + 16, 18, '#5f3a22', 0, '#24120c', 3); for (let i = 0; i * 58 < W + 58; i++) { p.line([i * 58, y0 - 5, i * 58, y0 + 11], '#24120c', 2.5); p.dot(i * 58 + 9, y0 + 3, 1.8, '#c9973f', null); }
  }
  const lx = l.side ? x0 + 30 : W - 34, ly = y0 + (l.side ? 22 : 34);
  p.box(lx - 17, ly - 13, 34, 26, '#1b1418', 6); if (rec) p.glow(lx, ly, 70, '#ff4a36', 0.35 + rec * 0.4); p.dot(lx, ly, 8.5, rec > 0.5 ? '#ff5540' : rec ? '#c23325' : '#5b2620', '#120d12', 2.5);
}
export function drawDesk(c, l, motion, t, { night = 0, tags = 1 } = {}) {
  const p = new Pen(c);
  l.cells.forEach((k, i) => {
    const s = motion.p[i], dim = night * l.up;
    if (s.lit > 0.02) p.glow(k.cx, k.cy, k.size * 0.72, '#ffe2a0', s.lit * (0.25 + dim * 0.4));
    p.fade(1 - dim * 0.66 * (1 - s.lit), () => p.at(k.cx, k.cy, 0, k.size / 226, k.size / 226, () => drawProp(p, i, s, t)));
    if (tags > 0.02 && l.up < 0.5) p.fade(tags * (1 - l.up * 2), () => {
      const big = Math.min(17, Math.max(12, k.w / 9)), [name, how] = TAGS[i], w = Math.min(k.w - 6, big * 8.4);
      p.at(k.cx, Math.min(k.tag, k.y + k.h - big * 1.05), (hash(i, 9) - 0.5) * 0.06, 1, 1, () => { p.box(-w / 2, -big * 1.02, w, big * 2.1, '#fbeecb', 3, '#3a2012', 2); p.text(name, 0, -big * 0.36, big * 0.98, '#3a2012', { font: '700' }); p.text(how, 0, big * 0.55, big * 0.82, '#8a3a24', { font: 'italic 400' }); });
    });
  });
}
// The backs of heads. `stand` 0 to 1 gets them on their feet.
export function drawCrowd(c, l, t, { stand = 0, a = 1 } = {}) {
  const p = new Pen(c), size = l.tall ? clamp(l.W / 7, 40, 90) : clamp(l.W / 14, 34, 62), n = Math.ceil(l.W / (size * 1.25)) + 1;
  p.fade(a, () => { for (const row of [0, 1]) for (let i = 0; i < n; i++) {
    const h = hash(i, row, 3), r = size * (0.36 + h * 0.1), up = stand * size * (0.9 + h * 0.6) + Math.abs(Math.sin(t * (6 + h * 2) + i)) * 9 * stand, x = (i + (row ? 0.5 : 0) + (h - 0.5) * 0.3) * size * 1.25 - size * 0.5, y = l.H + (row ? size * 0.42 : size * 0.05) - up - (l.tall ? size * 0.45 : 0), tone = row ? '#12080f' : '#1f0d18', kind = Math.floor(hash(i, row, 7) * 6);
    if (stand > 0.05) { const clap = Math.abs(Math.sin(t * (13 + h * 5) + i * 2)) * r * 0.8; for (const d of [-1, 1]) p.line([x + d * r * 1.2, y + r * 1.8, x + d * (r * 0.3 + clap), y - r * 1.7], tone, r * 0.5); }
    p.blob([x - r * 1.9, l.H + 20, x - r * 1.7, y + r * 1.25, x, y + r * 0.7, x + r * 1.7, y + r * 1.25, x + r * 1.9, l.H + 20], tone, '#5a2b35', 1.5);
    p.dot(x, y, r, tone, '#5a2b35', 1.5);
    if (kind === 0) { p.box(x - r * 0.75, y - r * 1.9, r * 1.5, r * 1.3, tone, 3, '#5a2b35', 1.5); p.oval(x, y - r * 0.7, r * 1.35, r * 0.24, tone, '#5a2b35', 1.5); } else if (kind === 1) p.dot(x, y - r * 1.1, r * 0.42, tone, '#5a2b35', 1.5); else if (kind === 2) for (const d of [-1, 1]) p.poly([x + d * r * 0.9, y - r * 0.4, x + d * r * 0.75, y - r * 1.5, x + d * r * 0.1, y - r * 0.9], tone, '#5a2b35', 1.5);
  } });
}
export function drawRoses(c, l, t) {
  const p = new Pen(c), s = l.screen;
  for (let i = 0; i < 14; i++) { const v = (t - 0.7 - i * 0.2) / 0.9; if (v <= 0) continue; const u = Math.min(1, v), x0 = hash(i, 1) * l.W, x = lerp(x0, s.x + s.w * (0.12 + 0.76 * hash(i, 2)), u), y = lerp(l.H, s.y + s.h * (0.95 + 0.07 * hash(i, 3)), u) - 4 * u * (1 - u) * l.H * 0.24; p.at(x, y, u * 7 + i, 1, 1, () => { p.line([0, 0, 0, 22], '#3f7d55', 3.5); p.line([0, 12, 7, 7], '#3f7d55', 3); p.dot(0, 0, 8, '#e23b3b', '#5a0f1a', 2); p.bow(0, 0, 3.5, 0, TAU * 0.7, '#8c1420', 2); }); }
}
