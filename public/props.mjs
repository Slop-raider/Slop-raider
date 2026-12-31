// The six things on the desk: how they look, and how they squash, rattle and swing
// when the same events that make their noises reach them.
import { COCONUT, CUTLERY, DOWN, MOVE, PIG, SPONGE, THUNDER, WHISTLE } from './take.mjs';
import { TAU, clamp, hash } from './pen.mjs';

export const TAGS = [['Coconut', 'tap'], ['Pig', 'squeeze'], ['Cutlery', 'drag about'], ['Sponge', 'squeeze slowly'], ['Thunder', 'shake'], ['Whistle', 'hold and slide']];
export const COLOURS = ['#a8693c', '#f08fa0', '#b9c4cc', '#f2c744', '#7fa0ad', '#e39a35'];

export class Motion {
  constructor() { this.p = Array.from({ length: 6 }, () => ({ on: false, press: 0, x: 0.5, y: 0.5, energy: 0, hit: 0, sway: 0, vel: 0, lit: 0, held: 0, drip: 9 })); }
  feed(e) {
    const s = this.p[e.p], x = e.x / 63, y = e.y / 63;
    if (e.k === MOVE) { const d = Math.hypot(x - s.x, y - s.y); s.energy = Math.min(1.3, s.energy + d * 1.4); s.vel += (x - s.x) * 9; } else if (e.k === DOWN) { s.hit = 1; s.on = true; s.held = 0; s.energy = Math.min(1.3, s.energy + 0.3); s.vel += (x - 0.5) * 3; } else { s.on = false; s.drip = 0; s.vel *= 0.6; }
    s.x = x; s.y = y; s.lit = 1;
  }
  step(dt) {
    dt = Math.min(dt, 0.05);
    for (const s of this.p) {
      s.press += ((s.on ? 1 : 0) - s.press) * Math.min(1, dt * (s.on ? 24 : 13));
      s.energy *= Math.exp(-dt * 4.5); s.hit = Math.max(0, s.hit - dt * 5); s.lit = s.on ? 1 : Math.max(0, s.lit - dt * 2.4);
      s.vel += (-s.sway * 130 - s.vel * 5) * dt; s.sway += s.vel * dt;
      s.drip += dt; if (s.on) s.held += dt;
    }
  }
}
const REST = new Motion().p[0];

// Draws prop i in a box from -100 to 100, whatever the pen's palette is.
export function drawProp(p, i, s = REST, t = 0) {
  const j = (n) => (hash(Math.floor(t * 30), i, n) - 0.5) * s.energy;
  p.fade(0.3, () => p.oval(0, 66, i === THUNDER ? 72 : 78, 13, '#1a0f10', null));
  if (i === COCONUT) {
    const lift = -s.hit * 13, tip = s.sway * 0.5 + s.hit * (s.x - 0.5) * 0.5;
    p.at(j(1) * 12, 60 + lift, tip, 1 + s.press * 0.05, 1 - s.press * 0.07, () => {
      p.blob([-68, 6, -74, -30, -52, -84, 0, -104, 52, -84, 74, -30, 68, 6, 0, 12], '#8a5230');
      p.blob([-52, -20, -50, -58, -20, -84, 12, -84, -14, -58, -30, -24], '#a96a40', null);
      for (let n = 0; n < 26; n++) { const a = Math.PI * (1.04 + 0.92 * hash(n, 3)), r = 32 + hash(n, 4) * 40, x = Math.cos(a) * r * 0.93, y = Math.sin(a) * r * 1.15 - 4; p.line([x, y, x + Math.cos(a) * 9, y + Math.sin(a) * 11 - 2], n % 3 ? '#5f3519' : '#c98f5e', 2.4); }
      p.oval(0, 6, 68, 11, '#f7efdc'); p.oval(0, 6, 54, 6.5, '#d9ccb0', null);
    });
  } else if (i === PIG) {
    const q = s.press * (0.75 + 0.25 * (1 - Math.abs(s.x - 0.5))), pop = 1 + q * 0.75;
    p.at(j(1) * 10, 62, s.sway * 0.6, 1 + q * 0.22, 1 - q * 0.36, () => {
      for (const x of [-38, 34]) p.box(x - 12, -26, 24, 28, '#e07a8e', 8);
      p.line([-66, -58, -80, -66, -74, -78, -86, -80], '#c9607a', 6);
      p.blob([-70, -30, -72, -72, -34, -98, 26, -96, 62, -74, 66, -34, 40, -10, -44, -10], '#f29bab');
      p.blob([-48, -66, -28, -86, 14, -84, -6, -72, -30, -56], '#fbc4cc', null);
      p.poly([12, -92, 20, -120, 36, -94], '#e07a8e'); p.poly([40, -88, 58, -110, 60, -80], '#e07a8e');
      p.oval(62, -52, 15, 19, '#fbb9c3'); p.oval(58, -53, 3, 5, '#8c3850', null); p.oval(68, -53, 3, 5, '#8c3850', null);
      for (const x of [24, 46]) { p.dot(x, -72, 7.5 * pop, '#ffffff', '#2b1a20', 2.5); p.dot(x + 2, -72, 3.4 + q * 1.5, '#2b1a20'); }
      if (q > 0.2) p.oval(38, -30, 7 * q + 2, 9 * q + 2, '#8c3850'); else p.bow(38, -36, 10, 0.3, 2.5, '#8c3850');
      p.oval(20, -48, 8, 5, '#ea7f95', null);
    });
  } else if (i === CUTLERY) {
    p.at(s.sway * 26 + j(1) * 10, 40 + j(2) * 6, s.sway * 0.12, 1, 1, () => {
      p.poly([-84, -44, 84, -44, 96, 24, -96, 24], '#7c4a2a'); p.poly([-74, -38, 74, -38, 82, 10, -82, 10], '#4a2a1a', null);
      const metal = '#cfd9df', dark = '#5d6a72';
      for (let n = 0; n < 9; n++) {
        const wild = s.energy * 34, x = -62 + (n % 5) * 31 + (n > 4 ? 15 : 0) + j(n + 9) * 40, y = -10 - (n > 4 ? 10 : 0) + j(n + 20) * 26 - Math.abs(j(n + 40)) * wild, a = (hash(n, 8) - 0.5) * 0.9 + j(n + 60) * 2.2 + s.sway * 0.8, kind = n % 3;
        p.at(x, y, a, 1, 1, () => {
          p.line([0, 26, 0, -26], dark, 9.5); p.line([0, 26, 0, -26], metal, 5.5);
          if (kind === 0) { p.box(-9, -48, 18, 20, metal, 5, dark, 2.5); p.line([-3, -47, -3, -36], dark, 2); p.line([3, -47, 3, -36], dark, 2); } else if (kind === 1) { p.oval(0, -38, 10, 14, metal, dark, 2.5); p.oval(-2, -41, 4, 7, '#ffffff', null); } else p.blob([-5, -22, -6, -56, 4, -64, 9, -48, 7, -22], '#e8eef1', dark, 2.5);
        });
      }
      p.poly([-96, 24, 96, 24, 90, 0, -90, 0], '#a5673a'); p.line([-70, 12, -22, 11], '#c98a56', 3); p.line([20, 13, 62, 12], '#8a5230', 3);
    });
  } else if (i === SPONGE) {
    const slow = s.on ? clamp(s.held / 0.9) : 0, q = s.press * (0.35 + slow * 0.65), wet = clamp(q + (s.drip < 0.5 ? 0.5 - s.drip : 0));
    p.fade(0.75, () => p.blob([-78 - wet * 12, 60, -40, 50, 44, 51, 84 + wet * 14, 60, 50, 73, -44, 75], '#79b4c9', '#3f7488', 2.5));
    p.at(j(1) * 14, 60, s.sway * 0.4, 1 + q * 0.17, 1 - q * 0.52, () => {
      p.blob([-72, 0, -76, -40, -70, -78, -20, -86, 34, -82, 70, -78, 75, -36, 70, 0, 0, 6], '#f0c343');
      p.blob([-62, -56, -58, -76, 0, -80, 58, -74, 60, -58, 0, -64], '#fbe08a', null);
      for (let n = 0; n < 17; n++) p.oval(-58 + hash(n, 5) * 116, -10 - hash(n, 6) * 60, 3 + hash(n, 7) * 6, 2.5 + hash(n, 8) * 4.5, '#b9851f', null);
    });
    for (let n = 0; n < 5; n++) { const v = s.on ? (s.held * 1.6 + n * 0.2) % 1 : s.drip * 1.8 - n * 0.16; if (v > 0 && v < 1 && (s.on ? slow > 0.1 : s.drip < 1.2)) { const x = (n - 2) * 34, up = s.on ? 0 : 60 * (4 * v * (1 - v)); p.oval(x * (1 + v * 0.4), 44 - up + v * 18, 4, 6, '#9fd3e4', '#3f7488', 2); } }
  } else if (i === THUNDER) {
    p.line([-66, 66, -58, -92, 58, -92, 66, 66], '#3a2218', 11); p.line([-66, 66, -58, -92, 58, -92, 66, 66], '#8a5a36', 6);
    const w = clamp(s.energy + s.hit * 0.6), flap = (y) => Math.sin(t * 38 + y * 0.055) * w * 11 * (y + 86) / 140 + s.sway * (y + 86) * 0.35;
    const left = [], right = [];
    for (let y = -80; y <= 50; y += 13) { left.push(-44 + flap(y), y); right.unshift(44 + flap(y), y); }
    p.line([-30, -92, -30, -78], '#d8c9a0', 3); p.line([30, -92, 30, -78], '#d8c9a0', 3);
    p.poly([...left, ...right], '#8fa9b4');
    for (const y of [-52, -14, 24]) { const o = flap(y); p.line([-32 + o, y + w * 5, -8 + o, y - 5 - w * 8, 18 + o, y - w * 4, 34 + o, y - 9], y < -20 ? '#dfeaee' : '#b9ced6', 4); }
    p.dot(-30 + flap(-72), -72, 3.5, '#38464d'); p.dot(30 + flap(-72), -72, 3.5, '#38464d');
  } else if (i === WHISTLE) {
    const pull = s.on ? s.y : 0.55 + (s.y - 0.55) * Math.exp(-s.drip * 2);
    p.at(j(1) * 5, 6 + j(2) * 5, -0.5 + s.sway * 0.1, 1, 1, () => {
      const out = 14 + pull * 42;
      p.line([-40, 0, -58 - out, 0], '#4d3a1c', 7); p.line([-40, 0, -58 - out, 0], '#d6d2c6', 3.5);
      p.bow(-66 - out, 0, 8, 0, TAU, '#4d3a1c', 6); p.bow(-66 - out, 0, 8, 0, TAU, '#d6d2c6', 2.5);
      p.box(-54, -13, 110, 26, '#e3a43c', 8); p.box(-48, -9, 96, 6, '#f8d98c', 3, null); p.box(-58, -16, 12, 32, '#b97a22', 4);
      p.poly([52, -14, 84, -5, 84, 11, 52, 14], '#c98a2a'); p.box(30, -8, 14, 9, '#3a2512', 2);
    });
    if (s.on) for (let n = 0; n < 3; n++) { const v = (t * 2.1 + n / 3) % 1; p.fade(1 - v, () => p.line([66 + v * 26, -48 - n * 12 - v * 20, 74 + v * 28, -56 - n * 12 - v * 22], '#fff1cf', 3.5)); }
  }
}
