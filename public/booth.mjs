// The booth, the fog, the mountain and the gate. Draws what it is told; decides nothing.
import { Pen, INK, light, dark, mix, fade, clamp, ease, wrap, dice } from './ink.mjs';
import { KINDS } from './kinds.mjs';
import { FULL, fmtKg } from './shift.mjs';
import { traveller, back, bust, CALM } from './faces.mjs';
export const SERIF = 'Georgia, "Times New Roman", serif', SANS = '"Trebuchet MS", "Nunito", sans-serif';
const CREAM = '#fff3d6', BRASS = '#d9a441', WOOD = '#8a5638', PLUM = '#3b2438';

// Two arrangements of the same desk: wide, and tall for a phone held upright.
export function layout(w, h) {
  const tall = h > w * 1.02, L = { w, h, tall };
  if (tall) {
    L.W = 760; L.H = clamp(760 * h / w, 1100, 1700); L.cx = 506;
    L.floor = clamp(L.H - 500, 640, 960);
    Object.assign(L, { tl: 18, tr: 238, cl: 268, cr: 744, kettle: [122, L.floor + 128], dial: [506, L.floor + 112], dialR: 84, pass: [336, L.floor + 356], stamp: [626, L.floor + 330], plate: [380, L.floor + 236], plateW: 724 });
    L.plate[1] = L.floor + 244; L.pass[1] = Math.min(L.H - 104, L.floor + 372); L.stamp[1] = L.pass[1] - 20; L.head = 470; L.win = [26, 36, 734, L.floor - 34]; L.peak = [150, L.floor - 34]; L.gate = [676, L.floor - 34]; L.lamp = 700;
  } else {
    L.H = 800; L.W = clamp(800 * w / h, 1120, 2000); L.cx = L.W / 2; L.floor = 606;
    const c = L.cx; Object.assign(L, { tl: c - 552, tr: c - 292, cl: c - 240, cr: c + 240, kettle: [c - 448, 694], dial: [c, 688], dialR: 58, pass: [c + 384, 658], stamp: [Math.min(c + 530, L.W - 54), 590], plate: [c, 779], plateW: 940, head: c, win: [Math.max(18, c - 640), 34, Math.min(L.W - 18, c + 640), 572], peak: [c - 372, 572], gate: [c + 400, 572], lamp: c + 300 });
  }
  L.rim = L.floor - 225; L.headY = L.rim - 190; L.ear = [L.W - 62, L.rim - 128]; L.hands = [L.head, L.rim - 68];
  L.scale = Math.min(w / L.W, h / L.H); L.ox = (w - L.W * L.scale) / 2; L.oy = (h - L.H * L.scale) / 2;
  L.fs = (px, css = 13) => Math.max(px, css / L.scale); if (!tall && L.scale < 0.72) L.plateW = Math.min(L.W - 60, 1260);
  return L;
}

// ---------- outside ----------
const sky = (d) => [mix('#22365f', '#d98a86', d), mix('#4a6f9e', '#f4c79a', d), mix('#86a9c2', '#fbe6c0', d)];
const slope = (u) => 1 - Math.abs(u) ** 1.35 * (1.1 - 0.1 * Math.abs(u));
// What everyone has confiscated this week, as a heap. Returns where the top of it is.
export function heapSpots(heap, L) {
  const n = heap.top.length, tall = 96 + 250 * (1 - Math.exp(-heap.total / 260)), wide = 130 + tall * 0.7, roll = dice(77), spots = [];
  for (let i = 0; i < n; i++) { const late = i / Math.max(1, n - 1), u = (roll() * 2 - 1) * (0.95 - late * 0.7), top = slope(u) * tall; spots.push({ kind: heap.top[i], x: L.peak[0] + u * wide, y: L.peak[1] - 6 - top * (0.3 + 0.66 * (late + (1 - late) * roll())), a: (roll() - 0.5) * 1.6 }); }
  return { tall, wide, spots: spots.sort((a, b) => a.y - b.y) };
}
export function outside(p, L, heap, dawn) {
  const { c } = p, [x0, y0, x1, y1] = L.win, [a, b, d] = sky(dawn);
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(0.6, b); g.addColorStop(1, d);
  c.fillStyle = g; c.fillRect(0, 0, L.W, L.H);
  const [gx, gy] = L.gate, glow = c.createRadialGradient(gx, gy - 90, 4, gx, gy - 90, 230); glow.addColorStop(0, 'rgba(255,244,205,.95)'); glow.addColorStop(0.2, 'rgba(255,232,170,.5)'); glow.addColorStop(1, 'rgba(255,232,170,0)');
  c.fillStyle = glow; c.fillRect(gx - 240, gy - 330, 480, 340);
  p.d(`M${gx - 26} ${gy} L${gx - 26} ${gy - 86} Q${gx - 26} ${gy - 122} ${gx} ${gy - 124} Q${gx + 26} ${gy - 122} ${gx + 26} ${gy - 86} L${gx + 26} ${gy} Z`, '#fff8dc', 0);
  // the mountain
  const { tall, wide, spots } = heapSpots(heap, L), [mx, my] = L.peak, far = mix(b, '#2a3350', 0.55);
  c.beginPath(); c.moveTo(mx - wide * 1.3, my + 8); for (let i = -10; i <= 10; i++) c.lineTo(mx + i / 10 * wide, my - slope(i / 10) * tall * (0.97 + (i * i * 7 % 5) * 0.012)); c.lineTo(mx + wide * 1.3, my + 8); c.closePath(); c.fillStyle = far; c.fill();
  for (const s of spots) p.at(s.x, s.y, s.a, () => { const k = KINDS[s.kind]; k.draw(p, mix(k.hue, far, 0.25), { t: 0 }); }, 0.42);
  for (let i = 0; i < 4; i++) { const y = y1 - 30 - i * 62, f = c.createLinearGradient(0, y - 60, 0, y + 70); f.addColorStop(0, fade(d, 0)); f.addColorStop(0.5, fade(d, 0.3 - i * 0.05)); f.addColorStop(1, fade(d, 0)); c.fillStyle = f; c.fillRect(0, y - 60, L.W, 130); }
}
export function queue(p, L, people, t) { // whoever is still waiting, in the fog
  const { c } = p; c.save();
  people.forEach((q, i) => { c.globalAlpha = 0.34 - i * 0.07; p.at(L.gate[0] - 96 - i * (L.tall ? 0 : 46) - (L.tall ? 150 + i * 30 : 0), L.gate[1] - 10 - i * 7, 0, () => back(p, q, t * 0.15 + i), 0.72 - i * 0.07); });
  c.restore();
}
export function rain(p, L, t, much) {
  if (much < 0.02) return; const { c } = p, [x0, y0, x1, y1] = L.win; c.beginPath();
  for (let i = 0; i < 46 * much; i++) { const x = x0 + ((i * 137.5 + t * 40) % (x1 - x0)), y = y0 + ((i * 211.7 + t * (640 + (i % 5) * 70)) % (y1 - y0)); c.moveTo(x, y); c.lineTo(x - 3, y + 20); }
  c.strokeStyle = 'rgba(225,238,255,.28)'; c.lineWidth = 2; c.stroke();
}
// ---------- inside ----------
export function inside(p, L) { // everything that never moves
  const { c } = p, [x0, y0, x1, y1] = L.win, f = L.floor;
  c.fillStyle = PLUM; c.beginPath(); c.rect(0, 0, L.W, y0); c.rect(0, 0, x0, L.H); c.rect(x1, 0, L.W - x1, L.H); c.rect(0, y1, L.W, L.H - y1); c.fill();
  for (let x = -20; x < L.W; x += 62) p.line(`M${x} ${y1} L${x} ${L.H}`, dark(PLUM, 0.5), 3);
  p.box(x0 - 14, y0 - 30, 20, y1 - y0 + 34, 4, WOOD); p.box(x1 - 6, y0 - 30, 20, y1 - y0 + 34, 4, WOOD); p.box(-10, y0 - 46, L.W + 20, 50, 4, WOOD); p.box(-10, y1 - 6, L.W + 20, 22, 4, light(WOOD, 0.18));
  const px = L.tall ? 128 : L.cx, pw = L.fs(300, 130) / 1; p.box(px - pw / 2, y0 - 37, pw, L.fs(34, 17), 6, '#2f5d62'); p.text('LIMIT: SEVEN KILOS', px, y0 - 37 + L.fs(34, 17) / 2, L.fs(20, 10), CREAM, { face: SANS });
  // the desk
  const top = f + 12, g = c.createLinearGradient(0, top, 0, L.H); g.addColorStop(0, '#9a6240'); g.addColorStop(1, '#5c3630');
  c.fillStyle = g; c.fillRect(-10, top, L.W + 20, L.H - top + 10); p.line(`M-10 ${top} L${L.W + 10} ${top}`, INK, 5); p.line(`M-10 ${top + 7} L${L.W + 10} ${top + 7}`, '#c98a58', 5);
  for (let i = 0; i < 9; i++) { const y = top + 34 + i * 58; if (y < L.H) p.line(`M${(i * 97) % 80 - 40} ${y} Q${L.W / 2} ${y + (i % 2 ? 12 : -8)} ${L.W + 20} ${y + 4}`, 'rgba(60,28,30,.22)', 3); }
  // the scale's platform
  p.box(L.cl - 26, f + 2, L.cr - L.cl + 52, 16, 6, '#9aa4b6'); p.box(L.cx - 46, f + 16, 92, 24, 3, '#6d778c');
}
export function lampLight(p, L, t, dawn) {
  const { c } = p, x = L.lamp, k = 0.96 + Math.sin(t * 2.3) * 0.02, y = L.win[1] + (L.tall ? 10 : 30);
  const v = c.createRadialGradient(L.cx, L.floor - 120, L.H * 0.3, L.cx, L.floor - 120, L.H * (L.tall ? 0.95 : 1.15)); v.addColorStop(0, 'rgba(24,10,44,0)'); v.addColorStop(1, `rgba(24,10,44,${0.62 - dawn * 0.35})`); c.fillStyle = v; c.fillRect(-10, -10, L.W + 20, L.H + 20);
  c.globalCompositeOperation = 'screen'; const g = c.createRadialGradient(x, y + 10, 8, x - 60, y + 170, L.tall ? 620 : 640); g.addColorStop(0, `rgba(255,214,130,${0.55 * k})`); g.addColorStop(0.25, `rgba(255,178,96,${0.2 * k})`); g.addColorStop(1, 'rgba(255,160,90,0)'); c.fillStyle = g; c.fillRect(-10, -10, L.W + 20, L.H + 20); c.globalCompositeOperation = 'source-over';
  p.line(`M${x} -10 L${x} ${y - 40}`, INK, 5); p.oval(x, y + 2, 15, 12, '#fff6cf', 3); p.d(`M${x - 46} ${y} Q${x - 30} ${y - 44} ${x} ${y - 46} Q${x + 30} ${y - 44} ${x + 46} ${y} Z`, '#2f6a5c'); p.line(`M${x - 28} ${y - 14} Q${x - 18} ${y - 32} ${x - 4} ${y - 36}`, '#7fb8a4', 5);
}
// ---------- the suitcase ----------
export function caseBack(p, L, person, open) {
  const { cl, cr, rim, floor } = L, h = person.bag, k = ease(open);
  if (k > 0) { const y = rim - 64 * k; p.d(`M${cl - 12} ${rim + 4} L${cl + 14} ${y} Q${cl + 16} ${y - 10} ${cl + 30} ${y - 10} L${cr - 30} ${y - 10} Q${cr - 16} ${y - 10} ${cr - 14} ${y} L${cr + 12} ${rim + 4} Z`, h); if (k > 0.5) { p.d(`M${cl + 8} ${rim} L${cl + 28} ${y + 2} L${cr - 28} ${y + 2} L${cr - 8} ${rim} Z`, mix(h, '#f0d8b0', 0.55), 3); p.line(`M${cl + 40} ${rim - 22} Q${L.cx} ${rim - 10} ${cr - 40} ${rim - 22}`, dark(h, 0.3), 3); } }
  p.box(cl - 14, rim, cr - cl + 28, floor - rim + 10, 14, dark(h, 0.35)); p.box(cl, rim + 6, cr - cl, floor - rim - 4, 8, mix(h, '#2a1630', 0.68), 0);
  for (let x = cl + 34; x < cr; x += 48) p.line(`M${x} ${rim + 10} L${x} ${floor - 2}`, mix(h, '#2a1630', 0.55), 3);
  if (person.deep) for (let i = 0; i < 9; i++) p.at(cl + 30 + (i * 173) % (cr - cl - 50), rim + 30 + (i * 67) % 170, 0, () => p.d('M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z', '#f6dc8a', 0));
}
export function caseFront(p, L, person, zip, open, t) {
  const { cl, cr, rim, floor } = L, h = person.bag, k = ease(open), H = floor - rim + 12, now = H + (34 - H) * k, y = floor + 12 - now, w = cr - cl + 28, x = cl - 14;
  p.box(x, y, w, now, 14 - 6 * k, h);
  if (k < 0.55) {
    const { c } = p; c.save(); c.globalAlpha = 1 - k / 0.55;
    p.d(`M${L.cx - 50} ${rim} L${L.cx - 44} ${rim - 26} Q${L.cx - 42} ${rim - 36} ${L.cx - 30} ${rim - 36} L${L.cx + 30} ${rim - 36} Q${L.cx + 42} ${rim - 36} ${L.cx + 44} ${rim - 26} L${L.cx + 50} ${rim}`, null, 17); p.line(`M${L.cx - 50} ${rim} L${L.cx - 44} ${rim - 26} Q${L.cx - 42} ${rim - 36} ${L.cx - 30} ${rim - 36} L${L.cx + 30} ${rim - 36} Q${L.cx + 42} ${rim - 36} ${L.cx + 44} ${rim - 26} L${L.cx + 50} ${rim}`, dark(h, 0.35), 9);
    for (const u of [cl + 62, cr - 88]) p.box(u, y, 26, now, 2, dark(h, 0.3));
    const zy = rim + 38, zx = cl + 16 + (cr - cl - 32) * zip;
    p.line(`M${cl + 4} ${zy} L${cr - 4} ${zy}`, '#d8d2c4', 11, 3); for (let u = cl + 12; u < cr - 6; u += 11) p.line(`M${u} ${zy - 5} L${u} ${zy + 5}`, INK, 2.5);
    if (zip > 0.01) p.d(`M${cl + 4} ${zy - 7} Q${(cl + zx) / 2} ${zy - 18 - zip * 10} ${zx} ${zy} Q${(cl + zx) / 2} ${zy + 18 + zip * 10} ${cl + 4} ${zy + 7} Z`, '#1d1226', 3);
    const bob = zip < 0.01 ? Math.sin(t * 4) * 5 : 0; p.at(zx + bob, zy, 0, () => { p.box(-11, -11, 22, 22, 5, BRASS); p.d('M-6 11 L6 11 L10 42 Q0 50 -10 42 Z', light(BRASS, 0.2)); });
    p.at(L.cx - 116, rim + 128, -0.12, () => { p.oval(0, 0, 44, 30, '#f0dcae'); p.text('SPAIN?', 0, 0, 18, '#a8443c', { face: SANS }); }); p.at(L.cx + 108, rim + 140, 0.1, () => { p.box(-46, -24, 92, 48, 5, '#4f86a8'); p.text('FRAGILE-ISH', 0, 0, 13, CREAM, { face: SANS }); });
    if (person.wet) p.d(`M${cl + 200} ${floor + 12} Q${cl + 210} ${floor + 34} ${cl + 220} ${floor + 12} Z`, '#8fc4dc', 3);
    c.restore();
  } else { p.box(L.cx - 26, y + 8, 52, 18, 4, BRASS, 3); }
}
export function trayBack(p, L) { const { tl, tr, floor, rim } = L; p.box(tl - 12, rim + 46, tr - tl + 24, floor - rim - 36, 6, '#6a4630'); p.box(tl, rim + 54, tr - tl, floor - rim - 52, 4, '#2c1a2c', 0); for (let x = tl + 40; x < tr; x += 44) p.line(`M${x} ${rim + 56} L${x} ${floor}`, '#3c2536', 3); }
export function trayFront(p, L, k) { const { tl, tr, floor } = L; p.box(tl - 14, floor - 30, tr - tl + 28, 42, 5, mix('#a8744a', '#e8b46a', k)); const n = L.fs(20, 11); p.text('STAYS BEHIND', (tl + tr) / 2, floor - 9, Math.min(n, (tr - tl) / 9), INK, { face: SANS }); }

// ---------- instruments ----------
export const needleAngle = (kg) => (kg <= 7 ? -2.05 + kg / 7 * 2.45 : 0.4 + 1.6 * (1 - Math.exp(-(kg - 7) / 9)));
export function dial(p, L, needle, kg, lean, glow, t, warmth = 0) {
  const [x, y] = L.dial, r = L.dialR, { c } = p, over = kg > 7.001;
  if (warmth) {
    const halo = c.createRadialGradient(x, y, r * 0.85, x, y, r * 1.94);
    halo.addColorStop(0, fade('#fff2a1', warmth));
    halo.addColorStop(0.48, fade('#ffb344', warmth * 0.56));
    halo.addColorStop(1, fade('#ff9f3c', 0));
    c.fillStyle = halo; c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    for (const [dx, dy, size] of [[-1.42, -0.5, 1], [-1.6, -0.13, 0.5], [1.32, 0.31, 0.8]]) {
      p.at(x + r * dx, y + r * dy, 0.08, () => p.d('M0 -14 Q2 -2 10 0 Q2 2 0 14 Q-2 2 -10 0 Q-2 -2 0 -14 Z', '#fff4af', 0), size * warmth);
    }
  }
  if (glow) { const g = c.createRadialGradient(x, y, r * 0.8, x, y, r * 1.9); g.addColorStop(0, `rgba(255,226,140,${0.5 + Math.sin(t * 3) * 0.2})`); g.addColorStop(1, 'rgba(255,226,140,0)'); c.fillStyle = g; c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); }
  p.oval(x, y, r + 9, r + 9, mix(BRASS, '#ffef92', warmth), 5); p.oval(x, y, r, r, mix('#fbf3dc', '#ffdf8a', warmth), 4);
  c.beginPath(); c.arc(x, y, r * 0.84, needleAngle(FULL) - Math.PI / 2, 0.4 - Math.PI / 2);
  c.strokeStyle = '#eda527'; c.lineWidth = r * 0.2; c.lineCap = 'butt'; c.stroke();
  c.beginPath(); c.arc(x, y, r * 0.84, 0.4 - Math.PI / 2, 2 - Math.PI / 2); c.strokeStyle = '#d8584a'; c.lineWidth = r * 0.2; c.lineCap = 'butt'; c.stroke(); c.lineCap = 'round';
  for (let k = 0; k <= 7; k++) { const a = needleAngle(k); p.line(`M${x + Math.sin(a) * r * 0.9} ${y - Math.cos(a) * r * 0.9} L${x + Math.sin(a) * r * 0.74} ${y - Math.cos(a) * r * 0.74}`, INK, k === 7 ? 6 : 3); }
  const s = needleAngle(7); p.text('7', x + Math.sin(s) * r * 0.55, y - Math.cos(s) * r * 0.55, r * 0.3);
  p.text(fmtKg(kg), x, y + r * 0.52, r * 0.36, over ? '#b8342c' : INK, { face: SANS }); p.text('KG', x, y + r * 0.8, r * 0.17, '#7a6a66', { face: SANS });
  p.at(x, y, needle, () => {
    p.d(`M-5 12 L0 ${-r * 0.82} L5 12 Z`, mix(INK, '#a4421e', warmth), 0);
    if (warmth) p.line(`M0 0 L0 ${-r * 0.82}`, fade('#fffccc', warmth), 3);
  }); p.oval(x, y, r * 0.1, r * 0.1, BRASS, 3);
  if (lean > 0) { const a = needle, hx = x + Math.sin(a) * r * 0.8, hy = y - Math.cos(a) * r * 0.8; c.save(); c.globalAlpha = lean; p.at(hx, hy, 0.5, () => p.d('M-8 -4 Q0 -18 16 -14 L90 20 L78 62 L10 20 Q-10 12 -8 -4 Z', '#e0ac88')); c.restore(); }
  const on = over && !lean; p.oval(x + r + 24, y - r + 8, 10, 10, on ? '#ff5a48' : '#5a3038', 3); if (on) { const g = c.createRadialGradient(x + r + 24, y - r + 8, 2, x + r + 24, y - r + 8, 34); g.addColorStop(0, 'rgba(255,110,80,.6)'); g.addColorStop(1, 'rgba(255,110,80,0)'); c.fillStyle = g; c.fillRect(x + r - 12, y - r - 28, 72, 72); }
}
// down: 0 resting beside the passport, 1 pressed onto it.
export function desk(p, L, person, slot, down, inked, ready, t) {
  const [x, y] = L.pass, [sx, sy] = L.stamp, k = L.tall ? 1.22 : 0.92;
  if (person) p.at(x, y, -0.05, () => {
    if (person.dog) { p.box(-112, -66, 224, 132, 6, '#7a4a34', 0); p.line('M-112 -66 L112 -66 L112 66 L-112 66 Z', 'rgba(255,240,210,.35)', 3); p.text('(no papers)', 0, 0, 22, 'rgba(255,243,214,.65)', { italic: true }); return; }
    p.box(-116, -72, 232, 144, 8, '#7d2f3c'); p.box(-108, -66, 108, 132, 3, '#f0e4c6', 3); p.box(0, -66, 108, 132, 3, '#f6ecd2', 3);
    const { c } = p; c.save(); c.beginPath(); c.rect(-96, -54, 62, 72); c.clip(); c.fillStyle = '#a9c0cc'; c.fillRect(-96, -54, 62, 72); p.at(-65, -12, 0, () => traveller(p, person, { ...CALM, mouth: 'flat' }, 0.2), person.two ? 0.26 : 0.4); c.restore();
    p.line('M-96 -54 L-34 -54 L-34 18 L-96 18 Z', INK, 3);
    wrap(c, person.name, 92, `700 13px ${SANS}`).slice(0, 2).forEach((l, i) => p.text(l, -98, 32 + i * 14, 12, INK, { face: SANS, align: 'left' }));
    wrap(c, person.job, 94, `italic 500 12px ${SERIF}`).slice(0, 4).forEach((l, i) => p.text(l, 6, -48 + i * 14, 11.5, '#6a5a58', { align: 'left', italic: true, weight: 500 }));
    for (const v of [22, 36, 50]) p.line(`M12 ${v} L96 ${v}`, '#d8c8a4', 2);
  }, k);
  if (inked > 0) p.at(x + (person?.dog ? 0 : 52 * k), y + (person?.dog ? 0 : 22 * k), -0.2, () => { const { c } = p; c.save(); c.globalAlpha = Math.min(1, inked); p.box(-54, -25, 108, 50, 6, null, 0); c.strokeStyle = '#2f7a68'; c.lineWidth = 6; c.stroke(); p.text(person?.dog ? 'GOOD DOG' : 'PASSED', 0, 1, person?.dog ? 18 : 23, '#2f7a68', { face: SANS }); c.restore(); }, k);
  const tx = x + (person?.dog ? 0 : 52 * k), ty = y + 14 * k, q = ease(Math.min(1, down * 1.6)), lift = Math.sin(Math.min(1, down * 1.25) * Math.PI) * 120, hx = sx + (tx - sx) * q, hy = sy + (ty - sy) * q - (down < 0.8 ? lift : 0);
  if (ready && !down) { const { c } = p, g = c.createRadialGradient(sx, sy, 10, sx, sy, 110); g.addColorStop(0, `rgba(255,226,140,${0.35 + Math.sin(t * 4) * 0.15})`); g.addColorStop(1, 'rgba(255,226,140,0)'); c.fillStyle = g; c.fillRect(sx - 120, sy - 120, 240, 240); }
  p.at(hx, hy, 0, () => { p.box(-50, 26, 100, 24, 6, '#4a3340'); p.d('M-34 28 Q-30 2 -13 -8 L13 -8 Q30 2 34 28 Z', BRASS); p.oval(0, -34, 24, 29, '#a8423a'); p.line('M-10 -48 Q-15 -38 -12 -26', '#f0a890', 6); p.line('M-20 20 Q-18 8 -8 0', '#ffe9b0', 5); }, k);
}
export function kettle(p, L, heat, t) {
  const [x, y] = L.kettle, boil = heat >= 1, k = L.tall ? 1 : 0.9;
  p.at(x, y, boil ? Math.sin(t * 40) * 0.025 : 0, () => {
    p.box(-46, 40, 92, 15, 5, '#3a3344'); for (let i = -2; i <= 2; i++) p.oval(i * 14, 38, 4.5, 7 + Math.sin(t * 12 + i) * 2, '#5aa8f0', 0);
    p.d('M-34 -28 Q0 -74 34 -28', null, 13); p.line('M-34 -28 Q0 -74 34 -28', '#3a3344', 7); p.d('M36 2 L64 -22 L72 -14 L44 20 Z', '#b8564a'); p.d('M-46 32 Q-54 -18 -26 -26 L26 -26 Q54 -18 46 32 Q0 40 -46 32 Z', '#c8645a'); p.oval(0, -28, 26, 7, '#d98070'); p.oval(0, -36, 6, 6, INK, 0); p.line('M-32 16 Q-36 -8 -22 -14', '#f2b0a0', 6);
  }, k);
  const n = heat < 0.5 ? 1 : boil ? 6 : 3; for (let i = 0; i < n; i++) { const u = (t * (boil ? 1.6 : 0.6) + i / n) % 1; p.oval(x + 68 * k + Math.sin(u * 7 + i) * 8 + u * 26, y - 20 * k - u * 96, 5 + u * 15, 5 + u * 13, `rgba(240,246,255,${(1 - u) * (boil ? 0.5 : 0.25)})`, 0); }
}
export function ear(p, L, k, left, warm, t) {
  if (k < 0.01) return; const [x, y] = L.ear, q = ease(k);
  p.at(x + (1 - q) * 190, y, -0.06, () => {
    if (warm) p.oval(0, 0, 104, 112, `rgba(255,232,160,${0.2 + Math.sin(t * 6) * 0.08})`, 0);
    p.d('M70 -190 Q20 -160 22 -96 L22 110 Q30 190 110 220 L110 -190 Z', '#e0ac88'); p.d('M110 -230 Q0 -214 6 -108 Q30 -128 110 -134 Z', '#2f4468'); p.line('M8 -112 Q36 -132 110 -138', BRASS, 7, 2);
    p.d('M28 -74 Q-58 -106 -66 -20 Q-66 34 -38 52 Q-22 62 -20 84 Q-8 112 20 98 Q34 86 30 54 Z', '#e8b694'); p.d('M14 -48 Q-34 -62 -40 -14 Q-40 10 -24 26 Q-10 40 -4 58 M8 -16 Q-16 -18 -14 6 Q-10 22 8 22', null, 5);
  });
  for (let i = 0; i < Math.max(3, left); i++) p.oval(x - 42 + i * 26 + (1 - q) * 190, y + 140, 9, 9, i < left ? '#ffe08a' : '#4a3a4c', 3);
}
// Open hands offered across the counter so a traveller can try to put something right.
export function hands(p, L, person, h, t) {
  if (!person || person.dog || (h.open < 0.01 && h.spark < 0.01)) return;
  const [x, y] = L.hands, { c } = p, q = ease(h.open);
  if (h.open >= 0.01) {
    const oy = (1 - q) * 58, bob = Math.sin(t * 3.2) * 2.5, busy = h.phase === 'trying' || h.phase === 'pairing';
    const spread = busy ? 44 : 58;
    const leftLook = person.look, rightLook = person.two ? person.other : person.look;
    c.save(); c.globalAlpha = q;
    if (h.warm || h.phase === 'holding' || busy) {
      const a = h.warm ? 0.42 + Math.sin(t * 6) * 0.1 : busy ? 0.28 : 0.2;
      const g = c.createRadialGradient(x, y + oy - 4, 16, x, y + oy - 4, h.warm ? 132 : 110);
      g.addColorStop(0, `rgba(255,234,168,${a})`); g.addColorStop(1, 'rgba(255,234,168,0)');
      c.fillStyle = g; c.fillRect(x - 140, y + oy - 140, 280, 220);
    }
    const palm = (side, look, hasItem) => {
      const sx = x + side * spread, sy = y + oy + bob * (hasItem ? 0.5 : 1);
      p.at(sx, sy, side * (hasItem ? -0.06 : -0.14), () => {
        // cuff & wrist reaching over the sill
        p.d(`M${side * 8} 34 L${side * 30} 44 L${side * 36} 14 L${side * 12} 6 Z`, look.top, 3.5);
        p.line(`M${side * 14} 10 L${side * 32} 18`, light(look.top, 0.35), 3);
        // open cupped palm
        p.d(`M${-side * 32} -2 Q${-side * 36} 22 ${-side * 6} 26 Q${side * 22} 28 ${side * 26} 6 Q${side * 24} -12 ${side * 4} -10 Q${-side * 16} -12 ${-side * 32} -2 Z`, look.skin, 3.5);
        // curled fingertips along the outer edge and a thumb tucked inside
        p.line(`M${-side * 24} 6 Q${-side * 12} 16 ${side * 8} 15`, dark(look.skin, 0.28), 3);
        p.d(`M${side * 12} -6 Q${side * 22} -20 ${side * 6} -22 Q${-side * 4} -18 ${side * 4} -8`, look.skin, 3);
      });
    };
    const drawHeld = (thing, dx, dy, tilt) => {
      if (!thing) return;
      const kd = KINDS[thing.kind], sc = Math.min(0.84, 92 / kd.w, 70 / kd.h);
      p.at(x + dx, y + oy + dy + bob * 0.6, tilt, () => kd.draw(p, thing.hue, { t, open: false, word: thing.word }), sc);
    };
    palm(-1, leftLook, !!h.left);
    palm(1, rightLook, !!h.right || (h.phase === 'trying' && !!h.left));
    if (h.phase === 'trying') {
      drawHeld(h.left, 0, -14, Math.sin(t * 4) * 0.05);
    } else {
      drawHeld(h.left, -spread * 0.72, -16, -0.06);
      drawHeld(h.right, spread * 0.72, -16, 0.06 + Math.sin(t * 5) * 0.07);
    }
    c.restore();
  }
  if (h.spark > 0.01) {
    const u = 1 - h.spark;
    c.save(); c.globalAlpha = h.spark;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + u * 0.4, dist = 24 + u * 96, sx = x + Math.cos(a) * dist, sy = y - 10 + Math.sin(a) * dist * 0.65;
      p.at(sx, sy, a, () => p.d('M0 -11 Q2 -2 9 0 Q2 2 0 11 Q-2 2 -9 0 Q-2 -2 0 -11 Z', i % 2 ? '#fff4af' : '#fbf3dc', 0), (0.65 + (i % 3) * 0.2) * h.spark);
    }
    c.restore();
  }
}

// ---------- words ----------
export function bubble(p, L, say, twin) {
  const { c } = p, px = L.fs(23, 14.5), font = `500 ${px}px ${SERIF}`, wide = L.tall ? 470 : 300, lines = wrap(c, say.text, wide, font); c.font = font;
  const w = Math.max(...lines.map((l) => c.measureText(l).width)) + 44, h = lines.length * px * 1.28 + 30, side = twin === 0 ? -1 : 1, pop = ease(Math.min(1, say.age * 6)), low = say.low || 0;
  let x, y, tail;
  if (L.tall) { x = clamp(L.head + side * 40 - w / 2, 36, L.W - w - 34); y = Math.max(62, L.headY - 190 + low * 0.5 - h); tail = [clamp(L.head + (twin == null ? 0 : side * 80), x + 40, x + w - 40), y + h, 0]; } else { x = side > 0 ? L.head + (twin == null ? 104 : 176) : L.head - 176 - w; y = Math.max(50, L.headY - 72 + low - h / 2); tail = [side > 0 ? x : x + w, L.headY + low * 0.9 - 6, side]; }
  c.save(); c.globalAlpha = Math.min(1, say.age * 8, Math.max(0, (say.long - say.age) * 4)); c.translate(0, (1 - pop) * 10);
  p.box(x, y, w, h, 20, '#fffaea', 4);
  if (tail[2]) { const ty = clamp(tail[1], y + 26, y + h - 26), s = tail[2]; p.d(`M${tail[0] + s * 4} ${ty - 12} L${tail[0] - s * 26} ${ty + 6} L${tail[0] + s * 4} ${ty + 14} Z`, '#fffaea', 4); p.box(tail[0] + (s > 0 ? 2 : -14), ty - 11, 12, 24, 0, '#fffaea', 0); } else { p.d(`M${tail[0] - 14} ${tail[1] - 4} L${tail[0]} ${tail[1] + 26} L${tail[0] + 14} ${tail[1] - 4} Z`, '#fffaea', 4); p.box(tail[0] - 12, tail[1] - 13, 24, 11, 0, '#fffaea', 0); }
  lines.forEach((l, i) => p.text(l, x + w / 2, y + 15 + px * 0.64 + i * px * 1.28, px, INK, { weight: 500, face: SERIF, italic: /^\(/.test(say.text) })); c.restore();
}
export function label(p, L, x, y, text, hot) {
  const { c } = p, px = L.fs(19, 12.5); c.font = `700 ${px}px ${SANS}`; const w = c.measureText(text).width + 34; x = clamp(x, w / 2 + 6, L.W - w / 2 - 6); y = clamp(y, 30, L.H - 30);
  p.d(`M${x - w / 2} ${y} L${x - w / 2 + 14} ${y - px * 0.85} L${x + w / 2} ${y - px * 0.85} L${x + w / 2} ${y + px * 0.85} L${x - w / 2 + 14} ${y + px * 0.85} Z`, hot ? '#ffd9c4' : '#f6e6bc', 3); p.oval(x - w / 2 + 12, y, 3, 3, INK, 0); p.text(text, x + 7, y + 1, px, INK, { face: SANS });
}
export function plate(p, L, text, k) {
  const { c } = p, [x, y] = L.plate, px = L.fs(L.tall ? 24 : 18, 13), font = `700 ${px}px ${SANS}`, lines = wrap(c, text || '', L.plateW - 40, font), h = Math.max(1, lines.length) * px * 1.2 + 14, top = L.tall ? y - h / 2 : L.H - h - 3;
  p.box(x - L.plateW / 2, top, L.plateW, h, 7, '#c79a45', 4); p.line(`M${x - L.plateW / 2 + 10} ${top + 5} L${x + L.plateW / 2 - 10} ${top + 5}`, '#f0d28a', 3);
  c.save(); c.globalAlpha = k; lines.forEach((l, i) => p.text(l, x, top + 7 + px * 0.62 + i * px * 1.2, px, '#3a2230', { face: SANS })); c.restore();
}
// The one sentence, heard from very close by.
export function story(p, L, s, draw) {
  const { c } = p, k = ease(Math.min(1, s.age * 3)) * clamp((s.long - s.age) * 3), px = L.fs(L.tall ? 36 : 32, 17), wide = Math.min(660, L.W - 110), font = `italic 500 ${px}px ${SERIF}`, lines = wrap(c, s.text, wide, font), small = L.fs(18, 11.5), h = lines.length * px * 1.3 + small * 1.9 + 46, x = L.tall ? L.W / 2 : L.cx, y = 58;
  c.save(); c.globalAlpha = k * 0.58; c.fillStyle = '#150a26'; c.fillRect(-20, -20, L.W + 40, L.H + 40); c.globalAlpha = k;
  draw?.();
  p.box(x - wide / 2 - 30, y, wide + 60, h, 16, s.stranger ? '#26404e' : '#3a2340', 4); p.text(s.head, x, y + 20 + small / 2, small, s.stranger ? '#a8e0d8' : '#e8b88a', { face: SANS });
  // The words come one by one, as they would.
  let shown = Math.floor(s.age * 46); lines.forEach((l, i) => { const t = l.slice(0, Math.max(0, shown)); shown -= l.length; if (t) p.text(t, x - wide / 2, y + small * 1.9 + 26 + px * 0.62 + i * px * 1.3, px, '#fff6df', { align: 'left', italic: true, weight: 500, face: SERIF }); });
  c.restore();
}

// ---------- the gate ----------
export function gate(p, L, person, t, long, kept, dawn) {
  const { c } = p, W = L.W, H = L.H, [a, b, d] = sky(dawn), k = clamp(t / long), base = H * 0.63, cx = W / 2, r = L.tall ? 140 : 122;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, dark(a, 0.25)); g.addColorStop(0.7, b); g.addColorStop(1, mix(d, a, 0.35)); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
  const open = ease(t / 0.9), flare = 0.7 + open * 0.5 + (k > 0.8 ? (k - 0.8) * 3 : 0);
  const glow = c.createRadialGradient(cx, base - 150, 10, cx, base - 150, (L.tall ? 620 : 560) * flare); glow.addColorStop(0, 'rgba(255,248,220,1)'); glow.addColorStop(0.25, `rgba(255,232,170,${0.65 * open})`); glow.addColorStop(1, 'rgba(255,226,160,0)'); c.fillStyle = glow; c.fillRect(-20, -20, W + 40, H + 40);
  p.d(`M${cx - r - 26} ${base} L${cx - r - 26} ${base - 190} Q${cx - r - 20} ${base - 352} ${cx} ${base - 356} Q${cx + r + 20} ${base - 352} ${cx + r + 26} ${base - 190} L${cx + r + 26} ${base} L${cx + r} ${base} L${cx + r} ${base - 186} Q${cx + r - 6} ${base - 324} ${cx} ${base - 328} Q${cx - r + 6} ${base - 324} ${cx - r} ${base - 186} L${cx - r} ${base} Z`, '#56688c');
  p.d(`M${cx - r} ${base} L${cx - r} ${base - 186} Q${cx - r + 6} ${base - 324} ${cx} ${base - 328} Q${cx + r - 6} ${base - 324} ${cx + r} ${base - 186} L${cx + r} ${base} Z`, '#fffbe8', 0);
  for (const s of [-1, 1]) { const w = r * (1 - open * 0.86); p.d(`M${cx + s * r} ${base + 4} L${cx + s * r} ${base - 188} Q${cx + s * (r - w * 0.5)} ${base - 300} ${cx + s * (r - w)} ${base - 318 + open * 110} L${cx + s * (r - w)} ${base + 4 + open * 16} Z`, '#7a5a4a'); }
  p.d(`M${cx - r * 0.9} ${base} L${cx + r * 0.9} ${base} L${cx + W * 0.34} ${H + 30} L${cx - W * 0.34} ${H + 30} Z`, 'rgba(255,244,205,.5)', 0);
  const walk = clamp((t - 0.5) / (long - 1)), sz = (u) => 1.9 - 1.35 * u, at = (u) => [cx + (L.tall ? 40 : 90) * (1 - u) ** 2, H * 0.985 + (base - H * 0.985) * u ** 0.8], ghost = (u) => 1 - clamp((u - 0.84) * 7);
  const line = kept.slice(0, 9).map((thing, i) => ({ thing, u: walk - 0.16 - i * 0.085, i })).filter((o) => o.u > -0.35);
  const draws = [{ u: walk, go: () => { const [x, y] = at(walk), s = sz(walk); if (ghost(walk) <= 0) return; c.globalAlpha = ghost(walk); p.at(x, y, 0, () => { back(p, person, t * 1.5); if (!person.dog) p.at(person.two ? 78 : 44, -42 + Math.sin(t * 9) * 2, 0, () => { p.d('M-10 -17 L-7 -26 L7 -26 L10 -17', null, 6); p.box(-25, -18, 50, 35, 5, person.bag); p.line('M-12 -17 L-12 16 M12 -17 L12 16', dark(person.bag, 0.35), 4); }); }, s); } }, ...line.map((o) => ({ u: o.u, go: () => { const u = clamp(o.u), [x, y] = at(u), s = sz(u) * 0.42, kd = KINDS[o.thing.kind], hop = Math.abs(Math.sin(t * 7 + o.i * 1.3)) * 26; if (ghost(u) <= 0) return; c.globalAlpha = ghost(u) * clamp((o.u + 0.35) * 4); p.at(x + (o.i % 2 ? 84 : -84) * s, y + (o.u < 0 ? -o.u * 260 : 0) - (kd.h / 2) * s - hop * s, Math.sin(t * 7 + o.i) * 0.14, () => kd.draw(p, o.thing.hue, { t, open: o.thing.open, word: o.thing.word }), s); } }))];
  c.save(); draws.sort((m, n) => n.u - m.u).forEach((o) => o.go()); c.restore();
  const white = clamp((t - long + 0.7) / 0.5); if (white > 0) { c.fillStyle = `rgba(255,250,228,${white})`; c.fillRect(-20, -20, W + 40, H + 40); }
}
export { traveller, bust, CALM };

// A seven-kilo still life before the shutter opens.
export function titleCase(p, L, t) {
  const sample = { bag: '#397778' };
  caseBack(p, L, sample, 1);
  p.at(L.cx, L.floor, 0, () => {
    const item = (kind, x, y, a, hue = KINDS[kind].hue) =>
      p.at(x, y, a, () => KINDS[kind].draw(p, hue, { t }));
    item('tin', -160, -56, -0.035);
    item('teapot', -163, -135, -0.08);
    item('photo', -40, -180, -0.15);
    item('cardigan', -5, -46, 0.045, '#ae78ad');
    item('cardigan', -3, -102, 0.045, '#e1a94a');
    item('clock', 148, -70, 0.075);
    item('socks', 112, -152, -0.35);
  });
  caseFront(p, L, sample, 1, 1, t);
}
