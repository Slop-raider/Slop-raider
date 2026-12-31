// Each film is a list of shots, [start second, draw(pen, second)], on a 640 x 480 frame.
// `cues` say what could make a noise when: only the house players ever look at them.
import { TAU, arc, between, bop, clamp, ease, eyes, go, hash, lin, mouth, part, ring, stepping, toon } from './pen.mjs';
import { card } from './reel.mjs';

// ---------- things every film borrows ----------
export const shake = (p, amount, t, fn) => p.at(Math.sin(t * 71) * amount, Math.cos(t * 57) * amount * 0.8, 0, 1, 1, fn);
// Closer in, around a point that stays put.
export const zoom = (p, z, x, y, fn) => p.at(x, y, 0, z, z, () => p.at(-x, -y, 0, 1, 1, fn));
export const star = (p, x, y, r, a = 1) => { if (a > 0) p.fade(a, () => { for (let i = 0; i < 9; i++) { const v = (i / 9) * TAU + 0.2, far = 1.05 + (i % 2) * 0.35; p.line([x + Math.cos(v) * r * 0.55, y + Math.sin(v) * r * 0.55, x + Math.cos(v) * r * far, y + Math.sin(v) * r * far], 1, 4); } }); };
export const puffs = (p, x, y, t, at, n = 6, size = 1, tone = 0.85) => { const v = (t - at) / 0.9; if (v > 0 && v < 1) p.fade(0.8 * (1 - v), () => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + 0.2; p.dot(x + Math.cos(a) * 70 * size * ease(v), y - Math.sin(a) * 26 * size * v - 4, (7 + 9 * hash(i, 3)) * size * (0.7 + v), tone, null); } }); };
export const shards = (p, x, y, t, at, n = 9, size = 1, tone = 0.95) => {
  const v = t - at;
  if (v > 0 && v < 1.4) for (let i = 0; i < n; i++) { const a = -Math.PI * (0.1 + 0.8 * hash(i, 11)), sp = (110 + 170 * hash(i, 12)) * size, X = x + Math.cos(a) * sp * v, Y = Math.min(y, y + Math.sin(a) * sp * v + 420 * v * v); p.at(X, Y, i + v * 9 * (Y < y ? 1 : 0), 1, 1, () => p.poly([-6 * size, 5 * size, 0, -8 * size, 7 * size, 4 * size], tone, 0.05, 2)); }
};
export const heart = (p, x, y, r, tone = 0.95) => p.at(x, y, 0, r / 16, r / 16, () => { const c = p.c; c.beginPath(); c.moveTo(0, 14); c.bezierCurveTo(-26, -4, -14, -20, 0, -7); c.bezierCurveTo(14, -20, 26, -4, 0, 14); c.closePath(); p.done(tone, 0.05, 3); });
export const moonFace = (p, x, y, r, eye = 'dot', gob = 'smile', look = [0, 0]) => {
  p.glow(x, y, r * 2.4, 0.9, 0.35); p.dot(x, y, r, 0.9, 0.05);
  for (const [u, v, s] of [[-0.45, 0.4, 0.18], [0.55, -0.5, 0.13], [0.6, 0.35, 0.1], [-0.6, -0.4, 0.09]]) p.oval(x + u * r, y + v * r, r * s, r * s * 0.75, 0.78, null);
  eyes(p, x, y - r * 0.12, r * 0.32, eye, { r: r * 0.11, look }); mouth(p, x, y + r * 0.42, gob, r * 0.26);
};
export const bubbles = (p, x, y, t, n = 7, spread = 40) => { for (let i = 0; i < n; i++) { const v = (t * (0.35 + hash(i, 2) * 0.3) + hash(i, 1)) % 1; p.fade(1 - v, () => p.dot(x + (hash(i, 3) - 0.5) * spread + Math.sin(t * 3 + i) * 6, y - v * 190, 3 + hash(i, 4) * 7, null, 0.95, 2.5)); } };
export const stars = (p, n = 30, down = 180) => { for (let i = 0; i < n; i++) p.dot(hash(i, 1) * 640, hash(i, 2) * down, 1 + hash(i, 3) * 1.3, 0.9); };

// ---------------------------------------------------------------- the cowboy
const cowhat = (tone) => (p) => { p.blob([-16, -14, -18, -40, -5, -37, 0, -42, 14, -40, 17, -14], tone); p.blob([-38, -20, -24, -11, 24, -11, 38, -20, 28, -5, -28, -5], tone); };
const cowboy = (p, o) => toon(p, { coat: 0.55, legs: 0.3, sleeve: 0.92, hat: cowhat(0.22), chest: (q, top) => { q.blob([-10, top - 6, 18, top - 6, 5, top + 14], 0.12, null); q.poly([4, -14, 9, -6, 4, 2, -1, -6], 1, 0.05, 2); }, ...o });
const outlaw = (p, o) => toon(p, { s: 1.75, coat: 0.12, legs: 0.1, sleeve: 0.12, fat: 1.45, skin: 0.8, noseTone: 0.62, nose: 1.3, hat: cowhat(0.06), face: (q) => q.blob([-20, 4, 20, 4, 22, 24, 6, 34, -16, 24], 0.1, null), mouth: 'grit', eye: 'angry', ...o });
function horse(p, x, y, t, run) {
  const a = t * 15, up = run ? Math.abs(Math.sin(a)) * 12 : 0;
  p.fade(0.3, () => p.oval(x, y + 2, 92, 8, 0.05, null));
  p.at(x, y - up, run ? Math.sin(a) * 0.05 : 0, 1, 1, () => {
    const legs = (far) => [-46, 44].forEach((lx, i) => { const v = run ? a + i * 1.4 + far : 0, X = lx + (far ? 9 : -5); p.hose(X, -52, X + (run ? Math.sin(v) * 34 : 0), -4 - (run ? Math.max(0, Math.cos(v)) * 16 : 0), run ? Math.sin(v) * 9 : 0, 11, far ? 0.4 : 0.55); });
    legs(1);
    p.hose(-64, -84, -98, -46 + Math.sin(t * 7) * 8, 16, 12, 0.12);
    p.blob([-74, -52, -72, -98, -20, -94, 24, -100, 70, -98, 74, -56, 30, -42, -30, -42], 0.55);
    p.blob([44, -62, 60, -132, 76, -150, 96, -140, 84, -96, 74, -56], 0.55);
    p.blob([66, -132, 80, -158, 108, -146, 134, -118, 122, -104, 92, -116], 0.6);
    p.poly([76, -152, 78, -176, 92, -154], 0.55); p.line([72, -150, 56, -128, 46, -98], 0.1, 11);
    p.oval(95, -136, 3.5, 5.5, 0.05, null); p.oval(124, -116, 2.5, 3.5, 0.05, null);
    legs(0);
    p.blob([-24, -94, 22, -96, 24, -66, 0, -58, -22, -66], 0.2);
  });
}
function saloon(p, t, lamp) {
  p.wash(0.36); for (let x = 0; x < 660; x += 44) p.line([x, 0, x, 372], 0.28, 3);
  p.wash(0.25, -20, 372, 680, 120); for (let i = -6; i < 12; i++) p.line([320 + i * 46, 372, 320 + i * 96, 490], 0.2, 2.5);
  p.box(70, 60, 120, 80, 0.75, 4); p.text('NO', 130, 86, 26, 0.1, { font: '700' }); p.text('SINGING', 130, 114, 20, 0.1, { font: '700' });
  if (lamp) p.at(520, -10, ring(t, 6, 0.8, 0.5) * 0.12, 1, 1, () => { p.line([0, 0, 0, 86], 0.05, 4); candles(p, 86); });
}
const candles = (p, y) => { p.box(-60, y, 120, 12, 0.15, 6); for (const x of [-48, 0, 48]) { p.box(x - 5, y - 20, 10, 22, 0.95, 2); p.glow(x, y - 26, 34, 1, 0.8); } };
function pianist(p, x, y, t, scared) {
  p.box(x + 20, y - 128, 96, 128, 0.16, 5); p.box(x + 6, y - 76, 40, 14, 0.95, 2); for (let i = 0; i < 4; i++) p.line([x + 12 + i * 9, y - 76, x + 12 + i * 9, y - 68], 0.05, 4);
  p.box(x - 26, y - 32, 40, 9, 0.3); p.line([x - 20, y - 24, x - 22, y], 0.05, 4); p.line([x + 8, y - 24, x + 10, y], 0.05, 4);
  const h = Math.sin(t * 16) * 5;
  toon(p, { x: x - 8, y: y - 2, s: 0.86, coat: 0.7, legs: 0.15, crouch: 0.55, R: scared ? [14, -30] : [34, 14 + h], L: scared ? [-14, -28] : [46, 12 - h], eye: scared ? 'wide' : 'happy', mouth: scared ? 'o' : 'smile', hat: (q) => { q.box(-20, -33, 40, 14, 0.1, 4); q.oval(2, -19, 26, 4, 0.1); } });
}
const batwing = (p, side, open) => p.at(320 + side * 88, 236, 0, -side * clamp(1 - open, 0.12, 1), 1, () => { p.box(0, 0, 86, 108, 0.62, 5); for (let y = 14; y < 96; y += 13) p.line([11, y, 75, y], 0.3, 4); });
const glass = (p, x, y, full = 1) => p.at(x, y, 0, 1, 1, () => { p.poly([-11, -30, 11, -30, 8, 0, -8, 0], 0.72); if (full > 0) p.poly([-8.5 - full * 1.5, -4 - 21 * full, 8.5 + full * 1.5, -4 - 21 * full, 7, -2, -7, -2], 1, null); });
const milk = (p) => p.blob([0, 5, 8, 3, 18, 6, 17, 11, 4, 10], 1, 0.05, 1.5);

export const cowboyFilm = {
  key: 'cowboy', name: 'The Thirsty Stranger', line: 'He rode a long way for this drink.', tint: ['#1c0f07', '#ffe2ab'], iris: [320, 290],
  cues: [[0.4, 'step'], [0.8, 'step'], [1.2, 'step'], [1.6, 'step'], [2, 'step'], [2.4, 'step'], [3.7, 'thud'], [5, 'bang'], [6.05, 'thud'], [6.7, 'step'], [7.2, 'step'], [7.7, 'step'], [10.9, 'slide'], [12.35, 'crash'], [13.1, 'slide'], [15.6, 'wet'], [16.2, 'wet'], [16.8, 'squeak'], [18.2, 'thud'], [18.9, 'thud'], [19.6, 'thud'], [23.4, 'fall'], [24.5, 'bang'], [26, 'kiss'], [27.1, 'crash']],
  shots: [
    [0, (p, t) => {
      p.sky(0.2, 0.62, 0, 340); stars(p);
      moonFace(p, 400, 92, 48, t > 2.1 && t < 2.5 ? 'happy' : 'dot', t > 3.6 ? 'o' : 'smile', [lin(t, 0, 3, -1, -0.2), 0.8]);
      p.poly([0, 340, 0, 250, 70, 246, 90, 300, 160, 306, 190, 340], 0.36, null); p.poly([300, 340, 330, 262, 400, 258, 420, 340], 0.4, null);
      p.wash(0.52, -20, 336, 680, 160); p.line([0, 337, 640, 337], 0.3, 3);
      for (const [x, y, s] of [[90, 372, 1], [268, 350, 0.55]]) p.at(x, y, 0, s, s, () => { p.hose(0, 0, 0, -90, 0, 20, 0.32); p.hose(0, -36, 28, -66, 14, 13, 0.32); p.hose(0, -26, -28, -52, -14, 13, 0.32); });
      p.box(480, 190, 190, 190, 0.34); p.box(462, 158, 210, 44, 0.7, 3); p.text('SALOON', 560, 181, 32, 0.08, { font: '700' }); p.box(530, 270, 70, 110, 0.85); for (const x of [530, 566]) p.box(x, 296, 34, 52, 0.5);
      const x = lin(t, 0, 2.7, -120, 300) + ease(part(t, 2.7, 3)) * 14, stop = t > 2.75;
      horse(p, x, 430, t, !stop);
      if (!stop) for (let i = 0; i < 4; i++) p.fade(0.5 - i * 0.1, () => p.dot(x - 90 - i * 28 - (t * 90) % 28, 424 - i * 5, 9 + i * 4, 0.8, null));
      const off = part(t, 3.2, 3.7), bounce = stop ? 0 : Math.abs(Math.sin(t * 15)) * 12;
      if (off <= 0) cowboy(p, { x, y: 372 - bounce, s: 0.95, shadow: 0, feet: [[6, 14], [14, 20]], R: [34, 12], L: [26, 18], lean: stop ? 0 : 0.14 });
      else cowboy(p, { x: x + off * 104, y: lin(off, 0, 1, 372, 444), up: arc(off) * 60, s: 0.95, shadow: 0, crouch: bop(t, 3.7, 0.25) * 0.9, R: off < 1 ? [28, -20] : [20, 24], L: off < 1 ? [-28, -20] : [-14, 26] });
      puffs(p, x + 104, 446, t, 3.7, 5, 0.7);
    }],
    [4.2, (p, t) => shake(p, bop(t, 5, 0.3) * 9 + bop(t, 6.05, 0.2) * 5, t, () => {
      saloon(p, t, true);
      p.box(228, 128, 184, 250, 0.12, 4); p.sky(0.2, 0.55, 132, 372, 236, 168); moonFace(p, 372, 172, 17);
      const open = t < 5 ? 0 : t < 5.12 ? part(t, 5, 5.12) * 0.95 : Math.abs(Math.cos((t - 5.1) * 3.3)) * 0.95 * Math.exp(-(t - 5.1) * 0.55);
      const walk = part(t, 6.35, 8), hurt = between(t, 6.05, 6.5);
      const man = () => cowboy(p, { x: lin(walk, 0, 1, 322, 432) + ring(t, 6.05, 2, 5) * 10, y: lin(walk, 0, 1, 376, 446), s: lin(walk, 0, 1, 1.12, 1.5), walk: stepping(t, 6.35, 8, 11.5), feet: between(t, 4.95, 5.35) ? [[-9, 0], [34, -40]] : undefined, lean: t < 5.4 ? -0.16 * bop(t, 4.95, 0.45) : bop(t, 6.05, 0.4) * 0.5, eye: hurt ? 'x' : 'angry', mouth: hurt ? 'o' : 'flat', R: [22, 26] });
      if (t >= 5) { if (t < 6.02) man(); } else p.fade(0.75, () => toon(p, { x: 322, y: 376, s: 1.12, coat: 0.08, sleeve: 0.08, legs: 0.08, skin: 0.1, eye: 'dot', mouth: 'none', hat: cowhat(0.06) }));
      batwing(p, -1, open); batwing(p, 1, open);
      if (t >= 6.02) man();
      star(p, 322, 300, 70, bop(t, 5, 0.35)); star(p, 320, 250, 34, bop(t, 6.05, 0.3));
      pianist(p, 60, 430, t, t > 5);
    })],
    [8.1, card('“Give me the strongest thing you’ve got.”')],
    [10, (p, t) => {
      saloon(p, t);
      for (const y of [40, 128]) p.box(200, y, 360, 12, 0.2);
      for (let i = 0; i < 10; i++) { const h = 40 + hash(i, 4) * 18; p.box(214 + i * 35, (i % 2 ? 40 : 128) - h, 17, h, 0.3 + hash(i, 5) * 0.55, 5); }
      const lob = between(t, 10.5, 10.95) || between(t, 12.75, 13.15), oops = between(t, 12.3, 13);
      toon(p, { x: 92, y: 330, s: 1.35, coat: 0.95, legs: 0.2, shadow: 0, R: lob ? [48, 6] : [26, 12], L: [-20, 20], eye: oops ? 'wide' : 'dot', mouth: 'flat', look: [1, 0], face: (q) => q.blob([0, 6, 10, 2, 24, 8, 10, 12], 0.1, null) });
      const drink = part(t, 15.1, 15.4) - part(t, 17.1, 17.4), gulp = Math.max(...[15.6, 16.1, 16.6].map((a) => bop(t, a, 0.3))), got = t > 14.05, full = clamp(1 - (t - 15.5) / 1.3), reach = between(t, 11.2, 12.2) || t > 13.6;
      cowboy(p, { x: 430, y: 396, s: 1.5, f: -1, shadow: 0, up: gulp * 5, tilt: drink * -0.35, R: drink > 0.1 ? [24, -12 + (1 - drink) * 30] : reach ? [44, 6] : [24, 22], hold: got ? (q) => glass(q, 4, 14, full) : null, eye: t > 17.1 ? 'happy' : oops ? 'wide' : drink > 0.5 ? 'shut' : 'dot', mouth: t > 17.1 ? 'smile' : oops ? 'o' : 'flat', face: t > 16.9 ? milk : null });
      p.box(-20, 296, 590, 26, 0.72, 4); p.box(-10, 322, 566, 170, 0.24); for (let x = 30; x < 530; x += 88) p.box(x, 344, 66, 110, 0.3, 4);
      const one = part(t, 10.9, 12), f = t - 12;
      if (t > 10.9 && one < 1) glass(p, lin(one, 0, 1, 140, 574), 298); else if (one >= 1 && f < 0.35) p.at(574 + f * 90, 298 + 1300 * f * f, f * 5, 1, 1, () => glass(p, 0, 0));
      shards(p, 602, 460, t, 12.35, 11); star(p, 602, 450, 34, bop(t, 12.35, 0.3));
      if (between(t, 13.1, 14.05)) glass(p, lin(1 - (1 - part(t, 13.1, 14.05)) ** 1.6, 0, 1, 140, 366), 298);
      for (const a of [10.9, 13.1]) if (between(t, a, a + 0.8)) p.fade(0.6, () => { const x = lin(t, a, a + 1.1, 140, 574); for (const y of [276, 286]) p.line([x - 60, y, x - 20, y], 1, 2.5); });
    }],
    [17.7, (p, t) => {
      const stomp = [18.2, 18.9, 19.6].reduce((n, a) => n + bop(t, a, 0.25), 0), v = part(t, 17.9, 19.6);
      shake(p, stomp * 9, t, () => {
        saloon(p, t); p.box(-20, 330, 200, 22, 0.72); p.box(-10, 352, 176, 150, 0.24); glass(p, 120, 332 - stomp * 14, 0);
        cowboy(p, { x: 226, y: 436, s: 1.3, eye: v >= 1 ? 'wide' : 'dot', mouth: v >= 1 ? 'o' : 'smile', face: milk, look: [0.6, -0.8], tilt: go(t, 18.6, 19.6, 0, -0.25) });
        outlaw(p, { x: lin(v, 0, 1, 760, 470), y: 446, f: -1, walk: v < 1 ? t * 4.5 : null, R: [26, 30], look: [0.5, 0.7] });
      });
    }],
    [20.1, card('“That was MY milk.”', 48)],
    [21.4, (p, t) => { // eyes
      const second = t > 22.4, a = second ? 22.4 : 21.4, z = 1 + part(t, a, a + 1) * 0.12, twitch = bop(t % 0.5, 0.1, 0.1) * 5;
      p.wash(second ? 0.62 : 0.94);
      p.at(320, 240, 0, z, z, () => p.at(-320, -240, 0, 1, 1, () => {
        if (second) {
          p.box(-60, -80, 760, 170, 0.06); eyes(p, 320, 236, 130, 'dot', { r: 26, look: [Math.sin(t * 7) * 0.6, 0] });
          p.line([80, 138, 262, 184 + twitch], 0.05, 34); p.line([560, 138, 378, 184 + twitch], 0.05, 34); p.oval(320, 326, 78, 56, 0.5); p.blob([-60, 420, 120, 396, 320, 380, 520, 396, 700, 420, 700, 600, -60, 600], 0.08);
        } else {
          p.box(-60, -80, 760, 160, 0.22); eyes(p, 320, 240, 120, 'wide', { r: 30, look: [Math.sin(t * 9) * 0.4, 0] }); p.oval(320, 336, 58, 46, 0.9); p.blob([190, 420, 320, 384, 450, 420, 320, 450], 1);
          p.oval(530, lin(part(t, 21.7, 22.4), 0, 1, 130, 300), 9, 14, 1);
        }
      }));
    }],
    [23.3, (p, t) => shake(p, bop(t, 27.1, 0.5) * 12, t, () => {
      saloon(p, t);
      const drawn = t > 24.5, near = go(t, 25.1, 25.8, 0, 1), kiss = between(t, 25.95, 26.4), landed = t > 27.1;
      const flowers = (q) => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.42, X = Math.cos(a) * 34, Y = Math.sin(a) * 40; q.line([0, 0, X, Y], 0.3, 3.5); q.dot(X, Y, 9, 0.98, 0.05, 2.5); q.dot(X, Y, 3, 0.4); } };
      pianist(p, 40, 430, t, true);
      cowboy(p, { x: 230 + near * 24, y: 440, s: 1.4, eye: kiss ? 'happy' : drawn ? 'wide' : 'angry', mouth: near > 0.9 ? 'smile' : drawn ? 'o' : 'flat', face: milk, R: drawn && !near ? [42, 0] : [24, 20], hold: drawn && !near ? (q) => q.blob([-4, 4, 2, -14, 18, -20, 32, -14, 20, -10, 8, 2], 0.85) : null });
      outlaw(p, { x: 474 - near * 88, y: 446, f: -1, eye: kiss ? 'shut' : drawn ? 'happy' : 'angry', mouth: kiss ? 'o' : drawn ? 'smile' : 'grit', lean: near * 0.3, R: drawn ? [36, near * 26] : [18, 26], hold: drawn ? flowers : null });
      star(p, 420, 300, 60, bop(t, 24.5, 0.3)); if (t > 26) p.fade(1 - part(t, 26.8, 27.3), () => heart(p, 325, 230 - (t - 26) * 40, 16));
      if (t > 26.75) { const y = landed ? 372 : lin(t, 26.75, 27.1, -90, 372); p.at(66, y - 60, landed ? 0.2 : 0, 1, 1, () => candles(p, 0)); }
      puffs(p, 70, 440, t, 27.1, 8, 1.3); star(p, 70, 330, 80, bop(t, 27.1, 0.35));
    })],
  ],
};

// ---------------------------------------------------------------- the submarine
const subShape = (p, x, y, tilt, s, t) => p.at(x, y, tilt, s, s, () => {
  p.box(-24, -104, 60, 60, 0.45, 8); p.line([10, -104, 10, -142, 30, -142], 0.05, 13); p.line([10, -104, 10, -142, 30, -142], 0.6, 7);
  p.oval(-150, 0, 8, Math.abs(Math.cos(t * 16) * 30) + 6, 0.8); p.poly([-150, 0, -104, -40, -104, 40], 0.3);
  p.blob([-140, 0, -110, -54, 0, -62, 104, -54, 142, -2, 104, 54, 0, 60, -110, 54], 0.5); p.blob([-96, -30, 0, -48, 96, -34, 96, -24, 0, -36, -96, -20], 0.7, null);
  for (const wx of [-60, 0, 60]) { p.dot(wx, 0, 20, 0.95); p.dot(wx, 0, 13, 0.75, 0.05, 2.5); }
  for (let i = -5; i < 6; i++) p.dot(i * 20, 40 - Math.abs(i) * 2, 2.2, 0.15);
});
const fish = (p, x, y, s, eye) => p.at(x, y, 0, -s, s, () => { p.poly([-26, 0, -48, -18, -44, 16], 0.75); p.blob([-32, 0, -8, -24, 26, -14, 38, 2, 24, 16, -8, 20], 0.75); eyes(p, 20, -5, 6, eye, { r: 3, look: [0.4, 0] }); mouth(p, 29, 7, 'frown', 5); });
const captainHat = (p) => { p.blob([-26, -12, -30, -34, 0, -42, 30, -34, 25, -12], 0.98); p.box(-22, -18, 45, 9, 0.08, 3); p.blob([8, -11, 34, -10, 30, -4, 8, -6], 0.08); p.dot(4, -27, 5, 0.6, 0.05, 2); };
const captain = (p, o) => toon(p, { coat: 0.2, legs: 0.2, skin: 0.92, hat: captainHat, face: (q) => q.blob([-20, 2, -14, 8, 2, 5, 16, 6, 18, 20, 4, 32, -14, 24], 0.98), mouth: 'flat', chest: (q, top) => { for (const y of [14, 28]) q.dot(8, top + y, 3, 0.9, 0.05, 2); }, ...o });
const sailor = (p, o) => toon(p, { coat: 0.95, legs: 0.9, s: 0.9, chest: (q, top) => { for (let y = 10; y < 44; y += 11) q.line([-17, top + y, 17, top + y], 0.2, 4); }, hat: (q) => { q.oval(2, -19, 20, 7, 0.98); q.box(-14, -29, 32, 10, 0.98, 4); }, ...o });
function octopus(p, x, y, s, t, look, eye, gob) {
  p.at(x, y, 0, s, s, () => {
    for (let i = 0; i < 7; i++) p.hose(-54 + i * 18, 40, -96 + i * 32 + Math.sin(t * 3 + i) * 14, 120 + Math.cos(t * 2.4 + i * 1.3) * 16, (i - 3) * 9, 16, 0.75);
    p.blob([-66, 50, -76, -10, -52, -74, 0, -90, 52, -74, 76, -10, 66, 50, 0, 62], 0.78); p.blob([-46, -30, -40, -62, 0, -76, 4, -66, -28, -50], 0.95, null);
    for (const q of [[-50, 26, 7], [50, 30, 8], [58, 4, 5], [-60, 6, 5]]) p.dot(q[0], q[1], q[2], 0.6);
    eyes(p, 0, -8, 24, eye, { look, r: 8 }); mouth(p, 0, 28, gob, 14);
  });
}
function cabin(p, t) {
  p.wash(0.34); for (let x = 20; x < 660; x += 124) { p.line([x, 0, x, 400], 0.22, 8); for (let y = 20; y < 400; y += 48) p.dot(x, y, 3.5, 0.55); }
  p.wash(0.2, -20, 398, 680, 100); for (let x = 0; x < 660; x += 30) p.line([x, 404, x - 14, 480], 0.12, 2.5);
  p.line([-10, 84, 650, 84], 0.05, 27); p.line([-10, 84, 650, 84], 0.56, 21); p.line([-10, 79, 650, 79], 0.75, 4); for (const x of [120, 330, 540]) p.box(x - 12, 68, 24, 32, 0.66, 3);
  const a = t * (t > 9 ? 9 : 0.4); p.dot(92, 220, 40, 0.75); p.dot(92, 220, 29, 0.16); p.dot(540, 180, 24, 0.9); p.line([540, 180, 540 + Math.cos(a) * 17, 180 + Math.sin(a) * 17], 0.05, 3.5);
}
const jet = (p, x, y, t, angle) => p.at(x, y, (angle * Math.PI) / 180, 1 + Math.sin(t * 40) * 0.1, 1, () => { p.fade(0.9, () => p.poly([-5, 0, 5, 0, 36, 300, -36, 300], 0.95, 0.1, 2.5)); p.line([0, 20, 6, 280], 0.7, 3); p.line([-3, 40, -18, 290], 0.7, 3); });
const flood = (p, y, t, a = 0.75) => p.fade(a, () => { const w = Math.sin(t * 5) * 5; p.blob([-160, y, 100, y - 8 + w, 260, y + 6, 420, y - 8 - w, 800, y, 800, y + 660, -160, y + 660], 0.7, 0.95, 3); });
const LEAKS = [[330, 96, 9.8, 10.8, 0], [190, 150, 11.5, 12.4, -20], [474, 170, 13, 13.9, 24], [590, 96, 14.4, 99, 30]];

export const submarineFilm = {
  key: 'submarine', name: 'Down She Goes', line: 'A small drip on a big voyage.', tint: ['#04131f', '#d9f2f2'], iris: [230, 230],
  cues: [[0.8, 'fall'], [2.6, 'wet'], [4.4, 'squeak'], [5.2, 'squeak'], [6, 'squeak'], [7.5, 'drip'], [8.3, 'drip'], [9.1, 'drip'], [9.8, 'bang'], [10.2, 'splash'], [11.5, 'splash'], [13, 'splash'], [14.4, 'splash'], [17.6, 'squeak'], [18.2, 'crash'], [19.2, 'clink'], [19.7, 'clink'], [20.2, 'clink'], [22.8, 'step'], [23.2, 'step'], [23.6, 'step'], [24.9, 'squeak'], [25.6, 'thunder'], [27, 'kiss']],
  shots: [
    [0, (p, t) => {
      p.sky(0.8, 0.95, 0, 130); p.sky(0.55, 0.08, 150, 480);
      p.dot(540, 62, 30, 1); for (const a of [80, 330]) p.blob([a, 60, a + 20, 36, a + 60, 34, a + 96, 52, a + 80, 66], 1, null);
      p.blob([-20, 130, 60, 118, 120, 136, 200, 120, 280, 138, 360, 120, 440, 136, 520, 120, 660, 134, 660, 165, -20, 165], 0.58, null); p.line([0, 127, 60, 122, 120, 131, 200, 124, 280, 132, 360, 124, 440, 131, 520, 124, 640, 130], 0.98, 4);
      p.poly([0, 480, 0, 420, 90, 400, 150, 446, 300, 452, 420, 420, 520, 452, 640, 410, 640, 480], 0.05, null); for (const x of [60, 410, 590]) p.hose(x, 450, x + Math.sin(t * 1.6 + x) * 16, 364, 12, 8, 0.2, null);
      const v = part(t, 0.5, 3.6), bx = 170 + t * 74, by = 130 + ease(v) * 190;
      bubbles(p, bx - 110, by + 10, t, 9, 60); subShape(p, bx, by, arc(v) * 0.42, 0.86, t);
      fish(p, 540 - t * 24, 250 + Math.sin(t * 3) * 7, 1, t > 1.8 ? 'wide' : 'dot'); fish(p, 500 - t * 20, 420, 0.6, t > 2.6 ? 'wide' : 'dot');
    }],
    [4, (p, t) => {
      cabin(p, t);
      const snore = Math.sin(t * 2.6), up = t > 9.8, held = LEAKS.map(([, , , stop]) => t > stop), turn = t < 7.2 ? Math.sin((t - 4) * 3.9) : 0, hang = held[2];
      p.line([420, 200, 460, 300], 0.05, 4); p.line([640, 200, 612, 300], 0.05, 4); // hammock
      p.oval(470, 282 - snore * 2, 22, 21, 0.94); eyes(p, 474, 278 - snore * 2, 7, up ? 'wide' : 'shut', { r: 3.6 }); mouth(p, 474, 294 - snore * 2, up || snore > 0 ? 'o' : 'flat', 7);
      p.blob([500, 292, 520, 262 - snore * 8, 570, 260 - snore * 8, 606, 290], 0.95); p.blob([436, 284, 612, 284, 580, 340, 470, 340], 0.8);
      if (!up) for (let i = 0; i < 3; i++) { const v = (t * 0.45 + i / 3) % 1; p.fade(1 - v, () => p.text('z', 500 + v * 40 + i * 5, 240 - v * 70, 20 + v * 18, 0.95)); }
      if (!up) { const x = 300 + turn * 6; p.line([x, -10, x, 238], 0.05, 27); p.line([x, -10, x, 238], 0.68, 21); p.box(x - 23, 228, 46, 38, 0.5, 6); p.line([x - 44, 252, x + 44, 252], 0.05, 9); }
      LEAKS.forEach(([x, y, at, , a], i) => { if (t > at && !held[i]) jet(p, x, y, t, a); star(p, x, y, 30, bop(t, at, 0.4)); });
      if (!held[0]) captain(p, { x: up ? 330 : 326 + turn * 26, y: 424, s: 1.35, f: turn < 0 ? -1 : 1, look: t > 8.4 ? [0.3, -1] : [0, 0], tilt: t > 8.4 ? -0.35 : 0, eye: up ? 'wide' : t > 7.5 ? 'dot' : 'shut', mouth: up ? 'o' : 'flat', R: t < 7.2 ? [30, -4] : [22, 24], L: t < 7.2 ? [-26, -4] : [-14, 26], walk: t < 7.2 ? t * 7 : null, lean: bop(t, 9.8, 0.5) * -0.3 });
      else captain(p, { x: 330, y: hang ? 372 : 392, s: 1.75, shadow: 0, tall: 10, eye: 'wide', mouth: hang ? 'grit' : 'o', look: hang ? [1, -0.5] : held[1] ? [-1, 0] : [0.3, -1], L: [6, hang ? -58 : -70], bendL: -8, R: held[1] ? [-86, hang ? -26 : -38] : [20, 22], bend: -10, feet: hang ? [[-14, 6], [78, -112]] : undefined, tilt: Math.sin(t * 22) * 0.04 });
      for (const d of [7.5, 8.3, 9.1]) { const v = (t - d + 0.4) / 0.4; if (v > 0 && v < 1) p.oval(330, 100 + v * v * 110, 6, 9, 1); star(p, 330, 214, 16, bop(t, d, 0.25)); }
      if (t > 10) flood(p, lin(t, 10, 15, 478, 440), t);
    }],
    [15, card('“Nobody. Touch. ANYTHING.”', 50)],
    [16.7, (p, t) => {
      const hits = [19.2, 19.7, 20.2], bang = hits.reduce((n, a) => n + bop(t, a, 0.18), 0), dry = t > 20.25, down = between(t, 18.2, 18.8);
      shake(p, bang * 6 + bop(t, 18.2, 0.4) * 8, t, () => {
        cabin(p, t);
        if (!dry) { jet(p, 330, 96, t, -4); jet(p, 474, 170, t, 24); jet(p, 190, 150, t, -22); }
        captain(p, { x: 150, y: 424, s: 1.3, eye: dry ? (t > 21.3 ? 'happy' : 'dot') : 'wide', mouth: dry ? (t > 21.3 ? 'smile' : 'flat') : 'o', look: [1, dry ? -0.6 : 0.3], R: dry ? [22, 24] : [18, -22], L: dry ? [-14, 26] : [-18, -22] });
        const box = (q) => { q.box(-24, 0, 50, 26, 0.45, 3); q.bow(1, 0, 12, Math.PI, TAU, 0.05, 4); }, spanner = (q) => { q.line([0, 4, -6, -34], 0.05, 11); q.line([0, 4, -6, -34], 0.85, 6); q.bow(-8, -42, 9, 0.2, 5, 0.05, 6); }, ready = hits.some((a) => between(t, a - 0.25, a - 0.04));
        const x = lin(t, 16.8, 18, 700, 440);
        sailor(p, { x: down ? 440 : t > 18.8 ? 390 : x, y: t > 18.8 ? 412 : 424, s: t > 18.8 ? 1.6 : 1.2, f: -1, walk: t < 17.95 ? t * 13 : null, turn: down || between(t, 18, 18.2) ? -part(t, 17.9, 18.25) * 1.35 : 0, eye: down ? 'x' : dry ? 'dot' : 'wide', mouth: down ? 'o' : dry ? 'smile' : 'grit', look: [0, -0.4], R: t > 18.8 ? (dry ? [20, 22] : ready ? [8, -44] : [20, -52]) : [24, 20], hold: t < 18 ? box : t > 18.8 ? spanner : null });
        if (t > 18) for (let i = 0; i < 9; i++) { const v = Math.min(1, (t - 18) / (0.35 + i * 0.05)); p.at(400 - v * (40 + i * 30), 330 + v * 104 - arc(v) * (50 + hash(i, 3) * 60), v * (3 + i), 1, 1, () => { p.line([-14, 0, 14, 0], 0.05, 10); p.line([-14, 0, 14, 0], 0.85, 5.5); p.dot(14, 0, 7, 0.85); }); }
        star(p, 336, 130, 50, bang); star(p, 330, 420, 70, bop(t, 18.2, 0.35));
        flood(p, 440, t);
      });
    }],
    [22, (p, t) => {
      const taps = [22.8, 23.2, 23.6], k = Math.max(...taps.map((a) => bop(t, a, 0.22))), wind = taps.some((a) => between(t, a - 0.18, a));
      p.sky(0.4, 0.06); bubbles(p, 330, 420, t, 9, 460); subShape(p, 210, 340, Math.sin(t * 2) * 0.03, 1.3, 0);
      octopus(p, 500, 180, 1.25, t, [-1, 0.4], t > 23.7 ? 'happy' : 'dot', 'smile');
      p.hose(440, 210, 226, 192 - (wind ? 40 : 0), 34, 19, 0.75); star(p, 222, 194, 30, k);
    }],
    [24.2, (p, t) => {
      cabin(p, t); const rise = part(t, 25.5, 26.5), y = lin(rise, 0, 1, 460, 190), swim = rise > 0.3, k = part(t, 26.5, 27), fl = Math.sin(t * 4) * 8, open = go(t, 24.6, 25.3, 0, 1);
      p.box(250, -6, 130, 26, 0.05, 4); p.at(250, 14, open * 1.45, 1, 1, () => p.box(0, 0, 130, 16, 0.7, 4));
      if (t > 25.4) { p.fade(0.9, () => p.poly([258, 14, 372, 14, 400, 480, 230, 480], 0.93, 0.1)); for (let i = 0; i < 5; i++) p.line([276 + i * 20, 20, 262 + i * 27, 460], 0.65, 3); }
      sailor(p, { x: 540, y: swim ? y + 130 + fl : 424, s: 1.15, f: -1, shadow: swim ? 0 : 0.28, turn: swim ? 0.3 : 0, eye: 'wide', mouth: 'o', R: swim ? [30, -10 + fl] : [20, 24], walk: swim ? t * 8 : null });
      captain(p, { x: 150, y: swim ? y + 130 - fl : 424, s: 1.3, shadow: swim ? 0 : 0.28, eye: t > 24.6 ? 'wide' : 'dot', mouth: 'o', look: [1, -0.8], R: t < 25.3 ? [40, -30] : swim ? [26, -14 - fl] : [20, 24], L: swim ? [-28, -10 + fl] : [-14, 26], walk: swim ? t * 7 : null });
      if (t > 25.2) octopus(p, 330 - k * 74, go(t, 25.2, 26.4, -170, 170) + 30, 1, t, [-0.8, 0.2], k > 0.8 ? 'shut' : 'happy', k > 0.8 ? 'o' : 'smile');
      if (rise > 0) flood(p, y + 40, t, 0.4);
      if (t > 27) heart(p, 205, 130 - (t - 27) * 50, 18);
    }],
  ],
};
