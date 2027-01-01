// Colours and the few brush strokes everything is made of. Units are metres; up is negative.
export const INK = '#2a2146', LEASH = '#ee2a45';
export const YK = 0.7, ZK = 0.9; // how much depth and height show on screen
export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const pick = (l, n) => l[Math.floor(n) % l.length];
const LINE = 0.036;

export function finish(g, fill, line = LINE, ink = INK) {
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (line) { g.strokeStyle = ink; g.lineWidth = line; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
export function oval(g, x, y, rx, ry, fill, line, turn = 0, ink) { g.beginPath(); g.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), turn, 0, TAU); finish(g, fill, line, ink); }
export function poly(g, pts, fill, line, ink) { g.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? g.lineTo(pts[i], pts[i + 1]) : g.moveTo(pts[0], pts[1]); g.closePath(); finish(g, fill, line, ink); }
// A closed shape that bends through the middle of every side.
export function soft(g, pts, fill, line, ink) {
  const n = pts.length / 2;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const x = pts[i * 2], y = pts[i * 2 + 1], j = ((i + 1) % n) * 2, mx = (x + pts[j]) / 2, my = (y + pts[j + 1]) / 2;
    if (!i) { const k = (n - 1) * 2; g.moveTo((x + pts[k]) / 2, (y + pts[k + 1]) / 2); }
    g.quadraticCurveTo(x, y, mx, my);
  }
  g.closePath();
  finish(g, fill, line, ink);
}
export function box(g, x, y, w, h, fill, line, ink) { g.beginPath(); g.rect(x, y, w, h); finish(g, fill, line, ink); }
// A limb: thick line with an ink edge. mid bends it.
export function limb(g, x0, y0, x1, y1, w, fill, mid = null, line = LINE) {
  const path = () => { g.beginPath(); g.moveTo(x0, y0); if (mid) g.quadraticCurveTo(mid[0], mid[1], x1, y1); else g.lineTo(x1, y1); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (line) { path(); g.strokeStyle = INK; g.lineWidth = w + line * 2; g.stroke(); }
  path(); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
}
export function stroke(g, pts, w = LINE, ink = INK) { g.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? g.lineTo(pts[i], pts[i + 1]) : g.moveTo(pts[0], pts[1]); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = w; g.stroke(); }
export function words(g, text, x, y, size, fill = INK, { align = 'center', font = '"Trebuchet MS", "Arial Rounded MT Bold", sans-serif', weight = 800 } = {}) { // text is set at 100 and scaled, since browsers dislike tiny fonts
  g.save(); g.translate(x, y); g.scale(size / 100, size / 100); g.font = `${weight} 100px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(text, 0, 0); g.restore();
}
export function at(g, x, y, fn, turn = 0, sx = 1, sy = sx) { g.save(); g.translate(x, y); if (turn) g.rotate(turn); if (sx !== 1 || sy !== 1) g.scale(sx, sy); fn(); g.restore(); }
export function star(g, x, y, r, fill, spikes = 5, turn = 0, inner = 0.45) { const p = []; for (let i = 0; i < spikes * 2; i++) { const a = turn + (i * Math.PI) / spikes - Math.PI / 2, q = i % 2 ? r * inner : r; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); } poly(g, p, fill, r * 0.12); }
export function heart(g, x, y, r, fill = LEASH) { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.6, y - r * 0.1, x - r * 0.8, y - r * 1.2, x, y - r * 0.35); g.bezierCurveTo(x + r * 0.8, y - r * 1.2, x + r * 1.6, y - r * 0.1, x, y + r); g.closePath(); finish(g, fill, r * 0.16); }
