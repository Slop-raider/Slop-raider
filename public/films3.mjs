// The moon, a burglar who is trying his best, and a monster who needs a bath.
import { TAU, arc, between, bop, clamp, ease, eyes, go, hash, lin, mouth, part, ring, toon } from './pen.mjs';
import { card } from './reel.mjs';
import { heart, moonFace, shake, shards, star, stars, zoom } from './films1.mjs';

// ---------------------------------------------------------------- the moon
const tophat = (p) => { p.blob([-17, -14, -21, -54, 0, -58, 24, -54, 18, -14], 0.08); p.oval(1, -16, 29, 6, 0.08); p.line([-17, -24, 18, -24], 0.7, 6); };
const professor = (p, o) => toon(p, { coat: 0.2, legs: 0.5, hat: tophat, face: (q) => q.poly([0, 12, 22, 12, 15, 48, 6, 48], 0.98, 0.05, 2.5), nose: 1.2, ...o });
const spaceman = (p, o) => toon(p, { coat: 0.95, legs: 0.9, sleeve: 0.95, glove: 0.5, shoe: 0.4, fat: 1.15, chest: (q, top) => { q.box(-8, top + 12, 18, 14, 0.5, 3); q.dot(-3, top + 19, 2.5, 1, null); q.dot(4, top + 19, 2.5, 0.1, null); }, hat: (q) => { q.fade(0.28, () => q.dot(3, -2, 33, 1, null)); q.dot(3, -2, 33, null, 0.05, 3); q.bow(3, -2, 26, 3.5, 4.4, 1, 4); q.line([-14, -30, -22, -48], 0.05, 3); q.dot(-22, -50, 5, 0.6); }, ...o });
const rocket = (p, x, y, a, s, t, lit) => p.at(x, y, a, s, s, () => {
  if (lit) { const f = 34 + Math.sin(t * 50) * 10; p.poly([-54, -15, -54 - f * 1.7, 0, -54, 15], 0.98); p.poly([-54, -8, -54 - f, 0, -54, 8], 0.55, null); }
  p.poly([-30, -20, -62, -42, -56, -8], 0.35); p.poly([-30, 20, -62, 42, -56, 8], 0.35);
  p.blob([-56, -20, 6, -28, 46, -17, 74, 0, 46, 17, 6, 28, -56, 20], 0.72); p.line([38, -19, 41, 0, 38, 19], 0.05, 3); p.dot(8, 0, 13, 0.95); p.dot(8, 0, 4, 0.05, null); for (const X of [-44, -30, -16]) p.dot(X, -14, 2, 0.1, null);
});
const cheese = (q) => { q.poly([-16, 8, 18, 8, 18, -8, -12, -14], 0.95); q.dot(4, -2, 4, 0.6, 0.05, 2); q.dot(13, 3, 2.5, 0.6, 0.05, 1.5); };
function moonling(p, x, y, t, cross, f = -1) {
  p.at(x, y, 0, 1.25 * f, 1.25, () => {
    p.oval(0, 2, 26, 5, 0.3, null); for (const X of [-10, 10]) p.line([X, -10, X + 3, 0], 0.05, 5);
    p.blob([-26, -8, -30, -44, 0, -64, 30, -44, 26, -8, 0, -2], 0.62); p.line([-10, -54, -18, -76], 0.05, 3); p.line([12, -54, 18, -76], 0.05, 3); p.dot(-18, -78, 5, 0.95); p.dot(18, -78, 5, 0.95);
    eyes(p, 6, -36, 10, cross ? 'angry' : 'dot', { r: 5 }); mouth(p, 6, -20, cross ? 'frown' : 'flat', 8);
    for (const s of [-1, 1]) { const w = cross ? Math.sin(t * 22) * 9 : 0; p.line([s * 26, -30, s * 40, -48 + s * w], 0.05, 5); p.at(s * 40, -50 + s * w, 0, 1, 1, () => { p.line([0, 8, 0, -22], 0.05, 6); p.line([0, 8, 0, -22], 0.98, 3); if (s < 0) for (const X of [-5, 0, 5]) p.line([X, -18, X, -30], 0.98, 2.5); else p.blob([-3, -14, -4, -34, 5, -30, 5, -14], 0.98, 0.05, 2); }); }
  });
}
function crust(p, t, lift = 0) {
  p.wash(0.1); stars(p, 46, 330); p.dot(110, 92, 44, 0.45); p.blob([80, 74, 104, 62, 130, 78, 118, 100, 92, 96], 0.7, null); p.blob([104, 112, 126, 108, 128, 126, 110, 128], 0.7, null);
  p.at(0, -lift, 0, 1, 1, () => { p.blob([-60, 400, 120, 366, 320, 356, 520, 366, 700, 400, 700, 620, -60, 620], 0.86); for (const [x, y, r] of [[90, 420, 34], [300, 440, 46], [560, 430, 38], [430, 396, 20]]) { p.oval(x, y, r, r * 0.3, 0.68, 0.45, 2.5); p.bow(x, y + 3, r * 0.9, 0.3, 2.8, 0.97, 2.5); } });
}
const HOPS = [[12.7, 13.3], [13.3, 14.3], [14.3, 15.4]];
export const moonFilm = {
  key: 'moon', name: 'The Moon Has Had Enough', line: 'One small step on somebody’s face.', tint: ['#0d0b26', '#e9ecff'], iris: [320, 300],
  cues: [[0.8, 'squeak'], [1.6, 'wet'], [2.6, 'wet'], [4, 'thunder'], [4.6, 'rise'], [6.3, 'clink'], [8.4, 'splash'], [11.9, 'squeak'], [12.7, 'step'], [13.3, 'step'], [14.3, 'step'], [15.4, 'step'], [16.2, 'bang'], [16.6, 'thunder'], [18.7, 'wet'], [19.3, 'wet'], [21, 'clink'], [22, 'step'], [22.5, 'step'], [23, 'step'], [23.8, 'rise'], [24.9, 'thunder'], [25.6, 'fall'], [27.2, 'splash']],
  shots: [
    [0, (p, t) => shake(p, bop(t, 4, 0.5) * 13, t, () => {
      p.sky(0.12, 0.5, 0, 400); stars(p, 40, 260); moonFace(p, 520, 96, 40, 'dot', 'smile', [-0.8, 0.8]);
      p.wash(0.3, -20, 390, 680, 110); for (const [x, h] of [[20, 60], [70, 90], [560, 70], [610, 100]]) p.poly([x - 26, 392, x, 392 - h, x + 26, 392], 0.2, null);
      const gone = t > 4, rec = bop(t, 4, 0.4) * 22;
      p.at(330 - rec, 372, -0.62, 1, 1, () => { if (gone) { p.fade(1 - part(t, 4.2, 4.6), () => { for (let i = 0; i < 9; i++) p.dot(196 + part(t, 4, 4.5) * (30 + i * 16), Math.sin(i * 3) * (20 + i * 6), 24 + 20 * hash(i, 2), 0.92, null); }); } else p.at(142 - go(t, 0.6, 1.2, 0, 26), 0, 0, 1, 1, () => { rocket(p, 0, 0, 0, 0.95, t, false); }); p.blob([-52, -44, 60, -42, 172, -34, 172, 34, 60, 42, -52, 44, -78, 0], 0.12); p.box(150, -38, 22, 76, 0.4, 5); for (const X of [-20, 60]) p.box(X, -45, 12, 90, 0.4, 3); });
      p.dot(300 - rec, 400, 36, 0.45); p.dot(300 - rec, 400, 9, 0.1); for (let i = 0; i < 6; i++) p.line([300 - rec, 400, 300 - rec + Math.cos(i * 1.047 + 0.3) * 32, 400 + Math.sin(i * 1.047 + 0.3) * 32], 0.1, 4);
      const push = t < 1.3, light = between(t, 1.4, 2.5), burn = part(t, 1.7, 3.95), run = t > 2.5;
      const fuse = (v) => [268 - rec - v * 88, 366 + Math.sin(v * 7) * 9 + v * 40]; if (burn < 1) { const pts = []; for (let i = 0; i <= 12; i++) pts.push(...fuse((i / 12) * (1 - burn))); p.line(pts, 0.95, 4); if (t > 1.7) { const [X, Y] = fuse(1 - burn); star(p, X, Y, 15 + Math.sin(t * 40) * 5); p.dot(X, Y, 6, 1, null); } }
      professor(p, { x: push ? 210 : run ? lin(t, 2.5, 3.1, 150, 70) : 150, y: 446, s: 1.25, walk: between(t, 2.5, 3.1) ? t * 16 : null, f: run && t < 3.1 ? -1 : 1, eye: t > 4 ? 'wide' : run ? 'shut' : 'dot', mouth: push ? 'grit' : t > 4 ? 'laugh' : 'smile', crouch: run && t > 3.1 ? 0.7 : 0, R: push ? [46, -30] : run ? [8, -44] : light ? [26, 16] : [22, 24], L: run ? [-6, -44] : push ? [40, -20] : [-14, 26], lean: push ? 0.2 : 0, hold: light ? (q) => { q.line([0, 0, 13, -12], 0.8, 3.5); q.dot(15, -14, 5, 1); } : null });
    })],
    [4.75, (p, t) => {
      p.wash(0.08); for (let i = 0; i < 60; i++) { const v = (hash(i, 1) * 480 + (t - 4.75) * (140 + hash(i, 5) * 160)) % 500; const X = hash(i, 2) * 640; p.line([X, v, X + 3, v - 8 - hash(i, 3) * 14], 0.8, 1.5 + hash(i, 4)); }
      const near = go(t, 7, 8.4, 0, 1); moonFace(p, 470 - near * 40, 110 + near * 40, 60 + near * 60, near > 0.4 ? 'wide' : 'happy', near > 0.4 ? 'o' : 'smile', [-1, 1]);
      const ding = 6.3, a = t * 5, v = part(t, 4.75, 8.4), x = lin(v, 0, 1, 120, 366) + Math.sin(a) * 46 * (1 - v), y = lin(v, 0, 1, 470, 206);
      const sx = 300, sy = lin(part(t, 5, ding), 0, 1, 90, 262), hit = t > ding; p.at(hit ? sx + (t - ding) * 260 : sx, hit ? sy - (t - ding) * 90 : sy, hit ? t * 9 : 0, 1, 1, () => { const pts = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 32, b = (i / 10) * TAU - 1.57; pts.push(Math.cos(b) * r, Math.sin(b) * r); } p.poly(pts, 0.98); eyes(p, 0, 0, 6, hit ? 'x' : 'dot', { r: 3 }); });
      rocket(p, x, y, -0.95 + Math.cos(a) * 0.5 * (1 - v), 0.95 - near * 0.35, t, true); star(p, sx, 262, 50, bop(t, ding, 0.3));
    }],
    [8.3, (p, t) => shake(p, bop(t, 8.4, 0.5) * 12, t, () => {
      p.wash(0.08); stars(p, 50, 480); const x = 320, y = 250, r = 190, sad = t > 9;
      p.glow(x, y, 330, 0.9, 0.4); p.dot(x, y, r, 0.9); for (const [u, v, s] of [[-0.5, 0.5, 0.15], [0.15, -0.7, 0.12], [0.62, 0.42, 0.1], [-0.72, -0.2, 0.09]]) p.oval(x + u * r, y + v * r, r * s, r * s * 0.7, 0.76, null);
      if (sad) p.line([200, 190 + Math.sin(t * 20) * 2, 280, 176], 0.05, 9); p.oval(240, 222, 17, 28, 0.05, null); if (sad) { const v = part(t, 9, 10); p.oval(236, 262 + v * 110, 10, 15, 1); }
      for (let i = 0; i < 9; i++) { const a = i * 0.7; p.dot(400 + Math.cos(a) * 44, 216 + Math.sin(a) * 34, 19, 0.98, null); } p.oval(400, 216, 40, 28, 0.55); rocket(p, 418, 190, 2.4, 1.05, t, t < 8.7);
      mouth(p, 310, 336, sad ? 'frown' : 'o', 44); star(p, 400, 212, 110, bop(t, 8.4, 0.4));
    })],
    [10.2, card('“Ow.”', 90)],
    [11.4, (p, t) => {
      const quake = between(t, 16.5, 17.8) ? Math.sin(t * 60) * 6 : 0, plant = bop(t, 16.2, 0.2);
      p.at(0, quake, 0, 1, 1, () => {
        crust(p, t); rocket(p, 120, 330, 2.1, 1.35, t, false); const open = go(t, 11.6, 12.3, 0, 1); p.at(150, 300, 0.5, 1, 1, () => { p.dot(0, 0, 24, 0.1); p.at(-24, 0, 0, 1 - open * 1.7, 1, () => p.dot(24, 0, 24, 0.6)); });
        let x = 168, up = 0; HOPS.forEach(([a, b], i) => { const v = part(t, a, b); x += v * [60, 110, 110][i]; up += v < 1 ? arc(v) * [30, 80, 110][i] : 0; });
        if (t > 12.2) spaceman(p, { x, y: 404 - (x > 200 ? 0 : 30), up, s: 1.2 * go(t, 12.2, 12.6, 0.4, 1), eye: quake ? 'wide' : up > 40 ? 'happy' : 'dot', mouth: quake ? 'o' : 'smile', R: t > 15.6 ? [34, t < 16.05 ? -30 : 4] : up ? [28, -18] : [22, 22], L: up ? [-28, -18] : [-14, 26], hold: between(t, 15.6, 16.2) ? (q) => flag(q, t) : null, crouch: plant * 0.4 + (quake ? 0.3 : 0) });
        if (t >= 16.2) p.at(x + 52, 404, quake * 0.02, 1, 1, () => { flag(p, t); p.line([0, 0, 0, 12], 0.05, 6); }); star(p, 500, 410, 44, plant);
      });
    }],
    [18, (p, t) => {
      crust(p, t); const bites = [18.7, 19.3, 19.9], chew = Math.max(...bites.map((a) => bop(t, a, 0.4))), chase = t > 21.6, met = t > 20.8, v = part(t, 21.6, 23.8);
      p.at(120, 402, 0, 1, 1, () => flag(p, t)); p.blob([400, 390, 416, 372, 452, 376, 470, 392, 440, 402], 0.6);
      const hopA = chase ? Math.abs(Math.sin((t - 21.5) * TAU)) : 0, X = 240 - v * 330, M = 700 - go(t, 20.2, 20.9, 0, 250) - v * 380;
      if (t > 20.2) moonling(p, M, 410 - (chase ? Math.abs(Math.cos((t - 21.5) * TAU)) * 44 : 0), t, met);
      spaceman(p, { x: X, y: 410, up: hopA * 60, s: 1.25, f: chase ? -1 : 1, eye: met ? 'wide' : chew ? 'happy' : 'dot', mouth: met ? 'o' : chew ? (Math.sin(t * 30) > 0 ? 'flat' : 'o') : 'smile', R: chase ? [30, -20] : met ? [28, 12] : [bites.some((a) => between(t, a - 0.25, a + 0.05)) ? 16 : 28, -4], L: chase ? [-26, -20] : [-14, 26], hold: chase ? null : cheese });
      star(p, M - 20, 350, 34, bop(t, 21, 0.3));
    }],
    [23.8, (p, t) => {
      const breath = go(t, 23.8, 24.8, 0, 1), ach = t > 24.9; p.wash(0.08); stars(p, 50, 480);
      shake(p, bop(t, 24.9, 0.6) * 13, t, () => {
        const r = 170 + (ach ? 0 : breath * 34); p.glow(320, 270, 330, 0.9, 0.4); p.dot(320, 270, r, 0.9); eyes(p, 320, 230, 62, ach ? 'shut' : breath > 0.4 ? 'shut' : 'sad', { r: 17 }); if (ach) p.oval(320, 340, 48, 40, 0.05); else p.oval(320, 330, 16 + breath * 14, 12 + breath * 20, 0.05);
        const v = part(t, 24.9, 25.6), y0 = 270 - r; p.at(330 + v * 190, y0 - 6 - v * 170, v * 9, 1, 1, () => spaceman(p, { x: 0, y: 6, s: 0.62, shadow: 0, eye: 'wide', mouth: 'o', R: [24, -20], L: [-24, -20] })); p.at(290 - v * 290, y0 + 4 - v * 200, v * -8, 1, 1, () => rocket(p, 0, -16, -1, 0.6, t, false));
        if (ach) p.fade(1 - part(t, 25.1, 25.6), () => { for (let i = 0; i < 20; i++) { const a = hash(i, 1) * 1.6 + 0.8, d = part(t, 24.9, 25.4) * (120 + hash(i, 2) * 150); p.dot(320 + Math.cos(a) * d, 345 + Math.sin(a) * d, 6 + hash(i, 3) * 8, 1, null); } });
      });
    }],
    [25.6, (p, t) => shake(p, bop(t, 27.2, 0.3) * 8, t, () => {
      p.sky(0.12, 0.5, 0, 400); stars(p, 40, 260); moonFace(p, 530, 80, 34, 'angry', 'frown', [-0.8, 0.8]); p.wash(0.3, -20, 390, 680, 110);
      const v = part(t, 25.6, 27.2), wet = t > 27.2;
      if (!wet) p.at(330 + Math.sin(v * 9) * 14, lin(v * v, 0, 1, -60, 330), v * 14, 1, 1, () => spaceman(p, { x: 0, y: 40, s: 0.95, shadow: 0, eye: 'wide', mouth: 'o', R: [26, -24], L: [-26, -24] }));
      professor(p, { x: 262, y: 440, s: 1.3, shadow: 0, eye: wet ? 'wide' : t > 26.4 ? 'wide' : 'shut', look: [0.4, wet ? 0 : -1], mouth: wet || t > 26.4 ? 'o' : 'smile', coat: 0.94, sleeve: 0.94, R: [30, 6 + Math.sin(t * 12) * (t > 26.4 ? 0 : 12)], hold: (q) => { q.line([0, 0, 0, -16], 0.5, 5); q.box(-10, -28, 20, 12, 0.95, 2); } });
      if (wet) spaceman(p, { x: 372, y: 452, s: 1.1, shadow: 0, eye: 'happy', mouth: 'smile', turn: 0.1 }); // straight into the bath
      p.blob([180, 356, 460, 356, 452, 440, 400, 456, 240, 456, 188, 440], 0.96); p.line([176, 354, 464, 354], 0.05, 17); p.line([176, 354, 464, 354], 0.98, 11); for (const x of [226, 414]) p.dot(x, 460, 11, 0.6);
      for (let i = 0; i < 12; i++) p.dot(200 + i * 22, 344 + Math.sin(i * 2 + t * 2) * 5, 12 + hash(i, 2) * 6, 1, 0.5, 2);
      if (wet) for (let i = 0; i < 16; i++) { const w = t - 27.2, a = -Math.PI * (0.12 + 0.76 * hash(i, 1)), d = 220 + 200 * hash(i, 2); p.oval(340 + Math.cos(a) * d * w, 340 + Math.sin(a) * d * w * 1.5 + 700 * w * w, 7, 11, 0.98); }
    })],
  ],
};
const flag = (q, t) => { q.line([0, 0, 0, -96], 0.05, 7); q.line([0, 0, 0, -96], 0.7, 3); const w = Math.sin(t * 3) * 4; q.blob([2, -96, 30, -100 + w, 62, -92 - w, 60, -58 - w, 30, -62 + w, 2, -58], 0.98); q.text('MINE', 31, -78, 17, 0.1, { font: '700' }); };

// ---------------------------------------------------------------- the burglar
const mask = (q) => { q.blob([-20, -12, 4, -13, 24, -11, 22, 5, 4, 3, -20, 5], 0.05, null); for (const x of [1, 14]) q.oval(x, -4, 5.5, 6, 1, null); };
const burglar = (p, o) => toon(p, { coat: 0.92, legs: 0.15, sleeve: 0.92, chest: (q, top) => { for (let y = 2; y < 48; y += 13) q.line([-18, top + y, 18, top + y], 0.12, 6); }, face: mask, hat: (q) => { q.blob([-22, -8, -24, -30, 2, -38, 24, -26, 20, -10], 0.1); q.line([-20, -12, 20, -14], 0.3, 5); }, mouth: 'flat', ...o });
const sack = (full, f = 1) => (q) => { const s = 0.8 + full * 0.5; q.at(0, 0, 0, s, s, () => { q.blob([-6, 0, 6, 0, 26, 22, 20, 50, -20, 50, -26, 22], 0.55); q.line([-8, 3, 8, 3], 0.05, 5); q.at(0, 31, 0, f, 1, () => q.text('SWAG', 0, 0, 13, 0.05, { font: '700' })); }); };
function dog(p, x, y, t, { awake = 0, up = false, lick = false, ear = 0, s = 1.4, f = -1 } = {}) {
  p.fade(0.28, () => p.oval(x, y, 82 * s, 8 * s, 0.05, null));
  p.at(x, y, 0, s * f, s, () => {
    const br = up ? 0 : Math.sin(t * 2.4) * 5;
    if (up) {
      p.hose(-50, -48, -82, -84 + Math.sin(t * 26) * 14, 14, 12, 0.5); for (const X of [-44, -24, 26, 42]) p.hose(X, -34, X, -3, 3, 13, 0.5); p.blob([-60, -30, -58, -74, 0, -80, 46, -82, 56, -36, 0, -26], 0.5); p.blob([-30, -40, -30, -72, 6, -74, 10, -44], 0.32, null);
    } else { p.hose(-56, -10, -98, -6, 8, 11, 0.5); p.blob([-68, 0, -66, -40 - br, -20, -60 - br, 34, -46 - br, 52, -8, 40, 2], 0.5); p.blob([-40, -26, -34, -50 - br, 0, -52 - br, 0, -28], 0.32, null); p.oval(54, -4, 26, 8, 0.5); }
    p.at(up ? 58 : 56, up ? -92 : -28, lick ? -0.3 + Math.sin(t * 14) * 0.13 : 0, 1, 1, () => {
      p.blob([-24, 10, -28, -20, 0, -30, 20, -20, 44, -8, 48, 10, 30, 20, 0, 20], 0.55); p.oval(45, -4, 9, 7, 0.05, null); eyes(p, 12, -10, 7, awake > 0.6 ? (lick ? 'happy' : 'dot') : 'shut', { r: 4 }); p.line([20, 12, 40, 11], 0.05, 3);
      if (lick) p.blob([30, 10, 62, -6 + Math.sin(t * 14) * 14, 70, 4 + Math.sin(t * 14) * 14, 36, 20], 0.92, 0.05, 2.5);
      p.at(-14, -18, -ear * 1.6, 1, 1, () => p.blob([-10, -6, 8, -6, 6, 30, -8, 34, -16, 14], 0.3));
    });
  });
}
function parlour(p, t) {
  p.wash(0.33); for (let x = 10; x < 660; x += 46) for (let y = 24 + ((x / 46) % 2) * 22; y < 350; y += 62) p.dot(x, y, 4, 0.41, null);
  p.line([-20, 350, 660, 350], 0.05, 14); p.line([-20, 350, 660, 350], 0.42, 9); p.wash(0.22, -20, 356, 680, 130); for (let x = -40; x < 700; x += 80) p.line([x, 356, x - 40, 490], 0.11, 2.5);
}
const frame = (p, x, y, w, h, fn) => { p.box(x, y, w, h, 0.6, 4); p.box(x + 9, y + 9, w - 18, h - 18, 0.8, 2, 0.05, 2); fn?.(); };
const PLATES = [22.2, 22.55, 22.9, 23.4];
export const burglarFilm = {
  key: 'burglar', name: 'The Quiet Burglar', line: 'Please do not wake the dog.', tint: ['#0c1420', '#f2ecd0'], iris: [330, 270],
  cues: [[1.1, 'squeak'], [1.8, 'squeak'], [3.2, 'step'], [3.8, 'step'], [4.4, 'step'], [5.1, 'squeak'], [6.6, 'wet'], [10.7, 'squeak'], [11.5, 'clink'], [12.3, 'clink'], [13.4, 'step'], [13.9, 'step'], [14.4, 'squeak'], [16.6, 'thud'], [17.3, 'thud'], [18, 'thud'], [19.6, 'slide'], [22.2, 'clink'], [22.55, 'clink'], [22.9, 'clink'], [23.4, 'crash'], [25.7, 'wet'], [26.2, 'wet'], [26.7, 'kiss']],
  shots: [
    [0, (p, t) => {
      parlour(p, t); p.box(60, 60, 170, 230, 0.62, 4); p.sky(0.1, 0.3, 74, 276, 74, 142); moonFace(p, 185, 120, 22, t > 2 ? 'wide' : 'dot', 'flat', [0, 1]);
      const open = go(t, 0.9, 1.5, 0, 0.5) + go(t, 1.6, 2.2, 0, 0.5), up = open * 96; const into = part(t, 2.2, 3);
      if (t < 3) burglar(p, { x: 118 + into * 90, y: 330 + into * 90, s: 1.2, shadow: into, R: [28, 10 - open * 40 * (1 - into)], L: [-12, 24], eye: 'dot', up: arc(into) * 40, hold: null });
      p.wash(0.33, 60, 296, 170, 47); p.box(50, 284, 190, 16, 0.7, 3); if (t < 3) p.fade(0.35, () => p.box(76, 178 - up, 138, 104, 0.95, 0, null)); p.box(72, 176 - up, 146, 108, null, 2, 0.7, 7);
      const w = part(t, 3, 5.1), creak = between(t, 5.1, 6), tip = [3.2, 3.8, 4.4, 5].map((a) => ease(part(t, a - 0.35, a))).reduce((a, b) => a + b, 0);
      if (t >= 3) burglar(p, { x: 208 + tip * 54, y: 420, s: 1.25, walk: w < 1 ? tip * Math.PI : null, stride: 24, lean: 0.16, R: [28, -12], L: [20, -8], eye: 'dot', mouth: creak ? 'grit' : 'flat', look: creak ? [0, 1] : [0.6, 0], up: w < 1 ? Math.sin((tip % 1) * Math.PI) * 9 : 0 });
      if (creak) { star(p, 440, 430, 40, bop(t, 5.1, 0.6)); p.line([410, 428, 440, 420, 470, 428], 0.7, 5); }
      frame(p, 330, 70, 110, 130, () => { p.dot(385, 126, 22, 0.55); p.blob([354, 188, 360, 152, 410, 152, 416, 188], 0.3, null); eyes(p, 385, 124, 8, 'dot', { r: 3, look: [t < 3 ? -1 : 0.2, 0.6] }); });
      p.box(520, 200, 90, 150, 0.4, 5); for (const y of [212, 258, 304]) { p.box(530, y, 70, 36, 0.52, 3); p.dot(565, y + 18, 4, 0.95); }
    }],
    [6, (p, t) => zoom(p, 1.25, 420, 420, () => {
      parlour(p, t); p.oval(400, 424, 190, 24, 0.4); p.oval(400, 422, 160, 18, 0.5, null); dog(p, 400, 424, t, { ear: 0 }); p.box(250, 384, 70, 30, 0.7, 6); p.text('FANG', 285, 400, 18, 0.05, { font: '700' });
      const s = Math.sin(t * 2.4); for (let i = 0; i < 3; i++) { const v = (t * 0.42 + i / 3) % 1; p.fade(1 - v, () => p.text('z', 300 - v * 34, 360 - v * 120, 22 + v * 24, 0.95)); } p.dot(334, 392, 5 + (s + 1) * 6, null, 0.95, 2.5);
    })],
    [8, card('“Shhh.”', 76)],
    [9.2, (p, t) => {
      parlour(p, t); dog(p, 540, 424, t, { s: 0.95, ear: between(t, 14.4, 15.4) ? arc(part(t, 14.4, 15.4)) : 0 }); p.box(90, 210, 170, 144, 0.4, 5); const pull = go(t, 10.4, 11.1, 0, 1), took = t > 12.5;
      for (const y of [270, 312]) { p.box(104, y, 142, 34, 0.52, 3); p.dot(175, y + 17, 5, 0.95); } p.box(104 - pull * 5, 222 + pull * 12, 142 + pull * 10, 40, 0.58, 3); if (pull > 0.2) p.box(110, 220, 132, 14 * pull, 0.08, 2, null); p.dot(175, 246 + pull * 12, 5, 0.95);
      const spoon = (q) => { q.line([0, 6, 0, -20], 0.05, 7); q.line([0, 6, 0, -20], 0.98, 3.5); q.oval(0, -28, 7, 10, 0.98, 0.05, 2.5); }, lift = arc(clamp(part(t, 11.2, 11.9))) + arc(clamp(part(t, 12, 12.7))), v = part(t, 13, 14.3), sq = t > 14.4, freeze = between(t, 14.4, 15.6);
      star(p, 214, 232, 20, bop(t, 11.5, 0.25) + bop(t, 12.3, 0.25));
      burglar(p, { x: 296 + v * 112, y: 426, s: 1.3, f: v > 0 ? 1 : -1, walk: v > 0 && v < 1 ? (t - 13) * TAU : null, stride: 20, lean: 0.12, R: v > 0 ? [26, -10] : [34, 12 - lift * 50], hold: t > 11.3 && v === 0 ? spoon : null, L: v > 0 ? [-26, -4] : [-24, 10], holdL: sack(took ? 0.6 : 0.3, v > 0 ? 1 : -1), eye: 'dot', mouth: freeze ? 'grit' : 'flat', tilt: freeze ? Math.sin(t * 40) * 0.03 : 0, look: freeze ? [1, 0] : [0.5, 0.5], crouch: freeze ? 0.15 : 0 });
      p.at(424, 432, 0, sq ? 1.3 : 1, sq ? 0.5 : 1, () => { p.blob([-22, 0, -24, -18, -4, -20, 4, -36, 22, -34, 20, -14, 26, -2], 0.95); p.poly([20, -26, 34, -23, 20, -18], 0.5); p.dot(13, -28, 2.4, 0.05, null); }); if (sq) for (const a of [-2.4, -1.57, -0.7]) p.line([424 + Math.cos(a) * 34, 420 + Math.sin(a) * 26, 424 + Math.cos(a) * 56, 420 + Math.sin(a) * 46], 0.98, 4);
      star(p, 424, 418, 56, bop(t, 14.4, 0.4));
    }],
    [15.7, (p, t) => {
      const dongs = [16.6, 17.3, 18], k = dongs.reduce((a, at) => a + bop(t, at, 0.4), 0), hug = t > 16.8, swing = Math.sin(t * 4.5) * 0.35;
      shake(p, k * 5, t, () => {
        parlour(p, t); p.box(250, 40, 130, 330, 0.42, 6); p.poly([240, 44, 315, 4, 390, 44], 0.5); p.dot(315, 112, 48, 0.95); for (let i = 0; i < 12; i++) p.dot(315 + Math.cos(i * 0.5236) * 39, 112 + Math.sin(i * 0.5236) * 39, 2.5, 0.05, null); p.line([315, 112, 315, 76], 0.05, 5); p.line([315, 112, 298, 92], 0.05, 6);
        p.box(278, 180, 74, 166, 0.12, 4); p.at(315, 184, swing, 1, 1, () => { p.line([0, 0, 0, 118], 0.8, 4); p.dot(0, 126, 17, 0.95); });
        const cu = bop(t, 17.3, 0.6); if (cu) p.at(315, 30, 0, 1, 1, () => { p.box(-12, -12, 24, 24, 0.05, 2); p.line([0, 0, 40 * cu, -6], 0.7, 4); p.dot(46 * cu, -10, 12, 0.98); p.poly([46 * cu + 9, -14, 46 * cu + 26, -9, 46 * cu + 9, -4], 0.5); });
        burglar(p, { x: hug ? 398 : 460, y: 428, s: 1.35, f: -1, eye: hug ? 'shut' : 'dot', mouth: hug ? 'grit' : 'o', look: [1, -0.6], R: hug ? [62, -8] : [18, -20], L: hug ? [54, 16] : [-14, 22], tilt: k * Math.sin(t * 70) * 0.08, face: (q) => { if (!hug) mask(q); else q.blob([-20, -12, 4, -13, 24, -11, 22, 5, 4, 3, -20, 5], 0.6, null); } }); p.at(470, 380, 0, 1, 1, () => sack(0.6)(p));
        for (const a of dongs) { const v = part(t, a, a + 0.6); if (v > 0 && v < 1) p.fade(1 - v, () => { p.bow(315, 112, 60 + v * 130, 2.6, 3.7, 1, 6); p.bow(315, 112, 60 + v * 130, -0.55, 0.55, 1, 6); }); }
      });
    }],
    [18.9, (p, t) => {
      const wob = t < 21 ? ring(t, 19.4, 1.7, 0.35) * 0.55 : 0, tip = go(t, 20.9, 21.1, 0, 1), safe = t > 21.35, fell = PLATES.map((a) => clamp((t - a) / 0.42)), smash = t > 23.4;
      shake(p, bop(t, 23.4, 0.7) * 12, t, () => {
        parlour(p, t); p.box(330, 150, 240, 14, 0.66, 3); p.line([350, 164, 366, 190], 0.05, 5); p.line([550, 164, 534, 190], 0.05, 5);
        for (let i = 0; i < 6; i++) { const f = i < 3 ? fell[i] : smash ? clamp((t - 23.05 - i * 0.03) / 0.4) : 0, y = 122 + f * f * 306; if (f < 1) p.at(360 + i * 36 + f * 12, y, f * 5 + (t > 21.9 ? Math.sin(t * 30 + i) * 0.05 : 0), 1, 1, () => { p.dot(0, 0, 26, 0.95); p.dot(0, 0, 16, 0.85, 0.5, 2); }); }
        fell.forEach((_, i) => { shards(p, 370 + i * 36, 442, t, PLATES[i] + 0.36, i > 2 ? 20 : 6, i > 2 ? 1.6 : 1); star(p, 370 + i * 36, 440, i > 2 ? 90 : 26, bop(t, PLATES[i] + (i > 2 ? 0 : 0.36), 0.3)); });
        p.box(100, 300, 90, 56, 0.4, 4); p.line([112, 356, 108, 428], 0.05, 12); p.line([178, 356, 182, 428], 0.05, 12);
        const vase = () => { p.blob([-15, 0, -26, -30, -12, -58, -15, -72, 15, -72, 12, -58, 26, -30, 15, 0], 0.88); p.line([-20, -36, 20, -36], 0.3, 5); p.line([-17, -20, 17, -20], 0.3, 4); };
        if (!safe) p.at(145 + wob * 26 + tip * 66, 300 + part(t, 21.05, 21.35) * 70, wob + tip * 1.5, 1.1, 1.1, vase);
        burglar(p, { x: 258, y: 430, s: 1.35, f: -1, crouch: between(t, 21, 21.7) ? 0.6 : 0, eye: t > 22.1 ? 'dot' : 'dot', mouth: t > 23.3 ? 'o' : safe && t < 22.1 ? 'smile' : 'grit', look: t > 22.1 ? [-1.4, -0.4] : [0.8, 0], R: safe ? [20, 8] : between(t, 19.5, 21.1) ? [34 + Math.sin(t * 14) * 8, -6] : [38, 20], L: safe ? [10, 16] : between(t, 19.5, 21.1) ? [30, 12 + Math.sin(t * 17) * 8] : [30, 26], holdL: safe ? (q) => q.at(6, 26, 0, 0.8, 0.8, vase) : null });
      });
    }],
    [24.2, (p, t) => zoom(p, 1.18, 330, 430, () => {
      parlour(p, t); const rise = go(t, 24.3, 24.9, 0, 1), jump = go(t, 25.2, 25.6, 0, 1), lick = t > 25.6, knocked = jump > 0.5;
      burglar(p, { x: 210, y: knocked ? 432 : 430, s: 1.35, f: 1, turn: jump * -0.5, eye: lick ? 'happy' : 'dot', mouth: lick ? 'laugh' : 'o', face: (q) => (lick ? q.blob([-20, -12, 4, -13, 24, -11, 22, 5, 4, 3, -20, 5], 0.6, null) : mask(q)), R: lick ? [30, 4] : [16, -30], L: lick ? [-24, 14] : [-16, -30], look: [1, 0], tilt: lick ? Math.sin(t * 14) * 0.1 : 0 });
      dog(p, 500 - jump * 142, 430, t, { up: rise > 0.4, awake: rise, lick, s: 1.45 + (rise > 0.4 ? 0.1 : 0), ear: rise < 1 ? rise : 0 });
      if (t < 25.2 && rise > 0.6) p.text('!', 430, 200, 70, 0.98, { font: '700' }); if (lick) for (let i = 0; i < 5; i++) { const v = (t * 2 + i / 5) % 1; p.fade(1 - v, () => p.oval(278 + (hash(i, 1) - 0.5) * 110 * (0.4 + v), 250 + v * 80, 4, 7, 1, 0.05, 2)); } if (t > 26.7) heart(p, 300, 190 - (t - 26.7) * 30, 18);
    })],
  ],
};

// ---------------------------------------------------------------- the monster
const wild = (tone) => (p) => { for (const [x, y, u, v] of [[-18, -8, -38, -18], [-16, -16, -32, -36], [-6, -20, -12, -46], [6, -20, 12, -44], [14, -14, 32, -32]]) p.poly([x - 6, y + 6, u, v, x + 7, y - 3], tone, 0.05, 2.5); };
const doctor = (p, o) => toon(p, { coat: 0.98, legs: 0.2, sleeve: 0.98, glove: 0.25, skirt: 0.75, hat: wild(0.95), face: (q) => { for (const x of [0, 14]) q.dot(x, -4, 9, 1, 0.05, 3.5); }, eye: 'dot', mouth: 'smile', chest: (q, top) => q.line([2, top + 4, 2, 34], 0.5, 2.5), ...o });
const monster = (p, o) => toon(p, { s: 1.75, tall: 16, fat: 1.2, coat: 0.3, legs: 0.16, sleeve: 0.3, skin: 0.72, shoe: 0.05, big: 1.1, nose: 0.9, mouth: 'flat', hat: (q) => { q.poly([-22, -8, -24, -30, 22, -30, 21, -12, 12, -16, 4, -11, -6, -16, -14, -10], 0.06); for (const s of [-1, 1]) q.box(s * 20 - 5 + (s < 0 ? -4 : 0), 6, 13, 8, 0.6, 2); q.line([-6, -8, 8, -11], 0.05, 2); q.line([-2, -12, 0, -6], 0.05, 2); }, chest: o.bath ? undefined : (q, top) => q.poly([-6, top - 5, 14, top - 5, 6, top + 10], 0.85, 0.05, 2), ...o });
const kitten = (q, t = 0, eye = 'dot') => { q.hose(-14, -6, -28, -22 + Math.sin(t * 6) * 4, -8, 6, 0.95); q.blob([-18, 2, -18, -16, 6, -18, 12, 2], 0.95); q.poly([4, -26, 3, -40, 14, -30], 0.95, 0.05, 2.5); q.poly([20, -30, 28, -39, 28, -24], 0.95, 0.05, 2.5); q.dot(16, -20, 13, 0.95); eyes(q, 18, -21, 4.5, eye, { r: 2.4 }); q.dot(20, -16, 1.8, 0.05, null); };
function lab(p, t, storm = 0) {
  p.wash(0.24 + storm * 0.3); for (let y = 10; y < 380; y += 44) for (let x = ((y / 44) % 2) * 44 - 40; x < 660; x += 88) p.box(x, y, 84, 40, null, 3, 0.17, 2);
  p.wash(0.16, -20, 384, 680, 100); p.blob([500, 60, 506, 20, 560, 0, 610, 20, 616, 60, 616, 190, 500, 190], storm > 0.1 ? 1 : 0.1); p.line([558, 10, 558, 190], 0.05, 5); p.line([500, 100, 616, 100], 0.05, 5);
}
const bolt = (p, x, y, s, n) => { const pts = [x, y]; for (let i = 1; i < 6; i++) pts.push(x + (hash(n, i) - 0.5) * 70 * s, y + i * 34 * s); p.line(pts, 0.05, 12 * s); p.line(pts, 1, 6 * s); };
function bench(p, x, t, boil) {
  p.box(x - 96, 296, 200, 14, 0.55, 3); for (const X of [-84, 90]) { p.line([x + X, 310, x + X, 420], 0.05, 12); p.line([x + X, 310, x + X, 420], 0.45, 7); }
  p.blob([x - 80, 296, x - 86, 262, x - 58, 238, x - 58, 212, x - 40, 212, x - 40, 238, x - 12, 262, x - 18, 296], 0.75); p.blob([x - 76, 293, x - 80, 270, x - 50, 262, x - 18, 270, x - 22, 293], 0.98, null); p.box(x + 14, 240, 24, 56, 0.75, 5); p.box(x + 17, 262, 18, 32, 0.4, 3, null); p.box(x + 56, 252, 24, 44, 0.75, 5); p.hose(x - 48, 212, x + 26, 238, -34, 6, 0.8);
  if (boil) for (let i = 0; i < 6; i++) { const v = (t * 1.3 + i / 6) % 1; p.fade(1 - v, () => p.dot(x - 50 + (hash(i, 1) - 0.5) * 44, 270 - v * 100, 4 + hash(i, 2) * 6, 1, 0.05, 2)); }
}
const STEPS = [13, 13.8, 14.6];
export const monsterFilm = {
  key: 'monster', name: 'It’s Alive, Unfortunately', line: 'The doctor really should have thought about where it would sleep.', tint: ['#10160a', '#f0ffc9'], iris: [330, 250],
  cues: [[0.8, 'thunder'], [2.2, 'thunder'], [4, 'squeak'], [4.8, 'squeak'], [5.6, 'squeak'], [6.3, 'wet'], [7.1, 'bang'], [7.7, 'thunder'], [12, 'squeak'], [13, 'thud'], [13.8, 'thud'], [14.6, 'thud'], [15.2, 'bang'], [16.6, 'squeak'], [18.3, 'kiss'], [21, 'splash'], [22.2, 'wet'], [22.8, 'wet'], [23.4, 'wet'], [24, 'squeak'], [25.4, 'rise'], [26.3, 'crash'], [27.2, 'clink']],
  shots: [
    [0, (p, t) => {
      const f = Math.max(bop(t, 0.8, 0.35), bop(t, 2.2, 0.4)); p.sky(0.08 + f * 0.6, 0.35 + f * 0.5, 0, 480);
      for (const [x, y, s] of [[40, 40, 1.5], [250, 20, 1.8], [470, 50, 1.4]]) p.blob([x, y, x + 40 * s, y - 34 * s, x + 90 * s, y - 24 * s, x + 130 * s, y, x + 70 * s, y + 16 * s], 0.16, null);
      if (between(t, 0.8, 1.1)) bolt(p, 150, 40, 1.8, 4); if (between(t, 2.2, 2.55)) bolt(p, 392, 20, 1, 9);
      p.blob([80, 500, 200, 380, 300, 290, 420, 280, 480, 360, 600, 500], 0.1, null); p.box(300, 170, 120, 130, 0.13, 0, null); for (const [x, h] of [[290, 110], [380, 170], [420, 80]]) { p.box(x, 290 - h, 38, h + 10, 0.13, 0, null); p.poly([x - 8, 290 - h, x + 19, 236 - h, x + 46, 290 - h], 0.1, null); }
      for (const [x, y] of [[309, 210], [399, 150], [346, 226]]) p.box(x - 6, y, 13, 19, Math.sin(t * 9 + x) > -0.6 ? 1 : 0.6, 5, null); p.fade(0.4, () => { for (let i = 0; i < 40; i++) { const x = hash(i, 1) * 700, y = (hash(i, 2) * 480 + t * 700) % 500; p.line([x, y, x - 7, y + 24], 0.9, 1.6); } });
    }],
    [3.4, (p, t) => {
      const zap = between(t, 7.6, 9), f = zap ? 0.4 + 0.6 * Math.abs(Math.sin(t * 34)) : 0;
      shake(p, zap ? 6 : 0, t, () => {
        lab(p, t, f); bench(p, 130, t, t > 5); const cranking = t < 6.6, a = t * 7.8, lift = go(t, 6.9, 7.5, 0, 60);
        p.line([440, 420, 440, 330 - lift], 0.05, 22); p.line([440, 420, 440, 330 - lift], 0.5, 15); p.at(440, 326 - lift, 0, 1, 1, () => { p.blob([-104, -4, -96, -40, 0, -52, 90, -36, 100, -4], 0.95); p.box(-120, -6, 240, 16, 0.55, 4); for (const X of [-60, 40]) p.line([X, -44, X, 4], 0.3, 8); p.box(98, -44, 22, 30, 0.16, 6); p.box(-136, -34, 34, 26, 0.72, 8); p.oval(-140, -22, 4, 6, 0.6); });
        if (zap) { bolt(p, 520 - (Math.floor(t * 16) % 3) * 50, 40, 1.15, Math.floor(t * 16)); bolt(p, 400, 60, 1, Math.floor(t * 16) + 70); star(p, 440, 260, 130, f); }
        p.box(268, 330, 30, 90, 0.4, 4); p.dot(283, 344, 25, 0.6); p.line([283, 344, 283 + Math.cos(a) * (cranking ? 24 : 0), 344 + (cranking ? Math.sin(a) * 24 : 24)], 0.05, 7); const lever = go(t, 6.95, 7.12, 0, 1); p.line([326, 250, 326 + 8, 206 + lever * 80], 0.05, 9); p.dot(334, 206 + lever * 80, 10, 0.95); p.box(314, 234, 24, 34, 0.5, 4); star(p, 334, 286, 28, bop(t, 7.1, 0.25));
        doctor(p, { x: 226, y: 432, s: 1.3, R: cranking ? [36 + Math.cos(a) * 17, 0 + Math.sin(a) * 17] : t < 7.2 ? [62, -60 + lever * 50] : [30, -36], L: t > 7.2 ? [-26, -36] : [-14, 20], eye: zap ? 'wide' : 'dot', mouth: t > 7.2 ? 'laugh' : 'smile', up: cranking ? Math.abs(Math.sin(a)) * 3 : 0 });
      });
    }],
    [9.1, card('“It’s ALIVE!”', 66)],
    [10.6, (p, t) => {
      const sit = go(t, 11.7, 12.4, 0, 1), up = t > 12.7, walk = part(t, 12.75, 14.7), clang = 15.2, st = STEPS.reduce((n, a) => n + bop(t, a, 0.25), 0);
      shake(p, st * 9 + bop(t, clang, 0.25) * 6, t, () => {
        lab(p, t); bench(p, 100, t, false); p.at(330, -10, ring(t, clang, 1.1, 0.5) * 0.7, 1, 1, () => { p.line([0, 0, 0, 80], 0.05, 5); p.poly([-46, 112, -18, 78, 18, 78, 46, 112], 0.6); p.dot(0, 116, 13, 1); p.glow(0, 120, 90, 1, 0.5); });
        p.box(430, 330, 210, 16, 0.55, 4); p.line([530, 346, 530, 424], 0.05, 20); p.line([530, 346, 530, 424], 0.5, 13);
        if (!up) { p.at(470, 330, 0, 1, 1, () => { p.at(26, -14, -1.5 + sit * 1.5, 1.7, 1.7, () => { p.blob([-22, -8, -24, -56, 0, -66, 24, -56, 22, -8, 0, 4], 0.3); p.at(2, -86, 0, 1.1, 1.1, () => { p.oval(0, 0, 21, 22, 0.72); p.poly([-22, -8, -24, -30, 22, -30, 21, -12, 4, -11], 0.06); eyes(p, -6, -3, 7, t > 11.2 ? 'dot' : 'shut', { r: 3.6 }); mouth(p, -6, 12, 'flat', 7); p.box(-30, 6, 13, 8, 0.6, 2); }); }); p.blob([10, 0, 14, -34, 120, -30, 160, -20, 160, 0], 0.95); const tw = between(t, 10.8, 11.5) ? Math.abs(Math.sin(t * 16)) * 8 : 0; p.line([6, -4, -14, 16 - tw], 0.05, 9); p.line([6, -4, -14, 16 - tw], 0.72, 5); }); }
        else monster(p, { x: 500 - walk * 160, y: 440, f: -1, walk: walk < 1 ? (t - 13) * 3.93 : null, stride: 17, R: t > clang ? [6, -44] : [38, 0], L: t > clang ? [-14, 26] : [34, 6], eye: between(t, clang, 15.8) ? 'x' : 'dot', mouth: t > clang ? 'frown' : 'flat', tilt: bop(t, clang, 0.4) * 0.3 });
        star(p, 338, 118, 56, bop(t, clang, 0.35)); doctor(p, { x: 170, y: 436, s: 1.25, eye: t > 12.4 ? 'wide' : 'dot', mouth: t > 12.9 ? 'o' : 'laugh', R: t > 12.9 ? [14, -20] : [26, -30], L: t > 12.9 ? [-10, -20] : [-20, -30], look: [1, -0.8], lean: walk * -0.12 });
      });
    }],
    [15.9, (p, t) => zoom(p, 1.12, 320, 440, () => {
      lab(p, t); bench(p, 560, t, false); const bend = go(t, 16.5, 17, 0, 1) - go(t, 17.1, 17.6, 0, 1), has = t > 17.05, kiss = between(t, 18.2, 18.7), k = go(t, 17.9, 18.25, 0, 1);
      doctor(p, { x: 110, y: 436, s: 1.2, eye: 'wide', mouth: has ? 'smile' : 'o', look: [1, 0], R: [16, -14], L: [-6, -12] });
      if (!has) p.at(410, 440, 0, -1.25, 1.25, () => kitten(p, t));
      monster(p, { x: 300, y: 442, crouch: bend * 0.9, lean: bend * 0.35, look: [0.6, has ? 0.5 : 1], eye: kiss ? 'shut' : has ? 'happy' : 'dot', mouth: kiss ? 'o' : has ? 'smile' : 'flat', R: has ? [30, 4 - k * 18] : [30, 20 + bend * 14], L: has ? [24, 16] : [-14, 26], hold: has ? (q) => q.at(0, -4, 0, -0.85, 0.85, () => kitten(q, t, kiss ? 'shut' : 'happy')) : null });
      star(p, 410, 390, 24, bop(t, 16.6, 0.3)); if (t > 18.3) heart(p, 380, 210 - (t - 18.3) * 70, 22);
    })],
    [19, card('“He smells of graves. Run a bath.”', 46)],
    [20.6, (p, t) => {
      const splash = 21, inn = t > splash, slip = part(t, 25.4, 26.3), gone = t > 26.3, scrub = between(t, 21.9, 24.4) ? Math.sin(t * 10.5) : 0;
      shake(p, bop(t, splash, 0.4) * 10 + bop(t, 26.3, 0.5) * 12, t, () => {
        lab(p, t); p.box(470, 120, 150, 12, 0.6, 3); p.box(470, 210, 150, 12, 0.6, 3); for (let i = 0; i < 7; i++) { const y = i < 4 ? 120 : 210, x = 478 + (i % 4) * 34, last = i === 1, f = last ? part(t, 26.95, 27.2) : gone ? part(t, 26.3, 26.6 + i * 0.03) : 0; if (f < 1) p.at(x + 12, y + f * f * 250, f * 4 + (last && gone ? Math.sin(t * 24) * 0.2 : 0), 1, 1, () => { p.box(-11, -36, 22, 36, 0.75, 4); p.dot(0, -16, 7, 1); p.dot(0, -15, 2.5, 0.05, null); }); }
        if (gone) { shards(p, 540, 446, t, 26.4, 20, 1.6); star(p, 540, 400, 90, bop(t, 26.3, 0.35)); shards(p, 524, 446, t, 27.2, 6, 1); star(p, 524, 440, 28, bop(t, 27.2, 0.3)); }
        const drop = inn ? 0 : part(t, 20.6, splash), y = inn ? 452 : lin(drop * drop, 0, 1, 330, 452);
        monster(p, { bath: 1, x: 250, y, shadow: 0, coat: 0.72, sleeve: 0.72, legs: 0.72, eye: t > 25.4 ? 'wide' : t > 23.8 ? 'happy' : inn ? 'dot' : 'wide', mouth: !inn || t > 25.4 ? 'o' : t > 23.8 ? 'smile' : 'flat', look: t > 25.4 ? [1, -0.3] : [0.4, 0], R: inn ? [26, 14] : [28, -30], L: inn ? [-16, 14] : [-26, -30], tilt: scrub * 0.05, hold: t > 21.5 ? (q) => q.at(4, -4, 0, 0.8, 0.8, () => kitten(q, t, 'wide')) : null });
        p.blob([120, 366, 390, 366, 384, 440, 336, 458, 176, 458, 128, 440], 0.95); p.line([116, 364, 396, 364], 0.05, 18); p.line([116, 364, 396, 364], 0.98, 12); for (const x of [170, 344]) p.dot(x, 462, 11, 0.55);
        if (inn) for (let i = 0; i < 11; i++) p.dot(140 + i * 24, 354 + Math.sin(i * 2 + t * 2) * 5, 11 + hash(i, 2) * 8, 1, 0.5, 2); if (t > splash) for (let i = 0; i < 18; i++) { const w = t - splash, a = -Math.PI * (0.1 + 0.8 * hash(i, 1)), d = 260 + 220 * hash(i, 2); if (w < 1) p.oval(250 + Math.cos(a) * d * w, 350 + Math.sin(a) * d * w * 1.5 + 700 * w * w, 7, 11, 0.98); }
        const brush = (q) => q.at(0, 0, -0.8, 1, 1, () => { q.line([0, 0, 0, -44], 0.05, 9); q.line([0, 0, 0, -44], 0.6, 5); q.box(-14, -62, 28, 13, 0.6, 3); for (let i = -2; i < 3; i++) q.line([i * 5, -62, i * 5, -72], 0.98, 3); });
        p.blob([404, 446, 410, 436, 436, 436, 442, 446, 424, 451], 0.98); // the soap
        if (!gone) doctor(p, { x: slip ? 410 + slip * 120 : 420, y: slip ? 440 - arc(slip) * 180 : 440, s: 1.25, f: slip ? 1 : -1, turn: slip * 5.2, shadow: slip ? 0 : 0.28, eye: slip ? 'wide' : 'dot', mouth: slip ? 'o' : 'smile', R: slip ? [28, -30] : [50 + scrub * 12, -26 + scrub * 7], L: slip ? [-28, -30] : [-14, 22], hold: slip ? null : brush });
        else { p.at(548, 446, 0, 1, 1, () => { p.blob([-54, 0, -44, -26, 0, -34, 44, -24, 56, 0], 0.98); p.line([30, -16, 36, -52], 0.05, 13); p.line([30, -16, 36, -52], 0.2, 8); p.oval(38, -58, 9, 14, 0.08); p.dot(-26, -34, 16, 0.94); eyes(p, -24, -36, 6, 'x', { r: 3 }); }); }
      });
    }],
  ],
};
