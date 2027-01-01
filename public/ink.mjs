// A thick, friendly pen: every shape gets a fill and a dark outline.
export const INK = '#2b1a30';
const paths = new Map();
function parse(d) {
  let p = paths.get(d);
  if (!p) {
    p = [];
    for (const m of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
      const n = (m[2].match(/-?\d*\.?\d+/g) || []).map(Number), size = { M: 2, L: 2, Q: 4, C: 6, Z: 0 }[m[1]];
      if (!size) p.push(['Z']); else for (let i = 0; i < n.length; i += size) p.push([m[1], ...n.slice(i, i + size)]);
    }
    if (paths.size > 4000) paths.clear(); // flames and steam draw a new line every frame
    paths.set(d, p);
  }
  return p;
}
export function trace(c, d) {
  for (const [k, ...n] of parse(d)) { if (k === 'M') c.moveTo(...n); else if (k === 'L') c.lineTo(...n); else if (k === 'Q') c.quadraticCurveTo(...n); else if (k === 'C') c.bezierCurveTo(...n); else c.closePath(); }
}
export function round(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
export function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
export function mix(a, b, k) { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
export const light = (h, k = 0.3) => mix(h, '#fff3d6', k);
export const dark = (h, k = 0.3) => mix(h, '#2b1a40', k);
export const fade = (h, a) => `rgba(${rgb(h).join(',')},${Math.round(a * 1000) / 1000})`;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };

export class Pen {
  constructor(c, line = 4) { this.c = c; this.w = line; c.lineJoin = 'round'; c.lineCap = 'round'; }
  done(fill, line = this.w, ink = INK) {
    const { c } = this;
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = ink; c.lineWidth = line; c.stroke(); }
    return this;
  }
  box(x, y, w, h, r, fill, line) { this.c.beginPath(); round(this.c, x, y, w, h, r); return this.done(fill, line); }
  oval(x, y, rx, ry, fill, line, turn = 0) { this.c.beginPath(); this.c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), turn, 0, Math.PI * 2); return this.done(fill, line); }
  d(d, fill, line) { this.c.beginPath(); trace(this.c, d); return this.done(fill, line); }
  // A line without a fill. With rim, it gets the dark outline too, like a wire or a strap.
  line(d, color = INK, w = this.w, rim = 0) {
    const { c } = this;
    c.beginPath(); trace(c, d);
    if (rim) { c.strokeStyle = INK; c.lineWidth = w + rim * 2; c.stroke(); }
    c.strokeStyle = color; c.lineWidth = w; c.stroke();
    return this;
  }
  at(x, y, a, fn, k = 1) { const { c } = this; c.save(); c.translate(x, y); if (a) c.rotate(a); if (k !== 1) c.scale(k, k); fn(this); c.restore(); return this; }
  text(t, x, y, px, color = INK, { align = 'center', face = 'Georgia, serif', weight = 700, base = 'middle', italic = false } = {}) {
    const { c } = this;
    c.font = `${italic ? 'italic ' : ''}${weight} ${px}px ${face}`; c.textAlign = align; c.textBaseline = base; c.fillStyle = color; c.fillText(t, x, y);
    return this;
  }
}
const widths = new Map();
// Breaks words into lines no wider than wide.
export function wrap(c, text, wide, font) {
  const key = font + wide + text;
  let lines = widths.get(key);
  if (lines) return lines;
  c.font = font; lines = [];
  for (const part of String(text).split('\n')) {
    let now = '';
    for (let word of part.split(' ')) {
      if (now && c.measureText(now + ' ' + word).width > wide) { lines.push(now); now = ''; }
      while (c.measureText(word).width > wide && word.length > 4) { let n = word.length - 1; while (n > 3 && c.measureText(word.slice(0, n)).width > wide) n--; lines.push(word.slice(0, n)); word = word.slice(n); }
      now = now ? now + ' ' + word : word;
    }
    lines.push(now);
  }
  if (widths.size > 400) widths.clear();
  widths.set(key, lines);
  return lines;
}
// Repeatable chance.
export function dice(seed) {
  let s = seed >>> 0 || 1;
  const roll = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  roll.pick = (list) => list[Math.floor(roll() * list.length)];
  return roll;
}
