// The room: where everything stands, what state it is in, and how it is painted.
export const W = 1600, H = 900, WALL = 704, BACK = 744, FLOOR = 794, FRONT = 842;
export const INK = '#3d2c45';
export const ARCH = { x: 415, r: 22, y: 528 };
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function newRoom() {
  return {
    bath: { x: 205, water: 0, foam: 0, run: false, flood: 0 },
    bed: { x: 668, state: 0, drop: 0 },
    window: { x: 985, close: 0, rail: 0 },
    wardrobe: { x: 1225, open: 0.25, off: 0 },
    table: { x: 1352, fruit: 5 },
    lamp: { x: 566 },
    door: { x: 1478, open: 0 },
    vase: { x: 470, wobble: 0, v: 0 },
    chandelier: { a: 0, v: 0 },
    arch: 0, cracks: 0, tiles: 0,
  };
}
// Places she can hide. `half` squeezes her, `pose` is how she fits, `reach` is how near she must be.
export const PLACES = {
  bath: { label: 'Into the bath', pose: 'bath', half: 128, ground: 724, reach: 130 },
  bed: { label: 'Onto the bed', pose: 'flat', half: 0, ground: 690, reach: 120 },
  window: { label: 'Behind the curtains', pose: 'tall', half: 108, ground: BACK, reach: 75 },
  wardrobe: { label: 'Into the wardrobe', pose: 'tall', half: 97, top: 282, ground: 730, reach: 80 },
};
export const bedTop = (room) => [612, 674, 716][room.bed.state];

export function packRoom(r) {
  return { bath: Math.round(r.bath.x), bed: [Math.round(r.bed.x), r.bed.state], window: r.window.rail, wardrobe: [Math.round(r.wardrobe.x), r.wardrobe.off], arch: r.arch, cracks: r.cracks, tiles: r.tiles, fruit: r.table.fruit };
}
export function unpackRoom(s) {
  const r = newRoom(), n = (v, a, b, d) => (Number.isFinite(v) ? clamp(v, a, b) : d);
  if (!s || typeof s !== 'object') return r;
  r.bath.x = n(s.bath, 190, 1400, 205); r.bed.x = n(s.bed?.[0], 500, 1400, 668); r.bed.state = Math.round(n(s.bed?.[1], 0, 2, 1));
  r.window.rail = Math.round(n(s.window, 0, 1, 0)); r.wardrobe.x = n(s.wardrobe?.[0], 500, 1400, 1225); r.wardrobe.off = Math.round(n(s.wardrobe?.[1], 0, 1, 0));
  r.arch = Math.round(n(s.arch, 0, 4, 0)); r.cracks = Math.round(n(s.cracks, 0, 6, 0)); r.tiles = Math.round(n(s.tiles, 0, 6, 0)); r.table.fruit = Math.round(n(s.fruit, 0, 5, 5));
  return r;
}

// ---------- Small brushes ----------
export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
export function box(ctx, x, y, w, h, r, fill, line = 4) { rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke(); } }
export function poly(ctx, pts, fill, line = 4) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.lineJoin = 'round'; ctx.stroke(); } }
export function shadow(ctx, x, y, w, h = 12, a = 0.22) { ctx.fillStyle = `rgba(50,22,44,${a})`; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, TAU); ctx.fill(); }
const grad = (ctx, x0, y0, x1, y1, ...s) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); s.forEach(([t, c]) => g.addColorStop(t, c)); return g; };
const rnd = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; // repeatable scatter

// ---------- The parts that never move (painted once) ----------
export function paintShell(ctx) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = grad(ctx, 0, 40, 0, 560, [0, '#b9606f'], [0.5, '#cd7b82'], [1, '#d78d8d']); ctx.fillRect(400, 40, 1200, 660);
  for (let x = 420, i = 0; x < 1600; x += 46, i++) {
    ctx.fillStyle = i % 2 ? 'rgba(120,40,66,.10)' : 'rgba(255,226,206,.10)'; ctx.fillRect(x, 74, 23, 490);
    for (let y = 104 + (i % 2) * 33; y < 560; y += 66) { // a small gilt pineapple, over and over
      const cx = x + 23; ctx.fillStyle = 'rgba(250,206,140,.34)';
      ctx.beginPath(); ctx.ellipse(cx, y + 5, 5.5, 8.5, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx, y - 2); ctx.quadraticCurveTo(cx - 10, y - 8, cx - 8, y - 15); ctx.quadraticCurveTo(cx - 2, y - 11, cx, y - 18); ctx.quadraticCurveTo(cx + 2, y - 11, cx + 8, y - 15); ctx.quadraticCurveTo(cx + 10, y - 8, cx, y - 2); ctx.fill();
    }
  }
  ctx.fillStyle = grad(ctx, 0, 560, 0, 704, [0, '#f2dfc4'], [1, '#dcc1a4']); ctx.fillRect(400, 560, 1200, 144);
  for (let x = 440; x < 1600; x += 116) { ctx.strokeStyle = 'rgba(140,92,80,.5)'; ctx.lineWidth = 3; rr(ctx, x, 584, 98, 88, 5); ctx.stroke(); ctx.strokeStyle = 'rgba(255,248,232,.8)'; ctx.lineWidth = 2; rr(ctx, x + 4, 588, 92, 82, 4); ctx.stroke(); }
  box(ctx, 396, 550, 1208, 14, 3, '#e9cf9f', 3); box(ctx, 396, 688, 1208, 18, 2, '#c9a587', 3);
  // Bathroom
  ctx.fillStyle = grad(ctx, 0, 40, 0, 700, [0, '#6fa7a0'], [1, '#9ccabd']); ctx.fillRect(0, 40, 400, 664);
  for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(${i % 2 ? '255,255,255' : '40,100,100'},.10)`; const row = (rnd(i) * 11) | 0, col = (rnd(i + 50) * 7) | 0; ctx.fillRect(col * 52 + (row % 2 ? 26 : 0), 330 + row * 34, 52, 34); }
  ctx.strokeStyle = 'rgba(240,255,248,.5)'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let r = 0; r < 11; r++) { const y = 330 + r * 34; ctx.moveTo(0, y); ctx.lineTo(400, y); for (let x = r % 2 ? 26 : 0; x < 400; x += 52) { ctx.moveTo(x, y); ctx.lineTo(x, y + 34); } } ctx.stroke();
  box(ctx, -6, 318, 410, 13, 2, '#e9f2e2', 3);
  for (let i = 0; i < 13; i++) { ctx.fillStyle = 'rgba(235,250,240,.25)'; ctx.beginPath(); ctx.ellipse(20 + i * 32, 110 + (i % 2) * 90, 9, 15, 0.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(33 + i * 32, 118 + (i % 2) * 90, 8, 13, -0.6, 0, TAU); ctx.fill(); }
  ctx.save(); ctx.translate(205, 248); box(ctx, -62, -86, 124, 158, 60, '#d9a95a', 4); box(ctx, -50, -74, 100, 134, 50, grad(ctx, -40, -70, 50, 60, [0, '#dff0ee'], [0.5, '#a9cfd0'], [0.52, '#c5e1df'], [1, '#8dbabd']), 3); ctx.restore();
  box(ctx, 44, 398, 82, 9, 4, '#e3b767', 3);
  // Cornice and ceiling
  ctx.fillStyle = '#f4e3c8'; ctx.fillRect(0, 0, 1600, 48); ctx.fillStyle = grad(ctx, 0, 44, 0, 78, [0, '#f7e8cd'], [1, '#d2ab7d']); ctx.fillRect(0, 44, 1600, 30);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(1600, 46); ctx.moveTo(0, 74); ctx.lineTo(1600, 74); ctx.stroke();
  ctx.fillStyle = '#c8965a'; for (let x = 10; x < 1600; x += 26) { ctx.beginPath(); ctx.arc(x, 60, 7, 0, Math.PI); ctx.fill(); }
  // Floors
  ctx.fillStyle = grad(ctx, 0, 704, 0, 900, [0, '#8a4b3c'], [1, '#b5704d']); ctx.fillRect(400, 704, 1200, 196);
  const rows = [704, 716, 732, 753, 780, 814, 856, 908];
  const lean = (x, y) => clamp(1000 + (x - 1000) * (1 + (y - 704) / 620), 400, 1600);
  for (let r = 0; r < 7; r++) for (let i = -2; i < 34; i++) {
    const a = rows[r], b = Math.min(900, rows[r + 1]), x = 380 + i * 62 + (r % 2) * 31;
    if (x > 1640) continue;
    ctx.fillStyle = `rgba(${rnd(r * 40 + i) > 0.5 ? '255,205,150' : '70,20,24'},${0.05 + rnd(r * 9 + i * 3) * 0.13})`;
    ctx.beginPath(); ctx.moveTo(lean(x, a), a); ctx.lineTo(lean(x + 62, a), a); ctx.lineTo(lean(x + 62, b), b); ctx.lineTo(lean(x, b), b); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(70,24,30,.35)'; ctx.lineWidth = 2; ctx.beginPath(); for (const y of rows.slice(1, 7)) { ctx.moveTo(400, y); ctx.lineTo(1600, y); } ctx.stroke();
  const tile = (x, y) => clamp(400 + (x - 400) * (1 + (y - 704) / 500), 0, 400);
  for (let r = 0; r < 7; r++) for (let i = -1; i < 11; i++) { const a = rows[r], b = Math.min(900, rows[r + 1]), x = i * 44; ctx.fillStyle = (r + i) % 2 ? '#e8ece0' : '#5f8f8c'; ctx.beginPath(); ctx.moveTo(tile(x, a), a); ctx.lineTo(tile(x + 44, a), a); ctx.lineTo(tile(x + 44, b), b); ctx.lineTo(tile(x, b), b); ctx.fill(); }
  ctx.fillStyle = 'rgba(70,24,40,.28)'; ctx.fillRect(0, 704, 1600, 9);
}

const painted = new Map();
export function layer(key, w, h, paint) {
  if (!painted.has(key)) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); painted.set(key, c); }
  return painted.get(key);
}

export function drawBack(ctx, room, t) {
  ctx.drawImage(layer('shell', W, H, paintShell), 0, 0, W, H);
  drawWindow(ctx, room, t);
  ctx.strokeStyle = 'rgba(92,54,56,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; // the ceiling has been complained about
  for (let i = 0; i < room.cracks; i++) { let x = 560 + ((i * 377) % 860), y = 6; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd(i * 7 + k) - 0.45) * 66; y += 8 + rnd(i + k * 5) * 12; ctx.lineTo(x, y); } ctx.stroke(); if (i % 2) { ctx.fillStyle = 'rgba(110,62,60,.35)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 24, 12, 0.3, 0, TAU); ctx.fill(); } }
  for (let i = 0; i < room.tiles; i++) { ctx.fillStyle = '#54736f'; const c = (rnd(i + 3) * 6) | 0, r = (rnd(i * 5 + 1) * 5) | 0; ctx.fillRect(27 + c * 52, 365 + r * 68, 50, 32); }
  ctx.fillStyle = '#c9a98a'; ctx.fillRect(398, 78, 34, 626); ctx.fillStyle = 'rgba(60,24,40,.22)'; ctx.fillRect(398, 78, 12, 626);
}
function drawWindow(ctx, room, t) {
  const x = room.window.x; ctx.save(); ctx.translate(x, 0);
  box(ctx, -92, 168, 184, 400, 8, '#f4e6cc', 4);
  ctx.save(); rr(ctx, -78, 182, 156, 368, 4); ctx.clip();
  ctx.fillStyle = grad(ctx, 0, 180, 0, 550, [0, '#1f2b59'], [0.7, '#4b4a80'], [1, '#8a6a92']); ctx.fillRect(-80, 180, 160, 372);
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(30, 246, 25, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(222,200,170,.6)'; ctx.beginPath(); ctx.arc(22, 240, 5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(38, 254, 4, 0, TAU); ctx.fill();
  for (let i = 0; i < 6; i++) { const w = 34, bx = -88 + i * 30, h = 70 + rnd(i + 2) * 74; ctx.fillStyle = '#2a2650'; ctx.fillRect(bx, 552 - h, w, h); poly(ctx, [[bx - 2, 552 - h], [bx + w / 2, 552 - h - 24], [bx + w + 2, 552 - h]], '#e7e6f6', 0); ctx.fillStyle = '#ffd77e'; for (let k = 0; k < 4; k++) if (rnd(i * 5 + k) > 0.4) ctx.fillRect(bx + 7 + (k % 2) * 12, 566 - h + ((k / 2) | 0) * 20, 6, 9); }
  ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 22; i++) { const y = 180 + ((i * 53 + t * (22 + (i % 5) * 7)) % 380), sx = -78 + ((i * 37 + Math.sin(t + i) * 9 + 156) % 156); ctx.beginPath(); ctx.arc(sx, y, 1.6 + (i % 3) * 0.7, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#f4e6cc'; ctx.fillRect(-5, 182, 10, 368); ctx.fillRect(-78, 340, 156, 9); ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(ctx, -78, 182, 156, 368, 4); ctx.stroke(); box(ctx, -102, 562, 204, 14, 3, '#f4e6cc', 3);
  ctx.restore();
}
// Curtains. `bulge` is how far she pushes them out.
export function drawCurtains(ctx, room, t, bulge = 0) {
  const w = room.window, x = w.x;
  ctx.save(); ctx.translate(x, 142); ctx.rotate(w.rail * 0.05); ctx.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const close = w.close * (w.rail && s > 0 ? 0.9 : 1), inner = lerp(74, -5, close), n = 6, outer = 122;
    const hem = 592 - (w.rail && s > 0 ? 8 : 0);
    ctx.beginPath(); ctx.moveTo(s * outer, 0);
    for (let i = 0; i <= n; i++) { const u = i / n, px = lerp(outer + 4, inner, u) + Math.sin(t * 1.2 + i * 1.7 + s) * 2, b = bulge * 7 * Math.sin(u * Math.PI); ctx.lineTo(s * (px + b), hem + (i % 2 ? 7 : -3)); }
    ctx.quadraticCurveTo(s * (inner - 3), 300, s * (inner + 4), 0); ctx.closePath();
    ctx.fillStyle = grad(ctx, s * outer, 0, s * inner, 0, [0, '#4b2a63'], [0.35, '#7a4a8c'], [0.7, '#60367a'], [1, '#85559a']); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
    for (let i = 1; i < n; i++) { const u = i / n, a = lerp(outer, inner + 4, u), b = lerp(outer + 4, inner, u); ctx.strokeStyle = i % 2 ? 'rgba(40,16,60,.45)' : 'rgba(214,170,226,.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(s * a, 8); ctx.quadraticCurveTo(s * (a + bulge * 20 * Math.sin(u * 3.1)), 320, s * b, hem - 6); ctx.stroke(); }
    ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(s * (outer + 2), hem - 22); ctx.lineTo(s * inner, hem - 22); ctx.stroke();
  }
  if (bulge) { ctx.fillStyle = `rgba(230,190,240,${0.15 * bulge})`; ctx.beginPath(); ctx.ellipse(-6, 410, 86, 150, 0, 0, TAU); ctx.fill(); ctx.fillStyle = `rgba(40,16,60,${0.2 * bulge})`; ctx.beginPath(); ctx.ellipse(8, 556, 90, 26, 0, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-134, 4); for (let i = 0; i < 5; i++) { const a = -134 + i * 53.6; ctx.quadraticCurveTo(a + 26.8, 74, a + 53.6, 4); } ctx.lineTo(134, -12); ctx.lineTo(-134, -12); ctx.closePath(); ctx.fillStyle = '#8f5aa2'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#e3b767'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-107 + i * 53.6, 42, 5, 0, TAU); ctx.fill(); }
  box(ctx, -142, -18, 284, 13, 6, '#e3b767', 4); for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 146, -12, 12, 0, TAU); ctx.fillStyle = '#e3b767'; ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
export function drawWardrobeBack(ctx, room) {
  const x = room.wardrobe.x; shadow(ctx, x, 750, 136, 13, 0.3);
  poly(ctx, [[x - 126, 262], [x - 92, 226], [x + 92, 226], [x + 126, 262]], '#8a4a35');
  ctx.beginPath(); ctx.arc(x, 232, 26, Math.PI, 0); ctx.fillStyle = '#a65f41'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e3b767'; ctx.beginPath(); ctx.arc(x, 226, 9, 0, TAU); ctx.fill();
  box(ctx, x - 120, 260, 240, 484, 6, '#8a4a35'); ctx.fillStyle = '#3a1d2b'; ctx.fillRect(x - 104, 276, 208, 452);
  ctx.strokeStyle = '#c6955a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x - 102, 302); ctx.lineTo(x + 102, 302); ctx.stroke();
  ctx.strokeStyle = '#d8cbb8'; ctx.lineWidth = 3; for (const o of [-60, 30]) { ctx.beginPath(); ctx.moveTo(x + o, 302); ctx.lineTo(x + o, 316); ctx.lineTo(x + o - 22, 332); ctx.lineTo(x + o + 22, 332); ctx.lineTo(x + o, 316); ctx.stroke(); }
}
export function drawWardrobeFront(ctx, room, bulge = 0) {
  const w = room.wardrobe, x = w.x;
  for (const s of [-1, 1]) {
    if (s > 0 && w.off) { ctx.save(); ctx.translate(x + 140, 750); ctx.rotate(0.13); doorPanel(ctx, -8, -446, 58, 446); ctx.restore(); continue; } // it leans where it fell
    const o = clamp(w.open, 0, 1), wide = 106 * (1 - o * 0.72), px = -s * wide, skew = o * 26;
    ctx.save(); ctx.translate(x + s * 106, 0);
    ctx.beginPath(); ctx.moveTo(0, 276); ctx.lineTo(px, 276 + skew * 0.35 + bulge * 6); ctx.lineTo(px, 730 + skew * 0.6); ctx.lineTo(0, 728); ctx.closePath(); ctx.fillStyle = grad(ctx, 0, 0, px, 0, [0, '#9c5a3c'], [1, '#b87148']); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
    for (const [y0, y1] of [[306, 470], [500, 698]]) { const l = Math.min(px * 0.84, px * 0.16); ctx.strokeStyle = 'rgba(70,24,26,.55)'; ctx.lineWidth = 3.5; rr(ctx, l, y0, wide * 0.68, y1 - y0, 12); ctx.stroke(); ctx.strokeStyle = 'rgba(255,206,150,.4)'; ctx.lineWidth = 2; rr(ctx, l + 4, y0 + 4, Math.max(2, wide * 0.68 - 4), y1 - y0 - 4, 10); ctx.stroke(); }
    ctx.fillStyle = '#e3b767'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px * 0.9, 486, 7.5, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * 98, 750, 17, 10, 0, 0, TAU); ctx.fillStyle = '#6c3528'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); }
}
function doorPanel(ctx, x, y, w, h) { box(ctx, x, y, w, h, 4, '#a9633f'); ctx.strokeStyle = 'rgba(70,24,26,.5)'; ctx.lineWidth = 3; rr(ctx, x + 9, y + 24, w - 18, h * 0.38, 8); ctx.stroke(); rr(ctx, x + 9, y + h * 0.5, w - 18, h * 0.42, 8); ctx.stroke(); }
export function drawLamp(ctx, room, shade) {
  const x = room.lamp.x; shadow(ctx, x, 776, 40, 9);
  ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(x, 768); ctx.lineTo(x, 484); ctx.stroke(); ctx.strokeStyle = '#d9a95a'; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, 771, 36, 11, 0, 0, TAU); ctx.fillStyle = '#c9954a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  const r = shade ? 230 : 150, g = ctx.createRadialGradient(x, 456, 6, x, 456, r); g.addColorStop(0, shade ? 'rgba(255,222,150,.5)' : 'rgba(255,240,190,.9)'); g.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, 456 - r, r * 2, r * 2);
  if (!shade) { ctx.fillStyle = '#fff7d8'; ctx.beginPath(); ctx.arc(x, 462, 15, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); box(ctx, x - 8, 474, 16, 14, 3, '#c9954a', 3); }
}
export function drawBathBack(ctx, room, t) {
  const b = room.bath, x = b.x; shadow(ctx, x, 760, 176, 15, 0.28);
  ctx.beginPath(); ctx.ellipse(x, 606, 168, 20, 0, 0, TAU); ctx.fillStyle = '#c3d6d4'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
  if (b.water > 0.05) { ctx.beginPath(); ctx.ellipse(x, 613, 152, 13, 0, 0, TAU); ctx.fillStyle = '#7fc6cf'; ctx.fill(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(x - 176, 744); ctx.lineTo(x - 176, 560); ctx.quadraticCurveTo(x - 176, 528, x - 146, 530); ctx.quadraticCurveTo(x - 132, 532, x - 132, 552); ctx.stroke(); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 8; ctx.stroke();
  ctx.save(); ctx.translate(x - 176, 560); ctx.rotate(b.run ? t * 3 : 0); for (let i = 0; i < 2; i++) { ctx.rotate(Math.PI / 2); box(ctx, -18, -4.5, 36, 9, 4, '#f2cf85', 3); } ctx.restore();
  if (b.run) { ctx.strokeStyle = 'rgba(150,220,235,.9)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x - 132, 556); ctx.quadraticCurveTo(x - 130 + Math.sin(t * 30) * 2, 585, x - 129, 612); ctx.stroke(); }
}
// How high the foam stands at x. Everything beneath it is hidden.
export function foamTop(room, x) {
  const b = room.bath, u = (x - b.x) / 160; if (Math.abs(u) > 1) return 1e9;
  return 612 - b.foam * 176 * Math.sqrt(Math.max(0, 1 - u * u * u * u));
}
export function drawBathFront(ctx, room, t) {
  const b = room.bath, x = b.x;
  if (b.foam > 0.02) {
    const list = [];
    for (let i = 0; i < 46; i++) { const u = -0.94 + ((i * 0.618) % 1) * 1.88, v = rnd(i + 9), top = foamTop(room, x + u * 156), y = lerp(top + 14, 616, v * v), r = (15 + rnd(i) * 17) * (0.5 + 0.5 * Math.min(1, b.foam * 1.6)); list.push([x + u * 150 + Math.sin(t + i) * 2, y + Math.sin(t * 1.3 + i * 2) * 2, r]); }
    ctx.beginPath(); ctx.moveTo(x - 156, 618); for (let i = 0; i <= 14; i++) { const px = x - 154 + i * 22; ctx.lineTo(px, Math.min(616, foamTop(room, px) + 8)); } ctx.lineTo(x + 156, 618); ctx.closePath(); ctx.fillStyle = '#eef8fb'; ctx.fill();
    ctx.strokeStyle = 'rgba(106,140,172,.75)'; ctx.lineWidth = 5; for (const [a, c, r] of list) { ctx.beginPath(); ctx.arc(a, c, r, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = '#f3fafd'; for (const [a, c, r] of list) { ctx.beginPath(); ctx.arc(a, c, r, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(160,190,214,.55)'; ctx.lineWidth = 2; for (const [a, c, r] of list) { ctx.beginPath(); ctx.arc(a, c, r * 0.8, 0.3, 1.9); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,214,236,.6)'; for (const [a, c, r] of list) { ctx.beginPath(); ctx.arc(a - r * 0.3, c - r * 0.35, r * 0.24, 0, TAU); ctx.fill(); }
  }
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 112, 716); ctx.quadraticCurveTo(x + s * 152, 722, x + s * 138, 758); ctx.quadraticCurveTo(x + s * 118, 764, x + s * 112, 750); ctx.quadraticCurveTo(x + s * 118, 736, x + s * 92, 730); ctx.closePath(); ctx.fillStyle = '#d9a95a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(x - 170, 608); ctx.bezierCurveTo(x - 166, 712, x - 128, 738, x - 84, 738); ctx.lineTo(x + 84, 738); ctx.bezierCurveTo(x + 128, 738, x + 166, 712, x + 170, 608); ctx.quadraticCurveTo(x, 640, x - 170, 608); ctx.closePath();
  ctx.fillStyle = grad(ctx, 0, 606, 0, 738, [0, '#fffaf0'], [0.55, '#eee2d4'], [1, '#c3aeb0']); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
  ctx.strokeStyle = '#fffdf6'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x - 168, 608); ctx.quadraticCurveTo(x, 641, x + 168, 608); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 170, 613); ctx.quadraticCurveTo(x, 647, x + 170, 613); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,80,110,.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 110, 668); ctx.quadraticCurveTo(x - 96, 706, x - 60, 716); ctx.stroke();
}
export function drawFlood(ctx, room, t) {
  const f = room.bath.flood; if (f <= 0) return;
  ctx.fillStyle = `rgba(150,214,230,${0.5 * Math.min(1, f)})`; ctx.beginPath(); ctx.ellipse(room.bath.x + 20, 790, 120 + f * 190, 16 + f * 24, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(room.bath.x + 10 + Math.sin(t) * 6, 786, 90 + f * 100, 8 + f * 9, 0, 0.4, 2.2); ctx.stroke();
}
export function drawBedBack(ctx, room) {
  const b = room.bed, x = b.x, y = bedTop(room) + b.drop; shadow(ctx, x, 760, 205, 15, 0.28); ctx.lineJoin = 'round';
  if (b.state < 2) {
    ctx.save(); ctx.translate(x - 168, 744); ctx.rotate(b.state ? -0.07 : 0);
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-14, -250); ctx.quadraticCurveTo(-6, -296, 22, -300); ctx.lineTo(30, 0); ctx.closePath(); ctx.fillStyle = '#a65f41'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(x + 176, 744); ctx.rotate(b.state ? 0.1 : 0); box(ctx, -8, -204, 16, 204, 5, '#a65f41'); ctx.fillStyle = '#e3b767'; ctx.beginPath(); ctx.arc(0, -210, 11, 0, TAU); ctx.fill(); ctx.lineWidth = 3.5; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(x, y); ctx.rotate(b.state ? 0.035 : 0);
    box(ctx, -172, 20, 346, 26, 5, '#8a4a35'); box(ctx, -168, -10, 340, 40, 16, '#fbf1de'); ctx.strokeStyle = 'rgba(150,110,130,.5)'; ctx.lineWidth = 3; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-140 + i * 36, 4); ctx.lineTo(-140 + i * 36, 18); ctx.stroke(); }
    box(ctx, -160, -40, 92, 40, 18, '#fffaf0'); ctx.restore();
    if (!b.state) { box(ctx, x - 160, 656, 14, 88, 3, '#8a4a35'); box(ctx, x + 146, 656, 14, 88, 3, '#8a4a35'); } else { ctx.save(); ctx.translate(x + 90, 742); ctx.rotate(1.2); box(ctx, -6, -74, 13, 74, 3, '#8a4a35'); ctx.restore(); }
  } else { // a bed-shaped pile of sticks
    const S = [[-150, -0.5, 130], [-96, 1.1, 170], [-30, -1.2, 190], [30, 1.35, 150], [92, -0.9, 160], [140, 0.5, 110], [0, 1.52, 250], [-60, -1.48, 230]];
    S.forEach(([o, a, l], i) => { ctx.save(); ctx.translate(x + o, 742 - (i % 3) * 7); ctx.rotate(a); box(ctx, -7, -l / 1.6, 14, l, 4, i % 2 ? '#a65f41' : '#8a4a35', 4); ctx.restore(); });
    ctx.save(); ctx.translate(x - 176, 748); ctx.rotate(-0.24); ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-12, -170); ctx.lineTo(4, -190); ctx.lineTo(14, -166); ctx.lineTo(24, -182); ctx.lineTo(28, 0); ctx.closePath(); ctx.fillStyle = '#a65f41'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(x - 160, 738); ctx.quadraticCurveTo(x - 90, 704, x, 720); ctx.quadraticCurveTo(x + 90, 702, x + 164, 740); ctx.quadraticCurveTo(x, 760, x - 160, 738); ctx.closePath(); ctx.fillStyle = '#f5ead8'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#b9a7a8'; ctx.lineWidth = 3; for (const o of [-90, 20, 104]) { ctx.beginPath(); for (let k = 0; k < 12; k++) { const px = x + o + Math.sin(k * 1.2) * 7, py = 716 - k * 2.6; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); }
  }
}
export function drawArch(ctx, room) {
  const x = ARCH.x, y = ARCH.y;
  ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - 22, 76); ctx.lineTo(x + 22, 76); ctx.lineTo(x + 22, y);
  if (room.arch) for (let i = 0; i <= 6; i++) ctx.lineTo(x + 24 - i * 8, y + 14 - (i % 2 ? 5 : 20) * Math.min(1.4, 0.5 + room.arch * 0.3)); else ctx.arc(x, y, 22, 0, Math.PI);
  ctx.lineTo(x - 22, y); ctx.closePath(); ctx.fillStyle = grad(ctx, x - 22, 0, x + 22, 0, [0, '#9ec3b5'], [0.4, '#f6e7ce'], [1, '#dcb89a']); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
  if (room.arch < 2) box(ctx, x - 30, y - 44, 60, 14, 5, '#e3b767', 3.5);
  if (room.arch) { ctx.fillStyle = '#b06a55'; for (let i = 0; i < 2 + room.arch; i++) ctx.fillRect(x - 15 + (i % 2) * 14, y - 66 + ((i / 2) | 0) * 13 - room.arch * 8, 13, 9); ctx.strokeStyle = 'rgba(92,54,56,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 2, y - 20); ctx.lineTo(x + 8, y - 90); ctx.lineTo(x - 6, y - 140 - room.arch * 30); ctx.stroke(); }
}
export function drawChandelier(ctx, room, t) {
  const c = room.chandelier; ctx.save(); ctx.translate(770, 48); ctx.rotate(c.a + Math.sin(t * 0.8) * 0.01);
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 64); ctx.stroke(); ctx.strokeStyle = '#d9a95a'; ctx.lineWidth = 2.5; ctx.stroke();
  const g = ctx.createRadialGradient(0, 100, 10, 0, 100, 300); g.addColorStop(0, 'rgba(255,230,170,.42)'); g.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = g; ctx.fillRect(-300, -48, 600, 448);
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-92, 92); ctx.quadraticCurveTo(-60, 134, 0, 116); ctx.quadraticCurveTo(60, 134, 92, 92); ctx.moveTo(-50, 88); ctx.quadraticCurveTo(-30, 122, 0, 112); ctx.quadraticCurveTo(30, 122, 50, 88); ctx.stroke(); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 4.5; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 88, 15, 30, 0, 0, TAU); ctx.fillStyle = '#e3b767'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
  for (const [x, y] of [[-92, 92], [-50, 88], [50, 88], [92, 92]]) { box(ctx, x - 6, y - 24, 12, 24, 2, '#fff6df', 3); ctx.fillStyle = '#ffce5e'; ctx.beginPath(); ctx.ellipse(x, y - 34 + Math.sin(t * 9 + x), 5, 10, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(214,238,246,.95)'; ctx.strokeStyle = 'rgba(80,90,130,.7)'; ctx.lineWidth = 2; for (let i = -4; i <= 4; i++) { const x = i * 20, y = 132 - Math.abs(i) * 5; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 11); ctx.lineTo(x - 5, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
export function drawVase(ctx, room) {
  const v = room.vase, x = v.x; shadow(ctx, x, 772, 34, 8);
  poly(ctx, [[x - 24, 770], [x - 15, 752], [x - 13, 640], [x - 24, 628], [x + 24, 628], [x + 13, 640], [x + 15, 752], [x + 24, 770]], '#f4e6cc', 4); ctx.strokeStyle = 'rgba(140,100,100,.4)'; ctx.lineWidth = 2.5; for (const o of [-5, 4]) { ctx.beginPath(); ctx.moveTo(x + o, 648); ctx.lineTo(x + o, 748); ctx.stroke(); }
  ctx.save(); ctx.translate(x, 626); ctx.rotate(v.wobble); drawVaseItself(ctx); ctx.restore();
}
export function drawVaseItself(ctx) {
  const F = [[-26, -128, '#f2a24e'], [0, -146, '#f7d36a'], [26, -126, '#e86f6a'], [-12, -112, '#f7efe0'], [14, -108, '#f2a24e']];
  ctx.strokeStyle = '#4f7d52'; ctx.lineWidth = 4; for (const [a, b] of F) { ctx.beginPath(); ctx.moveTo(0, -60); ctx.quadraticCurveTo(a * 0.3, -96, a, b); ctx.stroke(); }
  for (const [a, b, c] of F) { ctx.fillStyle = c; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(a + Math.cos(i * 1.257) * 8, b + Math.sin(i * 1.257) * 8, 7, 0, TAU); ctx.fill(); } ctx.beginPath(); ctx.arc(a, b, 5, 0, TAU); ctx.fillStyle = '#8c4a34'; ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-12, -72); ctx.quadraticCurveTo(-9, -56, -26, -42); ctx.bezierCurveTo(-38, -24, -24, -4, -14, 0); ctx.lineTo(14, 0); ctx.bezierCurveTo(24, -4, 38, -24, 26, -42); ctx.quadraticCurveTo(9, -56, 12, -72); ctx.closePath(); ctx.fillStyle = '#3f74b0'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.ellipse(-2, -26, 15, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#3f74b0'; ctx.beginPath(); ctx.arc(-4, -26, 4, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-24, -28); ctx.quadraticCurveTo(-24, -38, -17, -42); ctx.stroke();
}
export function drawBun(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-22, 8); ctx.bezierCurveTo(-26, -20, 26, -20, 22, 8); ctx.quadraticCurveTo(0, 16, -22, 8); ctx.closePath(); ctx.fillStyle = '#d98c3f'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.strokeStyle = '#fff3d8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(7, 4); ctx.moveTo(9, -8); ctx.lineTo(-7, 4); ctx.stroke(); ctx.restore();
}
export function drawTable(ctx, room, buns, t, want) {
  const x = room.table.x; shadow(ctx, x, 800, 62, 11);
  ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, 690); ctx.lineTo(x, 776); ctx.moveTo(x - 32, 796); ctx.quadraticCurveTo(x, 764, x + 32, 796); ctx.stroke(); ctx.strokeStyle = '#a65f41'; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, 686, 66, 15, 0, 0, TAU); ctx.fillStyle = '#b87148'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, 683, 52, 9, 0, 0, TAU); ctx.fillStyle = '#fff3e0'; ctx.fill();
  const F = [[-38, 656, 14, '#d9483f'], [-16, 654, 15, '#f0a03c'], [-28, 640, 14, '#8fb04a'], [-8, 642, 9, '#8c4f94'], [-47, 645, 12, '#f5d04f']];
  for (const [a, b, r, c] of F.slice(0, room.table.fruit)) { ctx.beginPath(); ctx.arc(x + a, b, r, 0, TAU); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(x + a - 4, b - 5, 3, 0, TAU); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(x - 60, 656); ctx.quadraticCurveTo(x - 52, 684, x - 26, 684); ctx.quadraticCurveTo(x, 684, x + 6, 656); ctx.closePath(); ctx.fillStyle = '#f4e6cc'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); if (want) { ctx.strokeStyle = `rgba(255,236,150,${0.5 + 0.5 * Math.sin(t * 8)})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x - 27, 660, 48, 34, 0, 0, TAU); ctx.stroke(); }
  for (let i = 0; i < Math.min(3, buns); i++) drawBun(ctx, x + 28 + [0, 11, -7][i], 636 - [0, 5, 7][i], 0.62);
  poly(ctx, [[x + 8, 640], [x + 14, 634], [x + 21, 641], [x + 29, 634], [x + 37, 641], [x + 44, 634], [x + 50, 640], [x + 46, 682], [x + 12, 682]], '#d8b58a', 4);
  ctx.fillStyle = '#8c4a34'; ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('BUNS', x + 29, 666); ctx.textAlign = 'left';
}
export function drawDoor(ctx, room, t, feet = 0, knock = 0) {
  const d = room.door, x = d.x;
  box(ctx, x - 94, 296, 188, 412, 6, '#f4e6cc');
  ctx.fillStyle = grad(ctx, 0, 312, 0, 704, [0, '#8d5a56'], [1, '#c98c66']); ctx.fillRect(x - 78, 312, 156, 392); ctx.fillStyle = 'rgba(255,224,150,.5)'; ctx.beginPath(); ctx.ellipse(x, 420, 60, 90, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#7a3440'; ctx.fillRect(x - 78, 690, 156, 14);
  const o = d.open, w = 156 * (1 - o * 0.86), j = knock * Math.sin(t * 70) * 2.5;
  ctx.save(); ctx.translate(x + 78 + j, 0);
  ctx.beginPath(); ctx.moveTo(0, 312); ctx.lineTo(-w, 312 + o * 20); ctx.lineTo(-w, 697 + o * 34); ctx.lineTo(0, 697); ctx.closePath(); ctx.fillStyle = grad(ctx, -w, 0, 0, 0, [0, '#4f7f78'], [1, '#3c655f']); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
  for (const [a, b] of [[336, 150], [512, 160]]) { ctx.strokeStyle = 'rgba(20,50,52,.6)'; ctx.lineWidth = 4; rr(ctx, -w * 0.86, a + o * 8, w * 0.72, b, 8); ctx.stroke(); ctx.strokeStyle = 'rgba(190,230,214,.4)'; ctx.lineWidth = 2; rr(ctx, -w * 0.86 + 5, a + 5 + o * 8, Math.max(2, w * 0.72 - 5), b - 5, 6); ctx.stroke(); }
  ctx.fillStyle = '#e3b767'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(-w * 0.92, 512 + o * 10, 9, 0, TAU); ctx.fill(); ctx.stroke();
  if (o < 0.3) { ctx.fillStyle = '#f2cf85'; ctx.font = '700 21px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('402', -w / 2, 416); ctx.textAlign = 'left'; }
  ctx.restore();
  if (o < 0.1) { ctx.fillStyle = '#ffe7a6'; ctx.fillRect(x - 76, 698, 152, 7); if (feet) { ctx.fillStyle = '#2b1a2c'; const s = Math.sin(t * 2) * 2; ctx.fillRect(x - 32 + s, 698, 22, 7); ctx.fillRect(x + 8 + s, 698, 22, 7); } }
}
export function drawFrontEdge(ctx) { ctx.fillStyle = grad(ctx, 0, 840, 0, 900, [0, 'rgba(40,14,34,0)'], [1, 'rgba(40,14,34,.42)']); ctx.fillRect(0, 840, 1600, 60); }
