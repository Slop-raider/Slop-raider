// Things that move on top of the painting: people caught laughing, sheep that are
// disappointed in you, magnifying glasses, fingers and little paper labels.
import { TAU, hash, shade } from './brush.mjs';
import { POSES, drawBody, drawEyes, drawTag } from './body.mjs';
import { K } from './props.mjs';

const INK = '#2b2028';
const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

function grin(c, h, wide) {
  const [ex, ey] = (POSES[h.pose] || POSES.stand).eyes, s = h.flip ? -1 : 1;
  c.beginPath();
  c.moveTo(ex * s - 9, ey + 11);
  c.quadraticCurveTo(ex * s, ey + 14, ex * s + 9, ey + 11);
  c.quadraticCurveTo(ex * s + 8, ey + 13 + 13 * wide, ex * s, ey + 13 + 15 * wide);
  c.quadraticCurveTo(ex * s - 8, ey + 13 + 13 * wide, ex * s - 9, ey + 11);
  c.closePath();
  c.fillStyle = '#7a2430'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
}

// Somebody was found: laugh, shake the paint off, run out of the picture.
export class Runner {
  constructor(h, { dir = 1, at = 0 } = {}) {
    Object.assign(this, { h, dir, start: at, x: h.x, y: h.y });
    this.colors = [...new Set((h.paint || []).map((o) => o.c))].slice(0, 12);
    if (!this.colors.length) this.colors = ['#f3ead8'];
  }
  // reach: how far (in picture units) until it has left the view.
  draw(c, now, reach = 900) {
    const t = now - this.start, h = this.h;
    if (t < 0) return true;
    c.save();
    c.translate(h.x, h.y);
    if (t < 1200) {
      const hop = Math.abs(Math.sin(t / 95)) * 9 * ease(t / 200);
      c.translate(0, -hop); c.rotate(Math.sin(t / 95) * 0.05);
      drawBody(c, h, { edge: 0.8 * ease(t / 300) }); drawEyes(c, h, { joy: true }); grin(c, h, 0.6 + 0.4 * Math.sin(t / 60));
      if (h.bot) drawTag(c, h);
      c.restore(); this.haha(c, t); return true;
    }
    if (t < 2100) {
      const u = (t - 1200) / 900;
      c.translate(Math.sin(t / 16) * 6 * (1 - u * 0.4), 0); c.rotate(Math.sin(t / 21) * 0.09);
      drawBody(c, h, { edge: 0.85, blank: ease(u * 1.15) }); drawEyes(c, h, { joy: true }); grin(c, h, 0.8);
      c.restore(); this.haha(c, t); this.flecks(c, t - 1200); return true;
    }
    c.restore();
    const r = (t - 2100) / 1000, dist = 160 * r + 420 * r * r;
    if (dist > reach) return false;
    this.flecks(c, t - 1200);
    this.run(c, h.x + this.dir * dist, h.y - Math.abs(Math.sin(r * 9)) * 26, r);
    return true;
  }
  haha(c, t) {
    c.save();
    c.textAlign = 'center'; c.fillStyle = '#d8432f'; c.strokeStyle = '#fffaf0'; c.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const u = (t - i * 300) / 1100;
      if (u < 0 || u > 1) continue;
      c.globalAlpha = 1 - u; c.font = `800 ${17 + hash(i, 3) * 10}px Georgia, serif`;
      const x = this.h.x + (hash(i, 1) - 0.5) * 130, y = this.h.y - 60 - u * 70;
      c.strokeText('HA', x, y); c.fillText('HA', x, y);
    }
    c.restore();
  }
  flecks(c, t) {
    if (t > 1600) return;
    c.save();
    for (let i = 0; i < 46; i++) {
      const u = (t - hash(i, 9) * 700) / 900;
      if (u < 0 || u > 1) continue;
      const a = hash(i, 5) * TAU, d = (40 + hash(i, 6) * 130) * u, r = 3 + hash(i, 7) * 7;
      c.globalAlpha = 1 - u * u; c.fillStyle = this.colors[i % this.colors.length];
      c.beginPath(); c.ellipse(this.h.x + Math.cos(a) * d, this.h.y + Math.sin(a) * d + 120 * u * u, r, r * 0.7, a, 0, TAU); c.fill();
    }
    c.restore();
  }
  run(c, x, y, r) {
    const swing = Math.sin(r * 18), white = '#fbfaf4';
    c.save();
    c.translate(x, y); c.scale(this.dir, 1); c.rotate(0.12);
    c.lineCap = 'round';
    for (const [s, w] of [[INK, 17], [white, 13]]) {
      c.strokeStyle = s; c.lineWidth = w;
      for (const k of [swing, -swing]) { c.beginPath(); c.moveTo(k * 5, 30); c.quadraticCurveTo(k * 24, 44, k * 30 + 4, 58 - Math.max(0, -k) * 14); c.stroke(); }
      for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 22, -8); c.quadraticCurveTo(k * 40, -34, k * 34 + swing * 6, -56 - k * swing * 8); c.stroke(); }
    }
    c.beginPath(); c.ellipse(0, -12, 32, 47, 0, 0, TAU); c.fillStyle = white; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
    const face = { pose: 'stand', flip: false };
    c.translate(6, 0); drawEyes(c, face, { joy: true }); grin(c, face, 0.8);
    c.restore();
  }
}

// A real sheep has been tapped. It looks at you.
export class Stare {
  constructor(thing, x, y, at) { Object.assign(this, { o: thing, x, y, start: at }); this.f = K[thing.k].f; }
  draw(c, now) {
    const t = now - this.start, o = this.o;
    if (t > 2600) return false;
    const [fx, fy, gap, size] = this.f, s = o.s || 1, m = o.f < 0 ? -1 : 1, grow = ease(t / 160) * ease((2600 - t) / 200);
    const r = size * s * 1.75 * grow, ey = o.y + fy * s, cx = o.x + fx * s * m, blink = t > 1300 && t < 1560 ? 1 : 0;
    if (r < 0.5) return true;
    c.save();
    c.strokeStyle = INK; c.lineWidth = 1.8; c.lineCap = 'round';
    for (const k of [-1, 1]) {
      const x = cx + k * Math.max(gap * s, r * 1.05), dx = this.x - x, dy = this.y - ey, d = Math.hypot(dx, dy) || 1, far = Math.min(1, d / 60);
      c.beginPath(); c.arc(x, ey, r, 0, TAU); c.fillStyle = '#fffefa'; c.fill();
      c.beginPath(); c.arc(x + (dx / d) * r * 0.35 * far, ey + (dy / d) * r * 0.2 * far + r * 0.2, r * 0.42, 0, TAU); c.fillStyle = INK; c.fill();
      const lid = blink ? Math.PI * 0.98 : Math.PI * 0.52; // half shut: the unimpressed look
      c.beginPath(); c.arc(x, ey, r + 0.5, -Math.PI / 2 - lid, -Math.PI / 2 + lid); c.closePath(); c.fillStyle = '#b9aba0'; c.fill(); c.stroke();
      c.beginPath(); c.arc(x, ey, r, 0, TAU); c.stroke();
    }
    c.restore();
    return true;
  }
}

export class Poke {
  constructor(x, y, at, name = '', color = '#d8432f') { Object.assign(this, { x, y, start: at, name, color }); }
  draw(c, now, z) {
    const t = (now - this.start) / 750;
    if (t > (this.name ? 2.4 : 1)) return false;
    c.save();
    c.strokeStyle = this.color; c.lineCap = 'round';
    for (const d of [0, 0.22]) { const u = t - d; if (u < 0 || u > 1) continue; c.globalAlpha = 1 - u; c.lineWidth = 4 / z; c.beginPath(); c.arc(this.x, this.y, (6 + 34 * ease(u)) / Math.sqrt(z), 0, TAU); c.stroke(); }
    c.restore();
    if (this.name) label(c, this.name + ' poked here', this.x, this.y - 22 / z, z, { alpha: Math.min(1, 2.4 - t) });
    return true;
  }
}

// A strip of paper with words on it. Sized in screen pixels whatever the zoom.
export function label(c, text, x, y, z, { size = 13, alpha = 1, paper = '#fff8e6', ink = INK } = {}) {
  c.save();
  c.translate(x, y); c.scale(1 / z, 1 / z);
  c.globalAlpha = Math.max(0, alpha);
  c.font = `700 ${size}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + 18, h = size + 13;
  c.fillStyle = 'rgba(43,32,40,.25)'; c.fillRect(-w / 2 + 2, -h + 3, w, h);
  c.fillStyle = paper; c.fillRect(-w / 2, -h, w, h);
  c.strokeStyle = shade(paper, -0.3); c.lineWidth = 1; c.strokeRect(-w / 2, -h, w, h);
  c.fillStyle = ink; c.fillText(text, 0, -h / 2 + 1);
  c.restore();
}

export function glass(c, x, y, r, name, z) {
  c.save();
  c.translate(x, y); c.lineCap = 'round';
  c.strokeStyle = INK; c.lineWidth = r * 0.26; c.beginPath(); c.moveTo(r * 0.78, r * 0.78); c.lineTo(r * 1.6, r * 1.6); c.stroke();
  c.strokeStyle = '#a8653a'; c.lineWidth = r * 0.18; c.beginPath(); c.moveTo(r * 0.82, r * 0.82); c.lineTo(r * 1.58, r * 1.58); c.stroke();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = 'rgba(214,238,244,.30)'; c.fill();
  c.strokeStyle = INK; c.lineWidth = r * 0.17; c.stroke(); c.strokeStyle = '#e3b04a'; c.lineWidth = r * 0.1; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = r * 0.09; c.beginPath(); c.arc(0, 0, r * 0.74, 3.5, 4.5); c.stroke();
  c.restore();
  if (name) label(c, name, x, y - r - 6 / z, z);
}

export function finger(c, x, y, press, name, z) {
  c.save();
  c.translate(x, y); c.rotate(-0.35); c.translate(0, (1 - press) * 60);
  c.beginPath(); c.moveTo(-8, 96); c.lineTo(-9, 8); c.quadraticCurveTo(-8, -3, 0, -3); c.quadraticCurveTo(8, -3, 9, 8); c.lineTo(9, 42); c.quadraticCurveTo(34, 36, 38, 56); c.lineTo(36, 96); c.closePath();
  c.fillStyle = '#f3d2ae'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();
  c.fillStyle = '#fbeadb'; c.beginPath(); c.ellipse(0, 7, 5, 6.5, 0, 0, TAU); c.fill();
  c.fillStyle = '#4a6fa5'; c.fillRect(-14, 92, 56, 24); c.strokeRect(-14, 92, 56, 24);
  c.restore();
  if (name) label(c, name, x + 26, y + 150, z);
}

export function youHere(c, h, now, z) {
  const top = h.y + (POSES[h.pose] || POSES.stand).box[1] - 12, bob = Math.sin(now / 300) * 4;
  c.save();
  c.translate(h.x, top + bob); c.fillStyle = '#d8432f'; c.strokeStyle = '#fffaf0'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(-9, -14); c.lineTo(9, -14); c.closePath(); c.fill(); c.stroke();
  c.restore();
  label(c, 'you', h.x, top + bob - 17, z, { size: 12 });
}

// The golden frame and the museum wall that show when you look past the edge.
export function hangOnWall(c, w, h) {
  const far = 6000;
  c.fillStyle = '#5d4a52';
  c.fillRect(-far, -far, w + far * 2, far); c.fillRect(-far, h, w + far * 2, far); c.fillRect(-far, 0, far, h); c.fillRect(w, 0, far, h);
  for (const [out, color] of [[46, '#8a6420'], [40, '#d9a83c'], [26, '#b5822a'], [18, '#edc768'], [6, '#6b4a1c']]) {
    c.fillStyle = color;
    c.fillRect(-out, -out, w + out * 2, out); c.fillRect(-out, h, w + out * 2, out); c.fillRect(-out, 0, out, h); c.fillRect(w, 0, out, h);
  }
}
