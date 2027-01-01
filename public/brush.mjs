// Small drawing kit: everything in the gazette is made of these.
export const INK = '#2c2230';
export const { sin, cos, PI, min, max, abs, floor } = Math;
export const TAU = PI * 2;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
// Same number in, same number out, between 0 and 1.
export const hash = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); };

function finish(g, fill, lw, line) {
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
const parsed = new Map();
function commands(d) {
  let c = parsed.get(d);
  if (!c) {
    c = [...d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)].map((m) => [m[1], ...(m[2].match(/-?[\d.]+(?:e[-+]?\d+)?/g) || []).map(Number)]);
    if (parsed.size > 3000) parsed.clear();
    parsed.set(d, c);
  }
  return c;
}
// d is a little SVG: absolute M, L, Q, C and Z. L takes any number of points.
export function trace(g, d) {
  g.beginPath();
  for (const [k, ...a] of commands(d)) {
    if (k === 'M') { g.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); }
    else if (k === 'L') for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
    else if (k === 'Q') for (let i = 0; i < a.length; i += 4) g.quadraticCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3]);
    else if (k === 'C') for (let i = 0; i < a.length; i += 6) g.bezierCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5]);
    else g.closePath();
  }
}
export function shape(g, fill, d, lw = 3, line = INK) { trace(g, d); finish(g, fill, lw, line); }
export function line(g, color, d, lw = 3) { trace(g, d); finish(g, null, lw, color); }
export function box(g, fill, x, y, w, h, r = 0, lw = 3, edge = INK) {
  g.beginPath();
  if (r) {
    r = min(r, w / 2, h / 2);
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  } else g.rect(x, y, w, h);
  finish(g, fill, lw, edge);
}
export function dot(g, fill, x, y, r, lw = 3, edge = INK) { g.beginPath(); g.arc(x, y, r, 0, TAU); finish(g, fill, lw, edge); }
export function oval(g, fill, x, y, rx, ry, turn = 0, lw = 3, edge = INK) { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); finish(g, fill, lw, edge); }
export function at(g, x, y, draw, turn = 0, s = 1, sy = s) {
  g.save(); g.translate(x, y); if (turn) g.rotate(turn); if (s !== 1 || sy !== 1) g.scale(s, sy); draw(g); g.restore();
}
export function fade(g, a, draw) { if (a <= .003) return; g.save(); g.globalAlpha = g.globalAlpha * min(1, a); draw(g); g.restore(); }
export function within(g, d, draw) { g.save(); trace(g, d); g.clip(); draw(g); g.restore(); }
export function down(g, top, bottom, y0, y1) { const f = g.createLinearGradient(0, y0, 0, y1); f.addColorStop(0, top); f.addColorStop(1, bottom); return f; }
export function glow(g, color, x, y, r, a = 1) {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, `rgba(${color},${a})`); f.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
}
export function words(g, s, x, y, size, color = INK, font = '700', align = 'center', family = 'serif') {
  g.font = `${font} ${size}px ${family === 'serif' ? "Georgia,'Times New Roman',serif" : family}`;
  g.textAlign = align; g.fillStyle = color; g.fillText(s, x, y);
}

// ---------- things that turn up in more than one place ----------
export const sky = (g, top, bottom, h = 640) => { g.fillStyle = down(g, top, bottom, 0, h); g.fillRect(-20, -20, 1000, 680); };
export function cloud(g, x, y, s = 1, color = '#fff') {
  at(g, x, y, () => shape(g, color, 'M-60 12 Q-72 -8 -46 -14 Q-40 -38 -14 -30 Q8 -48 28 -26 Q58 -30 58 -4 Q74 8 56 14 Z', 0), 0, s);
}
export function tree(g, x, y, s = 1, color = '#5f9a5b', trunk = '#7a5238') {
  at(g, x, y, () => {
    shape(g, trunk, 'M-7 0 L-5 -50 L5 -50 L8 0 Z');
    shape(g, color, 'M-34 -48 Q-54 -72 -32 -92 Q-28 -126 0 -124 Q30 -126 34 -94 Q54 -72 34 -48 Q0 -36 -34 -48 Z');
    line(g, 'rgba(255,255,255,.35)', 'M-20 -94 Q-16 -110 -2 -112', 4);
  }, 0, s);
}
export function pine(g, x, y, s = 1, color = '#3f7a66') {
  at(g, x, y, () => { box(g, '#6b4a35', -5, -18, 10, 18); shape(g, color, 'M0 -120 L26 -74 L15 -76 L36 -40 L20 -42 L44 -12 L-44 -12 L-20 -42 L-36 -40 L-15 -76 L-26 -74 Z'); }, 0, s);
}
export function flowers(g, x, y, w, colors = ['#e8596a', '#f6b73c', '#fff3e0'], n = 7) {
  for (let i = 0; i < n; i++) {
    const a = x + (w * (i + .5)) / n, b = y - 5 - hash(i * 3.1 + x) * 9;
    line(g, '#4a8a4c', `M${a} ${y} L${a} ${b}`, 2.5); dot(g, colors[i % colors.length], a, b, 4.6, 1.6);
  }
}
const SKIN = ['#f0c19a', '#b97a56', '#8a5a3c'];
// You. Roughly 46 high, feet at 0,0. act: stand, walk, cheer, panic, hold, sleep, sit
export function person(g, x, y, t, act = 'stand', o = {}) {
  const coat = o.coat || '#e5533d', skin = SKIN[o.skin || 0], s = o.s || 1, hair = o.hair || '#4a2c2a';
  const bob = act === 'cheer' ? -abs(sin(t * 9)) * 9 : act === 'walk' ? -abs(sin(t * 8)) * 2 : 0;
  at(g, x, y + bob * s, () => {
    if (act === 'sleep') g.rotate(-PI / 2);
    const k = act === 'walk' ? sin(t * 8) * 6 : act === 'cheer' ? 3 : 0, sit = act === 'sit';
    line(g, '#3a4a6b', sit ? 'M-4 -14 L8 -13 L8 0 M4 -14 L14 -13 L14 0' : `M-4 -14 L${-4 - k} 0 M4 -14 L${4 + k} 0`, 6);
    shape(g, coat, 'M-10 -13 Q-11 -31 0 -32 Q11 -31 10 -13 Z', 2.4);
    const arms = act === 'cheer' ? 'M-9 -27 L-17 -42 M9 -27 L17 -42'
      : act === 'panic' ? `M-9 -27 L-12 ${-44 + sin(t * 25) * 2} M9 -27 L12 ${-44 - sin(t * 25) * 2}`
        : act === 'hold' ? 'M-9 -26 L-2 -19 L9 -21 M9 -26 L13 -21' : `M-9 -27 L${-14 + k / 2} -16 M9 -27 L${14 + k / 2} -16`;
    line(g, INK, arms, 7); line(g, coat, arms, 4);
    dot(g, skin, 0, -39, 9, 2.4);
    shape(g, hair, 'M-10 -39 Q-12 -52 1 -50 Q12 -51 10 -40 Q4 -46 -3 -45 Q-7 -44 -10 -39 Z', 1.6);
    if (act === 'sleep') line(g, INK, 'M-5 -37 L-2 -37 M2 -37 L5 -37', 1.6);
    else { dot(g, INK, -3, -38, 1.3, 0); dot(g, INK, 4, -38, 1.3, 0); }
    if (act === 'panic') dot(g, INK, .5, -33.5, 2.2, 0); else if (act !== 'sleep') line(g, INK, act === 'cheer' ? 'M-3 -35 Q.5 -31 4 -35' : 'M-2 -34 L3 -34', 1.5);
  }, 0, s * (o.flip ? -1 : 1), s);
}
export function baby(g, x, y, t, s = 1, happy = false) {
  at(g, x, y + (happy ? -abs(sin(t * 7)) * 5 : 0), () => {
    oval(g, '#ffd25e', 0, -8, 9, 8, 0, 2.2); dot(g, SKIN[0], 0, -20, 7.5, 2.2);
    line(g, '#4a2c2a', 'M0 -28 Q5 -33 2 -35', 2); dot(g, INK, -2.5, -20, 1.1, 0); dot(g, INK, 2.5, -20, 1.1, 0);
    line(g, INK, happy ? 'M-3 -17 Q0 -13 3 -17' : 'M-2 -16 L2 -16', 1.3);
  }, happy ? sin(t * 7) * .12 : 0, s);
}
export function ghost(g, x, y, s, t, a = .9, face = 1) {
  fade(g, a, () => at(g, x, y + sin(t * 2 + x) * 5, () => {
    const w = sin(t * 4 + x) * 3;
    shape(g, '#eef6ff', `M-20 24 Q-26 -36 0 -40 Q26 -36 20 24 Q${13 + w} 14 7 24 Q${w} 32 -7 24 Q${-13 + w} 14 -20 24 Z`, 2.4, '#7f93b8');
    oval(g, INK, 2 * face - 6, -18, 2.6, 4, 0, 0); oval(g, INK, 2 * face + 6, -18, 2.6, 4, 0, 0);
    line(g, INK, `M${2 * face - 4} -8 Q${2 * face} -3 ${2 * face + 4} -8`, 2);
    oval(g, '#f7a8b5', 2 * face - 12, -10, 3.6, 2.2, 0, 0); oval(g, '#f7a8b5', 2 * face + 12, -10, 3.6, 2.2, 0, 0);
  }, 0, s));
}

// ---------- the house ----------
// Base centre at 0,0. Walls 200 wide and 150 high. o: wall, roof, door, trim, style.
function roofShape(style) {
  return style === 'chalet' ? 'M-140 -112 L0 -214 L140 -112 L132 -98 L0 -192 L-132 -98 Z'
    : style === 'mansard' ? 'M-112 -148 L-88 -212 L88 -212 L112 -148 Z'
      : style === 'hip' ? 'M-122 -146 L-62 -214 L62 -214 L122 -146 Z'
        : 'M-122 -140 L0 -232 L122 -140 L112 -130 L-112 -130 Z';
}
function pane(g, x, y, w, h, o, lit) {
  box(g, o.trim, x - 4, y - 4, w + 8, h + 8, 2, 2.4);
  box(g, lit ? '#ffe08a' : '#bfe3ee', x, y, w, h, 0, 2);
  if (!lit) shape(g, 'rgba(255,255,255,.55)', `M${x + 3} ${y + h - 3} L${x + w * .6} ${y + 2} L${x + w * .85} ${y + 2} L${x + w * .25} ${y + h - 3} Z`, 0);
  line(g, o.trim, `M${x + w / 2} ${y} L${x + w / 2} ${y + h} M${x} ${y + h / 2} L${x + w} ${y + h / 2}`, 2.6);
}
function shutters(g, x, y, w, h, c) {
  for (const a of [x - 19, x + w + 6]) { box(g, c, a, y - 3, 13, h + 6, 1, 2); line(g, 'rgba(0,0,0,.25)', `M${a + 3} ${y + 6} L${a + 10} ${y + 6} M${a + 3} ${y + 14} L${a + 10} ${y + 14} M${a + 3} ${y + 22} L${a + 10} ${y + 22}`, 1.6); }
}
// Two more ways to arrange a door and some windows.
function otherFront(g, o, lit, plan) {
  if (plan === 1) { // timbered, door to one side, big bay window
    const beam = '#8a5f47';
    for (const d of ['M-97 -80 L97 -80', 'M-97 -147 L97 -147', 'M-97 -146 L-97 0 M97 -146 L97 0 M0 -146 L0 -80', 'M-92 -84 L-76 -142 M92 -84 L76 -142']) line(g, beam, d, 8);
    pane(g, -62, -132, 42, 36, o, lit); pane(g, 20, -132, 42, 36, o, lit);
    box(g, o.trim, -8, -64, 92, 50, 3, 2.6); for (const x of [-3, 26, 55]) pane(g, x, -60, 24, 40, o, lit);
    shape(g, o.roof, 'M-14 -62 L-2 -76 L78 -76 L90 -62 Z', 2.6); box(g, '#9a5b3c', -12, -17, 100, 11, 1, 2.4); flowers(g, -10, -15, 96, o.bloom, 12);
    shape(g, o.trim, 'M-80 0 L-80 -62 L-34 -62 L-34 0 Z', 2.6); shape(g, o.door, 'M-74 0 L-74 -56 L-40 -56 L-40 0 Z', 2.4); line(g, 'rgba(0,0,0,.25)', 'M-63 -54 L-63 -2 M-51 -54 L-51 -2', 2); dot(g, lit ? '#ffe08a' : '#cfeaf0', -57, -42, 6, 2); dot(g, '#f3c64e', -45, -24, 2.6, 1.4);
    shape(g, o.roof, 'M-88 -62 L-57 -80 L-26 -62 Z', 2.6); box(g, '#c9b8a8', -84, -5, 54, 6, 1, 2.4);
    for (let i = 0; i < 15; i++) { const y = -4 - i * 9; dot(g, i % 4 ? '#4f9152' : o.bloom[1], -93 + hash(i) * 12 + (i > 9 ? (i - 9) * 5 : 0), y, 7, 1.6); }
  } else { // brick, three along the top, striped awnings below
    for (let y = -142; y < -18; y += 14) for (let x = -92 + (y / 14 % 2 ? 9 : 0); x < 84; x += 54) line(g, 'rgba(120,60,50,.2)', `M${x + hash(x + y) * 20} ${y} L${x + 10 + hash(x + y) * 20} ${y}`, 3);
    for (const x of [-78, -14, 50]) { shape(g, o.trim, `M${x - 5} -88 L${x - 5} -124 Q${x + 14} -146 ${x + 33} -124 L${x + 33} -88 Z`, 2.4); shape(g, lit ? '#ffe08a' : '#bfe3ee', `M${x} -92 L${x} -122 Q${x + 14} -138 ${x + 28} -122 L${x + 28} -92 Z`, 2); line(g, o.trim, `M${x + 14} -130 L${x + 14} -92 M${x} -110 L${x + 28} -110`, 2.4); box(g, '#9a5b3c', x - 7, -89, 42, 8, 1, 2); flowers(g, x - 5, -88, 38, o.bloom, 6); }
    for (const x of [-84, 36]) { pane(g, x, -54, 48, 36, o, lit); for (let i = 0; i < 6; i++) shape(g, i % 2 ? '#fff8ec' : o.door, `M${x - 6 + i * 10} -66 L${x - 9 + i * 11} -50 Q${x - 3.5 + i * 11} -43 ${x + 2 + i * 11} -50 L${x + 4 + i * 10} -66 Z`, 1.8); }
    shape(g, o.trim, 'M-23 0 L-23 -66 L23 -66 L23 0 Z', 2.6); shape(g, o.door, 'M-16 0 L-16 -50 L16 -50 L16 0 Z', 2.4); shape(g, lit ? '#ffe08a' : '#cfeaf0', 'M-16 -52 Q0 -68 16 -52 Z', 2.2); line(g, 'rgba(0,0,0,.28)', 'M-10 -44 L-2 -44 L-2 -28 L-10 -28 Z M2 -44 L10 -44 L10 -28 L2 -28 Z', 1.8); dot(g, '#f3c64e', 10, -21, 2.6, 1.4);
    box(g, '#c9b8a8', -28, -5, 56, 6, 1, 2.4); for (const x of [-35, 35]) { box(g, '#c8704a', x - 7, -13, 14, 13, 1, 2); dot(g, '#4f9152', x, -22, 11, 2.2); }
  }
}
export function facade(g, o, t = 0) {
  const s = o.style;
  box(g, o.wall, -100, -152, 200, 152);
  if (s === 'gable' || s === 'chalet') shape(g, o.wall, 'M-100 -146 L0 -222 L100 -146 Z', 0);
  if (s === 'chalet') {
    for (let y = -130; y < 0; y += 22) line(g, 'rgba(60,20,10,.28)', `M-98 ${y} L98 ${y}`, 2);
    box(g, o.trim, -104, -80, 208, 9, 0, 2.4);
    for (let x = -96; x < 100; x += 16) line(g, o.trim, `M${x} -80 L${x} -98`, 5);
    box(g, o.trim, -104, -102, 208, 7, 0, 2.4);
  } else {
    box(g, 'rgba(70,50,60,.16)', -100, -16, 200, 16, 0, 0);
    line(g, 'rgba(70,50,60,.2)', 'M-88 -60 L-76 -60 M-82 -52 L-70 -52 M74 -40 L86 -40 M66 -122 L78 -122 M-16 -132 L-4 -132', 2.4);
  }
  const lit = o.lit, plan = s === 'chalet' ? 0 : o.plan || 0;
  if (plan) otherFront(g, o, lit, plan);
  else if (s !== 'chalet') { shutters(g, -74, -126, 32, 36, o.door); shutters(g, 42, -126, 32, 36, o.door); }
  if (!plan) {
  pane(g, -74, s === 'chalet' ? -140 : -126, 32, s === 'chalet' ? 32 : 36, o, lit);
  pane(g, 42, s === 'chalet' ? -140 : -126, 32, s === 'chalet' ? 32 : 36, o, lit);
  pane(g, -78, -58, 36, 34, o, lit); pane(g, 42, -58, 36, 34, o, lit);
  for (const x of [-82, 38]) { flowers(g, x, -20, 44, o.bloom); box(g, '#9a5b3c', x, -21, 44, 9, 1, 2.2); }
  // door and the obligatory roses
  shape(g, o.trim, 'M-22 0 L-22 -52 Q0 -76 22 -52 L22 0 Z', 2.6);
  shape(g, o.door, 'M-16 0 L-16 -49 Q0 -67 16 -49 L16 0 Z', 2.4);
  box(g, lit ? '#ffe08a' : '#cfeaf0', -8, -48, 16, 13, 3, 2); dot(g, '#f3c64e', 10, -24, 2.6, 1.4);
  box(g, '#c9b8a8', -26, -5, 52, 6, 1, 2.4);
  if (s !== 'mansard') for (let i = 0; i < 13; i++) { const a = PI + (PI * i) / 12, r = 30 + hash(i) * 5; dot(g, i % 3 ? '#4f9152' : (o.bloom || ['#e8596a'])[0], cos(a) * r, -46 + sin(a) * r * .95 + (i < 2 || i > 10 ? 9 : 0), i % 3 ? 6 : 5, 1.5); }
  }
  // roof and chimney
  if (!o.noroof) {
    if (s !== 'chalet') {
      box(g, '#b8664a', 46, -234, 22, 46, 0, 3); box(g, '#8f4a38', 42, -238, 30, 9, 1, 2.6);
      if (!o.nosmoke) for (let i = 0; i < 3; i++) { const p = (t * .22 + i / 3) % 1; fade(g, (1 - p) * .6, () => dot(g, '#fff', 57 + sin(p * 5 + i) * 7 + p * 14, -244 - p * 46, 5 + p * 9, 0)); }
    }
    shape(g, o.roof, roofShape(s));
    if (s === 'gable') { dot(g, o.trim, 0, -174, 13, 2.6); line(g, INK, 'M-12 -174 L12 -174 M0 -186 L0 -162', 2); }
    if (s === 'hip' || s === 'mansard') {
      for (let r = 0; r < 3; r++) for (let x = -84 + r * 9; x < 84 - r * 8; x += 17) line(g, 'rgba(0,0,0,.17)', `M${x} ${-160 - r * 15} Q${x + 7} ${-151 - r * 15} ${x + 14} ${-160 - r * 15}`, 2.2);
      shape(g, o.wall, 'M-18 -154 L-18 -184 L0 -198 L18 -184 L18 -154 Z', 2.6); box(g, lit ? '#ffe08a' : '#bfe3ee', -9, -180, 18, 18, 1, 2);
    }
    if (s === 'chalet') { dot(g, o.door, 0, -162, 8, 2); line(g, 'rgba(255,255,255,.35)', 'M-118 -116 L-10 -194', 3); }
  }
}
// Four rooms and an attic. People live on the two floors: y = -4 and y = -79.
export function rooms(g, o, t, s = 0) {
  box(g, '#3b2c38', -100, -152, 200, 152);
  if (o.style === 'chalet' || o.style === 'gable') shape(g, '#5a4350', 'M-100 -148 L0 -222 L100 -148 Z', 3); else shape(g, '#5a4350', roofShape(o.style));
  const wall = [['#f3cfb0', '#cfe0c3'], ['#bcd6df', '#f4dfa0']];
  box(g, wall[0][0], -95, -147, 93, 67, 0, 2); box(g, wall[0][1], 2, -147, 93, 67, 0, 2);
  box(g, wall[1][0], -95, -73, 93, 69, 0, 2); box(g, wall[1][1], 2, -73, 93, 69, 0, 2);
  for (let x = -88; x < -6; x += 12) line(g, 'rgba(180,90,70,.18)', `M${x} -146 L${x} -82`, 3);
  // bedroom
  box(g, '#8a5a3c', -92, -104, 5, 24, 0, 2); box(g, '#fff6e6', -88, -98, 46, 12, 3, 2); box(g, '#6f8fd0', -74, -99, 33, 13, 3, 2); box(g, '#fff', -87, -103, 13, 8, 3, 2);
  box(g, '#fff6e6', -32, -136, 22, 20, 1, 2); box(g, ['#a7dca0', '#9fdcf2', '#f0b070', '#dfe9f5'][s], -30, -134, 18, 16, 0, 1.4);
  // nursery
  shape(g, '#c98d5a', 'M62 -102 L92 -102 L88 -86 L66 -86 Z', 2.2); line(g, INK, 'M62 -80 Q77 -88 92 -80', 2.6);
  line(g, INK, 'M77 -146 L77 -130 M65 -130 L89 -130', 1.6); for (const i of [-12, 0, 12]) dot(g, ['#e8596a', '#f6b73c', '#6f8fd0'][(i + 12) / 12], 77 + i + sin(t * 1.5) * 2, -124, 3.6, 1.4);
  box(g, '#9a6b48', 8, -112, 20, 32, 1, 2); line(g, INK, 'M8 -101 L28 -101 M8 -91 L28 -91', 1.6);
  // living room
  shape(g, '#d9634f', 'M-90 -6 L-90 -32 Q-88 -38 -82 -36 L-82 -22 L-48 -22 L-48 -36 Q-42 -38 -40 -32 L-40 -6 Z', 2.2);
  line(g, INK, 'M-14 -5 L-14 -44', 2.4); shape(g, '#f6d06a', 'M-23 -42 L-18 -58 L-10 -58 L-5 -42 Z', 2); glow(g, '255,220,120', -14, -40, 34, .4);
  box(g, '#fff6e6', -76, -66, 24, 17, 0, 2); line(g, '#6a9a5f', 'M-74 -51 L-66 -59 L-60 -54 L-54 -62', 2);
  // kitchen
  box(g, '#7aa39a', 8, -32, 30, 28, 1, 2); dot(g, INK, 16, -18, 2, 0); box(g, '#ffb34d', 20, -22, 13, 12, 1, 1.6); box(g, '#8a8f9c', 14, -42, 16, 10, 2, 2);
  box(g, '#c98d5a', 54, -24, 36, 5, 0, 2); line(g, INK, 'M58 -19 L58 -5 M86 -19 L86 -5', 3); line(g, INK, 'M10 -60 L42 -60', 2.4); for (const x of [14, 24, 34]) box(g, ['#e8596a', '#fff', '#f6b73c'][(x - 14) / 10], x, -68, 7, 8, 1, 1.6);
  box(g, '#3b2c38', -100, -80, 200, 7, 0, 0); box(g, '#3b2c38', -3, -152, 6, 152, 0, 0);
  box(g, null, -100, -152, 200, 152, 0, 4);
}
// The household gets on with the season. Drawn in the house's own coordinates.
export function household(g, S) {
  const { t, s, p, good } = S;
  if (S.out) { baby(g, 34, -79, t, .9, good); return; } // you are outdoors
  const act = p < .22 ? 'walk' : good ? 'cheer' : p < .7 ? 'panic' : 'stand';
  if (s === 0) { person(g, -30 + sin(t) * 12, -4, t, act, S.you); baby(g, 77, -88, t, .8); }
  else if (s === 1) { person(g, 48, -4, t, act, S.you); baby(g, 34, -79, t, .9, good); }
  else if (s === 2) { person(g, 44, -79, t, act, S.you); baby(g, 74, -90, t, .8, good); }
  else { person(g, -62, -14, t, p < .22 || !good ? 'sit' : 'cheer', S.you); baby(g, -24, -4, t, 1, good); }
}
// S.cut is how much of the front has been slid away.
export function house(g, x, y, s, o, S = {}, turn = 0) {
  at(g, x, y, () => {
    const cut = S.cut || 0;
    if (cut > 0) { rooms(g, o, S.t || 0, max(0, S.s || 0)); if (S.live && !S.away) household(g, S); }
    if (cut < 1) {
      if (cut > 0) { g.save(); g.beginPath(); g.rect(-160 + 320 * cut, -330, 320, 345); g.clip(); }
      facade(g, o, S.t || 0);
      if (cut > 0) g.restore();
    }
  }, turn, s);
}
const COATS = [
  { wall: '#fdeccb', roof: '#c8573f', door: '#3f8f8a', trim: '#fffaf0' }, { wall: '#f7c9c0', roof: '#5b6b8c', door: '#a83f4f', trim: '#fff7ec' },
  { wall: '#d6e8d4', roof: '#8a5140', door: '#d9783a', trim: '#fffdf2' }, { wall: '#cfe2f0', roof: '#a8483f', door: '#3b5a8f', trim: '#ffffff' },
  { wall: '#fff6e4', roof: '#4f7a6c', door: '#c9503f', trim: '#ffffff' }, { wall: '#f6d98f', roof: '#7a4a5c', door: '#4a7a9a', trim: '#fffaf0' },
];
const BLOOMS = [['#e8596a', '#f6b73c', '#fff3e0'], ['#f08bb0', '#ffffff', '#c86aa8'], ['#f6b73c', '#ff8a4c', '#fff3e0']];
export const coat = (seed, style, more) => ({ ...COATS[seed % COATS.length], bloom: BLOOMS[floor(seed / 2) % 3], plan: seed % 3, style, ...more });
