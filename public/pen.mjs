// The drawing hand: timing helpers, a pen that thinks in greys (for the films) or
// colours (for the studio), and a bendy-limbed cast member everybody is made from.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const part = (t, a, b) => clamp((t - a) / (b - a)); // how far between a and b
export const ease = (v) => v * v * (3 - 2 * v);
export const go = (t, a, b, from, to) => from + (to - from) * ease(part(t, a, b));
export const lin = (t, a, b, from, to) => from + (to - from) * part(t, a, b);
export const between = (t, a, b) => t >= a && t < b;
export const bop = (t, at, len = 0.3) => (t < at || t > at + len ? 0 : 1 - (t - at) / len); // a knock that dies away
export const ring = (t, at, hz = 5, die = 4) => (t < at ? 0 : Math.sin((t - at) * hz * TAU) * Math.exp(-(t - at) * die));
export const arc = (v) => 4 * v * (1 - v);
export function hash(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const hex = (a) => '#' + a.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };

const INK = 0.05;
export class Pen {
  // tint: [darkest, lightest]. With one, every colour comes out as a shade of it.
  constructor(c, tint = null) { this.c = c; this.tint = tint; this.known = new Map(); c.lineCap = 'round'; c.lineJoin = 'round'; }
  // A number is a grey from 0 (ink) to 1 (light); a string is a colour.
  css(v) {
    if (v && typeof v === 'object') return v; // a gradient
    if (!this.tint && typeof v === 'string') return v;
    let out = this.known.get(v);
    if (!out) {
      let g = v;
      if (typeof v === 'string') { const [r, gr, b] = rgb(v); g = (r * 0.35 + gr * 0.5 + b * 0.15) / 255; }
      const [d, l] = this.tint || ['#120d12', '#fff6e4'];
      out = mix(d, l, clamp(g));
      if (this.known.size > 900) this.known.clear();
      this.known.set(v, out);
    }
    return out;
  }
  done(fill, line = INK, w = 3) {
    const c = this.c;
    if (fill !== null && fill !== undefined) { c.fillStyle = this.css(fill); c.fill(); }
    if (line !== null && w) { c.strokeStyle = this.css(line); c.lineWidth = w; c.stroke(); }
  }
  at(x, y, turn, sx, sy, fn) {
    const c = this.c;
    c.save();
    c.translate(x, y);
    if (turn) c.rotate(turn);
    if (sx !== 1 || sy !== 1) c.scale(sx || 0.001, sy || 0.001);
    fn();
    c.restore();
  }
  fade(a, fn) { const c = this.c, was = c.globalAlpha; c.globalAlpha = was * clamp(a); fn(); c.globalAlpha = was; }
  wash(fill, x = -20, y = -20, w = 680, h = 520) { this.c.fillStyle = this.css(fill); this.c.fillRect(x, y, w, h); }
  sky(top, bottom, y0 = 0, y1 = 480, x = -20, w = 680) {
    const g = this.c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, this.css(top)); g.addColorStop(1, this.css(bottom));
    this.c.fillStyle = g; this.c.fillRect(x, y0 - 20, w, y1 - y0 + 40);
  }
  glow(x, y, r, tone, a = 0.6) {
    const g = this.c.createRadialGradient(x, y, 0, x, y, r), [R, G, B] = rgb(this.css(tone));
    g.addColorStop(0, `rgba(${R},${G},${B},${a})`); g.addColorStop(1, `rgba(${R},${G},${B},0)`);
    this.c.fillStyle = g; this.c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  box(x, y, w, h, fill, r = 0, line, lw) {
    const c = this.c;
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    if (!r) c.rect(x, y, w, h);
    else {
      c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
    }
    this.done(fill, line, lw);
  }
  oval(x, y, rx, ry, fill, line, lw, turn = 0) { this.c.beginPath(); this.c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), turn, 0, TAU); this.done(fill, line, lw); }
  dot(x, y, r, fill, line = null, lw) { this.oval(x, y, r, r, fill, line, lw); }
  bow(x, y, r, a, b, line = INK, lw = 3) { this.c.beginPath(); this.c.arc(x, y, r, a, b); this.done(null, line, lw); }
  poly(pts, fill, line, lw) {
    const c = this.c;
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]);
    c.closePath();
    this.done(fill, line, lw);
  }
  // A closed soft shape through the middles of the given corners.
  blob(pts, fill, line, lw) {
    const c = this.c, n = pts.length / 2, X = (i) => pts[(i % n) * 2], Y = (i) => pts[(i % n) * 2 + 1];
    c.beginPath();
    c.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2);
    for (let i = 1; i <= n; i++) c.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
    c.closePath();
    this.done(fill, line, lw);
  }
  line(pts, tone = INK, w = 3) {
    const c = this.c;
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]);
    c.strokeStyle = this.css(tone); c.lineWidth = w; c.stroke();
  }
  // A limb: outlined, bending sideways by `bend`.
  hose(x0, y0, x1, y1, bend, w, tone, line = INK) {
    const c = this.c, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2 - (dy / l) * bend, (y0 + y1) / 2 + (dx / l) * bend, x1, y1);
    if (line !== null) { c.strokeStyle = this.css(line); c.lineWidth = w + 5; c.stroke(); }
    c.strokeStyle = this.css(tone); c.lineWidth = w; c.stroke();
  }
  text(words, x, y, size, tone, { font = 'italic 700', align = 'center', face = "Georgia, 'Times New Roman', serif" } = {}) {
    const c = this.c;
    c.font = `${font} ${size}px ${face}`; c.textAlign = align; c.textBaseline = 'middle';
    c.fillStyle = this.css(tone); c.fillText(words, x, y);
  }
  // Text broken into lines that fit, centred on y.
  words(text, x, y, size, tone, width, o) {
    const lines = [];
    this.c.font = `${o?.font || 'italic 700'} ${size}px ${o?.face || "Georgia, 'Times New Roman', serif"}`;
    for (const piece of text.split('\n')) {
      let line = '';
      for (const w of piece.split(' ')) { const next = line ? line + ' ' + w : w; if (line && this.c.measureText(next).width > width) { lines.push(line); line = w; } else line = next; }
      lines.push(line);
    }
    lines.forEach((l, i) => this.text(l, x, y + (i - (lines.length - 1) / 2) * size * 1.25, size, tone, o));
  }
}

// ---------- faces ----------
// eye: dot, wide, shut, happy, angry, sad, x. mouth: smile, flat, o, frown, grit, laugh, none.
export function eyes(p, x, y, gap, kind = 'dot', { look = [0, 0], r = 4, line = INK } = {}) {
  for (const s of [-1, 1]) {
    const X = x + s * gap;
    if (kind === 'wide') { p.oval(X, y, r * 2, r * 2.3, 1, line, 2.5); p.dot(X + look[0] * r, y + look[1] * r, r * 0.85, line); }
    else if (kind === 'shut') p.bow(X, y - r * 0.4, r * 1.3, 0.3, Math.PI - 0.3, line);
    else if (kind === 'happy') p.bow(X, y + r * 0.8, r * 1.3, Math.PI + 0.2, TAU - 0.2, line);
    else if (kind === 'x') { p.line([X - r, y - r, X + r, y + r], line); p.line([X + r, y - r, X - r, y + r], line); }
    else {
      p.oval(X + look[0] * r * 0.6, y + look[1] * r * 0.6, r * 0.85, r * 1.45, line, null);
      if (kind === 'angry') p.line([X - s * r * 1.5 , y - r * 1.5, X + s * r * 1.7, y - r * 2.9], line, 3.5);
      if (kind === 'sad') p.line([X - s * r * 1.5, y - r * 3, X + s * r * 1.7, y - r * 2.1], line, 3);
    }
  }
}
export function mouth(p, x, y, kind = 'smile', w = 9, line = INK) {
  if (kind === 'none') return;
  const c = p.c;
  if (kind === 'o') return p.oval(x, y, w * 0.45, w * 0.62, line, null);
  if (kind === 'grit') { p.box(x - w, y - w * 0.35, w * 2, w * 0.8, 1, 3, line, 2.5); for (let i = -1; i < 2; i++) p.line([x + i * w * 0.5, y - w * 0.35, x + i * w * 0.5, y + w * 0.45], line, 1.6); return; }
  if (kind === 'laugh') { c.beginPath(); c.moveTo(x - w, y - w * 0.3); c.lineTo(x + w, y - w * 0.3); c.quadraticCurveTo(x + w, y + w * 1.1, x, y + w * 1.1); c.quadraticCurveTo(x - w, y + w * 1.1, x - w, y - w * 0.3); c.closePath(); p.done(line, line, 2); p.oval(x, y + w * 0.75, w * 0.5, w * 0.25, 0.65, null); return; }
  const d = kind === 'smile' ? w * 0.6 : kind === 'frown' ? -w * 0.6 : 0;
  c.beginPath(); c.moveTo(x - w, y - d * 0.4); c.quadraticCurveTo(x, y + d * 1.4, x + w, y - d * 0.4);
  p.done(null, line, 3);
}

// ---------- the cast ----------
// Feet at (x, y), about 125 tall at s = 1, facing right (f = 1) or left (-1).
// Hands R (near) and L (far) are given from the shoulder; `walk` is a phase in radians.
export function toon(p, o) {
  const { x, y, s = 1, f = 1, lean = 0, walk = null, stride = 15, crouch = 0, up = 0, fat = 1, tall = 0, coat = 0.35, legs = 0.2, sleeve = coat, skin = 0.94, shoe = 0.08, glove = skin, skirt = 0, R = [22, 24], L = [-14, 27], shadow = 0.28 } = o;
  if (shadow) p.fade(shadow, () => p.oval(x, y + 1, 36 * s * fat, 6 * s, INK, null));
  p.at(x, y - up, o.turn || 0, s * f, s, () => {
    const hip = -44 + crouch * 24 - tall * 0.4, bob = walk === null ? 0 : Math.abs(Math.sin(walk)) * 3;
    const feet = o.feet || [0, 1].map((i) => { if (walk === null) return [i ? 9 * fat : -9 * fat, 0]; const a = walk + i * Math.PI; return [Math.cos(a) * stride, -Math.max(0, Math.sin(a)) * 12]; });
    const leg = ([fx, fy], i) => { p.hose(i ? 6 * fat : -6 * fat, hip - 4 - bob, fx, fy - 5, i ? -crouch * 14 - 3 : -crouch * 14 - 2, 9, legs); p.oval(fx + 5, fy - 4, 11, 6, shoe); };
    leg(feet[0], 0); leg(feet[1], 1);
    p.at(0, hip - bob, lean, 1, 1, () => {
      const top = -46 - tall, w = 19 * fat;
      const arm = ([hx, hy], sx, hold, bend) => { p.hose(sx, top + 10, sx + hx, top + 10 + hy, bend, 8, sleeve); if (hold) p.at(sx + hx, top + 10 + hy, 0, 1, 1, () => hold(p)); p.dot(sx + hx, top + 10 + hy, 6.5, glove, INK, 2.5); };
      arm(L, -w * 0.45, o.holdL, o.bendL ?? 6);
      if (skirt) p.blob([-w * 0.8, top, w * 0.8, top, w, top + 26, w * 1.25 * skirt, 34, w * 1.35 * skirt, 40, -w * 1.35 * skirt, 40, -w * 1.25 * skirt, 34, -w, top + 26], coat);
      else p.blob([-w * 0.75, top - 5, w * 0.75, top - 5, w * 1.1, top + 22, w * 1.12, 2, w * 0.8, 9, -w * 0.8, 9, -w * 1.12, 2, -w * 1.1, top + 22], coat);
      o.chest?.(p, top);
      p.at(3, top - 18, (o.tilt || 0) - lean * 0.4, o.big || 1, o.big || 1, () => {
        o.behind?.(p);
        p.oval(0, 0, 21, 22, skin);
        o.face?.(p);
        eyes(p, 7 + (o.look?.[0] || 0) * 2, -4, 6.5, o.eye, { look: o.look, r: 3.6 });
        if (o.nose !== 0) p.oval(18, 3, 7 * (o.nose || 1), 5.5 * (o.nose || 1), o.noseTone ?? skin, INK, 2.5);
        mouth(p, 7, 12, o.mouth, o.gob || 7);
        o.hat?.(p);
      });
      arm(R, w * 0.35, o.hold, o.bend ?? -6);
    });
  });
}
export const stepping = (t, a, b, rate) => (t < a || t > b ? null : (t - a) * rate); // walk phase only while moving
