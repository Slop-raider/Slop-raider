// The travellers: head and shoulders from the front, and small and whole from behind.
import { light, dark, mix, INK, clamp } from './ink.mjs';
export const CALM = { gx: 0, gy: 0, brow: 0, mouth: 'flat', talk: 0, sweat: 0, lid: 0 };

function hairBack(p, l) {
  const c = l.tint;
  if (l.hair === 'long') p.d('M-66 -20 Q-74 -84 0 -84 Q74 -84 66 -20 Q78 40 70 92 L-70 92 Q-78 40 -66 -20 Z', dark(c, 0.15));
  if (l.hair === 'bob') p.d('M-68 -14 Q-76 -88 0 -88 Q76 -88 68 -14 Q78 34 62 52 L-62 52 Q-78 34 -68 -14 Z', dark(c, 0.15));
  if (l.hair === 'bun') p.oval(0, -84, 30, 26, c);
  if (l.hair === 'pile') { p.oval(0, -100, 42, 34, c); p.oval(-36, -76, 32, 30, c); p.oval(36, -76, 32, 30, c); p.oval(6, -128, 24, 20, light(c, 0.12)); }
  if (l.hair === 'curls') for (const [x, y, r] of [[-54, -38, 27], [54, -38, 27], [-60, -4, 22], [60, -4, 22], [-32, -68, 27], [32, -68, 27], [0, -78, 28]]) p.oval(x, y, r, r, c);
}
function hairFront(p, l) {
  const c = l.tint;
  if (l.hair === 'bun') p.d('M-60 -14 Q-62 -72 0 -74 Q62 -72 60 -14 Q46 -46 2 -52 Q-44 -46 -60 -14 Z', c);
  if (l.hair === 'bob') p.d('M-64 -6 Q-70 -82 0 -82 Q70 -82 64 -6 Q56 -36 48 -42 Q0 -28 -40 -48 Q-58 -36 -64 -6 Z', c);
  if (l.hair === 'long') p.d('M-62 0 Q-70 -80 0 -80 Q70 -80 62 0 Q56 -40 6 -58 Q-52 -42 -62 0 Z', c);
  if (l.hair === 'side') p.d('M-60 -16 Q-66 -70 -14 -76 Q54 -82 62 -18 Q50 -26 50 -42 Q6 -40 -28 -58 Q-50 -42 -60 -16 Z', c);
  if (l.hair === 'slick') p.d('M-60 -12 Q-62 -76 0 -76 Q62 -76 60 -12 Q52 -44 0 -58 Q-52 -44 -60 -12 Z', c);
  if (l.hair === 'short') p.d('M-60 -16 Q-66 -76 0 -78 Q66 -76 60 -16 Q56 -40 40 -46 L-40 -46 Q-56 -40 -60 -16 Z', c);
  if (l.hair === 'curls') for (const [x, y, r] of [[-40, -52, 20], [-14, -60, 20], [14, -60, 20], [40, -52, 20]]) p.oval(x, y, r, r, c);
  if (l.hair === 'pile') p.d('M-60 -12 Q-58 -66 0 -70 Q58 -66 60 -12 Q40 -40 22 -46 Q-6 -20 -40 -44 Q-54 -30 -60 -12 Z', c);
  if (l.hair === 'bald' || l.hair === 'tufts') for (const s of [-1, 1]) { p.oval(s * 60, -6, 12, 18, c, 4, s * 0.2); if (l.hair === 'tufts') p.oval(s * 66, -22, 11, 14, c, 4, s * 0.5); }
}
function hat(p, l) {
  const h = l.hat;
  if (h === 'top') { p.box(-46, -160, 92, 100, 6, '#33294a'); p.line('M-44 -72 L44 -72', '#c8453b', 14); p.line('M-32 -148 L-32 -90', '#6a5a8c', 6); p.oval(0, -58, 78, 12, '#33294a'); }
  if (h === 'captain') { p.d('M-62 -50 Q-80 -98 0 -104 Q80 -98 62 -50 Z', '#f4efe4'); p.d('M-62 -62 L62 -62 L62 -42 L-62 -42 Z', '#2f3a5c'); p.d('M-52 -44 Q0 -20 52 -44 Q0 -32 -52 -44 Z', INK); p.oval(0, -66, 12, 12, '#d9a441'); }
  if (h === 'straw') { p.d('M-44 -52 Q-46 -108 0 -108 Q46 -108 44 -52 Z', '#e8cf86'); p.line('M-43 -62 L43 -62', '#8a5a3a', 11); p.oval(0, -52, 92, 15, '#f0dc9c'); }
  if (h === 'pith') { p.d('M-56 -46 Q-60 -112 0 -112 Q60 -112 56 -46 Z', '#dcc594'); p.line('M-56 -56 Q0 -72 56 -56', '#8a5a3a', 10); p.d('M-82 -38 Q-50 -62 0 -60 Q50 -62 82 -38 Q40 -44 0 -44 Q-40 -44 -82 -38 Z', '#ead6ab'); }
  if (h === 'chef') { p.oval(-36, -112, 32, 30, '#fbf7ec'); p.oval(36, -112, 32, 30, '#fbf7ec'); p.oval(0, -126, 38, 34, '#fbf7ec'); p.d('M-50 -56 L-54 -104 L54 -104 L50 -56 Z', '#fbf7ec'); p.line('M-22 -62 L-24 -90 M6 -62 L6 -92 M30 -62 L32 -90', '#d8d0c0', 4); }
  if (h === 'flat') { p.d('M-64 -44 Q-70 -92 2 -92 Q66 -90 64 -52 Q0 -66 -64 -44 Z', '#7a6a5c'); p.d('M-66 -42 Q-40 -66 30 -60 Q-10 -46 -66 -42 Z', '#5c4e46'); }
}
export function bust(p, l, m = CALM, t = 0) {
  const w = l.wide ? 1.22 : l.long ? 0.94 : 1, { c } = p, skin = l.skin, breathe = Math.sin(t * 1.7) * 2;
  hairBack(p, l);
  // shoulders
  p.at(0, breathe, 0, () => {
    p.box(-20, 40, 40, 60, 10, dark(skin, 0.12));
    p.d(`M${-118 * w} 290 Q${-126 * w} 110 ${-50 * w} 92 Q0 112 ${50 * w} 92 Q${126 * w} 110 ${118 * w} 290 Z`, l.top);
    p.line(`M${-84 * w} 290 Q${-86 * w} 190 ${-78 * w} 160 M${84 * w} 290 Q${86 * w} 190 ${78 * w} 160`, dark(l.top, 0.35), 4);
    if (l.tie) { p.d('M-24 92 L0 112 L24 92 L16 82 L-16 82 Z', '#f6f1e4'); p.d('M-9 106 L9 106 L14 190 L0 206 L-14 190 Z', l.tie); } else if (l.bow) { p.d('M-26 92 L0 122 L26 92 L22 290 L-22 290 Z', '#f6f1e4'); p.d('M0 104 L-28 90 L-28 120 Z', l.bow); p.d('M0 104 L28 90 L28 120 Z', l.bow); p.oval(0, 104, 7, 7, l.bow); } else if (l.scarf) { p.d('M-54 86 Q0 126 54 86 Q50 118 0 132 Q-50 118 -54 86 Z', l.scarf); p.d('M14 116 L38 176 L12 184 L0 128 Z', l.scarf); } else { p.d('M-32 90 Q0 128 32 90 Q0 108 -32 90 Z', light(l.top, 0.3)); for (const y of [146, 182, 218]) p.oval(0, y, 5, 5, light(l.top, 0.5), 3); }
    if (l.pearls) for (let i = 0; i < 11; i++) { const a = 0.35 + i * 0.244; p.oval(Math.cos(a) * 48, 78 + Math.sin(a) * 46, 7.5, 7.5, '#f6efe2', 3); }
    if (l.watch) { p.box(38, 140, 20, 26, 5, '#e6e9ee'); p.line('M48 140 L48 124', '#aab4c4', 5, 2); }
  });
  // head
  const long = l.long ? 1.1 : l.wide ? 0.97 : 1, hw = l.wide ? 66 : 60;
  p.oval(-hw + 1, 4, 12, 15, skin); p.oval(hw - 1, 4, 12, 15, skin);
  p.d(`M${-hw} -16 Q${-hw} ${-72 * long} 0 ${-72 * long} Q${hw} ${-72 * long} ${hw} -16 Q${hw + 4} ${40 * long} 34 ${60 * long} Q0 ${74 * long} -34 ${60 * long} Q${-hw - 4} ${40 * long} ${-hw} -16 Z`, skin);
  if (l.small || l.young) { p.oval(-38, 22, 11, 8, mix(skin, '#e0605a', 0.35), 0); p.oval(38, 22, 11, 8, mix(skin, '#e0605a', 0.35), 0); }
  if (l.old) p.line('M-50 12 Q-46 20 -38 22 M50 12 Q46 20 38 22 M-20 -50 Q0 -54 20 -50', dark(skin, 0.3), 3);
  hairFront(p, l);
  // eyes
  const blink = (t * 0.37 + (l.top.charCodeAt(2) % 7) * 0.13) % 1 > 0.965 ? 1 : 0, lid = Math.max(blink, m.lid, l.tired ? 0.25 : 0), gx = clamp(m.gx, -1, 1) * 6.5, gy = clamp(m.gy, -1, 1) * 6;
  for (const s of [-1, 1]) {
    const x = s * 23;
    if (lid > 0.9) p.line(`M${x - 11} 0 Q${x} 6 ${x + 11} 0`, INK, 4);
    else { p.oval(x, -3, 12.5, 14, '#fffdf4', 3); p.oval(x + gx, -2 + gy, 5.6, 6.4, INK, 0); p.oval(x + gx + 2, -4.5 + gy, 1.8, 1.8, '#ffffff', 0); if (lid > 0.1) { c.save(); c.beginPath(); c.ellipse(x, -3, 12.5, 14, 0, 0, Math.PI * 2); c.clip(); c.fillStyle = dark(skin, 0.12); c.fillRect(x - 14, -18, 28, 28 * lid); c.restore(); p.line(`M${x - 12} ${-17 + 28 * lid} L${x + 12} ${-17 + 28 * lid}`, INK, 3); } }
    if (l.lash) p.line(`M${x + s * 9} -12 L${x + s * 17} -19 M${x + s * 12} -6 L${x + s * 20} -10`, INK, 3.5);
    if (l.tired) p.line(`M${x - 9} 15 Q${x} 20 ${x + 9} 15`, dark(skin, 0.25), 3);
    const inner = -25 - m.brow * 7, outer = -25 + m.brow * 5;
    p.line(`M${x - s * 11} ${inner} Q${x} ${Math.min(inner, outer) - 4} ${x + s * 13} ${outer}`, l.hair === 'bald' || l.old ? dark(l.tint, 0.25) : dark(l.tint, 0.35), l.beard === 2 || l.moustache === 2 ? 8 : 5.5);
  }
  if (l.specs) { for (const s of [-1, 1]) { const x = s * 23; if (l.specs === 'round') p.oval(x, -2, 19, 19, null, 4); else if (l.specs === 'square') p.box(x - 19, -17, 38, 30, 6, null, 5); else p.d(`M${x - 18 * s} -14 L${x + 24 * s} -24 Q${x + 20 * s} 14 ${x} 14 Q${x - 18 * s} 12 ${x - 18 * s} -14 Z`, null, 5); } p.line('M-5 -4 Q0 -8 5 -4', INK, 4); }
  // nose and mouth
  p.d('M-7 4 Q-15 24 0 25 Q15 24 7 4', mix(skin, '#d8605a', 0.2), 0); p.line('M-7 6 Q-15 24 0 25 Q15 24 8 8', INK, 3.5);
  const my = 42, open = m.talk > 0 ? 3 + Math.abs(Math.sin(t * 15)) * 7 : 0, lips = l.lips || dark(skin, 0.5);
  if (l.beard) p.d(l.beard === 2 ? 'M-60 8 Q-58 92 0 98 Q58 92 60 8 Q40 30 24 30 Q0 22 -24 30 Q-40 30 -60 8 Z' : 'M-58 14 Q-52 74 0 76 Q52 74 58 14 Q40 34 24 32 Q0 26 -24 32 Q-40 34 -58 14 Z', l.tint);
  if (open) p.oval(0, my + 1, 12, open, '#6a2034', l.lips ? 5 : 3.5);
  else if (m.mouth === 'o') p.oval(0, my + 2, 7, 9, '#6a2034', 3.5);
  else if (m.mouth === 'smile') p.line(`M-17 ${my - 3} Q0 ${my + 14} 17 ${my - 3}`, l.beard ? INK : lips, 4.5);
  else if (m.mouth === 'frown') p.line(`M-14 ${my + 6} Q0 ${my - 5} 14 ${my + 6}`, l.beard ? INK : lips, 4.5);
  else if (m.mouth === 'side') p.line(`M-12 ${my + 2} Q4 ${my + 4} 15 ${my - 5}`, l.beard ? INK : lips, 4.5);
  else p.line(`M-12 ${my + 1} Q0 ${my + 4} 12 ${my + 1}`, l.beard ? INK : lips, 4.5);
  if (l.moustache) p.d(l.moustache === 2 ? 'M0 24 Q-14 22 -38 40 Q-52 44 -56 34 Q-46 62 -24 50 Q-8 46 0 36 Q8 46 24 50 Q46 62 56 34 Q52 44 38 40 Q14 22 0 24 Z' : 'M0 27 Q-16 26 -32 36 Q-42 38 -46 26 Q-40 48 -20 42 Q-6 40 0 34 Q6 40 20 42 Q40 48 46 26 Q42 38 32 36 Q16 26 0 27 Z', l.tint, 3.5);
  hat(p, l);
  if (m.sweat > 0) { const y = (t * 34) % 40; p.d(`M56 ${-42 + y} Q46 ${-26 + y} 56 ${-22 + y} Q66 ${-26 + y} 56 ${-42 + y} Z`, '#a8d8f0', 3); }
}

export function dogBust(p, m = CALM, t = 0) {
  const F = '#c98f52', D = '#8a5632', gx = clamp(m.gx, -1, 1) * 5, gy = clamp(m.gy, -1, 1) * 5, up = m.brow > 0.3 ? 1 : 0, perk = m.mouth === 'smile' ? 1 : 0;
  p.d('M-70 290 Q-84 120 -38 70 L38 70 Q84 120 70 290 Z', F); p.d('M-30 290 Q-36 150 0 108 Q36 150 30 290 Z', '#f2e2c4', 0);
  p.line('M-40 84 Q0 108 40 84', '#c8453b', 14, 3); p.oval(0, 106, 12, 12, '#d9a441');
  for (const s of [-1, 1]) p.at(s * 52, -44 - perk * 4, s * (-0.15 - perk * 0.25 + Math.sin(t * 2) * 0.02), () => p.d(`M0 -14 Q${s * 34} -10 ${s * 30} 46 Q${s * 18} 70 ${s * 4} 46 Q${s * -10} 10 0 -14 Z`, D));
  p.d('M-60 -12 Q-58 -64 0 -66 Q58 -64 60 -12 Q60 26 34 44 Q20 66 0 66 Q-20 66 -34 44 Q-60 26 -60 -12 Z', F);
  p.d('M-12 -64 Q0 -30 -8 0 Q-36 12 -34 40 Q-18 64 0 64 Q18 64 34 40 Q36 12 8 0 Q0 -30 12 -64 Z', '#f2e2c4', 0);
  for (const s of [-1, 1]) { p.oval(s * 27, -12, 11, 12.5, '#fffdf4', 3); p.oval(s * 27 + gx, -11 + gy, 7.5, 8.5, INK, 0); p.oval(s * 27 + gx + 2.5, -14 + gy, 2.4, 2.4, '#ffffff', 0); p.line(`M${s * 16} ${-32 - up * 9} Q${s * 28} ${-38} ${s * 38} ${-33 + up * 5}`, D, 6); }
  p.d('M-15 14 Q0 6 15 14 Q12 28 0 30 Q-12 28 -15 14 Z', INK); p.line(`M0 30 L0 40 M-20 38 Q-10 ${48 + perk * 6} 0 40 Q10 ${48 + perk * 6} 20 38`, INK, 4);
  if (perk || m.talk) p.d('M-8 46 Q-10 74 0 76 Q10 74 8 46 Z', '#e88a90', 3);
}
// Two heads for the price of one.
export function traveller(p, person, m, t, other = m) {
  if (person.dog) return dogBust(p, m, t);
  if (person.two) { p.at(84, 6, 0.03, () => bust(p, person.other, other, t + 1.3), 0.92); p.at(-84, 0, -0.03, () => bust(p, person.look, m, t), 0.92); return; }
  bust(p, person.look, m, t);
}

// From behind, about 150 tall, feet on the ground at 0.
export function back(p, person, t, { hand = true } = {}) {
  const one = (l, x, flip, swing) => p.at(x, 0, 0, () => {
    const s = Math.sin(t * 6 + flip) * swing, tall = l.small ? 0.74 : l.young ? 0.7 : l.long ? 1.1 : 1, w = l.wide ? 1.25 : 1;
    p.at(0, 0, Math.sin(t * 3 + flip) * 0.025, () => {
      p.line(`M-10 -40 L${-10 + s} -3 M10 -40 L${10 - s} -3`, '#4a3c50', 11, 3);
      p.d(`M${-22 * w} -108 Q0 -120 ${22 * w} -108 L${30 * w} -34 L${-30 * w} -34 Z`, l.top);
      p.line(`M${-24 * w} -100 L${-30 * w} ${-64 + s * 0.5}`, l.top, 12, 3.5); p.line(`M${24 * w} -100 L${32 * w} -62`, l.top, 12, 3.5);
      if (l.scarf) p.box(-18, -118, 36, 11, 5, l.scarf);
      if (l.hair === 'long') p.d('M-22 -132 Q-28 -92 -22 -86 L22 -86 Q28 -92 22 -132 Z', l.tint);
      if (l.hair === 'bald' || l.hair === 'tufts') { p.oval(0, -134, 22, 24, l.skin); p.d('M-22 -134 Q-20 -112 0 -111 Q20 -112 22 -134 Q0 -124 -22 -134 Z', l.tint); } else { p.oval(0, -134, l.hair === 'curls' || l.hair === 'pile' ? 28 : 23, 25, l.tint); if (l.hair === 'bun' || l.hair === 'pile') p.oval(0, -158, 12, 11, l.tint); }
      if (l.hat) p.at(0, -134, 0, () => hat(p, l), 0.37);
    }, tall);
  });
  if (person.dog) return dogBack(p, t, hand);
  if (person.two) { one(person.look, -32, 0, 8); one(person.other, 32, 1.2, 8); } else one(person.look, 0, 0, 9);
}
function dogBack(p, t) {
  const F = '#c98f52', s = Math.sin(t * 11) * 4;
  p.line(`M-15 -24 L${-15 + s} -3 M15 -24 L${15 - s} -3`, F, 10, 3); p.at(0, -56, Math.sin(t * 13) * 0.5, () => p.line('M0 0 Q6 -18 2 -30', F, 9, 3));
  p.oval(0, -42, 28, 26, F); p.oval(0, -76, 20, 18, F); p.oval(-19, -76, 8, 14, '#8a5632', 3.5, 0.3); p.oval(19, -76, 8, 14, '#8a5632', 3.5, -0.3);
}
