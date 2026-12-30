// Everything alive, plus the market, the street, the washing and the fields.
// Each prop: n = what a hider beside it may claim to be, b = box at scale 1 (the
// origin is the foot of the thing), d = how it is painted, f = face [x, y, gap, size]
// for the ones that can give you a disappointed look.
import { Pen, TAU, bricks, dabs, hash, leaf, mix, shade, stripes, teapot, wool } from './brush.mjs';
import { MORE } from './props2.mjs';

const SKIN = ['#f0c8a0', '#e2ab7c', '#c98a5c', '#9a6240', '#6f4630', '#f5d5b8'];
const HAIR = ['#3b2620', '#6b4226', '#c98d3d', '#8a8078', '#a8482c', '#231d22'];
export const CLOTH = ['#d9553f', '#e39a3b', '#edc452', '#6f9f58', '#3f8583', '#4a6fa5', '#8a5a8f', '#c7738a', '#efe1c4', '#7a4e38'];
const eyes = (p, x, y, gap, s = 2.4) => { p.ell(x - gap, y, s, s * 1.15, '#2b2024', null); if (gap) p.ell(x + gap, y, s, s * 1.15, '#2b2024', null); };
const W = (o) => o.w || 100, H = (o) => o.h || 100;
const local = (o, v) => [v[0] - o.x, v[1] - o.y, v[2] - o.x, v[3] - o.y];

const PEOPLE = ['a man in a hat', 'a lady with a basket', 'a sailor', 'a baker', 'an old lady', 'a tourist', 'a shopper', 'a gardener'];

export const K = {
  // ----- people and animals -----
  person: {
    n: (o) => PEOPLE[o.v % 8], b: [-34, -158, 34, 2], f: [0, -122, 7, 4.5],
    d(p, o) {
      const v = o.v % 8, coat = v === 2 ? '#e9e4d6' : v === 3 ? '#f1ead9' : o.c, skin = p.pick(SKIN), hair = p.pick(HAIR), trim = p.pick(CLOTH);
      p.box(-15, -34, 11, 32, '#4a3a3f'); p.box(4, -34, 11, 32, '#4a3a3f');
      p.ell(-11, -2, 11, 5, '#33262a'); p.ell(12, -2, 11, 5, '#33262a');
      p.blob([-20, -96, 0, -104, 20, -96, 27, -60, 31, -26, 0, -20, -31, -26, -27, -60], coat);
      p.rub(-20, -88, 40, 58, shade(coat, -0.2), 4, true);
      if (v === 2) for (let i = 0; i < 4; i++) p.line([-22 - i, -84 + i * 13, 0, -80 + i * 13, 22 + i, -84 + i * 13], '#40619a', 4);
      if (v === 1 || v === 4 || v === 7) p.blob([-17, -66, 0, -70, 17, -66, 20, -26, 0, -22, -20, -26], shade(trim, 0.45), shade(trim, -0.2));
      for (const [s, hx, hy] of [[-1, -26, -52], [1, 27, -54]]) {
        const arm = [s * 20, -90, s * 33, -71, hx, hy];
        p.line(arm, shade(coat, -0.42), 13); p.line(arm, shade(coat, 0.06), 9.5); p.ell(hx, hy + 2, 5, 5, skin);
      }
      p.ell(0, -119, 17, 19, skin);
      const blush = mix(skin, '#e0604e', 0.4);
      p.ell(-9, -113, 4, 3, blush, null); p.ell(9, -113, 4, 3, blush, null);
      eyes(p, 0, -121, 6);
      p.line([-5, -110, 0, -107 + p.j(1.5), 5, -110], '#5a2c2a', 1.8);
      if (v === 0 || v === 5) { p.box(-13, -156, 26, 21, trim); p.ell(0, -135, 24, 5, trim); p.line([-12, -141, 12, -141], shade(trim, -0.5), 4); }
      else if (v === 3) p.blob([-17, -134, -24, -152, -6, -154, 8, -160, 24, -150, 17, -134], '#fbf6ea', '#b5a892');
      else if (v === 2) { p.box(-15, -146, 30, 12, '#f6f1e4', '#8c8579'); p.line([-15, -135, 15, -135], '#33507f', 4); }
      else if (v === 7) { p.ell(0, -133, 28, 6, '#dcb65e'); p.blob([-14, -134, -10, -150, 10, -150, 14, -134], '#e4c06a'); p.line([-13, -137, 13, -137], '#b04a3a', 3.5); }
      else { p.blob([-18, -112, -22, -130, -10, -143, 10, -143, 22, -130, 18, -112, 12, -130, 0, -134, -12, -130], hair); if (v === 4) p.ell(0, -146, 9, 8, hair); }
      if (v === 1 || v === 6) { p.ell(24, -54, 6, 5, '#d9553f'); p.ell(34, -54, 6, 5, '#7ea64e'); p.box(16, -52, 26, 18, '#b9803f'); p.line([18, -52, 28, -74, 40, -52], '#7a4e28', 3); }
      if (v === 5) { p.box(-9, -76, 18, 13, '#40373c'); p.ell(0, -69, 4.5, 4.5, '#9db7c4'); }
    },
  },
  sheep: {
    n: 'a sheep', b: [-66, -92, 62, 2], f: [-49, -62, 6, 5],
    d(p, o) {
      const w = o.c || '#efe8d8', dark = o.v % 7 === 3 ? '#efe0c8' : '#43373b';
      for (const x of [-26, -12, 18, 32]) p.box(x, -26, 8, 26, dark);
      wool(p, 4, -48, 50, 33, w, o.i);
      p.ell(-34, -72, 10, 5, dark, undefined, 0.5); p.ell(-66, -72, 8, 4, dark, undefined, -0.5);
      p.blob([-40, -80, -56, -80, -66, -60, -58, -44, -44, -44, -36, -62], dark);
      wool(p, -48, -80, 14, 9, w, o.i + 4);
      for (const x of [-55, -44]) { p.ell(x, -62, 3.6, 4, '#fdf7ea', null); p.ell(x, -61, 1.8, 2.2, '#201a1c', null); }
      p.line([-53, -50, -49, -48, -46, -50], shade(dark, 0.4), 1.6);
    },
  },
  cow: {
    n: 'a cow', b: [-98, -122, 84, 2], f: [-74, -88, 8, 5],
    d(p) {
      const c = '#f1e8d6', s = p.pick(['#5a3a2c', '#2f2a2e', '#a3592f']);
      for (const x of [-46, -28, 34, 52]) p.box(x, -42, 13, 42, c);
      p.ell(20, -34, 14, 9, '#e8a8a0');
      p.blob([-60, -98, 0, -104, 66, -98, 76, -60, 60, -34, 0, -30, -54, -36, -66, -66], c);
      p.blob([-30, -100, 6, -98, 4, -70, -24, -66, -38, -82], s, null); p.blob([34, -92, 62, -88, 66, -62, 42, -56, 30, -74], s, null);
      p.line([70, -86, 84, -62, 78, -34], shade(c, -0.4), 4);
      p.line([-88, -108, -98, -120], '#cdbd9a', 6); p.line([-60, -108, -50, -122], '#cdbd9a', 6);
      p.blob([-60, -112, -88, -110, -94, -84, -88, -62, -62, -62, -54, -84], c);
      p.ell(-76, -68, 17, 10, '#e8a8a0'); p.ell(-82, -68, 2, 3, '#7d4a48', null); p.ell(-70, -68, 2, 3, '#7d4a48', null);
      eyes(p, -74, -90, 9, 3);
    },
  },
  cat: {
    n: 'a cat', b: [-34, -74, 42, 2], f: [-6, -52, 7, 4.5],
    d(p, o) {
      const c = o.c || p.pick(['#e08f3f', '#4a4148', '#cfc4b4', '#8f8078', '#f0e6d4']);
      p.line([18, -8, 42, -6, 36, -34], shade(c, -0.42), 11); p.line([18, -8, 42, -6, 36, -34], c, 7.5);
      p.blob([-20, -38, 0, -46, 20, -34, 28, -6, 20, 2, -20, 2, -26, -8], c);
      p.blob([-26, -44, -28, -78, -14, -66, 2, -66, 16, -78, 14, -44, -6, -34], c);
      if (p.fine) for (let i = 0; i < 3; i++) { p.line([10 + i * 5, -34 + i * 9, 20 + i * 3, -30 + i * 10], shade(c, -0.3), 3); p.line([-10 + i * 4, -64, -9 + i * 3, -58], shade(c, -0.3), 2.4); }
      eyes(p, -6, -52, 7, 2.6);
      p.line([-10, -44, -6, -42, -2, -44], shade(c, -0.6), 1.6);
      p.line([-18, -46, -32, -48], shade(c, -0.5), 1); p.line([6, -46, 20, -48], shade(c, -0.5), 1);
      p.ell(-10, 0, 7, 4, shade(c, 0.2)); p.ell(6, 0, 7, 4, shade(c, 0.2));
    },
  },
  dog: {
    n: 'a dog', b: [-58, -78, 46, 2], f: [-36, -58, 6, 4.5],
    d(p, o) {
      const c = o.c || p.pick(['#b47a44', '#efe4d0', '#5b4236', '#8d8480']);
      p.line([32, -44, 46, -58, 42, -68], shade(c, -0.42), 8); p.line([32, -44, 46, -58, 42, -68], c, 5);
      for (const x of [-22, -10, 18, 28]) p.box(x, -24, 8, 24, c);
      p.blob([-28, -50, 0, -52, 34, -50, 38, -30, 26, -18, -20, -18, -32, -32], c);
      p.blob([-22, -76, -46, -74, -58, -54, -46, -40, -26, -42, -18, -58], c);
      p.blob([-24, -76, -14, -66, -16, -44, -26, -50], shade(c, -0.3)); p.ell(-54, -56, 5, 4, '#2b2024', null);
      eyes(p, -38, -61, 5, 2.3); p.line([-30, -42, -20, -44], '#cf4b3c', 5);
    },
  },
  hen: {
    n: 'a chicken', b: [-30, -56, 30, 2], f: [-15, -42, 4, 3.6],
    d(p, o) {
      const c = o.c || p.pick(['#f1e8d6', '#b5683a', '#5b4540']);
      p.line([-2, -14, -4, 0], '#d98d2c', 3); p.line([8, -14, 8, 0], '#d98d2c', 3);
      p.blob([-20, -48, -17, -58, -12, -53, -8, -58, -7, -46], '#cf3f36', null);
      p.blob([-22, -46, -12, -52, -4, -38, 12, -34, 28, -50, 28, -24, 14, -10, -8, -10, -20, -24], c);
      p.ell(6, -26, 11, 8, shade(c, -0.18));
      p.poly([-20, -44, -30, -40, -20, -38], '#e8a236'); p.ell(-14, -42, 2, 2.2, '#2b2024', null);
    },
  },
  gull: {
    n: 'a seagull', b: [-32, -44, 32, 2], f: [-15, -36, 4, 3.6],
    d(p) {
      p.line([-2, -10, -2, 0], '#d98d2c', 2.4); p.line([6, -10, 6, 0], '#d98d2c', 2.4);
      p.blob([-22, -42, -8, -42, -2, -28, 32, -16, 14, -8, -10, -8, -20, -24], '#f6f2e8', '#8e8b89'); p.blob([-4, -28, 30, -15, 8, -14], '#a9b1b8', null);
      p.poly([-19, -37, -33, -33, -18, -31], '#e8a236'); p.ell(-13, -35, 1.9, 2.2, '#2b2024', null);
    },
  },
  flyer: { n: 'a bird', b: [-42, -30, 42, 12], d(p, o) { const c = o.c || '#f6f2e8'; p.blob([-42, -22, -22, -28, 0, -6, 22, -28, 42, -22, 20, -10, 0, 10, -20, -10], c); } },
  parrot: {
    n: 'a parrot', b: [-26, -72, 28, 26], f: [-5, -57, 5, 4.4],
    d(p, o) {
      const c = o.c || p.pick(['#d6402f', '#2f7fb3', '#4f9a45', '#e8b030']), w = p.pick(['#2f6fb0', '#e8b030', '#3f8a4a']);
      p.blob([2, -14, 14, -10, 22, 26, 10, 24], w); p.blob([-16, -60, -30, -54, -22, -40, -13, -50], '#3b3230');
      p.blob([-18, -58, -6, -72, 10, -64, 16, -38, 12, -10, -6, -6, -16, -24], c);
      p.blob([2, -46, 16, -40, 16, -12, 4, -14], w); p.ell(-6, -58, 6.5, 6, '#f8f0de', null); eyes(p, -6, -58, 0, 2.4);
    },
  },
  monkey: {
    n: 'a monkey', b: [-38, -96, 46, 4], f: [0, -72, 7, 4.6],
    d(p, o) {
      const c = o.c || p.pick(['#7a4a2c', '#5a4034', '#a06a38']);
      p.line([14, -8, 46, -4, 36, -40, 44, -48], shade(c, -0.35), 7);
      p.line([-16, -44, -36, -30, -28, -10], c, 9); p.line([16, -44, 36, -60, 30, -84], c, 9);
      p.blob([-18, -52, 0, -56, 18, -52, 24, -16, 14, 2, -14, 2, -24, -16], c); p.ell(0, -24, 12, 17, shade(c, 0.42), null);
      p.ell(-23, -74, 8, 9, c); p.ell(23, -74, 8, 9, c); p.ell(0, -74, 21, 21, c); p.ell(0, -69, 14, 14, shade(c, 0.5), null);
      eyes(p, 0, -74, 6, 2.6); p.line([-6, -62, 0, -58, 6, -62], '#4a2620', 2);
    },
  },
  tiger: {
    n: 'a tiger', b: [-108, -104, 100, 2], f: [-78, -76, 9, 5.5],
    d(p) {
      const c = '#e58f36', k = '#33232a', tail = [72, -62, 104, -66, 90, -100];
      p.line(tail, shade(c, -0.3), 12); p.line(tail, c, 8.5);
      for (const x of [-48, -28, 34, 54]) p.box(x, -36, 17, 36, c);
      p.blob([-60, -84, 0, -90, 70, -82, 80, -52, 64, -26, 0, -24, -56, -28, -66, -56], c); p.blob([-50, -34, 0, -32, 60, -34, 0, -24], '#f6e8cc', null);
      for (let i = 0; i < 8; i++) { const x = -46 + i * 15; p.line([x, -84, x + 6, -72, x - 1, -58 + p.j(6)], k, 5); }
      p.ell(-98, -96, 8, 8, c); p.ell(-56, -98, 8, 8, c); p.blob([-52, -98, -78, -104, -104, -96, -108, -70, -92, -50, -62, -50, -48, -70], c);
      p.ell(-78, -60, 16, 10, '#f6e8cc', null); p.ell(-78, -66, 5, 3.5, '#5a2c2a', null); eyes(p, -78, -76, 9, 3.2);
      for (const s of [-1, 1]) { p.line([-78 + s * 26, -84, -78 + s * 17, -80], k, 4); p.line([-78 + s * 27, -70, -78 + s * 18, -69], k, 4); p.line([-78 + s * 10, -99, -78 + s * 8, -91], k, 4); }
      p.line([-78, -102, -78, -91], k, 4);
    },
  },
  snake: {
    n: 'a snake', b: [-78, -44, 80, 6], f: [-60, -34, 5, 3.8],
    d(p, o) {
      const c = o.c || p.pick(['#8fae3a', '#c9553a', '#3f8583']), path = [-60, -30, -36, -6, -18, -34, 4, -4, 24, -30, 46, 0, 76, -12];
      p.line(path, shade(c, -0.42), 19); p.line(path, c, 15);
      if (p.fine) { p.c.setLineDash([3, 13]); p.line(path, shade(c, 0.55), 9); p.c.setLineDash([]); }
      p.line([-72, -29, -82, -27], '#cf3f36', 2); p.ell(-60, -31, 14, 10, c); eyes(p, -61, -34, 5, 2.2);
    },
  },
  hippo: {
    n: 'a hippo', b: [-76, -60, 86, 4], f: [-36, -48, 11, 5],
    d(p) {
      const c = '#8d7f8c';
      p.blob([-20, -44, 30, -52, 74, -34, 84, 2, -20, 2], c); p.ell(-50, -56, 6, 6, c); p.ell(-20, -56, 6, 6, c);
      p.blob([-74, -26, -58, -52, -24, -56, -8, -34, -12, 2, -70, 2], c); p.ell(-52, -20, 22, 13, shade(c, 0.18), null);
      p.ell(-60, -24, 3, 4, '#4d3f49', null); p.ell(-44, -24, 3, 4, '#4d3f49', null); eyes(p, -36, -45, 11, 3);
    },
  },
  croc: {
    n: 'a crocodile', b: [-112, -46, 108, 4], f: [-48, -38, 7, 4.6],
    d(p) {
      const c = '#5f8648';
      for (let i = 0; i < 8; i++) p.poly([-30 + i * 15, -32 + i * 2.6, -23 + i * 15, -47 + i * 3, -16 + i * 15, -30 + i * 2.6], shade(c, -0.2));
      p.blob([-60, -34, 0, -40, 60, -28, 108, -4, 60, 4, -60, 4], c); p.blob([-112, -16, -60, -30, -40, -22, -40, 4, -108, 0], c);
      p.line([-108, -6, -76, -10, -46, -6], '#2f4426', 2);
      for (let i = 0; i < 6; i++) p.poly([-102 + i * 9, -8, -98 + i * 9, 0, -94 + i * 9, -8], '#f8f2de', null);
      p.ell(-48, -34, 9, 8, c); eyes(p, -48, -36, 0, 3.4);
    },
  },
  fish: {
    n: 'a fish', b: [-34, -28, 34, 0], f: [-20, -16, 3, 3.6],
    d(p, o) {
      const c = o.c || p.pick(['#8fa9b8', '#d98d6a', '#7f9aa0', '#c9bfae']);
      p.poly([18, -14, 34, -27, 32, -1], c); p.blob([-34, -13, -14, -27, 14, -20, 24, -14, 14, -6, -14, 0], c);
      p.rub(-14, -22, 26, 14, shade(c, 0.5), 3); p.line([-13, -22, -9, -14, -13, -5], shade(c, -0.35), 1.8);
      p.ell(-21, -16, 3, 3, '#fdf7ea', null); p.ell(-21, -16, 1.5, 1.7, '#201a1c', null);
    },
  },
  crab: {
    n: 'a crab', b: [-38, -36, 38, 2], f: [0, -26, 6, 4],
    d(p) {
      const c = '#d6543a';
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) p.line([s * 14, -10, s * (26 + i * 3), -12 + i * 4, s * (25 + i * 4), 0], c, 3);
        p.line([s * 18, -16, s * 30, -24], c, 5); p.blob([s * 24, -22, s * 26, -36, s * 32, -28, s * 38, -36, s * 36, -20], c); p.line([s * 6, -20, s * 7, -28], c, 2.5);
      }
      p.ell(0, -12, 21, 11, c); p.ell(-7, -29, 3.4, 3.4, '#fdf7ea'); p.ell(7, -29, 3.4, 3.4, '#fdf7ea'); eyes(p, 0, -29, 7, 1.5);
    },
  },
  frog: {
    n: 'a frog', b: [-30, -40, 30, 2], f: [0, -34, 10, 4.4],
    d(p, o) {
      const c = o.c || '#6ca544';
      p.ell(-20, -6, 11, 7, c, undefined, 0.4); p.ell(20, -6, 11, 7, c, undefined, -0.4); p.ell(-10, -32, 7, 7, c); p.ell(10, -32, 7, 7, c);
      p.blob([-22, -26, 0, -32, 22, -26, 20, -4, 0, 2, -20, -4], c); eyes(p, 0, -33, 10, 3); p.line([-13, -18, 0, -13, 13, -18], '#33552a', 2);
    },
  },
  duck: {
    n: 'a duck', b: [-34, -46, 34, 4], f: [-14, -34, 3, 3.4],
    d(p, o) {
      const c = o.c || '#f0c23e';
      p.poly([-20, -36, -36, -31, -20, -28], '#df7a2c');
      p.blob([-26, -36, -14, -46, -4, -32, 10, -24, 34, -28, 26, -4, 0, 4, -20, -4, -20, -22], c); p.ell(8, -14, 12, 7, shade(c, -0.15)); p.ell(-15, -35, 2, 2.3, '#2b2024', null);
    },
  },
  butterfly: {
    n: 'a butterfly', b: [-24, -24, 24, 18],
    d(p, o) { for (const s of [-1, 1]) { p.blob([0, 0, s * 18, 0, s * 18, 16, s * 6, 14], shade(o.c, 0.3)); p.blob([0, -4, s * 8, -24, s * 26, -22, s * 18, -2], o.c); p.ell(s * 15, -14, 3.5, 3.5, shade(o.c, 0.7), null); } p.line([0, -10, 0, 12], '#33262a', 4); },
  },

  // ----- market and street -----
  house: {
    n: (o) => (o.v % 3 === 0 ? 'a brick wall' : 'a house wall'), b: (o) => [-W(o) / 2 - 16, -H(o) - 130, W(o) / 2 + 16, 0],
    d(p, o, view) {
      const w = W(o), h = H(o), c = o.c, roof = o.v % 2 ? '#a8492f' : '#6b5a63', v = local(o, view);
      p.box(-w / 2, -h, w, h, c);
      if (o.v % 3 === 0) bricks(p, -w / 2 + 2, -h, w / 2 - 2, -1, c, { seed: o.i, view: v });
      else {
        dabs(p, [-w / 2 + 6, -h + 4, w / 2 - 6, -6], v, [shade(c, 0.22), shade(c, -0.12), c], { cell: 40, len: 30, w: 12, ang: o.v % 2 ? 1.5 : 0, seed: o.i });
        if (o.v % 3 === 2) { const t = '#6d4a36'; for (let i = 0; i <= 3; i++) p.box(-w / 2 + (i * (w - 14)) / 3, -h, 14, h, t); for (let i = 1; i < 4; i++) p.box(-w / 2, -h + (i * h) / 4, w, 13, t); }
      }
      p.poly([-w / 2 - 16, -h + 8, -w / 2 + 34, -h - 124, w / 2 - 34, -h - 124, w / 2 + 16, -h + 8], roof);
      const n = p.fine ? 7 : 3, step = p.fine ? 24 : 60;
      for (let r = 0; r < n; r++) {
        const t = r / n, y = -h - 118 + t * 122, hw = w / 2 - 34 + t * 48;
        for (let x = -hw + 8 + (r % 2) * 12; x < hw - step * 0.8; x += step) {
          p.c.beginPath(); p.c.arc(x + step / 2, y, step / 2 - 1, 0.1, 3.04);
          p.c.strokeStyle = shade(roof, hash(r, x, o.i) > 0.5 ? -0.3 : 0.2); p.c.lineWidth = 2.6; p.c.stroke();
        }
      }
    },
  },
  chimney: { n: 'a chimney', b: [-24, -92, 24, 2], d(p, o) { bricks(p, -18, -74, 18, 0, '#a5573d', { seed: o.i }); p.box(-10, -94, 20, 14, '#c07a4e'); p.box(-23, -84, 46, 12, '#8a4632'); } },
  window: {
    n: 'a window', b: [-46, -110, 46, 14],
    d(p, o) {
      const g = o.v % 3 ? '#8fb6bf' : '#f0c869', s = o.c;
      p.box(-28, -102, 56, 96, '#f3ead6'); p.box(-22, -96, 44, 84, g); p.rub(-20, -92, 40, 70, shade(g, 0.4), 4, true, 0.4);
      if (o.v % 5 === 1) { p.poly([-22, -96, -4, -96, -22, -34], shade(s, 0.5)); p.poly([22, -96, 4, -96, 22, -34], shade(s, 0.5)); }
      p.line([0, -96, 0, -12], '#f3ead6', 5); p.line([-22, -54, 22, -54], '#f3ead6', 5);
      if (o.v % 2) for (const q of [-1, 1]) { p.box(q < 0 ? -48 : 29, -102, 19, 96, s); for (let i = 0; i < 6; i++) p.line([q * 38 - 6, -92 + i * 15, q * 38 + 6, -92 + i * 15], shade(s, -0.28), 2.5); }
      p.box(-34, -8, 68, 8, '#e4d6bb');
      if (o.v % 4 < 2) {
        for (let i = 0; i < 7; i++) { p.ell(-26 + i * 9, -10 + p.j(4), 7, 6, '#6b9550', null); p.ell(-26 + i * 9 + p.j(3), -14 + p.j(4), 4.5, 4.5, p.pick(['#d9553f', '#e8a0b0', '#f0c54f']), null); }
        p.box(-30, -6, 60, 15, '#a8573a');
      }
    },
  },
  door: { n: 'a door', b: [-44, -156, 44, 2], d(p, o) { p.box(-42, -154, 84, 154, '#e4d6bb'); p.box(-33, -144, 66, 144, o.c); for (let i = 0; i < 4; i++) p.box(i % 2 ? 4 : -26, i < 2 ? -132 : -66, 22, 54, shade(o.c, -0.14)); p.ell(24, -74, 4.5, 4.5, '#e3b04a'); p.box(-48, -6, 96, 7, '#a89c8c'); } },
  sign: { n: 'a shop sign', b: (o) => [-W(o) / 2, -44, W(o) / 2, 2], d(p, o) { const w = W(o), c = p.c; p.box(-w / 2, -42, w, 40, o.c, shade(o.c, -0.5), 4); c.fillStyle = '#fbf0d6'; c.font = '700 24px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.t || 'TEA', 0, -21); } },
  stall: {
    n: (o) => (o.v % 2 ? 'a striped awning' : 'a market stall'), b: (o) => [-W(o) / 2 - 12, -238, W(o) / 2 + 12, 0],
    d(p, o) {
      const w = W(o), c = o.c;
      p.box(-w / 2 + 8, -190, w - 16, 106, '#5a4238', null); p.rub(-w / 2 + 12, -180, w - 24, 90, '#7a5a48', 5);
      p.box(-w / 2, -200, 10, 200, '#8a6040'); p.box(w / 2 - 10, -200, 10, 200, '#8a6040');
      const n = Math.max(4, Math.round(w / 34)), sw = (w + 24) / n, iw = (w - 28) / n;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 - 12 + i * sw, k = i % 2 ? '#f6ecd6' : c, ix = -w / 2 + 14 + i * iw;
        p.c.beginPath(); p.c.arc(x + sw / 2, -178, sw / 2, 0, Math.PI); p.done(k, shade(k, -0.3), 2);
        p.poly([ix, -238, ix + iw, -238, x + sw, -176, x, -176], k, null);
        if (p.fine) p.line([ix + iw * 0.4, -232, x + sw * 0.35, -184], shade(k, -0.12), 5);
      }
      p.line([-w / 2 + 14, -238, w / 2 - 14, -238], shade(c, -0.4), 3);
    },
  },
  // The front of a stall, painted after the person who minds it.
  counter: {
    n: 'a market stall', b: (o) => [-W(o) / 2 - 10, -94, W(o) / 2 + 10, 0],
    d(p, o) {
      const w = W(o);
      p.box(-w / 2 - 6, -84, w + 12, 84, '#b07a48'); for (let x = -w / 2; x < w / 2; x += 26) p.line([x, -72, x + p.j(2), -4], '#7d5230', 2.4);
      p.rub(-w / 2, -70, w, 60, '#d7a368', 6); p.box(-w / 2 - 10, -94, w + 20, 14, '#caa06a');
    },
  },
  teapot: { n: 'a teapot', b: [-58, -74, 62, 3], d(p, o) { teapot(p, 0, 0, 1, o.c, o.v); } },
  cup: { n: 'a teacup', b: [-24, -34, 34, 2], d(p, o) { const c = o.c; p.ell(22, -18, 9, 9, null, shade(c, -0.35), 0, 5); p.blob([-22, -36, 0, -34, 22, -36, 18, -6, 8, 0, -8, 0, -18, -6], c); p.ell(0, -31, 18, 4, shade(c, -0.3), null); p.line([-16, -18, 0, -14, 16, -18], shade(c, 0.6), 3); } },
  plates: { n: 'a stack of plates', b: [-40, -84, 40, 2], d(p, o) { const n = 5 + (o.v % 6); let x = 0; for (let i = 0; i < n; i++) { x += p.j(4); p.blob([x - 40, -11 - i * 7.5, x + 40, -11 - i * 7.5, x + 20, 0 - i * 7.5, x - 20, 0 - i * 7.5], p.pick(['#f3ead8', '#dfe6e4', '#c9d9e0', shade(o.c, 0.5)])); } } },
  jar: { n: 'a jam jar', b: [-20, -58, 20, 2], d(p, o) { p.box(-18, -48, 36, 48, o.c); p.rub(-14, -44, 26, 38, shade(o.c, 0.45), 3, true, 0.45); p.box(-15, -34, 30, 19, '#f8efd9'); p.line([-9, -27, 9, -27], '#8a6a52', 2); p.line([-7, -21, 6, -21], '#8a6a52', 2); p.box(-19, -59, 38, 12, p.pick(CLOTH)); } },
  bottle: { n: 'a bottle', b: [-14, -96, 14, 2], d(p, o) { const c = o.c; p.box(-6, -96, 12, 12, '#a87a4a'); p.blob([-7, -92, 7, -92, 7, -62, 15, -50, 15, 0, -15, 0, -15, -50, -7, -62], c); p.box(-12, -42, 24, 26, '#f3e7cc'); p.line([-6, -30, 6, -30], shade(c, -0.2), 3); p.line([-9, -48, -9, -8], shade(c, 0.5), 2.5); } },
  baguette: { n: 'a baguette', b: [-14, -104, 14, 2], d(p, o) { const c = o.c || '#d99a4e'; p.blob([-10, -96, 0, -108, 10, -96, 14, -50, 10, -4, 0, 4, -10, -4, -14, -50], c); for (let i = 0; i < 6; i++) p.line([-7, -14 - i * 15, 7, -22 - i * 15], shade(c, 0.55), 4.5); } },
  bread: { n: 'a loaf of bread', b: [-34, -40, 34, 2], d(p, o) { const c = o.c || '#c98440'; p.blob([-32, -18, -22, -38, 0, -42, 22, -38, 32, -18, 28, 0, -28, 0], c); for (const x of [-14, 0, 14]) p.line([x - 4, -32, x + 4, -18], shade(c, 0.55), 5); p.rub(-24, -12, 46, 10, shade(c, -0.3), 2); } },
  cheese: { n: 'a cheese', b: [-44, -46, 44, 2], d(p, o) { const c = o.c || '#eebc45'; p.poly([-42, -26, 14, -46, 42, -26, 42, 0, -42, 0], c); p.poly([-42, -26, 14, -46, 42, -26], shade(c, 0.35)); for (let i = 0; i < 6; i++) p.ell(-30 + i * 12 + p.j(4), -12 + p.j(7), 4 + p.r() * 3, 4, shade(c, -0.24), null); } },
  cake: {
    n: 'a cake', b: [-50, -92, 50, 2],
    d(p, o) {
      const c = o.c;
      p.ell(0, -4, 50, 7, '#f3ead8'); p.box(-38, -44, 76, 40, '#c98e5a'); p.box(-38, -26, 76, 8, '#f8efdc', null);
      p.blob([-42, -48, -38, -62, 38, -62, 42, -48, 32, -32, 20, -46, 8, -30, -6, -46, -18, -32, -32, -46], c);
      for (let i = 0; i < 5; i++) p.ell(-28 + i * 14, -64, 6, 6, i % 2 ? '#cf3f45' : '#fbf4e4');
      p.line([0, -68, 0, -82], '#5f8fb0', 4); p.ell(0, -87, 3, 5, '#f4b73f', null);
    },
  },
  fruit: {
    n: (o) => ['an apple', 'an orange', 'a melon', 'a lemon', 'a cabbage', 'a pumpkin', 'a tomato', 'a turnip'][o.v % 8], b: [-26, -46, 26, 2],
    d(p, o) {
      const v = o.v % 8, c = ['#cf4438', '#e98a2e', '#7fa650', '#efcb45', '#94b767', '#e07f2c', '#d64a34', '#c08aa8'][v];
      p.blob([-20, -32, 0, -38, 20, -32, 24, -14, 12, 1, -12, 1, -24, -14], c);
      if (v === 2) for (let i = -1; i <= 1; i++) p.line([i * 9, -32, i * 14, -18, i * 8, -3], '#4d7a38', 3.5);
      else if (v === 4) { p.line([0, -3, 0, -30], '#dbe8b8', 3); p.line([0, -16, 12, -26], '#dbe8b8', 2); p.line([0, -12, -13, -23], '#dbe8b8', 2); p.ell(0, -18, 11, 12, null, '#6d9548'); }
      else if (v === 5) for (let i = -1; i <= 1; i++) p.line([i * 6, -33, i * 13, -18, i * 7, -2], '#b05c1c', 2.5);
      else p.rub(-12, -29, 14, 14, shade(c, 0.7), 2, false, 0.6);
      p.line([0, -34, 3, -44], '#5f4a2c', 3.5); if (v !== 5) p.ell(9, -41, 8, 4, '#6b9550', undefined, -0.4);
    },
  },
  crate: {
    n: 'a wooden crate', b: [-48, -78, 48, 2],
    d(p, o) { const c = o.c || '#c0905a'; p.box(-46, -76, 92, 76, shade(c, -0.25)); for (let i = 0; i < 4; i++) { p.box(-46, -76 + i * 19, 92, 17, c); p.rub(-40, -74 + i * 19, 80, 13, shade(c, i % 2 ? 0.3 : -0.2), 2); } if (o.v % 3 === 0) p.line([-28, -8, 28, -68], shade(c, 0.1), 12); p.box(-46, -76, 13, 76, shade(c, 0.1)); p.box(33, -76, 13, 76, shade(c, 0.1)); },
  },
  barrel: {
    n: 'a barrel', b: [-42, -102, 42, 2],
    d(p, o) { const c = o.c || '#a56b3c'; p.blob([-30, -98, 30, -98, 44, -48, 30, 2, -30, 2, -44, -48], c); for (const x of [-18, -6, 6, 18]) p.line([x, -92, x * 1.35, -48, x, -4], shade(c, -0.3), 2.2); p.rub(-26, -88, 50, 80, shade(c, 0.35), 4, true); for (const y of [-78, -50, -22]) p.line([-35, y, 0, y + 6, 35, y], '#5a5358', 6); p.ell(0, -93, 27, 6, shade(c, 0.2)); },
  },
  basket: {
    n: 'a basket', b: [-46, -70, 46, 2],
    d(p, o) { const c = o.c || '#c79350'; p.ell(0, -44, 34, 26, null, shade(c, -0.4), 0, 6); for (let i = 0; i < 6; i++) p.ell(-26 + i * 10, -38 + p.j(4), 10, 9, p.pick(['#cf4438', '#e98a2e', '#7fa650', '#efcb45', '#c08aa8'])); p.blob([-46, -36, 46, -36, 36, 0, 0, 2, -36, 0], c); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) p.line([-29 + i * 10, -28 + r * 7, -22 + i * 10, -25 + r * 7], shade(c, (r + i) % 2 ? -0.3 : 0.3), 3); },
  },
  cart: {
    n: 'a flower cart', b: [-96, -124, 110, 2],
    d(p, o) {
      for (let i = 0; i < 26; i++) { const x = -78 + p.r() * 144, y = -74 - p.r() * 40; p.line([x, y, x + p.j(6), -62], '#5d8a46', 2.4); p.ell(x, y, 8, 8, p.pick(['#d9553f', '#f0c54f', '#e8a0b0', '#8a6ab0', '#f6ecd6'])); p.ell(x, y, 2.6, 2.6, '#7a4e28', null); }
      p.box(-86, -66, 160, 34, o.c); p.rub(-80, -60, 146, 22, shade(o.c, 0.3), 3); p.line([74, -56, 112, -70], '#7a4e38', 7);
      for (const x of [-48, 38]) { p.ell(x, -24, 25, 25, null, '#5b3d2e', 0, 6); for (let i = 0; i < 4; i++) { const a = Math.cos(i * 0.785) * 22, b = Math.sin(i * 0.785) * 22; p.line([x - a, -24 - b, x + a, -24 + b], '#5b3d2e', 3); } p.ell(x, -24, 5, 5, '#caa06a'); }
    },
  },
  pail: { n: 'a bucket', b: [-24, -58, 24, 2], d(p, o) { p.ell(0, -38, 21, 20, null, '#6b6468', 0, 3); p.blob([-25, -40, 25, -40, 18, 1, -18, 1], o.c); p.ell(0, -37, 20, 5, shade(o.c, -0.3)); p.rub(-13, -30, 24, 24, shade(o.c, 0.45), 3, true); } },
  flowerpot: { n: 'a flower pot', b: [-40, -92, 40, 2], d(p, o) { for (let i = 0; i < 9; i++) leaf(p, 0, -38, 34 + p.r() * 14, 13, -0.4 - i * 0.29, '#5f8f4c'); for (let i = 0; i < 6; i++) { const x = p.j(26), y = -62 - p.r() * 24; p.ell(x, y, 8, 8, o.c); p.ell(x, y, 3, 3, '#f4d060', null); } p.poly([-22, -36, 22, -36, 16, 0, -16, 0], '#b8623e'); p.box(-26, -44, 52, 12, '#c97450'); } },
  lamp: { n: 'a street lamp', b: [-26, -268, 26, 2], d(p) { p.box(-5, -214, 10, 214, '#3f4a4a'); p.box(-15, -16, 30, 16, '#3f4a4a'); p.ell(0, -110, 9, 6, '#56625f'); p.poly([-20, -252, 20, -252, 13, -212, -13, -212], '#f7d77c'); p.poly([-25, -250, 0, -272, 25, -250], '#3f4a4a'); p.line([0, -250, 0, -213], '#3f4a4a', 3); } },
  fountain: {
    n: 'a fountain', b: [-150, -200, 150, 4],
    d(p) {
      const c = '#b9b0a2', w = '#9cc7cf';
      p.blob([-150, -52, 150, -52, 128, 4, -128, 4], c); p.rub(-116, -36, 230, 32, shade(c, -0.2), 5); p.ell(0, -50, 143, 22, shade(c, 0.2)); p.ell(0, -49, 128, 16, w);
      p.box(-14, -140, 28, 92, c); p.blob([-70, -144, 70, -144, 26, -110, -26, -110], c); p.ell(0, -141, 62, 11, w); p.box(-7, -176, 14, 34, c);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.line([s * 5, -178, s * (30 + i * 26), -200 + i * 8, s * (44 + i * 28), -58], shade(w, 0.55), 4);
    },
  },
  // the washing: hung from (0, 0)
  rope: { n: '', b: (o) => [0, -6, W(o), 30], skip: 1, d(p, o) { p.line([0, 0, W(o) / 2, 24, W(o), 0], '#5b4a44', 3); } },
  shirt: {
    n: 'a shirt', b: [-44, -4, 44, 86],
    d(p, o) {
      const c = o.c, q = p.c;
      p.poly([-18, 0, 18, 0, 44, 22, 32, 40, 22, 30, 24, 84, -24, 84, -22, 30, -32, 40, -44, 22], c);
      if (o.v % 2) stripes(p, -21, 12, 21, 82, shade(c, o.v % 4 === 1 ? 0.6 : -0.3), { gap: 13 });
      p.line([-9, 0, 0, 10, 9, 0], shade(c, -0.4), 2.5); p.rub(-20, 34, 38, 44, shade(c, -0.25), 3, true); pegs(p, -15, 15); q.lineWidth = 2;
    },
  },
  sheet: {
    n: 'a bedsheet', b: (o) => [-W(o) / 2, -4, W(o) / 2, 112],
    d(p, o) {
      const w = W(o), c = o.c;
      p.box(-w / 2, 0, w, 108, c, undefined, 2, 4);
      if (o.v % 2) stripes(p, -w / 2 + 4, 3, w / 2 - 3, 104, shade(c, o.v % 4 === 1 ? -0.28 : 0.55), { gap: 26 });
      else if (o.v % 4 === 0 && p.fine) for (let x = -w / 2 + 16; x < w / 2 - 8; x += 26) for (let y = 18; y < 100; y += 25) p.ell(x + (y % 2 ? 6 : 0), y, 5, 5, shade(c, -0.3), null);
      p.rub(-w / 2 + 6, 6, w - 12, 96, shade(c, -0.2), 5, true, 0.25); pegs(p, -w / 2 + 12, w / 2 - 12);
    },
  },
  sock: { n: 'a sock', b: [-12, -4, 26, 50], d(p, o) { p.blob([-11, 0, 10, 0, 9, 26, 26, 38, 18, 50, -4, 46, -11, 26], o.c); p.line([-9, 8, 8, 8], shade(o.c, 0.6), 4); p.line([-9, 18, 8, 18], shade(o.c, 0.6), 4); pegs(p, 0); } },
  pants: { n: 'a pair of trousers', b: [-28, -4, 28, 100], d(p, o) { p.poly([-24, 0, 24, 0, 27, 98, 6, 98, 0, 36, -6, 98, -27, 98], o.c); p.rub(-21, 12, 42, 80, shade(o.c, -0.25), 4, true); pegs(p, -15, 15); } },

  // ----- fields and sky -----
  tree: {
    n: 'a tree', b: [-100, -262, 100, 2],
    d(p, o) {
      const c = o.c || '#5d8f4a';
      p.blob([-14, -120, 14, -120, 14, -20, 30, 4, -30, 4, -14, -20], '#7a5238'); p.rub(-11, -100, 22, 90, '#4f3426', 3, true);
      for (let i = 0; i < 9; i++) p.ell(Math.cos(i * 0.7) * 52, -168 + Math.sin(i * 0.7) * 46, 44, 40, shade(c, p.j(0.12)), shade(c, -0.35));
      p.ell(0, -168, 62, 56, c, null);
      if (p.fine) for (let i = 0; i < 70; i++) { const a = p.r() * TAU, d = Math.sqrt(p.r()) * 84, x = Math.cos(a) * d, y = -168 + Math.sin(a) * d * 0.9; p.line([x, y, x + 8, y + 5 + p.j(4)], shade(c, p.r() > 0.5 ? 0.28 : -0.24), 6); }
      if (o.v % 3 === 0) for (let i = 0; i < 12; i++) { const a = p.r() * TAU, d = p.r() * 74; p.ell(Math.cos(a) * d, -165 + Math.sin(a) * d, 7, 7, '#d24a3a'); }
    },
  },
  bush: { n: 'a bush', b: [-62, -66, 62, 2], d(p, o) { const c = o.c || '#6a9a4e'; for (const [x, y, r] of [[-34, -22, 26], [34, -22, 26], [0, -32, 32]]) p.ell(x, y, r, r * 0.9, shade(c, p.j(0.1))); if (p.fine) for (let i = 0; i < 26; i++) { const x = p.j(48), y = -8 - p.r() * 44; p.line([x, y, x + 7, y + 4], shade(c, p.r() > 0.5 ? 0.3 : -0.25), 5); } for (let i = 0; i < 6; i++) p.ell(p.j(44), -12 - p.r() * 40, 5, 5, p.pick(['#f6ecd6', '#e8a0b0', '#f0c54f']), null); } },
  hay: { n: 'a haystack', b: [-86, -124, 86, 2], d(p) { const c = '#dcb052'; p.blob([-88, 2, -72, -60, -34, -114, 0, -126, 34, -114, 72, -60, 88, 2, 0, 4], c); for (let i = 0; i < (p.fine ? 60 : 14); i++) { const y = -18 - p.r() * 90, x = p.j(66 * (1 + y / 132)); p.line([x, y, x + p.j(8), y + 14], shade(c, p.r() > 0.5 ? 0.4 : -0.26), 3.4); } } },
  fence: { n: 'a fence', b: (o) => [0, -62, W(o), 2], d(p, o) { const w = W(o), c = o.c || '#ead9b8'; p.box(0, -48, w, 9, c); p.box(0, -24, w, 9, c); for (let x = 8; x < w - 8; x += 38) p.poly([x, 0, x, -54, x + 7, -62, x + 14, -54, x + 14, 0], shade(c, p.j(0.12))); } },
  flowers: { n: 'a patch of flowers', b: [-46, -40, 46, 2], d(p, o) { for (let i = 0; i < 11; i++) { const x = p.j(42), y = -12 - p.r() * 26; p.line([x, 0, x + p.j(4), y], '#5a8744', 2.4); p.ell(x, y, 6.5, 6, i % 4 ? o.c : '#f6ecd6'); p.ell(x, y, 2.2, 2.2, '#d99a2e', null); } } },
  picnic: {
    n: 'a picnic blanket', b: [-124, -58, 124, 6],
    d(p, o) {
      const c = p.c;
      p.poly([-96, -56, 104, -56, 124, 4, -124, 4], '#f4ead6');
      c.save(); c.globalAlpha = 0.6;
      for (let i = 0; i < 6; i++) { const t = i / 6; p.poly([-96 + 200 * t, -56, -80 + 200 * t, -56, -102 + 248 * t, 4, -124 + 248 * t, 4], o.c, null); }
      for (let i = 0; i < 3; i++) { const y = -52 + i * 21, e = (y + 56) / 3; p.poly([-96 - e, y, 104 + e, y, 107 + e, y + 10, -100 - e, y + 10], o.c, null); }
      c.restore();
    },
  },
  cloud: {
    n: 'a cloud', b: [-120, -72, 120, 10],
    d(p, o) {
      const c = o.c || '#fbf6ea', puffs = [[-74, -14, 34], [74, -12, 32], [-34, -34, 42], [32, -38, 40], [0, -16, 44]];
      for (const [x, y, r] of puffs) p.ell(x, y, r * 1.15, r * 0.78, c, shade(c, -0.12), 0, 5);
      for (const [x, y, r] of puffs) p.ell(x, y, r * 1.15, r * 0.78, c, null);
      p.rub(-84, -16, 168, 20, shade(c, -0.18), 3);
    },
  },
  balloon: {
    n: 'a hot-air balloon', b: [-84, -244, 84, 4],
    d(p, o) {
      const c = o.c;
      p.line([-34, -96, -16, -34], '#7a5a40', 2.4); p.line([34, -96, 16, -34], '#7a5a40', 2.4);
      p.blob([-90, -170, -58, -238, 0, -252, 58, -238, 90, -170, 44, -90, 16, -74, -16, -74, -44, -90], c);
      for (const s of [-1, 1]) p.blob([s * 16, -240, s * 42, -232, s * 54, -166, s * 24, -90, s * 10, -84, s * 24, -160], '#f6ecd6', null);
      p.box(-20, -36, 40, 34, '#b07a44'); p.rub(-17, -32, 32, 26, '#7a4e28', 4);
    },
  },
  kite: { n: 'a kite', b: [-34, -46, 34, 74], d(p, o) { p.line([0, 40, 16, 56, -4, 66, 10, 76], '#5b4a44', 2.4); p.poly([0, -46, 34, 0, 0, 40, -34, 0], o.c); p.poly([0, -46, 34, 0, 0, 0], shade(o.c, 0.45)); } },
  sun: { n: 'the sun', b: [-90, -90, 90, 90], d(p) { const c = '#f6d267'; for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16, r = 102 + p.r() * 22; p.line([Math.cos(a) * 82, Math.sin(a) * 82, Math.cos(a) * r, Math.sin(a) * r], c, 9); } p.ell(0, 0, 70, 70, c); p.rub(-44, -46, 86, 88, shade(c, 0.45), 6); } },
  hut: { n: 'a little house', b: [-60, -112, 60, 2], d(p, o) { p.box(-44, -62, 88, 62, o.c); p.rub(-38, -56, 74, 50, shade(o.c, 0.3), 4); p.poly([-58, -58, 0, -112, 58, -58], '#9d4b35'); p.box(-10, -38, 20, 38, '#6b4632'); const g = o.v % 2 ? '#f5cf6a' : '#8fb6bf'; p.box(-34, -46, 16, 17, g); p.box(18, -46, 16, 17, g); } },
  ...MORE,
};

function pegs(p, ...xs) { for (const x of xs) p.box(x - 2.5, -7, 5, 14, '#d9b070'); }

export const nameOf = (o) => { const n = K[o.k].n; return typeof n === 'function' ? n(o) : n; };
export function boxOf(o) {
  const b = K[o.k].b, q = typeof b === 'function' ? b(o) : b, s = o.s || 1;
  return o.f < 0
    ? [o.x - q[2] * s, o.y + q[1] * s, o.x - q[0] * s, o.y + q[3] * s]
    : [o.x + q[0] * s, o.y + q[1] * s, o.x + q[2] * s, o.y + q[3] * s];
}
export function drawThing(p, o, view) {
  const c = p.c, s = o.s || 1;
  c.save();
  c.translate(o.x, o.y);
  if (s !== 1 || o.f < 0) c.scale(o.f < 0 ? -s : s, s);
  p.seed(o.i);
  K[o.k].d(p, o, view);
  c.restore();
}
export { Pen };
