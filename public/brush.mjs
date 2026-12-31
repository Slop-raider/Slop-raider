// The paintbox: wobbly shapes, brush dabs and the patterns that both the
// scenery and the players' own bodies are painted with.
export const TAU = Math.PI * 2;

export function hash(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mixed = new Map();
const parts = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mix(a, b, t) {
  const key = a + b + t;
  let out = mixed.get(key);
  if (!out) {
    const p = parts(a), q = parts(b);
    out = '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
    if (mixed.size > 6000) mixed.clear();
    mixed.set(key, out);
  }
  return out;
}
// Lighter for t > 0, darker (and a little warmer) for t < 0.
export const shade = (c, t) => (t >= 0 ? mix(c, '#fffaf0', t) : mix(c, '#2a1626', -t));

export class Pen {
  constructor(ctx, fine = true) {
    this.c = ctx;
    this.fine = fine;
    this.r = rng(1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
  seed(n) { this.r = rng(n); }
  j(a) { return (this.r() - 0.5) * 2 * a; }
  pick(list) { return list[Math.floor(this.r() * list.length)]; }

  // line: undefined = an outline in a darker tone of the fill, null = none.
  done(fill, line, w = 2) {
    const c = this.c;
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line !== null) {
      c.strokeStyle = line || shade(fill, -0.42);
      c.lineWidth = w;
      c.stroke();
    }
  }
  box(x, y, w, h, fill, line, lw, wob = 1.4) {
    const c = this.c, j = () => this.j(wob);
    c.beginPath();
    c.moveTo(x + j(), y + j());
    c.quadraticCurveTo(x + w / 2, y + j() * 1.6, x + w + j(), y + j());
    c.quadraticCurveTo(x + w + j() * 1.6, y + h / 2, x + w + j(), y + h + j());
    c.quadraticCurveTo(x + w / 2, y + h + j() * 1.6, x + j(), y + h + j());
    c.quadraticCurveTo(x + j() * 1.6, y + h / 2, x, y);
    c.closePath();
    this.done(fill, line, lw);
  }
  poly(pts, fill, line, lw) {
    const c = this.c;
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](pts[i] + this.j(0.8), pts[i + 1] + this.j(0.8));
    c.closePath();
    this.done(fill, line, lw);
  }
  blob(pts, fill, line, lw) {
    smooth(this.c, pts);
    this.done(fill, line, lw);
  }
  ell(x, y, rx, ry, fill, line, rot = 0, lw) {
    this.c.beginPath();
    this.c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU);
    this.done(fill, line, lw);
  }
  line(pts, color, w = 2) {
    const c = this.c, n = pts.length;
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    if (n === 4) c.lineTo(pts[2], pts[3]);
    else {
      for (let i = 2; i < n - 2; i += 2) {
        const last = i === n - 4;
        c.quadraticCurveTo(pts[i], pts[i + 1], last ? pts[n - 2] : (pts[i] + pts[i + 2]) / 2, last ? pts[n - 1] : (pts[i + 1] + pts[i + 3]) / 2);
      }
    }
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  // Loose visible strokes that model a surface.
  rub(x, y, w, h, color, n = 4, upright = false, alpha = 0.32) {
    if (!this.fine) return;
    const c = this.c;
    c.save();
    c.globalAlpha = alpha;
    c.strokeStyle = color;
    for (let i = 0; i < n; i++) {
      const at = (i + 0.5) / n, a = this.r() * 0.35, b = 0.65 + this.r() * 0.35;
      c.lineWidth = Math.max(1.5, ((upright ? w : h) / n) * (0.35 + this.r() * 0.5));
      c.beginPath();
      if (upright) { c.moveTo(x + w * at, y + h * a); c.lineTo(x + w * at + this.j(2), y + h * b); }
      else { c.moveTo(x + w * a, y + h * at); c.lineTo(x + w * b, y + h * at + this.j(2)); }
      c.stroke();
    }
    c.restore();
  }
}

// Smooth closed curve through the midpoints of a ring of points.
export function smooth(c, pts) {
  const n = pts.length;
  c.beginPath();
  c.moveTo((pts[n - 2] + pts[0]) / 2, (pts[n - 1] + pts[1]) / 2);
  for (let i = 0; i < n; i += 2) {
    const k = (i + 2) % n;
    c.quadraticCurveTo(pts[i], pts[i + 1], (pts[i] + pts[k]) / 2, (pts[i + 1] + pts[k + 1]) / 2);
  }
  c.closePath();
}

// Broad brush texture over a big area. Placement depends only on the cell, so
// every tile of the picture agrees about where each dab goes.
export function dabs(p, area, view, colors, { cell = 46, len = 34, w = 13, ang = 0, turn = 0.35, alpha = 0.5, seed = 7 } = {}) {
  const c = p.c;
  if (!p.fine) { cell *= 2.6; len *= 2.4; w *= 2.4; }
  const x0 = Math.max(area[0], view[0] - len * 2), x1 = Math.min(area[2], view[2] + len * 2);
  const y0 = Math.max(area[1], view[1] - len * 2), y1 = Math.min(area[3], view[3] + len * 2);
  c.save();
  c.globalAlpha = alpha;
  for (let i = Math.floor(x0 / cell); i * cell < x1; i++) {
    for (let k = Math.floor(y0 / cell); k * cell < y1; k++) {
      const h = hash(i, k, seed), h2 = hash(k, i, seed + 1), h3 = hash(i + 91, k, seed + 2);
      const x = (i + h) * cell, y = (k + h2) * cell;
      if (x < area[0] || x > area[2] || y < area[1] + w * 0.5 || y > area[3] - w * 0.5) continue;
      const a = ang + (h3 - 0.5) * 2 * turn, l = len * (0.5 + h);
      c.strokeStyle = colors[Math.floor(h3 * 997) % colors.length];
      c.lineWidth = w * (0.5 + h2 * 0.8);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    }
  }
  c.restore();
}

// ---------- patterns: scenery and body paint use the very same ones ----------

export const BRICK_W = 36, BRICK_H = 16;
export function bricks(p, x0, y0, x1, y1, color, { view, seed = 3, bw = BRICK_W, bh = BRICK_H, mortar = 0.38 } = {}) {
  const c = p.c;
  c.fillStyle = shade(color, mortar);
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (!p.fine) { bw *= 2; bh *= 2; }
  const v = view || [x0, y0, x1, y1];
  const r0 = Math.max(0, Math.floor((v[1] - y0) / bh)), r1 = Math.min((y1 - y0) / bh, (v[3] - y0) / bh + 1);
  for (let r = r0; r < r1; r++) {
    const off = r % 2 ? -bw / 2 : 0;
    const k0 = Math.max(0, Math.floor((v[0] - x0) / bw)), k1 = Math.min((x1 - x0) / bw + 1, (v[2] - x0) / bw + 2);
    for (let k = k0; k < k1; k++) {
      const h = hash(k, r, seed);
      const a = Math.max(x0, x0 + k * bw + off + 1.5), b = Math.min(x1, x0 + (k + 1) * bw + off - 1.5);
      const t = y0 + r * bh + 1.4, u = Math.min(y1, y0 + (r + 1) * bh - 1.2);
      if (b - a < 2 || u - t < 2) continue;
      c.fillStyle = shade(color, Math.round((h - 0.55) * 8) / 22);
      c.beginPath();
      c.moveTo(a + h * 2, t + h);
      c.lineTo(b - h, t + 1 - h);
      c.lineTo(b, u - h * 1.5);
      c.lineTo(a + 1 - h, u);
      c.closePath();
      c.fill();
    }
  }
}

export function stripes(p, x0, y0, x1, y1, color, { gap = 26, seed = 1 } = {}) {
  const c = p.c;
  c.fillStyle = color;
  for (let x = x0, i = 0; x < x1; x += gap, i++) {
    const j = (hash(i, seed) - 0.5) * 2;
    c.beginPath();
    c.moveTo(x + j, y0);
    c.quadraticCurveTo(x - j * 1.5, (y0 + y1) / 2, x + j, y1);
    c.lineTo(Math.min(x1, x + gap / 2 - j), y1);
    c.quadraticCurveTo(x + gap / 2 + j, (y0 + y1) / 2, Math.min(x1, x + gap / 2 + j), y0);
    c.closePath();
    c.fill();
  }
}

export function wool(p, x, y, rx, ry, color, seed = 1) {
  const c = p.c, n = Math.max(6, Math.round((rx + ry) / 9));
  const dark = shade(color, -0.24), lite = shade(color, 0.35);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    p.ell(x + Math.cos(a) * rx * 0.78, y + Math.sin(a) * ry * 0.74, rx * 0.3, ry * 0.36, color, dark, 0, 2);
  }
  p.ell(x, y, rx * 0.86, ry * 0.84, color, null);
  if (!p.fine) return;
  c.lineWidth = 2;
  for (let i = 0; i < n * 2.2; i++) {
    const a = hash(i, seed) * TAU, d = Math.sqrt(hash(seed, i)) * 0.8;
    const cx = x + Math.cos(a) * rx * d, cy = y + Math.sin(a) * ry * d, r = 4 + hash(i, seed, 5) * 4;
    c.strokeStyle = i % 3 ? dark : lite;
    c.beginPath();
    c.arc(cx, cy, r, a, a + 3.9);
    c.stroke();
  }
}

export function teapot(p, x, y, s, color, deco = 0) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const dark = shade(color, -0.42);
  p.line([-30, -44, -58, -48, -56, -16, -28, -16], dark, 11);
  p.line([-30, -44, -58, -48, -56, -16, -28, -16], color, 6.5);
  p.blob([22, -34, 40, -36, 46, -56, 62, -58, 58, -44, 44, -12, 22, -10], color);
  p.blob([-34, -52, 0, -62, 34, -52, 44, -26, 30, -2, 0, 2, -30, -2, -44, -26], color);
  p.blob([-22, -54, 0, -72, 22, -54, 0, -49], shade(color, 0.12));
  p.ell(0, -69, 5, 5, shade(color, 0.12));
  const d = shade(color, deco % 2 ? 0.7 : -0.35);
  if (deco % 4 === 1) for (let i = -1; i <= 1; i++) p.ell(i * 17, -26 - (i ? 0 : 4), 5, 5, d, null);
  else if (deco % 4 === 2) { p.line([-36, -30, 0, -20, 36, -30], d, 4); p.line([-35, -20, 0, -10, 35, -20], d, 4); }
  else if (deco % 4 === 3) { p.line([0, -12, -4, -28, 2, -40], d, 3); p.ell(2, -40, 7, 6, d, null); p.ell(-10, -26, 6, 4, d, null); p.ell(9, -26, 6, 4, d, null); }
  c.globalAlpha *= 0.55;
  p.line([-26, -40, -20, -48, -10, -51], shade(color, 0.7), 5);
  c.restore();
}

export function leaf(p, x, y, len, wide, ang, color, cuts = 0) {
  const c = p.c;
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  p.blob([0, 0, len * 0.18, -wide * 0.5, len * 0.55, -wide * 0.55, len, 0, len * 1.04, 0, len * 0.55, wide * 0.55, len * 0.18, wide * 0.5], color);
  const v = shade(color, 0.28);
  p.line([2, 0, len * 0.9, 0], v, 2.4);
  if (p.fine) {
    const n = Math.max(3, Math.round(len / 22));
    for (let i = 1; i < n; i++) {
      const a = (len * i) / n, h = wide * 0.36 * Math.sin((i / n) * 2.7);
      p.line([a, 0, a + len * 0.09, -h], v, 1.5);
      p.line([a, 0, a + len * 0.09, h], v, 1.5);
      if (cuts) { p.line([a + 4, -wide * 0.46, a + 1, -wide * 0.2], cuts, 5); p.line([a + 4, wide * 0.46, a + 1, wide * 0.2], cuts, 5); }
    }
  }
  c.restore();
}
