// The same kitchen from her chair: small, looking up at a grandparent over a high table.
import { SIZE, isDark, isKing, owner } from './checkers.mjs';
import { rrect, wrapLines } from './art.mjs';

const SLEEVE = { 6: '#e57b5b', 9: '#598bb8', 13: '#5a637c' };
const TILT = { 6: [0.66, 0.6], 9: [0.74, 0.68], 13: [0.82, 0.76] };

export function herLayout(w, h, age) {
  const portrait = w < h * 1.02, short = !portrait && h < 520;
  const far = (TILT[age] || TILT[6])[0], rise = short ? 0.5 : (TILT[age] || TILT[6])[1];
  const tableY = h * (portrait ? 0.4 : short ? 0.36 : age === 6 ? 0.43 : 0.41);
  const nearY = portrait ? Math.min(h - 150, tableY + 30 + (w - 34) * 0.86) : h - (short ? 76 : age === 6 ? 104 : 88);
  let high = nearY - tableY - (portrait ? 26 : short ? 16 : 22), wide = high / rise;
  const most = portrait ? w - 34 : w * 0.56;
  if (wide > most) { wide = most; if (!portrait) high = wide * rise; }
  const cx = w * 0.5;
  const s = portrait ? Math.min(1.12, w / 370, tableY / 270) : Math.min(1.7, tableY / 205);
  const headY = tableY - 122 * s;
  return {
    w, h, portrait, tableY, nearY, high, wide, far, cx, s, headY, age,
    lipY: nearY + (portrait ? 24 : 20),
    face: { x: cx, y: headY, r: 74 * s },
    windowRect: portrait
      ? { x: w - 104, y: 58, w: 92, h: tableY - 96 }
      : { x: w * 0.72, y: 44, w: w * 0.22, h: tableY - 84 },
    stove: portrait ? { x: -40, y: tableY * 0.62, w: 118, h: tableY * 0.4 } : { x: w * 0.06, y: tableY * 0.52, w: w * 0.2, h: tableY * 0.5 },
    tea: portrait ? { x: 42, y: tableY + 10, r: 25 } : { x: Math.max(70, cx - wide * 0.5 - 62), y: tableY + (short ? 26 : 46), r: short ? 27 : 42 },
    plate: portrait ? { x: w - 22, y: tableY + 42, r: 46 } : { x: Math.min(w - 92, cx + wide * 0.5 + 96), y: nearY - (short ? 30 : 46), r: short ? 58 : 92 },
  };
}

// u runs left to right and v runs away-to-near across the board, both 0..1.
export function project(L, u, v) {
  const at = (q) => L.far / (L.far + (1 - q) * (1 - L.far));
  const k = at(v), k0 = at(0);
  return { x: L.cx + (u - 0.5) * L.wide * k, y: L.nearY - L.high * (1 - (k - k0) / (1 - k0)), k };
}
// Her back row is nearest to her, so the board is turned half round.
export const spot = (L, r, c) => project(L, (SIZE - c - 0.5) / SIZE, (SIZE - r - 0.5) / SIZE);

function quad(ctx, L, u0, v0, u1, v1) {
  ctx.beginPath();
  [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].forEach(([u, v], i) => {
    const p = project(L, u, v);
    if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
  });
  ctx.closePath();
}
const squareQuad = (ctx, L, r, c) => quad(ctx, L, (SIZE - c - 1) / SIZE, (SIZE - r - 1) / SIZE, (SIZE - c) / SIZE, (SIZE - r) / SIZE);

function blob(ctx, x, y, rx, ry, turn = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
}

// ---------- The room behind them ----------
function drawRoom(ctx, L, V) {
  const { w, tableY } = L;
  const wall = ctx.createLinearGradient(0, 0, 0, tableY);
  wall.addColorStop(0, '#e4cfa6');
  wall.addColorStop(1, '#f0deb9');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, tableY + 2);
  ctx.fillStyle = 'rgba(255,250,235,0.2)';
  for (let x = 10; x < w; x += 46) ctx.fillRect(x, 0, 10, tableY);

  // Window over the sink
  const g = L.windowRect;
  const sky = ctx.createLinearGradient(0, g.y, 0, g.y + g.h);
  sky.addColorStop(0, '#8cc5e4');
  sky.addColorStop(1, '#dff0f6');
  ctx.fillStyle = sky;
  ctx.fillRect(g.x, g.y, g.w, g.h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(g.x, g.y, g.w, g.h);
  ctx.clip();
  ctx.fillStyle = '#7ba167';
  blob(ctx, g.x + g.w * 0.2, g.y + g.h * 1.08, g.w * 0.6, g.h * 0.42); ctx.fill();
  blob(ctx, g.x + g.w * 0.9, g.y + g.h * 1.06, g.w * 0.5, g.h * 0.5); ctx.fill();
  ctx.fillStyle = '#9a7a55';
  ctx.fillRect(g.x, g.y + g.h * 0.72, g.w, 7);
  for (let i = 0; i < 7; i++) ctx.fillRect(g.x + (i + 0.3) * g.w / 7, g.y + g.h * 0.66, 7, g.h * 0.34);
  if (V.squirrel > 0) drawSquirrel(ctx, g.x - 40 + (1 - V.squirrel) * (g.w + 90), g.y + g.h * 0.68 - Math.abs(Math.sin(V.clock * 13)) * 13, Math.min(1.9, g.w / 95), V.clock);
  ctx.restore();
  ctx.strokeStyle = V.squirrel > 0 ? '#ffe285' : '#fbf4e6';
  ctx.lineWidth = V.squirrel > 0 ? 9 : 7;
  ctx.strokeRect(g.x, g.y, g.w, g.h);
  ctx.strokeStyle = '#fbf4e6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(g.x + g.w / 2, g.y); ctx.lineTo(g.x + g.w / 2, g.y + g.h);
  ctx.stroke();
  ctx.fillStyle = '#d9c39b';
  ctx.fillRect(g.x - 10, g.y + g.h + 3, g.w + 20, 10);

  // A shelf that is far too high for her
  if (!L.portrait) {
    const sx = w * 0.06, sy = tableY * 0.34, sw = w * 0.22;
    [['#c9614f', 26, 40], ['#e9dcc0', 30, 50], ['#6f9a86', 24, 34], ['#d9a441', 28, 44]].forEach(([col, bw, bh], i) => {
      ctx.fillStyle = col;
      rrect(ctx, sx + 14 + i * sw * 0.235, sy - bh, bw, bh, 6); ctx.fill();
      ctx.fillStyle = '#6c4529';
      ctx.fillRect(sx + 12 + i * sw * 0.235, sy - bh - 5, bw + 4, 7);
    });
    ctx.fillStyle = '#8b5c3b';
    ctx.fillRect(sx, sy, sw, 9);
    ctx.fillStyle = 'rgba(84,56,32,0.16)';
    ctx.fillRect(sx, sy + 9, sw, 6);
  }

  // Stove
  const o = L.stove;
  ctx.fillStyle = '#efe7d6';
  ctx.strokeStyle = '#a4957e';
  ctx.lineWidth = 2.5;
  rrect(ctx, o.x, o.y, o.w, o.h + 20, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a4038';
  rrect(ctx, o.x + o.w * 0.14, o.y + o.h * 0.44, o.w * 0.72, o.h * 0.5, 8); ctx.fill();
  ctx.fillStyle = '#c8503f';
  for (let i = 0; i < 4; i++) { blob(ctx, o.x + o.w * (0.2 + i * 0.2), o.y + o.h * 0.2, 6, 6); ctx.fill(); }
}

function drawSquirrel(ctx, x, y, s, clock) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#9b5830';
  blob(ctx, -14, -11, 9, 16, -0.6 + Math.sin(clock * 15) * 0.15); ctx.fill();
  ctx.fillStyle = '#b46a3b';
  blob(ctx, 0, 0, 12, 7.5); ctx.fill();
  blob(ctx, 12, -7, 6.5, 6); ctx.fill();
  blob(ctx, 10, -13.5, 2.3, 3.5); ctx.fill();
  const leg = Math.sin(clock * 30) * 5;
  ctx.strokeStyle = '#8a4b27';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, 5); ctx.lineTo(-7 + leg, 11);
  ctx.moveTo(7, 5); ctx.lineTo(8 - leg, 11);
  ctx.stroke();
  ctx.fillStyle = '#231812';
  blob(ctx, 14, -8, 1.6, 1.6); ctx.fill();
  ctx.restore();
}

// ---------- Grandpa or Grandma ----------
function drawGrandparent(ctx, L, gp, V) {
  const s = L.s, man = gp === 'Grandpa', mood = V.mood;
  const still = mood === 'fib' || mood === 'hurt';
  const breath = still ? 0 : Math.sin(V.clock * 1.7) * 1.6 * s;
  const slump = mood === 'sigh' ? 9 * s : mood === 'hug' ? 14 * s : 0;
  ctx.save();
  ctx.translate(L.cx, L.headY + breath + slump);

  // Chair
  ctx.fillStyle = '#8b5c3b';
  ctx.strokeStyle = '#4e311d';
  ctx.lineWidth = 2.6;
  rrect(ctx, -74 * s, -18 * s - slump, 148 * s, 170 * s, 16 * s); ctx.fill(); ctx.stroke();

  // Cardigan
  const wool = man ? '#c08a3e' : '#9b86b3', dark = man ? '#7d5520' : '#5f4d78';
  ctx.fillStyle = wool;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-104 * s, 150 * s);
  ctx.quadraticCurveTo(-104 * s, 62 * s, -30 * s, 50 * s);
  ctx.lineTo(30 * s, 50 * s);
  ctx.quadraticCurveTo(104 * s, 62 * s, 104 * s, 150 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = man ? '#e9efe6' : '#fdf3e3';
  ctx.beginPath();
  ctx.moveTo(-27 * s, 50 * s); ctx.lineTo(0, 128 * s); ctx.lineTo(27 * s, 50 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Neck, ears
  ctx.fillStyle = '#e8b897';
  ctx.fillRect(-15 * s, 34 * s, 30 * s, 24 * s);
  ctx.strokeStyle = '#7b4f38';
  ctx.lineWidth = 2.2;
  for (const q of [-1, 1]) { ctx.fillStyle = '#efc2a2'; blob(ctx, q * 50 * s, 2 * s, 9 * s, 14 * s); ctx.fill(); ctx.stroke(); }
  if (man) {
    ctx.fillStyle = '#a83f31';
    ctx.beginPath();
    ctx.moveTo(0, 60 * s); ctx.lineTo(-20 * s, 50 * s); ctx.lineTo(-20 * s, 70 * s); ctx.lineTo(20 * s, 50 * s); ctx.lineTo(20 * s, 70 * s);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#b9a98f';
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) { blob(ctx, i * 6.6 * s, (63 - i * i * 0.55) * s, 4 * s, 4 * s); ctx.fill(); ctx.stroke(); }
  }

  // Hair behind the head
  const hair = man ? '#eeeae0' : '#cfc9c4', hairDark = '#a39a8f';
  ctx.fillStyle = hair;
  ctx.strokeStyle = hairDark;
  ctx.lineWidth = 2;
  if (man) for (const q of [-1, 1]) { blob(ctx, q * 47 * s, -14 * s, 13 * s, 19 * s, q * 0.25); ctx.fill(); ctx.stroke(); }
  else {
    blob(ctx, 0, -66 * s, 24 * s, 20 * s); ctx.fill(); ctx.stroke();
    blob(ctx, 0, -10 * s, 56 * s, 54 * s); ctx.fill(); ctx.stroke();
  }

  // Head
  ctx.fillStyle = '#f5cfb0';
  ctx.strokeStyle = '#7b4f38';
  ctx.lineWidth = 2.4;
  blob(ctx, 0, 0, 48 * s, 54 * s); ctx.fill(); ctx.stroke();
  if (man) {
    ctx.strokeStyle = '#dcd6ca';
    ctx.lineWidth = 2.4 * s;
    for (const q of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(q * s, -53 * s); ctx.quadraticCurveTo((q + 8) * s, -66 * s, (q + 16) * s, -57 * s); ctx.stroke(); }
  } else {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-49 * s, -4 * s);
    ctx.quadraticCurveTo(-44 * s, -58 * s, 0, -55 * s);
    ctx.quadraticCurveTo(44 * s, -58 * s, 49 * s, -4 * s);
    ctx.quadraticCurveTo(36 * s, -32 * s, 0, -36 * s);
    ctx.quadraticCurveTo(-36 * s, -32 * s, -49 * s, -4 * s);
    ctx.fill();
  }

  // Cheeks: very pink indeed when caught
  const pink = mood === 'fib' ? 0.72 : mood === 'hug' ? 0.5 : mood === 'hurt' ? 0.14 : 0.26;
  if (mood === 'fib') { ctx.fillStyle = 'rgba(236,98,98,0.2)'; blob(ctx, 0, 4 * s, 45 * s, 48 * s); ctx.fill(); }
  ctx.fillStyle = `rgba(232,104,98,${pink})`;
  for (const q of [-1, 1]) { blob(ctx, q * 30 * s, 17 * s, 13 * s, 9 * s); ctx.fill(); }

  // Wrinkles worth having
  ctx.strokeStyle = 'rgba(140,90,62,0.5)';
  ctx.lineWidth = 1.5 * s;
  for (const q of [-1, 1]) for (const y of [-5, 1]) { ctx.beginPath(); ctx.moveTo(q * 38 * s, (y - 1) * s); ctx.lineTo(q * 44 * s, (y - 4) * s); ctx.stroke(); }
  ctx.beginPath();
  ctx.moveTo(-14 * s, -31 * s); ctx.quadraticCurveTo(0, -34 * s, 14 * s, -31 * s);
  ctx.stroke();

  // Eyes, which are the thing to watch
  const target = V.eyes || { x: L.cx, y: L.nearY };
  const shut = mood === 'sigh' || mood === 'hug' || (!still && V.clock % 4.7 > 4.57);
  for (const q of [-1, 1]) {
    const ex = q * 19 * s, ey = -5 * s;
    if (shut) {
      ctx.strokeStyle = '#4a3122';
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      if (mood === 'hug') ctx.arc(ex, ey + 3 * s, 8 * s, Math.PI + 0.3, Math.PI * 2 - 0.3);
      else ctx.arc(ex, ey - 3 * s, 8 * s, 0.3, Math.PI - 0.3);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fffdf8';
      ctx.strokeStyle = '#4a3122';
      ctx.lineWidth = 1.6 * s;
      blob(ctx, ex, ey, 10.5 * s, (mood === 'fib' ? 11.5 : 9) * s); ctx.fill(); ctx.stroke();
      const dx = target.x - (L.cx + ex), dy = target.y - (L.headY + ey), far = Math.hypot(dx, dy) || 1;
      const sx = dx / Math.max(far, 1) * 5.4 * s, sy = dy / Math.max(far, 1) * 4.2 * s;
      ctx.fillStyle = '#4d6f8c';
      blob(ctx, ex + sx, ey + sy, 5 * s, 5 * s); ctx.fill();
      ctx.fillStyle = '#1f1712';
      blob(ctx, ex + sx, ey + sy, 2.8 * s, 2.8 * s); ctx.fill();
      ctx.fillStyle = '#ffffff';
      blob(ctx, ex + sx + 1.6 * s, ey + sy - 1.7 * s, 1.4 * s, 1.4 * s); ctx.fill();
    }
    // Glasses
    ctx.strokeStyle = man ? '#54443a' : '#b2743a';
    ctx.lineWidth = 2.4 * s;
    blob(ctx, ex, ey, 15 * s, 14 * s); ctx.stroke();
    // Brows
    ctx.strokeStyle = man ? '#d8d1c4' : '#a89f98';
    ctx.lineWidth = (man ? 5.5 : 3) * s;
    ctx.lineCap = 'round';
    const lift = mood === 'fib' ? -7 : mood === 'hurt' ? -1 : 0, tilt = mood === 'hurt' || mood === 'sigh' ? 4.5 : 0;
    ctx.beginPath();
    ctx.moveTo(ex - q * 9 * s, (-25 + lift - tilt) * s);
    ctx.quadraticCurveTo(ex, (-29 + lift) * s, ex + q * 10 * s, (-23 + lift + tilt) * s);
    ctx.stroke();
  }
  ctx.strokeStyle = man ? '#54443a' : '#b2743a';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath(); ctx.moveTo(-4 * s, -6 * s); ctx.quadraticCurveTo(0, -9 * s, 4 * s, -6 * s); ctx.stroke();

  // Nose
  ctx.fillStyle = '#edb795';
  ctx.strokeStyle = '#a56f50';
  ctx.lineWidth = 1.7 * s;
  blob(ctx, 0, 11 * s, 8 * s, 7 * s); ctx.fill(); ctx.stroke();

  // Mouth and moustache
  ctx.strokeStyle = '#7a3d33';
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  if (mood === 'fib') {
    ctx.fillStyle = '#7a3d33';
    blob(ctx, 5 * s, 34 * s, 4.2 * s, 5 * s); ctx.fill();
  } else if (mood === 'hum') {
    blob(ctx, 0, 33 * s, 5 * s, 3 * s); ctx.stroke();
  } else if (mood === 'hurt' || mood === 'sigh') {
    ctx.arc(0, 41 * s, 10 * s, Math.PI + 0.45, Math.PI * 2 - 0.45); ctx.stroke();
  } else {
    const grin = mood === 'hug' || mood === 'warm' ? 14 : 9;
    ctx.arc(0, (34 - grin * 0.7) * s, grin * s, 0.35, Math.PI - 0.35); ctx.stroke();
  }
  if (man) {
    ctx.fillStyle = '#eeeae0';
    ctx.strokeStyle = hairDark;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 19 * s);
    ctx.bezierCurveTo(14 * s, 14 * s, 28 * s, 22 * s, 31 * s, 30 * s);
    ctx.quadraticCurveTo(14 * s, 32 * s, 0, 25 * s);
    ctx.quadraticCurveTo(-14 * s, 32 * s, -31 * s, 30 * s);
    ctx.bezierCurveTo(-28 * s, 22 * s, -14 * s, 14 * s, 0, 19 * s);
    ctx.fill();
    ctx.stroke();
  }
  // One bead of sweat
  if (mood === 'fib') {
    const d = (V.clock * 0.55) % 1;
    ctx.fillStyle = 'rgba(126,186,222,0.9)';
    blob(ctx, 41 * s, (-26 + d * 20) * s, 3.6 * s, 5.4 * s); ctx.fill();
  }
  if (mood === 'hum') {
    ctx.fillStyle = '#6c4529';
    ctx.font = `700 ${Math.round(24 * s)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const t = (V.clock * 0.6 + i / 3) % 1;
      ctx.globalAlpha = 1 - t;
      ctx.fillText('♪', (56 + t * 30 + Math.sin(t * 9) * 6) * s, (26 - t * 76) * s);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ---------- The table ----------
function drawTable(ctx, L, V) {
  const grad = ctx.createLinearGradient(0, L.tableY, 0, L.lipY);
  grad.addColorStop(0, '#a87343');
  grad.addColorStop(1, '#c89563');
  ctx.fillStyle = grad;
  ctx.fillRect(0, L.tableY, L.w, L.lipY - L.tableY + 2);
  ctx.fillStyle = '#7d5230';
  ctx.fillRect(0, L.tableY, L.w, 3);
  ctx.strokeStyle = 'rgba(92,54,24,0.14)';
  ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(L.cx + i * L.w * 0.07, L.tableY);
    ctx.lineTo(L.cx + i * L.w * 0.13, L.lipY);
    ctx.stroke();
  }
  // Board and its rim
  const e = 0.035;
  ctx.fillStyle = 'rgba(42,22,10,0.3)';
  ctx.save(); ctx.translate(4, 9); quad(ctx, L, -e, -e, 1 + e, 1 + e); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#4b2d18';
  ctx.save(); ctx.translate(0, 5); quad(ctx, L, -e, -e, 1 + e, 1 + e); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#6e4527';
  ctx.strokeStyle = '#331d0e';
  ctx.lineWidth = 2;
  quad(ctx, L, -e, -e, 1 + e, 1 + e); ctx.fill(); ctx.stroke();
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    ctx.fillStyle = isDark(r, c) ? '#7d5030' : '#f1dfc0';
    squareQuad(ctx, L, r, c); ctx.fill();
  }

  // Where the last move went
  if (V.last) for (const [r, c] of [V.last.from, V.last.to]) {
    ctx.fillStyle = 'rgba(255,238,178,0.2)';
    squareQuad(ctx, L, r, c); ctx.fill();
    ctx.strokeStyle = 'rgba(255,238,178,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // The decoy they hum at glows. Don't look at it.
  if (V.hum) {
    const pulse = 0.5 + 0.5 * Math.sin(V.clock * 7), [r, c] = V.hum, p = spot(L, r, c);
    ctx.fillStyle = `rgba(255,214,92,${0.45 + pulse * 0.35})`;
    squareQuad(ctx, L, r, c); ctx.fill();
    ctx.strokeStyle = '#fff3b8';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = `rgba(255,232,140,${0.14 + pulse * 0.1})`;
    blob(ctx, p.x, p.y, L.wide * 0.19, L.wide * 0.12); ctx.fill();
  }
}

function drawDisc(ctx, L, x, y, k, cell, { up = 0, ghost = 1 } = {}) {
  const hers = owner(cell) === 'g', r = (L.wide / SIZE) * 0.38 * k, flat = 0.5 + (1 - L.far) * -0.15 + 0.12, thick = r * 0.3;
  ctx.save();
  ctx.globalAlpha = ghost;
  ctx.fillStyle = 'rgba(34,18,8,0.3)';
  blob(ctx, x + 2 + up * 0.15, y + thick * 0.5, r, r * flat); ctx.fill();
  y -= up;
  ctx.fillStyle = hers ? '#7a201b' : '#b0936a';
  blob(ctx, x, y, r, r * flat); ctx.fill();
  ctx.fillRect(x - r, y - thick, r * 2, thick);
  const g = ctx.createRadialGradient(x - r * 0.3, y - thick - r * 0.2, r * 0.1, x, y - thick, r);
  for (const [at, col] of hers ? [[0, '#e65b4a'], [0.75, '#b83227'], [1, '#8c221a']] : [[0, '#fff9eb'], [0.75, '#eddab6'], [1, '#c8ae82']]) g.addColorStop(at, col);
  ctx.fillStyle = g;
  ctx.strokeStyle = hers ? '#5c1712' : '#6c5335';
  ctx.lineWidth = 1.6;
  blob(ctx, x, y - thick, r, r * flat); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = hers ? 'rgba(255,200,175,0.4)' : 'rgba(130,96,56,0.35)';
  blob(ctx, x, y - thick, r * 0.66, r * 0.66 * flat); ctx.stroke();
  if (isKing(cell)) {
    const q = r * 0.46, by = y - thick;
    ctx.fillStyle = hers ? '#ffd978' : '#b57b24';
    ctx.strokeStyle = hers ? '#6b3b12' : '#573612';
    ctx.beginPath();
    ctx.moveTo(x - q, by + q * 0.4);
    for (const [a, b] of [[-1, -0.6], [-0.35, -0.1], [0, -0.85], [0.35, -0.1], [1, -0.6], [1, 0.4]]) ctx.lineTo(x + q * a, by + q * b);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function arm(ctx, x0, y0, x1, y1, width, sleeve, edge, skin) {
  const bx = (x0 + x1) / 2 + (x0 < x1 ? -1 : 1) * 18, by = (y0 + y1) / 2 - 10;
  const short = Math.min(0.12, (width * 0.35) / (Math.hypot(x1 - x0, y1 - y0) || 1));
  ctx.lineCap = 'round';
  for (const [col, lw] of [[edge, width + 4], [sleeve, width]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(bx, by, x1 + (x0 - x1) * short, y1 + (y0 - y1) * short);
    ctx.stroke();
  }
  ctx.fillStyle = skin;
  ctx.strokeStyle = '#8a5b42';
  ctx.lineWidth = 2;
  blob(ctx, x1, y1, width * 0.58, width * 0.48); ctx.fill(); ctx.stroke();
  for (const d of [-0.3, 0, 0.3]) { blob(ctx, x1 + d * width, y1 + (y1 > y0 ? 1 : -1) * width * 0.4, width * 0.15, width * 0.26); ctx.fill(); ctx.stroke(); }
}

function drawPieces(ctx, L, gp, V) {
  const a = V.anim;
  for (let r = SIZE - 1; r >= 0; r--) for (let c = 0; c < SIZE; c++) {
    const cell = V.board[r][c];
    if (!cell || (a && a.to[0] === r && a.to[1] === c)) continue;
    const p = spot(L, r, c), held = V.lift && V.lift[0] === r && V.lift[1] === c;
    drawDisc(ctx, L, p.x, p.y, p.k, cell, { up: held ? L.wide * 0.03 * p.k : 0 });
  }
  // The jump they pretended not to see
  if (V.reveal) {
    const j = V.reveal.jump, pulse = 0.5 + 0.5 * Math.sin(V.clock * 6), hers = V.reveal.kind === 'feed';
    const f = spot(L, ...j.from), t = spot(L, ...j.to), q = spot(L, ...j.cap);
    for (const sq of [j.from, j.cap, j.to]) {
      ctx.strokeStyle = `rgba(255,214,92,${0.65 + pulse * 0.35})`;
      ctx.lineWidth = 5;
      squareQuad(ctx, L, ...sq); ctx.stroke();
    }
    if (!V.board[j.from[0]][j.from[1]]) drawDisc(ctx, L, f.x, f.y, f.k, hers ? 'g' : 'p', { ghost: 0.6 });
    const top = Math.min(f.y, t.y) - L.wide * 0.1;
    for (const [col, lw] of [['#5c3412', 11], ['#ffd65c', 6]]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.x, f.y - 8); ctx.quadraticCurveTo(q.x, top, t.x, t.y - 8); ctx.stroke();
      const way = Math.atan2(t.y - 8 - top, t.x - q.x), n = 15;
      ctx.beginPath();
      ctx.moveTo(t.x - Math.cos(way - 0.6) * n, t.y - 8 - Math.sin(way - 0.6) * n);
      ctx.lineTo(t.x, t.y - 8);
      ctx.lineTo(t.x - Math.cos(way + 0.6) * n, t.y - 8 - Math.sin(way + 0.6) * n);
      ctx.stroke();
    }
  }
  let hand = null, mine = false;
  if (a) {
    const t = Math.min(1, a.t), ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    const to = spot(L, ...a.to), from = a.from[0] < 0 ? { x: L.cx + L.wide * 0.6, y: L.nearY + 30, k: 1 } : spot(L, ...a.from);
    const x = from.x + (to.x - from.x) * ease, y = from.y + (to.y - from.y) * ease, k = from.k + (to.k - from.k) * ease;
    const up = Math.sin(t * Math.PI) * L.wide * (a.hop ? 0.09 : 0.03);
    drawDisc(ctx, L, x, y, k, a.piece, { up });
    hand = { x, y: y - up, k }; mine = a.hers;
  } else if (V.lift) {
    const p = spot(L, ...V.lift);
    hand = { ...p, y: p.y - L.wide * 0.03 * p.k };
  }
  const man = gp === 'Grandpa';
  if (hand && mine) arm(ctx, hand.x + (L.cx + 70 - hand.x) * 0.6, L.lipY + 60, hand.x + 4, hand.y + 15, 30, SLEEVE[L.age], '#3d281c', '#f8d3b4');
  else if (hand) arm(ctx, L.cx + 86 * L.s, L.tableY + 8, hand.x + 8, hand.y - 20 * hand.k, 30 * Math.min(1.2, L.s), man ? '#c08a3e' : '#9b86b3', man ? '#7d5520' : '#5f4d78', '#f0c4a5');
}

function biscuit(ctx, x, y, r, kind, turn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = 'rgba(40,20,8,0.25)';
  blob(ctx, 4, 7, r, r * 0.9); ctx.fill();
  ctx.fillStyle = kind ? '#5a3624' : '#c58749';
  ctx.strokeStyle = '#4e2f1a';
  ctx.lineWidth = 2.4;
  blob(ctx, 0, 0, r, r * 0.92); ctx.fill(); ctx.stroke();
  ctx.fillStyle = kind ? '#7c5038' : '#8f5a2a';
  for (const [dx, dy] of [[-0.45, -0.3], [0.1, -0.5], [0.5, -0.1], [-0.1, 0.05], [-0.5, 0.35], [0.3, 0.45]]) { blob(ctx, dx * r, dy * r, r * 0.09, r * 0.09); ctx.fill(); }
  ctx.restore();
}

function drawProps(ctx, L, V) {
  // The teapot, which is suddenly fascinating
  const { x, y, r } = L.tea, keen = V.mood === 'fib';
  ctx.save();
  ctx.translate(x, y);
  if (keen) { ctx.fillStyle = `rgba(255,232,150,${0.3 + 0.15 * Math.sin(V.clock * 5)})`; blob(ctx, 0, 0, r * 1.9, r * 1.6); ctx.fill(); }
  ctx.fillStyle = 'rgba(56,32,16,0.25)';
  blob(ctx, 4, r * 0.75, r * 1.2, r * 0.35); ctx.fill();
  ctx.strokeStyle = '#2f5547';
  ctx.lineWidth = r * 0.17;
  ctx.beginPath(); ctx.arc(-r * 0.95, -r * 0.05, r * 0.42, Math.PI * 0.5, Math.PI * 1.6); ctx.stroke();
  ctx.fillStyle = '#4b765f';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(r * 0.7, r * 0.3); ctx.quadraticCurveTo(r * 1.3, r * 0.1, r * 1.5, -r * 0.55); ctx.lineTo(r * 1.25, -r * 0.6); ctx.quadraticCurveTo(r * 1.05, -r * 0.2, r * 0.6, -r * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  blob(ctx, 0, 0, r, r * 0.84); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5f8f76';
  blob(ctx, 0, -r * 0.66, r * 0.52, r * 0.2); ctx.fill(); ctx.stroke();
  blob(ctx, 0, -r * 0.94, r * 0.15, r * 0.14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f6efe0';
  for (let i = 0; i < 5; i++) { const q = i * Math.PI * 0.4; blob(ctx, Math.cos(q) * r * 0.24, r * 0.06 + Math.sin(q) * r * 0.24, r * 0.12, r * 0.12); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,252,244,0.6)';
  ctx.lineWidth = 3;
  const sway = keen ? 0 : Math.sin(V.clock * 2.4) * 6;
  ctx.beginPath(); ctx.moveTo(r * 1.42, -r * 0.7); ctx.quadraticCurveTo(r * 1.5 + sway, -r * 1.2, r * 1.36 - sway, -r * 1.7); ctx.stroke();
  ctx.restore();

  // The plate, and biscuits the size of her head
  const p = L.plate;
  ctx.fillStyle = 'rgba(56,32,16,0.25)';
  blob(ctx, p.x + 5, p.y + 11, p.r * 1.08, p.r * 0.6); ctx.fill();
  ctx.fillStyle = '#faf3e4';
  ctx.strokeStyle = '#8b745d';
  ctx.lineWidth = 2.6;
  blob(ctx, p.x, p.y, p.r * 1.06, p.r * 0.58); ctx.fill(); ctx.stroke();
  if (!V.spilled) { biscuit(ctx, p.x - p.r * 0.38, p.y - p.r * 0.16, p.r * 0.44, 0, 0.2); biscuit(ctx, p.x + p.r * 0.36, p.y - p.r * 0.14, p.r * 0.44, 1, 1); }
  biscuit(ctx, p.x, p.y - p.r * 0.34, p.r * 0.46, 0, 2);
}

// Biscuits rolling right across the board, in the way.
function drawRolling(ctx, L, V) {
  if (!(V.rolling > 0)) return;
  const t = 1 - V.rolling;
  for (let i = 0; i < 5; i++) {
    const q = t * 1.5 - i * 0.11;
    if (q <= 0 || q >= 1.1) continue;
    const r = L.wide * (0.085 + (i % 3) * 0.018);
    const x = L.plate.x + (L.cx - L.wide * 0.72 - L.plate.x) * q;
    const y = L.nearY - L.high * (0.12 + i * 0.19) - Math.abs(Math.sin(q * 11 + i)) * 12;
    biscuit(ctx, x, y, r, i % 2, -q * 11 - i);
  }
}

// The near edge of the table, as high as her chin, and her two hands on it.
function drawEdge(ctx, L, V) {
  const grad = ctx.createLinearGradient(0, L.lipY, 0, L.h);
  grad.addColorStop(0, '#8a5a33');
  grad.addColorStop(0.3, '#5f3b20');
  grad.addColorStop(1, '#3a2313');
  ctx.fillStyle = grad;
  ctx.fillRect(0, L.lipY, L.w, L.h - L.lipY);
  ctx.fillStyle = '#e3b988';
  ctx.fillRect(0, L.lipY - 3, L.w, 9);
  ctx.fillStyle = 'rgba(30,15,6,0.3)';
  ctx.fillRect(0, L.lipY + 6, L.w, 7);
  const big = L.portrait ? 0.8 : 1, gap = L.portrait ? L.w * 0.3 : 235;
  const reach = V.mood === 'hug' ? 1 : 0;
  for (const q of [-1, 1]) {
    if (reach) { arm(ctx, L.cx + q * gap, L.h + 10, L.cx + q * 62 * L.s, L.tableY + 12, 40 * big, SLEEVE[L.age], '#3d281c', '#f8d3b4'); continue; }
    if (q === 1 && V.anim?.hers) continue;
    const x = L.cx + q * gap, y = L.lipY + 2;
    ctx.fillStyle = SLEEVE[L.age];
    ctx.strokeStyle = '#3d281c';
    ctx.lineWidth = 2.4;
    rrect(ctx, x - 25 * big, y + 20 * big, 50 * big, 110 * big, 14 * big); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f8d3b4';
    ctx.strokeStyle = '#8a5b42';
    ctx.lineWidth = 2;
    rrect(ctx, x - 21 * big, y - 4 * big, 42 * big, 30 * big, 12 * big); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 4; i++) { rrect(ctx, x + (-20 + i * 10.4) * big, y - 12 * big, 9.6 * big, 20 * big, 4.8 * big); ctx.fill(); ctx.stroke(); }
  }
}

function bubble(ctx, L, text, x, y, mine) {
  ctx.save();
  ctx.font = '600 15px Georgia, serif';
  const most = Math.min(290, L.portrait ? L.w - 24 : L.w * 0.25), lines = wrapLines(ctx, text, most - 28), lh = 20;
  const bw = Math.max(96, ...lines.map((l) => ctx.measureText(l).width + 30)), bh = lines.length * lh + 18;
  const bx = Math.max(10, Math.min(L.w - bw - 10, mine || L.portrait ? x - bw / 2 : x)), by = mine ? y - bh : y;
  ctx.fillStyle = 'rgba(62,40,22,0.18)';
  rrect(ctx, bx + 3, by + 4, bw, bh, 12); ctx.fill();
  ctx.fillStyle = mine ? '#fff0e0' : '#fffbf0';
  ctx.strokeStyle = mine ? SLEEVE[L.age] : '#5e4430';
  ctx.lineWidth = 2.4;
  rrect(ctx, bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#332319';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((ln, i) => ctx.fillText(ln, bx + 15, by + 10 + (i + 0.5) * lh));
  ctx.restore();
}

function pill(ctx, x, y, w, text) {
  ctx.fillStyle = 'rgba(54,34,20,0.84)';
  rrect(ctx, x, y, w, 34, 17); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 17);
}

function drawNotices(ctx, L, V) {
  pill(ctx, 10, 10, 152, `Her chair · Age ${L.age}`);
  if (!V.review) {
    // Three looks, as three open eyes
    ctx.fillStyle = 'rgba(54,34,20,0.84)';
    rrect(ctx, 170, 10, 112, 34, 17); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const x = 194 + i * 32, left = i < V.looks;
      ctx.strokeStyle = left ? '#fff3d6' : 'rgba(255,240,212,0.45)';
      ctx.lineWidth = 2;
      if (left) {
        ctx.fillStyle = '#fffaf0'; blob(ctx, x, 27, 11, 7.5); ctx.fill();
        ctx.fillStyle = '#3f2818'; blob(ctx, x, 26, 4.5, 4.5); ctx.fill();
      } else { ctx.beginPath(); ctx.arc(x, 22, 10, 0.5, Math.PI - 0.5); ctx.stroke(); }
    }
  }
  // While you can still look up, a ring runs down around their face
  if (V.window > 0) {
    const f = L.face;
    ctx.strokeStyle = 'rgba(255,246,214,0.5)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#d9542f';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(0.999, V.window)); ctx.stroke();
  }
  if (V.caption) {
    ctx.font = '600 13px "Trebuchet MS", sans-serif';
    const lines = wrapLines(ctx, V.caption, Math.min(L.w - 50, 520)), cw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 34, ch = lines.length * 18 + 12;
    const y = L.portrait ? L.lipY + 14 : Math.min(L.h - 70 - ch, L.lipY - 6);
    ctx.fillStyle = 'rgba(46,28,16,0.86)';
    rrect(ctx, L.cx - cw / 2, y, cw, ch, 13); ctx.fill();
    ctx.fillStyle = '#fff4dc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, L.cx, y + 6 + (i + 0.5) * 18));
  }
}

export function drawHerSide(ctx, L, gp, V) {
  ctx.save();
  ctx.lineCap = 'butt';
  drawRoom(ctx, L, V);
  drawGrandparent(ctx, L, gp, V);
  drawTable(ctx, L, V);
  drawProps(ctx, L, V);
  drawPieces(ctx, L, gp, V);
  drawRolling(ctx, L, V);
  drawEdge(ctx, L, V);
  if (V.swinging) return ctx.restore();
  if (V.speech) bubble(ctx, L, V.speech, L.portrait ? L.cx : L.cx + 84 * L.s, L.portrait ? L.tableY - 62 : L.headY - 44 * L.s, false);
  if (V.mine) bubble(ctx, L, V.mine, L.portrait ? L.cx - 60 : L.cx - L.wide * 0.5 - 70, L.lipY - 24, true);
  drawNotices(ctx, L, V);
  ctx.restore();
}
