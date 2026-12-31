// Everything you see: woods, sheet, shadows, fire and whoever came to listen.
import { props } from './props.mjs';
import { WIDE, cast, clamp } from './stage.mjs';

export const ink = '#24120f', cream = '#f7e8c6', ember = '#ffab4a', dim = '#a9b4cf';
export const SERIF = 'Georgia, "Times New Roman", serif';
const tau = Math.PI * 2, sin = Math.sin;
const rand = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mix(a, b, t, alpha = 1) {
  const p = hex(a), q = hex(b);
  return `rgba(${p.map((v, i) => Math.round(v + (q[i] - v) * clamp(t))).join(',')},${alpha})`;
}

export function layout(w, h, pit) {
  const tall = w / h < .95, low = h < 480;
  const sh = Math.round(Math.min((w - (tall ? 20 : 150)) / WIDE, h * (tall ? .5 : low ? (pit ? .44 : .5) : pit ? .47 : .56)));
  const sw = Math.round(sh * WIDE), x = Math.round((w - sw) / 2);
  const y = Math.round(tall ? h * (pit ? .19 : .24) : h * (low ? .1 : .135));
  const sheet = { x, y, w: sw, h: sh, cx: w / 2, bottom: y + sh };
  const size = clamp(Math.min(w / 390, h / 640), .72, 1.35);
  const fire = { x: w / 2, y: h - 22 * size, size: 40 * size };
  return { w, h, pit, tall, low, sheet, size, fire, top: sheet.bottom + (low ? 22 : 38) * size, floor: h - 104 * size, prop: clamp(sw * .1, 28, 54), grass: sheet.bottom + (h - sheet.bottom) * .3 };
}

// ---------- pens ----------
export function poly(g, pts, close = true) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
}
const fill = (g, c) => { g.fillStyle = c; g.fill(); };
const oval = (g, x, y, rx, ry, c, turn = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), turn, 0, tau); fill(g, c); };
function line(g, pts, c, w) { poly(g, pts, false); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function curve(g, x, y, a, b, X, Y, c, w) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(a, b, X, Y); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
function glow(g, x, y, r, c, a) {
  const l = g.createRadialGradient(x, y, 0, x, y, r);
  l.addColorStop(0, mix(c, c, 0, a)); l.addColorStop(.4, mix(c, c, 0, a * .4)); l.addColorStop(1, mix(c, c, 0, 0));
  g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2);
}
export function text(g, s, x, y, size, { color = cream, align = 'center', weight = '400', italic = false, alpha = 1 } = {}) {
  g.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${SERIF}`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color;
  const was = g.globalAlpha;
  g.globalAlpha = was * alpha; g.fillText(s, x, y); g.globalAlpha = was;
}
export function wrap(g, s, width, size, weight = '400') {
  g.font = `${weight} ${size}px ${SERIF}`;
  const out = [];
  let now = '';
  for (const word of s.split(' ')) { const t = now ? now + ' ' + word : word; if (now && g.measureText(t).width > width) { out.push(now); now = word; } else now = t; }
  return [...out, now];
}
export function block(g, s, x, y, width, size, o = {}) {
  const lines = wrap(g, s, width, size, o.weight), gap = size * (o.gap || 1.28);
  lines.forEach((l, i) => text(g, l, x, y + (o.top ? i : i - (lines.length - 1) / 2) * gap, size, o));
  return lines.length * gap;
}

// ---------- the woods (painted once per size) ----------
export function woods(g, l) {
  const { w, h, sheet: s } = l, sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0a1431'); sky.addColorStop(.45, '#16305c'); sky.addColorStop(.75, '#0d1c36'); sky.addColorStop(1, '#070e1c');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) oval(g, rand(i) * w, rand(i + 90) * s.bottom * .7, .5 + rand(i + 9) * .9, .5 + rand(i + 9) * .9, mix('#cfe0ff', '#ffffff', 0, .25 + rand(i + 4) * .5));
  for (const [n, c, base, seed, high] of [[16, '#11264b', .8, 3, .75], [11, '#0c1c3a', .87, 40, 1]]) for (let i = 0; i < n; i++) {
    const x = (i + rand(seed + i) * .9) / n * (w + 80) - 40, y = s.bottom + (h - s.bottom) * (base - .62), t = y - (h * .3 + rand(seed + i * 3) * h * .34) * high, b = 20 + rand(seed + i * 7) * 34;
    g.beginPath(); g.moveTo(x, t);
    for (let k = 1; k <= 5; k++) { const v = t + (y - t) * k / 5; g.lineTo(x + b * k / 5, v); g.lineTo(x + b * k / 9, v - 3); }
    for (let k = 5; k >= 1; k--) { const v = t + (y - t) * k / 5; g.lineTo(x - b * k / 9, v - 3); g.lineTo(x - b * k / 5, v); }
    g.closePath(); fill(g, c);
  }
  // The clearing.
  const y = s.bottom - s.h * .1, soil = g.createLinearGradient(0, y, 0, h);
  soil.addColorStop(0, '#0d1d30'); soil.addColorStop(1, '#060b14');
  g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(w * .3, y - 14, w * .6, y); g.quadraticCurveTo(w * .8, y + 10, w, y - 6); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fillStyle = soil; g.fill();
}
// The two trees that hold the sheet go in front of the animals.
export function posts(g, l, heat, t) {
  const { sheet: s, h } = l, thick = 13 * l.size + 6;
  for (const d of [-1, 1]) {
    const x = s.cx + d * (s.w / 2 + thick + (l.tall ? -9 : 14)), foot = s.bottom + 26 * l.size;
    poly(g, [[x - thick * .8, -10], [x + thick * .8, -10], [x + thick, foot * .6], [x + thick * 1.3, foot], [x + thick * 1.9, foot + 9], [x - thick * 1.9, foot + 9], [x - thick * 1.3, foot], [x - thick, foot * .6]]);
    fill(g, '#070d1b');
    line(g, [[x - d * thick * .8, 0], [x - d * thick, foot * .6], [x - d * thick * 1.2, foot]], mix('#3a2320', '#e07f35', heat * .75), 2.5);
    line(g, [[x - d * thick * .4, s.y - 7], [s.cx + d * s.w / 2, s.y + 2]], '#d6b98a', 2);
    for (let k = 0; k < 3; k++) line(g, [[x - thick * .9, s.y - 12 + k * 4], [x + thick * .9, s.y - 9 + k * 4]], '#bfa074', 2);
  }
}

// ---------- the sheet ----------
function outline(s, t) {
  const p = [], n = 28;
  for (let i = 0; i <= n; i++) { const u = i / n; p.push([s.x + s.w * u, s.y + Math.abs(sin(u * Math.PI * 4)) * s.h * .022]); }
  p.push([s.x + s.w - 3 + sin(t * .9) * 1.5, s.y + s.h * .5]);
  for (let i = n; i >= 0; i--) { const u = i / n; p.push([s.x + s.w * u, s.bottom + sin(u * 11 + t * 1.1) * 2.4 + sin(u * 23) * 1.6]); }
  p.push([s.x + 3 + sin(t * .8 + 1) * 1.5, s.y + s.h * .5]);
  return p;
}
export function sheet(g, s, fire, t, inside) {
  const heat = fire.heat + sin(t * 9) * .012 + sin(t * 23) * .01, edge = outline(s, t), blaze = clamp((heat - 1) / .32), warm = clamp(heat / .7);
  const mid = heat > 1 ? mix('#ffe5a3', '#fffef6', blaze) : mix('#7e3b1b', '#ffe3a0', warm), far = heat > 1 ? mix('#e88f3b', '#fff6de', blaze) : mix('#2f1a1d', '#df8234', warm);
  const c = g.createRadialGradient(s.cx + sin(t * 5) * s.w * .006, s.y + s.h * .66, s.h * .05, s.cx, s.y + s.h * .6, s.w * .66);
  c.addColorStop(0, mid); c.addColorStop(1, far);
  g.save();
  poly(g, edge); g.fillStyle = c; g.fill(); g.clip();
  for (let i = 0; i < 7; i++) { const x = s.x + s.w * (i + .6) / 7.3, k = sin(i * 2.1) * 8; curve(g, x, s.y, x + k + sin(t * .7 + i) * 3, s.y + s.h * .5, x - k, s.bottom + 4, i % 2 ? 'rgba(70,25,10,.09)' : 'rgba(255,244,210,.13)', s.w * .012); }
  inside?.();
  line(g, edge.slice(0, 29).map(([x, y]) => [x, y + 7]), 'rgba(90,35,12,.3)', 1.3);
  g.restore();
  for (let i = 0; i <= 4; i++) { const x = s.x + s.w * (i / 4 * .985 + .0075); g.fillStyle = '#d9b27c'; g.fillRect(x - 2.5, s.y - 8, 5, 15); }
  for (let i = 0; i < 4; i++) curve(g, s.x + s.w * i / 4, s.y, s.x + s.w * (i + .5) / 4, s.y + s.h * .012, s.x + s.w * (i + 1) / 4, s.y, '#d6b98a', 1.6);
}
// Several faint copies on top of each other: dark in the middle, soft at the rim. All the
// props share one outline, so two shadows melt into a single creature.
export function shadows(g, s, ids, states, fire, t) {
  const passes = 8, deep = fire.dark, thrown = states.map((p) => cast(p, fire.leap));
  if (!thrown.some(Boolean)) return thrown;
  g.fillStyle = mix('#170a0d', '#170a0d', 0, 1 - (1 - .965 * deep) ** (1 / passes));
  for (let i = 0; i < passes; i++) {
    g.beginPath();
    thrown.forEach((c, k) => {
      if (!c) return;
      const R = c.r * s.h, soft = (.8 + R * (.018 + .035 * (1 - deep))) * (1 - .65 * fire.leap) * Math.sqrt(i / passes) * 1.5;
      const X = s.cx + (c.x + (sin(t * 7.3) + sin(t * 11.9)) * .0035 * c.r) * s.h + Math.cos(i * 2.4) * soft, Y = s.y + (c.y + sin(t * 8.7) * .005 * c.r) * s.h + sin(i * 2.4) * soft;
      const co = Math.cos(c.a), si = sin(c.a), w = .011 + .012 * (1 - deep);
      for (const p of props[ids[k]].outline) {
        p.forEach(([x, y], n) => {
          const u = x + sin(y * 7 + t * 3.1 + k) * w, v = y + sin(x * 8 + t * 2.6 + k * 2) * w;
          const px = X + (u * co - v * si) * R, py = Y + (u * si + v * co) * R;
          if (n) g.lineTo(px, py); else g.moveTo(px, py);
        });
        g.closePath();
      }
    });
    g.fill();
  }
  return thrown;
}
export function creature(g, s, c, age, fire, t) {
  if (!c) return;
  const x = s.cx + c.x * s.h, y = s.y + c.y * s.h, e = Math.min(.055, c.r * .16) * s.h * (1 + fire.leap * .35), open = clamp((age - 9) / 7) * (t % 3.4 < .13 ? .08 : 1);
  g.globalAlpha = clamp(fire.dark * 1.3);
  for (const d of [-1, 1]) {
    oval(g, x + d * e * 1.35, y, e * 1.25, e * (.35 + open * .8), '#170a0d', d * .2);
    oval(g, x + d * e * 1.35, y, e * .85, e * .62 * open, mix('#e2923c', '#fff0bd', fire.heat), d * .25);
    if (open > .5) oval(g, x + d * e * 1.35 + sin(t * .9) * e * .3, y + e * .08, e * .2, e * .3, '#170a0d');
  }
  g.globalAlpha = 1;
}

// ---------- the pit ----------
export function prop(g, id, x, y, r, a, warm, held) {
  const p = props[id];
  g.save(); g.translate(x, y); g.rotate(a); g.scale(r, r);
  g.beginPath();
  for (const o of p.outline) { o.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.closePath(); }
  g.strokeStyle = held ? '#ffe9b0' : '#1a0f14'; g.lineWidth = held ? .16 : .13; g.lineJoin = 'round'; g.stroke();
  fill(g, mix(mix2(p.color, '#18203a', .45), p.color, warm));
  for (const [c, w, pts] of p.marks) line(g, pts, mix(mix2(c, '#18203a', .5), c, warm), w);
  g.restore();
}
const mix2 = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
export function rod(g, x, y, X, Y, held, size) {
  line(g, [[x, y], [X, Y]], '#1a0f14', 7 * size); line(g, [[x, y], [X, Y]], '#c08a4d', 3.6 * size);
  oval(g, X, Y, 10.5 * size, 10.5 * size, '#1a0f14'); oval(g, X, Y, 8 * size, 8 * size, held ? '#fff0bd' : ember);
  g.beginPath(); g.arc(X, Y, 4 * size, .6, 4.6); g.strokeStyle = ink; g.lineWidth = 1.7 * size; g.stroke();
}
export function floor(g, l, fire, t) {
  const heat = clamp(fire.heat, .1, 1.3), f = l.fire;
  glow(g, f.x, f.y - f.size, Math.max(l.w * .62, l.h * .52) * (1 + fire.leap * .12), '#ff8a32', .16 + heat * .42 + sin(t * 8) * .012);
  // The light fans out from the fire to the edges of the sheet.
  const c = g.createLinearGradient(0, f.y, 0, l.sheet.bottom);
  c.addColorStop(0, mix('#ffb45c', '#ffb45c', 0, .2 * heat)); c.addColorStop(1, mix('#ffb45c', '#ffb45c', 0, .05 * heat));
  poly(g, [[f.x - 8, f.y - 20], [l.sheet.x, l.sheet.bottom + 6], [l.sheet.x + l.sheet.w, l.sheet.bottom + 6], [f.x + 8, f.y - 20]]);
  g.fillStyle = c; g.fill();
}
export function beam(g, l, x, y, r, c) {
  if (!c) return;
  const X = l.sheet.cx + c.x * l.sheet.h, R = Math.min(c.r * l.sheet.h * .8, l.sheet.w * .6), b = l.sheet.bottom + 5;
  const s = g.createLinearGradient(0, y, 0, b);
  s.addColorStop(0, 'rgba(10,8,18,.34)'); s.addColorStop(1, 'rgba(10,8,18,.05)');
  poly(g, [[x - r * .5, y], [clamp(X - R, l.sheet.x, l.sheet.x + l.sheet.w), b], [clamp(X + R, l.sheet.x, l.sheet.x + l.sheet.w), b], [x + r * .5, y]]);
  g.fillStyle = s; g.fill();
}
export function flames(g, f, fire, t) {
  const { x, y, size: s } = f, heat = clamp(fire.heat, .08, 1.7), H = s * (.5 + heat * 1.25 + fire.leap * 1.1), W = s * (.42 + heat * .42 + fire.leap * .22);
  glow(g, x, y - H * .4, s * (2 + heat * 2.6), '#ffa040', .2 + .3 * clamp(heat));
  for (const [a, b] of [[-1, -.22], [1, -.2], [-.5, .1]]) { line(g, [[x - a * s * .95, y + s * .18], [x + a * s * .6, y + b * s]], '#120a0c', s * .3); line(g, [[x - a * s * .95, y + s * .16], [x + a * s * .6, y + b * s]], '#51301f', s * .2); }
  for (const [k, c, w, h] of [[0, '#e4531f', 1, 1], [1, '#ff9430', .72, .78], [2, '#ffd666', .46, .55], [3, '#fff8da', .22, .3]]) {
    const top = H * h * (1 + sin(t * (9 + k * 2) + k) * .07), v = W * w, lean = (sin(t * 5.1 + k * .7) + sin(t * 8.3)) * v * .16;
    g.beginPath(); g.moveTo(x - v, y);
    g.bezierCurveTo(x - v * 1.25, y - top * .4, x - v * .3 + lean, y - top * .55, x + lean * 1.6, y - top);
    g.bezierCurveTo(x + v * .45 + lean, y - top * .6, x + v * 1.2, y - top * .42, x + v, y);
    g.quadraticCurveTo(x, y + s * .16, x - v, y); g.closePath(); fill(g, c);
    if (k < 2) for (const d of [-1, 1]) { const tip = top * (.52 + sin(t * 7 + d * 2 + k) * .1); g.beginPath(); g.moveTo(x + d * v * .15, y); g.quadraticCurveTo(x + d * v * 1.35, y - tip * .4, x + d * v * .85, y - tip); g.quadraticCurveTo(x + d * v * 1.6, y - tip * .3, x + d * v * .9, y); g.closePath(); fill(g, c); }
  }
  for (let i = 0; i < 7 + heat * 9; i++) { const u = (t * (.35 + rand(i) * .4) + rand(i + 5)) % 1; oval(g, x + (rand(i + 7) - .5) * W * 2.4 + sin(t * 2 + i) * 8 * u, y - H * .5 - u * s * (2.4 + fire.leap * 2), 1.5 * (1 - u) + .3, 1.5 * (1 - u) + .3, mix('#ffd070', '#ffd070', 0, (1 - u) * clamp(heat + .2))); }
}
export function twigs(g, x, y, s) {
  for (let i = 0; i < 7; i++) { const a = -.5 + rand(i + 60) * 1, Y = y - (i % 4) * s * .17 + s * .2, X = x + (rand(i + 20) - .5) * s * .4, q = [Math.cos(a) * s * .8, sin(a) * s * .32]; line(g, [[X - q[0], Y - q[1]], [X + q[0], Y + q[1]]], '#150b0c', s * .19); line(g, [[X - q[0], Y - q[1]], [X + q[0], Y + q[1]]], i % 2 ? '#b27a45' : '#8d5c35', s * .115); line(g, [[X + q[0] * .3, Y + q[1] * .3], [X + q[0] * .6, Y - s * .2]], '#a06c3c', s * .06); }
}
export function twig(g, x, y, s, a) { g.save(); g.translate(x, y); g.rotate(a); line(g, [[-s, 0], [s, 0]], '#c98f55', s * .22); line(g, [[0, 0], [s * .5, -s * .5]], '#c98f55', s * .15); g.restore(); }

// ---------- the audience ----------
// How everyone feels, from what just happened. All between 0 and 1.
export function mood(a, part = 0) {
  if (!a) return { gasp: 0, huddle: 0, yawn: 0, squint: 0, flinch: 0, scare: 0, stare: 0 };
  const env = (k, hold, out) => { const n = Math.max(0, a.since(k) + part); return n === Infinity ? 0 : clamp(1 - (n - hold) / out) * clamp(n / 1.5 + .4); };
  const yawn = Math.max(0, a.since('yawn') + part);
  return { gasp: env('gasp', 12, 12), huddle: clamp((a.tension - .15) / .6), yawn: yawn < 38 ? sin(yawn / 38 * Math.PI) ** .6 : 0, squint: env('squint', 20, 10), flinch: env('flinch', 34, 40), stare: env('creature', 20, 20), jolt: clamp(1 - (a.since('gasp') + part) / 5) };
}
function badger(g, x, y, s, m, t, heat, asleep) {
  const hop = m.gasp * .22 + m.jolt * .2 || 0, shake = m.huddle * sin(t * 41) * .018, blink = t % 4.1 < .14;
  g.save(); g.translate(x + shake * s, y - hop * s); g.scale(s, s * (1 + m.yawn * .06));
  const lit = clamp(heat) * .5, fur = mix('#38415c', '#8d7068', lit), dark = mix('#0b0f1d', '#2a1517', lit), pale = mix('#b9c4dc', '#ffe3ba', lit * 1.5);
  // Round body, two paws holding on.
  g.beginPath(); g.moveTo(-.95, 2.1); g.bezierCurveTo(-1.25, .7, -.8, .1, 0, .1); g.bezierCurveTo(.8, .1, 1.25, .7, .95, 2.1); g.closePath(); fill(g, fur);
  oval(g, 0, 1.4, .5, .75, dark);
  if (m.gasp > .1) for (let i = -3; i <= 3; i++) poly(g, [[i * .26 - .12, .24], [i * .32, -.2 * m.gasp - .78 + Math.abs(i) * .13], [i * .26 + .12, .24]]), fill(g, fur);
  for (const d of [-1, 1]) { oval(g, d * .62, -.5, .2, .2, dark); oval(g, d * .62, -.52, .11, .11, pale); }
  g.beginPath(); g.moveTo(-.74, -.2); g.bezierCurveTo(-.72, -.82, .72, -.82, .74, -.2); g.bezierCurveTo(.72, .22, .34, .3, .26, .56); g.quadraticCurveTo(0, .76, -.26, .56); g.bezierCurveTo(-.34, .3, -.72, .22, -.74, -.2); g.closePath(); fill(g, pale);
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * .2, -.66); g.quadraticCurveTo(d * .62, -.56, d * .62, -.16); g.quadraticCurveTo(d * .5, .2, d * .2, .42); g.quadraticCurveTo(d * .24, -.1, d * .2, -.66); g.closePath(); fill(g, dark); }
  const shut = asleep || blink && m.gasp < .3 || m.yawn > .25;
  for (const d of [-1, 1]) {
    const ey = -.12, ex = d * .4, r = .115 + m.gasp * .13 + m.huddle * .035 + m.stare * .03;
    if (shut) curve(g, ex - .11, ey, ex, ey + .09, ex + .11, ey, '#f6dfb0', .045);
    else { oval(g, ex, ey, r, r, '#fff3cf'); oval(g, ex, ey + .02 + r * .15, .062 - m.gasp * .02, .066 - m.gasp * .02, '#0b0a12'); }
  }
  if (m.yawn > .1 || m.gasp > .2) { const o = Math.max(m.yawn * .3, m.gasp * .17); oval(g, 0, .62 + o * .5, .13 + o * .45, o, '#2a0d12'); if (m.yawn > .5) oval(g, 0, .68 + o * .8, .14, .1, '#d9707a'); }
  oval(g, 0, .45, .15, .105, '#0c0911'); oval(g, -.04, .42, .04, .025, '#8b93ad');
  if (m.squint > .15) for (const d of [-1, 1]) { oval(g, d * .36, -.08, .27, .2, dark, d * .4); for (let i = -1; i < 2; i++) line(g, [[d * .24 + i * .09, -.2], [d * .2 + i * .09, -.29]], pale, .035); }
  else for (const d of [-1, 1]) oval(g, d * (.82 - m.huddle * .3), .92 - m.huddle * .16, .2, .15, dark);
  g.restore();
}
function moth(g, x, y, s, m, t, seed, asleep) {
  const flap = asleep ? .35 : m.gasp > .3 ? 1 : .55 + .45 * Math.abs(sin(t * (15 - m.huddle * 7) + seed)), wide = .17 + m.gasp * .1 + m.stare * .03;
  g.save(); g.translate(x, y); g.rotate(sin(t * 1.7 + seed) * .14); g.scale(s, s);
  for (const d of [-1, 1]) {
    g.save(); g.scale(d * flap, 1);
    g.beginPath(); g.moveTo(.05, -.1); g.bezierCurveTo(.5, -1.1, 1.35, -.85, 1.2, -.2); g.quadraticCurveTo(1.05, .15, .1, .2); g.closePath(); fill(g, '#cdb794');
    g.beginPath(); g.moveTo(.08, .1); g.bezierCurveTo(.8, .15, 1.0, .75, .55, .95); g.quadraticCurveTo(.2, .8, .05, .25); g.closePath(); fill(g, '#a98d70');
    oval(g, .85, -.42, .16, .16, '#6a4a45'); oval(g, .85, -.42, .07, .07, '#ffe3a6'); g.restore();
    curve(g, d * .08, -.42, d * .2, -.8, d * .45, -.85, '#e8d3a6', .06);
  }
  oval(g, 0, .15, .2, .5, '#e9d8b4'); oval(g, 0, -.28, .26, .24, '#f5e8c8');
  for (const d of [-1, 1]) if (asleep) curve(g, d * .13 - .07, -.28, d * .13, -.22, d * .13 + .07, -.28, ink, .05); else { oval(g, d * .13, -.29, wide * .75, wide * .75, '#1b1220'); oval(g, d * .13 - .03, -.33, .035, .035, '#fff'); }
  if (m.gasp > .2) oval(g, 0, -.1, .05, .07, '#1b1220');
  g.restore();
}
// Nobody mentions it.
function other(g, x, top, bottom, s, m, t) {
  const back = m.flinch, sway = sin(t * .37) * s * .08, X = x + back * s * 1.1, y = top + back * s * .5 + sin(t * .5) * 2, c = '#060b18';
  g.beginPath(); g.moveTo(x - s * .55, bottom); g.bezierCurveTo(X - s * .75, y + s * 3, X - s * .2, y + s * 2, X - s * .22 + sway, y + s * .9);
  g.bezierCurveTo(X - s * .62 + sway, y + s * .5, X - s * .4 + sway, y - s * .1, X + sway, y - s * .1); g.bezierCurveTo(X + s * .4 + sway, y - s * .1, X + s * .62 + sway, y + s * .5, X + s * .22 + sway, y + s * .9);
  g.bezierCurveTo(X + s * .2, y + s * 2, X + s * .75, y + s * 3, x + s * .55, bottom); g.closePath(); fill(g, c);
  for (const d of [-1, 1]) { line(g, [[X + sway + d * s * .18, y], [X + sway + d * s * .4, y - s * .42], [X + sway + d * s * .3, y - s * .75]], c, s * .07); line(g, [[X + sway + d * s * .4, y - s * .42], [X + sway + d * s * .68, y - s * .6]], c, s * .06); }
  const shut = t % 7.3 < .22 && !back, e = s * (.062 + back * .13 + m.stare * .012);
  for (const d of [-1, 1]) if (shut) line(g, [[X + sway + d * s * .19 - e, y + s * .32], [X + sway + d * s * .19 + e, y + s * .32]], '#6f7f9f', 1); else { oval(g, X + sway + d * s * .19, y + s * .32, e, e * 1.15, '#dfe9f5'); if (back > .1) oval(g, X + sway + d * s * .19, y + s * .32, e * .3, e * .35, c); }
  if (back > .05) for (const d of [-1, 1]) for (let i = 0; i < 4; i++) line(g, [[X + sway + d * s * .75, y + s * 1.6], [X + sway + d * s * (.42 - i * .09), y + s * (.72 + i * .02) + (1 - back) * s]], '#0d1730', s * .06);
}
export function audience(g, l, m, t, heat, asleep) {
  const s = l.sheet, u = l.size, side = !l.tall && s.x > 120 * u, H = m.huddle;
  const T = side ? { x: s.x + s.w + Math.min(s.x * .62, 150 * u), y: s.y - 6 * u, s: 40 * u } : { x: s.x + s.w * .83, y: Math.max(56, s.y - 112 * u), s: 28 * u };
  other(g, T.x, T.y, side ? s.bottom + 20 : s.bottom - 12, T.s, m, t);
  const B = side ? { x: s.x - Math.min(s.x * .52, 120 * u) + H * 12, y: s.bottom - 62 * u, s: 46 * u } : { x: s.x + s.w * (.2 + H * .05), y: s.y - 31 * u + H * 9 * u, s: 34 * u };
  badger(g, B.x, B.y, B.s, m, t, heat, asleep);
  if (side) for (const [x, y, w] of [[T.x, s.bottom + 20, T.s * .8], [B.x, B.y + B.s * 2.1, B.s * 1.15]]) {
    oval(g, x, y + 1, w, 6 * u, '#0a1220');
    for (let i = 0; i < 13; i++) { const X = x + (i / 6 - 1) * w; curve(g, X, y + 5 * u, X, y - 4 * u, X + (rand(i) - .5) * 9, y - (5 + rand(i + 8) * 11) * u, '#0a1220', 2.6); }
  }
  return () => [0, 1].forEach((i) => { // the moths fly in front of everything
    const far = side ? { x: s.x - 20 * u + i * 34 * u, y: s.y + s.h * .12 + i * 40 * u } : { x: s.x + s.w * (.45 + i * .15), y: s.y - (38 + i * 24) * u };
    const x = far.x + sin(t * (1.3 + i * .4) + i * 3) * 17 * u, y = far.y + sin(t * (2.1 + i * .3) + i) * 9 * u - m.gasp * 26 * u, k = H * (1 - m.gasp);
    moth(g, x + (B.x + (i ? .55 : -.5) * B.s - x) * k, y + (B.y - (.86 - i * .1) * B.s - y) * k, (11 + i * 2) * u * (l.tall ? 1.05 : 1.2), m, t, i * 2.2, asleep);
  });
}

// ---------- eyes in the grass ----------
export function eyes(g, x, y, s, wide, t, seed, color = '#ffd98a') {
  const blink = wide < .3 && (t + seed * 1.7) % (3.2 + seed % 2) < .15, h = s * (blink ? .06 : .36 + wide * .62), w = s * (.62 + wide * .22);
  if (wide > .05) glow(g, x, y, s * (3 + wide * 2.5), color, .34 * wide);
  for (const d of [-1, 1]) {
    oval(g, x + d * s * (.8 + wide * .1), y, w, h, mix('#8d8f8c', color, .4 + wide * .6), d * -.1 * (1 - wide));
    if (!blink) oval(g, x + d * s * (.8 + wide * .1), y - h * .28, s * (.24 - wide * .04), Math.min(h * .72, s * .32), '#0a0c16');
  }
}
export function seat(l, i, aside) {
  const top = l.grass - 8 * l.size, deep = l.h - top - 58 * l.size, row = i % 4, u = (Math.floor(i / 4) * .618034 + row * .37 + .12) % 1;
  let x = (u - .5) * (l.w - 70);
  if (aside && Math.abs(x) < 84 * l.size) x += Math.sign(x || 1) * 84 * l.size; // room for yours
  return [l.w / 2 + clamp(x, -l.w / 2 + 34, l.w / 2 - 34), top + deep * row / 3, (5.2 + row * .9) * l.size];
}
export function grass(g, l, t) {
  for (let i = 0; i < l.w / 9; i++) { const x = i * 9 + rand(i) * 7, h = (9 + rand(i + 50) * 22) * l.size, y = l.h + 2; curve(g, x, y, x + 2, y - h * .6, x + (rand(i + 3) - .5) * 16 + sin(t * .8 + i * .4) * 2.5, y - h, i % 3 ? '#0b1a22' : '#12303a', 2.4); }
}
// The fuse along the hem: how much of the thirty seconds is left.
export function fuse(g, s, left, t, size) {
  const y = s.bottom + 13 * size, x = s.x + s.w * .04, w = s.w * .92, X = x + w * left;
  line(g, [[x, y], [x + w, y]], 'rgba(8,8,16,.65)', 4 * size);
  if (left <= 0) return;
  line(g, [[x, y], [X, y]], '#e6c48c', 3 * size);
  glow(g, X, y, 17 * size, '#ffb040', .8); oval(g, X, y, 3.4 * size + sin(t * 30), 3.4 * size, '#fff6d0');
}
