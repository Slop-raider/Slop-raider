// Gerald. He is a pile of hairy balls arranged in three dimensions, so he can face any way
// he likes, and the outline is drawn round the whole pile at once.
import { INK, TAU, YK, ZK, at, clamp, finish, hash, oval, stroke } from './pen.mjs';
import { drawItem, drawWorn } from './things.mjs';

const COAT = { back: '#c8611f', side: '#e8842f', light: '#f6b765', cream: '#ffe6bd', ear: '#a94a1c', wetBack: '#8d4420', wetSide: '#b5622a', wetLight: '#d08e4e', wetCream: '#e0c096', mud: '#6b4a3a' };

// A shaggy ball: tufts all round, swept back by the wind.
function tuft(g, x, y, r, seed, shag, blow, grow = 0) {
  const n = Math.max(9, Math.round(r * 34)), R = r + grow;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + hash(seed) * 0.6, b = a + (0.62 * TAU) / n, long = R * (1 + shag * (0.55 + 0.75 * hash(seed + i * 3.7))), x0 = x + Math.cos(a) * R, y0 = y + Math.sin(a) * R;
    if (i) g.lineTo(x0, y0); else g.moveTo(x0, y0);
    g.lineTo(x + Math.cos(b) * long + blow * shag * 0.5, y + Math.sin(b) * long + shag * R * 0.35);
  }
  g.closePath();
}

// d: the dog from sim.mjs. t: seconds, for breathing and wagging.
export function drawDog(g, d, t) {
  const speed = Math.sqrt(d.vx * d.vx + d.vy * d.vy), run = clamp((speed - 0.25) / 2.6, 0, 1), ph = d.stride * 2.9, pose = d.pose, wet = d.wet > 0.35, c = Math.cos(d.h), s = Math.sin(d.h), st = d.st;
  const breath = Math.sin(t * (4 + run * 9)) * 0.012, wob = d.shake > 0 ? Math.sin(t * 58) * 0.13 : 0;
  // Where everything goes: f is forwards, w is sideways, z is up.
  let lift = run * Math.abs(Math.sin(ph)) * 0.1, rump = 0.66, chest = 0.7, headF = 0.86, headZ = 1.1 + run * 0.03 * Math.sin(ph * 2), snout = 0.02, open = run > 0.35 || d.happy > 0 ? 0.6 : 0.15, back = false, lean = 0, nod = 0, leg = null, tailUp = 0.55, squash = 1;
  if (pose === 'sit' || pose === 'stare') { rump = 0.33; chest = 0.8; headZ = 1.28; headF = 0.56; lift = 0; }
  if (pose === 'stare') { open = 0.8; nod = Math.sin(t * 3) * 0.02; }
  if (pose === 'sit' && d.state === 'sit') { open = 0; snout = 0.13; headZ = 1.33; tailUp = 0; } // chin up, not speaking to you
  if (pose === 'sleep') { rump = 0.32; chest = 0.3; headZ = 0.3; headF = 1; tailUp = -0.1; open = 0; lift = 0; }
  if (pose === 'sniff') { headZ = 0.42; headF = 1; snout = -0.12; nod = Math.sin(t * 16) * 0.03; open = 0; }
  if (pose === 'greet') { headZ = 1.24; tailUp = 0.8; open = 0.8; }
  if (pose === 'leg') { leg = 2; lean = 0.08; open = 0; headZ = 1.18; }
  if (pose === 'jump') { const k = Math.sin(clamp(st / Math.max(0.3, d.act?.dur || 0.6), 0, 1) * Math.PI); lift = k * 0.5; chest += 0.34 * k; headZ += 0.5 * k; open = 1; }
  if (pose === 'howl') { headZ = 1.34; headF = 0.72; snout = 0.36; open = 0.9 + Math.sin(t * 9) * 0.1; rump = 0.36; }
  if (pose === 'dig') { chest = 0.46; headZ = 0.52 + Math.sin(t * 22) * 0.04; headF = 0.98; tailUp = 1; open = 0; }
  if (pose === 'bow') { chest = 0.36; headZ = 0.62; tailUp = 1.05; open = 1; }
  if (pose === 'cower') { rump = 0.46; chest = 0.42; headZ = 0.56; tailUp = -0.35; open = 0; }
  if (pose === 'scratch') { chest = 0.98; headZ = 1.5; headF = 0.7; rump = 0.5; }
  if (pose === 'stomp') { lift = Math.abs(Math.sin(t * 11)) * 0.22; open = 1; }
  if (pose === 'tug') { headZ = 1.18; open = 0; }
  if (pose === 'bark') { open = Math.sin(t * 16) > 0 ? 1 : 0.1; headZ = 1.2; }
  if (pose === 'roll') { back = true; squash = 0.9; lift = 0; rump = chest = 0.38; headZ = 0.34; headF = 0.95; open = 1; nod = Math.sin(t * 10) * 0.05; }
  const side = (f, w, z) => { // from dog to screen, in metres
    const gx = f * c - w * s, gy = f * s + w * c;
    return { x: gx, y: gy * YK - z * ZK, d: gy };
  };
  const blow = -c * run * 0.5 + (d.shake > 0 ? Math.sin(t * 70) * 1.5 : 0), shag = wet ? 0.07 : 0.17, skin = wet ? { back: COAT.wetBack, side: COAT.wetSide, light: COAT.wetLight, cream: COAT.wetCream } : COAT;
  const balls = [];
  const ball = (f, w, z, r, col, seed, more = {}) => { const p = side(f, w, z); balls.push({ ...p, r, col, seed, shag, ...more }); return p; };
  const swing = (k) => Math.sin(ph + k) * 0.27 * run, up = (k) => Math.max(0, Math.cos(ph + k)) * 0.17 * run;

  // legs
  const LEGS = [[0.36, 0.19, 0, chest], [0.36, -0.19, Math.PI, chest], [-0.4, 0.2, Math.PI, rump], [-0.4, -0.2, 0, rump]];
  LEGS.forEach(([f, w, k, hip], i) => {
    let ff = f + swing(k), z = 0.08 + up(k), ww = w;
    if (pose === 'jump' && i < 2) { ff = f + 0.34; z = chest - 0.18; }
    if (pose === 'scratch' && i < 2) { ff = f + 0.3; z = 0.95 + Math.sin(t * 24 + i * 3) * 0.13; }
    if (pose === 'dig' && i < 2) { ff = f + 0.2 + Math.sin(t * 24 + i * Math.PI) * 0.22; z = 0.1; }
    if (pose === 'bow' && i < 2) ff = f + 0.32;
    if ((pose === 'sit' || pose === 'stare' || pose === 'howl') && i > 1) { ff = f + 0.22; ww = w * 1.5; }
    if (pose === 'sleep') { ff = f + (i < 2 ? 0.42 : 0.12); z = 0.07; ww = w * 1.5; }
    if (leg === i) { z = 0.52; ww = 0.56; }
    if (back) { z = 0.86 + Math.sin(t * 13 + i * 2) * 0.1; ff = f * 1.05 + Math.sin(t * 11 + i) * 0.1; }
    const top = side(f, w * 0.8, hip - (back ? -0.1 : 0.2)), foot = side(ff, ww, z);
    balls.push({ leg: true, x: foot.x, y: foot.y, d: (foot.d + top.d) / 2 - 0.02, x0: top.x, y0: top.y, r: 0.12, col: skin.cream, up: skin.side, seed: i + 50 });
  });
  // tail
  const wag = d.wag ? Math.sin(t * 21) * 0.24 * d.wag : Math.sin(t * 2.4) * 0.05;
  for (let i = 1; i < 6; i++) ball(-0.68 - i * 0.085, wag * i * 0.32 + wob, (back ? 0.2 : rump + 0.14 + tailUp * (i / 5) ** 1.3 * 0.62) + lift, 0.115 + 0.035 * Math.sin((i / 5) * Math.PI), i > 3 ? skin.cream : skin.light, 60 + i, { shag: shag * 1.7 });
  // body
  ball(-0.4, wob, rump + lift + lean, 0.39 * squash, skin.back, 1);
  ball(-0.02, -wob, (rump + chest) / 2 + 0.02 + lift + breath, 0.39 * squash, skin.side, 2);
  const up1 = pose === 'sit' || pose === 'stare' || pose === 'howl' ? 0.12 : 0, front = ball(0.34 - up1, wob, chest + lift + breath, 0.42 * squash, skin.side, 3);
  ball(0.46 - up1, 0, chest - 0.12 + lift, 0.32, skin.cream, 4, { shag: shag * 1.4 });
  if (back) ball(0.05, 0, 0.62, 0.3, skin.cream, 9);
  // head
  const hz = headZ + lift + nod, tilt = pose === 'stare' ? 0.07 : 0, head = ball(headF, wob * 1.4, hz, 0.36, skin.side, 5, { top: true, bias: 0.05 });
  const beard = ball(headF + 0.15, wob * 1.4, hz - 0.18 + snout * 0.3, 0.23, skin.cream, 7, { top: true, shag: shag * 1.8, bias: 0.06 });
  const muzzle = ball(headF + 0.31, wob * 1.4, hz - 0.05 + snout, 0.19, skin.cream, 6, { top: true, bias: 0.08 });
  const flap = run * Math.abs(Math.sin(ph)) * 0.2 + (d.shake > 0 ? Math.abs(Math.sin(t * 50)) * 0.35 : 0), flat = d.strain > 0.45 || pose === 'cower' ? 0.1 : 0;
  for (const w of [1, -1]) ball(headF - 0.12 - flat, w * (0.3 + flap * 0.5) + wob, hz - 0.05 - (w * c < 0 ? 0.1 : 0) + flap * 0.7 - flat * 0.6 + tilt * w, 0.18, COAT.ear, 10 + w, { top: true, shag: shag * 1.3, ear: true, bias: w * s > 0 ? -0.05 : 0.02 });

  balls.sort((a, b) => a.d + (a.bias || 0) - b.d - (b.bias || 0));
  g.lineJoin = 'round'; g.lineCap = 'round';
  // the ink goes behind everything
  for (const b of balls) { if (b.leg) { g.beginPath(); g.moveTo(b.x0, b.y0); g.lineTo(b.x, b.y); g.strokeStyle = INK; g.lineWidth = b.r * 2 + 0.07; g.stroke(); oval(g, b.x + c * 0.03, b.y + 0.02, b.r * 1.15 + 0.035, b.r * 0.85 + 0.035, INK, 0); } else { tuft(g, b.x, b.y, b.r, b.seed, b.shag, blow, 0.036); finish(g, INK, 0); } }
  const paint = (b) => {
    if (b.leg) { g.beginPath(); g.moveTo(b.x0, b.y0); g.lineTo(b.x, b.y); g.strokeStyle = b.up; g.lineWidth = b.r * 2; g.stroke(); oval(g, b.x + c * 0.03, b.y + 0.02, b.r * 1.15, b.r * 0.85, d.mud > 0.2 ? COAT.mud : b.col, 0); return; }
    if (b.ear) { tuft(g, b.x, b.y, b.r, b.seed, b.shag, blow); finish(g, b.col, 0.022, '#7c3214'); return; }
    tuft(g, b.x, b.y, b.r, b.seed, b.shag, blow);
    finish(g, b.col, 0);
    if (b.r > 0.28) { // a few loose locks
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = 0.5 + hash(b.seed * 9 + i) * 5.2, q = b.r * (0.25 + 0.6 * hash(b.seed + i * 5)), x = b.x + Math.cos(a) * q, y = b.y + Math.sin(a) * q; g.moveTo(x, y); g.quadraticCurveTo(x - c * 0.04, y + 0.05, x - c * 0.1 + blow * 0.04, y + 0.1); }
      g.strokeStyle = b.col === skin.cream ? 'rgba(200,97,31,.4)' : i(b, skin); g.lineWidth = 0.022; g.stroke();
    }
  };
  const away = s < -0.35; // his head is on the far side of him
  const jaw = side(headF + 0.36, wob * 1.4, hz - 0.17 + snout - open * 0.05), carry = () => { if (d.mouth && !(back && s < 0)) at(g, jaw.x + c * 0.05, jaw.y + 0.03, () => drawItem(g, d.mouth, t), c * 0.12, c < -0.15 ? -0.95 : 0.95, 0.95); };
  if (away) { carry(); balls.filter((b) => b.top).forEach(paint); }
  balls.filter((b) => !b.top).forEach(paint);
  if (d.mud > 0.2) for (let k = 0; k < 7; k++) { const p = side(-0.6 + hash(k) * 1.1, 0.2 * s, (rump + chest) / 2 + lift - 0.1 + hash(k + 9) * 0.35); oval(g, p.x, p.y, 0.05 + hash(k + 4) * 0.05, 0.045, COAT.mud, 0); }
  drawWorn.back(g, d, side, { rump: rump + lift, chest: chest + lift });
  drawWorn.neck(g, d, side, { f: (0.36 - up1 + headF) / 2 + 0.04, z: (chest + hz) / 2 - 0.02 + lift * 0.5 });
  if (!away) balls.filter((b) => b.top).forEach(paint);

  // the face, when it's pointing anywhere near you
  const toward = s > -0.45, look = side(headF + 0.35, 0, hz + 0.1);
  if (toward) {
    for (const w of [-1, 1]) {
      const e = side(headF + 0.24, w * 0.15, hz + 0.11);
      if (e.d < head.d - 0.1) continue;
      const shut = pose === 'sleep' || (d.state === 'sit' && !d.asleep) || d.happy > 1;
      if (shut) stroke(g, [e.x - 0.055, e.y, e.x, e.y + (d.happy > 0 ? -0.04 : 0.03), e.x + 0.055, e.y], 0.032);
      else { oval(g, e.x, e.y, 0.08, 0.088, '#fff', 0.022); const pop = d.state === 'want' || d.state === 'flee' ? 0.034 : 0.048; oval(g, e.x + c * 0.022, e.y + 0.012 - (pose === 'howl' ? 0.03 : 0), pop, pop, INK, 0); }
    }
    // fringe, always slightly in the way
    g.beginPath();
    const fx = head.x + c * 0.1, fy = head.y - 0.17;
    for (let k = -2; k <= 2; k++) { g.moveTo(fx + k * 0.075, fy - 0.1); g.quadraticCurveTo(fx + k * 0.1, fy + 0.02, fx + k * 0.095 + blow * 0.05, fy + 0.1 + 0.035 * Math.abs(k)); }
    g.strokeStyle = skin.light; g.lineWidth = 0.062; g.stroke();
  }
  const nose = side(headF + 0.49, wob * 1.4, hz + 0.04 + snout * 1.1);
  if (s > -0.6) {
    if (open > 0.3 && !d.mouth) { oval(g, jaw.x, jaw.y, 0.085, 0.045 + open * 0.05, '#7a1f3d', 0.02); oval(g, jaw.x + c * 0.02 - blow * 0.05, jaw.y + 0.05 * open + 0.03, 0.05, 0.045 + open * 0.05, '#ff7d93', 0.018); }
    oval(g, nose.x, nose.y, 0.085, 0.065, INK, 0);
    oval(g, nose.x - 0.015, nose.y - 0.018, 0.02, 0.012, '#8c82b5', 0);
  }
  if (!away) carry();
  if (d.worn.head) { const p = side(headF - 0.03, wob * 1.4, hz + 0.29); at(g, p.x, p.y, () => drawWorn.head(g, d.worn.head, t), c * 0.1 + wob, 1.12); }
  return { collar: side(0.52, 0, (chest + hz) / 2 + lift * 0.6), head, top: side(headF, 0, hz + 0.46), front, muzzle, beard, look };
}
const i = (b, skin) => (b.col === skin.back ? 'rgba(90,30,20,.38)' : 'rgba(168,72,24,.5)');
