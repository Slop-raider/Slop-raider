// Everybody at the hotel who is not an elephant. One puppet, many costumes.
import { INK, box, poly, shadow } from './room.mjs';
import { drawItem } from './items.mjs';
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;

// Heights are to the top of the head. kind of legs: trousers, skirt or gown.
export const CAST = {
  you: { h: 268, skin: '#f2c7a4', hair: '#8c4a2f', do: 'tuft', body: 'gown', coat: '#5b8fa0', trim: '#f4e6cc', legs: 'pyjama', shoe: '#c9686a', wide: 42 },
  manager: { h: 326, skin: '#efc19c', hair: '#3a2b33', do: 'parted', tash: true, body: 'tails', coat: '#8c2f42', trim: '#e3b767', legs: 'stripe', shoe: '#2b2230', wide: 40, hat: 'bowler' },
  maid: { h: 296, skin: '#b97a55', hair: '#2d2029', do: 'bun', body: 'apron', coat: '#35486b', trim: '#fff6ea', legs: 'skirt', shoe: '#2b2230', wide: 40, hat: 'cap' },
  waiter: { h: 306, skin: '#f4d2b4', hair: '#d99a4a', do: 'slick', body: 'jacket', coat: '#fff6ea', trim: '#2b2230', legs: 'plain', leg: '#2f2740', shoe: '#2b2230', wide: 38 },
  bride: { h: 290, skin: '#d9a07a', hair: '#4a2a22', do: 'bun', body: 'gownw', coat: '#fffaf4', trim: '#f4a0ba', legs: 'dress', shoe: '#fff', wide: 36, hat: 'veil' },
  uncle: { h: 284, skin: '#f0b9a0', hair: '#c9c2c4', do: 'bald', tash: true, body: 'jacket', coat: '#4f7f5c', trim: '#f2cf85', legs: 'plain', leg: '#3b3250', shoe: '#2b2230', wide: 54 },
  granny: { h: 236, skin: '#f0cdb4', hair: '#e7e2ea', do: 'bun', body: 'jacket', coat: '#7b4b86', trim: '#f4e6cc', legs: 'skirt', shoe: '#5b3a33', wide: 42, hat: 'feather' },
  tall: { h: 340, skin: '#7f5138', hair: '#211a22', do: 'short', body: 'jacket', coat: '#3c4f7c', trim: '#f2cf85', legs: 'plain', leg: '#26304c', shoe: '#2b2230', wide: 36 },
  aunt: { h: 282, skin: '#f4cdb0', hair: '#c75b3a', do: 'curls', body: 'jacket', coat: '#d9748a', trim: '#fff3dc', legs: 'skirt', shoe: '#7e2f38', wide: 52, hat: 'feather' },
  twin: { h: 262, skin: '#e9b48e', hair: '#5a3a2a', do: 'short', body: 'jacket', coat: '#c98f3a', trim: '#fff3dc', legs: 'plain', leg: '#5b4a63', shoe: '#2b2230', wide: 34 },
  child: { h: 168, skin: '#f2c7a4', hair: '#e0a03f', do: 'plaits', body: 'jacket', coat: '#d9483f', trim: '#fff6ea', legs: 'skirt', shoe: '#3b3250', wide: 30 },
  porter: { h: 300, skin: '#8a5a3f', hair: '#1f181f', do: 'short', body: 'porter', coat: '#8c2f42', trim: '#e3b767', legs: 'plain', leg: '#8c2f42', shoe: '#2b2230', wide: 40, hat: 'pill' },
};

// x, ground: where the feet are. Everything else is optional.
//  dir 1/-1, walk 0..1 with phase, look {x,y} unit-ish, brow 0..1, talk 0..1, lean, sit, arm/arm2 {x,y} hand targets
//  relative to the shoulder, hold (an item), sweat, shut, hatOff, mood: 'smile' | 'flat' | 'oh' | 'cross'
export function person(ctx, who, x, ground, o = {}) {
  const c = typeof who === 'string' ? CAST[who] : who, dir = o.dir ?? 1, f = o.turn ?? dir, h = c.h, t = o.t || 0;
  const walk = o.walk || 0, ph = o.phase || 0, bob = Math.abs(Math.sin(ph)) * 7 * walk + Math.sin(t * 2 + h) * 1.2;
  const sit = o.sit || 0, hip = lerp(h * 0.44, h * 0.3, sit), chest = hip + h * 0.33, w = c.wide;
  if (o.shadow !== false) shadow(ctx, x, ground + 1, w * 1.25, 9);
  ctx.save(); ctx.translate(x, ground - bob); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // Legs
  const legs = [[-1, ph], [1, ph + Math.PI]];
  if (c.legs !== 'dress') for (const [s, p] of legs) {
    const fx = s * w * 0.36 + Math.sin(p) * 34 * walk * dir + sit * dir * 62, fy = bob - Math.max(0, Math.cos(p)) * 18 * walk, hx = s * w * 0.32;
    const thick = c.legs === 'skirt' ? 11 : 21, col = c.legs === 'skirt' ? '#4a3a4c' : c.legs === 'pyjama' ? '#f4e6cc' : c.legs === 'stripe' ? '#6f6a80' : c.leg;
    const kx = (hx + fx) / 2 + dir * (6 * walk + sit * 36), ky = -hip * 0.5 - sit * 34;
    ctx.beginPath(); ctx.moveTo(hx, -hip); ctx.quadraticCurveTo(kx, ky, fx, fy - 12);
    ctx.strokeStyle = INK; ctx.lineWidth = thick + 8; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = thick; ctx.stroke();
    if (c.legs === 'pyjama' || c.legs === 'stripe') { ctx.strokeStyle = c.legs === 'pyjama' ? '#c9686a' : '#4b465c'; ctx.lineWidth = 3; for (const k of [-5, 4]) { ctx.beginPath(); ctx.moveTo(hx + k, -hip); ctx.quadraticCurveTo(kx + k, ky, fx + k, fy - 14); ctx.stroke(); } }
    ctx.beginPath(); ctx.moveTo(fx - 13 * dir, fy); ctx.quadraticCurveTo(fx - 15 * dir, fy - 19, fx + 2 * dir, fy - 18); ctx.quadraticCurveTo(fx + 28 * dir, fy - 15, fx + 29 * dir, fy); ctx.closePath(); ctx.fillStyle = c.shoe; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
    if (who === 'you') { ctx.fillStyle = '#fff6ea'; ctx.beginPath(); ctx.arc(fx + 14 * dir, fy - 15, 7, 0, TAU); ctx.fill(); ctx.stroke(); }
  }
  // Everything above the hips leans
  ctx.translate(0, -hip); ctx.rotate((o.lean || 0) * dir); const up = chest - hip;
  const hand = (a, back) => a || { x: (back ? -12 : 16) * dir - Math.sin(ph + (back ? 0 : Math.PI)) * 26 * walk * dir, y: 84 + (back ? 3 : 0) };
  const arm = (a, back) => {
    const sx = (back ? -1 : 1) * w * 0.52 * (c.h < 200 ? 0.8 : 1) * (Math.sign(f) || 1), sy = -up + 14, hx = a.x + sx * 0.6, hy = sy + a.y, d = Math.hypot(hx - sx, hy - sy), bend = Math.max(0, 1 - d / (h * 0.36)) * 46, ex = (sx + hx) / 2 - dir * bend * 0.8, ey = (sy + hy) / 2 + bend * 0.6;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ex, ey, hx, hy); ctx.strokeStyle = INK; ctx.lineWidth = 27; ctx.stroke(); ctx.strokeStyle = c.coat; ctx.lineWidth = 19; ctx.stroke();
    ctx.fillStyle = c.trim; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, 11, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = who === 'manager' || who === 'waiter' || who === 'porter' ? '#fffdf6' : c.skin; ctx.beginPath(); ctx.arc(hx + (hx - ex) * 0.1, hy + (hy - ey) * 0.1, 11.5, 0, TAU); ctx.fill(); ctx.stroke();
    return [hx + (hx - ex) * 0.1, hy + (hy - ey) * 0.1];
  };
  arm(hand(o.arm2, true), true);
  // Tails and skirts
  ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
  if (c.body === 'tails') { ctx.beginPath(); ctx.moveTo(-w * 0.7 * dir, -20); ctx.quadraticCurveTo(-w * 1.15 * dir, 42, -w * 0.82 * dir - walk * 8 * dir, 78); ctx.lineTo(-w * 0.1 * dir, 20); ctx.closePath(); ctx.fillStyle = '#742437'; ctx.fill(); ctx.stroke(); }
  if (c.legs === 'skirt') { ctx.beginPath(); ctx.moveTo(-w * 0.72, -12); ctx.quadraticCurveTo(-w * 1.2, hip * 0.4, -w * 1.15, hip * 0.66); ctx.quadraticCurveTo(0, hip * 0.76, w * 1.15, hip * 0.66); ctx.quadraticCurveTo(w * 1.2, hip * 0.4, w * 0.72, -12); ctx.closePath(); ctx.fillStyle = c.coat; ctx.fill(); ctx.stroke(); }
  if (c.legs === 'dress') { ctx.beginPath(); ctx.moveTo(-w * 0.6, -12); ctx.quadraticCurveTo(-w * 1.5, hip * 0.5, -w * 2.3, hip + bob - 4); ctx.quadraticCurveTo(0, hip + bob + 9, w * 2.3, hip + bob - 4); ctx.quadraticCurveTo(w * 1.5, hip * 0.5, w * 0.6, -12); ctx.closePath(); ctx.fillStyle = c.coat; ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(190,150,190,.5)'; ctx.lineWidth = 4; for (const k of [-1, -0.2, 0.6, 1.2]) { ctx.beginPath(); ctx.moveTo(k * w * 0.4, 8); ctx.quadraticCurveTo(k * w, hip * 0.5, k * w * 1.5, hip - 6); ctx.stroke(); } ctx.strokeStyle = INK; ctx.lineWidth = 4.5; }
  // Torso
  const long = c.body === 'gown' ? hip * 0.62 : 16;
  ctx.beginPath(); ctx.moveTo(-w * 0.58, -up); ctx.quadraticCurveTo(-w * 0.98, -up * 0.9, -w * 0.84, -up * 0.3); ctx.lineTo(-w * (c.body === 'gown' ? 1.02 : 0.78), long); ctx.quadraticCurveTo(0, long + 9, w * (c.body === 'gown' ? 1.02 : 0.78), long); ctx.lineTo(w * 0.84, -up * 0.3); ctx.quadraticCurveTo(w * 0.98, -up * 0.9, w * 0.58, -up); ctx.quadraticCurveTo(0, -up - 9, -w * 0.58, -up); ctx.closePath();
  const g = ctx.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, c.coat); g.addColorStop(1, c.coat); ctx.fillStyle = g; ctx.fill(); ctx.stroke();
  const s = Math.sign(f) || 1, cx = f * 7;
  if (c.body === 'gown') { ctx.strokeStyle = c.trim; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(-w * 0.3 + cx, -up + 2); ctx.quadraticCurveTo(cx + 2 * s, -up * 0.5, cx + 4 * s, long); ctx.moveTo(w * 0.3 + cx, -up + 2); ctx.quadraticCurveTo(cx + 8, -up * 0.6, cx + 2, -up * 0.34); ctx.stroke(); ctx.strokeStyle = '#c9686a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-w * 0.82, -up * 0.16); ctx.quadraticCurveTo(0, -up * 0.02, w * 0.82, -up * 0.16); ctx.moveTo(cx, -up * 0.06); ctx.lineTo(cx - 9, up * 0.3); ctx.moveTo(cx, -up * 0.06); ctx.lineTo(cx + 10, up * 0.26); ctx.stroke(); } else {
    poly(ctx, [[cx - 15, -up - 2], [cx + 15, -up - 2], [cx, -up * 0.42]], c.body === 'jacket' && who === 'waiter' ? '#fff' : '#fffdf6', 3);
    if (c.body === 'tails' || c.body === 'jacket') { ctx.fillStyle = who === 'manager' ? '#e3b767' : c.trim; poly(ctx, [[cx - 13, -up + 1], [cx, -up + 9], [cx + 13, -up + 1], [cx + 13, -up + 17], [cx, -up + 9], [cx - 13, -up + 17]], who === 'manager' ? '#2b2230' : c.trim, 2.5); }
    if (c.body === 'apron') { ctx.beginPath(); ctx.moveTo(cx - 20, -up * 0.72); ctx.lineTo(cx + 20, -up * 0.72); ctx.lineTo(w * 0.7 + cx * 0.4, -4); ctx.lineTo(w * 0.85 + cx * 0.4, hip * 0.52); ctx.quadraticCurveTo(0, hip * 0.6, -w * 0.85 + cx * 0.4, hip * 0.52); ctx.lineTo(-w * 0.7 + cx * 0.4, -4); ctx.closePath(); ctx.fillStyle = '#fff6ea'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke(); } else if (c.legs !== 'dress') { ctx.fillStyle = c.body === 'porter' ? '#e3b767' : who === 'waiter' ? '#2b2230' : '#e3b767'; for (const k of [0.34, 0.18, 0.02]) for (const e of c.body === 'porter' ? [-13, 13] : [3]) { ctx.beginPath(); ctx.arc(cx + e, -up * k, 4, 0, TAU); ctx.fill(); } }
  }
  // Head
  ctx.save(); const r = h < 200 ? 32 : 31, tilt = (o.tilt || 0) * dir; ctx.translate(0, -up - 6); ctx.rotate(tilt - (o.lean || 0) * dir * 0.6); ctx.fillStyle = c.skin; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-9, 6); ctx.lineTo(-9, -12); ctx.lineTo(9, -12); ctx.lineTo(9, 6); ctx.fill(); ctx.stroke();
  ctx.translate(f * 4, -r - 9); head(ctx, c, r, f, o, t); ctx.restore();
  const front = arm(hand(o.arm, false), false);
  if (o.hold) { ctx.save(); ctx.translate(front[0], front[1]); if (typeof o.hold === 'function') o.hold(ctx); else { ctx.scale(0.8, 0.8); drawItem(ctx, o.hold); } ctx.restore(); }
  ctx.restore();
  return { headY: ground - bob - chest - r_(h) - 15, top: ground - h };
}
const r_ = (h) => (h < 200 ? 32 : 31);
function head(ctx, c, r, f, o, t) {
  const s = Math.sign(f) || 1, look = o.look || { x: s, y: 0 }, brow = o.brow || 0, tall = r * 1.16;
  ctx.fillStyle = c.hair; ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
  if (c.do === 'bun') { ctx.beginPath(); ctx.arc(-s * r * 0.75, -r * 0.55, 15, 0, TAU); ctx.fill(); ctx.stroke(); }
  if (c.do === 'plaits') for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * r * 1.1, r * 0.62, 8, 20, k * 0.3, 0, TAU); ctx.fill(); ctx.stroke(); }
  if (c.do === 'curls') for (let i = 0; i < 9; i++) { const a = Math.PI * (0.82 + i * 0.17); ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.02, Math.sin(a) * tall, 13, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = c.skin; ctx.beginPath(); ctx.ellipse(-s * r * 0.95, 4, 7, 9, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, r, tall, 0, 0, TAU); ctx.lineWidth = 4; ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(226,96,100,.28)'; for (const k of [-0.5, 0.6]) { ctx.beginPath(); ctx.ellipse(k * r + f * 5, r * 0.34, 8, 5, 0, 0, TAU); ctx.fill(); }
  // Hair
  ctx.fillStyle = c.hair; ctx.lineWidth = 3.5;
  if (c.do !== 'bald') { ctx.beginPath(); ctx.moveTo(-r * 1.03, 2); ctx.bezierCurveTo(-r * 1.15, -tall * 1.25, r * 1.15, -tall * 1.25, r * 1.03, 0); if (c.do === 'parted' || c.do === 'slick') { ctx.quadraticCurveTo(r * 0.9, -tall * 0.5, s * r * 0.3, -tall * 0.6); ctx.quadraticCurveTo(-s * r * 0.8, -tall * 0.62, -r * 1.03, 2); } else { ctx.quadraticCurveTo(r * 0.72, -tall * 0.36, 0, -tall * 0.48); ctx.quadraticCurveTo(-r * 0.72, -tall * 0.36, -r * 1.03, 2); } ctx.closePath(); ctx.fill(); ctx.stroke(); } else { ctx.beginPath(); ctx.ellipse(-s * r * 0.92, -4, 7, 13, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  if (c.do === 'tuft') for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(k * 18 - 6, -tall * 0.9); ctx.quadraticCurveTo(k * 40 - 2, -tall * 1.34, k * 44 + 6, -tall * 1.3); ctx.quadraticCurveTo(k * 20 + 8, -tall * 1.1, k * 18 + 8, -tall * 0.86); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // Face
  const cx = f * 7; ctx.strokeStyle = INK;
  for (const k of [-1, 1]) {
    const ex = cx + k * 11.5, ey = -3;
    if (o.shut) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex - 6, ey); ctx.quadraticCurveTo(ex, ey + 5, ex + 6, ey); ctx.stroke(); } else { const wide = 6.5 + brow * 1.6 + (o.sweat || 0) * 1.5; ctx.fillStyle = '#fffdf8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(ex, ey, wide * 0.92, wide * 1.1, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2b1f30'; ctx.beginPath(); ctx.arc(ex + look.x * 3.1, ey + look.y * 3.6, 3.5, 0, TAU); ctx.fill(); }
    // One eyebrow does most of the work.
    const up = k === s ? brow * 15 : brow * 3; ctx.strokeStyle = c.do === 'bald' ? '#8f888c' : c.hair; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(ex - 8, ey - 11 - up * 0.7 + (o.mood === 'cross' ? (k < 0 ? -2 : 4) : 0)); ctx.quadraticCurveTo(ex, ey - 16 - up, ex + 8, ey - 11 - up * 0.8 + (o.mood === 'cross' ? (k > 0 ? -2 : 4) : 0)); ctx.stroke(); ctx.strokeStyle = INK;
  }
  ctx.lineWidth = 3.5; ctx.fillStyle = c.skin; ctx.beginPath(); ctx.moveTo(cx + s * 1, 0); ctx.quadraticCurveTo(cx + s * 14, 9, cx + s * 2, 11); ctx.stroke();
  const my = 20, talk = o.talk ? Math.abs(Math.sin(t * 13)) * o.talk : 0;
  if (c.tash) { ctx.fillStyle = c.hair; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx, my - 6 - talk * 2); ctx.quadraticCurveTo(cx + 10, my - 11, cx + 23, my - 5 - brow * 5); ctx.quadraticCurveTo(cx + 13, my + 5, cx, my); ctx.quadraticCurveTo(cx - 13, my + 5, cx - 23, my - 5 - brow * 5); ctx.quadraticCurveTo(cx - 10, my - 11, cx, my - 6 - talk * 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#7e2f38'; ctx.lineWidth = 3;
  if (talk > 0.15 || o.mood === 'oh') { ctx.beginPath(); ctx.ellipse(cx, my + (c.tash ? 6 : 1), 6, 2 + Math.max(talk * 7, o.mood === 'oh' ? 7 : 0), 0, 0, TAU); ctx.fill(); ctx.stroke(); } else if (!c.tash) { ctx.beginPath(); ctx.moveTo(cx - 9, my); ctx.quadraticCurveTo(cx, my + (o.mood === 'flat' ? 0 : o.mood === 'cross' ? -6 : 7), cx + 9, my); ctx.stroke(); }
  for (let i = 0; i < Math.round((o.sweat || 0) * 3); i++) { const y = -8 + ((t * 22 + i * 13) % 34), x = -s * (r * 0.72 - i * 3); ctx.fillStyle = '#9fdcf0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.quadraticCurveTo(x + 6, y + 2, x, y + 4); ctx.quadraticCurveTo(x - 6, y + 2, x, y - 8); ctx.fill(); ctx.stroke(); }
  if (!o.hatOff) hat(ctx, c.hat, r, tall, s);
}
export function hat(ctx, kind, r = 31, tall = 36, s = 1) {
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  if (kind === 'bowler') { ctx.beginPath(); ctx.ellipse(0, -tall * 0.62, r * 1.34, 8, 0, 0, TAU); ctx.fillStyle = '#2f2740'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-r * 0.88, -tall * 0.64); ctx.bezierCurveTo(-r * 0.95, -tall * 1.75, r * 0.95, -tall * 1.75, r * 0.88, -tall * 0.64); ctx.closePath(); ctx.fillStyle = '#3b3250'; ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-r * 0.86, -tall * 0.74); ctx.lineTo(r * 0.86, -tall * 0.74); ctx.stroke(); }
  if (kind === 'cap') { ctx.fillStyle = '#fff6ea'; ctx.beginPath(); ctx.moveTo(-r * 0.95, -tall * 0.55); for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(-r * 0.95 + (i + 0.5) * r * 0.38, -tall * 1.5, -r * 0.95 + (i + 1) * r * 0.38, -tall * 0.72); ctx.quadraticCurveTo(0, -tall * 0.5, -r * 0.95, -tall * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (kind === 'pill') { box(ctx, -r * 0.7, -tall * 1.42, r * 1.4, 25, 5, '#8c2f42', 4); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-r * 0.66, -tall * 0.84); ctx.lineTo(r * 0.66, -tall * 0.84); ctx.stroke(); }
  if (kind === 'feather') { ctx.fillStyle = '#3f7f8c'; ctx.beginPath(); ctx.ellipse(0, -tall * 0.78, r * 1.2, 9, -0.08, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-r * 0.7, -tall * 0.8); ctx.quadraticCurveTo(0, -tall * 1.7, r * 0.7, -tall * 0.84); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#f2a24e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-s * r * 0.5, -tall * 0.9); ctx.quadraticCurveTo(-s * r * 1.5, -tall * 2, -s * r * 1.9, -tall * 1.5); ctx.quadraticCurveTo(-s * r * 1.3, -tall * 1, -s * r * 0.5, -tall * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (kind === 'veil') { ctx.beginPath(); ctx.moveTo(s * r * 0.4, -tall * 1.02); ctx.bezierCurveTo(-s * r * 1.6, -tall * 1.2, -s * r * 1.9, tall * 1.2, -s * r * 2.1, tall * 2.6); ctx.quadraticCurveTo(-s * r * 1.1, tall * 2.4, -s * r * 0.8, tall * 1.2); ctx.quadraticCurveTo(-s * r * 1, -tall * 0.4, s * r * 0.4, -tall * 1.02); ctx.closePath(); ctx.fillStyle = 'rgba(255,252,255,.75)'; ctx.fill(); ctx.strokeStyle = 'rgba(90,70,110,.6)'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#f4a0ba'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; for (const k of [-0.5, -0.1, 0.3]) { ctx.beginPath(); ctx.arc(k * r, -tall * 1.02, 7, 0, TAU); ctx.fill(); ctx.stroke(); } }
}
// A bowler by itself, for when it has been taken off.
export const bowler = (ctx) => { ctx.translate(0, 34); hat(ctx, 'bowler'); };
export function drawTrolley(ctx, x, ground, buns, t, lid = 0) {
  shadow(ctx, x, ground, 110, 10); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x + s * 88, ground - 14); ctx.lineTo(x + s * 88, ground - 150); } ctx.stroke(); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 6; ctx.stroke();
  for (const s of [-1, 1]) { ctx.fillStyle = '#4b465c'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + s * 88, ground - 11, 12, 0, TAU); ctx.fill(); ctx.stroke(); }
  box(ctx, x - 100, ground - 62, 200, 11, 4, '#f2cf85'); poly(ctx, [[x - 106, ground - 142], [x + 106, ground - 142], [x + 98, ground - 82], [x + 50, ground - 94], [x, ground - 80], [x - 50, ground - 94], [x - 98, ground - 82]], '#fffdf6', 4);
  const P = []; for (let row = 0; row < 6; row++) for (let i = 0; i < 9 - row; i++) P.push([x + (i - (8 - row) / 2) * 21, ground - 152 - row * 15]);
  ctx.save(); for (const [a, b] of P.slice(0, buns)) bun(ctx, a, b); ctx.restore();
  box(ctx, x - 110, ground - 149, 220, 11, 5, '#d5d7e2', 4); void lid; void t;
}
function bun(ctx, x, y) { ctx.beginPath(); ctx.moveTo(x - 13, y + 7); ctx.bezierCurveTo(x - 16, y - 12, x + 16, y - 12, x + 13, y + 7); ctx.closePath(); ctx.fillStyle = '#d98c3f'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#ffd99a'; ctx.beginPath(); ctx.ellipse(x - 4, y - 3, 4, 2.4, -0.4, 0, TAU); ctx.fill(); }
