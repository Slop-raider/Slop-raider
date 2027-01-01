// Postcards from the other side. If things went well you see the thing in use; if not, a very nice view.
import { INK, light, dark, mix, clamp, ease, wrap, trace } from './ink.mjs';
import { KINDS } from './kinds.mjs';
import { bust, dogBust, CALM } from './faces.mjs';
import { SERIF, SANS } from './booth.mjs';
const CREAM = '#fff3d6', HAPPY = { ...CALM, mouth: 'smile', brow: 0.3 };
const W = 620, H = 330;

function hills(p, far, near, sky, sun = true) {
  const { c } = p, g = c.createLinearGradient(0, 0, 0, 240); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (sun) { p.oval(470, 84, 40, 40, '#fff2b8', 0); p.oval(470, 84, 60, 60, 'rgba(255,242,184,.35)', 0); }
  for (const [x, y, s] of [[110, 62, 1], [330, 40, 0.7]]) p.at(x, y, 0, () => { p.oval(0, 0, 44, 15, '#fffdf2', 0); p.oval(-14, -12, 20, 16, '#fffdf2', 0); p.oval(16, -9, 18, 14, '#fffdf2', 0); }, s);
  p.d(`M0 190 Q120 120 260 176 Q420 110 ${W} 180 L${W} ${H} L0 ${H} Z`, far, 3); p.d(`M0 246 Q200 190 380 232 Q520 208 ${W} 236 L${W} ${H} L0 ${H} Z`, near, 3);
}
const flowers = (p, n, y0) => { for (let i = 0; i < n; i++) { const x = (i * 97 + 30) % W, y = y0 + (i * 53) % 60; p.line(`M${x} ${y} L${x} ${y + 16}`, '#4a7a4a', 3); p.oval(x, y, 6, 6, ['#f2b6c0', '#fff3d6', '#f0c050', '#c0a0e0'][i % 4], 2.5); } };
function room(p, wall, view) { const { c } = p; c.fillStyle = wall; c.fillRect(0, 0, W, H); p.box(222, 24, 176, 150, 4, view); p.oval(350, 74, 22, 22, '#fff2b8', 0); p.d('M224 132 Q300 100 396 140 L396 172 L224 172 Z', '#8fb87a', 0); p.line('M310 26 L310 172 M224 98 L396 98', '#fff8e4', 7, 2); p.d('M206 16 L240 16 Q244 100 212 182 L200 182 Z', '#d8705c'); p.d('M414 16 L380 16 Q376 100 408 182 L420 182 Z', '#d8705c'); }
const PLACES = {
  table: (p) => room(p, '#f0cf94', '#bfe3ee'), kitchen: (p) => { room(p, '#e8b88a', '#bfe3ee'); for (const [x, k] of [[60, 'ladle'], [150, 'pan'], [540, 'ladle']]) p.at(x, 52, 1.5, () => KINDS[k].draw(p, KINDS[k].hue, {}), 0.42); },
  desk: (p) => { room(p, '#c9d6c4', '#bfe3ee'); }, window: (p) => { room(p, '#d8b8a4', '#c8dcf0'); for (let i = 0; i < 12; i++) p.oval(236 + (i * 47) % 150, 34 + (i * 31) % 130, 3.5, 3.5, '#ffffff', 0); },
  stage: (p) => { const { c } = p; c.fillStyle = '#4a2340'; c.fillRect(0, 0, W, H); const g = c.createRadialGradient(310, 150, 20, 310, 150, 270); g.addColorStop(0, 'rgba(255,226,150,.75)'); g.addColorStop(1, 'rgba(255,226,150,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); for (const s of [0, 1]) for (let i = 0; i < 3; i++) { const x = s ? W - 34 * i : 34 * i; p.d(`M${x} 0 L${x + (s ? -46 : 46)} 0 Q${x + (s ? -30 : 30)} 170 ${x + (s ? -40 : 40)} ${H} L${x} ${H} Z`, i % 2 ? '#a8323c' : '#c8453b', 3); } p.d(`M0 0 L${W} 0 L${W} 34 ${Array.from({ length: 8 }, (_, i) => `Q${W - (i + 0.5) * 77.5} 72 ${W - (i + 1) * 77.5} 34`).join(' ')} Z`, '#c8453b', 3); },
  garden: (p) => { hills(p, '#9cc48a', '#7fb06c', ['#8fd0e8', '#fdf0cc']); flowers(p, 18, 244); }, field: (p) => { hills(p, '#a8cc88', '#86b868', ['#8fd0e8', '#fdf0cc']); flowers(p, 8, 250); },
  fence: (p) => { hills(p, '#9cc48a', '#86b070', ['#9cd4e4', '#fdeec8']); }, hills: (p) => { hills(p, '#b8a0a8', '#c8a878', ['#f0c49a', '#fdf0cc']); p.d('M30 196 L120 84 L176 150 L230 104 L310 200 Z', '#9a8a9c', 3); p.d('M120 84 L96 114 L120 122 L140 108 Z', '#ffffff', 0); },
  harbour: (p) => { const { c } = p; hills(p, '#7a9cb0', '#5a8cae', ['#f4b890', '#fdeec8']); c.fillStyle = '#5a8cae'; c.fillRect(0, 190, W, 140); for (let i = 0; i < 9; i++) p.line(`M${(i * 83) % W} ${206 + (i * 29) % 90} Q${(i * 83) % W + 18} ${200 + (i * 29) % 90} ${(i * 83) % W + 36} ${206 + (i * 29) % 90}`, '#a8d0e0', 3); p.d('M268 196 L270 70 L330 176 Z', '#fff3d6', 3); p.d('M236 196 L356 196 L336 222 L254 222 Z', '#a8423a', 3); p.box(-10, 284, W + 20, 60, 3, '#8a5a3a'); for (let x = 40; x < W; x += 74) p.line(`M${x} 286 L${x - 8} ${H}`, '#5c3a30', 3); },
  bench: (p) => { hills(p, '#a8cc88', '#8ab86c', ['#a8d8e8', '#fdf0cc']); p.box(534, 90, 26, 160, 6, '#8a5a3a'); p.oval(546, 70, 66, 58, '#6a9a58'); p.box(60, 196, 500, 22, 6, '#a8683c'); p.box(60, 226, 500, 22, 6, '#a8683c'); },
  phone: (p) => { const { c } = p, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f0a078'); g.addColorStop(1, '#fde0b0'); c.fillStyle = g; c.fillRect(0, 0, W, H); p.oval(310, 226, 92, 92, '#fff2b8', 0); p.d(`M0 236 Q310 196 ${W} 236 L${W} ${H} L0 ${H} Z`, '#8a7a9c', 3); },
  crowd: (p) => hills(p, '#c8b0a8', '#a8b88c', ['#f8d0a0', '#fff4d8']),
};
const chair = (p, x, y) => p.at(x, y, 0, () => { p.box(-44, -96, 88, 92, 10, '#a8683c'); p.box(-30, -80, 60, 60, 6, '#8a5232', 3); p.line('M-44 -10 L-44 90 M44 -10 L44 90', '#a8683c', 11, 3); });
const put = (p, kind, hue, x, y, k = 1, a = 0, t = 0, more = {}) => p.at(x, y, a, () => KINDS[kind].draw(p, hue || KINDS[kind].hue, { t, ...more }), k);
const table = (p, y, color) => { p.box(-10, y, W + 20, 120, 6, color); p.line(`M0 ${y + 12} L${W} ${y + 12}`, light(color, 0.35), 5); };

export function picture(p, trip, t) {
  const { person, how } = trip, s = person.scene, good = how === 'good', { c } = p, heart = person.things.find((o) => o[5]?.heart), hue = heart[5].hue, kind = heart[0], me = (x, y, k = 0.62, m = good ? HAPPY : CALM) => p.at(x, y, 0, () => (person.dog ? dogBust(p, m, t) : bust(p, person.look, m, t)), k), them = (x, y, k = 0.62, m = HAPPY) => s.who && p.at(x, y, 0, () => bust(p, s.who, m, t + 2), k);
  const toward = good ? { ...HAPPY, gx: 0.9 } : { ...CALM, gx: 0.8 }, reply = { ...HAPPY, gx: -0.9 };
  PLACES[s.at](p);
  if (person.two) { const a = { ...CALM, mouth: good ? 'smile' : 'flat', gx: good ? 0.9 : -0.9 }, b = { ...a, gx: -a.gx }; if (good) { p.at(216, 196, 0, () => bust(p, person.look, a, t), 0.6); p.at(404, 196, 0, () => bust(p, person.other, b, t), 0.6); put(p, kind, hue, 310, 268, 1, 0, t, { held: 1 }); for (const [x, y] of [[150, 90], [310, 60], [460, 110]]) p.text('♪', x, y + Math.sin(t * 2 + x) * 6, 40, '#a8323c'); } else { p.at(90, 196, 0, () => bust(p, person.look, a, t), 0.56); p.at(530, 196, 0, () => bust(p, person.other, b, t), 0.56); p.box(296, 20, 28, 300, 4, '#c8a078'); } return; }
  if (s.crowd) { const roll = [['#8e5a3e', 'curls', '#2f2630', '#c8705a'], ['#f0c8ac', 'bald', '#d8d4dc', '#6a7a9c'], ['#dca680', 'long', '#a8532f', '#6f9a62'], ['#f2cdb4', 'bun', '#e8e4ec', '#a98bc4'], ['#b9794f', 'short', '#3a2c34', '#e0b04a'], ['#e8b48c', 'side', '#9a8a7a', '#4f86a8'], ['#7c4e38', 'bob', '#2f2630', '#d0506a'], ['#eab896', 'tufts', '#e9e6ee', '#8a6a3c']]; if (good) roll.forEach(([skin, hair, tint, top], i) => p.at(50 + i * 75, 130 + (i % 2) * 34, 0, () => bust(p, { skin, hair, tint, top, old: i % 3 === 1 ? 1 : 0 }, { ...HAPPY, gx: i < 4 ? 0.8 : -0.8 }, t + i), 0.44)); else { chair(p, 430, 250); } me(good ? 310 : 210, 218, 0.58); if (good) put(p, kind, hue, 398, 288, 0.62, 0.12); return; }
  if (s.at === 'field') { me(190, 196, 0.74, good ? { ...HAPPY, gx: 1, gy: -1 } : CALM); if (good) { them(474, 214, 0.62, reply); const u = (t * 0.5) % 1; put(p, 'ball', 0, 250 + u * 190, 120 - Math.sin(u * Math.PI) * 70, 0.7, t * 6); } return; }
  if (s.at === 'window') { me(140, 180); p.box(218, 204, 190, 96, 6, good ? '#f4ead0' : '#f4ead0'); for (let x = 240; x < 400; x += 26) p.line(`M${x} 214 L${x} 290`, '#c8bca0', 5); if (good) { put(p, kind, hue, 312, 190, 0.78, 0.05); for (let i = 0; i < 3; i++) p.line(`M${280 + i * 30} ${140 - (t * 14 + i * 9) % 26} Q${290 + i * 30} ${128 - (t * 14 + i * 9) % 26} ${280 + i * 30} ${116 - (t * 14 + i * 9) % 26}`, 'rgba(255,255,255,.7)', 4); chair(p, 500, 250); } return; }
  if (s.at === 'phone') { me(160, 190, 0.66, toward); if (good) { them(470, 190, 0.66, reply); p.line(`M214 236 Q270 ${300 + Math.sin(t) * 6} 310 262 Q350 224 410 236`, '#3a3344', 6); put(p, 'telephone', 0, 216, 262, 0.55, -0.1); put(p, 'telephone', 0, 412, 262, 0.55, 0.1); put(p, kind, hue, 312, 64, 0.8, -0.06); } else { p.at(470, 268, 0, () => KINDS.telephone.draw(p, '#a83a48', {}), 0.9); } return; }
  const seat = s.at === 'bench' || s.at === 'table' || s.at === 'desk' || s.at === 'kitchen' ? 190 : 196;
  if (!good) { if (s.at !== 'bench' && s.at !== 'harbour') chair(p, 460, 236); } else them(460, seat, 0.64, reply);
  me(160, seat, 0.64, toward);
  if (s.at === 'table' || s.at === 'kitchen' || s.at === 'desk') { table(p, 268, s.at === 'desk' ? '#8a6a5c' : '#b8764a'); if (s.extra === 'cups' || !good) for (const x of good ? [214, 406] : [214]) { put(p, 'mug', CREAM, x, 262, 0.7, 0, 0, { word: ' ' }); for (let i = 0; i < 2; i++) p.line(`M${x - 8 + i * 12} ${226 - (t * 16 + i * 9) % 22} Q${x + i * 12} ${216 - (t * 16 + i * 9) % 22} ${x - 8 + i * 12} ${206 - (t * 16 + i * 9) % 22}`, 'rgba(255,255,255,.75)', 4); } if (good) put(p, kind, hue, 312, kind === 'plant' ? 212 : kind === 'pan' ? 240 : kind === 'spoon' ? 250 : 244, kind === 'plant' ? 0.9 : kind === 'pan' ? 1 : 1.1, 0, t); } else if (s.at === 'fence') { for (let x = 14; x < W; x += 52) p.d(`M${x} 330 L${x} 232 L${x + 18} 212 L${x + 36} 232 L${x + 36} 330 Z`, '#f2e6c8', 3.5); if (good) { put(p, kind, hue, 312, 186, 1); p.d('M262 138 Q312 108 362 138 Q312 126 262 138 Z', '#f0d070', 3.5); } } else if (good) put(p, kind, hue, 312, kind === 'hive' ? 242 : 256, s.at === 'harbour' ? 0.9 : 1, s.at === 'harbour' ? Math.sin(t * 5) * 0.16 : 0, t);
}

function flames(p, w, h, t, k) {
  for (let i = 0; i < 15; i++) { const u = i / 14, x = u * w, tall = (54 + 46 * Math.abs(Math.sin(i * 2.4 + t * 5))) * k, sway = Math.sin(t * 7 + i) * 8; p.d(`M${x - 30} ${h + 6} Q${x - 30} ${h - tall * 0.5} ${x + sway} ${h - tall} Q${x + 30} ${h - tall * 0.5} ${x + 30} ${h + 6} Z`, i % 2 ? '#f08a3a' : '#e0562e', 0); }
  for (let i = 0; i < 12; i++) { const x = (i + 0.5) / 12 * w, tall = (28 + 26 * Math.abs(Math.sin(i * 1.9 + t * 6))) * k; p.d(`M${x - 18} ${h + 6} Q${x - 16} ${h - tall * 0.5} ${x} ${h - tall} Q${x + 16} ${h - tall * 0.5} ${x + 18} ${h + 6} Z`, '#ffd35a', 0); }
  for (const s of [0, 1]) for (let i = 0; i < 7; i++) { const y = h * (0.1 + i * 0.13), reach = (22 + 20 * Math.abs(Math.sin(i * 3 + t * 6 + s))) * k, x = s ? w : 0, q = s ? -1 : 1; p.d(`M${x} ${y - 22} Q${x + q * reach * 0.5} ${y - 30} ${x + q * reach} ${y - 46} Q${x + q * reach * 0.8} ${y + 10} ${x} ${y + 26} Z`, i % 2 ? '#f08a3a' : '#e0562e', 0); }
}
// One card, centred on 0,0. age is seconds since it landed on the desk.
export function postcard(p, L, trip, t, { small = false } = {}) {
  const { c } = p, { person, how } = trip, cw = 668, text = trip.text, px = small ? 21 : L.tall ? 26 : 22, font = `italic 500 ${px}px ${SERIF}`, lines = wrap(c, text, 590, font), ch = Math.max(560, 358 + lines.length * px * 1.34 + 78);
  p.at(-cw / 2, -ch / 2, 0, () => {
    p.box(8, 12, cw, ch, 10, 'rgba(20,8,36,.4)', 0);
    if (how === 'row') { p.d(`M0 0 L${cw} 0 L${cw} ${ch * 0.5} L${cw * 0.86} ${ch * 0.54} L${cw * 0.7} ${ch * 0.49} L${cw * 0.52} ${ch * 0.545} L${cw * 0.33} ${ch * 0.5} L${cw * 0.15} ${ch * 0.55} L0 ${ch * 0.5} Z`, '#fbf3dc'); p.at(10, 10, 0.018, () => p.d(`M0 ${ch * 0.51} L${cw * 0.15} ${ch * 0.56} L${cw * 0.33} ${ch * 0.51} L${cw * 0.52} ${ch * 0.555} L${cw * 0.7} ${ch * 0.5} L${cw * 0.86} ${ch * 0.55} L${cw} ${ch * 0.51} L${cw} ${ch} L0 ${ch} Z`, '#fbf3dc')); } else p.box(0, 0, cw, ch, 10, how === 'fire' ? '#e8cfa0' : '#fbf3dc');
    c.save(); c.beginPath(); c.rect(24, 22, W, how === 'row' ? H * 0.78 : H); c.clip(); c.translate(24, 22); picture(p, trip, t);
    if (how === 'fire') { c.fillStyle = 'rgba(190,60,20,.42)'; c.fillRect(0, 0, W, H); } if (how === 'hush') for (let i = 0; i < 3; i++) p.box(70 + i * 110, 120 + i * 46, 260, 34, 2, '#1a1220', 0); c.restore();
    if (how !== 'row') p.line(`M24 22 L${24 + W} 22 L${24 + W} ${22 + H} L24 ${22 + H} Z`, INK, 4);
    lines.forEach((l, i) => p.text(l, 40, 388 + i * px * 1.34, px, how === 'fire' ? '#4a1a14' : '#3a3050', { align: 'left', italic: true, weight: 500, face: SERIF }));
    p.text('— ' + (person.dog ? '(paw)' : person.name.split(' ').map((w) => (w[0] + w.slice(1).toLowerCase())).join(' ')), cw - 40, ch - 32, px * 0.95, '#a8443c', { align: 'right', face: SERIF });
    p.at(cw - 66, 62, 0.06, () => { p.box(-32, -38, 64, 76, 2, '#d8ecd8', 3); p.at(0, 4, 0, () => p.d('M-16 26 L-16 -4 Q-14 -24 0 -24 Q14 -24 16 -4 L16 26 Z', '#fff6cf', 3)); p.text('ONE WAY', 0, -30, 8, INK, { face: SANS }); });
    if (how === 'fire') flames(p, cw, ch, t, 1);
  });
  return ch;
}
export { ease, clamp, mix, dark };
