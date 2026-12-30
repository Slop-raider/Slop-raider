// The rest of the prop box: harbour, messy kitchen, night train, jungle, and the
// ground that everything stands on. Same shape as in props.mjs.
import { TAU, bricks, dabs, hash, leaf, shade, stripes } from './brush.mjs';

const W = (o) => o.w || 100, H = (o) => o.h || 100;
const local = (o, v) => [v[0] - o.x, v[1] - o.y, v[2] - o.x, v[3] - o.y];
const BRIGHT = ['#d9553f', '#e39a3b', '#edc452', '#6f9f58', '#3f8583', '#4a6fa5', '#8a5a8f', '#c7738a'];

export const MORE = {
  // ----- harbour -----
  boat: {
    n: (o) => (o.v % 2 ? 'a striped sail' : 'a sailing boat'), b: [-128, -290, 128, 14],
    d(p, o) {
      const c = o.c;
      p.box(-5, -284, 10, 250, '#7a5238');
      p.poly([6, -278, 70, -160, 108, -72, 8, -66], '#f4ead4');
      if (o.v % 2) for (let i = 0; i < 4; i++) { const y = -232 + i * 44, e = (y + 278) * 0.49; p.poly([7, y, 6 + e, y, 14 + e, y + 21, 7, y + 21], c, null); }
      else p.rub(12, -190, 50, 116, '#d5c4a4', 4, true);
      p.poly([-8, -262, -84, -76, -9, -66], o.v % 3 ? '#f4ead4' : shade(c, 0.3)); p.poly([0, -290, 34, -280, 0, -270], '#d9553f');
      p.blob([-130, -50, 0, -40, 130, -54, 100, 6, 60, 13, -84, 13, -110, 2], c);
      p.line([-112, -34, 0, -28, 110, -38], '#f4ead4', 6); p.rub(-92, -22, 180, 26, shade(c, -0.25), 3);
      for (const x of [-50, 0, 50]) p.ell(x, -13, 7, 7, '#e8d7a6');
    },
  },
  rowboat: { n: 'a rowing boat', b: [-90, -40, 90, 8], d(p, o) { const c = o.c; p.blob([-96, -40, 0, -24, 96, -40, 68, 8, -68, 8], c); p.ell(0, -27, 70, 7, shade(c, -0.4)); p.box(-34, -32, 14, 8, '#d9b070'); p.box(22, -32, 14, 8, '#d9b070'); p.line([-68, -12, 0, -5, 68, -12], shade(c, 0.55), 4); p.line([-20, -30, -84, 0], '#a87a4a', 5); } },
  lighthouse: {
    n: 'a lighthouse', b: [-84, -620, 84, 2],
    d(p) {
      p.poly([-72, 0, -46, -500, 46, -500, 72, 0], '#f4ead6');
      for (let i = 0; i < 4; i++) { const y = -70 - i * 118, a = 71 + (y / 500) * 26, b = 71 + ((y - 60) / 500) * 26; p.poly([-a, y, -b, y - 60, b, y - 60, a, y], '#cf4b3c', null); }
      p.rub(-36, -480, 70, 470, '#b99f7a', 5, true, 0.2); p.box(-60, -512, 120, 16, '#4a4348'); p.box(-32, -570, 64, 58, '#f8db7c');
      for (const x of [-32, 0, 32]) p.line([x, -570, x, -512], '#4a4348', 5);
      p.poly([-42, -566, 0, -622, 42, -566], '#cf4b3c'); p.box(-20, -80, 40, 80, '#6b4632');
      for (const y of [-170, -290, -410]) p.box(-9, y, 18, 28, '#6d8f9a');
    },
  },
  container: { n: 'a shipping container', b: [-112, -106, 112, 2], d(p, o) { const c = o.c; p.box(-110, -104, 220, 104, c); for (let x = -98; x < 104; x += 17) p.line([x, -94, x, -10], shade(c, -0.24), 6); p.rub(-104, -96, 206, 88, shade(c, 0.35), 5); p.line([-106, -101, 106, -101], shade(c, 0.4), 4); } },
  crane: {
    n: 'a harbour crane', b: [-60, -600, 330, 2],
    d(p, o) {
      const c = o.c;
      for (const x of [-46, 34]) p.box(x, -540, 13, 540, c);
      for (let y = -520; y < -20; y += 74) { p.line([-40, y, 40, y + 74], c, 6); p.line([40, y, -40, y + 74], shade(c, -0.2), 6); }
      p.box(-60, -548, 390, 24, c); for (let x = -40; x < 310; x += 40) p.line([x, -526, x + 20, -546], shade(c, -0.35), 4);
      p.box(-40, -600, 74, 56, shade(c, 0.25)); p.box(-24, -590, 34, 26, '#8fb6bf');
      p.line([286, -524, 286, -330], '#4a4348', 4); p.line([286, -330, 298, -312, 282, -302, 276, -314], '#4a4348', 6);
    },
  },
  buoy: { n: 'a buoy', b: [-28, -84, 28, 8], d(p, o) { p.ell(0, -76, 7, 7, '#f7d058'); p.poly([-15, -18, -8, -70, 8, -70, 15, -18], o.c); p.poly([-12, -40, -10, -56, 10, -56, 12, -40], '#f6ecd6', null); p.blob([-31, -24, 31, -24, 20, 8, -20, 8], o.c); } },
  coil: { n: 'a coil of rope', b: [-38, -42, 38, 6], d(p) { for (let i = 0; i < 5; i++) p.ell(p.j(2), -5 - i * 6, 34 - i * 2, 10, '#d8b777', '#8f6a3a', 0, 2.6); p.ell(0, -30, 14, 5, '#6d4e30', null); } },
  trap: { n: 'a lobster pot', b: [-46, -54, 46, 2], d(p) { p.blob([-48, 2, -46, -32, -24, -55, 24, -55, 46, -32, 48, 2], '#8a6a4a'); for (let i = 0; i < 6; i++) { p.line([-36 + i * 13, -4, -20 + i * 10, -46], '#e0c890', 2); p.line([36 - i * 13, -4, 20 - i * 10, -46], '#e0c890', 2); } p.box(-46, -6, 92, 7, '#b88a54'); } },
  anchor: { n: 'an anchor', b: [-42, -96, 42, 4], d(p) { const c = '#4b525c'; p.ell(0, -86, 9, 9, null, c, 0, 5); p.line([0, -76, 0, -6], c, 9); p.line([-20, -64, 20, -64], c, 8); p.line([-38, -28, -26, 6, 0, -2], c, 8); p.line([38, -28, 26, 6, 0, -2], c, 8); } },
  parasol: { n: 'a beach umbrella', b: [-104, -176, 104, 2], d(p, o) { p.box(-4, -150, 8, 150, '#e6d2a8'); const n = 6; for (let i = 0; i < n; i++) { const a = -98 + (196 * i) / n, b = -98 + (196 * (i + 1)) / n, k = i % 2 ? '#f8efdb' : o.c; p.poly([0, -174, a * 0.72, -150, a, -104, (a + b) / 2, -112, b, -104, b * 0.72, -150], k, shade(k, -0.25)); } p.ell(0, -174, 5, 5, o.c); } },
  towel: { n: 'a beach towel', b: [-84, -34, 84, 4], d(p, o) { p.poly([-62, -32, 82, -32, 62, 2, -82, 2], shade(o.c, 0.55)); for (let i = 0; i < 5; i++) { const x = -58 + i * 29; p.poly([x, -31, x + 14, -31, x - 6, 1, x - 20, 1], o.c, null); } } },
  deckchair: { n: 'a deckchair', b: [-58, -98, 58, 2], d(p, o) { p.line([-44, 0, 50, -92], '#8a6040', 6); p.line([44, 0, -22, -60], '#8a6040', 6); p.poly([44, -92, 56, -82, 4, -24, -48, -30, -44, -40, -4, -38], '#f6ecd6'); p.poly([34, -81, 45, -72, 32, -57, 22, -68], o.c, null); p.poly([10, -55, 20, -44, 6, -28, -6, -38], o.c, null); p.poly([-20, -38, -20, -28, -36, -30, -34, -40], o.c, null); } },
  sandcastle: { n: 'a sandcastle', b: [-62, -98, 62, 2], d(p) { const c = '#d9b26a'; p.box(-54, -36, 108, 36, c); for (const x of [-46, 46, 0]) { for (let i = -1; i <= 1; i++) p.box(x - 4 + i * 11, x ? -65 : -79, 8, 12, shade(c, 0.1)); p.box(x - 15, x ? -56 : -70, 30, x ? 56 : 70, shade(c, 0.1)); } p.blob([-11, 1, -11, -20, 0, -30, 11, -20, 11, 1], '#7d5c34'); p.line([0, -78, 0, -98], '#7a5238', 2.5); p.poly([0, -98, 18, -92, 0, -86], '#d9553f'); p.rub(-50, -30, 32, 24, shade(c, -0.25), 3); } },
  ball: { n: 'a beach ball', b: [-28, -56, 28, 2], d(p, o) { p.ell(0, -28, 27, 27, '#f8efdb'); p.blob([0, -54, -25, -40, -22, -12, -8, -4, -13, -30], o.c, null); p.blob([4, -53, 25, -40, 24, -14, 12, -20], '#4a8fb0', null); p.ell(0, -28, 27, 27, null, '#8a7a68'); } },

  // ----- kitchen -----
  pan: { n: 'a frying pan', b: [-40, 0, 40, 128], d(p, o) { p.box(-6, 2, 12, 54, '#4a3e42'); p.ell(0, 88, 38, 38, o.c); p.ell(0, 88, 29, 29, shade(o.c, 0.14)); p.line([-18, 78, -8, 67, 4, 66], shade(o.c, 0.6), 5); } },
  pot: { n: 'a cooking pot', b: [-52, -78, 52, 2], d(p, o) { const c = o.c; p.box(-52, -48, 104, 9, shade(c, -0.3)); p.box(-40, -60, 80, 60, c); p.rub(-32, -50, 62, 42, shade(c, 0.4), 4, true); p.ell(0, -72, 6, 5, shade(c, -0.3)); p.ell(0, -61, 42, 9, shade(c, 0.14)); } },
  shelf: { n: 'a shelf', b: (o) => [-W(o) / 2, -4, W(o) / 2, 34], d(p, o) { const w = W(o), c = o.c || '#a87246'; for (let x = -w / 2 + 40; x < w / 2 - 10; x += 190) p.poly([x, 14, x + 16, 14, x + 16, 44, x + 4, 30], shade(c, -0.25)); p.box(-w / 2, 0, w, 17, c); p.rub(-w / 2 + 6, 2, w - 12, 13, shade(c, 0.35), 2); } },
  hook: { n: '', skip: 1, b: (o) => [0, -8, W(o), 10], d(p, o) { p.box(0, -5, W(o), 9, '#6b5a58'); } },
  garlic: { n: 'a string of garlic', b: [-22, 0, 22, 118], d(p) { p.line([0, 0, 0, 30], '#a8905c', 4); for (let i = 0; i < 9; i++) p.ell((i % 2 ? 9 : -9) + p.j(2), 26 + i * 10, 11, 10, '#f1e8d8', '#b8a78e'); } },
  sausages: { n: 'a string of sausages', b: [-30, 0, 30, 104], d(p) { for (let i = 0; i < 5; i++) p.ell(i % 2 ? 9 : -9, 14 + i * 19, 19, 9, '#b9553f', undefined, i % 2 ? 0.5 : -0.5); } },
  ladle: { n: 'a ladle', b: [-18, 0, 18, 106], d(p) { p.box(-4, 2, 8, 78, '#9a9298'); p.blob([-21, 74, 21, 74, 15, 104, 0, 109, -15, 104], '#aaa3a8'); } },
  mitt: { n: 'an oven glove', b: [-30, 0, 36, 80], d(p, o) { p.blob([-22, 6, 20, 6, 20, 32, 36, 32, 30, 56, 18, 56, 10, 82, -16, 80, -28, 40], o.c); p.box(-20, 4, 40, 13, '#f3e7cc'); p.rub(-14, 24, 28, 44, shade(o.c, 0.4), 3, true); } },
  clock: { n: 'a clock', b: [-58, -58, 58, 58], d(p, o) { p.ell(0, 0, 56, 56, o.c); p.ell(0, 0, 44, 44, '#f8f0dc'); for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; p.line([Math.sin(a) * 36, -Math.cos(a) * 36, Math.sin(a) * 41, -Math.cos(a) * 41], '#4a3a3c', 3); } p.line([0, 0, 12, -26], '#33262a', 5); p.line([0, 0, 26, 14], '#33262a', 3.5); } },
  cabinet: { n: 'a cupboard door', b: (o) => [-W(o) / 2, -H(o), W(o) / 2, 0], d(p, o) { const w = W(o), h = H(o), c = o.c; p.box(-w / 2, -h, w, h, c); p.box(-w / 2 + 18, -h + 20, w - 36, h - 40, shade(c, -0.1)); p.rub(-w / 2 + 22, -h + 26, w - 44, h - 52, shade(c, 0.32), 7, true); p.ell(w / 2 - 10, -h / 2, 6, 6, '#e3b04a'); } },
  drawer: {
    n: 'a drawer', b: (o) => [-W(o) / 2, -H(o), W(o) / 2, 0],
    d(p, o) {
      const w = W(o), h = H(o), c = o.c, open = o.v % 3 === 0;
      p.box(-w / 2, -h, w, h, c);
      if (open) { p.box(-w / 2 + 8, -h + 4, w - 16, 30, '#4e3a34'); for (let i = 0; i < 9; i++) { const x = -w / 2 + 22 + i * ((w - 44) / 8); p.line([x, -h + 30, x + p.j(9), -h - 6 - p.r() * 14], p.pick(['#b9b2b4', '#a87246', '#d9553f']), 6); } p.box(-w / 2 - 4, -h + 26, w + 8, h - 26, shade(c, 0.12)); }
      p.rub(-w / 2 + 10, -h + 36, w - 20, h - 46, shade(c, 0.35), 3); p.box(-24, -h / 2 + 4, 48, 9, '#e3b04a');
    },
  },
  cubby: { n: 'a dark cupboard', b: (o) => [-W(o) / 2, -H(o), W(o) / 2, 0], d(p, o) { const w = W(o), h = H(o); p.box(-w / 2, -h, w, h, o.c); p.box(-w / 2 + 12, -h + 12, w - 24, h - 24, '#4b3834'); p.rub(-w / 2 + 16, -h + 16, w - 32, h - 34, '#5f4a42', 7); } },
  oven: {
    n: 'an oven', b: [-170, -400, 170, 2],
    d(p, o) {
      const c = o.c;
      p.box(-168, -398, 336, 398, c); p.rub(-160, -330, 320, 320, shade(c, 0.25), 8, true, 0.22); p.box(-168, -398, 336, 60, shade(c, 0.25));
      for (let i = 0; i < 5; i++) { p.ell(-124 + i * 62, -368, 17, 17, '#efe3c8'); p.line([-124 + i * 62, -368, -124 + i * 62 + p.j(12), -380], '#4a3a3c', 4); }
      p.box(-128, -310, 256, 190, '#4a3334'); p.box(-114, -296, 228, 162, '#e98a3a'); p.rub(-106, -290, 210, 150, '#f7c94f', 6);
      p.blob([-76, -148, -62, -234, -20, -252, 0, -264, 28, -252, 66, -234, 76, -148], '#c98440'); p.line([-112, -150, 112, -150], '#5a4044', 5);
      p.box(-120, -330, 240, 12, '#e3d3b0'); p.box(-140, -92, 280, 66, shade(c, -0.14)); p.box(-40, -66, 80, 11, '#e3d3b0');
    },
  },
  fridge: {
    n: 'a fridge', b: [-140, -640, 140, 2],
    d(p, o) {
      const c = o.c;
      p.box(-138, -638, 276, 638, c, undefined, 3); p.rub(-126, -626, 250, 612, shade(c, 0.35), 8, true, 0.28); p.line([-136, -420, 136, -420], shade(c, -0.4), 5);
      p.box(98, -560, 14, 96, '#cfc7c0'); p.box(98, -380, 14, 130, '#cfc7c0');
      for (let i = 0; i < 9; i++) { const x = -116 + (i % 3) * 68 + p.j(9), y = -590 + Math.floor(i / 3) * 150 + p.j(34); p.box(x, y, 42, 50, p.pick(['#f8efd9', '#f2d57a', '#a9c9cf', '#e8b0a8'])); p.ell(x + 21, y + 4, 5, 5, p.pick(BRIGHT)); p.line([x + 8, y + 20, x + 32, y + 19], '#8a7a70', 2); p.line([x + 8, y + 32, x + 26, y + 31], '#8a7a70', 2); }
    },
  },
  sink: {
    n: 'the washing-up', b: [-170, -150, 170, 40],
    d(p) {
      const tap = [0, -40, 0, -150, 56, -146, 54, -112];
      p.line(tap, '#807a80', 15); p.line(tap, '#c4bfc0', 10);
      for (let i = 0; i < 16; i++) p.ell(p.j(116), -26 - p.r() * 46, 26, 10, p.pick(['#f3ead8', '#c9d9e0', '#e8b0a8', '#a9c49a']), undefined, p.j(0.7));
      for (let i = 0; i < 26; i++) { const r = 8 + p.r() * 13; p.ell(p.j(140), -14 - p.r() * 26, r, r, '#f8f6ee', '#c8d6d8'); }
      p.poly([-164, -20, 164, -20, 146, 38, -146, 38], '#e6e0d4');
    },
  },
  broom: { n: 'a broom', b: [-30, -260, 30, 2], d(p) { p.box(-5, -256, 10, 190, '#b88450'); p.poly([-12, -70, 12, -70, 30, 0, -30, 0], '#dcb052'); for (let i = 0; i < 7; i++) p.line([-8 + i * 2.6, -60, -25 + i * 8.3, -3], '#a87a34', 2.5); p.line([-14, -58, 14, -58], '#cf4b3c', 5); } },
  puddle: { n: 'a spill', b: [-110, -40, 110, 8], d(p, o) { p.blob([-116, -12, -64, -38, 0, -28, 60, -42, 116, -14, 74, 8, 10, 2, -60, 10], o.c, shade(o.c, -0.22)); p.line([-60, -20, -20, -24, 10, -20], shade(o.c, 0.6), 5); } },
  boot: { n: 'a boot', b: [-24, -74, 42, 2], d(p, o) { p.blob([-21, -72, 15, -72, 14, -30, 44, -20, 42, 2, -21, 2], o.c); p.box(-22, -74, 38, 13, shade(o.c, 0.4)); p.box(-20, -5, 60, 7, '#3b2e30'); } },
  book: { n: 'a cookery book', b: [-14, -84, 14, 2], d(p, o) { p.box(-13, -82, 26, 82, o.c); p.box(-12, -70, 24, 9, shade(o.c, 0.6), null); p.box(-12, -22, 24, 6, shade(o.c, 0.6), null); p.rub(-9, -58, 18, 32, shade(o.c, -0.3), 2, true); } },
  frame: { n: 'a picture frame', b: [-62, -84, 62, 2], d(p, o) { p.box(-60, -82, 120, 82, '#cf9f45', undefined, 3); p.box(-49, -71, 98, 60, '#a9c9cf'); p.poly([-48, -12, -48, -34, -16, -46, 14, -30, 48, -40, 48, -12], o.c); p.ell(26, -55, 9, 9, '#f6d267'); } },

  // ----- the night train -----
  moon: { n: 'the moon', b: [-96, -96, 96, 96], d(p) { const c = '#f2e6bd'; p.ell(0, 0, 118, 118, '#4a4f86', null); p.ell(0, 0, 90, 90, c); p.rub(-62, -56, 122, 110, shade(c, -0.14), 7); for (const [x, y, r] of [[-34, -24, 17], [30, 18, 22], [-14, 42, 11], [38, -40, 9]]) p.ell(x, y, r, r * 0.9, shade(c, -0.16), shade(c, -0.28)); } },
  star: { n: 'a star', b: [-14, -14, 14, 14], d(p, o) { const s = 5 + (o.v % 4) * 3, pts = []; for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - 1.57, r = i % 2 ? s * 0.45 : s; pts.push(Math.cos(a) * r, Math.sin(a) * r); } p.poly(pts, '#f6e2a0', null); } },
  car: {
    n: 'the side of the train', b: (o) => [-W(o) / 2 - 20, -606, W(o) / 2 + 20, 0],
    d(p, o) {
      const w = W(o), c = o.c, wall = ['#e6c88e', '#c9d3b0', '#e0b0a0', '#b9c6cf'][o.v % 4], wood = '#8a5a3c';
      p.box(-w / 2 + 40, -46, w - 80, 13, '#5a4a4e');
      for (let i = 0; i < 4; i++) { const x = -w / 2 + 90 + (i * (w - 180)) / 3; p.ell(x, -34, 34, 34, '#3a3440'); p.ell(x, -34, 22, 22, '#8a6a4a'); p.ell(x, -34, 7, 7, '#e3b04a'); }
      p.poly([-w / 2 - 14, -546, -w / 2 + 30, -604, w / 2 - 30, -604, w / 2 + 14, -546], shade(c, -0.35)); p.rub(-w / 2 + 50, -594, w - 100, 34, shade(c, 0.1), 3);
      p.box(-w / 2, -556, w, 490, c, undefined, 3); p.box(-w / 2 + 22, -520, w - 44, 408, wall);
      stripes(p, -w / 2 + 26, -516, w / 2 - 26, -300, shade(wall, -0.1), { gap: 30, seed: o.i });
      p.box(-w / 2 + 24, -300, w - 48, 186, wood); for (let x = -w / 2 + 34; x < w / 2 - 70; x += 58) p.box(x, -286, 48, 160, shade(wood, 0.14)); p.box(-w / 2 + 24, -308, w - 48, 13, '#c9964e');
      p.line([-w / 2 + 8, -90, w / 2 - 8, -90], '#e3b04a', 6);
    },
  },
  nightwin: { n: 'a train window', b: [-62, -130, 62, 4], d(p, o) { p.box(-60, -128, 120, 128, '#8a5a34'); p.box(-49, -117, 98, 106, '#2c3566'); for (let i = 0; i < 9; i++) p.ell(p.j(42), -44 - p.r() * 66, 2, 2, '#f8edc0', null); p.poly([-48, -12, -48, -34, -20, -46, 10, -28, 48, -40, 48, -12], '#3d4d5e', null); p.poly([-49, -117, -20, -117, -49, -34], o.c); p.poly([49, -117, 20, -117, 49, -34], o.c); } },
  bunk: {
    n: (o) => (o.v % 3 === 0 ? 'someone fast asleep' : 'a bunk bed'), b: [-134, -84, 134, 14], f: [-86, -40, 7, 4],
    d(p, o) {
      const c = o.c, asleep = o.v % 3 === 0, hump = asleep ? 78 : 48;
      p.box(-132, -12, 264, 22, '#7a4e30'); p.box(-126, -28, 252, 18, '#efe4cc'); p.blob([-126, -24, -122, -52, -70, -54, -56, -24], '#fbf5e6', '#b5a892');
      if (asleep) { p.ell(-88, -44, 17, 15, p.pick(['#f0c8a0', '#c98a5c', '#8a5638', '#f5d5b8'])); p.blob([-106, -46, -100, -66, -76, -66, -68, -48, -88, -54], p.pick(['#3b2620', '#c98d3d', '#8a8078', '#a8482c'])); p.line([-97, -42, -93, -40, -90, -42], '#4a2c2a', 2); p.line([-85, -42, -81, -40, -78, -42], '#4a2c2a', 2); }
      p.blob([-72, -26, -62, -hump * 0.7, -10, -hump, 60, -hump * 0.78, 128, -34, 130, -10, -72, -10], c);
      for (let x = -40; x < 112; x += 30) { const t = (x - 20) / 110; p.line([x, -14, x + 2, -Math.max(20, hump * 0.8 * (1 - t * t * 0.55))], shade(c, 0.55), 9); }
    },
  },
  suitcase: { n: 'a suitcase', b: [-54, -86, 54, 2], d(p, o) { const c = o.c, h = 52 + (o.v % 3) * 9; p.line([-14, -h, -14, -h - 14, 14, -h - 14, 14, -h], '#4a3a34', 6); p.box(-52, -h, 104, h, c); p.rub(-46, -h + 6, 90, h - 12, shade(c, 0.32), 4); for (const x of [-32, 32]) p.box(x - 6, -h, 12, h, shade(c, -0.35)); p.box(-10, -h + 10, 20, 9, '#e3b04a'); if (o.v % 2) p.ell(6, -20, 11, 10, '#f3e2b8'); } },
  table: { n: 'a dining table', b: [-86, -94, 86, 2], d(p, o) { p.box(-7, -80, 14, 80, '#6b4632'); p.box(-32, -7, 64, 8, '#6b4632'); p.poly([-78, -88, 78, -88, 86, -40, 60, -50, 36, -36, 8, -50, -20, -36, -48, -50, -86, -40], '#f8f0de', '#b9ab92'); p.rub(-66, -80, 130, 26, o.c, 5, true, 0.4); p.box(-80, -94, 160, 10, '#fbf5e8', '#b9ab92'); } },
  tablelamp: { n: 'a lamp', b: [-30, -72, 30, 2], d(p, o) { p.box(-4, -40, 8, 36, '#c9964e'); p.ell(0, -3, 16, 5, '#c9964e'); p.poly([-15, -72, 15, -72, 29, -36, -29, -36], o.c); p.rub(-14, -66, 28, 26, shade(o.c, 0.55), 3, true, 0.5); } },
  seat: { n: 'a train seat', b: [-60, -140, 60, 2], d(p, o) { const c = o.c; p.box(-46, -26, 12, 26, '#5a3a2c'); p.box(34, -26, 12, 26, '#5a3a2c'); p.box(-52, -134, 104, 96, c); p.rub(-46, -128, 92, 84, shade(c, -0.2), 5, true); for (const x of [-24, 0, 24]) p.ell(x, -84, 4, 4, shade(c, 0.45), null); p.box(-58, -54, 116, 30, shade(c, 0.14)); p.box(-40, -138, 80, 24, '#f8f0de', '#b9ab92'); } },
  arch: {
    n: 'a brick arch', b: (o) => [-W(o) / 2, -4, W(o) / 2, H(o)],
    d(p, o, view) {
      const w = W(o), h = H(o), c = o.c, q = p.c, r = w * 0.34;
      bricks(p, -w / 2, 0, w / 2, h, c, { seed: o.i, view: local(o, view) });
      q.beginPath(); q.moveTo(-r, h); q.lineTo(-r, 40 + r); q.arc(0, 40 + r, r, Math.PI, TAU); q.lineTo(r, h); q.closePath(); p.done('#2f3558', shade(c, -0.45), 5);
      if (p.fine) for (let i = 0; i <= 12; i++) { const a = Math.PI + (i * Math.PI) / 12, u = Math.cos(a), v = Math.sin(a); p.line([u * (r + 5), 40 + r + v * (r + 5), u * (r + 24), 40 + r + v * (r + 24)], shade(c, -0.36), 3); }
      p.box(-w / 2, -6, w, 20, shade(c, 0.24));
    },
  },
  track: { n: 'the rails', b: (o) => [0, -6, W(o), 22], d(p, o, view) { const a = Math.max(0, view[0] - o.x - 60), b = Math.min(W(o), view[2] - o.x + 60), c = p.c; for (let x = Math.floor(a / 44) * 44; x < b; x += 44) { c.fillStyle = shade('#6b4c3a', hash(x, 5) * 0.2); c.fillRect(x, 4, 26, 15); } if (b > a) { c.fillStyle = '#a8a0a6'; c.fillRect(a, -4, b - a, 8); c.fillStyle = '#5a5358'; c.fillRect(a, 3, b - a, 2); } } },
  engine: {
    n: 'the locomotive', b: [-300, -520, 300, 2],
    d(p, o) {
      const c = o.c;
      p.box(-286, -352, 380, 220, c, undefined, 3); p.rub(-276, -342, 360, 190, shade(c, 0.35), 6); for (const x of [-210, -90, 20]) p.box(x, -356, 18, 226, '#e3b04a');
      p.box(80, -480, 200, 360, shade(c, -0.1), undefined, 3); p.box(116, -440, 128, 110, '#f5cf6a'); p.box(66, -506, 230, 32, shade(c, -0.4));
      p.poly([-236, -350, -250, -470, -166, -470, -180, -350], '#4a3a42'); p.box(-256, -486, 96, 20, '#e3b04a'); p.blob([-94, -350, -88, -406, -32, -406, -26, -350], '#e3b04a');
      for (const [x, r] of [[-200, 52], [-80, 72], [80, 72], [220, 44]]) { p.ell(x, -r, r, r, '#4a3a42'); p.ell(x, -r, r * 0.72, r * 0.72, '#cf4b3c'); for (let i = 0; i < 5; i++) p.line([x, -r, x + Math.cos(i * 1.257) * r * 0.7, -r + Math.sin(i * 1.257) * r * 0.7], '#f0d9a0', 5); p.ell(x, -r, r * 0.2, r * 0.2, '#e3b04a'); }
      p.ell(-288, -262, 22, 26, '#f8e08a'); p.line([-200, -52, 80, -72], '#c9c0c4', 13); p.poly([-300, -10, -262, -130, -250, -10], '#4a3a42');
    },
  },

  // ----- jungle -----
  leaf: { n: 'a big leaf', b: [-70, -140, 70, 6], d(p, o) { leaf(p, 0, 0, 132, 78 + (o.v % 3) * 16, -1.57 + p.j(0.4), o.c, o.v % 3 === 0 ? '#23452f' : 0); } },
  fern: {
    n: 'a fern', b: [-92, -110, 92, 4],
    d(p, o) {
      const n = p.fine ? 9 : 5;
      for (let i = 0; i < 7; i++) {
        const a = -2.77 + i * 0.4, L = 92 + p.j(12), ex = Math.cos(a) * L, ey = Math.sin(a) * L * 0.95;
        p.line([0, 0, ex * 0.5, ey * 0.75 - 12, ex, ey], shade(o.c, -0.25), 4);
        for (let k = 2; k < n; k++) { const t = k / n, x = ex * t, y = ey * t - 24 * t * (1 - t) * 2, s = 22 * (1.15 - t); p.line([x, y, x + Math.cos(a + 1) * s, y + Math.sin(a + 1) * s], o.c, 6); p.line([x, y, x + Math.cos(a - 1) * s, y + Math.sin(a - 1) * s], shade(o.c, 0.15), 6); }
      }
    },
  },
  trunk: { n: 'a tree trunk', b: (o) => [-W(o) * 0.72, -H(o), W(o) * 0.72, 4], d(p, o, view) { const w = W(o), h = H(o), c = o.c; p.poly([-w * 0.42, -h, w * 0.42, -h, w * 0.46, -70, w * 0.72, 2, w * 0.2, -14, -w * 0.2, 2, -w * 0.72, 0, -w * 0.46, -70], c); dabs(p, [-w * 0.36, -h + 6, w * 0.36, -40], local(o, view), [shade(c, 0.28), shade(c, -0.25), shade(c, -0.1)], { cell: 26, len: 40, w: 8, ang: 1.57, turn: 0.15, alpha: 0.6, seed: o.i }); } },
  vine: { n: 'a hanging vine', b: (o) => [-34, 0, 34, H(o)], d(p, o) { const h = H(o); p.line([0, 0, 22, h * 0.3, -18, h * 0.65, 4, h], '#4a6b34', 7); for (let y = 20, i = 0; y < h; y += 26, i++) leaf(p, 14 * Math.sin((y / h) * 5.4), y, 26, 14, i % 2 ? 0.5 : 2.6, shade(o.c, i % 3 ? 0 : 0.18)); } },
  bloom: { n: 'a jungle flower', b: [-44, -88, 44, 4], d(p, o) { p.line([0, 0, 4, -44], '#4f7f3c', 6); for (let i = 0; i < 6; i++) { p.c.save(); p.c.translate(2, -46); p.c.rotate(i * (TAU / 6)); p.blob([4, 0, 16, -14, 42, -9, 42, 9, 16, 14], o.c); p.line([8, 0, 28, 0], shade(o.c, 0.5), 3); p.c.restore(); } p.ell(2, -46, 9, 9, '#f4c93f'); } },
  ruin: {
    n: 'an old stone wall', b: (o) => [-W(o) / 2, -H(o) - 44, W(o) / 2, 2],
    d(p, o) {
      const w = W(o), h = H(o), c = '#a39c84';
      for (let y = 0, r = 0; y < h; y += 44, r++) for (let x = -w / 2 + (r % 2 ? -32 : 0); x < w / 2 - 10; x += 74) {
        const x0 = Math.max(-w / 2, x), x1 = Math.min(w / 2, x + 72), a = hash(x, r, o.i), b = hash(r, x, o.i);
        if ((y > h - 50 && a > 0.6) || x1 - x0 < 16) continue;
        const k = shade(c, Math.round((a - 0.5) * 12) / 34);
        p.box(x0, -y - 42, x1 - x0, 42, k); p.rub(x0 + 5, -y - 38, x1 - x0 - 10, 32, shade(k, 0.3), 3);
        if (b > 0.68) p.ell(x0 + 18, -y - 40, 16, 6, '#6d8f4a', null);
      }
    },
  },
  idol: { n: 'a stone face', b: [-82, -190, 82, 2], f: [0, -118, 30, 10], d(p) { const c = '#9f9882'; p.box(-76, -186, 152, 186, c, undefined, 3); p.rub(-68, -160, 136, 150, shade(c, 0.25), 6); p.box(-82, -190, 164, 26, shade(c, -0.12)); for (const s of [-1, 1]) { p.box(s * 30 - 21, -132, 42, 28, '#5c5648'); p.box(s * 30 - 10, -126, 20, 16, '#c9c0a4'); } p.poly([-12, -112, 12, -112, 20, -68, -20, -68], shade(c, 0.14)); p.box(-44, -48, 88, 26, '#5c5648'); for (let i = 0; i < 5; i++) p.box(-38 + i * 16, -48, 12, 13, shade(c, 0.25)); p.ell(-46, -8, 30, 9, '#6d8f4a', null); } },
  tent: { n: "an explorer's tent", b: [-120, -154, 120, 2], d(p, o) { p.line([0, -138, 0, -152], '#7a5238', 5); p.poly([-118, 0, 0, -138, 118, 0], o.c); p.rub(30, -56, 40, 52, shade(o.c, 0.3), 4); p.poly([-34, 0, 0, -138, 34, 0], shade(o.c, -0.5)); p.poly([-34, 0, 0, -138, -62, 0], shade(o.c, 0.3)); } },
  lily: { n: 'a lily pad', b: [-54, -28, 54, 10], d(p, o) { const c = p.c; c.beginPath(); c.ellipse(0, -6, 50, 15, 0, 0.35, TAU - 0.1); c.lineTo(0, -6); c.closePath(); p.done('#6ba04e'); p.line([0, -6, -36, -11], '#8fbf6c', 2); p.line([0, -6, -20, 5], '#8fbf6c', 2); if (o.v % 2) for (let i = 0; i < 5; i++) p.ell(-16 + i * 8, -15 - (i % 2) * 4, 5, 9, '#f0b8c4', undefined, (i - 2) * 0.35); } },
  bananas: { n: 'a bunch of bananas', b: [-42, 0, 42, 84], d(p) { p.line([0, 0, 0, 24], '#6b5a34', 7); for (let i = 0; i < 6; i++) { const x = -28 + i * 11, l = [x * 0.3, 18, x * 1.3, 44, x * 1.05, 76]; p.line(l, '#8f6d1c', 15); p.line(l, '#efc93f', 11); } } },

  // ----- the ground itself -----
  zone: {
    n: (o) => o.name, zone: 1, b: (o) => [0, 0, o.w, o.h],
    d(p, o, view) {
      const area = [o.x, o.y, o.x + o.w, o.y + o.h], c = p.c;
      const v = [Math.max(view[0], area[0]), Math.max(view[1], area[1]), Math.min(view[2], area[2]), Math.min(view[3], area[3])];
      if (v[2] <= v[0] || v[3] <= v[1]) return;
      c.translate(-o.x, -o.y);
      const cols = o.cs || [shade(o.c, 0.14), shade(o.c, -0.1), o.c];
      if (o.tex === 'hill') {
        const pts = [], step = o.step || 220;
        for (let x = area[0] - step, i = 0; x <= area[2] + step * 2.5; x += step, i++) pts.push(x, area[1] + 20 + hash(i, o.i) * (o.rise || 120));
        c.beginPath(); c.moveTo(area[0] - 9, area[3] + 9); c.lineTo(area[0] - 9, pts[3]);
        for (let i = 2; i < pts.length - 2; i += 2) c.quadraticCurveTo(pts[i], pts[i + 1], (pts[i] + pts[i + 2]) / 2, (pts[i + 1] + pts[i + 3]) / 2);
        c.lineTo(area[2] + 9, area[3] + 9); c.closePath(); p.done(o.c, shade(o.c, -0.25), 3); c.clip();
      } else { c.fillStyle = o.c; c.fillRect(v[0], v[1], v[2] - v[0], v[3] - v[1]); }
      const grid = { cobble: [44, 26], tile: [66, 66], check: [150, 74], plank: [260, 34] }[o.tex];
      if (o.tex === 'brick') bricks(p, area[0], area[1], area[2], area[3], o.c, { view: v, seed: o.i });
      else if (grid) {
        const [tw, th] = grid, slide = o.tex === 'cobble' || o.tex === 'plank';
        for (let r = Math.max(0, Math.floor((v[1] - o.y) / th)); r * th < v[3] - o.y; r++) for (let k = Math.max(-1, Math.floor((v[0] - o.x) / tw) - 1); k * tw < v[2] - o.x; k++) {
          const h = hash(k, r, o.i), x = o.x + k * tw + (slide ? (r % 3) * tw * 0.33 : 0), y = o.y + r * th;
          if (o.tex === 'cobble') {
            c.fillStyle = shade(o.c, (Math.round(h * 9) - 4) / 26); c.beginPath(); c.ellipse(x + tw / 2, y + th / 2, tw * 0.45, th * 0.42, (h - 0.5) * 0.2, 0, TAU); c.fill();
            if (p.fine) { c.strokeStyle = shade(o.c, 0.3); c.globalAlpha = 0.5; c.lineWidth = 2.5; c.beginPath(); c.arc(x + tw / 2 - 3, y + th / 2 + 1, th * 0.26, 3.4, 5.2); c.stroke(); c.globalAlpha = 1; }
          } else {
            const odd = o.tex === 'check' ? (k + r) & 1 : o.tex === 'tile' && h > 0.9, k2 = odd ? o.c2 : o.c;
            c.fillStyle = shade(k2, (Math.round(hash(r, k, o.i) * 7) - 3) / 40); c.fillRect(x + 1.5, y + 1.5, tw - 3, th - 3);
            if (p.fine && o.tex === 'tile' && odd) { c.strokeStyle = shade(o.c2, 0.6); c.lineWidth = 4; c.beginPath(); c.arc(x + tw / 2, y + th / 2, 13, 0, TAU); c.stroke(); }
            if (p.fine && o.tex === 'plank') { c.fillStyle = shade(o.c, -0.4); c.beginPath(); c.arc(x + 8, y + th / 2, 2, 0, TAU); c.fill(); }
          }
        }
        if (o.tex !== 'cobble') dabs(p, area, v, cols, { cell: 54, len: 44, w: 9, turn: 0.15, alpha: 0.26, seed: o.i });
      } else {
        const how = {
          sky: { cell: 52, len: 84, w: 22, turn: 0.18, alpha: 0.42 }, grass: { cell: 26, len: 20, w: 6, ang: -1.45, turn: 0.4, alpha: 0.7 },
          hill: { cell: 44, len: 52, w: 16, ang: 0.15, alpha: 0.4 }, sea: { cell: 40, len: 58, w: 9, turn: 0.12, alpha: 0.6 },
          sand: { cell: 34, len: 24, w: 7, turn: 0.5, alpha: 0.45 }, dark: { cell: 40, len: 50, w: 20, ang: 1.2, turn: 1.2, alpha: 0.5 },
        }[o.tex] || {};
        dabs(p, area, v, cols, { ...how, seed: o.i });
      }
    },
  },
};
