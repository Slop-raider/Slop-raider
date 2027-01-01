// The bedroom at night: walls, human, dog, and the cat with its two glowing eyes.
import { W, FLOOR, H, SPOTS, TILT, topAt } from './room.mjs';
import { DECIDE, GRACE, TWITCH, EYES, DONE, HOME } from './night.mjs';
import { CARRY, DOOR } from './visitor.mjs';
import { SPOOL, anchorPos, ropePoints, ropeLength } from './yarn.mjs';
import { ink, setLamp, lampNow, round, oval, blob, shape, line, drawThing, drawMess } from './things.mjs';

const TAU = Math.PI * 2;
const fill = (c, color) => { c.fillStyle = color; c.fill(); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);

// ---------- Everything that never moves ----------
// Painted once by moon and once by lamp; each frame lays one over the other.
export const EDGE = { x0: -420, x1: W + 420, y0: -760, y1: H + 420 };
export function paintRoom(c, lit) {
  setLamp(lit);
  const { x0, x1, y0, y1 } = EDGE;
  let g = c.createLinearGradient(0, -300, 0, FLOOR);
  g.addColorStop(0, ink('#7a4b52')); g.addColorStop(0.5, ink('#b3735f')); g.addColorStop(1, ink('#c98a68'));
  c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, FLOOR - y0);
  // Wallpaper: wide soft stripes with a sprig here and there.
  for (let x = -400; x < x1; x += 110) { c.fillStyle = ink('#d79a74', 0.16); c.fillRect(x, y0, 54, FLOOR - y0); }
  for (let y = -660, r = 0; y < FLOOR - 60; y += 120, r++) for (let x = -374 + (r % 2) * 55; x < x1; x += 110) {
    for (const s of [-1, 1]) { oval(c, x + s * 5, y, 3, 7, s * 0.6); fill(c, ink('#e9b48b', 0.2)); }
  }
  // Skirting, floorboards.
  c.fillStyle = ink('#8d5447'); c.fillRect(x0, FLOOR - 34, x1 - x0, 34);
  c.fillStyle = ink('#a96a55'); c.fillRect(x0, FLOOR - 34, x1 - x0, 5);
  g = c.createLinearGradient(0, FLOOR, 0, FLOOR + 260);
  g.addColorStop(0, ink('#8c5742')); g.addColorStop(1, ink('#5c3733'));
  c.fillStyle = g; c.fillRect(x0, FLOOR, x1 - x0, y1 - FLOOR);
  for (let i = 0, y = FLOOR + 22; y < y1; i++, y += 30 + i * 8) {
    c.fillStyle = ink('#4f2f2f', 0.55); c.fillRect(x0, y, x1 - x0, 2.4);
    for (let x = x0 + (i % 2) * 190; x < x1; x += 380) c.fillRect(x, y, 2.4, 30 + i * 8);
  }
  paintWindow(c, lit);
  // The moon on the floor and across the wall.
  if (!lit) {
    g = c.createLinearGradient(100, 180, 760, 960);
    g.addColorStop(0, 'rgba(150,196,255,.17)'); g.addColorStop(1, 'rgba(120,170,255,0)');
    shape(c, [[92, 196], [292, 196], [1010, H + 30], [420, H + 30]]); c.fillStyle = g; c.fill();
  }
  paintPictures(c);
  // Shelf above the bed, on brackets, one of them a little low.
  for (const x of [660, 960]) { shape(c, [[x - 5, topAt('shelf', x) + 16], [x + 5, topAt('shelf', x) + 16], [x + 4, topAt('shelf', x) + 52], [x - 4, topAt('shelf', x) + 52]]); fill(c, ink('#4d3436')); }
  c.save(); c.translate(810, 330); c.rotate(TILT);
  round(c, -210, 9, 420, 20, 6); fill(c, ink('#3b2430', 0.22));
  round(c, -210, -8, 420, 17, 4); fill(c, ink('#b87e52')); round(c, -210, -8, 420, 5, 2); fill(c, ink('#e4b27c'));
  c.restore();
  // The marble's saucer.
  c.save(); c.translate(672, topAt('shelf', 672)); c.rotate(TILT); oval(c, -2, -1, 21, 3.6); fill(c, ink('#7ea7b4')); oval(c, -2, -1.6, 15, 1.9); fill(c, ink('#5c8593')); c.restore();
  for (const x of [1242, 1378]) { shape(c, [[x - 4, 256], [x + 4, 256], [x + 3, 288], [x - 3, 288]]); fill(c, ink('#4d3436')); }
  round(c, 1215, 258, 190, 16, 6); fill(c, ink('#3b2430', 0.22));
  round(c, 1215, 243, 190, 15, 4); fill(c, ink('#b87e52')); round(c, 1215, 243, 190, 5, 2); fill(c, ink('#e4b27c'));

  paintDoor(c, lit);
  paintBed(c);
  paintNightstand(c);
  paintDresser(c);
  paintFloorThings(c);

  if (lit) {
    // A pool of lamplight, and corners it doesn't reach.
    g = c.createRadialGradient(1090, 560, 60, 1000, 600, 1150);
    g.addColorStop(0, 'rgba(255,214,140,.42)'); g.addColorStop(0.3, 'rgba(255,190,110,.14)'); g.addColorStop(0.62, 'rgba(70,26,44,.18)'); g.addColorStop(1, 'rgba(38,14,38,.7)');
  } else {
    g = c.createRadialGradient(520, 560, 200, 760, 520, 1300);
    g.addColorStop(0, 'rgba(6,10,34,0)'); g.addColorStop(0.55, 'rgba(6,10,34,.18)'); g.addColorStop(1, 'rgba(4,6,24,.66)');
  }
  c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
}

function paintWindow(c, lit) {
  round(c, 62, 172, 256, 306, 10); fill(c, ink('#e8d2b4'));
  let g = c.createLinearGradient(0, 180, 0, 470);
  g.addColorStop(0, lit ? '#152450' : '#1b3a86'); g.addColorStop(1, lit ? '#2d467e' : '#5f8fd6');
  c.fillStyle = g; c.fillRect(74, 184, 232, 282);
  c.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 16; i++) { oval(c, 84 + (i * 61) % 212, 192 + (i * 89) % 170, 1 + (i % 3) * 0.6); c.fill(); }
  g = c.createRadialGradient(232, 250, 10, 232, 250, 100);
  g.addColorStop(0, 'rgba(226,240,255,.75)'); g.addColorStop(1, 'rgba(226,240,255,0)'); c.fillStyle = g; c.fillRect(132, 184, 174, 166);
  oval(c, 232, 250, 31); c.fillStyle = '#f4f8ff'; c.fill();
  for (const [x, y, r] of [[222, 242, 6], [242, 260, 8], [238, 236, 3.4]]) { oval(c, x, y, r); c.fillStyle = '#d5e2f6'; c.fill(); }
  // Roofs across the road; one window has a cat in it too.
  c.fillStyle = lit ? '#101a3c' : '#16295e';
  shape(c, [[74, 466], [74, 418], [104, 392], [136, 418], [136, 404], [150, 404], [150, 430], [196, 430], [232, 396], [272, 430], [306, 430], [306, 466]]); c.fill();
  c.fillStyle = '#ffd98a'; c.fillRect(222, 430, 18, 20);
  c.fillStyle = '#101a3c'; oval(c, 231, 446, 5, 6); c.fill(); shape(c, [[226, 443], [228, 436], [231, 441]]); c.fill(); shape(c, [[236, 443], [234, 436], [231, 441]]); c.fill();
  c.fillStyle = ink('#e8d2b4'); c.fillRect(186, 184, 8, 282); c.fillRect(74, 318, 232, 8);
  round(c, 44, 503, 292, 9, 4); fill(c, ink('#3b2430', 0.28));
  round(c, 50, 490, 280, 16, 5); fill(c, ink('#d9b48a')); round(c, 50, 490, 280, 5, 2); fill(c, ink('#f6dcb4'));
  line(c, [[-60, 160], [420, 160]], 8, ink('#6b4034')); for (const x of [-60, 420]) { oval(c, x, 160, 9); fill(c, ink('#c99a58')); }
}
function paintPictures(c) {
  const frame = (x, y, w, h, tilt, inside) => {
    c.save(); c.translate(x, y); c.rotate(tilt); round(c, -w / 2 + 4, -h / 2 + 7, w, h, 5); fill(c, ink('#3b2430', 0.25));
    round(c, -w / 2, -h / 2, w, h, 5); fill(c, ink('#d3a860')); round(c, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 2); fill(c, ink('#f3e4c8')); inside(); c.restore();
  };
  frame(690, 120, 108, 128, -0.03, () => { // A portrait of the cat as a statesman.
    oval(c, 0, 40, 30, 20); fill(c, ink('#8f3f4c')); oval(c, 0, 4, 24, 21); fill(c, ink('#2c2534'));
    for (const s of [-1, 1]) { shape(c, [[s * 21, 0], [s * 20, -26], [s * 5, -15]]); fill(c, ink('#2c2534')); oval(c, s * 9, 2, 5, 6); fill(c, ink('#dcea7c')); oval(c, s * 9, 2, 1.6, 5); fill(c, ink('#2c2534')); }
    shape(c, [[-11, 26], [0, 31], [-11, 37]]); fill(c, ink('#efc04b')); shape(c, [[11, 26], [0, 31], [11, 37]]); fill(c, ink('#efc04b'));
  });
  frame(868, 104, 116, 84, 0.025, () => { c.save(); round(c, -49, -33, 98, 66, 2); c.clip(); c.fillStyle = ink('#9cc7cf'); c.fillRect(-49, -33, 98, 66); oval(c, -20, 40, 60, 34); fill(c, ink('#6fa37a')); oval(c, 40, 44, 50, 30); fill(c, ink('#4f8468')); oval(c, 26, -14, 9); fill(c, ink('#f6e3a6')); c.restore(); });
  frame(1120, 190, 76, 92, 0.05, () => { oval(c, 0, 4, 15, 19); fill(c, ink('#c98d4e')); for (const s of [-1, 1]) { oval(c, s * 15, 2, 6, 15, s * 0.25); fill(c, ink('#8f5a34')); oval(c, s * 6, -1, 2); fill(c, ink('#2b2530')); } oval(c, 0, 9, 4, 3); fill(c, ink('#2b2530')); });
}
function paintDoor(c, lit) {
  round(c, 1496, 352, 138, FLOOR - 352, 6); fill(c, ink('#7c4a3e'));
  round(c, 1508, 364, 114, FLOOR - 364, 4); fill(c, ink('#a46650'));
  for (const [y, h] of [[382, 170], [576, 200]]) { round(c, 1524, y, 82, h, 5); fill(c, ink('#8f5646')); round(c, 1529, y + 5, 72, h - 10, 4); fill(c, ink('#9c604c')); }
  oval(c, 1519, 600, 6.5); fill(c, ink('#efc04b'));
  c.fillStyle = lit ? 'rgba(255,214,140,.5)' : 'rgba(255,196,110,.5)'; c.fillRect(1508, FLOOR - 4, 114, 4);
}
function paintBed(c) {
  round(c, 1046, 556, 26, 264, 10); fill(c, ink('#7c4a34')); oval(c, 1059, 554, 16, 15); fill(c, ink('#96603f'));
  round(c, 598, 640, 22, 180, 9); fill(c, ink('#7c4a34')); oval(c, 609, 640, 13, 12); fill(c, ink('#96603f'));
  round(c, 612, 752, 440, 46, 6); fill(c, ink('#8d5840'));
  round(c, 616, 690, 434, 74, 14); fill(c, ink('#e9dfd2'));
  oval(c, 1006, 656, 62, 38, -0.12); fill(c, ink('#f7efe2')); oval(c, 1000, 664, 50, 20, -0.1); fill(c, ink('#dccdc4', 0.5));
}
function paintNightstand(c) {
  round(c, 1066, 652, 130, 156, 5); fill(c, ink('#9a623f')); for (const x of [1072, 1180]) { round(c, x, 800, 10, 20, 2); fill(c, ink('#6b402f')); }
  round(c, 1062, 642, 138, 13, 4); fill(c, ink('#d09a65')); round(c, 1078, 668, 106, 54, 4); fill(c, ink('#ab7049')); oval(c, 1131, 695, 5); fill(c, ink('#efc04b'));
  round(c, 1078, 732, 106, 64, 4); fill(c, ink('#5f382e')); for (const [x, w, col] of [[1086, 12, '#4f7f8c'], [1099, 9, '#c46a52'], [1109, 14, '#d9b15c']]) { round(c, x, 746, w, 50, 2); fill(c, ink(col)); }
}
function paintDresser(c) {
  for (const x of [1276, 1440]) { round(c, x, 800, 14, 22, 3); fill(c, ink('#3f5a5c')); }
  round(c, 1265, 476, 200, 334, 7); fill(c, ink('#4f7f7c'));
  for (const y of [496, 600, 704]) { round(c, 1280, y, 170, 92, 6); fill(c, ink('#5f938d')); round(c, 1284, y + 4, 162, 5, 2); fill(c, ink('#7db0a6', 0.7)); for (const x of [1322, 1408]) { oval(c, x, y + 46, 6); fill(c, ink('#efc98a')); } }
  // A sock makes its escape.
  blob(c, [[1348, 590], [1374, 590], [1372, 622], [1386, 634], [1376, 646], [1352, 634]]); fill(c, ink('#e28f5c')); line(c, [[1350, 606], [1372, 606]], 3, ink('#f6e3c4'));
  round(c, 1258, 470, 214, 13, 5); fill(c, ink('#8bbcb0')); round(c, 1258, 470, 214, 5, 2); fill(c, ink('#b4dacb'));
}
function paintFloorThings(c) {
  // Rug.
  oval(c, 800, 884, 210, 42); fill(c, ink('#2c1a26', 0.25)); oval(c, 800, 880, 208, 41); fill(c, ink('#a5404c'));
  oval(c, 800, 880, 184, 34); fill(c, ink('#eed2a0')); oval(c, 800, 880, 168, 30); fill(c, ink('#c0564f')); oval(c, 800, 880, 104, 18); fill(c, ink('#e7a65e'));
  // Basket, back rim.
  oval(c, 225, 754, 60, 13); fill(c, ink('#6f4a35'));
  // The bowl. You can see the bottom of it.
  oval(c, 404, 862, 50, 11); fill(c, ink('#2c1a26', 0.3));
  shape(c, [[366, 838], [442, 838], [452, 862], [356, 862]]); fill(c, ink('#4b8fb0')); oval(c, 404, 838, 38, 10); fill(c, ink('#3a7594')); oval(c, 404, 840, 30, 6.6); fill(c, ink('#c9dfe2'));
  for (const [x, y] of [[394, 841], [414, 839]]) { oval(c, x, y, 2); fill(c, ink('#9a6440')); }
  c.font = '800 15px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink('#f4f7ee'); c.fillText('CAT', 404, 855);
  // One slipper. Nobody knows where the other one is.
  oval(c, 1012, 838, 32, 8); fill(c, ink('#6d86b8')); blob(c, [[982, 840], [980, 826], [1002, 818], [1018, 836]]); fill(c, ink('#8ea5d0')); oval(c, 992, 825, 4); fill(c, ink('#f4f1ea'));
  // The dog's mat.
  oval(c, HOME + 2, 842, 88, 18); fill(c, ink('#6a4a7c')); oval(c, HOME + 2, 839, 74, 13); fill(c, ink('#8a66a0'));
}

// ---------- Curtains ----------
function curtains(c, t, gust, curtainX = 318) {
  const swell = gust >= 0 ? 4 * gust * (1 - gust) : 0, sway = Math.sin(t * 0.7) * 3;
  const pull = Math.max(-28, Math.min(110, curtainX - 318));
  for (const [x, w, way] of [[-34, 92, 0.25], [318, 84, 1]]) {
    const push = way === 1 ? Math.max(swell * 74, pull * 0.78) : swell * 74 * way;
    const tip = (way === 1 ? Math.max(swell * 26, pull * 0.22) : swell * 26 * way);
    c.beginPath(); c.moveTo(x, 160);
    c.lineTo(x + w, 160);
    c.bezierCurveTo(x + w + 6, 290, x + w + sway + push * 1.5, 390, x + w + sway + push, 560 - tip);
    for (let i = 1; i <= 4; i++) { const k = 1 - i / 4, X = x + w * k + sway + push * (0.75 + k * 0.25); c.quadraticCurveTo(X + w / 8, 576 - tip, X, 560 - tip); }
    c.bezierCurveTo(x + sway + push * 0.9, 390, x - 2, 290, x, 160); c.closePath(); fill(c, ink('#5d8f93'));
    for (let i = 1; i < 4; i++) { const k = i / 4; c.beginPath(); c.moveTo(x + w * k, 162); c.bezierCurveTo(x + w * k, 290, x + w * k + sway + push * 1.2, 390, x + w * k + sway + push * (0.75 + k * 0.25), 558 - tip); c.lineWidth = 5; c.strokeStyle = ink('#3f6a72', 0.5); c.stroke(); }
  }
}

// ---------- The human ----------
function human(c, n, v) {
  const t = v.t, h = n.human, s = ease(v.sit), asleep = s < 0.5;
  const breath = Math.sin(t * 1.5) * 3 * (1 - s), shake = h.state === 'twitch' ? Math.sin(t * 46) * 4 * (h.t / TWITCH) : 0;
  const roll = h.mumble ? Math.sin((h.mumble / 50) * Math.PI) * 7 : 0;
  const skin = ink('#dca07c'), hair = ink('#4a2f3c');
  const hx = 1000 + (EYES.x - 1000) * s + roll * 0.6, hy = 618 + (EYES.y - 618) * s + breath * 0.2, turn = 1.18 * (1 - s) + (v.nod || 0);
  const out = n.guest?.state === 'carried' && n.guest.t < CARRY;
  if (s > 0.02 && !out) {
    // Pyjamas.
    const top = 640 + (hy + 20 - 640) * s;
    blob(c, [[948, 700], [946, top + 46], [964, top + 8], [1000, top], [1034, top + 10], [1046, top + 50], [1046, 700]]); fill(c, ink('#7fa3c4'));
    for (const x of [964, 982, 1000, 1018, 1034]) line(c, [[x, top + 20], [x - 2, 684]], 3, ink('#dbe7ee', 0.7));
  }
  if (!out) { c.save(); c.translate(hx, hy); c.rotate(turn); head(c, v, h, t, skin, hair, asleep); c.restore(); }
  // Blanket: one big hill, two toes.
  const y = (k) => 690 - k;
  c.beginPath(); c.moveTo(613, 772);
  c.quadraticCurveTo(604, 690, 622, 664);
  c.bezierCurveTo(660, 652 + breath * 0.3, 690, 660, 712, 638 + shake);
  c.bezierCurveTo(736, 622 + shake, 760, 646, 790, 632 + roll - breath + shake * 0.6);
  c.bezierCurveTo(850, 606 - breath + roll + shake, 900, 612 - breath, 938, 640 - shake * 0.5 + 10 * s);
  c.bezierCurveTo(962, 648 + 20 * s, 976, 654 + 20 * s, 1002, 662 + 22 * s);
  c.quadraticCurveTo(1036, 674 + 14 * s, 1044, 700); c.lineTo(1046, 772); c.closePath();
  const g = c.createLinearGradient(0, 620, 0, 780); g.addColorStop(0, ink('#5f9a9c')); g.addColorStop(1, ink('#35606c'));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { if ((i + j) % 2) continue; const x = 618 + i * 52, yy = 626 + j * 42 + (i % 2) * 6 - breath * 0.5; round(c, x, yy, 44, 36, 7); fill(c, ink(['#e3a85c', '#d0705a', '#87b9a8', '#e9d3a4'][(i * 3 + j) % 4], 0.5)); }
  c.restore();
  c.beginPath(); c.moveTo(906, 625 - breath + 10 * s); c.bezierCurveTo(950, 636 + 20 * s, 980, 650 + 20 * s, 1012, 664 + 22 * s); c.quadraticCurveTo(1040, 676 + 14 * s, 1046, 700); c.lineTo(1046, 716); c.quadraticCurveTo(980, 690 + 16 * s, 904, 650 + 8 * s); c.closePath(); fill(c, ink('#f3e6d2'));
  // An arm: pointing, or holding the phone as a torch.
  if (s > 0.6 && !out) {
    const a = v.point, sx = 962, sy = hy + 62;
    if (a) { const d = Math.hypot(a[0] - sx, a[1] - sy) || 1, ex = sx + (a[0] - sx) / d * 72, ey = sy + (a[1] - sy) / d * 72; line(c, [[sx, sy], [ex, ey]], 19, ink('#7fa3c4')); oval(c, ex, ey, 11); fill(c, skin); line(c, [[ex, ey], [ex + (a[0] - sx) / d * 21, ey + (a[1] - sy) / d * 21]], 7, skin); if (h.torch) { c.save(); c.translate(ex, ey); round(c, -7, -13, 14, 26, 3); fill(c, '#20243a'); c.restore(); } }
    else { line(c, [[sx, sy], [948, 660], [978, 672]], 18, ink('#7fa3c4')); oval(c, 982, 672, 11); fill(c, skin); }
  }
}
export function head(c, v, h, t, skin, hair, asleep) {
  oval(c, 0, -4, 35, 35); fill(c, hair);
  for (const [x, y, a] of [[-22, -28, -0.7], [-6, -38, -0.15], [14, -35, 0.45], [28, -20, 1], [-33, -8, -1.2], [34, 2, 1.4]]) { c.save(); c.translate(x, y); c.rotate(a); shape(c, [[-9, 6], [0, -14], [9, 6]]); c.fill(); c.restore(); }
  for (const s of [-1, 1]) { oval(c, s * 29, 5, 6, 8); fill(c, skin); }
  oval(c, 0, 5, 28, 29); fill(c, skin);
  blob(c, [[-30, -4], [-22, -28], [0, -32], [24, -28], [30, -2], [14, -14], [-4, -10], [-16, -14]]); fill(c, hair);
  oval(c, -14, 15, 6, 4); fill(c, ink('#e07b66', 0.45)); oval(c, 14, 15, 6, 4); c.fill();
  const open = v.eyes, [gx, gy] = v.gaze;
  for (const s of [-1, 1]) {
    const x = s * 11, y = 4;
    if (open < 0.08) { c.beginPath(); c.ellipse(x, y, 6, 3.4, 0, 0, Math.PI); c.lineWidth = 2.4; c.strokeStyle = ink('#4a2f3c'); c.stroke(); }
    else {
      const ry = 8 * open * (s < 0 ? 0.82 : 1);
      oval(c, x, y, 7.4, 8); fill(c, skin);
      oval(c, x, y, 7.4, Math.max(1.2, ry)); fill(c, ink('#fffaf0'));
      c.save(); c.clip(); oval(c, x + gx * 4.2, y + gy * 4, 3.5); fill(c, '#241c2c'); c.restore();
      line(c, [[x - 7.6, y - ry * 0.8], [x + 7.6, y - ry * 0.8]], 3, ink('#c0805f'));
    }
    line(c, [[x - 7, -8 + (v.cross ? s * -3 : 0) - open * 2], [x + 7, -8 + (v.cross ? s * 3 : 0) - open * 2]], 3.2, hair);
  }
  oval(c, 0, 12, 4, 3.4); fill(c, ink('#cf8a68'));
  c.lineWidth = 2.4; c.strokeStyle = ink('#7a3a3c');
  if (v.mouth > 0.1) { oval(c, 1, 23, 5 + v.mouth * 2, 2 + v.mouth * 5); fill(c, ink('#7a3a3c')); } else if (asleep) { oval(c, 1, 23, 3.4, 2 + Math.sin(t * 1.5) * 1.4); fill(c, ink('#7a3a3c')); } else { c.beginPath(); c.moveTo(-6, 23); c.lineTo(6, 23 + (v.cross ? 2 : 0)); c.stroke(); }
  oval(c, -28, -12, 3); if (v.drip) { fill(c, ink('#9fd8ea', 0.9)); oval(c, 12, -22 + (t * 20) % 30, 2.6, 4); c.fill(); }
}

// ---------- The dog ----------
export function dog(c, d, t, { look = 0, guilty = false } = {}) {
  const coat = ink('#cf9450'), dark = ink('#93602f'), cream = ink('#f0d3a0'), black = ink('#2b2530');
  const walk = d.state === 'walk', lie = d.state === 'lie' && !guilty;
  c.save(); c.translate(d.x, FLOOR + 22); c.scale(d.face, 1);
  oval(c, 0, 2, 78, 10); fill(c, ink('#1c1226', 0.35));
  const wag = Math.sin(t * (guilty ? 3 : walk ? 15 : 9)) * (lie ? 0.05 : guilty ? 0.12 : 0.4);
  c.save(); c.translate(-58, lie ? -20 : -52); c.rotate(wag - (guilty || lie ? -0.5 : 0.5));
  c.beginPath(); c.moveTo(0, 7); c.quadraticCurveTo(-34, 6, -40, -18); c.quadraticCurveTo(-18, -8, 2, -8); c.closePath(); fill(c, coat); c.restore();
  let hx, hy, tilt = 0;
  if (lie) {
    blob(c, [[-68, 0], [-72, -34], [-28, -48], [24, -40], [48, -18], [46, 0]]); fill(c, coat);
    round(c, 18, -12, 62, 13, 6); fill(c, cream); oval(c, -46, -7, 24, 9); fill(c, dark);
    hx = 62; hy = -30 + Math.sin(t * 1.2) * 1.5 - (d.perk ? 16 : 0);
  } else {
    const k = walk ? t * 11 : 0;
    for (const [x, p] of [[-44, 0], [-30, 2.6], [30, 3.4], [44, 0.6]]) { const s = walk ? Math.sin(k + p) * 12 : 0; line(c, [[x, -30], [x + s, -4]], 15, p === 0 || p === 0.6 ? coat : dark); oval(c, x + s + 4, -3, 10, 5); fill(c, cream); }
    blob(c, [[-66, -24], [-64, -70], [-20, -72], [34, -76], [58, -58], [54, -24], [0, -18]]); fill(c, coat); blob(c, [[34, -66], [56, -60], [54, -26], [34, -24]]); fill(c, cream);
    const low = d.state === 'sniff' || d.state === 'chew';
    hx = guilty ? 66 : low ? 74 : 72; hy = guilty ? -66 : low ? -24 + Math.sin(t * 9) * 3 : -92; tilt = guilty ? 0.28 : low ? 0.4 : 0;
  }
  // Biscuit's collar and brass tag.
  const cx = lie ? 40 : 48, cy = lie ? -26 - (d.perk ? 10 : 0) : (d.state === 'sniff' || d.state === 'chew' ? -34 : -62);
  line(c, [[cx - 9, cy - 12], [cx + 9, cy + 10]], 9, ink('#2e5c7c'));
  oval(c, cx + 10, cy + 13, 5, 5.5); fill(c, ink('#f4c752'));
  c.save(); c.translate(hx, hy); c.rotate(tilt);
  oval(c, 0, 0, 27, 24); fill(c, coat); blob(c, [[2, -6], [36, -2], [42, 10], [30, 20], [2, 20]]); fill(c, cream); oval(c, 38, 2, 7, 5.4); fill(c, black);
  const ear = guilty ? 0.95 : lie ? 0.15 : 0.1 + Math.sin(t * 8) * (walk ? 0.2 : 0.03);
  c.save(); c.translate(-10, -12); c.rotate(ear); oval(c, -4, 14, 11, 22); fill(c, dark); c.restore();
  if (lie && !d.perk) { c.beginPath(); c.ellipse(10, -5, 5, 3, 0, 0, Math.PI); c.lineWidth = 2.4; c.strokeStyle = black; c.stroke(); }
  else { oval(c, 10, -6, 6.4, guilty ? 7.4 : 6); fill(c, ink('#fffaf0')); oval(c, 10 + (guilty ? -3.2 : 1.5 + look), guilty ? -9 : -6, 3.6); fill(c, '#1d1826'); oval(c, 9 + (guilty ? -3 : 1.5), -8, 1.2); fill(c, '#ffffff'); if (guilty) line(c, [[3, -17], [15, -20]], 3.2, dark); }
  c.lineWidth = 2.4; c.strokeStyle = black; c.beginPath(); if (guilty) { c.moveTo(20, 14); c.quadraticCurveTo(27, 9, 34, 13); } else { c.moveTo(18, 11); c.quadraticCurveTo(27, 17, 36, 9); } c.stroke();
  if (!guilty && walk) { oval(c, 28, 19, 5, 8, -0.2); fill(c, ink('#e77f86')); }
  if (d.feathers) for (const [x, y, a] of [[30, 16, 0.4], [20, 19, 1.3], [38, 13, -0.3], [2, -22, 0.8]]) feather(c, x, y, a, 1);
  c.restore();
  c.restore();
}
export function feather(c, x, y, a, size = 1, alpha = 1) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(size, size); oval(c, 0, -8, 4.4, 11); fill(c, ink('#fdf6f2', alpha)); line(c, [[0, 5], [0, -14]], 1, ink('#c9b3bb', alpha)); c.restore();
}

// ---------- The cat ----------
const MINE = { fur: '#2a2233', rim: '#a9bdf2', eye: '#d9ef6b', glow: '217,239,107', muzzle: '#463a52', toe: '#55476a', line: '#181222' };
// Visitors are pale, so nobody mistakes them for you. The last is the cat from across the road.
const pale = (name, fur, stripe, eye, glow) => ({ name, fur, stripe, eye, glow, rim: '#ffffff', muzzle: '#f4ece2', toe: '#fff7ec', line: '#5a4650' });
export const COATS = [
  pale('grey', '#aab4c4', '#8390a6', '#ffc861', '255,200,97'), pale('ginger', '#eda767', '#cf7f3f', '#9be8c0', '155,232,192'),
  pale('silver', '#d3dae2', '#9aa7b8', '#8fd0ff', '143,208,255'), pale('cream', '#efd6b0', '#d6b07e', '#9fd6ff', '159,214,255'),
  pale('lilac', '#c9b6cf', '#a48fb0', '#ffd27a', '255,210,122'), pale('white', '#f3efe8', '#d8cfc6', '#8fd0ff', '143,208,255'),
];
// Whoever is being drawn right now.
let K = MINE;
const strokes = (c, list, w = 5) => { if (K.stripe) for (const p of list) line(c, p, w, ink(K.stripe)); };
function eye(c, x, y, s, look, wide, shut) {
  if (shut > 0.7) { c.beginPath(); c.ellipse(x, y, 6 * s, 3.5 * s, 0, 0.2, Math.PI - 0.2); c.lineWidth = 2.4; c.strokeStyle = K.eye; c.stroke(); return; }
  const ry = 7.6 * s * (1 - shut);
  c.beginPath(); c.ellipse(x, y, 6.6 * s, ry, 0, 0, TAU); c.fillStyle = K.eye; c.fill();
  c.beginPath(); c.ellipse(x + look[0] * 2.4, y + look[1] * 2.2, (1.6 + wide * 3.2) * s, Math.min(ry, 6.6 * s), 0, 0, TAU); c.fillStyle = '#120d1c'; c.fill();
  c.beginPath(); c.ellipse(x - 1.6, y - 2.6, 1.5 * s, 1.5 * s, 0, 0, TAU); c.fillStyle = '#ffffff'; c.fill();
}
// The head, seen from the front, 0,0 between the eyes.
export function catHead(c, v, { back = false, s = 1 } = {}) {
  const fur = ink(K.fur), flat = v.ears || 0;
  c.save(); c.scale(s, s);
  if (v.coat && !back) { oval(c, 0, 21, 20, 9); fill(c, ink('#c8404c')); oval(c, 0, 33, 7.5, 8); fill(c, ink('#f4c752')); oval(c, 0, 33, 3, 3.4); fill(c, ink('#a87a20')); }
  for (const k of [-1, 1]) {
    c.save(); c.translate(k * 16, -12); c.rotate(k * (0.12 + flat * 0.9) + (k > 0 ? v.twitch || 0 : 0));
    shape(c, [[-11, 4], [0, -25], [11, 4]]); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = fur; c.fillStyle = fur; c.fill(); c.stroke();
    if (!back) { shape(c, [[-5, 1], [0, -16], [5, 1]]); fill(c, ink('#c0768a', 0.75)); } c.restore();
  }
  oval(c, 0, 2, 31, 25); fill(c, fur);
  c.beginPath(); c.ellipse(0, 2, 30, 24, 0, Math.PI * 1.12, Math.PI * 1.5); c.lineWidth = 2; c.strokeStyle = ink(K.rim, 0.8); c.stroke();
  if (!back) {
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 44);
    g.addColorStop(0, `rgba(${K.glow},${0.26 * (1 - v.shut) * (1.15 - lampNow())})`); g.addColorStop(1, `rgba(${K.glow},0)`); c.fillStyle = g; c.fillRect(-46, -46, 92, 92);
    eye(c, -12, 0, 1, v.look, v.wide, v.shut); eye(c, 12, 0, 1, v.look, v.wide, v.shut);
    strokes(c, [[[0, -22], [0, -13]], [[-8, -20], [-7, -13]], [[8, -20], [7, -13]]], 3.4);
    oval(c, 0, 10, 12, 7.5); fill(c, ink(K.muzzle)); shape(c, [[-3.4, 6], [3.4, 6], [0, 10]]); fill(c, ink('#e58a9a'));
    c.lineWidth = 1.7; c.strokeStyle = ink(K.line); c.beginPath(); c.moveTo(-6, 13); c.quadraticCurveTo(-2, 16, 0, 11); c.quadraticCurveTo(2, 16, 6, 13); c.stroke();
    if (v.sing) { oval(c, 0, 16, 5 + v.sing * 2, 3 + v.sing * 8); fill(c, ink('#8d3b4c')); }
    for (const k of [-1, 1]) for (const a of [-3, 2]) line(c, [[k * 14, 9 + a * 0.4], [k * 38, 7 + a * 2.2]], 1.1, ink('#e9e2f2', 0.55));
    if (v.feathers) for (const [x, y, a] of [[-8, 16, -1], [7, 17, 1.1], [1, 18, 0.1], [22, -14, 0.9]]) feather(c, x, y, a, 0.95);
  }
  c.restore();
}
function tail(c, points, w = 11) { c.lineWidth = w; c.strokeStyle = ink(K.fur); c.lineCap = 'round'; c.beginPath(); c.moveTo(...points[0]); c.bezierCurveTo(...points[1], ...points[2], ...points[3]); c.stroke(); }

// v: { pose, face, t, look, wide, shut, squash, ears, vx, vy, paw: [x, y] or null (in world), feathers, wet }
export function cat(c, x, y, v) {
  K = v.coat || MINE;
  const fur = ink(K.fur), rim = ink(K.rim, 0.75), t = v.t, sq = v.squash || 0;
  c.save(); c.translate(x, y);
  if (v.moonlit) { const g = c.createRadialGradient(0, -44, 18, 0, -44, 96); g.addColorStop(0, `rgba(176,204,255,${0.3 * v.moonlit})`); g.addColorStop(1, 'rgba(176,204,255,0)'); c.fillStyle = g; c.fillRect(-100, -144, 200, 200); }
  // The wiggle: bottom first, then the rest of the plan.
  if (v.wiggle) { c.translate(Math.sin(t * 30) * 3.4 * v.wiggle, 0); c.rotate(Math.sin(t * 30) * 0.035 * v.wiggle); }
  if (v.pose !== 'jump') { oval(c, 0, 1, v.pose === 'loaf' ? 62 : 46, 6); fill(c, ink('#120b1c', 0.35)); }
  c.scale(1 + sq * 0.18, 1 - sq * 0.22);
  if (v.pose === 'loaf') {
    c.scale(v.face, 1);
    const b = Math.sin(t * 2.2) * 1.2;
    blob(c, [[-60, 2], [-64, -40], [-30, -54 - b], [20, -52 - b], [52, -38], [56, 2], [0, 4]]); fill(c, fur);
    strokes(c, [[[-38, -46], [-42, -26]], [[-20, -51], [-23, -28]], [[-2, -51], [-4, -30]]]);
    c.beginPath(); c.moveTo(-54, -32); c.quadraticCurveTo(-30, -52 - b, 8, -50 - b); c.lineWidth = 2.4; c.strokeStyle = rim; c.stroke();
    tail(c, [[-54, -8], [-70, -2], [-50, 6], [-22, 0]], 10);
    c.translate(28, -58 - b); c.scale(v.face, 1); catHead(c, v);
  } else if (v.pose === 'curl') {
    const b = Math.sin(t * 2) * 1.4;
    oval(c, 0, -22 - b / 2, 52, 27 + b); fill(c, fur);
    strokes(c, [[[6, -46], [4, -28]], [[22, -43], [21, -24]], [[36, -35], [36, -20]]]);
    c.beginPath(); c.ellipse(0, -22, 50, 25 + b, 0, Math.PI * 1.1, Math.PI * 1.75); c.lineWidth = 2.4; c.strokeStyle = rim; c.stroke();
    tail(c, [[44, -12], [34, 10], [-10, 6], [-34, 0]], 12);
    c.translate(-24, -32 - b * 0.5); c.rotate(-0.16); catHead(c, v, { s: 0.92 });
  } else if (v.pose === 'stare') {
    // From behind, studying the wall.
    blob(c, [[-34, 2], [-36, -36], [-18, -72], [18, -72], [36, -36], [34, 2]]); fill(c, fur);
    strokes(c, [[[-16, -52], [0, -46], [16, -52]], [[-22, -36], [0, -29], [22, -36]], [[-24, -19], [0, -12], [24, -19]]]);
    c.beginPath(); c.moveTo(-31, -26); c.quadraticCurveTo(-26, -58, -12, -68); c.lineWidth = 2.4; c.strokeStyle = rim; c.stroke();
    tail(c, [[18, -6], [50, 2], [58, -18], [66 + Math.sin(t * 2.4) * 6, -12]], 10);
    c.translate(0, -84); catHead(c, { ...v, twitch: Math.sin(t * 5) > 0.93 ? 0.3 : 0 }, { back: true });
  } else if (v.pose === 'dangle') {
    // Held under the arms. It has gone long.
    const w = Math.sin(t * 5) * 5;
    tail(c, [[0, 62], [-10, 80], [-16 + w, 92], [-26 + w, 104]], 10);
    for (const k of [-1, 1]) { line(c, [[k * 12, 50], [k * 14 + w * 0.6, 84]], 13, fur); line(c, [[k * 16, -8], [k * 32, -14]], 12, fur); }
    blob(c, [[-21, -14], [21, -14], [24, 54], [0, 70], [-24, 54]]); fill(c, fur);
    strokes(c, [[[-20, 8], [-8, 11]], [[-21, 24], [-8, 27]], [[-20, 40], [-8, 43]]]);
    c.translate(0, -30); catHead(c, v);
  } else if (v.pose === 'jump') {
    const a = Math.atan2(v.vy, Math.abs(v.vx) + 0.01) * 0.8;
    c.scale(v.face, 1); c.translate(0, -36); c.rotate(a);
    tail(c, [[-40, -4], [-62, -10], [-76, 0], [-88, -14]], 10);
    line(c, [[-34, 6], [-58, 22]], 13, fur); line(c, [[-26, 10], [-46, 30]], 13, fur); line(c, [[30, 4], [58, 16]], 12, fur); line(c, [[24, 8], [52, 26]], 12, fur);
    oval(c, 0, 0, 50, 21); fill(c, fur); strokes(c, [[[-26, -16], [-29, 4]], [[-10, -19], [-12, 6]], [[6, -19], [5, 6]]]); c.beginPath(); c.ellipse(0, 0, 48, 19, 0, Math.PI * 1.1, Math.PI * 1.8); c.lineWidth = 2.4; c.strokeStyle = rim; c.stroke();
    c.translate(46, -14); c.rotate(-a); c.scale(v.face, 1); catHead(c, v, { s: 0.95 });
  } else {
    // Sitting, and leaning into it when the paw is out.
    c.scale(v.face, 1);
    const lean = v.lean || 0, b = Math.sin(t * 2.2) * 0.9;
    tail(c, [[-30, -8], [-62, -2], [-66 + Math.sin(t * 1.7) * 5, -34], [-54 + Math.sin(t * 1.7) * 9, -48]], 10);
    blob(c, [[-38, 2], [-42, -32], [-20 + lean * 8, -66 - b], [14 + lean * 20, -68 - b + lean * 8], [32 + lean * 14, -34], [34, 2]]); fill(c, fur);
    strokes(c, [[[-32, -40], [-16, -36]], [[-36, -27], [-18, -23]], [[-36, -13], [-19, -10]]]);
    c.beginPath(); c.moveTo(-37, -26); c.quadraticCurveTo(-32, -54, -10 + lean * 10, -64); c.lineWidth = 2.4; c.strokeStyle = rim; c.stroke();
    if (!lean) { line(c, [[20, -30], [23, -5]], 13, fur); oval(c, 26, -3, 9, 5.4); fill(c, ink(K.muzzle)); }
    line(c, [[8, -28], [10, -5]], 13, fur); oval(c, 13, -3, 9, 5.4); fill(c, ink(K.muzzle));
    c.translate(12 + lean * 26, -82 - b + lean * 12); c.rotate(lean * 0.1); c.scale(v.face, 1); catHead(c, v);
  }
  c.restore();
  K = MINE;
  if (v.wet) for (let i = 0; i < 4; i++) { oval(c, x - 30 + i * 20, y - 30 + ((t * 60 + i * 17) % 34), 2.4, 4); fill(c, ink('#9fd8ea', 0.9)); }
}
// The paw lies over whatever it is touching.
export function arm(c, x, y, face, px, py, press, coat = null) {
  K = coat || MINE;
  const sx = x + face * 20, sy = y - 46, dx = px - sx, dy = py - sy, d = Math.hypot(dx, dy) || 1;
  const sag = Math.max(0, 30 - d * 0.12), mx = sx + dx * 0.5 - (dy / d) * sag * face, my = sy + dy * 0.5 + (dx / d) * sag * face;
  c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(mx, my, px, py);
  c.lineWidth = 17; c.strokeStyle = ink(K.fur); c.stroke();
  c.beginPath(); c.moveTo(sx, sy - 7); c.quadraticCurveTo(mx, my - 7, px, py - 7); c.lineWidth = 2; c.strokeStyle = ink(K.rim, 0.8); c.stroke();
  c.save(); c.translate(px, py); c.rotate(Math.atan2(py - my, px - mx));
  oval(c, 0, 0, 14 + press, 12.5 - press * 0.4); fill(c, ink(K.muzzle));
  for (const k of [-1, 0, 1]) { oval(c, 9, k * 6.4, 5, 4.2); fill(c, ink(K.toe)); oval(c, 10, k * 6.4, 2.2, 2); fill(c, ink('#e58a9a')); }
  oval(c, 0, 0, 4.6, 5); fill(c, ink('#e58a9a')); c.restore();
  K = MINE;
}

// ---------- The red yarn ----------
function yarnColors(glow = false) {
  const lit = lampNow();
  if (glow) return { main: '#ff3d3d', hi: '#ffb4a2', shadow: 'rgba(120,10,16,.55)' };
  return lit > 0.35
    ? { main: '#df2f36', hi: '#ff8a80', shadow: 'rgba(40,8,14,.32)' }
    : { main: '#c83444', hi: '#f2787e', shadow: 'rgba(10,6,22,.42)' };
}

function drawYarnSegment(c, ax, ay, bx, by, slack, t, tense, col, glow = false, showCurl = 0) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
  if (d < 1) return;
  const ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
  c.beginPath();
  if (slack <= 1.2 && showCurl <= 0.5) {
    // Taut! Straight line with a tiny strained tremor when pulling hard.
    const vib = tense ? Math.sin(t * 95) * Math.min(1.2, tense / 1400) : 0;
    c.moveTo(ax, ay);
    if (vib) c.quadraticCurveTo((ax + bx) * 0.5 + nx * vib, (ay + by) * 0.5 + ny * vib, bx, by);
    else c.lineTo(bx, by);
  } else {
    // Slack with visible droop and curly loop(s) that straighten as slack runs out!
    const droop = Math.min(d * 0.36, Math.sqrt(Math.max(0, slack) * d) * 0.24);
    const curlR = clamp(showCurl, 0, 14);
    const curls = slack > 28 && d > 180 ? 2 : curlR > 0.6 ? 1 : 0;
    const steps = Math.max(24, Math.min(56, Math.ceil(d / 9)));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      let px = ax + dx * u;
      let py = ay + dy * u + droop * 4 * u * (1 - u);
      // Draw crisp little yarn loop curl(s) that visibly unwind & straighten as slack nears zero.
      for (let k = 0; k < curls; k++) {
        const center = curls === 1 ? 0.5 : (k === 0 ? 0.35 : 0.65);
        const span = Math.min(0.18, 28 / Math.max(80, d));
        const local = (u - center) / span;
        if (local > -1 && local < 1) {
          const env = 0.5 * (1 + Math.cos(local * Math.PI));
          const ang = local * Math.PI * 1.35;
          px += (-ux * Math.sin(ang) * 1.15 + nx * (1 - Math.cos(ang)) * 0.8) * curlR * env;
          py += (-uy * Math.sin(ang) * 1.15 + ny * (1 - Math.cos(ang)) * 0.8) * curlR * env;
        }
      }
      if (py > FLOOR + 12) py = FLOOR + 12;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
  }
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (glow) {
    c.lineWidth = 11 + Math.sin(t * 14) * 2.5;
    c.strokeStyle = 'rgba(255,70,64,.42)';
    c.stroke();
  }
  c.lineWidth = 5.4; c.strokeStyle = col.shadow; c.stroke();
  c.lineWidth = 3.2; c.strokeStyle = col.main; c.stroke();
  c.lineWidth = 1.1; c.strokeStyle = col.hi; c.stroke();
}

function drawKnot(c, x, y, col, kind = 'item') {
  if (kind === 'dropped') {
    c.beginPath();
    c.arc(x, y, 6, 0, TAU * 1.3);
    c.lineWidth = 3; c.strokeStyle = col.main; c.stroke();
    return;
  }
  oval(c, x, y, kind === 'cat' ? 4.5 : 6.5, kind === 'cat' ? 3.5 : 5);
  c.lineWidth = 2.8; c.strokeStyle = col.main; c.stroke();
  if (kind === 'cat') {
    // Little loose tuft sticking out the side of the mouth.
    line(c, [[x, y], [x + 8, y + 6], [x + 13, y + 3]], 2.6, col.main);
  }
}

function drawYarn(c, n, v) {
  const t = v.t, s = n.string, paw = n.paw;
  const col = yarnColors(n.look?.red === 'thread');

  // 1. Live drag preview from the red ball of yarn.
  if (paw.on && paw.yarn) {
    const yb = n.yarnBall();
    if (yb) {
      drawYarnSegment(c, yb.x, yb.y, paw.tx, paw.ty, 10, t, 0, col);
      const target = n.snagTargetAt(paw.tx, paw.ty, { allowFar: true });
      if (target) {
        const [tx, ty] = anchorPos(n, target);
        oval(c, tx, ty, 24 + Math.sin(t * 10) * 3);
        c.lineWidth = 3.4; c.strokeStyle = 'rgba(255,112,102,.92)'; c.stroke();
      }
    }
  }

  // 2. Carrying loose red yarn in the cat's teeth before snagging Thing 1.
  if (s && s.state === 'carry') {
    const [mx, my] = n.catMouth();
    const sway = Math.sin(t * 5) * 6;
    c.beginPath();
    c.moveTo(mx, my);
    c.bezierCurveTo(mx + n.cat.face * 16, my + 12, mx + n.cat.face * 26 + sway, my + 26, mx + n.cat.face * 12 + sway, my + 34);
    c.quadraticCurveTo(mx + n.cat.face * 2 + sway, my + 39, mx + n.cat.face * 14 + sway, my + 28);
    c.lineCap = 'round';
    c.lineWidth = 3.4; c.strokeStyle = col.main; c.stroke();
    c.lineWidth = 1.1; c.strokeStyle = col.hi; c.stroke();
    drawKnot(c, mx, my, col, 'cat');
    return;
  }

  // 3. Active string (paying, linked, or dropped).
  if (!s || (s.state !== 'paying' && s.state !== 'linked' && s.state !== 'dropped')) return;
  const pts = ropePoints(n, s);
  const nowLen = ropeLength(pts);
  const totalSlack = s.state === 'dropped' ? Math.max(44, s.len - nowLen) : Math.max(0, s.len - nowLen);

  const glowing = n.look?.red === 'thread';
  let longest = 0, longestLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    if (l > longestLen) { longestLen = l; longest = i; }
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const segLen = Math.hypot(bx - ax, by - ay);
    const segSlack = nowLen > 1 ? totalSlack * (segLen / nowLen) : totalSlack;
    const showCurl = totalSlack > 1.2 ? (i === longest ? clamp(totalSlack * 0.55, 0, 14) : clamp(segSlack * 0.4, 0, 10)) : 0;
    drawYarnSegment(c, ax, ay, bx, by, segSlack, t, s.taut ? s.tension : 0, col, glowing, showCurl);
  }

  // Corner wrap dots where the yarn catches around furniture corners/bedposts.
  for (let i = 1; i < pts.length - 1; i++) {
    oval(c, pts[i][0], pts[i][1], 4.2);
    fill(c, col.main);
    oval(c, pts[i][0], pts[i][1], 1.8);
    fill(c, col.hi);
  }

  drawKnot(c, pts[0][0], pts[0][1], col, s.a.kind);
  drawKnot(c, pts[pts.length - 1][0], pts[pts.length - 1][1], col, s.b.kind);
}

// ---------- One frame ----------
// n: the night. v: what the view adds (lamp light, eased poses, sparks). layers: [moon, lamp] pictures.
export function drawNight(c, n, v, layers) {
  const { t, light } = v, torch = n.human.torch;
  const wash = torch ? light * 0.3 : light;
  setLamp(0);
  const put = (L) => c.drawImage(L.el, L.x, L.y, L.w, L.h);
  put(layers[0]);
  if (wash > 0.01) { c.globalAlpha = wash; put(layers[1]); c.globalAlpha = 1; }
  if (torch && light > 0.05 && v.beam) {
    const [bx, by] = v.beam, ox = 958, oy = 618, d = Math.hypot(bx - ox, by - oy) || 1, nx = -(by - oy) / d, ny = (bx - ox) / d, r = 90 + d * 0.16;
    c.save(); c.beginPath(); c.moveTo(ox + nx * 8, oy + ny * 8); c.lineTo(bx + nx * r, by + ny * r); c.ellipse(bx, by, r, r, 0, 0, TAU); c.lineTo(bx - nx * r, by - ny * r); c.lineTo(ox - nx * 8, oy - ny * 8); c.closePath(); c.clip();
    c.globalAlpha = light; put(layers[1]); c.fillStyle = 'rgba(226,240,255,.14)'; c.fillRect(-400, -400, W + 800, H + 800); c.restore();
  }
  setLamp(torch ? light * 0.55 : light);
  const k = n.cat, spot = SPOTS[k.spot], holding = n.holdingYarn();
  curtains(c, t, v.gust, n.curtain?.x ?? 318);
  for (const m of n.mess) if (m.y < FLOOR - 30) drawMess(c, m.item, m.x, m.y, false);
  human(c, n, v);
  // Lamplight on the shade.
  const lit = light > 0.4 && !torch, low = spot.innocent || k.spot === 'floor';
  const perched = !low || k.spot === 'foot';
  const tape = n.plan.tape;
  if (tape) { const s = SPOTS[tape], w = s.x1 - s.x0 + 40, mx = (s.x0 + s.x1) / 2; c.save(); c.translate(mx, topAt(tape, mx)); if (tape === 'shelf') c.rotate(TILT); c.fillStyle = ink('#e8f0c4', 0.85); c.fillRect(-w / 2, -2.5, w, 5); for (let x = -w / 2 + 8; x < w / 2 - 20; x += 40) { c.fillStyle = ink('#8f9a5c', 0.7); c.fillRect(x, -1.2, 18, 2.4); } c.restore(); }
  const g = n.guest?.here ? n.guest : null, high = (k) => !SPOTS[k.spot].innocent && k.spot !== 'floor' || k.spot === 'foot';
  if (g && high(g)) theOther(c, n, v);
  if (perched) theCat(c, n, v);
  if (lit) { const b = n.items.find((o) => o.slot === 'lamp' && !o.gone); const [lx, ly] = b ? [b.x, b.y - 12] : [1100, 520]; const g = c.createRadialGradient(lx, ly, 6, lx, ly, 190); g.addColorStop(0, `rgba(255,226,150,${0.75 * light})`); g.addColorStop(1, 'rgba(255,200,110,0)'); c.fillStyle = g; c.fillRect(lx - 190, ly - 190, 380, 380); }
  const minutes = n.tick / 60;
  const spool = n.string && (n.string.state === 'paying' || n.string.state === 'linked' || n.string.state === 'dropped') ? clamp(1 - (n.string.len || 0) / SPOOL, 0, 1) : 1;
  for (const b of n.items) {
    if (b.gone) continue;
    c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.translate(-b.shape.off[0], -b.shape.off[1]);
    if (v.near?.has(b)) {
      const s = b.shape; c.lineJoin = 'round';
      if (s.v) shape(c, s.v.map(([x, y]) => [(x + s.off[0]) * 1.06, y + s.off[1]])); else oval(c, 0, 0, s.r);
      c.lineWidth = 7 + Math.sin(t * 4) * 1.5;
      c.strokeStyle = holding && b.item !== 'yarn' ? 'rgba(255,118,108,.55)' : b.item === 'yarn' ? 'rgba(255,110,104,.55)' : 'rgba(190,224,255,.42)';
      c.stroke();
    }
    drawThing(c, b.item, { condition: b.condition, t, on: lit && b.slot === 'lamp', minutes: minutes % 60, body: b, bow: v.fresh?.[b.slot], spool });
    c.restore();
  }
  for (const m of n.mess) if (m.y >= FLOOR - 30) drawMess(c, m.item, m.x, FLOOR + 8, true);
  const guilty = n.dog.state === 'guilty' || (light > 0.5 && n.human.state === 'look');
  dog(c, n.dog, t, { guilty });
  // Highlight curtain or Biscuit's collar when holding yarn and within reach.
  if (holding && !k.jump && !n.awakeNow) {
    const [sx, sy] = n.shoulder();
    const [cx, cy] = n.dogCollar();
    if (Math.hypot(cx - sx, cy - sy) < 245 && !(n.string.state === 'paying' && n.string.a.kind === 'dog')) {
      oval(c, cx, cy, 18 + Math.sin(t * 6) * 2.5); c.lineWidth = 3; c.strokeStyle = 'rgba(255,120,108,.75)'; c.stroke();
    }
    if (Math.hypot(n.curtain.x - sx, n.curtain.y - sy) < 235 && !(n.string.state === 'paying' && n.string.a.kind === 'curtain')) {
      oval(c, n.curtain.x, n.curtain.y, 18 + Math.sin(t * 6) * 2.5); c.lineWidth = 3; c.strokeStyle = 'rgba(255,120,108,.75)'; c.stroke();
    }
  }
  if (g && !high(g)) theOther(c, n, v);
  if (!perched) theCat(c, n, v);
  // The basket's front hides all but the ears.
  shape(c, [[165, 752], [285, 752], [276, 838], [174, 838]]); fill(c, ink('#b98a58'));
  for (let y = 764; y < 834; y += 15) line(c, [[170, y], [280, y]], 3, ink('#8f6540', 0.7)); for (let x = 180; x < 278; x += 15) line(c, [[x, 754], [x + (x - 225) * -0.06, 836]], 2, ink('#8f6540', 0.5));
  round(c, 160, 746, 130, 12, 6); fill(c, ink('#d6a76f')); blob(c, [[178, 748], [206, 742], [214, 776], [196, 792], [182, 772]]); fill(c, ink('#e7d8dc'));
  if (n.guest?.state === 'carried') carryOut(c, n, v);
  drawYarn(c, n, v);
  if (g && v.other?.arm) arm(c, g.x, g.y, g.face, v.other.arm[0], v.other.arm[1], v.other.arm[2], v.other.pose.coat);
  if (v.arm) arm(c, k.x, k.y, v.pose.face, v.arm[0], v.arm[1], v.arm[2]);
}
export function theCat(c, n, v) { cat(c, n.cat.x, n.cat.y, v.pose); }
function theOther(c, n, v) { if (v.other) cat(c, n.guest.x, n.guest.y, v.other.pose); }
// Out of bed, across the room, and the other cat goes out into the hallway.
function carryOut(c, n, v) {
  const g = n.guest, t = v.t, k = g.t / CARRY, pick = clamp(g.x, 700, 1380), fetch = clamp(k / 0.3, 0, 1), go = ease(clamp((k - 0.34) / 0.56, 0, 1));
  const x = k < 0.32 ? 1010 + (pick - 1010) * ease(fetch) : pick + (DOOR - 40 - pick) * go, held = k >= 0.3, face = held ? 1 : pick < 1010 ? -1 : 1;
  if (k > 0.72) { const o = Math.min(1, (k - 0.72) * 6) * (k > 0.95 ? (1 - k) * 20 : 1); c.fillStyle = `rgba(255,214,140,${0.85 * o})`; c.fillRect(1508, 364, 114 * o, FLOOR - 364); }
  if (!held) theOther(c, n, v);
  const step = Math.sin(t * 9), bob = Math.abs(step) * 5, skin = ink('#dca07c'), cloth = ink('#7fa3c4');
  c.save(); c.translate(x, FLOOR + 30 - bob); c.scale(face, 1);
  oval(c, 0, bob + 2, 58, 9); fill(c, ink('#1c1226', 0.35));
  for (const q of [-1, 1]) { line(c, [[q * 10, -104], [step * q * 20, -10]], 28, cloth); oval(c, step * q * 20 + 8, -4, 18, 8); fill(c, q > 0 ? ink('#8ea5d0') : skin); }
  blob(c, [[-40, -86], [-40, -178], [-22, -218], [22, -218], [42, -176], [40, -86], [0, -76]]); fill(c, cloth);
  for (const X of [-24, -8, 8, 24]) line(c, [[X * 0.8, -208], [X, -92]], 3, ink('#dbe7ee', 0.7));
  c.save(); c.translate(4, -246); head(c, { ...v, gaze: [0.6, held ? 0.2 : 0.8], eyes: 0.5 }, n.human, t, skin, ink('#4a2f3c'), false); c.restore();
  c.restore();
  if (held && v.other && k < 0.97) cat(c, x + 82, FLOOR - 128 - bob, { ...v.other.pose, pose: 'dangle', wide: 0.9, shut: 0, ears: 0.6, look: [-0.5, 0.2] });
  for (const q of [-1, 1]) { const hx = held ? x + 82 + q * 19 : x + face * 34, hy = held ? FLOOR - 132 - bob : FLOOR - 92 - bob; line(c, [[x + face * 18, FLOOR - 168 - bob], [hx, hy]], 18, cloth); oval(c, hx, hy, 10); fill(c, skin); }
}
