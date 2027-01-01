// The people. One number decides what a stranger looks like.
import { INK, LEASH, TAU, ZK, YK, at, box, finish, hash, limb, oval, pick, poly, soft, stroke } from './pen.mjs';
import { bloom, drawItem } from './things.mjs';

const SKIN = ['#ffd2ae', '#f0b48a', '#c98558', '#8f5a3c', '#ffe0c8', '#a86d47'], HAIR = ['#3b2a3f', '#8a4b2a', '#e0a243', '#6d6f8f', '#d95f3b', '#241d33', '#f0e2c0'];
const COATS = ['#3f8f8a', '#f2b632', '#6a58b8', '#d85a7f', '#3f6fb5', '#7fae4a', '#e8703a', '#8d3f66'], LEGS = ['#38406e', '#5b4a72', '#2f5560', '#7a5548'];
export function features(look) {
  const h = (k) => hash(look * 1.37 + k * 17.3);
  return { skin: pick(SKIN, h(1) * 6), hair: pick(HAIR, h(2) * 7), coat: pick(COATS, h(3) * 8), legs: pick(LEGS, h(4) * 4), cut: Math.floor(h(5) * 5), hat: Math.floor(h(6) * 6), wide: 0.92 + h(7) * 0.24, tall: 0.94 + h(8) * 0.13, scarf: h(9) < 0.5 ? pick(COATS, h(10) * 8) : null, glasses: h(11) < 0.3, tash: h(12) < 0.18 };
}
const ROLE = {
  waiter: { coat: '#ffffff', legs: '#2f2a4a', hat: 0, cut: 1, scarf: null, tash: true },
  lady: { coat: '#a05a96', legs: '#c98fa5', hair: '#e9e4f2', cut: 3, hat: 7, skirt: true, glasses: true, tall: 0.86, wide: 1.12, scarf: null },
  gent: { coat: '#8a6a4f', legs: '#5b4a42', hat: 0, tash: true, scarf: LEASH },
  brolly: { coat: '#ffd23f', legs: '#38406e', hat: 0, scarf: null, long: true },
  bride: { coat: '#ffffff', legs: '#fff', cut: 3, hat: 0, gown: true, scarf: null, tash: false },
  groom: { coat: '#2f2a4a', legs: '#2f2a4a', hat: 0, scarf: null, shirt: true, cut: 1 },
  vicar: { coat: '#37304f', legs: '#37304f', hat: 0, cut: 1, skirt: true, collar: true, scarf: null, hair: '#d8d3e6' },
  butcher: { coat: '#ffffff', legs: '#4a5a8a', hat: 8, wide: 1.25, apron: LEASH, tash: true, scarf: null },
  busker: { coat: '#4f8a63', legs: '#7a5548', hat: 3, scarf: '#f2b632' },
  ladder: { coat: '#4a78b8', legs: '#3b5f95', hat: 2, scarf: null, wide: 1.08 },
};
const sockets = new Map();
function dressed(p) {
  const key = p.look + '|' + (p.role || '') + (p.smart ? 's' : '');
  if (!sockets.has(key)) { if (sockets.size > 300) sockets.clear(); sockets.set(key, { ...features(p.look), ...(ROLE[p.role] || {}), ...(p.smart ? { hat: 4 + (p.look % 3), shirt: true } : {}) }); }
  return sockets.get(key);
}

function headwear(g, f, kind) {
  if (kind === 1) { soft(g, [-0.2, -0.02, -0.18, -0.2, 0, -0.27, 0.18, -0.2, 0.2, -0.02], f.scarf || LEASH, 0.03); oval(g, 0, -0.26, 0.06, 0.06, '#fff', 0.024); limb(g, -0.17, -0.05, 0.17, -0.05, 0.07, '#fff', null, 0.02); }
  if (kind === 2) { soft(g, [-0.19, -0.03, -0.17, -0.18, 0.04, -0.23, 0.18, -0.12, 0.19, -0.03], '#6a7ba8', 0.03); limb(g, 0.1, -0.04, 0.28, -0.03, 0.045, '#5a6a94', null, 0.022); }
  if (kind === 3) { oval(g, 0, -0.08, 0.3, 0.07, '#7a5548', 0.03); soft(g, [-0.16, -0.08, -0.15, -0.27, 0, -0.24, 0.15, -0.27, 0.16, -0.08], '#8f6554', 0.03); }
  if (kind === 4) { oval(g, 0, -0.07, 0.24, 0.05, '#3b3560', 0.028); box(g, -0.14, -0.42, 0.28, 0.35, '#3b3560', 0.03); box(g, -0.14, -0.16, 0.28, 0.06, '#c98fa5', 0.012); }
  if (kind === 5 || kind === 6) { oval(g, 0, -0.06, 0.34, 0.075, kind === 5 ? '#ff9ab6' : '#8fd0c4', 0.028); soft(g, [-0.15, -0.07, -0.13, -0.2, 0.13, -0.2, 0.15, -0.07], kind === 5 ? '#ff9ab6' : '#8fd0c4', 0.028); bloom(g, 0.13, -0.13, 0.08, '#fff'); }
  if (kind === 7) { soft(g, [-0.19, -0.05, -0.12, -0.19, 0.12, -0.19, 0.19, -0.05], '#6f3f78', 0.028); bloom(g, 0.1, -0.13, 0.07, '#f2b632'); }
  if (kind === 8) { box(g, -0.16, -0.24, 0.32, 0.2, '#fff', 0.03); oval(g, 0, -0.25, 0.2, 0.08, '#fff', 0.03); }
}
export function drawHead(g, f, { face = 1, mood = 'ok', t = 0, seed = 0, hat = f.hat } = {}) {
  const blink = (t + hash(seed) * 5) % 3.7 < 0.12;
  if (f.cut === 3) oval(g, -face * 0.13, -0.12, 0.09, 0.085, f.hair, 0.028);
  if (f.cut === 2) soft(g, [-0.2, -0.1, 0.2, -0.1, 0.22, 0.2, -0.22, 0.2], f.hair, 0.03);
  oval(g, -face * 0.17, 0.02, 0.04, 0.05, f.skin, 0.024);
  oval(g, 0, 0, 0.175, 0.195, f.skin, 0.032);
  if (f.cut !== 4) soft(g, [-0.2, 0.02, -0.19, -0.19, 0, -0.26, 0.19, -0.19, 0.19, -0.04, face * 0.1, -0.11, -face * 0.1, -0.09, -face * 0.12, 0.05], f.hair, 0.026);
  const ex = face * 0.07;
  if (mood === 'down') { for (const x of [ex - 0.06, ex + 0.06]) { stroke(g, [x - 0.025, -0.025, x + 0.025, 0.025], 0.022); stroke(g, [x - 0.025, 0.025, x + 0.025, -0.025], 0.022); } } else for (const x of [ex - 0.06, ex + 0.06]) { if (blink || mood === 'happy') stroke(g, [x - 0.025, 0.005, x, mood === 'happy' ? -0.02 : 0.01, x + 0.025, 0.005], 0.022); else if (mood === 'gasp') { oval(g, x, 0, 0.034, 0.042, '#fff', 0.016); oval(g, x, 0, 0.012, 0.014, INK, 0); } else oval(g, x, 0, 0.018, 0.025, INK, 0); }
  if (mood === 'cross') { stroke(g, [ex - 0.1, -0.07, ex - 0.03, -0.035], 0.026); stroke(g, [ex + 0.1, -0.07, ex + 0.03, -0.035], 0.026); }
  if (f.glasses) for (const x of [ex - 0.062, ex + 0.062]) { g.beginPath(); g.ellipse(x, 0, 0.05, 0.05, 0, 0, TAU); finish(g, null, 0.018); }
  oval(g, face * 0.13, 0.05, 0.04, 0.034, f.skin, 0.02);
  if (f.tash) soft(g, [ex - 0.09, 0.1, ex, 0.06, ex + 0.09, 0.1, ex + 0.05, 0.12, ex, 0.095, ex - 0.05, 0.12], f.hair, 0.014);
  else if (mood === 'gasp') oval(g, ex, 0.115, 0.03, 0.04, '#7a1f3d', 0.016);
  else if (mood === 'cross') stroke(g, [ex - 0.04, 0.125, ex, 0.11, ex + 0.04, 0.125], 0.02);
  else stroke(g, [ex - 0.045, 0.1, ex, 0.12, ex + 0.045, 0.1], 0.02);
  if (hat) headwear(g, f, hat);
}

// p: somebody from sim.mjs, standing at 0, 0. o.now is the world's clock, o.reach where the leash pulls.
export function drawPerson(g, p, o) {
  const f = dressed(p), t = o.now, down = p.state === 'down', cross = p.cross > t, gasp = p.gasp > t, happy = p.fond > t || o.mood === 'happy', face = p.face || 1;
  const mood = down ? 'down' : cross ? 'cross' : gasp || o.mood === 'gasp' ? 'gasp' : happy ? 'happy' : 'ok', ph = p.walk * 4.4, v = Math.sqrt(p.vx * p.vx + p.vy * p.vy), go = Math.min(1, v / 1.1), bob = Math.abs(Math.sin(ph)) * 0.035 * go;
  const spin = p.state === 'twirl' ? Math.cos(t * 13) : 1, turn = down ? (p.slide ? -face : p.side || face) * 1.42 : (p.lean || 0) * -0.62;
  g.save();
  if (down) g.translate(0, -0.12);
  g.rotate(turn);
  g.scale(f.wide * f.tall * (Math.abs(spin) < 0.18 ? 0.18 * Math.sign(spin || 1) : spin), f.tall);
  const sit = p.role === 'diner', hip = sit ? -0.42 : -0.64;
  // legs
  if (!f.gown) for (const k of [0, 1]) {
    const x = (k ? 1 : -1) * 0.09, sw = Math.sin(ph + k * Math.PI), kick = down ? Math.sin(t * 9 + k * 2) * 0.1 : 0, brace = (p.lean || 0) * 0.3;
    const fx = x + sw * 0.22 * go + kick - brace, fy = -0.05 - Math.max(0, Math.cos(ph + k * Math.PI)) * 0.1 * go;
    limb(g, x, hip, fx, fy, 0.105, f.legs);
    oval(g, fx + face * 0.05, fy + 0.02, 0.1, 0.05, INK, 0.01);
  }
  g.translate(0, -bob + (sit ? 0.22 : 0));
  const wide = f.gown ? 0.42 : f.skirt ? 0.33 : 0.24, hem = f.gown ? 0 : f.skirt || f.long ? -0.34 : -0.52, sway = Math.sin(ph) * 0.03 * go;
  const arm = (side, hx, hy, bend = 0.1) => { const sx = side * 0.19, sy = -1.13; limb(g, sx, sy, hx, hy, 0.1, f.coat, [(sx + hx) / 2 - bend * 0.4, (sy + hy) / 2 + bend]); oval(g, hx, hy, 0.055, 0.055, f.skin, 0.024); };
  const role = p.role, idle = Math.sin(t * 1.8 + p.look) * 0.015;
  // the arm behind
  if (down) arm(-face, -face * 0.42, -1.35); else if (gasp || happy) arm(-face, -face * 0.36, -1.42 + idle, 0); else if (cross) arm(-face, -face * 0.3, -0.95); else if (o.reach) arm(-face, face * 0.2, -0.93); else arm(-face, -face * (0.24 + 0.05 * go) - Math.sin(ph) * 0.12 * go, -0.72);
  if (f.gown) soft(g, [-0.17, -1.2, 0.17, -1.2, 0.2, -0.8, 0.52 + sway, 0.02, -0.52 + sway, 0.02, -0.2, -0.8], f.coat, 0.034);
  else soft(g, [-0.2, -1.22, 0.2, -1.22, 0.26, -0.9, wide + 0.06 + sway, hem + 0.06, -wide - 0.06 + sway, hem + 0.06, -0.26, -0.9], f.coat, 0.034);
  if (f.shirt) { poly(g, [-0.08, -1.2, 0.08, -1.2, 0, -0.88], '#fff', 0.018); poly(g, [-0.05, -1.17, 0.05, -1.17, 0.05, -1.11, -0.05, -1.11], role === 'groom' ? LEASH : INK, 0.012); }
  if (role === 'waiter') { soft(g, [-0.2, -1.2, -0.06, -1.2, 0, -0.95, 0.06, -1.2, 0.2, -1.2, 0.24, -0.72, -0.24, -0.72], '#2f2a4a', 0.024); box(g, -0.2, -0.75, 0.4, 0.42, '#fff', 0.026); }
  if (f.apron) { box(g, -0.21, -1.02, 0.42, 0.6, '#fff', 0.026); for (const x of [-0.13, 0, 0.13]) stroke(g, [x, -1, x, -0.45], 0.05, f.apron); }
  if (role === 'ladder') { for (const x of [-0.11, 0.11]) limb(g, x, -1.2, x, -0.95, 0.05, '#f2b632', null, 0.014); box(g, -0.16, -0.98, 0.32, 0.3, '#5f8fd0', 0.022); }
  if (f.collar) box(g, -0.07, -1.24, 0.14, 0.07, '#fff', 0.018);
  if (role === 'lady') { limb(g, -face * 0.2, -0.95, -face * 0.3, -0.62, 0.03, '#6f3f78', null, 0.01); soft(g, [-face * 0.42, -0.62, -face * 0.2, -0.62, -face * 0.18, -0.42, -face * 0.44, -0.42], '#f2b632', 0.026); }
  if (!f.gown && role !== 'waiter' && !f.apron && role !== 'ladder' && !f.shirt) for (const y of [-1, -0.84, -0.68]) oval(g, face * 0.05, y, 0.02, 0.02, INK, 0);
  at(g, face * 0.02, -1.42, () => drawHead(g, f, { face, mood, t, seed: p.look, hat: p.hat === undefined ? f.hat : 0 }), down ? 0.2 : Math.sin(t * 1.3 + p.look) * 0.03);
  if (f.scarf) { limb(g, -0.13, -1.22, 0.13, -1.22, 0.1, f.scarf, null, 0.024); limb(g, -face * 0.12, -1.2, -face * (0.2 + 0.22 * go), -0.98 + idle, 0.08, f.scarf, null, 0.024); }
  if (p.hat) at(g, 0, -1.63, () => drawItem(g, 'hat'), 0, 0.95);
  if (role === 'bride') { if (!p.bare) soft(g, [-0.2, -1.52, 0, -1.72, 0.2, -1.52, -face * 0.42, -0.6, -face * 0.12, -0.72], 'rgba(255,255,255,.55)', 0.02); for (let i = -2; i < 3; i++) bloom(g, i * 0.07, -1.6 + Math.abs(i) * 0.025, 0.045, i % 2 ? '#ff9ab6' : '#fff'); }
  // the arm in front, and what it's doing
  if (down) arm(face, face * 0.45, -1.2);
  else if (role === 'waiter') { const w = p.tray !== false; arm(face, face * 0.42, w ? -1.22 : -0.8); if (w && !cross) at(g, face * 0.44, -1.3, () => { oval(g, 0, 0, 0.27, 0.06, '#b9c2dc', 0.026); for (const [x, h] of [[-0.14, 0.13], [0.02, 0.22], [0.16, 0.11]]) box(g, x - 0.05, -h - 0.03, 0.1, h, ['#ffb14a', '#8fd0c4', '#ff8fa8'][Math.round(x * 7 + 1)] || '#fff', 0.02); }, Math.sin(t * 5) * 0.06 + sway); } else if (role === 'brolly') { arm(face, face * 0.16, -1.05); at(g, face * 0.16, -1.0, () => { limb(g, 0, 0.12, 0, -1, 0.03, INK, null, 0); g.beginPath(); g.moveTo(-0.82, -0.86); g.bezierCurveTo(-0.7, -1.62, 0.7, -1.62, 0.82, -0.86); for (let i = 0; i < 4; i++) { const x = 0.82 - (i + 1) * 0.41; g.quadraticCurveTo(x + 0.205, -1.04, x, -0.86); } g.closePath(); finish(g, '#5b4aa8', 0.036); for (const x of [-0.41, 0, 0.41]) { g.beginPath(); g.moveTo(0, -1.42); g.quadraticCurveTo(x * 0.9, -1.25, x, -0.88); finish(g, null, 0.024); } limb(g, 0, -1.42, 0, -1.54, 0.03, INK, null, 0); }, Math.sin(t * 2.1) * 0.05); } else if (role === 'busker') { const q = 0.2 + Math.sin(t * 5) * 0.09; arm(-1, -q - 0.1, -0.88); arm(1, q + 0.1, -0.88); for (let i = 0; i < 5; i++) box(g, -q + (i * q * 2) / 5, -1.06, (q * 2) / 5, 0.36, i % 2 ? '#ffd23f' : '#fff', 0.018); box(g, -q - 0.13, -1.1, 0.14, 0.42, LEASH, 0.028); box(g, q - 0.01, -1.1, 0.14, 0.42, LEASH, 0.028); } else if (role === 'photographer') { arm(face, face * 0.28, -1.3); box(g, face * 0.3 - 0.12, -1.45, 0.24, 0.18, INK, 0.02); oval(g, face * 0.42, -1.36, 0.06, 0.07, '#8fd0f0', 0.024); } else if (role === 'bride' && p.bouquet) { arm(face, face * 0.24, -0.95); at(g, face * 0.26, -1.02, () => drawItem(g, 'bouquet'), 0, 0.85); } else if (cross) arm(face, face * 0.3 + Math.sin(t * 17) * 0.05, -1.52 + Math.cos(t * 17) * 0.05, 0);
  else if (o.wave) arm(face, face * 0.34 + Math.sin(t * 9) * 0.1, -1.62, 0); else if (o.reach) arm(face, face * 0.34, -0.98); else if (gasp || happy) arm(face, face * 0.36, -1.42 - idle, 0); else arm(face, face * (0.24 + 0.05 * go) + Math.sin(ph) * 0.12 * go, -0.72);
  g.restore();
}
// The long ladder lies across his shoulder, pointing wherever m.a says.
export function drawLadder(g, m) {
  const c = Math.cos(m.a) * m.len * 0.5, s = Math.sin(m.a) * m.len * 0.5 * YK, z = -1.3 * ZK, n = 13, off = Math.abs(Math.cos(m.a)) * 0.2 + 0.04, ox = Math.abs(Math.sin(m.a)) * 0.2;
  for (const k of [-1, 1]) limb(g, -c + ox * k, -s + z + off * k * 0.5, c + ox * k, s + z + off * k * 0.5, 0.06, '#ffcf5a');
  for (let i = 0; i < n; i++) { const q = ((i + 0.5) / n) * 2 - 1; stroke(g, [c * q - ox, s * q + z - off * 0.5, c * q + ox, s * q + z + off * 0.5], 0.04, '#d9843b'); }
}
