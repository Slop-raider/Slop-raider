// Illustrated Canvas 2D renderer for Going Up!
// Uses standard Canvas 2D path/shape calls so it renders identically in browsers
// and in tools/recorder.mjs + tools/paint.py.
import {
  CHAR_BY_ID, FLOOR_BY_ID, ITEM_BY_ID, LIGHT_BY_ID, MAX_SLOTS, ROOM_BY_ID,
} from './catalog.mjs';

function rrect(ctx, x, y, w, h, r = 8) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// Computes responsive cab & slot geometry for both desktop landscape and mobile portrait.
export function computeLayout(W, H, mode = 'ride') {
  const padTop = 10;
  const portrait = H > W * 1.15;
  const hudReserve = mode === 'builder' ? Math.max(280, Math.round(H * 0.48)) : mode === 'lobby' ? 126 : 122;
  const availH = Math.max(260, H - padTop - hudReserve);
  const availW = Math.max(280, W - 18);
  const cabW = Math.min(availW, Math.max(320, Math.min(780, availH * 1.22)));
  const maxAspectH = portrait ? cabW * 1.38 : cabW * 0.94;
  const cabH = Math.min(availH, Math.max(280, maxAspectH));
  const cabX = Math.round((W - cabW) / 2);
  const cabY = Math.round(padTop + Math.max(0, (availH - cabH) / 2));

  const headerH = Math.round(clamp(cabH * 0.16, 66, 98));
  const doorPadX = Math.round(cabW * 0.065);
  const doorY = cabY + headerH + 6;
  const doorH = Math.round(cabH * (mode === 'builder' ? 0.72 : 0.48));
  const doorW = cabW - doorPadX * 2;
  const doorRect = { x: cabX + doorPadX, y: doorY, w: doorW, h: doorH };

  const floorY = doorY + doorH;
  const floorH = cabY + cabH - floorY - 8;

  // 6 passenger slots across the cab floor with subtle depth arc
  const slots = [];
  const innerL = cabX + cabW * 0.095;
  const innerW = cabW * 0.81;
  const step = innerW / (MAX_SLOTS - 1);
  for (let i = 0; i < MAX_SLOTS; i++) {
    const u = i / (MAX_SLOTS - 1);
    const arc = Math.sin(u * Math.PI); // deeper in center, closer at edges
    const sx = innerL + i * step;
    const sy = floorY + floorH * (0.64 - arc * 0.11);
    const rx = Math.max(20, Math.min(44, step * 0.44));
    slots.push({ i, x: sx, y: sy, r: rx });
  }

  return { W, H, cabX, cabY, cabW, cabH, headerH, doorRect, floorY, floorH, slots };
}

// ---------- Floor Diorama (seen through open doors) ----------
export function drawDiorama(ctx, rect, floor, t, { waiting = null, boardProgress = 0, showBubble = true, slamSquish = 0 } = {}) {
  const { x, y, w, h } = rect;
  const room = ROOM_BY_ID[floor?.room] || ROOM_BY_ID.swamp;
  const fmat = FLOOR_BY_ID[floor?.floorMat] || FLOOR_BY_ID.carpet;
  const light = LIGHT_BY_ID[floor?.light] || LIGHT_BY_ID.fluorescent;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const horizon = y + h * 0.67;

  // 1. Room wall gradient
  const wallG = ctx.createLinearGradient(x, y, x, horizon);
  wallG.addColorStop(0, room.bg1);
  wallG.addColorStop(1, room.bg2);
  ctx.fillStyle = wallG;
  ctx.fillRect(x, y, w, horizon - y + 2);

  // Room-specific architectural backdrop details
  drawRoomDetails(ctx, x, y, w, horizon - y, room.id, t);

  // 2. Floor surface trapezoid
  drawFloorSurface(ctx, x, horizon, w, y + h - horizon, fmat, t);

  // Baseboard seam
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(x, horizon - 2, w, 4);

  // 3. Objects (up to 3) positioned nicely around the waiting passenger
  const objs = Array.isArray(floor?.objects) ? floor.objects : [];
  const objSpots = [
    { ox: x + w * 0.21, oy: horizon + (y + h - horizon) * 0.22, s: h * 0.0042 },
    { ox: x + w * 0.79, oy: horizon + (y + h - horizon) * 0.22, s: h * 0.0042 },
    { ox: x + w * 0.36, oy: horizon + (y + h - horizon) * 0.06, s: h * 0.0036 },
  ];
  objs.forEach((oid, idx) => {
    const sp = objSpots[idx % objSpots.length];
    if (oid === 'disco_ball') {
      drawObject(ctx, oid, x + w * 0.22, y + h * 0.14, sp.s * 1.1, t);
    } else if (oid === 'neon_sign') {
      drawObject(ctx, oid, x + w * (idx === 0 ? 0.24 : 0.78), y + h * 0.34, sp.s * 1.0, t);
    } else {
      drawObject(ctx, oid, sp.ox, sp.oy, sp.s, t);
    }
  });

  // 4. Waiting passenger
  if (waiting) {
    const stepForward = clamp(boardProgress, 0, 1);
    const px = x + w * 0.5 + (slamSquish > 0 ? Math.sin(t * 45) * 4 * slamSquish : 0);
    const py = horizon + (y + h - horizon) * (0.48 + stepForward * 0.34);
    const scale = (h / 250) * (0.86 + stepForward * 0.22);
    const mood = slamSquish > 0.2 ? 'angry' : stepForward > 0.55 ? 'happy' : 'neutral';
    drawPassenger(ctx, px, py, scale, waiting.char, waiting.item, t, { mood, bob: 1 });

    if (showBubble && waiting.line) {
      drawSpeechBubble(ctx, x + w * 0.5, y + Math.max(24, h * 0.15), w * 0.84, waiting.line, waiting);
    }
  }

  // 5. Lighting mood overlay
  drawLightMood(ctx, x, y, w, h, light, t);

  ctx.restore();
}

function drawRoomDetails(ctx, x, y, w, h, id, t) {
  if (id === 'swamp') {
    // Distant cypress silhouettes & mist
    ctx.fillStyle = 'rgba(12,26,18,0.6)';
    for (let i = 0; i < 6; i++) {
      const tx = x + w * (0.08 + i * 0.18);
      ctx.fillRect(tx - 6, y, 12, h);
      ctx.beginPath();
      ctx.moveTo(tx - 16, y + h);
      ctx.lineTo(tx, y + h * 0.6);
      ctx.lineTo(tx + 16, y + h);
      ctx.fill();
    }
    // Cattails
    ctx.strokeStyle = '#4e7a48';
    ctx.lineWidth = 2;
    for (const u of [0.14, 0.28, 0.72, 0.88]) {
      const cx = x + w * u;
      ctx.beginPath();
      ctx.moveTo(cx, y + h);
      ctx.quadraticCurveTo(cx + Math.sin(t + u * 9) * 5, y + h * 0.6, cx + 3, y + h * 0.38);
      ctx.stroke();
      ctx.fillStyle = '#5c3c24';
      rrect(ctx, cx, y + h * 0.35, 6, 16, 3);
      ctx.fill();
    }
    // Fireflies
    for (let i = 0; i < 7; i++) {
      const fx = x + w * ((0.12 + i * 0.13 + Math.sin(t * 0.7 + i) * 0.03) % 1);
      const fy = y + h * (0.2 + ((i * 37) % 55) / 100) + Math.cos(t * 1.4 + i) * 6;
      const a = 0.35 + 0.55 * Math.abs(Math.sin(t * 2 + i * 1.7));
      ctx.fillStyle = `rgba(210,255,140,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'office') {
    // Ceiling tiles + cubicle dividers + clock
    ctx.fillStyle = '#e7e4d8';
    ctx.fillRect(x, y, w, h * 0.14);
    ctx.fillStyle = '#f8ffff';
    ctx.fillRect(x + w * 0.18, y + h * 0.04, w * 0.24, 5);
    ctx.fillRect(x + w * 0.58, y + h * 0.04, w * 0.24, 5);
    // Cubicle partition wall
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(x + w * 0.05, y + h * 0.45, w * 0.9, h * 0.55);
    ctx.strokeStyle = '#6c7580';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + w * 0.05, y + h * 0.45, w * 0.9, h * 0.55);
    // Wall clock
    const cx = x + w * 0.5, cy = y + h * 0.27;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3d4650';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - 8);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 6, cy + 2);
    ctx.stroke();
  } else if (id === 'beach') {
    // Sun & ocean horizon
    ctx.fillStyle = '#fff0a8';
    ctx.beginPath();
    ctx.arc(x + w * 0.78, y + h * 0.24, 20, 0, Math.PI * 2);
    ctx.fill();
    // Ocean band
    ctx.fillStyle = '#1d82b0';
    ctx.fillRect(x, y + h * 0.64, w, h * 0.36);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const wy = y + h * (0.72 + i * 0.08);
      const shift = Math.sin(t * 1.6 + i) * 10;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.1 + shift, wy);
      ctx.lineTo(x + w * 0.38 + shift, wy);
      ctx.moveTo(x + w * 0.58 - shift, wy);
      ctx.lineTo(x + w * 0.88 - shift, wy);
      ctx.stroke();
    }
  } else if (id === 'disco') {
    // Neon equalizer bars
    const cols = 12;
    const bw = w / cols;
    for (let i = 0; i < cols; i++) {
      const bh = h * (0.18 + 0.38 * Math.abs(Math.sin(t * 3.2 + i * 0.8)));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,70,210,0.34)' : 'rgba(60,240,255,0.30)';
      ctx.fillRect(x + i * bw + 3, y + h - bh, bw - 6, bh);
    }
  } else if (id === 'corridor') {
    // Perspective receding walls
    ctx.strokeStyle = 'rgba(255,230,190,0.22)';
    ctx.lineWidth = 2;
    const rx = x + w * 0.25, ry = y + h * 0.18, rw = w * 0.5, rh = h * 0.82;
    ctx.fillStyle = '#151211';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(rx, ry);
    ctx.moveTo(x + w, y); ctx.lineTo(rx + rw, ry);
    ctx.stroke();
    // Hanging ceiling bulb
    ctx.strokeStyle = '#6e655c';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y + h * 0.22);
    ctx.stroke();
    ctx.fillStyle = '#ffdf96';
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h * 0.24, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'ballroom') {
    // Gold wainscoting & velvet drapes
    ctx.fillStyle = '#7c1a2d';
    ctx.fillRect(x, y, w * 0.16, h);
    ctx.fillRect(x + w * 0.84, y, w * 0.16, h);
    ctx.strokeStyle = '#e5bc65';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + w * 0.22, y + h * 0.18, w * 0.56, h * 0.68);
    // Chandelier
    const cx = x + w * 0.5, cy = y + h * 0.14;
    ctx.strokeStyle = '#e5bc65';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, y); ctx.lineTo(cx, cy + 12);
    ctx.moveTo(cx - 26, cy + 8); ctx.quadraticCurveTo(cx, cy + 18, cx + 26, cy + 8);
    ctx.stroke();
    for (const dx of [-24, 0, 24]) {
      ctx.fillStyle = '#fff1b8';
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'greenhouse') {
    // Glass pane mullions & hanging vines
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (w * i) / 6, y);
      ctx.lineTo(x + (w * i) / 6, y + h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.45);
    ctx.lineTo(x + w, y + h * 0.45);
    ctx.stroke();
    ctx.fillStyle = '#2d6e46';
    for (let i = 0; i < 7; i++) {
      const vx = x + w * (0.08 + i * 0.14);
      const len = 18 + (i % 3) * 14;
      ctx.beginPath();
      ctx.ellipse(vx, y + len * 0.5, 8, len * 0.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'aquarium') {
    // Swimming fish silhouettes & rising bubbles
    for (let i = 0; i < 5; i++) {
      const fx = x + ((w * 0.2 * i + t * (16 + i * 5)) % (w + 40)) - 20;
      const fy = y + h * (0.2 + i * 0.15) + Math.sin(t * 2 + i) * 4;
      ctx.fillStyle = i % 2 ? 'rgba(255,190,90,0.7)' : 'rgba(130,240,255,0.65)';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx - 10, fy); ctx.lineTo(fx - 17, fy - 5); ctx.lineTo(fx - 17, fy + 5); ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(200,250,255,0.5)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) {
      const bx = x + w * (0.1 + i * 0.11);
      const by = y + h - ((t * 22 + i * 29) % h);
      ctx.beginPath();
      ctx.arc(bx, by, 3 + (i % 3), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (id === 'laundromat') {
    // Row of spinning front-load washing machines
    const count = 4;
    const mw = Math.min(54, (w * 0.84) / count);
    const startX = x + (w - mw * count) / 2;
    for (let i = 0; i < count; i++) {
      const mx = startX + i * mw + 2;
      const my = y + h * 0.42;
      const mh = h * 0.58;
      ctx.fillStyle = '#f2f5f7';
      ctx.fillRect(mx, my, mw - 4, mh);
      ctx.strokeStyle = '#7e939e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mx, my, mw - 4, mh);
      const cx = mx + (mw - 4) / 2, cy = my + mh * 0.56, r = Math.min(mw * 0.3, mh * 0.28);
      ctx.fillStyle = '#488ba8';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b9c8d0';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Spinning swirl
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      const ang = t * (4 + i) + i;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.55, ang, ang + 2.1);
      ctx.stroke();
    }
  } else if (id === 'rooftop') {
    // Fluffy clouds + railing
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    for (let i = 0; i < 4; i++) {
      const cx = x + ((w * 0.28 * i + t * 8) % (w + 60)) - 30;
      const cy = y + h * (0.24 + (i % 2) * 0.16);
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.arc(cx + 16, cy - 4, 20, 0, Math.PI * 2);
      ctx.arc(cx + 34, cy, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#4a4e57';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.72); ctx.lineTo(x + w, y + h * 0.72);
    for (let i = 0; i <= 8; i++) {
      const rx = x + (w * i) / 8;
      ctx.moveTo(rx, y + h * 0.72); ctx.lineTo(rx, y + h);
    }
    ctx.stroke();
  }
}

function drawFloorSurface(ctx, x, y, w, h, fmat, t) {
  ctx.fillStyle = fmat.c1;
  ctx.fillRect(x, y, w, h);

  if (fmat.id === 'carpet') {
    // Corporate office carpet speckles & tile grid
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (w * i) / 6, y);
      ctx.lineTo(x + (w * i) / 6 + (i - 3) * 18, y + h);
      ctx.stroke();
    }
    ctx.fillStyle = fmat.c2;
    for (let i = 0; i < 42; i++) {
      ctx.fillRect(x + ((i * 53) % w), y + ((i * 29) % Math.max(10, h)), 3, 2);
    }
  } else if (fmat.id === 'mud') {
    // Swamp puddles
    ctx.fillStyle = '#243c29';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.3, y + h * 0.55, w * 0.16, h * 0.22, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.72, y + h * 0.68, w * 0.14, h * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,210,140,0.35)';
    ctx.lineWidth = 1.5;
    const rr = 4 + ((t * 10) % 14);
    ctx.beginPath();
    ctx.ellipse(x + w * 0.3, y + h * 0.55, rr, rr * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fmat.id === 'sand') {
    ctx.fillStyle = fmat.c2;
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.arc(x + ((i * 61) % w), y + ((i * 23) % Math.max(8, h)), 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fmat.id === 'disco_tile') {
    const cols = 8, rows = 3;
    const colors = ['#ff4fd8', '#38e8ff', '#ffe249', '#9c5cff'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = (r * 3 + c + Math.floor(t * 2)) % colors.length;
        ctx.fillStyle = (r + c) % 2 === 0 ? colors[idx] : '#1c1236';
        ctx.globalAlpha = (r + c) % 2 === 0 ? 0.68 : 0.95;
        ctx.fillRect(x + (c * w) / cols + 1, y + (r * h) / rows + 1, w / cols - 2, h / rows - 2);
      }
    }
    ctx.globalAlpha = 1;
  } else if (fmat.id === 'checker') {
    const cols = 8, rows = 3;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? fmat.c1 : fmat.c2;
        ctx.fillRect(x + (c * w) / cols, y + (r * h) / rows, w / cols + 1, h / rows + 1);
      }
    }
  } else if (fmat.id === 'velvet') {
    ctx.fillStyle = '#e5bc65';
    ctx.fillRect(x + w * 0.14, y, 4, h);
    ctx.fillRect(x + w * 0.86 - 4, y, 4, h);
  } else if (fmat.id === 'grass') {
    ctx.strokeStyle = fmat.c2;
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const gx = x + ((i * 47 + 12) % w);
      const gy = y + 8 + ((i * 19) % Math.max(8, h - 10));
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 7);
      ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 6);
      ctx.stroke();
    }
  } else if (fmat.id === 'concrete') {
    ctx.fillStyle = 'rgba(40,55,70,0.35)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.52, y + h * 0.65, w * 0.22, h * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawObject(ctx, id, ox, oy, s, t) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);

  if (id === 'photocopier') {
    ctx.fillStyle = '#d8d5cb';
    rrect(ctx, -28, -46, 56, 46, 4); ctx.fill();
    ctx.strokeStyle = '#6d6b64'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.fillRect(-24, -46, 48, 8);
    // Glowing scan line
    const scanX = -20 + ((t * 36) % 40);
    ctx.fillStyle = '#66ffaa';
    ctx.fillRect(scanX, -44, 5, 4);
    ctx.fillStyle = '#f8f8f5';
    ctx.fillRect(-22, -26, 20, 12);
    ctx.fillStyle = '#474c54';
    ctx.fillRect(8, -32, 14, 8);
  } else if (id === 'mystery_door') {
    ctx.fillStyle = '#4a3122';
    rrect(ctx, -22, -68, 44, 68, 3); ctx.fill();
    ctx.strokeStyle = '#26170e'; ctx.lineWidth = 2.5; ctx.stroke();
    // Dark crack & breathing puff
    const breath = 0.5 + 0.5 * Math.sin(t * 2.4);
    ctx.fillStyle = '#090707';
    ctx.fillRect(10, -64, 9, 62);
    // Glowing eyes in the crack
    ctx.fillStyle = '#ffe56b';
    ctx.beginPath();
    ctx.arc(13, -44, 2, 0, Math.PI * 2);
    ctx.arc(17, -44, 2, 0, Math.PI * 2);
    ctx.fill();
    // Breath cloud
    ctx.fillStyle = `rgba(220,240,255,${(0.2 + breath * 0.35).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(20 + breath * 10, -34, 6 + breath * 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'disco_ball') {
    ctx.strokeStyle = '#c8cfd8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = '#dce6f2';
    ctx.beginPath(); ctx.arc(0, 14, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6c7a8c'; ctx.lineWidth = 1.2; ctx.stroke();
    // Sparkles
    for (let i = 0; i < 6; i++) {
      const a = t * 1.5 + i * 1.05;
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ff94eb';
      ctx.fillRect(Math.cos(a) * 10 - 2, 14 + Math.sin(a * 1.3) * 10 - 2, 4, 4);
    }
  } else if (id === 'water_cooler') {
    ctx.fillStyle = '#eef2f5';
    rrect(ctx, -14, -36, 28, 36, 3); ctx.fill();
    ctx.strokeStyle = '#8b99a6'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#6cc6f0';
    rrect(ctx, -12, -62, 24, 26, 8); ctx.fill();
    ctx.strokeStyle = '#3d8db5'; ctx.stroke();
    ctx.fillStyle = '#e04a4a'; ctx.fillRect(-6, -26, 4, 5);
    ctx.fillStyle = '#3b82f6'; ctx.fillRect(2, -26, 4, 5);
  } else if (id === 'palm_tree') {
    ctx.strokeStyle = '#7a5233'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -32, 4, -64); ctx.stroke();
    ctx.fillStyle = '#3d8c40';
    for (const ang of [-2.4, -1.7, -0.7, -0.1, 0.5]) {
      ctx.save();
      ctx.translate(4, -64);
      ctx.rotate(ang + Math.sin(t * 1.5 + ang) * 0.08);
      ctx.beginPath(); ctx.ellipse(18, 0, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else if (id === 'vending') {
    ctx.fillStyle = '#c83e3b';
    rrect(ctx, -22, -62, 44, 62, 4); ctx.fill();
    ctx.strokeStyle = '#6e1d1b'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#203140';
    ctx.fillRect(-16, -54, 24, 34);
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = ['#ffd166', '#72efdd', '#ff758f'][r];
      ctx.fillRect(-13, -50 + r * 10, 18, 6);
    }
    ctx.fillStyle = '#181c20';
    ctx.fillRect(-16, -14, 32, 9);
  } else if (id === 'grill') {
    ctx.strokeStyle = '#2c2f33'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-10, -24); ctx.moveTo(14, 0); ctx.lineTo(10, -24); ctx.stroke();
    ctx.fillStyle = '#222428';
    ctx.beginPath(); ctx.arc(0, -26, 20, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#ff6b35';
    ctx.fillRect(-16, -29, 32, 4);
    // Smoke puffs
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.9 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(235,235,235,${(0.55 * (1 - p)).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(Math.sin(t * 2 + i) * 6, -34 - p * 34, 6 + p * 7, 0, Math.PI * 2); ctx.fill();
    }
  } else if (id === 'cactus') {
    ctx.fillStyle = '#b55d3c';
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-18, -18); ctx.lineTo(18, -18); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3b8c4a';
    rrect(ctx, -9, -56, 18, 40, 9); ctx.fill();
    rrect(ctx, -22, -44, 14, 9, 4); ctx.fill();
    rrect(ctx, -22, -52, 8, 14, 4); ctx.fill();
    rrect(ctx, 8, -38, 14, 9, 4); ctx.fill();
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath(); ctx.arc(0, -58, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'duck_pond') {
    ctx.fillStyle = '#4cb3e8';
    ctx.beginPath(); ctx.ellipse(0, -6, 30, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a3e4ff'; ctx.lineWidth = 2; ctx.stroke();
    // Rubber duck
    const dx = Math.sin(t * 1.8) * 9;
    ctx.fillStyle = '#ffda3b';
    ctx.beginPath(); ctx.ellipse(dx, -10, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(dx + 6, -16, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7b24';
    ctx.fillRect(dx + 9, -17, 5, 3);
  } else if (id === 'piano') {
    ctx.fillStyle = '#1b1b20';
    rrect(ctx, -30, -42, 60, 26, 6); ctx.fill();
    ctx.fillRect(-26, -16, 6, 16);
    ctx.fillRect(20, -16, 6, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-24, -22, 48, 6);
    ctx.fillStyle = '#111111';
    for (let i = 0; i < 6; i++) ctx.fillRect(-20 + i * 7, -22, 3, 4);
  } else if (id === 'cone') {
    ctx.fillStyle = '#ff6d1f';
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-4, -36); ctx.lineTo(4, -36); ctx.lineTo(16, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-9, -22, 18, 6);
    ctx.fillRect(-12, -10, 24, 5);
  } else if (id === 'flamingo') {
    ctx.strokeStyle = '#555'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); ctx.stroke();
    ctx.fillStyle = '#ff6fa8';
    ctx.beginPath(); ctx.ellipse(0, -28, 14, 9, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff6fa8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(10, -30); ctx.quadraticCurveTo(18, -48, 8, -50); ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(5, -49, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'neon_sign') {
    const pulse = 0.75 + 0.25 * Math.sin(t * 5);
    ctx.fillStyle = 'rgba(20,10,30,0.8)';
    rrect(ctx, -32, -14, 64, 26, 6); ctx.fill();
    ctx.strokeStyle = `rgba(255,70,210,${pulse.toFixed(2)})`;
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#5ef2ff';
    ctx.font = '700 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OPEN', 0, -1);
  } else if (id === 'cabinet') {
    ctx.fillStyle = '#8b959e';
    rrect(ctx, -18, -54, 36, 54, 2); ctx.fill();
    ctx.strokeStyle = '#4e565e'; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.strokeRect(-14, -50 + i * 17, 28, 14);
      ctx.fillStyle = '#dde3e8';
      ctx.fillRect(-5, -45 + i * 17, 10, 4);
    }
  } else if (id === 'beanbag') {
    ctx.fillStyle = '#d9534f';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-28, -32, 0, -30);
    ctx.quadraticCurveTo(28, -32, 26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#912d2a'; ctx.lineWidth = 2; ctx.stroke();
  } else if (id === 'fern') {
    ctx.fillStyle = '#a35d3b';
    rrect(ctx, -12, -18, 24, 18, 3); ctx.fill();
    ctx.fillStyle = '#3c8f4c';
    for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) {
      ctx.save(); ctx.translate(0, -18); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, -16, 6, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawLightMood(ctx, x, y, w, h, light, t) {
  if (light.id === 'strobe') {
    const col = Math.floor(t * 2.5) % 2 === 0 ? 'rgba(255,60,210,0.16)' : 'rgba(50,230,255,0.16)';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w * (0.1 + 0.15 * Math.sin(t * 2.2)), y + h);
    ctx.lineTo(x + w * (0.45 + 0.15 * Math.sin(t * 2.2)), y + h);
    ctx.closePath();
    ctx.fill();
  } else if (light.id === 'eerie') {
    const sway = Math.sin(t * 1.5) * 18;
    const g = ctx.createRadialGradient(x + w * 0.5 + sway, y + h * 0.42, 16, x + w * 0.5, y + h * 0.5, w * 0.62);
    g.addColorStop(0, 'rgba(255,235,180,0.06)');
    g.addColorStop(1, 'rgba(5,6,12,0.58)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  } else if (light.id === 'candle') {
    const flick = 0.16 + 0.06 * Math.sin(t * 13);
    ctx.fillStyle = `rgba(255,165,60,${flick.toFixed(2)})`;
    ctx.fillRect(x, y, w, h);
  } else {
    ctx.fillStyle = light.tint;
    ctx.fillRect(x, y, w, h);
  }
}

function drawSpeechBubble(ctx, cx, cy, maxW, text, waiting) {
  ctx.save();
  const compact = maxW < 290;
  const fontSize = compact ? 10 : 12;
  const subSize = compact ? 9 : 10;
  const maxChars = compact ? 30 : 38;
  const line = text.length > maxChars ? text.slice(0, maxChars - 1) + '…' : text;
  const sub = `→ F${waiting.dest} · +$${waiting.tip} · ${waiting.weight}kg`;
  const est1 = line.length * fontSize * 0.62;
  const est2 = sub.length * subSize * 0.62;
  const bw = clamp(Math.max(est1, est2) + 24, 130, maxW);
  const bh = compact ? 34 : 38;
  const bx = cx - bw / 2;
  const by = cy - bh / 2;

  ctx.fillStyle = 'rgba(255,252,242,0.96)';
  rrect(ctx, bx, by, bw, bh, 10);
  ctx.fill();
  ctx.strokeStyle = '#3b2b1a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Pointer triangle
  ctx.fillStyle = 'rgba(255,252,242,0.96)';
  ctx.beginPath();
  ctx.moveTo(cx - 6, by + bh - 1);
  ctx.lineTo(cx, by + bh + 8);
  ctx.lineTo(cx + 6, by + bh - 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#221a12';
  ctx.font = `700 ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line, cx, by + bh * 0.34);

  ctx.fillStyle = '#9c5218';
  ctx.font = `700 ${subSize}px sans-serif`;
  ctx.fillText(sub, cx, by + bh * 0.72);
  ctx.restore();
}

// ---------- Illustrated Passengers & Carried Items ----------
export function drawPassenger(ctx, x, y, scale, charId, itemId, t, { mood = 'neutral', itemRuined = false, melted = false, bob = 1, panic = 0 } = {}) {
  ctx.save();
  const hop = panic > 0
    ? -14 - Math.abs(Math.sin(t * 16 + x)) * 12
    : Math.sin(t * (mood === 'crying' ? 14 : 3.2) + x * 0.05) * 2.2 * bob;
  const tilt = panic > 0 ? Math.sin(t * 18 + x) * 0.16 : mood === 'angry' ? Math.sin(t * 20) * 0.05 : 0;

  ctx.translate(x, y + hop);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 2 - hop * 0.4, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#261e18';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;

  if (charId === 'walrus') {
    // Plump brown walrus with whiskers & ivory tusks
    ctx.fillStyle = '#7e6a5e';
    ctx.beginPath(); ctx.ellipse(0, -28, 28, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#947e71';
    ctx.beginPath(); ctx.arc(0, -56, 19, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Flippers
    ctx.fillStyle = '#635248';
    ctx.beginPath(); ctx.ellipse(-26, -24, 7, 14, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(26, -24, 7, 14, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Tusks
    ctx.fillStyle = '#fff9ea';
    ctx.beginPath(); ctx.moveTo(-8, -48); ctx.lineTo(-10, -34); ctx.lineTo(-4, -47); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -48); ctx.lineTo(10, -34); ctx.lineTo(4, -47); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Snout pad
    ctx.fillStyle = '#ab9587';
    ctx.beginPath(); ctx.ellipse(-7, -50, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -50, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    drawFace(ctx, 0, -60, mood, panic, t, 8);
  } else if (charId === 'goat') {
    // Shaggy cream goat with curved horns & cheeky beard
    ctx.fillStyle = '#e6dfd0';
    rrect(ctx, -18, -46, 36, 34, 12); ctx.fill(); ctx.stroke();
    // Hooves
    ctx.fillStyle = '#47413a';
    ctx.fillRect(-13, -12, 7, 12); ctx.fillRect(6, -12, 7, 12);
    // Head
    ctx.fillStyle = '#efe9dc';
    ctx.beginPath(); ctx.ellipse(0, -56, 15, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Horns
    ctx.strokeStyle = '#736552'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-8, -66); ctx.quadraticCurveTo(-18, -80, -10, -82); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -66); ctx.quadraticCurveTo(18, -80, 10, -82); ctx.stroke();
    ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
    // Ears
    ctx.fillStyle = '#d9cfc0';
    ctx.beginPath(); ctx.ellipse(-18, -58, 7, 3.5, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(18, -58, 7, 3.5, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Beard
    ctx.fillStyle = '#cfc5b4';
    ctx.beginPath(); ctx.moveTo(-4, -44); ctx.lineTo(0, -36); ctx.lineTo(4, -44); ctx.closePath(); ctx.fill();
    drawFace(ctx, 0, -58, mood, panic, t, 6);
  } else if (charId === 'bride') {
    // Flowing white wedding gown & translucent veil
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(0, -58, 22, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#faf7f0';
    ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-10, -48); ctx.lineTo(10, -48); ctx.lineTo(24, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Head & hair
    ctx.fillStyle = '#5c3c28';
    ctx.beginPath(); ctx.arc(0, -63, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5cfb8';
    ctx.beginPath(); ctx.arc(0, -60, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Tiara
    ctx.fillStyle = '#ffd966';
    ctx.beginPath(); ctx.moveTo(-8, -72); ctx.lineTo(0, -79); ctx.lineTo(8, -72); ctx.closePath(); ctx.fill(); ctx.stroke();
    drawFace(ctx, 0, -60, mood, panic, t, 5.5);
  } else if (charId === 'tuba') {
    // Marching band jacket + plumed shako hat
    ctx.fillStyle = '#334d7a';
    rrect(ctx, -18, -50, 36, 40, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-10, -42); ctx.lineTo(10, -42); ctx.moveTo(-10, -34); ctx.lineTo(10, -34); ctx.stroke();
    ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
    ctx.fillStyle = '#25334f';
    ctx.fillRect(-12, -10, 9, 10); ctx.fillRect(3, -10, 9, 10);
    // Head + shako
    ctx.fillStyle = '#f0c0a0';
    ctx.beginPath(); ctx.arc(0, -60, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#203357';
    rrect(ctx, -12, -84, 24, 15, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(0, -88, 5, 0, Math.PI * 2); ctx.fill();
    drawFace(ctx, 0, -60, mood, panic, t, 5.5);
  } else if (charId === 'baby') {
    // Tiny swaddled baby in pastel onesie & bonnet
    ctx.fillStyle = '#9fd8f5';
    ctx.beginPath(); ctx.ellipse(0, -18, 15, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fad4c0';
    ctx.beginPath(); ctx.arc(0, -39, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Curl of hair
    ctx.strokeStyle = '#c48f52'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -52, 4, 0.5, 5.2); ctx.stroke();
    ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
    drawFace(ctx, 0, -39, mood, panic, t, 5);
  } else if (charId === 'bbq') {
    // Aproned BBQ Dad with chef hat & khaki shorts
    ctx.fillStyle = '#d45a3b';
    rrect(ctx, -20, -52, 40, 36, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff9f0';
    ctx.fillRect(-13, -44, 26, 28); ctx.strokeRect(-13, -44, 26, 28);
    ctx.fillStyle = '#bfa074';
    ctx.fillRect(-13, -16, 10, 16); ctx.fillRect(3, -16, 10, 16);
    ctx.fillStyle = '#ebb694';
    ctx.beginPath(); ctx.arc(0, -62, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Chef hat
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-6, -79, 8, 0, Math.PI * 2); ctx.arc(6, -79, 8, 0, Math.PI * 2); ctx.arc(0, -83, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-12, -77, 24, 7); ctx.strokeRect(-12, -77, 24, 7);
    drawFace(ctx, 0, -62, mood, panic, t, 5.5);
  } else if (charId === 'ice') {
    // Shimmering Ice Sculpture (shrinks & puddles when melted!)
    const meltH = melted ? 0.56 : 1;
    if (melted) {
      ctx.fillStyle = 'rgba(120,220,250,0.65)';
      ctx.beginPath(); ctx.ellipse(0, 1, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(165,235,255,0.88)';
    ctx.strokeStyle = '#3d99b8';
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-16, -42 * meltH);
    ctx.lineTo(-6, -72 * meltH);
    ctx.lineTo(10, -76 * meltH);
    ctx.lineTo(18, -46 * meltH);
    ctx.lineTo(20, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Ice facets
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -62 * meltH); ctx.lineTo(4, -22 * meltH);
    ctx.moveTo(8, -54 * meltH); ctx.lineTo(-8, -14 * meltH);
    ctx.stroke();
    drawFace(ctx, 0, -44 * meltH, mood, panic, t, 5.5);
  } else if (charId === 'accountant') {
    // Grey suit, glasses, nervous posture
    ctx.fillStyle = '#5c6672';
    rrect(ctx, -16, -50, 32, 38, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(-5, -50); ctx.lineTo(0, -34); ctx.lineTo(5, -50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3c434d';
    ctx.fillRect(-11, -12, 8, 12); ctx.fillRect(3, -12, 8, 12);
    ctx.fillStyle = '#f2cbb4';
    ctx.beginPath(); ctx.arc(0, -61, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Glasses
    ctx.strokeStyle = '#1f2429'; ctx.lineWidth = 2;
    ctx.strokeRect(-10, -65, 8, 6); ctx.strokeRect(2, -65, 8, 6);
    drawFace(ctx, 0, -60, mood, panic, t, 5.5);
  } else if (charId === 'mime') {
    // Striped shirt, black beret, white face
    ctx.fillStyle = '#ffffff';
    rrect(ctx, -15, -48, 30, 36, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1f1f24';
    for (let i = 0; i < 4; i++) ctx.fillRect(-14, -44 + i * 8, 28, 3.5);
    ctx.fillRect(-11, -12, 8, 12); ctx.fillRect(3, -12, 8, 12);
    ctx.fillStyle = '#fafafa';
    ctx.beginPath(); ctx.arc(0, -60, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Beret
    ctx.fillStyle = '#1d1d22';
    ctx.beginPath(); ctx.ellipse(-2, -73, 15, 6, -0.2, 0, Math.PI * 2); ctx.fill();
    drawFace(ctx, 0, -60, mood, panic, t, 5.5);
  } else if (charId === 'clown') {
    // Polka-dot jumpsuit, curly orange tufts, red nose
    ctx.fillStyle = '#ffd166';
    rrect(ctx, -18, -50, 36, 38, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(-7, -38, 4, 0, Math.PI * 2); ctx.arc(8, -28, 4, 0, Math.PI * 2); ctx.arc(-4, -22, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a9d8f';
    ctx.fillRect(-13, -12, 10, 12); ctx.fillRect(3, -12, 10, 12);
    // Hair tufts
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath(); ctx.arc(-14, -63, 7, 0, Math.PI * 2); ctx.arc(14, -63, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5ee';
    ctx.beginPath(); ctx.arc(0, -60, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    drawFace(ctx, 0, -60, mood, panic, t, 5.5);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(0, -59, 4, 0, Math.PI * 2); ctx.fill();
  }

  // Carried item held at side/chest
  if (itemId) drawCarriedItem(ctx, itemId, itemRuined, charId === 'baby' ? -18 : -32, t);

  ctx.restore();
}

function drawFace(ctx, cx, cy, mood, panic, t, eyeSep) {
  ctx.save();
  ctx.fillStyle = '#1e1915';
  ctx.strokeStyle = '#1e1915';
  ctx.lineWidth = 2;

  // Eyes
  const sideEye = mood === 'sweating' ? Math.sin(t * 1.8) * 2.5 : 0;
  if (mood === 'crying') {
    ctx.beginPath();
    ctx.moveTo(cx - eyeSep - 3, cy - 2); ctx.lineTo(cx - eyeSep + 3, cy);
    ctx.moveTo(cx + eyeSep + 3, cy - 2); ctx.lineTo(cx + eyeSep - 3, cy);
    ctx.stroke();
    // Animated blue tear streams
    ctx.fillStyle = '#4ec3ff';
    const ty = (t * 28) % 10;
    ctx.beginPath();
    ctx.arc(cx - eyeSep, cy + 3 + ty, 2.6, 0, Math.PI * 2);
    ctx.arc(cx + eyeSep, cy + 5 + ((ty + 5) % 10), 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (panic > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx - eyeSep, cy - 1, 4, 0, Math.PI * 2); ctx.arc(cx + eyeSep, cy - 1, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#111111';
    ctx.beginPath(); ctx.arc(cx - eyeSep, cy - 1, 1.5, 0, Math.PI * 2); ctx.arc(cx + eyeSep, cy - 1, 1.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(cx - eyeSep + sideEye, cy - 1, 2.3, 0, Math.PI * 2);
    ctx.arc(cx + eyeSep + sideEye, cy - 1, 2.3, 0, Math.PI * 2);
    ctx.fill();
    if (mood === 'angry') {
      ctx.beginPath();
      ctx.moveTo(cx - eyeSep - 4, cy - 6); ctx.lineTo(cx - eyeSep + 3, cy - 3);
      ctx.moveTo(cx + eyeSep + 4, cy - 6); ctx.lineTo(cx + eyeSep - 3, cy - 3);
      ctx.stroke();
    }
  }

  // Mouth
  if (panic > 0) {
    ctx.fillStyle = '#70161e';
    ctx.beginPath(); ctx.ellipse(cx, cy + 6, 4.5, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (mood === 'crying' || mood === 'angry') {
    ctx.beginPath(); ctx.arc(cx, cy + 8, 4.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else if (mood === 'happy') {
    ctx.beginPath(); ctx.arc(cx, cy + 3, 5, 0.15, Math.PI - 0.15); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - 4, cy + 5); ctx.lineTo(cx + 4, cy + 5); ctx.stroke();
  }

  // Sweat drop
  if (mood === 'sweating') {
    ctx.fillStyle = '#5bd2ff';
    ctx.beginPath();
    ctx.moveTo(cx + eyeSep + 6, cy - 8);
    ctx.quadraticCurveTo(cx + eyeSep + 10, cy - 2, cx + eyeSep + 6, cy - 1);
    ctx.quadraticCurveTo(cx + eyeSep + 2, cy - 2, cx + eyeSep + 6, cy - 8);
    ctx.fill();
  }
  ctx.restore();
}

function drawCarriedItem(ctx, id, ruined, yOff, t) {
  ctx.save();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#261e18';

  if (id === 'tie') {
    ctx.fillStyle = '#d93838';
    ctx.beginPath();
    ctx.moveTo(-4, yOff - 12); ctx.lineTo(4, yOff - 12);
    ctx.lineTo(6, yOff + 6); ctx.lineTo(0, yOff + 13); ctx.lineTo(-6, yOff + 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (id === 'bouquet') {
    ctx.translate(18, yOff);
    ctx.strokeStyle = '#3c8a47'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(-5, -6); ctx.moveTo(0, 10); ctx.lineTo(5, -6); ctx.stroke();
    if (!ruined) {
      for (const [dx, dy, c] of [[-6, -9, '#ff6b9d'], [0, -13, '#ffe066'], [6, -9, '#ff94c2']]) {
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (id === 'grill_pan') {
    ctx.translate(21, yOff + 2);
    ctx.fillStyle = '#2b2d30';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff6b35'; ctx.fillRect(-8, -3, 16, 3);
    const p = (t * 1.4) % 1;
    ctx.fillStyle = `rgba(240,240,240,${(0.6 * (1 - p)).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(Math.sin(t * 4) * 3, -8 - p * 14, 4 + p * 3, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'tuba_horn') {
    ctx.translate(18, yOff - 4);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.ellipse(0, -10, 11, 6, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d49a2a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(-4, 4, 10, -1.2, 3.2); ctx.stroke();
  } else if (id === 'cake') {
    ctx.translate(19, yOff + 2);
    if (!ruined) {
      ctx.fillStyle = '#fff0d6';
      rrect(ctx, -10, -8, 20, 12, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff7aa2'; ctx.fillRect(-10, -8, 20, 4);
      ctx.fillStyle = '#ffe249'; ctx.beginPath(); ctx.arc(0, -12, 2.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#d8c5a8'; ctx.fillRect(-8, 2, 16, 3);
    }
  } else if (id === 'goldfish') {
    ctx.translate(19, yOff + 1);
    ctx.fillStyle = 'rgba(155,228,255,0.85)';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7b24';
    ctx.beginPath(); ctx.ellipse(Math.sin(t * 3) * 3, 1, 4, 2.3, 0, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'coffee') {
    ctx.translate(18, yOff + 2);
    ctx.fillStyle = '#f5efe6';
    rrect(ctx, -6, -8, 12, 14, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9c5a2d'; ctx.fillRect(-6, -3, 12, 5);
  } else if (id === 'doll') {
    ctx.translate(19, yOff + 2);
    ctx.fillStyle = '#6c4d8a';
    ctx.beginPath(); ctx.moveTo(-7, 10); ctx.lineTo(0, -4); ctx.lineTo(7, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#efe5d8';
    ctx.beginPath(); ctx.arc(0, -8, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(-2, -9, 1.3, 0, Math.PI * 2); ctx.arc(2, -9, 1.3, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'sax') {
    ctx.translate(18, yOff + 2);
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(-4, 6); ctx.arc(2, 6, 6, Math.PI, 0, true); ctx.stroke();
  } else if (id === 'taxes') {
    ctx.translate(19, yOff);
    if (!ruined) {
      ctx.fillStyle = '#faf8f0';
      ctx.fillRect(-8, -9, 16, 18); ctx.strokeRect(-8, -9, 16, 18);
      ctx.fillStyle = '#8b95a0';
      ctx.fillRect(-5, -5, 10, 2); ctx.fillRect(-5, 0, 10, 2); ctx.fillRect(-5, 5, 7, 2);
    } else {
      ctx.fillStyle = '#faf8f0';
      ctx.fillRect(-6, 4, 5, 5); ctx.fillRect(2, 6, 6, 4);
    }
  }
  ctx.restore();
}

// ---------- Main Scene Renderer ----------
export function renderScene(ctx, state, t) {
  const { W, H, mode } = state;
  const layout = computeLayout(W, H, mode);

  // Warm ambient shaft/lobby wallpaper backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1e1714');
  bg.addColorStop(1, '#120d0b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle vertical Art Deco wallpaper stripes
  ctx.fillStyle = 'rgba(218,176,104,0.04)';
  for (let sx = 0; sx < W; sx += 36) ctx.fillRect(sx, 0, 2, H);

  if (mode === 'lobby') {
    drawLobbyScene(ctx, layout, state, t);
    return layout;
  }
  if (mode === 'builder') {
    drawBuilderPreview(ctx, layout, state, t);
    return layout;
  }
  if (mode === 'replay') {
    drawReplayScene(ctx, layout, state, t);
    return layout;
  }
  drawRideScene(ctx, layout, state, t);
  return layout;
}

function drawLobbyScene(ctx, L, state, t) {
  const { cabX, cabY, cabW, cabH, doorRect } = L;
  const lobby = state.lobby;
  const rec = lobby?.record;

  // Marble elevator surround
  const frameG = ctx.createLinearGradient(cabX, cabY, cabX + cabW, cabY + cabH);
  frameG.addColorStop(0, '#4c382a');
  frameG.addColorStop(0.5, '#684e38');
  frameG.addColorStop(1, '#3b2b20');
  ctx.fillStyle = frameG;
  rrect(ctx, cabX, cabY, cabW, cabH, 16);
  ctx.fill();
  ctx.strokeStyle = '#d9b166';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Grand Brass Title Plaque
  const dialW = Math.min(260, cabW * 0.62);
  ctx.fillStyle = '#1b130e';
  rrect(ctx, cabX + (cabW - dialW) / 2, cabY + 12, dialW, 44, 12);
  ctx.fill();
  ctx.strokeStyle = '#e5bc65';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#f8dc94';
  ctx.font = '800 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOING UP?', cabX + cabW / 2, cabY + 28);
  ctx.fillStyle = '#b99d73';
  ctx.font = '700 10px sans-serif';
  const bInfo = lobby?.building;
  const floorsCount = bInfo ? `${bInfo.humanFloors} PLAYER FLOORS · ${bInfo.online} IN BUILDING` : 'GRAND LOBBY';
  ctx.fillText(floorsCount, cabX + cabW / 2, cabY + 46);

  // Brass Elevator Doors in center of lobby (crack slightly open if someone is boarding!)
  const inCab = lobby?.building?.lobbyCab?.riders?.length || 0;
  const crack = inCab > 0 ? 0.16 + 0.04 * Math.sin(t * 4) : 0;
  const lobbyDoor = { x: doorRect.x, y: cabY + 68, w: doorRect.w, h: Math.round(cabH * 0.45) };

  // Warm interior glow behind lobby doors
  ctx.fillStyle = '#332217';
  ctx.fillRect(lobbyDoor.x, lobbyDoor.y, lobbyDoor.w, lobbyDoor.h);
  drawSlidingDoors(ctx, lobbyDoor, crack, true);

  // Big Lobby Record Counter right below the doors!
  const recY = lobbyDoor.y + lobbyDoor.h + 12;
  const recH = Math.max(82, cabY + cabH - recY - 12);
  const recX = cabX + 16;
  const recW = cabW - 32;

  ctx.fillStyle = '#17110d';
  rrect(ctx, recX, recY, recW, recH, 12);
  ctx.fill();
  ctx.strokeStyle = '#d4a957';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Header strip on record board
  ctx.fillStyle = '#d4a957';
  ctx.font = '800 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('HIGHEST FLOOR EVER REACHED', recX + 14, recY + 10);

  if (rec && rec.floor > 0) {
    // Big split-flap floor number
    ctx.fillStyle = '#291e16';
    rrect(ctx, recX + 14, recY + 28, 86, 44, 8);
    ctx.fill();
    ctx.strokeStyle = '#755a34';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffdf78';
    ctx.font = '900 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`F${rec.floor}`, recX + 57, recY + 51);

    // Culprit & riders description
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const ridersStr = rec.riders?.length ? `Reached by ${rec.riders.join(', ')}` : 'Building Record';
    ctx.fillStyle = '#f4ead8';
    ctx.font = '700 13px sans-serif';
    ctx.fillText(ridersStr, recX + 112, recY + 30);

    const cause = rec.endedBy ? `Ended by ${rec.endedBy}` : 'Stepped off safely with the tips!';
    ctx.fillStyle = rec.endedBy ? '#ff997a' : '#8ce6a3';
    ctx.font = '700 12px sans-serif';
    ctx.fillText(cause.slice(0, 48), recX + 112, recY + 50);

    // Culprit portrait on a brass medallion pedestal
    if (rec.char && CHAR_BY_ID[rec.char] && recW > 290) {
      const mx = recX + recW - 56;
      const my = recY + recH * 0.56;
      ctx.fillStyle = '#291e16';
      ctx.beginPath();
      ctx.arc(mx, my, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d4a957';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawPassenger(ctx, mx, my + 24, 0.72, rec.char, null, t, { mood: rec.endedBy ? 'angry' : 'happy', bob: 0.4 });
    }

    // Brass Floor Directory Buttons strip inside bottom of record board
    const dir = lobby?.directory || [];
    if (recH > 110) {
      const stripY = recY + recH - 34;
      ctx.fillStyle = '#8c724c';
      ctx.font = '700 9px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      if (dir.length) {
        let bx = recX + 14;
        const maxBx = recX + recW - (recW > 290 ? 114 : 20);
        for (const d of dir.slice(0, 6)) {
          const tag = `F${d.floorNum} ${d.ownerName.slice(0, 7)}`;
          const bw = Math.max(66, tag.length * 6.5 + 16);
          if (bx + bw > maxBx) break;
          ctx.fillStyle = '#2a1f17';
          rrect(ctx, bx, stripY, bw, 22, 11);
          ctx.fill();
          ctx.strokeStyle = '#a88446';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#f2d99b';
          ctx.textAlign = 'center';
          ctx.fillText(tag, bx + bw / 2, stripY + 11);
          bx += bw + 6;
        }
      } else {
        ctx.fillText('BUILD YOUR OWN PERMANENT FLOOR AFTER YOUR FIRST RIDE', recX + 14, stripY + 11);
      }
    }
  } else {
    ctx.fillStyle = '#f5e6cc';
    ctx.font = '700 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('FLOOR 0 — Step in to set the building record!', recX + 14, recY + 48);
    if (recW > 300) {
      drawPassenger(ctx, recX + recW - 52, recY + recH - 16, 0.72, 'walrus', 'tie', t, { mood: 'neutral', bob: 0.4 });
    }
  }

  // Lobby cab waiting pill over doors if riders are boarding
  if (inCab > 0) {
    const names = lobby.building.lobbyCab.riders.map((r) => r.name).join(', ');
    const sec = Math.ceil(lobby.building.lobbyCab.departsIn || 0);
    ctx.fillStyle = 'rgba(20,14,10,0.88)';
    rrect(ctx, lobbyDoor.x + 16, lobbyDoor.y + lobbyDoor.h / 2 - 22, lobbyDoor.w - 32, 44, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffdf78';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffdf78';
    ctx.font = '800 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`BOARDING NOW: ${names} (${sec}s)`, lobbyDoor.x + lobbyDoor.w / 2, lobbyDoor.y + lobbyDoor.h / 2);
  }
}

function drawBuilderPreview(ctx, L, state, t) {
  const { cabX, cabY, cabW, cabH, doorRect } = L;
  const bp = state.builder;
  const fakeWaiting = {
    char: bp.char,
    item: bp.item,
    weight: CHAR_BY_ID[bp.char]?.weight || 80,
    dest: (state.lobby?.me?.floorNum || (state.lobby?.building?.humanFloors || 0) + 1) + 3,
    tip: (CHAR_BY_ID[bp.char]?.tip || 20) + 12,
    line: (bp.tiles || []).join(' ') || 'Going up?',
  };

  ctx.fillStyle = '#4c382a';
  rrect(ctx, cabX, cabY, cabW, cabH, 16);
  ctx.fill();
  ctx.strokeStyle = '#e5bc65';
  ctx.lineWidth = 3;
  ctx.stroke();

  const floorNum = state.lobby?.me?.floorNum || (state.lobby?.building?.humanFloors || 0) + 1;
  ctx.fillStyle = '#f8dc94';
  ctx.font = '800 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`FLOOR ${floorNum} · ${state.lobby?.me?.name || 'YOUR'}'S FLOOR`, cabX + cabW / 2, cabY + 24);

  const previewRect = { x: doorRect.x, y: cabY + 44, w: doorRect.w, h: cabH - 60 };
  drawDiorama(ctx, previewRect, bp, t, { waiting: fakeWaiting, boardProgress: 0.1, showBubble: true });
  drawSlidingDoors(ctx, previewRect, 0.94, false);
}

function drawReplayScene(ctx, L, state, t) {
  const { cabX, cabY, cabW, cabH, doorRect } = L;
  const rep = state.replay;
  const moment = rep.moments[rep.index];
  const floor = state.lobby?.me?.myFloor;

  ctx.fillStyle = '#453124';
  rrect(ctx, cabX, cabY, cabW, cabH, 16);
  ctx.fill();
  ctx.strokeStyle = '#e5bc65';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.fillStyle = '#f8dc94';
  ctx.font = '800 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`FLOOR ${floor?.floorNum || 1} REPLAY (${rep.index + 1}/${rep.moments.length})`, cabX + cabW / 2, cabY + 24);

  const age = (t - rep.startedAt);
  const slammed = moment?.action === 'slammed';
  const doorPos = slammed
    ? (age < 1.2 ? clamp(age / 0.45, 0, 0.9) : clamp(0.9 - (age - 1.2) * 1.4, 0, 0.9))
    : clamp(age / 0.5, 0, 0.96);
  const boardProg = slammed ? 0.1 : clamp((age - 0.7) / 1.4, 0, 0.95);
  const squish = slammed && age > 1.2 && age < 2.1 ? 1 : 0;

  const viewRect = { x: doorRect.x, y: cabY + 46, w: doorRect.w, h: Math.round(cabH * 0.56) };
  const waiting = floor ? {
    char: moment?.char || floor.char,
    item: moment?.item || floor.item,
    weight: CHAR_BY_ID[moment?.char || floor.char]?.weight || 80,
    dest: (moment?.reachedFloor || floor.floorNum) + 2,
    tip: moment?.tipEarned || 28,
    line: floor.line,
  } : null;

  if (floor) drawDiorama(ctx, viewRect, floor, t, { waiting, boardProgress: boardProg, showBubble: !slammed || age < 1.4, slamSquish: squish });
  drawSlidingDoors(ctx, viewRect, doorPos, false);

  // Caption card below doors
  const capY = viewRect.y + viewRect.h + 14;
  const capH = cabY + cabH - capY - 14;
  ctx.fillStyle = '#1b130e';
  rrect(ctx, cabX + 16, capY, cabW - 32, capH, 10);
  ctx.fill();
  ctx.strokeStyle = slammed ? '#e0635a' : '#7ae59d';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (moment) {
    const who = (moment.riders || ['Strangers']).join(', ');
    const cname = CHAR_BY_ID[moment.char]?.label || 'Passenger';
    const headline = slammed
      ? `${who} slammed the doors on your ${cname}!`
      : `${who} let your ${cname} in!${moment.argued ? ' (after an argument!)' : ''}`;
    const detail = slammed
      ? (moment.cabFull ? 'Their elevator was completely packed.' : 'They avoided eye contact and fled upstairs.')
      : moment.outcome === 'delivered'
        ? `Rode all the way to Floor ${moment.reachedFloor} and tipped $${moment.tipEarned || 25}!`
        : moment.note || `Rode up to Floor ${moment.reachedFloor}!`;

    ctx.fillStyle = '#fff5e0';
    ctx.font = '800 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(headline.slice(0, 52), cabX + cabW / 2, capY + capH * 0.36);
    ctx.fillStyle = slammed ? '#ff9c94' : '#94f2b3';
    ctx.font = '700 12px sans-serif';
    ctx.fillText(detail.slice(0, 62), cabX + cabW / 2, capY + capH * 0.68);
  }
}

function drawRideScene(ctx, L, state, t) {
  const ride = state.ride;
  if (!ride) return;
  const { cabX, cabY, cabW, cabH, headerH, doorRect, floorY, floorH, slots } = L;

  const weightRatio = ride.weight / ride.maxWeight;
  const awkwardRatio = ride.awkward / ride.maxAwkward;
  const strain = Math.max(weightRatio, awkwardRatio);
  const isDropping = ride.phase === 'dropping';

  // Camera shake from high weight, awkwardness, or screaming drop!
  let shakeX = 0, shakeY = 0;
  if (isDropping) {
    shakeX = (Math.sin(t * 53) + Math.cos(t * 37)) * 6;
    shakeY = Math.sin(t * 47) * 5;
  } else if (strain > 0.72) {
    const amp = (strain - 0.72) * 10;
    shakeX = Math.sin(t * 31) * amp;
    shakeY = Math.cos(t * 23) * amp * 0.5;
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 1. Elevator cab wood-panel outer frame
  const woodG = ctx.createLinearGradient(cabX, cabY, cabX + cabW, cabY);
  woodG.addColorStop(0, '#4f3320');
  woodG.addColorStop(0.15, '#6b472d');
  woodG.addColorStop(0.85, '#6b472d');
  woodG.addColorStop(1, '#422918');
  ctx.fillStyle = woodG;
  rrect(ctx, cabX, cabY, cabW, cabH, 16);
  ctx.fill();
  ctx.strokeStyle = isDropping ? '#ff4a4a' : '#d9b166';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 2. Top Header: Weight Gauge | Floor Dial | Awkwardness Gauge
  drawCabHeader(ctx, cabX, cabY, cabW, headerH, ride, t);

  // 3. Doorway area (Diorama behind sliding doors)
  ctx.save();
  ctx.fillStyle = '#1b1715';
  ctx.fillRect(doorRect.x, doorRect.y, doorRect.w, doorRect.h);

  if (ride.phase === 'doors_open' && ride.floorData) {
    const slamming = ride.riders.some((r) => r.doorCmd === 'close');
    drawDiorama(ctx, doorRect, ride.floorData, t, {
      waiting: ride.waiting,
      boardProgress: ride.boardProgress,
      showBubble: true,
      slamSquish: slamming ? 0.8 : 0,
    });
  } else {
    // Moving shaft shadows behind tiny center slit
    ctx.fillStyle = '#171412';
    ctx.fillRect(doorRect.x, doorRect.y, doorRect.w, doorRect.h);
  }

  drawSlidingDoors(ctx, doorRect, ride.phase === 'doors_open' ? ride.doorPos : 0, false, ride.phase === 'ascending' ? t : isDropping ? -t * 5 : 0);

  // Door frame brass trim
  ctx.strokeStyle = '#c9a155';
  ctx.lineWidth = 4;
  ctx.strokeRect(doorRect.x, doorRect.y, doorRect.w, doorRect.h);

  // Door timer bar right along top of doorway during doors_open
  if (ride.phase === 'doors_open') {
    const pct = clamp(ride.doorTimer / 5.0, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(doorRect.x + 2, doorRect.y + 2, doorRect.w - 4, 6);
    ctx.fillStyle = pct < 0.25 ? '#ff5c5c' : '#ffd86b';
    ctx.fillRect(doorRect.x + 2, doorRect.y + 2, (doorRect.w - 4) * pct, 6);
  }

  // Ascending progress banner on closed doors
  if (ride.phase === 'ascending') {
    const pct = clamp(ride.phaseTime / (ride.ascentSec || 3.5), 0, 1);
    ctx.fillStyle = 'rgba(20,14,10,0.72)';
    rrect(ctx, doorRect.x + doorRect.w * 0.22, doorRect.y + doorRect.h * 0.36, doorRect.w * 0.56, 48, 10);
    ctx.fill();
    ctx.strokeStyle = '#cfa75c';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#f8e3b2';
    ctx.font = '800 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`GOING UP TO FLOOR ${ride.targetFloor}...`, doorRect.x + doorRect.w * 0.5, doorRect.y + doorRect.h * 0.36 + 17);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rrect(ctx, doorRect.x + doorRect.w * 0.28, doorRect.y + doorRect.h * 0.36 + 31, doorRect.w * 0.44, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    rrect(ctx, doorRect.x + doorRect.w * 0.28, doorRect.y + doorRect.h * 0.36 + 31, doorRect.w * 0.44 * pct, 7, 3);
    ctx.fill();
  }

  // Screaming drop banner!
  if (isDropping) {
    ctx.fillStyle = 'rgba(180,20,25,0.82)';
    rrect(ctx, doorRect.x + 18, doorRect.y + doorRect.h * 0.3, doorRect.w - 36, 62, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AAAAHHHHH!! DROPPING!', doorRect.x + doorRect.w / 2, doorRect.y + doorRect.h * 0.3 + 22);
    ctx.fillStyle = '#ffe599';
    ctx.font = '700 12px sans-serif';
    ctx.fillText((ride.dropInfo?.reason || 'Cable snapped!').slice(0, 52), doorRect.x + doorRect.w / 2, doorRect.y + doorRect.h * 0.3 + 45);
  }
  ctx.restore();

  // 4. Cab Interior Floor (6 slots + handrail)
  const flG = ctx.createLinearGradient(0, floorY, 0, cabY + cabH);
  flG.addColorStop(0, '#5a3a27');
  flG.addColorStop(1, '#3b2418');
  ctx.fillStyle = flG;
  ctx.fillRect(cabX + 8, floorY, cabW - 16, floorH);

  // Brass rear safety rail
  ctx.fillStyle = '#d9b166';
  ctx.fillRect(cabX + 14, floorY + 8, cabW - 28, 5);

  // Draw 6 standing pads
  const drag = state.drag;
  for (const s of slots) {
    const isDropTarget = drag && drag.hoverSlot === s.i && drag.fromSlot !== s.i;
    ctx.fillStyle = isDropTarget ? 'rgba(255,220,105,0.38)' : 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 4, s.r * 0.86, s.r * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isDropTarget ? '#ffe066' : 'rgba(229,188,101,0.35)';
    ctx.lineWidth = isDropTarget ? 2.5 : 1.4;
    ctx.stroke();
  }

  // 5. Draw passengers aboard (sorted back-to-front by y)
  const scale = clamp(cabW / 540, 0.62, 1.04);
  const bySlot = new Map(ride.passengers.map((p) => [p.slot, p]));
  const drawOrder = [...slots].sort((a, b) => a.y - b.y);
  for (const s of drawOrder) {
    const p = bySlot.get(s.i);
    if (!p) continue;
    if (drag && drag.fromSlot === s.i) continue; // draw dragged passenger on top
    drawPassenger(ctx, s.x, s.y, scale, p.char, p.item, t, {
      mood: p.mood,
      itemRuined: p.itemRuined,
      melted: p.melted,
      panic: isDropping ? 1 : 0,
    });
    drawDestPill(ctx, s.x, s.y + 15, p, ride.targetFloor);
  }

  // 6. Live interaction warning arcs between slots!
  for (const w of ride.warnings || []) {
    const sa = slots[w.actorSlot], sb = slots[w.targetSlot];
    if (!sa || !sb) continue;
    drawWarningArc(ctx, sa, sb, w, t);
  }

  // 7. Dragged passenger rendered floating under pointer
  if (drag && bySlot.has(drag.fromSlot)) {
    const p = bySlot.get(drag.fromSlot);
    drawPassenger(ctx, drag.x - shakeX, drag.y - shakeY + 24, scale * 1.08, p.char, p.item, t, {
      mood: 'sweating',
      itemRuined: p.itemRuined,
      melted: p.melted,
      bob: 0,
    });
  }

  // 8. Flickering overhead cab lighting tint when weight/awkwardness gets critical
  if (isDropping) {
    const a = 0.16 + 0.14 * Math.abs(Math.sin(t * 14));
    ctx.fillStyle = `rgba(255,30,30,${a.toFixed(2)})`;
    rrect(ctx, cabX, cabY, cabW, cabH, 16);
    ctx.fill();
  } else if (strain > 0.72) {
    const flick = Math.sin(t * 29) > 0.65 ? 0.22 : 0.05;
    ctx.fillStyle = awkwardRatio >= weightRatio ? `rgba(140,210,70,${flick.toFixed(2)})` : `rgba(255,150,40,${flick.toFixed(2)})`;
    rrect(ctx, cabX, cabY, cabW, cabH, 16);
    ctx.fill();
  }

  // 9. Floating comic event toast inside cab
  if (state.toast && t < state.toast.until) {
    const alpha = clamp((state.toast.until - t) / 0.6, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 13px sans-serif';
    const tw = clamp(ctx.measureText(state.toast.text).width + 28, 160, cabW - 28);
    const tx = cabX + (cabW - tw) / 2;
    const ty = floorY - 30;
    ctx.fillStyle = state.toast.tone === 'good' ? '#1a5c38' : state.toast.tone === 'bad' ? '#8c2222' : '#261d15';
    rrect(ctx, tx, ty, tw, 28, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffd87a';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#fff9eb';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.toast.text, cabX + cabW / 2, ty + 14);
    ctx.restore();
  }

  ctx.restore();
}

function drawCabHeader(ctx, cabX, cabY, cabW, headerH, ride, t) {
  const cy = cabY + headerH * 0.5;
  const cx = cabX + cabW * 0.5;

  // Center brass floor indicator
  const dialW = Math.min(180, cabW * 0.34);
  const dialH = headerH - 12;
  ctx.fillStyle = '#17110d';
  rrect(ctx, cx - dialW / 2, cabY + 6, dialW, dialH, 10);
  ctx.fill();
  ctx.strokeStyle = '#e5bc65';
  ctx.lineWidth = 2;
  ctx.stroke();

  const floorLabel = ride.floor === 0 ? 'LOBBY' : `F${ride.floor}`;
  const arrow = ride.phase === 'dropping' ? '▼' : '▲';
  ctx.fillStyle = ride.phase === 'dropping' ? '#ff5959' : '#ffdf78';
  ctx.font = `900 ${Math.round(clamp(dialH * 0.44, 15, 24))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${arrow} ${floorLabel}`, cx, cy - 6);

  const sub = ride.phase === 'doors_open' && ride.floorData
    ? `${ride.floorData.ownerName}'S FLOOR`
    : `TIPS: $${ride.myTips}`;
  ctx.fillStyle = '#cfba97';
  ctx.font = '700 10px sans-serif';
  ctx.fillText(sub.slice(0, 22), cx, cy + dialH * 0.28);

  // Left: WEIGHT meter
  const gW = Math.max(76, (cabW - dialW) / 2 - 20);
  const leftX = cabX + 11;
  const wPct = clamp(ride.weight / ride.maxWeight, 0, 1);
  const wVal = `${ride.weight}/${ride.maxWeight}kg`;
  const wState = wPct > 0.85 ? 'CREAKING!' : wPct > 0.65 ? 'HEAVY' : 'WEIGHT';
  drawGauge(ctx, leftX, cabY + 8, gW, headerH - 16, wState, wVal, wPct, wPct > 0.85 ? '#ff5252' : wPct > 0.65 ? '#f5b041' : '#6ec49c', t);

  // Right: AWKWARDNESS meter
  const rightX = cabX + cabW - gW - 11;
  const aPct = clamp(ride.awkward / ride.maxAwkward, 0, 1);
  const aVal = `${ride.awkward}%`;
  const aState = aPct > 0.8 ? 'CRINGE!' : aPct > 0.55 ? 'TENSE' : 'AWKWARD';
  drawGauge(ctx, rightX, cabY + 8, gW, headerH - 16, aState, aVal, aPct, aPct > 0.8 ? '#ff4f8b' : aPct > 0.55 ? '#d4d948' : '#7ac2e8', t);
}

function drawGauge(ctx, x, y, w, h, title, val, pct, color, t) {
  ctx.fillStyle = '#1d140f';
  rrect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = pct > 0.82 && Math.sin(t * 14) > 0 ? '#ff5252' : '#9c7d48';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const compact = w < 125;
  ctx.fillStyle = '#c9b38c';
  ctx.font = `700 ${compact ? 8 : 10}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(title, x + 7, y + 6);

  ctx.fillStyle = '#fff3d6';
  ctx.font = `800 ${compact ? 11 : 15}px sans-serif`;
  ctx.textAlign = compact ? 'left' : 'right';
  ctx.textBaseline = compact ? 'top' : 'top';
  ctx.fillText(val, compact ? x + 7 : x + w - 8, compact ? y + 18 : y + 6);

  const barH = compact ? 8 : 11;
  const barY = y + h - barH - 7;
  const barW = w - 14;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rrect(ctx, x + 7, barY, barW, barH, 4);
  ctx.fill();
  ctx.fillStyle = color;
  if (pct > 0.01) {
    rrect(ctx, x + 7, barY, Math.max(8, barW * pct), barH, 4);
    ctx.fill();
  }
}

function drawSlidingDoors(ctx, rect, openPos, brass = false, scrollT = 0) {
  const { x, y, w, h } = rect;
  const half = w / 2;
  const slide = clamp(openPos, 0, 1) * (half - 10);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const c1 = brass ? '#b58d46' : '#7a838c';
  const c2 = brass ? '#8c682d' : '#586069';
  const c3 = brass ? '#d9b56c' : '#9aa3ad';

  for (const side of [-1, 1]) {
    const dx = side === -1 ? x - slide : x + half + slide;
    const g = ctx.createLinearGradient(dx, y, dx + half, y);
    g.addColorStop(0, c2);
    g.addColorStop(0.45, c1);
    g.addColorStop(0.55, c3);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(dx, y, half, h);

    // Decorative vertical panel inset
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(dx + 12, y + 14, half - 24, h - 28);

    // Subtle moving shaft sheen when closed & riding
    if (openPos < 0.05 && scrollT !== 0) {
      const bandY = y + (((scrollT * 140) % (h + 60)) + (h + 60)) % (h + 60) - 30;
      ctx.fillStyle = 'rgba(255,245,215,0.08)';
      ctx.fillRect(dx, bandY, half, 26);
    }

    // Center seam bumper
    ctx.fillStyle = '#2a2725';
    ctx.fillRect(side === -1 ? dx + half - 4 : dx, y, 4, h);
  }
  ctx.restore();
}

function drawDestPill(ctx, x, y, p, targetFloor) {
  const arrivingSoon = p.dest === targetFloor;
  ctx.save();
  ctx.fillStyle = arrivingSoon ? '#ffe066' : '#1b1410';
  rrect(ctx, x - 20, y - 9, 40, 18, 9);
  ctx.fill();
  ctx.strokeStyle = arrivingSoon ? '#ffffff' : '#cfa75c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = arrivingSoon ? '#261a0e' : '#f7e6c4';
  ctx.font = '800 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`→F${p.dest}`, x, y);
  ctx.restore();
}

function drawWarningArc(ctx, sa, sb, w, t) {
  const midX = (sa.x + sb.x) / 2;
  const topY = Math.min(sa.y, sb.y) - 72;
  const isBad = w.kind === 'bad';

  ctx.save();
  ctx.strokeStyle = isBad ? '#ff5447' : '#5ef29c';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(sa.x, sa.y - 44);
  ctx.quadraticCurveTo(midX, topY - 12, sb.x, sb.y - 44);
  ctx.stroke();
  ctx.setLineDash([]);

  // Progress badge at apex
  const r = 13 + (isBad ? Math.sin(t * 16) * 1.5 : 0);
  ctx.fillStyle = isBad ? '#991b1b' : '#14532d';
  ctx.beginPath();
  ctx.arc(midX, topY - 4, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isBad ? '#ffd166' : '#86efac';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(midX, topY - 4, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * w.progress);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isBad ? '!' : '♥', midX, topY - 4);
  ctx.restore();
}
