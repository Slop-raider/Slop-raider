// Colours by moon and by lamp, and a drawing for every object in the room.
import { ITEMS } from './room.mjs';

const TAU = Math.PI * 2;
let lamp = 0;
const known = new Map();
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// Every colour is chosen as the lamp shows it; the moon turns it blue.
export function setLamp(v) { lamp = Math.round(Math.max(0, Math.min(1, v)) * 20) / 20; }
export const lampNow = () => lamp;
export function ink(hex, alpha = 1) {
  const key = hex + lamp + '/' + alpha;
  let out = known.get(key);
  if (out) return out;
  const [r, g, b] = rgb(hex), l = r * 0.3 + g * 0.55 + b * 0.15;
  const moon = [r * 0.1 + l * 0.15 + 5, g * 0.15 + l * 0.27 + 10, b * 0.26 + l * 0.47 + 30];
  const c = [r, g, b].map((v, i) => Math.round(moon[i] + (v - moon[i]) * lamp));
  out = alpha === 1 ? '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('') : `rgba(${c},${alpha})`;
  if (known.size > 6000) known.clear();
  known.set(key, out);
  return out;
}

// ---------- Small drawing helpers ----------
export function round(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}
export function oval(c, x, y, rx, ry = rx, turn = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TAU); }
export function blob(c, points, close = true) {
  // A soft closed curve through the midpoints of the given corners.
  const n = points.length;
  c.beginPath();
  c.moveTo((points[0][0] + points[n - 1][0]) / 2, (points[0][1] + points[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) { const [x, y] = points[i], [X, Y] = points[(i + 1) % n]; c.quadraticCurveTo(x, y, (x + X) / 2, (y + Y) / 2); }
  if (close) c.closePath();
}
export function shape(c, points) { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }
export function line(c, points, width, color) {
  c.lineWidth = width; c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
}
const fill = (c, color) => { c.fillStyle = color; c.fill(); };

// ---------- The things. Drawn with their base in the middle at 0,0. ----------
const DRAW = {
  glass(c, t) {
    shape(c, [[-16, -44], [16, -44], [12, 0], [-12, 0]]); fill(c, ink('#dff2f4', 0.34));
    const slosh = Math.sin(t * 2) * 0.6;
    shape(c, [[-14.6, -31 + slosh], [14.6, -31 - slosh], [11.4, -3], [-11.4, -3]]); fill(c, ink('#9fd8ea', 0.75));
    line(c, [[-16, -44], [-12, 0], [12, 0], [16, -44]], 2.2, ink('#f4ffff', 0.95));
    oval(c, 0, -44, 16, 2.6); c.lineWidth = 1.6; c.stroke();
    line(c, [[-10, -36], [-8, -10]], 2.4, ink('#ffffff', 0.9));
  },
  snowglobe(c, t) {
    shape(c, [[-20, -12], [20, -12], [22, 0], [-22, 0]]); fill(c, ink('#9a4b43'));
    oval(c, 0, -31, 23); fill(c, ink('#cfeaf0', 0.55));
    oval(c, 0, -17, 19, 7); fill(c, ink('#ffffff'));
    shape(c, [[-3, -40], [8, -18], [-14, -18]]); fill(c, ink('#3f7f5c'));
    round(c, 5, -25, 9, 9, 1); fill(c, ink('#d86a4c'));
    for (let i = 0; i < 7; i++) { oval(c, Math.sin(i * 2.4 + t * 0.4) * 15, -48 + ((i * 7 + t * 5) % 28), 1.3); fill(c, ink('#ffffff', 0.9)); }
    oval(c, 0, -31, 23); c.lineWidth = 2; c.strokeStyle = ink('#f4ffff', 0.9); c.stroke();
    line(c, [[-15, -42], [-11, -47]], 3, ink('#ffffff', 0.9));
  },
  vase(c) {
    c.beginPath(); c.moveTo(-13, -88); c.quadraticCurveTo(-6, -74, -16, -66); c.quadraticCurveTo(-34, -46, -15, 0); c.lineTo(15, 0); c.quadraticCurveTo(34, -46, 16, -66); c.quadraticCurveTo(6, -74, 13, -88); c.closePath();
    fill(c, ink('#e8eef2'));
    c.beginPath(); c.moveTo(-22, -42); c.quadraticCurveTo(0, -30, 23, -42); c.quadraticCurveTo(25, -30, 21, -20); c.quadraticCurveTo(0, -8, -21, -20); c.closePath(); fill(c, ink('#3f6fae'));
    for (const x of [-13, 0, 13]) { oval(c, x, -27 + Math.abs(x) * -0.15, 3.4); fill(c, ink('#f6f3e8')); }
    line(c, [[-13, -60], [14, -60]], 2.5, ink('#3f6fae'));
    oval(c, 0, -88, 13, 3.4); fill(c, ink('#5b6c86'));
    line(c, [[-15, -56], [-18, -44]], 3, ink('#ffffff', 0.8));
  },
  ship(c) {
    round(c, -30, -5, 60, 5, 2); fill(c, ink('#7c5136'));
    shape(c, [[-22, -17], [20, -17], [13, -9], [-16, -9]]); fill(c, ink('#a3643c'));
    line(c, [[-4, -17], [-4, -34]], 1.6, ink('#e9dcc0')); line(c, [[9, -17], [9, -26]], 1.6, ink('#e9dcc0'));
    shape(c, [[-3, -33], [7, -20], [-3, -20]]); fill(c, ink('#f3ead4'));
    line(c, [[-20, -6], [-6, -8]], 1.5, ink('#e9dcc0'));
    c.beginPath(); c.moveTo(-36, -38); c.quadraticCurveTo(-47, -38, -46, -21); c.quadraticCurveTo(-47, -5, -36, -5); c.lineTo(20, -5); c.quadraticCurveTo(32, -6, 34, -15); c.lineTo(46, -16); c.lineTo(46, -27); c.lineTo(34, -28); c.quadraticCurveTo(32, -37, 20, -38); c.closePath();
    fill(c, ink('#cfeaf0', 0.3)); c.lineWidth = 2; c.strokeStyle = ink('#eefcff', 0.9); c.stroke();
    round(c, 41, -28, 9, 13, 3); fill(c, ink('#b98552'));
    line(c, [[-34, -32], [6, -33]], 2.4, ink('#ffffff', 0.7));
  },
  piggy(c) {
    for (const x of [-14, 12]) { round(c, x - 5, -9, 10, 9, 3); fill(c, ink('#d47f90')); }
    oval(c, 0, -23, 27, 20); fill(c, ink('#ee9fae'));
    shape(c, [[13, -40], [22, -46], [22, -33]]); fill(c, ink('#d47f90'));
    oval(c, 27, -21, 6, 7.5); fill(c, ink('#d47f90'));
    oval(c, 27, -24, 1.3, 1.8); fill(c, ink('#7b3c49')); oval(c, 27, -18.5, 1.3, 1.8); fill(c, ink('#7b3c49'));
    oval(c, 16, -28, 2.2); fill(c, ink('#3b2027'));
    line(c, [[-6, -42], [6, -42]], 2.6, ink('#8f4656'));
    oval(c, -10, -32, 7, 4, -0.5); fill(c, ink('#ffffff', 0.4));
    line(c, [[-26, -27], [-31, -31], [-28, -34]], 2.4, ink('#d47f90'));
  },
  trophy(c) {
    round(c, -15, -16, 30, 16, 2); fill(c, ink('#5c3a2c')); round(c, -9, -12, 18, 7, 1); fill(c, ink('#e9c65c'));
    round(c, -3, -36, 6, 21, 2); fill(c, ink('#d6a93c'));
    c.beginPath(); c.moveTo(-22, -76); c.lineTo(22, -76); c.quadraticCurveTo(20, -36, 0, -34); c.quadraticCurveTo(-20, -36, -22, -76); c.closePath(); fill(c, ink('#efc04b'));
    c.lineWidth = 3.4; c.strokeStyle = ink('#d6a93c');
    c.beginPath(); c.ellipse(-22, -62, 7, 9, 0, 1.6, 4.7); c.stroke(); c.beginPath(); c.ellipse(22, -62, 7, 9, 0, -1.6, 1.6); c.stroke();
    oval(c, 0, -60, 8); fill(c, ink('#3c4a66')); for (const [x, y] of [[-2, -63], [2, -63], [0, -60]]) { oval(c, x, y, 1.2); fill(c, ink('#efc04b')); }
    line(c, [[-15, -71], [-12, -53]], 3, ink('#fff4c4', 0.9));
  },
  teapot(c) {
    c.lineWidth = 5; c.strokeStyle = ink('#e3ded0'); c.beginPath(); c.ellipse(-22, -23, 9, 11, 0, 1.3, 5); c.stroke();
    c.beginPath(); c.moveTo(15, -14); c.quadraticCurveTo(24, -18, 27, -34); c.lineTo(34, -33); c.quadraticCurveTo(32, -10, 15, -5); c.closePath(); fill(c, ink('#e3ded0'));
    c.beginPath(); c.moveTo(-14, -39); c.quadraticCurveTo(-32, -18, -15, 0); c.lineTo(15, 0); c.quadraticCurveTo(32, -18, 14, -39); c.closePath(); fill(c, ink('#f6f0e2'));
    c.beginPath(); c.moveTo(-14, -39); c.quadraticCurveTo(0, -50, 14, -39); c.closePath(); fill(c, ink('#d9566b'));
    oval(c, 0, -47, 3.6); fill(c, ink('#d9566b'));
    for (const [x, y] of [[-7, -19], [6, -24], [3, -10]]) { for (let i = 0; i < 5; i++) { oval(c, x + Math.cos(i * 1.257) * 3, y + Math.sin(i * 1.257) * 3, 2.1); fill(c, ink('#d9566b')); } oval(c, x, y, 1.6); fill(c, ink('#f0c14e')); }
    line(c, [[-13, -32], [-18, -20]], 2.6, ink('#ffffff', 0.9));
  },
  cake(c) {
    oval(c, 0, -1, 50, 4); fill(c, ink('#cfd6dc'));
    for (const [w, y, h] of [[44, -28, 27], [32, -54, 26], [19, -77, 23]]) {
      round(c, -w, y, w * 2, h, 5); fill(c, ink('#fbf3ea'));
      for (let x = -w + 5; x <= w - 4; x += 9.5) { oval(c, x, y + 3, 5.2, 6); fill(c, ink('#f3c2cc')); }
    }
    for (const [x, col] of [[-5, '#2e2a3a'], [5, '#ffffff']]) { round(c, x - 3.5, -90, 7, 13, 3); fill(c, ink(col)); oval(c, x, -93, 3.6); fill(c, ink('#d6a27e')); }
  },
  cactus(c) {
    const green = ink('#5f9a62'), dark = ink('#447a4d');
    round(c, -11, -76, 22, 50, 11); fill(c, green);
    round(c, -19, -60, 9, 20, 4.5); fill(c, green); round(c, -17, -46, 10, 8, 4); fill(c, green);
    round(c, 10, -66, 9, 22, 4.5); fill(c, green); round(c, 7, -50, 10, 8, 4); fill(c, green);
    for (const x of [-5, 0, 5]) line(c, [[x, -71], [x, -33]], 1.3, dark);
    for (let i = 0; i < 9; i++) { const x = i % 2 ? 11 : -11, y = -70 + i * 4.6; line(c, [[x, y], [x * 1.4, y - 2]], 1.2, ink('#f2efd2')); }
    oval(c, 2, -77, 5, 4); fill(c, ink('#ee8fa6'));
    shape(c, [[-18, -28], [18, -28], [13, 0], [-13, 0]]); fill(c, ink('#c96f4a')); round(c, -20, -32, 40, 8, 2); fill(c, ink('#dd8258'));
  },
  gnome(c) {
    shape(c, [[-15, -34], [15, -34], [18, 0], [-18, 0]]); fill(c, ink('#3f74a8'));
    line(c, [[-17, -11], [17, -11]], 4, ink('#4a3328')); oval(c, 0, -11, 3.4); fill(c, ink('#efc04b'));
    oval(c, 0, -45, 13, 11); fill(c, ink('#e7b18e'));
    blob(c, [[-16, -48], [16, -48], [12, -26], [0, -16], [-12, -26]]); fill(c, ink('#f4f1ea'));
    oval(c, 0, -45, 4, 3.4); fill(c, ink('#e0906f'));
    oval(c, -6, -50, 1.5); fill(c, ink('#2b2530')); oval(c, 6, -50, 1.5); fill(c, ink('#2b2530'));
    c.beginPath(); c.moveTo(-16, -51); c.quadraticCurveTo(-6, -66, 1, -84); c.quadraticCurveTo(9, -66, 16, -51); c.quadraticCurveTo(0, -58, -16, -51); c.closePath(); fill(c, ink('#cf4a3e'));
  },
  lamp(c, t, on) {
    oval(c, 0, -3, 15, 4); fill(c, ink('#8a5a3c'));
    blob(c, [[-6, -46], [6, -46], [15, -24], [8, -3], [-8, -3], [-15, -24]]); fill(c, ink('#4b8d8a'));
    shape(c, [[-17, -88], [17, -88], [28, -44], [-28, -44]]); fill(c, on ? '#ffe2a0' : ink('#e9cf9f'));
    line(c, [[-17, -88], [17, -88]], 2.4, ink('#b58a54')); line(c, [[-28, -44], [28, -44]], 2.4, ink('#b58a54'));
    line(c, [[18, -44], [18, -32]], 1.4, ink('#b58a54')); oval(c, 18, -30, 2); fill(c, ink('#b58a54'));
  },
  lava(c, t, on) {
    shape(c, [[-10, -16], [10, -16], [15, 0], [-15, 0]]); fill(c, ink('#7c7f92'));
    shape(c, [[-9, -84], [9, -84], [18, -28], [11, -15], [-11, -15], [-18, -28]]); fill(c, on ? '#ff9f6b' : ink('#7a4c9a'));
    for (let i = 0; i < 4; i++) { const y = -27 - 22 * (1 + Math.sin(t * 0.5 + i * 1.8)); oval(c, Math.sin(t * 0.3 + i * 2) * 4, y, 5.5 - i * 0.5, 7); fill(c, on ? '#ffdf7d' : ink('#f27aa0')); }
    shape(c, [[-6, -93], [6, -93], [10, -83], [-10, -83]]); fill(c, ink('#7c7f92'));
  },
  clock(c, t, on, n) {
    for (const s of [-1, 1]) { line(c, [[s * 9, -7], [s * 14, 0]], 4, ink('#8c3a34')); oval(c, s * 11, -43, 8, 6, s * 0.5); fill(c, ink('#e9c65c')); }
    oval(c, 0, -23, 21); fill(c, ink('#d4574a')); oval(c, 0, -23, 16); fill(c, ink('#fbf6e6'));
    face(c, 0, -23, 13, n);
  },
  rooster(c, t, on, n) {
    blob(c, [[-22, -52], [-12, -40], [4, -44], [6, -62], [18, -62], [20, -44], [17, -2], [-16, -2], [-24, -22]]); fill(c, ink('#c9703e'));
    blob(c, [[4, -66], [8, -60], [12, -68], [15, -60], [19, -63], [16, -52], [6, -54]]); fill(c, ink('#d7403c'));
    shape(c, [[18, -54], [27, -50], [18, -47]]); fill(c, ink('#efc04b')); oval(c, 14, -53, 1.8); fill(c, ink('#2b2530'));
    oval(c, -1, -21, 15); fill(c, ink('#fbf6e6')); face(c, -1, -21, 12, n);
  },
  marble(c) {
    oval(c, 0, 0, 11); fill(c, ink('#a9dbe6'));
    c.beginPath(); c.moveTo(-9, -3); c.quadraticCurveTo(0, -12, 8, -5); c.quadraticCurveTo(0, -1, -2, 9); c.quadraticCurveTo(-5, 2, -9, -3); fill(c, ink('#e0623f'));
    oval(c, 0, 0, 11); c.lineWidth = 1.5; c.strokeStyle = ink('#f4ffff', 0.9); c.stroke();
  },
  book(c, t, on, n, b) {
    const col = ['#b5553f', '#3f7a7a', '#8a6aa8', '#c99a3f'][(b?.id || 0) % 4];
    round(c, -9, -84, 18, 84, 2.5); fill(c, ink(col));
    for (const y of [-74, -68, -14]) line(c, [[-7, y], [7, y]], 2, ink('#f0dba8'));
    round(c, -5, -56, 10, 28, 2); fill(c, ink('#f0dba8', 0.8));
  },
  flatbook(c) {
    round(c, -42, -20, 84, 20, 3); fill(c, ink('#7a3f57')); round(c, -37, -16.5, 80, 13, 1); fill(c, ink('#f1e6cc'));
    for (const y of [-13, -10, -7]) line(c, [[-34, y], [41, y]], 0.8, ink('#cbbb97'));
    round(c, -42, -20, 10, 20, 3); fill(c, ink('#8f4c67'));
  },
  pencil(c) {
    shape(c, [[-25, -8], [15, -8], [25, -4], [15, 0], [-25, 0]]); fill(c, ink('#efbe48')); shape(c, [[15, -8], [25, -4], [15, 0]]); fill(c, ink('#f0dcb8'));
    round(c, -25, -8, 7, 8, 1); fill(c, ink('#e58a92')); shape(c, [[21, -5.6], [25, -4], [21, -2.4]]); fill(c, ink('#3a3340'));
  },
  yarn(c, t, on, n, b, spool = 1) {
    const sc = 0.58 + 0.42 * Math.max(0, Math.min(1, spool));
    const lit = lampNow();
    const base = lit > 0.3 ? ink('#d63238') : '#a62a3a';
    const deep = lit > 0.3 ? ink('#961b24') : '#6e1928';
    const hi = lit > 0.3 ? ink('#f57b76') : '#d95860';
    c.save(); c.scale(sc, sc);
    oval(c, 0, 0, 20); fill(c, base);
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.ellipse(0, 0, 19, 5.5 + i * 3.6, i * 0.9, 0, Math.PI);
      c.lineWidth = 2; c.strokeStyle = i % 2 ? hi : deep; c.stroke();
    }
    c.beginPath(); c.ellipse(0, 0, 18, 8, -0.55, Math.PI * 0.9, Math.PI * 1.9);
    c.lineWidth = 1.8; c.strokeStyle = hi; c.stroke();
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(12, 14); c.bezierCurveTo(22, 22, 32, 14, 29, 24);
    c.lineWidth = 2.6; c.strokeStyle = hi; c.stroke();
    c.restore();
  },
  bone(c) {
    for (const [x, y] of [[-20, -11], [-20, -4], [20, -11], [20, -4]]) { oval(c, x, y, 6, 5); fill(c, ink('#f2e6cf')); }
    round(c, -19, -12, 38, 9, 3); fill(c, ink('#f2e6cf'));
  },
  pillow(c, t, on, n, b) {
    blob(c, [[-46, -32], [0, -27], [46, -32], [41, -14], [46, 2], [0, 0], [-46, 2], [-41, -14]]); fill(c, ink('#e7d8dc'));
    c.lineWidth = 1.6; c.strokeStyle = ink('#c3aab4'); c.stroke();
    line(c, [[-20, -22], [-6, -17]], 1.5, ink('#c3aab4', 0.7)); line(c, [[18, -8], [28, -13]], 1.5, ink('#c3aab4', 0.7));
  },
  spray(c) {
    shape(c, [[-13, -36], [13, -36], [14, 0], [-14, 0]]); fill(c, ink('#7fc4d8', 0.8)); round(c, -13, -24, 26, 15, 1); fill(c, ink('#fdf8ea'));
    c.font = '800 9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink('#d4574a'); c.fillText('NO', 0, -16);
    round(c, -5, -46, 10, 11, 1); fill(c, ink('#e9e3d4')); shape(c, [[-9, -56], [12, -56], [12, -46], [-9, -46]]); fill(c, ink('#d4574a')); line(c, [[-5, -46], [-10, -40]], 3, ink('#d4574a'));
  },
};
function face(c, x, y, r, minutes = 0) {
  const a = (minutes / 60) * TAU - TAU / 4, h = ((4 + minutes / 60) / 12) * TAU - TAU / 4;
  line(c, [[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 1.8, ink('#2e2a3a'));
  line(c, [[x, y], [x + Math.cos(h) * r * 0.6, y + Math.sin(h) * r * 0.6]], 2.6, ink('#2e2a3a'));
}

export function drawThing(c, item, { condition = 0, t = 0, on = false, minutes = 0, body = null, bow = false, spool = 1 } = {}) {
  DRAW[item](c, t, on, minutes, body, spool);
  const k = ITEMS[item].shape;
  if (!k.v || (!condition && !bow)) return;
  const [ox, oy] = k.off, pts = k.v.map(([x, y]) => [x + ox, y + oy]), h = -k.top - oy, w = k.wide;
  if (condition === 1) {
    // Glued: crooked seams, yellow blobs, one plaster.
    for (const s of [-1, 1]) {
      const p = [[s * w * 0.5, -h * 0.86], [s * w * 0.1, -h * 0.66], [s * w * 0.42, -h * 0.45], [s * -0.05 * w, -h * 0.26], [s * w * 0.3, -h * 0.06]];
      line(c, p, 2.6, ink('#f0d98c', 0.95)); line(c, p, 1, ink('#4a3540'));
    }
    c.save(); c.translate(0, -h * 0.5); c.rotate(-0.5); round(c, -9, -3.5, 18, 7, 3.5); fill(c, ink('#eebd94')); round(c, -3, -3, 6, 6, 1); fill(c, ink('#f8dcc0')); c.restore();
  } else if (condition === 2) {
    // Plastic: somebody is taking no chances.
    const big = pts.map(([x, y]) => [x * 1.14, y * 1.06 + 1]);
    shape(c, big); c.fillStyle = ink('#e6f6fb', 0.34); c.fill();
    c.lineJoin = 'round'; c.lineWidth = 2.4; c.strokeStyle = ink('#f6feff', 0.85); c.stroke();
    for (let y = -h + 7; y < -3; y += 11) for (let x = -w + 7; x < w - 3; x += 11) { oval(c, x, y, 3.6); c.lineWidth = 1.1; c.strokeStyle = ink('#f6feff', 0.55); c.stroke(); }
    c.save(); c.translate(0, -h * 0.62); c.rotate(0.12); round(c, -w * 1.1, -4, w * 2.2, 8, 1); fill(c, ink('#c9a26a', 0.9)); c.restore();
  } else if (bow) {
    c.save(); c.translate(0, -h - 1); for (const s of [-1, 1]) { oval(c, s * 7, -4, 7, 4.4, s * 0.5); fill(c, ink('#e8536a')); } oval(c, 0, -3, 3); fill(c, ink('#b93a50')); c.restore();
  }
}

// What is left where something broke.
const BITS = { glass: '#dff2f4', snowglobe: '#dff2f4', vase: '#e8eef2', ship: '#cfeaf0', piggy: '#ee9fae', trophy: '#efc04b', teapot: '#f6f0e2', cake: '#fbf3ea', cactus: '#c96f4a', gnome: '#cf4a3e', lamp: '#e9cf9f', lava: '#f27aa0', clock: '#d4574a', rooster: '#c9703e' };
export const bitOf = (item) => BITS[item] || '#e8eef2';
export function drawMess(c, item, x, y, flat) {
  const wet = ITEMS[item].wet, col = bitOf(item);
  c.save(); c.translate(x, y);
  if (wet) { oval(c, 4, 2, flat ? 52 : 26, flat ? 9 : 4); fill(c, ink(item === 'lava' ? '#f27aa0' : '#9fd8ea', 0.42)); }
  if (item === 'cactus') { oval(c, 0, 0, 34, 7); fill(c, ink('#5a4334')); c.save(); c.translate(14, -2); c.rotate(1.3); round(c, -9, -40, 18, 44, 9); fill(c, ink('#5f9a62')); c.restore(); }
  if (item === 'cake') { oval(c, 0, -2, 44, 13); fill(c, ink('#fbf3ea')); oval(c, -14, -11, 20, 10); fill(c, ink('#f3c2cc')); }
  for (let i = 0; i < 10; i++) {
    const r = ((i * 97 + 31) % 100) / 100, q = ((i * 53 + 17) % 100) / 100, s = 4 + r * 9, px = (q - 0.5) * (flat ? 96 : 44), py = (r - 0.6) * (flat ? 12 : 4);
    shape(c, [[px - s, py], [px - s * 0.2, py - s * (0.5 + q * 0.7)], [px + s * 0.8, py + 1]]); fill(c, ink(i % 3 ? col : '#ffffff', wet ? 0.8 : 1));
  }
  c.restore();
}
