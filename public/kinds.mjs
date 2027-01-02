// Every kind of thing that can be in a suitcase: its size, weight, sound and looks.
// Drawn around its own middle. `hue` is the main colour; `o` holds what state it is in.
import { light, dark, mix, INK } from './ink.mjs';
const BRASS = '#d9a441', STEEL = '#aab4c4', WOOD = '#a8683c', PAPER = '#f4ead0', CREAM = '#fff3d6', RED = '#c8453b';
const ball = (r, n = 14) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);
const K = {};
const add = (id, label, kg, w, h, mat, hue, draw, more = {}) => { K[id] = { id, label, kg, w, h, mat, hue, draw, ...more }; };

// ---------- cloth ----------
add('cardigan', 'Cardigan', 0.9, 158, 58, 'cloth', '#6f9a62', (p, h) => {
  p.d('M-78 12 Q-82 -22 -54 -27 L54 -27 Q82 -22 78 12 Q74 29 48 28 L-50 28 Q-76 28 -78 12 Z', h);
  p.d('M-24 -27 L0 6 L24 -27 Z', dark(h, 0.35)); p.line('M0 6 L0 26', dark(h, 0.5), 4);
  for (const x of [-56, -36, 36, 56]) p.line(`M${x} -12 L${x} 18`, light(h, 0.25), 4);
  p.oval(10, 12, 4, 4, CREAM, 2); p.oval(10, 22, 4, 4, CREAM, 2);
});
add('coat', 'Good coat', 1.9, 170, 72, 'cloth', '#4d5f8c', (p, h) => {
  p.d('M-84 14 Q-86 -30 -56 -34 L56 -34 Q86 -30 84 14 Q80 36 52 35 L-52 35 Q-82 36 -84 14 Z', h);
  p.d('M-38 -34 L-4 10 L-20 18 L-54 -26 Z', light(h, 0.18)); p.d('M38 -34 L4 10 L20 18 L54 -26 Z', light(h, 0.18));
  p.line('M0 10 L0 34', dark(h, 0.5), 4); for (const y of [18, 29]) p.oval(12, y, 4.5, 4.5, BRASS, 2);
});
add('boots', 'Garden boots', 2.2, 120, 112, 'rubber', '#4f7a5a', (p, h) => {
  const boot = () => { p.d('M-24 -54 L18 -54 L19 14 Q52 16 54 38 L54 46 L-24 46 Z', h); p.box(-27, 44, 84, 12, 4, dark(h, 0.45)); p.box(-27, -57, 49, 13, 5, light(h, 0.25)); p.line('M-12 -34 L-12 8', light(h, 0.35), 5); };
  p.at(0, -4, 0, boot, 0.94); p.at(-24, 3, 0, boot, 0.94);
}, { opens: 'shake' });
add('socks', 'Rolled socks', 0.2, 82, 62, 'cloth', '#c9803f', (p, h, o) => {
  if (o.open) { p.d('M-38 -24 L-10 -28 L-6 8 Q24 10 34 22 Q32 31 18 30 L-30 28 Z', h); p.line('M-36 -12 L-9 -15', CREAM, 6); p.d('M16 30 Q34 32 35 20 Q24 12 16 14 Z', CREAM, 3); return; }
  p.oval(0, 0, 40, 30, h); p.line('M-26 -14 Q0 -26 27 -12', CREAM, 6); p.line('M-34 2 Q0 -10 34 4', light(h, 0.35), 6); p.d('M12 24 Q-6 12 8 0 Q24 -6 32 6 Q30 20 12 24 Z', dark(h, 0.3), 3);
}, { opens: 'unroll' });
add('mittens', 'Mittens', 0.2, 98, 62, 'cloth', RED, (p, h) => {
  p.line('M-30 24 Q0 44 30 24', CREAM, 4);
  const m = () => { p.d('M-16 24 L-16 -12 Q-14 -30 2 -29 Q18 -27 17 -6 L28 -12 Q36 -6 28 4 L15 14 L14 24 Z', h); p.box(-19, 18, 36, 12, 5, CREAM); };
  p.at(-26, 0, -0.1, m); p.at(22, 0, 0.1, m);
});
add('mitten', 'One red mitten', 8.9, 92, 104, 'cloth', RED, (p, h) => {
  p.d('M-28 32 L-28 -14 Q-26 -50 2 -50 Q30 -49 29 -8 L42 -18 Q54 -10 44 6 L26 22 L24 32 Z', h);
  p.line('M-16 -6 L-6 -18 L4 -6 L14 -18', CREAM, 5); p.box(-33, 28, 62, 20, 8, CREAM); p.line('M-20 31 L-20 45 M-6 31 L-6 45 M8 31 L8 45', '#d9c9a4', 3);
});
add('hanky', 'Silk handkerchiefs', 0.8, 130, 54, 'cloth', '#8f5fb0', (p) => {
  const c = ['#e0574a', '#f0b340', '#5aa06a', '#4a86c8', '#a063b8'];
  for (let i = 0; i < 5; i++) p.at(-50 + i * 25, i % 2 ? 7 : -7, i % 2 ? 0.5 : -0.4, () => p.d('M-22 -12 Q0 -24 22 -12 L16 14 Q0 6 -18 16 Z', c[i]));
});
add('slippers', 'Slippers', 0.6, 112, 48, 'cloth', '#9a5470', (p, h) => {
  for (const [x, y] of [[8, -6], [-8, 4]]) p.at(x, y, 0, () => { p.d('M-46 6 Q-48 -10 -30 -10 L-4 -12 Q40 -14 46 8 Q46 18 34 18 L-38 18 Q-46 16 -46 6 Z', h); p.d('M-38 0 Q-20 -8 -4 -4 Q-10 8 -34 8 Z', dark(h, 0.55), 3); p.oval(18, -12, 9, 8, CREAM, 3); });
});
add('wig', 'Second-best wig', 0.5, 104, 84, 'cloth', '#d8923a', (p, h, o) => {
  p.d('M-46 36 Q-58 -40 0 -40 Q58 -40 46 36 Q30 46 26 24 Q24 0 0 -4 Q-24 0 -26 24 Q-30 46 -46 36 Z', h);
  p.line('M-38 24 Q-44 -20 -8 -30 M38 24 Q44 -20 8 -30 M-28 -12 Q0 -30 28 -12', light(h, 0.4), 4);
  if (o.open) p.line('M-10 18 L10 18', light(h, 0.4), 4);
}, { opens: 'shake' });

// ---------- metal ----------
add('clock', 'Alarm clock', 1.6, 92, 104, 'metal', '#d65a4a', (p, h, o) => {
  const a = (o.t || 0) * 6.283 / 60;
  p.line('M-26 34 L-36 48 M26 34 L36 48', STEEL, 8, 3); p.oval(-24, -38, 18, 13, BRASS, 4, -0.5); p.oval(24, -38, 18, 13, BRASS, 4, 0.5); p.line('M0 -38 L0 -50', BRASS, 6, 3);
  p.oval(0, 2, 42, 42, h); p.oval(0, 2, 31, 31, CREAM, 4); for (let i = 0; i < 12; i++) p.oval(Math.sin(i * 0.5236) * 25, 2 - Math.cos(i * 0.5236) * 25, 2, 2, INK, 0);
  p.line('M0 2 L0 22', INK, 5); p.line('M0 2 L0 -18', INK, 4); p.line(`M0 2 L${(Math.sin(a) * 24).toFixed(2)} ${(2 - Math.cos(a) * 24).toFixed(2)}`, RED, 2.5);
}, { noise: 'tick' });
add('spoon', 'Bent teaspoon', 0.1, 92, 32, 'metal', STEEL, (p, h) => { p.line('M-4 4 Q16 -14 40 -2', h, 8, 3); p.oval(-24, 5, 21, 12, h, 4, 0.12); p.oval(-25, 6, 13, 6.5, dark(h, 0.25), 0, 0.12); p.line('M-34 1 Q-26 -3 -16 0', '#f4f8ff', 3); });
add('trophy', 'Bowling trophy', 3.8, 92, 132, 'metal', BRASS, (p, h) => {
  p.line('M-30 -40 Q-52 -34 -40 -14 Q-34 -4 -22 -6 M30 -40 Q52 -34 40 -14 Q34 -4 22 -6', h, 7, 3); p.box(-34, 36, 68, 30, 4, '#5b3a34'); p.box(-20, 44, 40, 13, 2, light(h, 0.3), 2); p.box(-9, 8, 18, 30, 3, dark(h, 0.15));
  p.d('M-34 -50 L34 -50 Q34 10 0 16 Q-34 10 -34 -50 Z', h); p.line('M-22 -40 Q-22 -12 -12 -2', light(h, 0.6), 6); p.at(0, -22, 0, () => { p.oval(6, 0, 12, 12, '#3b4a7c', 3); p.oval(3, -4, 2, 2, INK, 0); p.oval(9, -5, 2, 2, INK, 0); }); p.oval(0, -56, 9, 9, light(h, 0.2));
});
add('bell', 'Ship’s bell', 5.8, 116, 118, 'bell', BRASS, (p, h) => { p.oval(0, -50, 12, 9, h); p.oval(0, 50, 11, 10, dark(h, 0.4)); p.d('M-30 -36 Q0 -54 30 -36 Q34 14 54 36 L54 46 L-54 46 L-54 36 Q-34 14 -30 -36 Z', h); p.line('M-46 30 L46 30', dark(h, 0.35), 5); p.line('M-18 -28 Q-20 2 -30 18', light(h, 0.65), 7); });
add('compass', 'Brass compass', 0.9, 82, 88, 'metal', BRASS, (p, h) => { p.line('M0 -42 L0 -34', h, 9, 3); p.oval(0, 4, 39, 39, h); p.oval(0, 4, 29, 29, '#eaf0e4'); p.at(0, 4, 0.7, () => { p.d('M0 -24 L7 0 L-7 0 Z', RED, 2); p.d('M0 24 L7 0 L-7 0 Z', '#4a5a78', 2); }); p.oval(0, 4, 3, 3, INK, 0); });
add('anchor', 'Small anchor', 6.9, 126, 136, 'metal', '#5a6880', (p, h) => { p.oval(0, -54, 11, 11, null, 13); p.oval(0, -54, 11, 11, null, 0); p.c.strokeStyle = h; p.c.lineWidth = 6; p.c.stroke(); p.line('M0 -42 L0 52', h, 14, 4); p.line('M-28 -28 L28 -28', h, 11, 4); p.line('M-50 20 Q-42 56 0 56 Q42 56 50 20', h, 13, 4); p.d('M-62 26 L-50 6 L-36 24 Z', h); p.d('M62 26 L50 6 L36 24 Z', h); });
add('anvil', 'Spare anvil', 19, 150, 92, 'metal', '#56596b', (p, h) => { p.d('M-74 -40 L44 -42 Q66 -40 74 -28 Q44 -22 36 -8 L22 -4 L26 22 L48 30 L48 44 L-46 44 L-46 30 L-22 22 L-20 -4 L-44 -10 Q-62 -18 -74 -40 Z', h); p.line('M-58 -32 L40 -34', light(h, 0.45), 5); p.text('19', -1, 9, 20, light(h, 0.5)); });
add('saw', 'Cabinet saw', 4.6, 176, 74, 'metal', STEEL, (p, h) => { let t = 'M-44 -22 L84 -8 L84 12'; for (let x = 84; x > -40; x -= 12) t += ` L${x - 6} 29 L${x - 12} 15`; p.d(t + ' L-44 30 Z', h); p.line('M-28 -12 L70 -1', '#eef4ff', 4); p.d('M-86 -14 Q-84 -36 -56 -34 L-38 -28 L-38 34 L-60 36 Q-86 32 -80 14 Q-74 0 -86 -14 Z', '#b04a3a'); p.oval(-60, 2, 9, 16, INK, 0, 0.2); });
add('shears', 'Hedge shears', 2.7, 160, 72, 'metal', '#d06a3a', (p, h) => { p.line('M-4 0 L-70 -26 M-4 0 L-70 24', h, 14, 4); p.d('M-10 -8 L76 -24 L80 -14 L0 10 Z', STEEL); p.d('M-10 8 L76 24 L80 14 L0 -10 Z', light(STEEL, 0.3)); p.oval(0, 0, 8, 8, BRASS); });
add('pan', 'Iron pan', 4.8, 184, 56, 'bell', '#4b4a5c', (p, h) => { p.line('M44 -12 L84 -20', h, 15, 4); p.d('M-88 -22 L48 -22 Q46 22 22 26 L-62 26 Q-86 22 -88 -22 Z', h); p.oval(-20, -21, 68, 8, dark(h, 0.35)); p.line('M-72 -4 Q-68 14 -56 17', light(h, 0.5), 6); p.oval(78, -19, 3.5, 3.5, INK, 0); });
add('ladle', 'Golden ladle', 1.4, 150, 52, 'metal', '#e8b64a', (p, h) => { p.line('M-26 -4 L58 -14 Q72 -16 70 -2', h, 10, 4); p.d('M-72 -14 L-18 -14 Q-16 22 -45 23 Q-74 22 -72 -14 Z', h); p.oval(-45, -14, 27, 6, dark(h, 0.35), 3); p.line('M-60 0 Q-58 12 -50 14', light(h, 0.7), 5); });
add('stapler', 'Stapler', 0.9, 116, 50, 'metal', '#c44d58', (p, h) => { p.box(-56, 12, 112, 12, 5, '#4a4458'); p.d('M-52 4 Q-54 -22 -30 -22 L40 -14 Q58 -12 56 6 L50 12 L-44 12 Z', h); p.line('M-36 -12 L34 -5', light(h, 0.5), 5); });
add('cup', 'Long-service clock', 1.9, 98, 108, 'bell', '#c99543', (p, h, o) => { const a = (o.t || 0) * 0.05; p.line('M-18 -42 Q0 -60 18 -42', h, 7, 3); p.box(-44, -42, 88, 86, 8, h); p.box(-50, 38, 100, 14, 5, dark(h, 0.3)); p.oval(0, -4, 30, 30, CREAM); p.line(`M${(Math.sin(a) * 20).toFixed(2)} ${(-4 - Math.cos(a) * 20).toFixed(2)} L0 -4 L-13 4`, INK, 4); p.line('M-36 -30 L-36 26', light(h, 0.55), 5); });
add('typewriter', 'Typewriter', 6.1, 162, 104, 'hollow', '#3f6a70', (p, h) => { p.box(-34, -54, 68, 36, 3, PAPER); p.line('M-22 -42 L20 -42 M-22 -34 L8 -34', '#a89c86', 3); p.box(-72, -30, 144, 18, 9, '#37324a'); p.d('M-62 -14 L62 -14 L78 46 L-78 46 Z', h); for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) p.oval(-48 + i * 16 - r * 3 + r * i, 4 + r * 14, 5.5, 5, CREAM, 2); p.oval(78, -21, 7, 10, BRASS, 3); });
add('lantern', 'Lantern', 1.5, 78, 126, 'glass', '#58798a', (p, h) => { p.line('M-22 -40 Q0 -74 22 -40', STEEL, 5, 2.5); p.d('M-20 -42 L20 -42 L30 -28 L-30 -28 Z', h); p.box(-25, -28, 50, 62, 10, '#ffe39a'); p.d('M0 -14 Q14 4 8 16 Q0 24 -8 16 Q-14 4 0 -14 Z', '#f08a3a', 2); p.line('M-16 -20 L-16 24', '#fffbe6', 4); p.box(-35, 34, 70, 26, 6, h); });
add('key', 'Front door key', 0.1, 86, 40, 'metal', BRASS, (p, h) => { p.line('M0 0 L38 0 M26 0 L26 13 M37 0 L37 15', h, 8, 3.5); p.oval(-20, 0, 18, 18, h); p.oval(-20, 0, 8, 8, INK, 0); });
add('helmet', 'Explorer’s helmet', 0.8, 134, 74, 'hollow', '#d8c090', (p, h) => { p.d('M-44 14 Q-46 -36 0 -37 Q46 -36 44 14 Z', h); p.d('M-66 22 Q-40 6 0 8 Q40 6 66 22 Q60 34 0 28 Q-60 34 -66 22 Z', light(h, 0.2)); p.line('M-43 8 Q0 -4 43 8', '#8a5a3a', 8); p.line('M0 -36 L0 -4', dark(h, 0.25), 3); });

// ---------- glass and china ----------
add('teapot', 'Teapot', 1.7, 138, 96, 'glass', '#4f86a8', (p, h) => { p.line('M40 -14 Q68 -22 64 6 Q58 26 36 24', h, 9, 3.5); p.d('M-38 2 L-62 -26 L-52 -32 L-28 -12 Z', h); p.oval(0, 8, 46, 36, h); p.d('M-28 -20 Q0 -42 28 -20 Q0 -12 -28 -20 Z', light(h, 0.25)); p.oval(0, -36, 7, 7, CREAM); for (const [x, y] of [[-16, 8], [4, 14], [22, 4]]) p.oval(x, y, 5, 5, CREAM, 0); p.line('M-34 0 Q-32 24 -16 33', light(h, 0.5), 5); });
add('mug', 'Mug', 0.4, 80, 72, 'glass', '#e6e0cc', (p, h, o) => { p.line('M26 -14 Q44 -14 42 4 Q40 18 24 18', h, 9, 3.5); p.box(-36, -32, 62, 66, 8, h); p.oval(-5, -31, 30, 6, dark(h, 0.5), 3); p.text(o.word || 'OK', -5, 6, 17, RED); });
add('crystal', 'Crystal ball', 4.2, 104, 118, 'glass', '#8fb8dc', (p, h, o) => { p.d('M-38 56 Q-32 34 0 34 Q32 34 38 56 Z', '#7a4a90'); p.oval(0, -6, 46, 46, h); p.oval(6, 2, 32, 30, light(h, 0.35), 0); const s = Math.sin((o.t || 0) * 1.5) * 4; p.at(s, 0, 0, () => p.oval(-8, 8, 13, 7, '#ffffff', 0).oval(4, 4, 15, 10, '#ffffff', 0).oval(16, 9, 11, 6, '#ffffff', 0)); p.line('M-30 -14 Q-26 -34 -8 -40', '#ffffff', 7); });
add('mirror', 'Dressing-room mirror', 2.2, 104, 132, 'glass', '#cf8a9c', (p, h) => { p.line('M0 30 L0 58 M-28 60 L28 60', h, 11, 4); p.oval(0, -14, 47, 50, h); p.oval(0, -14, 36, 39, '#bfe0e6'); p.line('M-18 -6 L6 -36 M-6 6 L20 -26', '#f6ffff', 6); });
add('bottle', 'Bottle with a note in', 0.7, 148, 50, 'glass', '#5f9f82', (p, h, o) => { p.d('M-72 -10 Q-72 -24 -56 -24 L16 -24 Q34 -24 40 -10 L66 -10 L66 10 L40 10 Q34 24 16 24 L-56 24 Q-72 24 -72 10 Z', h); if (!o.open) { p.at(-20, 2, 0.1, () => p.box(-26, -8, 52, 17, 6, PAPER, 3)); } p.box(64, -9, 10, 18, 3, WOOD); p.line('M-56 -14 L10 -14', light(h, 0.65), 5); }, { opens: 'cork' });
add('hotwater', 'Hot water bottle', 1.5, 104, 124, 'rubber', '#c95f6c', (p, h) => { p.box(-12, -60, 24, 26, 5, dark(h, 0.2)); p.d('M-26 -40 L26 -40 Q50 -34 49 -8 L49 36 Q48 58 26 58 L-26 58 Q-48 58 -49 36 L-49 -8 Q-50 -34 -26 -40 Z', h); for (const x of [-28, -14, 0, 14, 28]) p.line(`M${x} -22 L${x} 40`, light(h, 0.28), 4); });
add('pills', 'Indigestion tablets', 0.2, 50, 74, 'hollow', '#f2ecd8', (p, h) => { p.box(-20, -36, 40, 18, 4, '#4f86a8'); p.box(-23, -20, 46, 56, 8, h); p.box(-23, -6, 46, 26, 0, '#9cc8a0', 3); p.text('URP', 0, 8, 15, INK); });
add('honey', 'Honey', 1.2, 74, 84, 'glass', '#e9a02f', (p, h) => { p.box(-34, -24, 68, 64, 12, h); p.box(-30, -40, 60, 18, 4, RED); p.box(-22, -6, 44, 28, 3, PAPER, 3); p.text('NO. 40', 0, 8, 11); p.line('M-26 -12 L-26 24', light(h, 0.7), 4); });

// ---------- wood, boxes, machines ----------
add('tin', 'Biscuit tin', 0.6, 128, 76, 'hollow', '#4a6fa5', (p, h, o) => {
  p.box(-60, -18, 120, 54, 9, h); for (let i = 0; i < 4; i++) p.oval(-42 + i * 28, 12, 9, 9, i % 2 ? BRASS : '#e6cf9c', 3);
  if (o.open) { p.box(-55, -24, 110, 13, 5, '#221a36'); p.at(38, -42, 0.5, () => p.box(-62, -9, 124, 18, 7, light(h, 0.2))); } else { p.box(-64, -34, 128, 22, 8, light(h, 0.2)); p.text('ASSORTED', 0, -22, 13, CREAM); }
}, { opens: 'lid' });
add('lunchbox', 'Lunchbox', 0.5, 116, 82, 'hollow', '#e08a3c', (p, h, o) => { p.line('M-18 -30 Q0 -50 18 -30', dark(h, 0.4), 8, 3); if (o.open) p.at(-30, -40, -0.5, () => p.box(-54, -8, 108, 18, 7, light(h, 0.2))); p.box(-56, -28, 112, 66, 10, h); if (o.open) p.box(-50, -32, 100, 13, 5, '#221a36'); else p.line('M-54 -4 L54 -4', dark(h, 0.4), 5); p.box(-10, -12, 20, 15, 4, BRASS, 3); p.text('K. DOBBS', 0, 20, 14, CREAM); }, { opens: 'lid' });
add('accordion', 'Accordion', 5.4, 172, 112, 'squeeze', '#b53c46', (p, h, o) => { const q = Math.round(Math.sin((o.t || 0) * 2) * (o.held ? 5 : 0)); p.box(-46 - q, -44, 92 + q * 2, 90, 2, '#efe2c4'); for (let x = -34; x <= 34; x += 14) p.line(`M${x} -42 L${x} 44`, '#8a7a72', 5); p.box(-84 - q, -54, 42, 108, 9, h); p.box(42 + q, -54, 42, 108, 9, h); for (let i = 0; i < 6; i++) { p.box(-80 - q, -44 + i * 15, 22, 12, 2, CREAM, 2); p.oval(56 + q, -40 + i * 15, 3.5, 3.5, CREAM, 0); p.oval(70 + q, -40 + i * 15, 3.5, 3.5, CREAM, 0); } });
add('photo', 'Framed photograph', 1.1, 100, 116, 'wood', '#8a5a3a', (p, h) => { p.box(-48, -56, 96, 112, 4, h); p.box(-34, -42, 68, 84, 2, '#c9bda0', 3); p.d('M-30 40 Q-28 8 -12 8 Q0 10 0 40 Z', '#6a5a50', 3); p.d('M30 40 Q28 8 12 8 Q0 10 0 40 Z', '#54485a', 3); p.oval(-13, -8, 12, 14, '#8a7660', 3); p.oval(13, -8, 12, 14, '#8a7660', 3); p.line('M-26 -34 L-10 -34', '#f4ead0', 4); });
add('brush', 'Hairbrush', 0.3, 124, 44, 'wood', '#7a4a5e', (p, h) => { for (let x = -48; x <= 4; x += 8) p.line(`M${x} 2 L${x} 18`, CREAM, 3, 1); p.line('M8 -6 L54 -2', h, 13, 4); p.oval(-22, -5, 36, 12, h); p.line('M-44 -8 Q-22 -14 0 -8', light(h, 0.45), 4); });
add('dominoes', 'Dominoes', 1.4, 112, 54, 'wood', '#33304a', (p, h) => { for (const [x, y, a] of [[-26, 8, 0], [26, 9, 0], [0, -13, 0.06]]) p.at(x, y, a, () => { p.box(-26, -13, 52, 26, 5, h); p.line('M0 -10 L0 10', CREAM, 2.5); for (const [u, v] of [[-17, -5], [-9, 5], [10, 0], [17, -5]]) p.oval(u, v, 2.8, 2.8, CREAM, 0); }); });
add('stool', 'Folding stool', 4.4, 142, 104, 'wood', WOOD, (p, h) => { p.line('M-46 46 L40 -36 M46 46 L-40 -36', h, 13, 4); p.line('M-28 30 L28 30', h, 8, 3); p.d('M-66 -46 Q0 -26 66 -46 L62 -30 Q0 -8 -62 -30 Z', '#4f7c8c'); p.oval(0, 4, 5, 5, BRASS, 3); });
add('radio', 'Wireless', 2, 126, 84, 'wood', '#9a5f3a', (p, h) => { p.line('M34 -34 L54 -46', STEEL, 5, 2); p.box(-60, -36, 120, 76, 13, h); p.oval(-24, 2, 25, 25, '#e2c58c'); for (const x of [-38, -28, -18, -8]) p.line(`M${x} -12 L${x} 16`, dark(h, 0.3), 4); p.box(10, -22, 40, 18, 3, '#ffe39a', 3); p.line('M34 -20 L34 -6', RED, 3); p.oval(20, 18, 8, 8, CREAM, 3); p.oval(42, 18, 8, 8, CREAM, 3); });
add('hive', 'Beehive', 4.9, 132, 126, 'hollow', '#e4bd62', (p, h, o) => { for (const [y, w] of [[-52, 28], [-32, 46], [-10, 58], [14, 64], [38, 60]]) p.box(-w, y - 9, w * 2, 26, 12, h); p.oval(0, 42, 15, 12, INK, 0); const t = o.t || 0; for (let i = 0; i < 3; i++) { const a = t * (1.7 + i * 0.4) + i * 2; p.at(Math.cos(a) * 74, Math.sin(a * 1.3) * 46, 0, () => { p.oval(2, -5, 5, 4, '#eaf4ff', 1.5); p.oval(0, 0, 7, 5, '#f4c030', 2); }); } }, { noise: 'hum' });
add('smoker', 'Bee smoker', 1.1, 104, 96, 'metal', STEEL, (p, h) => { p.d('M4 -20 L44 -22 L44 36 L4 34 Z', '#a8683c'); p.d('M-38 -16 L6 -16 L8 44 L-40 44 Z', h); p.d('M-38 -16 Q-36 -40 -50 -46 L-40 -52 Q-6 -44 6 -16 Z', light(h, 0.2)); p.line('M-28 -4 L-29 34', '#eef4ff', 4); });
add('umbrella', 'Umbrella', 0.8, 170, 46, 'cloth', '#3f4f86', (p, h) => { p.line('M44 0 L66 0 Q82 2 80 18', WOOD, 9, 3.5); p.d('M-82 0 L-60 -5 L40 -20 Q54 0 40 20 L-60 5 Z', h); p.line('M-56 0 L40 -6 M-56 2 L40 8', light(h, 0.3), 4); p.box(8, -19, 10, 38, 3, RED, 3); });
add('telephone', 'Telephone', 1.7, 126, 92, 'hollow', '#a83a48', (p, h) => { p.d('M-38 -14 L38 -14 Q46 26 56 32 L56 44 L-56 44 L-56 32 Q-46 26 -38 -14 Z', h); p.oval(0, 14, 22, 20, CREAM); p.oval(0, 14, 7, 7, h, 3); for (let i = 0; i < 8; i++) p.oval(Math.cos(i * 0.7) * 14, 14 + Math.sin(i * 0.7) * 13, 2.6, 2.6, INK, 0); p.d('M-60 -16 Q-62 -44 0 -44 Q62 -44 60 -16 L34 -14 Q34 -26 0 -26 Q-34 -26 -34 -14 Z', dark(h, 0.12)); });
add('plant', 'Desk plant', 2.6, 96, 128, 'hollow', '#5d9a58', (p, h) => { for (const [a, l] of [[-0.9, 0.85], [0.9, 0.85], [-0.45, 1.05], [0.5, 1.05], [0, 1.15]]) p.at(0, 12, a, () => { p.d('M0 0 Q-17 -34 0 -62 Q17 -34 0 0 Z', h); p.line('M0 -6 L0 -46', light(h, 0.35), 3); }, l); p.d('M-30 14 L30 14 L22 60 L-22 60 Z', '#c8704a'); p.box(-35, 6, 70, 16, 5, '#d98558'); });
add('gnome', 'Garden gnome', 3.9, 84, 136, 'glass', '#4a7fb0', (p, h) => { p.box(-34, 54, 68, 13, 5, '#6a9a58'); p.d('M-30 56 Q-34 6 0 4 Q34 6 30 56 Z', h); p.line('M-28 34 L28 34', '#4a3040', 8); p.box(-7, 28, 14, 12, 2, BRASS, 3); p.oval(0, -8, 23, 21, '#eebb98'); p.d('M-23 -6 Q-20 34 0 36 Q20 34 23 -6 Q10 6 0 4 Q-10 6 -23 -6 Z', '#f6f0e4'); p.d('M-27 -14 Q-10 -26 4 -68 Q24 -34 27 -14 Q0 -22 -27 -14 Z', RED); p.oval(0, -3, 6, 5, '#e89a80', 3); p.oval(-9, -10, 2.6, 3, INK, 0); p.oval(9, -10, 2.6, 3, INK, 0); });
add('cheese', 'Cheese', 2.7, 124, 78, 'rubber', '#efc14e', (p, h, o) => { p.d('M-60 -4 L44 -36 Q62 -24 60 -4 L60 36 L-60 36 Z', h); p.line('M-58 -3 L59 -3', dark(h, 0.3), 4); for (const [x, y, r] of [[-30, 16, 9], [4, 22, 6], [32, 12, 10]]) p.oval(x, y, r, r * 0.85, dark(h, 0.22), 3); p.at(Math.sin((o.t || 0) * 2) * 3, 0, 0, () => p.line('M-20 -34 Q-28 -44 -18 -54 M-4 -38 Q4 -48 -4 -58', '#9bbf6a', 4)); });
add('pepper', 'Pepper mill', 0.9, 50, 148, 'wood', '#74422e', (p, h) => { p.d('M-18 72 L18 72 Q22 52 12 30 Q8 6 14 -24 L-14 -24 Q-8 6 -12 30 Q-22 52 -18 72 Z', h); p.oval(0, -42, 19, 18, h); p.oval(0, -65, 7, 7, BRASS); p.line('M-7 40 Q-4 10 -7 -14', light(h, 0.45), 5); });

// ---------- paper ----------
add('book', 'Library book', 1.8, 118, 46, 'paper', '#8a4a5c', (p, h) => { p.box(-54, -17, 106, 34, 3, PAPER); p.line('M-46 -6 L50 -6 M-46 4 L50 4', '#cdbf9c', 3); p.d('M58 -22 L-50 -22 Q-60 -18 -60 0 Q-60 18 -50 22 L58 22 L58 14 L-44 14 Q-50 8 -50 0 Q-50 -8 -44 -14 L58 -14 Z', h); p.box(-16, 15, 30, 6, 1, BRASS, 0); });
add('binder', 'Binder of correspondence', 7.4, 148, 106, 'paper', '#44527c', (p, h) => { p.box(-66, -46, 134, 92, 3, PAPER); for (let y = -38; y <= 40; y += 9) p.line(`M-50 ${y} L66 ${y}`, '#cdbf9c', 3); p.d('M72 -52 L-60 -52 L-74 -44 L-74 44 L-60 52 L72 52 L72 42 L-52 42 L-52 -42 L72 -42 Z', h); p.box(-22, -22, 66, 42, 2, CREAM, 3); p.text('RE: RE:', 11, -9, 14); p.text('RE: RE:', 11, 8, 14); });
add('ticket', 'Parking ticket', 0.1, 92, 56, 'paper', '#f6e27a', (p, h) => { p.d('M-44 -26 L44 -26 L44 26 L34 21 L24 26 L14 21 L4 26 L-6 21 L-16 26 L-26 21 L-36 26 L-44 21 Z', h); p.box(-44, -26, 88, 15, 0, INK, 0); p.text('PENALTY', 0, -18, 12, h); p.line('M-34 -2 L30 -2 M-34 8 L12 8', '#8a7a40', 3); });
add('cards', 'Pack of cards', 0.1, 70, 78, 'paper', CREAM, (p, h) => { for (const a of [-0.22, 0, 0.22]) p.at(0, 8, a, () => p.box(-22, -42, 44, 64, 6, h)); p.at(0, 8, 0.22, () => { p.text('3', -11, -28, 15, RED); p.text('♥', 0, -8, 24, RED); }); });
add('map', 'Hand-drawn map', 0.3, 122, 62, 'paper', '#e8d3a0', (p, h) => { p.d('M-58 -24 L-20 -30 L20 -22 L58 -28 L58 24 L20 30 L-20 22 L-58 28 Z', h); p.line('M-20 -30 L-20 22 M20 -22 L20 30', dark(h, 0.25), 3); p.line('M-46 12 Q-30 -12 -8 2 Q8 14 24 -4', '#5a86a8', 4); p.line('M34 -12 L46 2 M46 -12 L34 2', RED, 5); });
add('list', 'A list of names', 12.6, 96, 126, 'paper', PAPER, (p, h) => { p.d('M-42 -58 L30 -58 L44 -44 L44 58 L-42 58 Z', h); p.d('M30 -58 L30 -44 L44 -44 Z', dark(h, 0.15), 3); for (let y = -38; y < 40; y += 11) p.line(`M-32 ${y} Q${-10 + Math.abs(y * 7) % 13} ${y - 5} ${14 + Math.abs(y * 5) % 17} ${y}`, '#4a5a90', 3.5); p.line('M-32 48 L32 48', '#b5a888', 2); });
add('cassette', 'Answering-machine tape', 11.4, 102, 68, 'hollow', '#4a4560', (p, h) => { p.box(-49, -32, 98, 64, 8, h); p.box(-40, -24, 80, 34, 4, PAPER, 3); p.line('M-32 -17 L30 -17', '#c05a50', 4); p.box(-28, -10, 56, 18, 8, '#2b2440', 3); p.oval(-16, -1, 6, 6, CREAM, 2); p.oval(16, -1, 6, 6, CREAM, 2); p.d('M-26 32 L-20 18 L20 18 L26 32 Z', dark(h, 0.3), 3); });
add('letter', 'Small letter', 0.04, 76, 52, 'paper', '#fbf3dc', (p, h) => {
  p.box(-36, -24, 72, 48, 5, h);
  p.line('M-34 22 L-8 2 M34 22 L8 2', '#d6c49e', 3);
  p.d('M-35 -23 L0 7 L35 -23 Z', light(h, 0.35), 3);
  p.oval(0, 6, 8.5, 8.5, '#d9954a', 2.5);
  p.oval(-2, 4, 2.5, 2.5, '#ffe7a8', 0);
});

// ---------- alive, or nearly ----------
add('rabbit', 'Rabbit', 1.8, 96, 112, 'cloth', '#f4efe4', (p, h, o) => { const t = o.t || 0, ear = Math.sin(t * 3) * 0.06, lid = t % 3 < 0.12 ? 0.6 : 4.4; for (const s of [-1, 1]) p.at(s * 10 + 6, -30, s * 0.18 + ear, () => { p.oval(0, -12, 9, 26, h); p.oval(0, -10, 4, 17, '#f0b0b0', 0); }); p.oval(-44, 24, 11, 11, '#ffffff'); p.oval(-4, 28, 42, 27, h); p.oval(8, -6, 27, 24, h); p.oval(1, -10, 3.4, lid, INK, 0); p.oval(19, -10, 3.4, lid, INK, 0); p.oval(11, 0, 4, 3, '#e08a8a', 2); p.oval(18, 50, 14, 6, h, 3); p.oval(-16, 50, 16, 6, h, 3); }, { lively: 'hop' });
add('fish', 'A fish', 2.1, 142, 62, 'wet', '#7aa4b4', (p, h) => { p.d('M40 0 L68 -26 L62 0 L68 26 Z', dark(h, 0.15)); p.d('M-10 -24 Q8 -40 26 -20 Z', dark(h, 0.2)); p.d('M-68 4 Q-34 -32 10 -24 Q38 -18 48 0 Q38 20 10 25 Q-34 32 -68 4 Z', h); p.oval(-44, -4, 8, 8, '#ffffff', 3); p.oval(-45, -4, 3.5, 3.5, INK, 0); p.line('M-28 -14 Q-20 2 -28 17', dark(h, 0.3), 4); for (const x of [-8, 8, 24]) p.line(`M${x} -8 Q${x + 7} 0 ${x} 9`, light(h, 0.4), 3); }, { lively: 'flop' });
add('ball', 'Tennis ball', 0.1, 66, 66, 'bouncy', '#cfe04a', (p, h) => { p.oval(0, 0, 32, 32, h); p.line('M-22 -22 Q-2 0 -22 22 M22 -22 Q2 0 22 22', '#fbfbe8', 5); }, { hull: ball(32), bounce: 0.72 });
add('rock', 'A rock', 3.1, 98, 74, 'stone', '#8b8794', (p, h) => { p.d('M-46 18 L-38 -18 L-10 -35 L26 -30 L46 -4 L40 30 L-4 35 L-38 32 Z', h); p.d('M-38 -18 L-10 -35 L26 -30 L10 -12 L-20 -8 Z', light(h, 0.3), 0); p.oval(14, 8, 3, 3, dark(h, 0.3), 0); p.oval(-18, 16, 4, 3, dark(h, 0.3), 0); p.line('M10 -12 L26 -30 M10 -12 L-20 -8 L-38 -18 M10 -12 L18 32', dark(h, 0.3), 3); }, { hull: [[-46, 18], [-38, -18], [-10, -35], [26, -30], [46, -4], [40, 30], [-4, 35], [-38, 32]] });
add('bone', 'Dinosaur bone', 5.5, 176, 66, 'stone', '#e4d6b4', (p, h) => { p.d('M-62 -10 Q-60 -32 -78 -30 Q-94 -22 -84 -4 Q-94 16 -78 27 Q-62 30 -56 12 L54 13 Q62 32 78 28 Q94 18 84 0 Q94 -20 76 -29 Q60 -30 56 -10 Z', h); p.line('M-44 -2 L30 -3', dark(h, 0.18), 4); p.text('JAW?', 34, 4, 13, dark(h, 0.5)); });
add('pearls', 'Pearls', 0.4, 88, 54, 'glass', '#f4ecdf', (p, h) => { for (let i = 0; i < 15; i++) { const a = i * 0.419; p.oval(Math.cos(a) * 34, Math.sin(a) * 17 + Math.sin(a * 2) * 3, 8, 8, h, 3); } });
add('tophat', 'Top hat', 0.6, 126, 98, 'hollow', '#3a3350', (p, h, o) => { p.box(-38, -46, 76, 82, 5, h); p.line('M-36 20 L36 20', RED, 11); p.line('M-26 -36 L-26 8', light(h, 0.35), 6); p.oval(0, 38, 61, 10, h); if (o.open) p.oval(0, -45, 36, 6, '#120c20', 3); }, { opens: 'shake' });
add('wand', 'Wand', 0.2, 128, 22, 'wood', '#2e2840', (p, h) => { p.box(-62, -7, 124, 14, 5, h); p.box(-62, -7, 24, 14, 5, CREAM); p.box(38, -7, 24, 14, 5, CREAM); });
add('button', 'Coat button', 0.1, 56, 56, 'wood', '#5a8a9a', (p, h) => { p.oval(0, 0, 27, 27, h); p.oval(0, 0, 18, 18, light(h, 0.2), 3); for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) p.oval(x, y, 3, 3, INK, 0); }, { hull: ball(27) });
add('musicbox', 'Music box', 0.9, 104, 74, 'wood', '#a05a78', (p, h) => { p.line('M50 8 L62 8 L62 -8', BRASS, 6, 2.5); p.box(-50, -12, 100, 48, 6, h); p.d('M-50 -12 L-42 -36 L42 -36 L50 -12 Z', light(h, 0.2)); p.text('♪', 0, 12, 30, CREAM); });

// ---------- forbidden ----------
add('grudge', 'Grudge', 0.9, 84, 62, 'hot', '#e8dfc8', (p, h, o) => { const g = 0.5 + Math.sin((o.t || 0) * 5) * 0.3; p.d('M-38 14 L-36 -16 L-12 -29 L18 -27 L38 -10 L37 18 L12 29 L-20 27 Z', h); p.d('M-10 -6 L8 -12 L18 4 L4 14 L-12 8 Z', mix('#d8382a', '#ffb03a', g), 3); p.line('M-30 -6 L-16 -12 M-32 4 L-18 0 M-28 14 L-10 18 M14 -18 L28 -10 M22 8 L32 4 M16 18 L28 14', '#8a8272', 2.5); p.line('M-36 -2 Q0 8 38 2 M-2 -28 Q-6 0 -2 28', '#7a5a3a', 3); }, { ban: 'grudge' });
add('argument', 'Unfinished argument', 1.3, 92, 72, 'rattle', '#7a7f98', (p, h, o) => { const j = (o.t || 0) % 2.2 < 0.35 ? Math.sin((o.t || 0) * 50) * 2.5 : 0; p.at(j, 0, j * 0.02, () => { p.box(-42, -30, 84, 62, 7, h); p.line('M-40 -14 L40 -14', dark(h, 0.4), 4); p.line('M-42 0 L42 24 M-42 24 L42 0', '#d8c39a', 3); p.d('M-22 -4 L-6 -4 L-10 8 L0 8 L-20 26 L-16 12 L-26 12 Z', '#ffd24a', 3); p.text('!?', 20, 11, 24, CREAM); }); }, { ban: 'argument' });
add('secret', 'Somebody else’s secret', 0.3, 88, 58, 'paper', '#d9b8dc', (p, h) => { p.box(-42, -27, 84, 54, 4, h); p.line('M-41 -25 L0 8 L41 -25', dark(h, 0.45), 4); p.oval(0, 7, 11, 11, '#a8323c'); p.text('sh', 0, 7, 12, CREAM, { italic: true }); }, { ban: 'secret' });

for (const k of Object.values(K)) if (!k.hull) { const x = k.w / 2, y = k.h / 2, r = Math.min(x, y) * 0.3; k.hull = [[-x + r, -y], [x - r, -y], [x, -y + r], [x, y - r], [x - r, y], [-x + r, y], [-x, y - r], [-x, -y + r]]; }
export const KINDS = K;
// What an officer may pack for a stranger.
export const SHELF = ['key', 'mug', 'teapot', 'umbrella', 'radio', 'button', 'photo', 'musicbox', 'lantern', 'book', 'mittens', 'plant'];
