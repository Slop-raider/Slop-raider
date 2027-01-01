// Paints the street and everyone in it, nearest last.
import { INK, LEASH, TAU, YK, ZK, at, box, clamp, finish, hash, heart, limb, oval, poly, soft, star, stroke, words } from './pen.mjs';
import { bloom, drawItem, drawPigeon, drawThing, sausage } from './things.mjs';
import { drawDog } from './dog.mjs';
import { drawLadder, drawPerson } from './folk.mjs';
import { FARKERB, GOAL, KERB, RAIL } from './street.mjs';
import { NODES } from './sim.mjs';

const WALLS = [['#6fb0b0', '#f3dcb8'], ['#f0c98c', '#c8574f'], ['#8fa3dc', '#fff3dc'], ['#e39aa8', '#4f6fa8'], ['#b7a4dd', '#f7d36b'], ['#e9e3f4', '#3f8f8a']];

// ---------- where the camera is ----------
export function viewFor(W, H, x, zoom = 1) {
  const S = Math.min(W / 8.6, H / 9.4) * zoom, tall = H / S;
  return { W, H, S, x, v: 2.2 - Math.max(0, tall - 9.4) * 0.16 };
}
export const toScreen = (v, x, y, z = 0) => [(x - v.x) * v.S + v.W / 2, (y * YK - z * ZK - v.v) * v.S + v.H / 2];

// ---------- little flying things ----------
export class Bits {
  list = [];
  add(kind, x, y, z, n = 1, spread = 1, up = 3) {
    for (let i = 0; i < n && this.list.length < 260; i++) { const a = Math.random() * TAU, q = Math.random() * spread; this.list.push({ kind, x, y, z, vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.7, vz: up * (0.5 + Math.random() * 0.8), life: 0, last: 1 + Math.random() * 0.6, spin: Math.random() * 9 - 4, seed: Math.random() * 99 }); }
  }
  say(text, x, y, z, big = false) { this.list.push({ kind: 'say', text, x, y, z, vx: 0, vy: 0, vz: 0.55, life: 0, last: big ? 1.5 : 1.1, spin: 0, seed: 0, big }); }
  step(dt) {
    for (const b of this.list) {
      b.life += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (['say', 'heart', 'note', 'zed', 'star'].includes(b.kind)) { b.vz *= 1 - dt; continue; }
      b.vz -= (b.kind === 'feather' || b.kind === 'cloth' ? 2.5 : 10) * dt;
      if (b.kind === 'feather') b.vx *= 1 - dt * 2;
      if (b.z < 0.02) { b.z = 0.02; b.vz *= -0.3; b.vx *= 0.6; b.vy *= 0.6; b.spin *= 0.5; }
    }
    this.list = this.list.filter((b) => b.life < b.last);
  }
  // What the simulation just reported, as mess.
  react(e, w) {
    const { x, y } = e, dog = w.dog;
    if (e.type === 'crash') { this.add('plate', x, y, 0.8, 6, 2.6, 4); this.add('crumb', x, y, 0.8, 10, 2.4, 4); this.add('star', x, y, 0.9, 3, 1.4, 1.4); }
    if (e.type === 'splash') this.add('drop', x, y, 0.15, e.big ? 30 : 9, e.big ? 3.2 : 2, e.big ? 4.6 : 3);
    if (e.type === 'shake') this.add('drop', x, y, 0.8, 34, 4, 3);
    if (e.type === 'flutter') this.add('feather', x, y, 0.4, e.dog ? 9 : 4, 1.6, 2.4);
    if (e.type === 'soil') this.add('soil', x - Math.cos(dog.h) * 0.4, y, 0.3, 6, 1.7, 4);
    if (e.type === 'munch') { this.add('crumb', x + Math.cos(dog.h) * 0.8, y, 0.9, 12, 1.6, 2.4); this.say(['munch', 'gulp', 'chomp'][Math.floor(Math.random() * 3)], x, y, 1.9); }
    if (e.type === 'friend') { this.add('heart', x, y, 1.3, 6, 0.7, 1.2); this.say('oh, hello you!', x, y, 2); }
    if (e.type === 'praise') { this.say('Good boy!', w.me.x, w.me.y, 2, true); this.add('heart', x, y, 1.4, 5, 0.6, 1.3); }
    if (e.type === 'fall') { this.add('star', x, y, 0.6, 4, 1.2, 1.4); this.say(['oof', 'I say!', 'whoops', 'my shins!'][Math.floor(Math.random() * 4)], x, y, 1.5); }
    if (e.type === 'twirl') { this.add('star', x, y, 1.5, 4, 1, 1); this.say('wheee!', x, y, 2.1); }
    if (e.type === 'whack') { this.add('star', x, y, 1.3, 6, 1.8, 2); this.say('DONK', x, y, 2, true); }
    if (e.type === 'bonk') { this.add('star', x, y, 1.3, 6, 1.6, 2); this.say('bonk', x, y, 2, true); }
    if (e.type === 'slide') this.say('aaaaaa', x, y, 1.2, true);
    if (e.type === 'howl') this.add('note', x, y, 1.6, 7, 0.9, 1.5);
    if (e.type === 'sat') { this.say(e.asleep ? 'zzz' : 'no.', x, y, 1.8, true); this.add('dust', x, y, 0.1, 6, 1.4, 1); }
    if (e.type === 'scared') this.say('!!', x, y, 1.9, true);
    if (e.type === 'tied') { this.say('tied the knot!', x, y, 2.4, true); this.add('heart', x, y, 1.4, 16, 1.6, 2.4); this.add('petal', x, y, 2, 30, 2, 2); }
    if (e.type === 'trick') this.say('ta-daa!', x, y, 1.9, true);
    if (e.type === 'bark') this.say('WOOF', x, y, 1.9, true);
    if (e.type === 'knock') this.say('knock knock', x, y, 1.9);
    if (e.type === 'hatoff' && !e.taken) this.add('hat', x, y, 1.5, 1, 1.5, 4);
    if (e.type === 'scrape') this.add('dust', x, y, 0.05, 2, 0.6, 0.7);
    if (e.type === 'leg') this.add('drop', x, y, 0.4, 5, 0.6, 1);
    if (e.type === 'home') this.add('petal', x, y, 2, 40, 3, 3);
  }
}
function drawBit(g, b) {
  const k = 1 - b.life / b.last, turn = b.spin * b.life;
  if (b.kind === 'say') { const s = (b.big ? 0.36 : 0.26) * Math.min(1, b.life * 9 + 0.3); g.globalAlpha = Math.min(1, k * 3); words(g, b.text, 0.025, 0.025, s, INK); for (const [x, y] of [[-0.02, 0], [0.02, 0], [0, -0.02], [0, 0.02]]) words(g, b.text, x, y, s, INK); words(g, b.text, 0, 0, s, '#fff'); g.globalAlpha = 1; return; }
  if (b.kind === 'plate') oval(g, 0, 0, 0.1, 0.035 + 0.06 * Math.abs(Math.sin(turn)), '#fff', 0.018, turn);
  if (b.kind === 'crumb') box(g, -0.025, -0.025, 0.05, 0.05, '#e2a24c', 0.01);
  if (b.kind === 'drop') oval(g, 0, 0, 0.032, 0.05, '#7ed3ef', 0.012);
  if (b.kind === 'feather') soft(g, [-0.07, 0, 0, -0.03, 0.08, 0, 0, 0.03], '#dfe4f5', 0.012, turn);
  if (b.kind === 'soil') oval(g, 0, 0, 0.05, 0.04, '#6b4a3a', 0.012);
  if (b.kind === 'dust') { g.globalAlpha = k * 0.6; oval(g, 0, 0, 0.1 * (1.6 - k), 0.07 * (1.6 - k), '#fff', 0); g.globalAlpha = 1; }
  if (b.kind === 'petal') oval(g, 0, 0, 0.05, 0.03, ['#ff9ab6', '#fff', '#ffd23f'][Math.floor(b.seed) % 3], 0.01, turn);
  if (b.kind === 'heart') heart(g, Math.sin(b.life * 5 + b.seed) * 0.06, 0, 0.09 * Math.min(1, k * 3));
  if (b.kind === 'star') star(g, 0, 0, 0.1 * Math.min(1, k * 3), '#ffd23f', 5, turn);
  if (b.kind === 'note') { oval(g, 0, 0, 0.06, 0.045, INK, 0, -0.3); stroke(g, [0.05, -0.01, 0.05, -0.22, 0.14, -0.17], 0.028); }
  if (b.kind === 'hat') at(g, 0, 0, () => drawItem(g, 'hat'), turn);
}

// ---------- a picture for each habit ----------
export function drawIcon(g, k, t = 0) {
  const small = (kind, s = 0.8) => at(g, 0, 0, () => drawItem(g, kind, t), 0, s);
  if (k === 'pigeon') at(g, 0, 0.17, () => drawPigeon(g, { face: 1, t: 0 }), 0, 1.15);
  else if (k === 'sausage') sausage(g, 0, 0, -0.4, 1.5);
  else if (k === 'lady') heart(g, 0, 0, 0.16);
  else if (k === 'puddle') { soft(g, [0, -0.24, 0.1, -0.04, 0.13, 0.1, 0, 0.2, -0.13, 0.1, -0.1, -0.04], '#7ed3ef', 0.03); } else if (k === 'umbrella') { g.beginPath(); g.moveTo(-0.22, 0); g.bezierCurveTo(-0.18, -0.27, 0.18, -0.27, 0.22, 0); g.quadraticCurveTo(0.11, -0.06, 0, 0); g.quadraticCurveTo(-0.11, -0.06, -0.22, 0); g.closePath(); finish(g, '#5b4aa8', 0.03); stroke(g, [0, 0, 0, 0.18, 0.06, 0.2], 0.03); } else if (k === 'post') at(g, 0, 0.23, () => drawThing(g, { kind: 'post' }), 0, 0.14);
  else if (k === 'cafe') small('baguette', 0.75); else if (k === 'hat') small('hat', 0.9); else if (k === 'flower') bloom(g, 0, 0, 0.17, '#ff9ab6');
  else if (k === 'door') { box(g, -0.12, -0.21, 0.24, 0.42, LEASH, 0.03); oval(g, 0.06, 0.02, 0.025, 0.025, '#ffd23f', 0.01); } else if (k === 'wedding') small('cake', 0.95);
  else if (k === 'ladder') { for (const x of [-0.09, 0.09]) limb(g, x, 0.22, x, -0.22, 0.03, '#ffcf5a', null, 0.02); for (const y of [-0.12, 0, 0.12]) stroke(g, [-0.08, y, 0.08, y], 0.03); } else if (k === 'sing') { oval(g, -0.05, 0.12, 0.08, 0.06, INK, 0, -0.3); stroke(g, [0.02, 0.1, 0.02, -0.2, 0.14, -0.12], 0.036); } else if (k === 'heel') star(g, 0, 0, 0.19, '#ffd23f'); else if (k === 'day') { box(g, -0.17, -0.15, 0.34, 0.33, '#fff', 0.03); box(g, -0.17, -0.15, 0.34, 0.1, LEASH, 0.024); } else if (k === 'loose') { limb(g, -0.18, 0.1, 0.18, -0.1, 0.05, LEASH, [0, 0.2]); } else rock(g, 1);
}
function rock(g, full) {
  const p = [-0.2, 0.14, -0.17, -0.06, -0.04, -0.17, 0.12, -0.13, 0.21, 0.02, 0.19, 0.14];
  poly(g, p, '#fff', 0); g.save(); g.clip(); box(g, -0.3, 0.16 - 0.36 * full, 0.6, 0.4, '#8f8bb0', 0); g.restore(); poly(g, p, null, 0.032);
}

// ---------- the backdrop ----------
function windowPane(g, x, y, w, h, shut, seed) {
  box(g, x - w / 2 - 0.05, y - 0.05, w + 0.1, h + 0.12, '#fffaf0', 0.026);
  box(g, x - w / 2, y, w, h, hash(seed) < 0.3 ? '#ffe08a' : '#4a5a92', 0.02); poly(g, [x - w / 2 + 0.05, y + h * 0.6, x - w / 2 + 0.05, y + 0.06, x + w * 0.1, y + 0.06], 'rgba(255,255,255,.28)', 0);
  stroke(g, [x, y, x, y + h], 0.03, '#fffaf0'); stroke(g, [x - w / 2, y + h * 0.42, x + w / 2, y + h * 0.42], 0.03, '#fffaf0');
  for (const k of [-1, 1]) { box(g, k < 0 ? x - w / 2 - 0.33 : x + w / 2 + 0.06, y - 0.03, 0.27, h + 0.08, shut, 0.024); }
  if (hash(seed + 3) < 0.45) { for (let i = 0; i < 5; i++) bloom(g, x - w / 2 + 0.06 + (i * (w - 0.1)) / 4, y + h + 0.02, 0.07, i % 2 ? '#ff6f91' : '#fff'); box(g, x - w / 2 - 0.08, y + h + 0.06, w + 0.16, 0.13, '#c8674a', 0.024); }
}
function front(g, h, now) {
  const top = -h.tall * ZK, w = h.w, [wall, shut] = WALLS[(h.kind === 'cafe' ? 1 : h.kind === 'butcher' ? 5 : h.tone || 0) % 6], s = h.seed || 0;
  if (h.kind === 'wall') { box(g, 0, -1.6, w, 1.6, '#b6b0d3', 0.03); return; }
  if (h.kind === 'church') {
    box(g, 0, -3.5, w, 3.5, '#dcd6ee', 0.036); poly(g, [-0.15, -3.45, w / 2, -5.2, w + 0.15, -3.45], '#7d6fb0', 0.036);
    box(g, w / 2 - 1.15, top - 0.6, 2.3, -top + 0.6, '#ebe6f7', 0.036); poly(g, [w / 2 - 1.35, top - 0.55, w / 2, top - 2.5, w / 2 + 1.35, top - 0.55], '#7d6fb0', 0.036); stroke(g, [w / 2, top - 2.5, w / 2, top - 3], 0.06); stroke(g, [w / 2 - 0.17, top - 2.82, w / 2 + 0.17, top - 2.82], 0.06);
    oval(g, w / 2, top + 0.4, 0.44, 0.44, '#fffaf0', 0.034); stroke(g, [w / 2, top + 0.12, w / 2, top + 0.4, w / 2 + 0.2, top + 0.5], 0.04);
    for (const [x, c] of [[1.3, '#6fb0b0'], [3, '#e39aa8'], [w - 3, '#f0c98c'], [w - 1.3, '#8fa3dc']]) { g.beginPath(); g.moveTo(x - 0.36, -0.9); g.lineTo(x - 0.36, -2.1); g.quadraticCurveTo(x - 0.34, -2.6, x, -2.85); g.quadraticCurveTo(x + 0.34, -2.6, x + 0.36, -2.1); g.lineTo(x + 0.36, -0.9); g.closePath(); finish(g, c, 0.034); stroke(g, [x, -0.9, x, -2.8], 0.03); stroke(g, [x - 0.36, -1.7, x + 0.36, -1.7], 0.03); }
    g.beginPath(); g.moveTo(w / 2 - 0.75, 0); g.lineTo(w / 2 - 0.75, -1.6); g.quadraticCurveTo(w / 2 - 0.7, -2.3, w / 2, -2.6); g.quadraticCurveTo(w / 2 + 0.7, -2.3, w / 2 + 0.75, -1.6); g.lineTo(w / 2 + 0.75, 0); g.closePath(); finish(g, '#5a3f6a', 0.036); box(g, w / 2 - 0.5, -1.75, 1, 1.75, '#ffd98a', 0.02);
    for (let i = 0; i < 9; i++) { const x = 0.6 + (i * (w - 1.2)) / 8; poly(g, [x - 0.13, -3.2 + Math.sin(i * 1.3) * 0.1, x + 0.13, -3.2 + Math.sin(i * 1.3) * 0.1, x, -2.93 + Math.sin(i * 1.3) * 0.1], i % 2 ? LEASH : '#ffd23f', 0.02); }
    return;
  }
  // roof, chimney, wall
  box(g, w * (0.2 + 0.5 * hash(s)), top - 1.25, 0.5, 0.9, '#c8674a', 0.034);
  poly(g, [-0.1, top, 0.35, top - 0.85, w - 0.35, top - 0.85, w + 0.1, top], hash(s + 1) < 0.5 ? '#c8574f' : '#6e6aa6', 0.036);
  box(g, 0, top, w, -top, wall, 0.036); box(g, -0.06, top - 0.02, w + 0.12, 0.16, '#fffaf0', 0.026); box(g, 0, -0.42, w, 0.42, 'rgba(42,33,70,.16)', 0);
  const n = Math.max(1, Math.floor(w / 1.7)), shop = h.kind === 'cafe' || h.kind === 'butcher';
  for (let i = 0; i < n; i++) { const x = (w * (i + 0.5)) / n; windowPane(g, x, top + 0.5, 0.62, 0.95, shut, s + i); if (!shop && -top > 4.4) windowPane(g, x, top + 2, 0.62, 0.9, shut, s + i + 9); }
  if (shop) {
    box(g, 0.4, -1.95, w - 2, 1.5, '#4a5a92', 0.036); poly(g, [0.55, -0.7, 0.55, -1.8, 1.6, -1.8], 'rgba(255,255,255,.2)', 0); box(g, w - 1.3, -1.95, 0.85, 1.95, shut, 0.034); box(g, w - 1.17, -1.8, 0.59, 0.9, '#ffe08a', 0.024);
    if (h.kind === 'cafe') { for (let i = 0; i < 10; i++) { const x = 0.15 + (i * (w - 0.3)) / 10, q = (w - 0.3) / 10; poly(g, [x, -2.45, x + q, -2.45, x + q, -1.95, x + q / 2, -1.83, x, -1.95], i % 2 ? '#fffaf0' : '#3f8f8a', 0.026); } words(g, h.name, w / 2, -2.68, 0.34, INK); } else words(g, 'P. ORK & SONS', w / 2, -2.25, 0.36, INK);
  } else {
    const x = w * h.door, open = h.ajar > 0;
    poly(g, [x - 0.62, 0.12, x + 0.62, 0.12, x + 0.5, 0, x - 0.5, 0], '#fffaf0', 0.026); box(g, x - 0.5, -1.85, 1, 1.85, '#fffaf0', 0.034); box(g, x - 0.4, -1.75, 0.8, 1.75, open ? '#ffd98a' : shut, 0.03);
    if (open) { poly(g, [x - 0.4, -1.75, x - 0.72, -1.62, x - 0.72, 0.1, x - 0.4, 0], shut, 0.03); box(g, x - 0.1, -1.1, 0.3, 0.3, '#e39aa8', 0.02); } else { box(g, x - 0.24, -1.55, 0.48, 0.5, 'rgba(255,255,255,.35)', 0.018); oval(g, x + 0.27, -0.85, 0.04, 0.04, '#ffd23f', 0.016); }
    words(g, String(1 + (Math.floor(s) % 98)), x + 0.72, -1.45, 0.2, INK);
  }
}
function ground(g, v, w) {
  const half = v.W / v.S / 2, x0 = v.x - half - 0.2, x1 = v.x + half + 0.2, W = x1 - x0, band = (y0, y1, c) => { g.fillStyle = c; g.fillRect(x0, y0 * YK, W, (y1 - y0) * YK); };
  band(0, KERB, '#d3cbe8'); band(KERB, FARKERB, '#aaa3cd'); band(FARKERB, RAIL + 0.1, '#d3cbe8');
  const bottom = v.v + v.H / v.S / 2 + 0.3;
  g.fillStyle = '#8fc79a'; g.fillRect(x0, RAIL * YK + 0.07, W, Math.max(0, bottom - RAIL * YK));
  g.beginPath(); // slabs and cobbles
  for (let x = Math.floor(x0 / 1.4) * 1.4; x < x1; x += 1.4) { g.moveTo(x, 0); g.lineTo(x, KERB * YK); g.moveTo(x + 0.7, FARKERB * YK); g.lineTo(x + 0.7, RAIL * YK); }
  for (const y of [1.1, 2.2, 8.4]) { g.moveTo(x0, y * YK); g.lineTo(x1, y * YK); }
  g.strokeStyle = 'rgba(42,33,70,.1)'; g.lineWidth = 0.022; g.stroke();
  g.beginPath();
  for (let c = Math.floor(x0 / 0.62); c * 0.62 < x1; c++) for (let r = 0; r < 7; r++) { if (hash(c * 13 + r) < 0.42) continue; const x = c * 0.62 + (r % 2) * 0.31, y = (KERB + 0.32 + r * 0.56) * YK; g.moveTo(x - 0.2, y); g.quadraticCurveTo(x, y - 0.13, x + 0.2, y); }
  g.strokeStyle = 'rgba(42,33,70,.17)'; g.lineWidth = 0.03; g.stroke();
  for (const y of [KERB, FARKERB]) { g.fillStyle = '#f4effc'; g.fillRect(x0, y * YK - 0.06, W, 0.12); g.fillStyle = 'rgba(42,33,70,.35)'; g.fillRect(x0, y * YK + (y === KERB ? 0.06 : -0.09), W, 0.035); }
  for (const z of w.zones) {
    if (Math.abs(z.x - v.x) > half + 2) continue;
    const y = z.y * YK;
    if (z.kind === 'puddle') { soft(g, [z.x - z.r, y, z.x - z.r * 0.5, y - z.r * 0.5, z.x + z.r * 0.6, y - z.r * 0.42, z.x + z.r * 1.05, y + 0.05, z.x + z.r * 0.4, y + z.r * 0.5, z.x - z.r * 0.6, y + z.r * 0.42], '#7cc4e8', 0.03, '#5a86c0'); oval(g, z.x - z.r * 0.25, y - z.r * 0.12, z.r * 0.3, 0.05, '#d8f3ff', 0); }
    if (z.kind === 'hole') { oval(g, z.x, y, z.r, z.r * YK, '#4a3a55', 0.04); oval(g, z.x, y + 0.13, z.r * 0.78, z.r * 0.42, '#2d2340', 0); }
    if (z.kind === 'carpet') poly(g, [z.x - 0.6, 0.1, z.x + 0.6, 0.1, z.x + 0.75, 3.1 * YK, z.x - 0.75, 3.1 * YK], '#e0496a', 0.03);
    if (z.kind === 'bed') { oval(g, z.x, y, z.r * 1.15, z.r * 0.66, '#7a5548', 0.036); for (let i = 0; i < 15; i++) { if (hash(z.x + i) < z.dug) { oval(g, z.x + (hash(i) - 0.5) * 1.8, y + (hash(i + 5) - 0.5) * 0.75, 0.13, 0.07, '#543a35', 0); continue; } const fx = z.x + (hash(i) - 0.5) * 1.8, fy = y + (hash(i + 5) - 0.5) * 0.75; stroke(g, [fx, fy, fx, fy - 0.2], 0.03, '#4f9a72'); bloom(g, fx, fy - 0.24, 0.09, ['#ff6f91', '#fff', '#b48ae0', '#ffd23f'][i % 4]); } }
  }
}
function park(g, v) { // railings, then grass and a few trees between you and nothing
  const half = v.W / v.S / 2, x0 = v.x - half - 0.5, x1 = v.x + half + 0.5, y = RAIL * YK + 0.1;
  for (const z of [0.62, 0.2]) stroke(g, [x0, y - z, x1, y - z], 0.055, '#33557a');
  g.beginPath(); for (let x = Math.floor(x0 / 0.3) * 0.3; x < x1; x += 0.3) { g.moveTo(x, y); g.lineTo(x, y - 0.78); } g.strokeStyle = '#33557a'; g.lineWidth = 0.045; g.stroke();
  const bottom = v.v + v.H / v.S / 2;
  if (bottom < y + 0.4) return;
  g.beginPath(); for (let c = Math.floor(x0 / 0.5); c * 0.5 < x1; c++) for (let r = 0; r < 12; r++) { if (hash(c * 7 + r * 3) < 0.7) continue; const x = c * 0.5 + hash(c + r) * 0.4, yy = y + 0.35 + r * 0.42; g.moveTo(x - 0.06, yy); g.lineTo(x - 0.02, yy - 0.12); g.moveTo(x + 0.02, yy); g.lineTo(x + 0.08, yy - 0.1); }
  g.strokeStyle = '#5fa87a'; g.lineWidth = 0.035; g.lineCap = 'round'; g.stroke();
  for (let c = Math.floor(x0 / 3.1) - 1; c * 3.1 < x1 + 1.5; c++) { const x = c * 3.1 + hash(c) * 1.6, yy = y + 1.9 + hash(c + 4) * 1.3, r = 0.55 + hash(c + 8) * 0.25; oval(g, x + 0.2, yy + 0.05, r * 1.2, 0.2, 'rgba(42,33,70,.2)', 0); soft(g, [x - r, yy, x - r * 1.15, yy - r * 0.8, x - r * 0.4, yy - r * 1.6, x + r * 0.5, yy - r * 1.5, x + r * 1.15, yy - r * 0.7, x + r, yy], '#5fae83', 0.036); for (let i = 0; i < 4; i++) oval(g, x - r * 0.6 + hash(c * 3 + i) * r * 1.3, yy - r * (0.3 + hash(c + i * 5) * 0.9), 0.06, 0.05, '#ff8f6a', 0.014); }
}
function gate(g, x, name, now) { // where strangers wait
  for (const k of [-0.75, 0.75]) { box(g, x + k - 0.13, -1.25, 0.26, 1.3, '#f3dcb8', 0.034); oval(g, x + k, -1.34, 0.17, 0.15, '#fffaf0', 0.03); }
  g.beginPath(); g.moveTo(x - 0.75, -1.4); g.quadraticCurveTo(x, -2.35, x + 0.75, -1.4); finish(g, null, 0.13); g.strokeStyle = '#5fae83'; g.lineWidth = 0.09; g.stroke();
  for (let i = 0; i < 7; i++) { const a = i / 6, bx = x - 0.75 + 1.5 * a; bloom(g, bx, -1.42 - Math.sin(a * Math.PI) * 0.45, 0.085, i % 2 ? '#fff' : '#ff6f91'); }
  at(g, x - 0.62, 0.02, () => { for (let i = 0; i < 4; i++) box(g, i * 0.13, -0.85, 0.09, 0.85, '#fffaf0', 0.022); limb(g, 0, -0.62, 0.48, -0.62, 0.06, '#fffaf0', null, 0.02); }, 0, 0.55 + Math.sin(now) * 0.03, 1);
}

// ---------- the leash ----------
function ropePoints(w) {
  const h = w.holder, tight = (w.shownTight = (w.shownTight ?? 0) + ((w.T > 20 ? 1 : 0) - (w.shownTight ?? 0)) * 0.18), z0 = w.dog.pose === 'sleep' || w.dog.pose === 'roll' ? 0.3 : 0.72, z1 = !h ? 0.03 : h.state === 'ok' ? 1.05 : 0.2, last = NODES - 1, over = Math.sin(w.dog.h) < -0.3 ? 1 : 0; // facing away, it runs up over his back
  return w.rope.map((p, i) => { const line = z0 + ((z1 - z0) * i) / last, sag = z0 * Math.max(0, 1 - i / 4) ** 1.4 + z1 * Math.max(0, 1 - (last - i) / 5) ** 1.4 + 0.03; const lie = over && i < 5 ? (1 - i / 5) * 0.3 : 0; return { x: p.x, y: p.y * YK - (sag + (line - sag) * tight + lie) * ZK, d: over && i < 6 ? Math.max(p.y, w.dog.y + 0.06) : p.y, gy: p.y * YK }; });
}

export function drawWorld(g, w, v, bits = null, { bubbles = true } = {}) {
  const t = w.t, half = v.W / v.S / 2, seen = (x, m = 1.6) => Math.abs(x - v.x) < half + m, d = w.dog;
  g.save();
  const sky = g.createLinearGradient(0, 0, 0, v.H * 0.5);
  sky.addColorStop(0, '#8fd4e8'); sky.addColorStop(1, '#ffeccb');
  g.fillStyle = sky; g.fillRect(0, 0, v.W, v.H);
  g.translate(v.W / 2, v.H / 2); g.scale(v.S, v.S); g.translate(-v.x, -v.v);
  // far away
  const px = v.x * 0.75;
  for (let c = Math.floor((v.x - half - px) / 4) - 1; c * 4 + px < v.x + half + 3; c++) { const x = c * 4 + px + hash(c) * 1.5; soft(g, [x - 1, -7.6 - hash(c + 2) * 1.6, x - 0.3, -8.1 - hash(c + 2) * 1.6, x + 0.6, -7.9 - hash(c + 2) * 1.6, x + 1.3, -7.5 - hash(c + 2) * 1.6], '#fffdf4', 0); box(g, x + 1.6, -6.2 - hash(c + 7) * 0.8, 1.5, 7, '#b4c6e2', 0); poly(g, [x + 1.45, -6.2 - hash(c + 7) * 0.8, x + 2.35, -7.1 - hash(c + 7) * 0.8, x + 3.25, -6.2 - hash(c + 7) * 0.8], '#a5b3d9', 0); }
  for (const h of w.fronts) if (h.x < v.x + half + 1 && h.x + h.w > v.x - half - 1) at(g, h.x, 0, () => front(g, h, t));
  ground(g, v, w);
  // shadows
  const shade = (x, y, r) => oval(g, x + 0.1, y * YK + 0.02, r * 1.25, r * 0.55, 'rgba(42,33,70,.24)', 0);
  for (const o of w.things) if (o.kind !== 'block' && !o.ghost && seen(o.x)) shade(o.x + (o.kind === 'bench' ? 0.3 : 0), o.y, o.kind === 'stall' ? 1.1 : o.kind === 'bench' ? 0.8 : o.r * 1.15);
  const folk = [...w.people, w.me, w.from, w.next].filter((p) => seen(p.x, 3.5));
  for (const p of folk) shade(p.x, p.y, 0.27);
  for (const f of w.flocks) for (const b of f.birds) if (!b.gone && seen(b.x)) shade(b.x, b.y, 0.12);
  if (!d.hidden) { const c = Math.cos(d.h), s = Math.sin(d.h); for (const k of [-0.4, 0, 0.4]) shade(d.x + c * k, d.y + s * k, 0.36); }
  // the leash: shadow and edge first, colour in turn with everything it passes
  const rope = ropePoints(w), line = (pts, y, col, width) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p[y]) : g.moveTo(p.x, p[y]))); g.strokeStyle = col; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  if (d.hidden) rope.splice(0, 1);
  line(rope, 'gy', 'rgba(42,33,70,.22)', 0.09); line(rope, 'y', INK, 0.125);

  const cast = [];
  const add = (y, fn) => cast.push([y, fn]);
  const hot = clamp((w.T - 250) / 250, 0, 1), jig = hot > 0 ? Math.sin(t * 90) * 0.015 * hot : 0;
  for (let i = 1; i < rope.length; i++) { const a = rope[i - 1], b = rope[i]; add(Math.max(a.d, b.d) + 0.02, () => { g.beginPath(); g.moveTo(a.x, a.y + jig); g.lineTo(b.x, b.y - jig); g.lineCap = 'round'; g.strokeStyle = hot > 0.45 ? '#ff7a2e' : LEASH; g.lineWidth = 0.075 - hot * 0.02; g.stroke(); }); }
  for (const o of w.things) if (o.kind !== 'block' && !o.ghost && seen(o.x)) add(o.y, () => { at(g, o.x, o.y * YK, () => drawThing(g, o)); if (o.hook !== undefined) { g.beginPath(); g.ellipse(o.x, o.y * YK - 0.3, 0.2, 0.08, 0.2, 0, TAU); finish(g, null, 0.1); g.strokeStyle = LEASH; g.lineWidth = 0.06; g.stroke(); } });
  for (const p of folk) {
    const held = p === w.holder, mood = p === w.me && (w.loose || (w.T > 380 && held)) ? 'gasp' : p === w.me && d.happy > 0.5 ? 'happy' : 'ok', wave = (p === w.next && (w.phase === 'walk' || w.phase === 'late')) || (p === w.me && w.phase === 'off') || (p === w.from && (w.phase === 'arrive' || w.phase === 'meet'));
    add(p.y, () => { at(g, p.x, p.y * YK, () => drawPerson(g, p, { now: t, reach: held, mood, wave })); if (p.role === 'ladder') at(g, p.x, p.y * YK, () => drawLadder(g, p)); });
  }
  for (const f of w.flocks) for (const b of f.birds) if (!b.gone && seen(b.x)) add(b.y + (b.fly ? 2 : 0), () => at(g, b.x, b.y * YK - b.z * ZK, () => drawPigeon(g, b)));
  if (!d.hidden) add(d.y + 0.05, () => { at(g, d.x, d.y * YK, () => { w.dogTop = drawDog(g, d, t).top; }); });
  if (seen(GOAL)) add(3.5, () => at(g, 0, 3.5 * YK, () => gate(g, GOAL + 0.2, '', t)));
  if (seen(-0.4)) add(3.4, () => at(g, 0, 3.4 * YK, () => gate(g, -0.6, '', t)));
  cast.sort((a, b) => a[0] - b[0]);
  for (const [, fn] of cast) fn();
  park(g, v);
  if (bits) for (const b of bits.list) if (seen(b.x) && (bubbles || b.kind !== 'say')) at(g, b.x, b.y * YK - b.z * ZK, () => drawBit(g, b));
  if (bubbles && w.phase === 'walk' && !d.hidden) thought(g, w, v, half);
  g.restore();
}
function thought(g, w, v, half) {
  const d = w.dog, t = w.t;
  let icon = null, full = 1;
  if (d.state === 'sit') { if (d.asleep) return; icon = 'sit'; } else if (d.strain > 0.3) { icon = 'sit'; full = clamp(d.strain / [1.2, 1.1, 0.95, 0.8, 0.65][w.lv.sit], 0.1, 1); } else if ((d.state === 'want' || d.state === 'do') && d.lure) icon = d.lure.habit; else if (d.state === 'flee') icon = 'umbrella'; else if (w.loose) icon = 'loose';
  if (!icon) return;
  const right = d.x + 0.95 < v.x + half - 0.5, x = d.x + (right ? 0.95 : -0.95), y = d.y * YK + (w.dogTop?.y ?? -1.6) - (d.worn.head ? 0.62 : 0.42) + Math.sin(t * 3) * 0.04, k = icon === 'sit' && d.state !== 'sit' ? 1 + Math.sin(t * 20) * 0.04 * full : 1;
  oval(g, d.x + (x - d.x) * 0.42, y + 0.62, 0.055, 0.055, '#fff', 0.028); oval(g, d.x + (x - d.x) * 0.62, y + 0.46, 0.09, 0.085, '#fff', 0.028);
  at(g, x, y, () => { oval(g, 0, 0, 0.42, 0.37, '#fff', 0.036); if (icon === 'sit') rock(g, full); else drawIcon(g, icon, t); }, 0, k);
}
export { rock };
