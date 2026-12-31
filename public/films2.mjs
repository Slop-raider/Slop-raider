// Two old ladies at dawn, and a knight who should have mentioned his job.
import { TAU, arc, between, bop, clamp, ease, eyes, go, hash, lin, mouth, part, toon } from './pen.mjs';
import { card } from './reel.mjs';
import { heart, shake, star, zoom } from './films1.mjs';

// ---------------------------------------------------------------- the duel
const bonnet = (tone) => (p) => { p.blob([-24, 8, -34, -10, -26, -32, 4, -38, 26, -26, 20, -14, -8, -16, -18, 0], tone); p.dot(-22, -26, 7, 1); p.dot(-12, -33, 7, 0.7); };
const curls = (p) => { for (const [x, y] of [[-20, 4], [-22, -10], [-12, -21], [2, -25], [15, -20]]) p.dot(x, y, 10, 0.97, 0.05, 2.5); };
const bag = (tone) => (q) => { q.bow(0, 8, 11, Math.PI, TAU, 0.05, 3.5); q.blob([-17, 8, 17, 8, 22, 32, 0, 38, -22, 32], tone); q.dot(0, 11, 4, 0.95, 0.05, 2); };
const edith = (p, o) => toon(p, { s: 1.2, coat: 0.3, skirt: 1, sleeve: 0.3, legs: 0.9, face: (q) => { curls(q); for (const x of [1, 14]) q.dot(x, -4, 7.5, null, 0.05, 2.5); }, hat: bonnet(0.2), mouth: 'flat', chest: (q, top) => q.blob([-14, top - 4, 16, top - 4, 6, top + 12], 0.97, 0.05, 2.5), ...o });
const maud = (p, o) => toon(p, { s: 1.2, coat: 0.8, skirt: 1.15, fat: 1.2, sleeve: 0.8, legs: 0.9, face: curls, hat: bonnet(0.62), mouth: 'flat', chest: (q, top) => { for (let i = 0; i < 5; i++) q.dot(-14 + i * 8, top + 4 + Math.sin(i * 0.8) * 5, 4, 1, 0.05, 2); }, ...o });
const cane = (q) => { q.line([0, -8, 0, 52], 0.05, 7); q.line([0, -8, 0, 52], 0.55, 3.5); q.bow(-6, -8, 7, Math.PI, TAU, 0.05, 5); };
const brolly = (open) => (q) => q.at(0, 0, 1.1, 1, 1, () => { q.line([0, 14, 0, -74], 0.05, 7); q.line([0, 14, 0, -74], 0.6, 3); if (open) { q.blob([-56, -40, -44, -78, 0, -98, 44, -78, 56, -40, 28, -50, 0, -40, -28, -50], 0.15); q.line([0, -92, 0, -46], 0.6, 2); } else q.poly([-9, -10, 9, -10, 0, -74], 0.15); });
const pin = (q) => q.at(0, 0, 0.8, 1, 1, () => { q.line([0, 8, 0, -76], 0.05, 9); q.line([0, 8, 0, -76], 0.5, 5); q.box(-10, -62, 20, 50, 0.85, 5); });
const scone = (q) => { q.blob([-19, 11, -21, -5, 0, -17, 21, -5, 19, 11], 0.75); for (const [x, y] of [[-8, -3], [6, -7], [10, 3], [-3, 5]]) q.dot(x, y, 2.4, 0.2); };
function meadow(p, t, up = 1) {
  p.sky(0.35 + up * 0.2, 0.95, 0, 330);
  const y = 300 - up * 190, asleep = t < 2.6; p.glow(320, y, 210, 1, 0.7); p.dot(320, y, 56, 0.98, 0.3); eyes(p, 320, y - 6, 18, asleep ? 'shut' : 'dot', { r: 5 }); mouth(p, 320, y + 18, asleep ? 'o' : 'flat', 11);
  p.blob([-60, 340, 60, 262, 200, 270, 330, 318, 330, 500, -60, 500], 0.6, 0.4, 2.5); p.blob([250, 340, 420, 272, 560, 262, 700, 330, 700, 500, 250, 500], 0.54, 0.4, 2.5);
  p.wash(0.46, -20, 350, 680, 140); for (let i = 0; i < 26; i++) { const x = hash(i, 1) * 640, Y = 366 + hash(i, 2) * 110; p.line([x, Y, x + 4, Y - 11], 0.28, 2.5); p.line([x, Y, x - 5, Y - 8], 0.28, 2.5); }
  p.fade(0.4, () => { for (let i = 0; i < 4; i++) p.oval(((i * 210 + t * 12) % 860) - 100, 336 + i * 9, 130, 12, 1, null); });
}
function rooster(p, x, y, crow) {
  p.at(x, y, crow ? -0.35 : 0, 1.7, 1.7, () => {
    p.line([-3, 0, -3, 16], 0.05, 3); p.line([6, 0, 6, 16], 0.05, 3);
    p.blob([-22, -6, -42, -40, -24, -36, 0, -18, 6, -48, 20, -50, 20, -16, 6, 2, -10, 4], 0.95); p.blob([4, -48, 6, -62, 13, -54, 19, -62, 21, -48], 0.3);
    p.poly([20, -44, 38, crow ? -50 : -40, 21, -37], 0.5); if (crow) p.poly([20, -38, 36, -30, 18, -32], 0.5); p.dot(14, -43, 2.6, 0.05);
  });
}
function butler(p, x, y, s, t, eye = 'dot', hurt = false) {
  const hop = between(t, 22.3, 22.7) ? 10 + Math.abs(Math.sin((t - 22.3) * 14)) * 20 : 0;
  toon(p, { x, y, s: s * 1.05, tall: 14, coat: 0.08, legs: 0.08, up: hop, eye: hop ? 'x' : eye, mouth: hop ? 'o' : 'flat', R: hop ? [16, -26] : [14, 14], L: hop ? [-16, -26] : [-12, 28], feet: hop ? [[-8, 0], [16, -18]] : undefined, face: (q) => q.blob([0, 6, 8, 3, 20, 8, 8, 10], 0.5, null), hold: hurt || hop ? null : (q) => q.box(-16, -9, 32, 5, 0.9, 1), hat: (q) => q.blob([-20, -10, -12, -24, 14, -22, 18, -10, 2, -17], 0.5) });
  if (hurt) p.box(x + 1, y - 13, 26, 15, 0.98, 5);
}
const PACES = [10.4, 10.9, 11.4, 11.9, 12.4, 12.9], CLASHES = [17.3, 17.9, 18.4, 18.9];

export const duelFilm = {
  key: 'duel', name: 'An Affair of Honour', line: 'Two old friends. One old recipe.', tint: ['#240d18', '#ffe6da'], iris: [320, 300],
  cues: [[1.8, 'whistle'], [3.8, 'step'], [4.4, 'step'], [5, 'step'], [5.6, 'step'], [6.2, 'step'], [6.8, 'step'], [10.4, 'step'], [10.9, 'squeak'], [11.4, 'step'], [11.9, 'squeak'], [12.4, 'step'], [12.9, 'squeak'], [13.9, 'clink'], [14.6, 'crash'], [16, 'thud'], [17.3, 'clink'], [17.9, 'clink'], [18.4, 'clink'], [18.9, 'crash'], [20.4, 'rise'], [21.7, 'thud'], [22.3, 'bang'], [25.6, 'wet'], [26.5, 'clink'], [27.2, 'kiss']],
  shots: [
    [0, (p, t) => {
      meadow(p, t, ease(part(t, 0, 2.6)));
      for (const x of [60, 200]) { p.line([x, 410, x, 316], 0.05, 14); p.line([x, 410, x, 316], 0.5, 9); } p.line([-10, 350, 240, 344], 0.05, 13); p.line([-10, 350, 240, 344], 0.5, 8);
      const crow = between(t, 1.8, 2.7); rooster(p, 130, 318, crow); if (crow) for (let i = 0; i < 3; i++) p.bow(200, 232, 22 + i * 18 + ((t * 60) % 18), -0.7, 0.4, 1, 4);
    }],
    [3.3, (p, t) => {
      meadow(p, t); const v = part(t, 3.4, 7.1), on = v < 1, w = on ? t * 10.4 : null, tap = on ? Math.abs(Math.sin(t * 5.2)) * 9 : 0;
      butler(p, 320, 372, 0.92, t);
      edith(p, { x: lin(v, 0, 1, -50, 226), y: 432, walk: w, stride: 8, lean: 0.24, R: [30, 20 - tap], hold: cane, eye: 'angry', L: [-10, 20], holdL: bag(0.12) });
      maud(p, { x: lin(v, 0, 1, 690, 414), y: 432, f: -1, walk: w, stride: 8, lean: 0.2, R: [30, 11 + tap], hold: cane, eye: 'angry', L: [-10, 20], holdL: bag(0.45) });
    }],
    [7.9, card('“You called my scones DRY.”', 48)],
    [9.9, (p, t) => {
      meadow(p, t); const n = PACES.reduce((a, at) => a + ease(part(t, at - 0.2, at + 0.05)), 0), turned = t > 13.3, w = between(t, 10.2, 13) ? (t - 10.4) * TAU : null, X = 26 + n * 27, dig = between(t, 13.6, 15.6), armed = t > 15.6, rum = dig ? Math.sin(t * 34) * 6 : 0;
      butler(p, 320, 366, 0.92, t, t > 14 ? 'wide' : 'dot');
      const lady = (o, s, who) => who(p, { x: 320 - s * X, y: 436, f: turned ? s : -s, walk: w, stride: 12, eye: 'angry', L: dig ? [24, 26 + s * rum] : [-10, 20], R: armed ? [34, 0] : dig ? [30, 30 - s * rum] : [16, 26], ...o });
      lady({ holdL: bag(0.12), hold: armed ? brolly(t > 16) : null }, 1, edith);
      lady({ holdL: bag(0.45), hold: armed ? pin : null, crouch: w ? Math.max(0, Math.sin(w)) * 0.14 : 0 }, -1, maud);
      for (let i = 0; i < 12; i++) { const v = (t - 13.9 - i * 0.15) / 0.8; if (v > 0 && v < 1) { const s = i % 2 ? 1 : -1; p.at(320 + s * (X - 24) - s * v * (30 + hash(i, 2) * 90), 380 - arc(v) * (110 + hash(i, 3) * 90) + v * 50, v * 8, 1, 1, () => { if (i % 3 === 0) { p.dot(0, 0, 12, 0.7); p.line([-10, -4, 9, 5], 0.4, 2.5); } else { p.line([-15, 0, 15, 0], 0.05, 8); p.line([-15, 0, 15, 0], 0.95, 4); if (i % 3 === 1) p.oval(16, 0, 9, 6, 0.95); } }); } }
      star(p, 320 - X + 70, 330, 70, bop(t, 16, 0.3));
    }],
    [16.7, (p, t) => {
      const k = CLASHES.reduce((a, at) => a + bop(t, at, 0.2), 0), near = Math.min(...CLASHES.map((a) => Math.abs(t - a))), sw = t < 19.1 ? clamp(1 - near * 5) : 0, side = CLASHES.filter((a) => a <= t).length % 2 ? 1 : -1;
      const done = t > 19.9, tired = between(t, 19.1, 19.9), v = part(t, 20.4, 21.7), hit = t > 21.7, ow = bop(t, 21.7, 0.5);
      shake(p, k * 7, t, () => zoom(p, 1.3, 320, 436, () => {
        meadow(p, t); butler(p, 334, 356, 0.85, t, 'wide');
        edith(p, { x: 206 + sw * 22, y: 436, eye: tired ? 'shut' : hit ? 'wide' : 'angry', mouth: tired ? 'o' : 'flat', lean: tired ? 0.3 : sw * 0.2, L: done ? (t < 20.4 ? [-34, -28] : [36, -14]) : [-10, 24], R: tired || done ? [24, 30] : [36, sw * 14 * side - 12], hold: done ? null : brolly(false), holdL: between(t, 19.9, 20.4) ? scone : null });
        maud(p, { x: 434 - sw * 22 + ow * 16, y: 436, f: -1, eye: tired ? 'shut' : hit ? (t < 22.4 ? 'x' : 'dot') : t > 20.4 ? 'wide' : 'angry', mouth: tired || t > 20.4 ? 'o' : 'flat', look: [0.6, t > 20.4 ? -1 : 0], lean: tired ? 0.3 : hit ? -0.3 * ow : sw * 0.2, R: tired || done ? [24, 30] : [36, -sw * 14 * side - 12], hold: done ? null : pin });
        star(p, 320, 330, 46, k);
        if (t > 20.4) { const w = part(t, 21.7, 22.3), [X, Y, a] = !hit ? [lin(v, 0, 1, 250, 424), 330 - arc(v) * 190 - v * 40, v * 14] : [lin(w, 0, 1, 424, 344), lin(w * w, 0, 1, 290, 372) - arc(w) * 30, w * 6]; p.at(X, Y, a, 1, 1, () => scone(p)); }
        star(p, 420, 286, 36, bop(t, 21.7, 0.3)); star(p, 344, 362, 44, bop(t, 22.3, 0.35));
      }));
    }],
    [22.75, card('“…It IS dry.”', 58)],
    [24.4, (p, t) => zoom(p, 1.3, 316, 446, () => {
      meadow(p, t); butler(p, 528, 392, 0.95, t, 'shut', true);
      const pour = between(t, 25.3, 26.1), k = go(t, 26.8, 27.2, 0, 1), clink = t > 26.2 && k < 0.1, giggle = between(t, 24.5, 25.3) ? Math.abs(Math.sin(t * 16)) * 4 : 0;
      const cup = (q) => { q.blob([-12, -10, 12, -10, 8, 8, -8, 8], 1); q.bow(14, -2, 5, -1.5, 1.6, 0.05, 3); }, pot = (q) => q.at(0, 0, pour ? 0.5 : 0, 1, 1, () => { q.hose(12, 0, 34, -14, 0, 6, 0.4); q.blob([-22, -14, 18, -14, 22, 14, -20, 14], 0.4); q.dot(0, -19, 5, 0.4); });
      p.fade(0.3, () => p.oval(320, 446, 60, 8, 0.05, null)); p.line([320, 440, 320, 372], 0.05, 16); p.line([320, 440, 320, 372], 0.6, 10);
      edith(p, { x: 190 + k * 58, y: 440, up: giggle, eye: k > 0.8 ? 'shut' : 'happy', mouth: giggle ? 'laugh' : k > 0.8 ? 'o' : 'smile', lean: k * 0.3, R: clink ? [66, -10] : t < 26.2 ? [58, pour ? -18 : 6] : [30, 20], hold: t < 26.2 ? pot : cup });
      maud(p, { x: 440 - k * 36, y: 440, f: -1, up: giggle, eye: k > 0.8 ? 'wide' : 'happy', mouth: giggle ? 'laugh' : 'smile', R: clink ? [60, -10] : [44, 8], hold: cup });
      p.oval(320, 372, 84, 14, 0.98); if (pour) p.line([294, 318, 312, 330, 318, 354], 0.45, 5); if (t < 26.2) p.at(320, 360, 0, 1, 1, () => cup(p));
      star(p, 314, 316, 24, bop(t, 26.5, 0.25)); if (t > 27.2) heart(p, 330, 250 - (t - 27.2) * 50, 15);
    })],
  ],
};

// ---------------------------------------------------------------- the knight
const plume = (p) => p.blob([-6, -28, -16, -50, -42, -48, -48, -26, -34, -30, -20, -26], 0.95);
const helmet = (shut) => (p) => {
  if (shut < 0.95) { p.blob([-26, 16, -28, -14, -10, -31, 14, -30, 24, -16, 14, -13, -10, -14, -16, 18], 0.72); p.at(-4, -12, -0.5 * (1 - shut), 1, 1, () => p.blob([-6, -12, 28, -12, 36, -2, 26, 2, -4, 2], 0.85)); return plume(p); }
  p.blob([-26, 18, -28, -14, -10, -31, 14, -30, 27, -12, 34, 2, 22, 22, -6, 26], 0.72); p.line([4, -5, 30, -4], 0.05, 6); for (const x of [10, 18]) p.line([x, 6, x + 2, 14], 0.05, 3); plume(p);
};
const nigel = (p, o) => toon(p, { coat: 0.72, legs: 0.62, sleeve: 0.66, glove: 0.8, shoe: 0.55, skin: o.soot ? 0.3 : 0.95, hat: o.bare ? (q) => { for (let i = 0; i < 6; i++) q.line([-12 + i * 5, -19, -16 + i * 7, -34], 0.05, 4); } : helmet(o.visor || 0), chest: (q, top) => { q.line([-14, top + 24, 18, top + 24], 0.3, 2.5); heart(q, 4, top + 13, 8, 0.4); }, ...o });
const posy = (burnt) => (q) => { q.line([0, 14, 0, -20], 0.05, 6); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5, X = Math.cos(a) * 25, Y = -10 + Math.sin(a) * 24; q.line([0, -8, X, Y], burnt ? 0.05 : 0.3, 3); if (!burnt) { q.dot(X, Y, 8, 1, 0.05, 2.5); q.dot(X, Y, 3, 0.45); } } };
// Dragons stand on (x, y). f = -1 faces left.
function dragon(p, { x, y, s = 1, f = -1, tone = 0.5, t = 0, eye = 'dot', gob = 'flat', big = 0, lean = 0, look = [0, 0], tie, pearls, ribbon, arm = [34, 6], hold, up = 0 }) {
  p.fade(0.28, () => p.oval(x, y, 70 * s, 9 * s, 0.05, null));
  p.at(x, y - up, 0, s * f, s, () => {
    p.hose(-40, -14, -96, -30 + Math.sin(t * 3) * 8, -26, 20, tone); p.poly([-108, -26, -94, -54, -84, -26], tone);
    p.blob([-30, -90, -104, -150 + Math.sin(t * 5) * 6, -96, -90, -76, -84, -66, -62, -34, -56], tone * 0.72);
    for (const y0 of [-30, -58, -86]) p.poly([-42, y0 + 10, -60, y0 - 6, -36, y0 - 14], 0.85);
    for (const fx of [-26, 26]) p.blob([fx - 20, 2, fx - 18, -16, fx + 16, -16, fx + 26, 2], tone);
    const b = 1 + big * 0.5; p.blob([-44, -6, -48 * b, -60, -32, -122, 22, -122, 44 * b, -60, 42 * b, -6], tone); p.blob([-10, -8, -8, -96, 18, -108, 38 * b, -60, 36 * b, -8], 0.88, null); for (let i = 0; i < 4; i++) p.line([-2, -26 - i * 20, 32 * b, -24 - i * 20], 0.65, 2.5);
    if (tie) p.poly([10, -112, 24, -112, 30, -66, 18, -54, 8, -66], 0.12);
    p.at(4, -122, lean, 1, 1, () => {
      p.poly([-20, -40, -40, -76, -6, -52], 0.92); p.poly([4, -48, 0, -86, 24, -52], 0.92);
      p.blob([-24, 12, -30, -34, -8, -56, 24, -52, 38, -34, 72, -30, 82, -12, 68, 4, 20, 14], tone);
      p.oval(70, -22, 3.5, 5, 0.05, null); for (const X of [9, 31]) p.oval(X, -34, 9, 11, 0.97, 0.05, 2); eyes(p, 20, -34, 11, eye === 'wide' ? 'dot' : eye, { look, r: eye === 'wide' ? 3 : 5 });
      if (gob === 'laugh') { p.poly([24, -4, 78, -8, 66, 22, 30, 18], 0.05); for (const X of [36, 50, 64]) p.poly([X - 5, -4, X + 5, -5, X, 6], 1, null); } else if (gob === 'o') p.oval(70, -2, 8, 9, 0.05); else { p.c.beginPath(); p.c.moveTo(28, -4); p.c.quadraticCurveTo(54, gob === 'smile' ? 10 : -6, 78, gob === 'smile' ? -10 : -2); p.done(null, 0.05, 3); p.poly([60, -4, 68, -5, 64, 6], 1, 0.05, 2); }
      if (tie) p.blob([44, -12, 60, -18, 78, -14, 72, -4, 58, -8], 0.12); if (ribbon) { p.poly([-14, -52, -40, -70, -36, -40], 0.98); p.poly([-14, -52, 10, -74, 12, -44], 0.98); p.dot(-14, -53, 7, 0.75); }
    });
    if (pearls) for (let i = 0; i < 6; i++) p.dot(-20 + i * 10, -110 + Math.sin(i * 0.63) * 9, 5, 1, 0.05, 2);
    p.hose(14, -88, 14 + arm[0], -68 + arm[1], -12, 15, tone); p.at(14 + arm[0], -68 + arm[1], 0, 1, 1, () => { hold?.(p); p.dot(0, 0, 10, tone); });
  });
}
function cave(p, t) {
  p.wash(0.3); for (let i = 0; i < 22; i++) { const x = hash(i, 1) * 640, y = hash(i, 2) * 340; p.blob([x, y, x + 56, y - 14, x + 74, y + 26, x + 10, y + 32], 0.26, null); }
  p.wash(0.2, -20, 392, 680, 100); for (const x of [34, 606]) { const f = Math.sin(t * 17 + x) * 4; p.line([x, 150, x, 110], 0.05, 11); p.line([x, 150, x, 110], 0.5, 6); p.glow(x, 90, 110, 0.95, 0.55); p.blob([x - 11, 108, x - 5, 82 - f, x, 64 - f * 2, x + 9, 86, x + 11, 108], 0.98); }
}
function dinner(p, t) {
  const stomp = bop(t, 10.3, 0.3) + bop(t, 11, 0.3), fire = between(t, 23.4, 24.4), slap = bop(t, 25.4, 0.35);
  shake(p, stomp * 8 + (fire ? 7 : 0) + slap * 8, t, () => {
    cave(p, t);
    const soot = t > 23.6, visor = t < 12.8 ? part(t, 12.72, 12.8) : t < 18 ? 1 : 0, sniff = go(t, 10.8, 11.4, 0, 1) - go(t, 12.2, 12.7, 0, 1), breath = go(t, 21.5, 23.2, 0, 1) * (t < 23.4 ? 1 : 0), laugh = t > 24.6, h = laugh ? Math.abs(Math.sin(t * 13)) * 5 : 0;
    const spoon = between(t, 13.45, 14.45) ? Math.abs(Math.sin((t - 13.45) * TAU)) : 0, slurp = between(t, 14.6, 16), sword = between(t, 19.4, 21.4), fallen = t > 19.6, off = t > 25.4;
    dragon(p, { x: 520, y: 430, s: 1.55, tone: 0.42, t, tie: 1, big: breath, lean: sniff * 0.14 - breath * 0.25 + (fire ? 0.12 : 0), up: h, eye: laugh ? 'happy' : breath > 0.5 || fallen ? 'wide' : 'angry', gob: fire || laugh ? 'laugh' : breath > 0.1 ? 'o' : 'flat', look: [1, 0.6], arm: between(t, 25.1, 25.8) ? [104, -14] : slurp ? [56, -44] : [30, 16], hold: slurp ? (q) => q.at(0, 0, -0.5, 1, 1, () => { q.line([0, 0, 40, 0], 0.05, 9); q.line([0, 0, 40, 0], 0.9, 4); q.oval(48, 0, 14, 8, 0.9); }) : null });
    dragon(p, { x: 100, y: 430, s: 1.18, f: 1, tone: 0.55, t: t + 1, pearls: 1, lean: go(t, 26.7, 27.1, 0, 0.3), eye: t > 27 ? 'shut' : laugh ? 'happy' : 'dot', gob: t > 27.05 ? 'o' : laugh ? 'smile' : 'flat', look: [1, sword ? 1 : 0.4], arm: [30, 20] });
    if (fire) { const v = part(t, 23.4, 23.6); p.fade(1 - part(t, 24.1, 24.4), () => { for (let i = 0; i < 18; i++) { const u = ((i / 18 + t * 3) % 1) * v; p.dot(400 - u * 220, 238 + u * 60 + Math.sin(i * 5 + t * 30) * 24 * u, 12 + u * 38, 0.75 + 0.25 * hash(i, 3), null); } p.glow(290, 270, 250, 1, 0.7); }); }
    nigel(p, { x: 306 - go(t, 25.4, 25.6, 0, 16), y: 430, s: 1.25, visor, bare: off, soot, crouch: slap * 0.6, eye: fire ? 'shut' : t > 27.05 ? 'happy' : 'wide', mouth: t > 27.05 ? 'smile' : between(t, 11.9, 12.3) ? 'o' : soot ? 'flat' : 'grit', look: sword ? [0, 1] : [1, -0.7], tilt: spoon * -0.08, R: spoon ? [30, 14 - spoon * 40] : [24, 16], hold: between(t, 13.2, 16.6) ? (q) => q.at(0, 0, -0.7, 1, 1, () => { q.line([0, 0, 0, -20], 0.05, 6); q.line([0, 0, 0, -20], 0.95, 3); q.oval(0, -26, 6, 8, 0.95, 0.05, 2); }) : null, L: [-22, 14], holdL: posy(soot) });
    if (soot) for (let i = 0; i < 4; i++) { const v = (t * 0.6 + i / 4) % 1; p.fade(0.6 * (1 - v), () => p.dot(296 + Math.sin(t * 2 + i) * 10, 262 - v * 100, 7 + v * 13, 0.7, null)); }
    p.box(190, 352, 240, 18, 0.62, 4); for (const x of [212, 408]) { p.line([x, 372, x, 444], 0.05, 14); p.line([x, 372, x, 444], 0.5, 8); }
    for (const [x, s] of [[222, 1], [318, 0.8], [396, 1.3]]) { p.blob([x - 24 * s, 334, x + 24 * s, 334, x + 14 * s, 353, x - 14 * s, 353], 0.95); p.oval(x, 334, 20 * s, 4.5 * s, 0.4, 0.05, 2); }
    star(p, 336, 282, 28, bop(t, 12.8, 0.3) + bop(t, 13.7, 0.2) + bop(t, 14.2, 0.2));
    if (between(t, 18.4, 21.5)) { // what he forgot to leave at home
      const s = go(t, 18.5, 19.4, 0, 1), d = part(t, 19.4, 19.6), lie = d >= 1;
      p.at(272 - s * 14 - d * 40, lie ? 452 : 366 + d * 84, lie ? 1.57 : 0.25 + s * 0.5 + d * 0.7, 1.3, 1.3, () => { p.poly([-6, -10, 6, -10, 5, 74, 0, 86, -5, 74], 0.96); p.line([-17, -10, 17, -10], 0.05, 9); p.line([-17, -10, 17, -10], 0.6, 5); p.line([0, -12, 0, -30], 0.05, 9); });
      star(p, 200, 446, 50, bop(t, 19.6, 0.4)); if (lie) { p.box(46, 380, 186, 36, 0.95, 3); p.text('Dragon-Slayer', 139, 399, 20, 0.05); p.line([160, 416, 160, 444], 0.95, 2.5); }
    }
    if (off) { const v = t - 25.4, b = v < 0.5 ? arc(v / 0.5) * 120 + (1 - v * 2) * 130 : v < 1 ? arc((v - 0.5) / 0.5) * 60 : 0, X = Math.max(70, 290 - v * 170); p.at(X, 436 - b, v < 1.3 ? -v * 7 : -9.1, 1.2, 1.2, () => helmet(1)(p)); star(p, X, 446, 24, bop(t, 25.9, 0.2) + bop(t, 26.4, 0.2)); }
    star(p, 330, 320, 60, slap); if (t > 27.1) heart(p, 268, 230 - (t - 27.1) * 40, 17);
  });
}

export const knightFilm = {
  key: 'knight', name: 'Meet the Parents', line: 'Nigel has brought flowers.', tint: ['#0a1a10', '#eef6cf'], iris: [280, 280],
  cues: [[0.4, 'clink'], [0.9, 'clink'], [1.4, 'clink'], [1.9, 'clink'], [2.4, 'clink'], [3.3, 'crash'], [4.4, 'thud'], [4.9, 'thud'], [5.4, 'thud'], [6.2, 'squeak'], [7.5, 'kiss'], [10.3, 'thud'], [11, 'thud'], [12, 'wet'], [12.8, 'bang'], [13.7, 'clink'], [14.2, 'clink'], [14.9, 'wet'], [15.5, 'wet'], [19.6, 'crash'], [21.6, 'rise'], [23.4, 'thunder'], [25.4, 'thud'], [25.9, 'clink'], [26.4, 'clink'], [27.1, 'kiss']],
  shots: [
    [0, (p, t) => {
      p.sky(0.25, 0.8, 0, 420); p.dot(120, 90, 34, 0.95); for (const [x, y] of [[60, 140], [250, 70]]) p.blob([x, y, x + 24, y - 22, x + 66, y - 24, x + 104, y - 4, x + 80, y + 10], 0.75, null);
      p.poly([-20, 490, -20, 440, 420, 330, 660, 330, 660, 490], 0.4); p.blob([400, 350, 410, 120, 500, 50, 600, 30, 700, 80, 700, 400, 420, 380], 0.3); for (let i = 0; i < 8; i++) p.line([440 + i * 24, 100 + (i % 3) * 30, 460 + i * 22, 116 + (i % 3) * 30], 0.18, 3);
      p.blob([462, 350, 466, 200, 524, 160, 582, 200, 586, 350], 0.55); for (let i = 0; i < 4; i++) p.line([486 + i * 25, 206, 486 + i * 25, 340], 0.35, 3); p.dot(506, 262, 12, null, 0.05, 7); p.dot(506, 262, 12, null, 0.9, 3); p.text('MIND THE HOARD', 524, 142, 17, 0.95, { font: '700' });
      const v = part(t, 0.2, 2.8), x = lin(v, 0, 1, 20, 400), q = between(t, 3, 4) ? Math.sin(t * 60) * 3 : 0, k = [4.4, 4.9, 5.4].reduce((a, at) => a + bop(t, at, 0.2), 0), there = t > 4.1;
      nigel(p, { x: x + (there ? 34 : 0), y: 446 - x * 0.24 + (there ? 0 : 8), s: 1.2, walk: v < 1 ? t * 12.5 : null, feet: q ? [[-6 - q, 0], [6 + q, 0]] : undefined, eye: t > 3 ? 'wide' : 'dot', mouth: t > 3 ? 'grit' : 'smile', L: [18, 14], holdL: posy(false), R: there ? [k ? 48 : 34, -10] : [16, 26] });
      star(p, 506, 262, 28, k);
    }],
    [5.7, (p, t) => {
      cave(p, t); const open = go(t, 5.8, 6.8, 0, 1), g = go(t, 6.8, 7.4, 0, 1), kissed = t > 7.45;
      p.blob([196, 396, 200, 160, 320, 80, 440, 160, 446, 396], 0.85); if (open > 0.1) nigel(p, { x: 292 + go(t, 7, 7.4, 0, 30), y: 412, s: 1.3, eye: kissed ? 'happy' : 'wide', mouth: kissed ? 'smile' : 'grit', L: [28, 8], holdL: posy(false) });
      p.at(204, 0, 0, 1 - open * 0.88, 1, () => { p.blob([0, 396, 4, 160, 120, 80, 232, 160, 236, 396], 0.52); for (let i = 1; i < 6; i++) p.line([i * 39, 150, i * 39, 388], 0.35, 3); });
      dragon(p, { x: 540 - g * 74, y: 418, s: 1, tone: 0.66, t, ribbon: 1, eye: kissed ? 'shut' : 'happy', gob: between(t, 7.35, 7.75) ? 'o' : 'smile', up: g > 0 && g < 1 ? Math.abs(Math.sin(t * 11)) * 14 : 0, arm: [30, 0] });
      if (t > 7.5) heart(p, 360, 210 - (t - 7.5) * 70, 19);
    }],
    [8.2, card('“Mother. Father.\nThis is Nigel.”', 46)],
    [9.9, dinner], [16.7, card('“And what do you do for a living, Nigel?”')], [18.4, dinner],
  ],
};
