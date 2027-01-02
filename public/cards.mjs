// Postcards from the other side. If things went well you see the thing in use; if not, a very nice view.
import { INK, light, wrap, ease } from './ink.mjs';
import { KINDS } from './kinds.mjs';
import { fmtKg } from './shift.mjs';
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
  table: (p) => room(p, '#f0cf94', '#bfe3ee'), kitchen: (p) => room(p, '#e8b88a', '#bfe3ee'),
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
function openLetter(p, x, y, k = 1, a = 0) {
  p.at(x, y, a, () => {
    p.d('M-34 -18 L0 -12 L0 26 L-32 22 Z', '#fbf3dc', 3);
    p.d('M34 -18 L0 -12 L0 26 L32 22 Z', '#fff7e2', 3);
    for (const ly of [-4, 4, 12]) {
      p.line(`M-25 ${ly - 2} L-7 ${ly}`, '#8a7a70', 2.2);
      p.line(`M7 ${ly} L25 ${ly - 2}`, '#8a7a70', 2.2);
    }
    p.oval(18, 16, 4.5, 4.5, '#d9954a', 1.5);
  }, k);
}

function reunion(p, trip, t) {
  const { person, how, mended } = trip, s = person.scene, good = how === 'good', heart = person.things.find((o) => o[5]?.heart), hue = heart[5].hue, kind = heart[0], me = (x, y, k = 0.62, m = good ? HAPPY : CALM) => p.at(x, y, 0, () => (person.dog ? dogBust(p, m, t) : bust(p, person.look, m, t)), k), them = (x, y, k = 0.62, m = HAPPY) => s.who && p.at(x, y, 0, () => bust(p, s.who, m, t + 2), k);
  const toward = good ? { ...HAPPY, gx: 0.9 } : { ...CALM, gx: 0.8 }, reply = { ...HAPPY, gx: -0.9 }, reading = { ...HAPPY, gx: -0.35, gy: 0.7 };
  const reader = mended && (how === 'good' || how === 'polite') ? person.mend?.reader : null;
  PLACES[s.at](p);
  if (person.two) { const a = { ...CALM, mouth: good || reader ? 'smile' : 'flat', gx: good || reader ? 0.9 : -0.9 }, b = { ...a, gx: -a.gx }; if (good) { p.at(216, 196, 0, () => bust(p, person.look, reader ? { ...a, gy: 0.3 } : a, t), 0.6); p.at(404, 196, 0, () => bust(p, person.other, reader ? { ...b, gy: 0.3 } : b, t), 0.6); if (reader) openLetter(p, 310, 192, 0.86, -0.02); put(p, kind, hue, 310, 268, 1, 0, t, { held: 1 }); for (const [x, y] of [[150, 90], [310, 60], [460, 110]]) p.text('♪', x, y + Math.sin(t * 2 + x) * 6, 40, '#a8323c'); } else { p.at(90, 196, 0, () => bust(p, person.look, a, t), 0.56); p.at(530, 196, 0, () => bust(p, person.other, b, t), 0.56); p.box(296, 20, 28, 300, 4, '#c8a078'); if (reader) openLetter(p, 310, 152, 0.95, 0.04); } return; }
  if (s.crowd) { const roll = [['#8e5a3e', 'curls', '#2f2630', '#c8705a'], ['#f0c8ac', 'bald', '#d8d4dc', '#6a7a9c'], ['#dca680', 'long', '#a8532f', '#6f9a62'], ['#f2cdb4', 'bun', '#e8e4ec', '#a98bc4'], ['#b9794f', 'short', '#3a2c34', '#e0b04a'], ['#e8b48c', 'side', '#9a8a7a', '#4f86a8'], ['#7c4e38', 'bob', '#2f2630', '#d0506a'], ['#eab896', 'tufts', '#e9e6ee', '#8a6a3c']]; if (good) roll.forEach(([skin, hair, tint, top], i) => p.at(50 + i * 75, 130 + (i % 2) * 34, 0, () => bust(p, { skin, hair, tint, top, old: i % 3 === 1 ? 1 : 0 }, { ...HAPPY, gx: i < 4 ? 0.8 : -0.8 }, t + i), 0.44)); else { chair(p, 430, 250); } me(good ? 310 : 210, 218, 0.58); if (good) put(p, kind, hue, 398, 288, 0.62, 0.12); return; }
  if (s.at === 'field') { me(190, 196, 0.74, good ? { ...HAPPY, gx: 1, gy: -1 } : CALM); if (good) { them(474, 214, 0.62, reply); const u = (t * 0.5) % 1; put(p, 'ball', 0, 250 + u * 190, 120 - Math.sin(u * Math.PI) * 70, 0.7, t * 6); } return; }
  if (s.at === 'window') { me(140, 180); p.box(218, 204, 190, 96, 6, good ? '#f4ead0' : '#f4ead0'); for (let x = 240; x < 400; x += 26) p.line(`M${x} 214 L${x} 290`, '#c8bca0', 5); if (good) { put(p, kind, hue, 312, 190, 0.78, 0.05); for (let i = 0; i < 3; i++) p.line(`M${280 + i * 30} ${140 - (t * 14 + i * 9) % 26} Q${290 + i * 30} ${128 - (t * 14 + i * 9) % 26} ${280 + i * 30} ${116 - (t * 14 + i * 9) % 26}`, 'rgba(255,255,255,.7)', 4); chair(p, 500, 250); } return; }
  if (s.at === 'phone') { me(160, 190, 0.66, toward); if (good) { them(470, 190, 0.66, reply); p.line(`M214 236 Q270 ${300 + Math.sin(t) * 6} 310 262 Q350 224 410 236`, '#3a3344', 6); put(p, 'telephone', 0, 216, 262, 0.55, -0.1); put(p, 'telephone', 0, 412, 262, 0.55, 0.1); put(p, kind, hue, 312, 64, 0.8, -0.06); } else { p.at(470, 268, 0, () => KINDS.telephone.draw(p, '#a83a48', {}), 0.9); } return; }
  const seat = s.at === 'bench' || s.at === 'table' || s.at === 'desk' || s.at === 'kitchen' ? 190 : 196;
  const guestReader = reader && typeof reader === 'object';
  const dobbsShift = guestReader && good && kind === 'plant';
  if (guestReader && good) {
    const rx = dobbsShift ? 356 : 312, ry = dobbsShift ? 168 : 164;
    p.at(rx, ry, 0, () => bust(p, reader, reading, t + 1), 0.53);
  }
  if (!good) {
    if (guestReader) p.at(460, seat, 0, () => bust(p, reader, reading, t + 1), 0.62);
    else if (reader === 'who') them(460, seat, 0.64, reading);
    else if (s.at !== 'bench' && s.at !== 'harbour') chair(p, 460, 236);
  } else them(dobbsShift ? 498 : 460, seat, 0.64, reader === 'who' ? reading : reply);
  me(dobbsShift ? 128 : 160, seat, 0.64, toward);
  if (s.at === 'table' || s.at === 'kitchen' || s.at === 'desk') { table(p, 268, s.at === 'desk' ? '#8a6a5c' : '#b8764a'); if (s.extra === 'cups' || !good) for (const x of good ? [214, 406] : [214]) { put(p, 'mug', CREAM, x, 262, 0.7, 0, 0, { word: ' ' }); for (let i = 0; i < 2; i++) p.line(`M${x - 8 + i * 12} ${226 - (t * 16 + i * 9) % 22} Q${x + i * 12} ${216 - (t * 16 + i * 9) % 22} ${x - 8 + i * 12} ${206 - (t * 16 + i * 9) % 22}`, 'rgba(255,255,255,.75)', 4); } if (good) put(p, kind, hue, dobbsShift ? 236 : 312, kind === 'plant' ? 212 : kind === 'pan' ? 240 : kind === 'spoon' ? 250 : 244, kind === 'plant' ? 0.9 : kind === 'pan' ? 1 : 1.1, 0, t); } else if (s.at === 'fence') { for (let x = 14; x < W; x += 52) p.d(`M${x} 330 L${x} 232 L${x + 18} 212 L${x + 36} 232 L${x + 36} 330 Z`, '#f2e6c8', 3.5); if (good) { put(p, kind, hue, 312, 186, 1); p.d('M262 138 Q312 108 362 138 Q312 126 262 138 Z', '#f0d070', 3.5); } } else if (good) put(p, kind, hue, 312, kind === 'hive' ? 242 : 256, s.at === 'harbour' ? 0.9 : 1, s.at === 'harbour' ? Math.sin(t * 5) * 0.16 : 0, t);
  if (guestReader) openLetter(p, good ? (dobbsShift ? 356 : 312) : 444, good ? 212 : seat + 56, good ? 0.85 : 0.92, -0.05);
  else if (reader === 'who') openLetter(p, 444, seat + 56, 0.92, -0.06);
}

function flames(p, w, h, t, k) {
  for (let i = 0; i < 15; i++) { const u = i / 14, x = u * w, tall = (54 + 46 * Math.abs(Math.sin(i * 2.4 + t * 5))) * k, sway = Math.sin(t * 7 + i) * 8; p.d(`M${x - 30} ${h + 6} Q${x - 30} ${h - tall * 0.5} ${x + sway} ${h - tall} Q${x + 30} ${h - tall * 0.5} ${x + 30} ${h + 6} Z`, i % 2 ? '#f08a3a' : '#e0562e', 0); }
  for (let i = 0; i < 12; i++) { const x = (i + 0.5) / 12 * w, tall = (28 + 26 * Math.abs(Math.sin(i * 1.9 + t * 6))) * k; p.d(`M${x - 18} ${h + 6} Q${x - 16} ${h - tall * 0.5} ${x} ${h - tall} Q${x + 16} ${h - tall * 0.5} ${x + 18} ${h + 6} Z`, '#ffd35a', 0); }
  for (const s of [0, 1]) for (let i = 0; i < 7; i++) { const y = h * (0.1 + i * 0.13), reach = (22 + 20 * Math.abs(Math.sin(i * 3 + t * 6 + s))) * k, x = s ? w : 0, q = s ? -1 : 1; p.d(`M${x} ${y - 22} Q${x + q * reach * 0.5} ${y - 30} ${x + q * reach} ${y - 46} Q${x + q * reach * 0.8} ${y + 10} ${x} ${y + 26} Z`, i % 2 ? '#f08a3a' : '#e0562e', 0); }
}
// Lay out the first two belongings beside the people, then bring the table,
// grass, boards or apron of the stage forward for the rest.
export const sceneHeight = v => v.props?.length > 2 ? 409 : H;
function belongings(p, { person, props = [] }, t) {
  if (!props.length) return;
  const place = person.scene.at, grass = ['garden', 'field', 'bench', 'fence', 'hills'].includes(place);
  const surface = { harbour: '#8a5a3a', desk: '#8a6a5c', hills: '#c8a878', stage: '#b46944', garden: '#7fb06c', bench: '#8ab86c', fence: '#86b070' }[place] || '#b8764a';
  const base = place === 'stage' || place === 'fence' ? 300 : 328;
  if (base < H || props.length > 2) {
    p.c.fillStyle = surface;
    p.c.fillRect(0, base, W, 410 - base);
    if (base < H) p.line(`M0 ${base} L620 ${base}`, INK, 4);
    if (grass) {
      for (let x = 14; x < W; x += 53) {
        const y = 340 + x * 7 % 62;
        p.line(`M${x - 6} ${y - 7} L${x} ${y} L${x + 4} ${y - 10}`, 'rgba(58,54,32,.26)', 3);
      }
    } else {
      for (let x = 12; x < W; x += 154) p.line(`M${x} 353 Q${x + 64} 348 ${x + 110} 354 M${x + 40} 397 L${x + 116} 397`, 'rgba(68,31,34,.22)', 3);
      if (place === 'harbour') for (let x = 32; x < W; x += 74) p.line(`M${x} 330 L${x - 14} 410`, '#5c3a30', 3);
    }
  }
  props.forEach((o, i) => {
    const k = KINDS[o.kind], side = i < 2;
    const slot = side ? 142 : Math.min(154, (W - 20) / (props.length - 2));
    const x = side ? i ? 540 : 80 : W / 2 + (i - 2 - (props.length - 3) / 2) * slot;
    const bottom = side ? 302 : i % 2 ? 396 : 390;
    const scale = Math.min(1.02, (slot - 9) / k.w, (side ? 95 : 78) / k.h);
    p.oval(x, bottom, k.w * scale * 0.47, 7, 'rgba(38,18,40,.28)', 0);
    put(p, o.kind, o.hue, x, bottom - k.h * scale / 2, scale, i % 2 ? 0.035 : -0.048, t, { word: o.word });
    if (o.stranger) p.at(x + k.w * scale * 0.28, bottom - 12, 0.24, () => {
      p.line('M-7 -16 L0 0', CREAM, 3); p.box(-10, -5, 20, 24, 3, '#a8e0d8', 2.5); p.oval(0, 0, 2, 2, INK, 0);
    });
  });
}

export function picture(p, v, t) {
  const { c } = p, h = sceneHeight(v);
  c.save(); c.beginPath(); c.rect(0, 0, W, h); c.clip();
  reunion(p, v, t);
  belongings(p, v, t);
  if (v.how === 'fire') {
    c.fillStyle = 'rgba(190,60,20,.36)'; c.fillRect(0, 0, W, h);
    flames(p, W, h, t, 0.56);
  }
  if (v.how === 'hush') for (let i = 0; i < 3; i++) p.box(70 + i * 110, 108 + i * 40, 260, 30, 2, '#1a1220', 0);
  c.restore();
  p.box(0, 0, W, h, 0, null, 4);
  if (v.how === 'row') {
    p.d(`M299 -25 L330 40 L310 80 L340 148 L310 202 L322 258 L301 ${h + 26} L286 ${h + 26} L305 258 L294 202 L324 148 L294 80 L314 40 L284 -25`, '#533444', 0);
    p.line(`M299 -24 L330 40 L310 80 L340 148 L310 202 L322 258 L301 ${h + 24}`, '#fff3d6', 5);
  }
}

export const signature = person => person.dog ? '(paw)' : person.name.split(' ').map(w => w[0] + w.slice(1).toLowerCase()).join(' ');
function postage(p, x, y, v) {
  p.at(x, y, 0.078, () => {
    p.box(-33, -39, 66, 78, 2, '#fff3d6', 2);
    p.box(-27, -33, 54, 66, 1, '#85b9b1', 2);
    p.oval(9, -18, 8, 8, '#ffe29e', 0);
    p.d('M-16 16 L-16 -2 Q-13 -21 0 -21 Q13 -21 16 -2 L16 16 Z', '#fff6cf', 3);
    p.text('ONE WAY', 0, 24, 8.5, INK, { face: SANS });
  });
  if (v.kg == null) return;
  p.at(x - 64, y + 9, -0.18, () => {
    const ink = '#743a3a';
    for (const y of [-7, 0, 7]) p.line(`M32 ${y} Q46 ${y - 9} 60 ${y} Q74 ${y + 9} 88 ${y}`, ink, 2);
    p.oval(0, 0, 36, 36, 'rgba(255,244,215,.88)', 0);
    p.c.strokeStyle = ink; p.c.lineWidth = 3; p.c.stroke();
    p.text('PASSED', 0, -17, 10, ink, { face: SANS });
    p.text(fmtKg(v.kg), 0, 0, 21, ink, { face: SANS });
    p.text('KG', 0, 19, 11, ink, { face: SANS });
  });
}

function measure(c, v, spread, px) {
  const ph = sceneHeight(v), w = spread ? 1250 : 668, wide = spread ? 528 : 588;
  const lines = wrap(c, v.text, wide, `italic 500 ${px}px ${SERIF}`);
  const notes = v.ps ? wrap(c, 'P.S. ' + v.ps, wide, `italic 500 ${px - 1}px ${SERIF}`) : [];
  const textH = lines.length * px * 1.26 + 46 + (notes.length ? 28 + notes.length * (px - 1) * 1.24 : 0);
  const h = spread ? Math.max(ph + 60, textH + 58) : ph + 78 + textH;
  return { w, h, ph, px, lines, notes, textH, wide, spread };
}

function paper(p, v, t, m) {
  const { w, h, ph, px, lines, notes, textH, wide, spread } = m;
  p.box(8, 12, w, h, 10, 'rgba(20,8,36,.4)', 0);
  p.box(0, 0, w, h, 10, v.how === 'fire' ? '#e8cfa0' : '#fbf3dc');
  for (let x = 34; x < w - 24; x += 38) {
    const color = x % 76 === 34 ? '#c36552' : '#487975';
    for (const y of [10, h - 10]) p.line(`M${x - 5} ${y + 3} L${x + 4} ${y - 3}`, color, 6);
  }
  const py = spread ? (h - ph) / 2 : 27;
  p.at(24, py, 0, () => picture(p, v, t));
  postage(p, 589, py + 52, v);
  const left = spread ? 687 : 40, top = spread ? (h - textH) / 2 : ph + 49;
  if (spread) p.line(`M665 34 L665 ${h - 34}`, '#ccae87', 2);
  const font = { align: 'left', italic: true, weight: 500, face: SERIF };
  let y = top + px * 0.6;
  for (const l of lines) { p.text(l, left, y, px, '#3a3050', font); y += px * 1.26; }
  p.text('— ' + signature(v.person), left + wide, y + 5, px, '#a8443c', { align: 'right', face: SERIF });
  if (notes.length) {
    p.line(`M${left} ${y + 33} L${left + wide} ${y + 33}`, '#d8bc93', 2);
    y += 63;
    for (const l of notes) { p.text(l, left, y, px - 1, '#235854', font); y += (px - 1) * 1.24; }
  }
}

// Full-size reading view. Pick the fold that leaves the type largest.
export function readCard(p, L, v, t, age) {
  const room = (L.h - (L.h < 460 ? 72 : 106)) / L.scale;
  const options = [false, true].map(spread => {
    const m = measure(p.c, v, spread, spread ? 27 : 29);
    const scale = Math.min(1.18 / L.scale, (L.w / L.scale - 44) / m.w, room / m.h);
    return { m, scale };
  });
  const { m, scale } = options.sort((a, b) => b.scale * b.m.px - a.scale * a.m.px)[0];
  const a = ease(age / 0.42), y = L.H / 2 - (L.h < 460 ? 24 : 33) / L.scale;
  p.at(L.W / 2, y + (1 - a) * L.H * 0.52, -0.012 + (1 - a) * 0.15, () => {
    p.at(-m.w / 2, -m.h / 2, 0, () => paper(p, v, t, m));
  }, scale);
}

export function postcard(p, L, v, t) {
  const m = measure(p.c, v, false, 22);
  p.at(-m.w / 2, -m.h / 2, 0, () => paper(p, v, t, m));
  return m.h;
}
