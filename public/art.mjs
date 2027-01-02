// Storybook Canvas 2D renderer for Don't You Dare.
// Draws the evolving kitchen, window + squirrel, fridge drawings, live door frame,
// expressive granddaughter with real eye-tracking across 5 ages, wooden 6x6 board, and table props.

import { SIZE, isDark, owner, isKing } from './checkers.mjs';
import { drawGoldStar } from './doorframe.mjs';

export function rrect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function wrapLines(ctx, text, maxW) {
  const words = String(text || '').split(' ');
  const out = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) {
      out.push(line);
      line = w;
    } else {
      line = t;
    }
  }
  if (line) out.push(line);
  return out;
}

export function computeLayout(w, h) {
  const portrait = w < h * 1.02;
  const doorW = portrait ? Math.max(30, w * 0.085) : Math.max(76, Math.min(118, w * 0.102));
  const tableY = portrait ? h * 0.425 : h * 0.425;

  // Board geometry
  let boardSize, boardX, boardY;
  if (portrait) {
    const availW = w - doorW - 26;
    const availH = h - tableY - 118;
    boardSize = Math.max(190, Math.min(availW, availH, 410));
    boardX = doorW + (w - doorW - boardSize) * 0.5;
    boardY = tableY + 14;
  } else {
    const availH = h - tableY - 52;
    const availW = w - doorW - 260;
    boardSize = Math.max(220, Math.min(availH * 0.94, availW * 0.72, 410));
    boardX = doorW + (w - doorW - 190 - boardSize) * 0.52;
    boardY = tableY + Math.max(16, (h - tableY - boardSize - 34) * 0.42);
  }
  const sq = boardSize / SIZE;

  // Granddaughter portrait anchor (behind the board)
  const girlX = boardX + boardSize * 0.5;
  const girlY = tableY - (portrait ? Math.min(144, h * 0.175) : Math.min(126, h * 0.175));
  const girlScale = portrait ? Math.min(0.92, w / 450) : Math.min(1.18, h / 650);

  // Kitchen props & interactive hotspots (start below top HUD pills)
  const windowRect = portrait
    ? { x: w - 84, y: 54, w: 74, h: Math.max(110, tableY - 68) }
    : { x: w - Math.min(220, w * 0.21) - 18, y: 42, w: Math.min(210, w * 0.2), h: tableY - 58 };

  const fridgeRect = portrait
    ? { x: doorW + 6, y: 54, w: Math.max(64, (girlX - doorW) * 0.54), h: tableY - 56 }
    : { x: doorW + 18, y: 56, w: Math.min(185, Math.max(120, boardX - doorW - 36)), h: tableY - 58 };

  const doorRect = { x: 0, y: 0, w: doorW, h };

  // Table props on right side (desktop) or tucked cleanly at bottom corners (portrait)
  const rightX = boardX + boardSize + (portrait ? 12 : 24);
  const propAreaW = Math.max(140, w - rightX - 18);

  const biscuitsPos = portrait
    ? { x: w - 48, y: h - 32, r: 22 }
    : { x: Math.min(w - 92, rightX + propAreaW * 0.48), y: tableY + 62, r: 36 };

  const teaPos = portrait
    ? { x: doorW + 38, y: h - 30, r: 20 }
    : { x: Math.max(doorW + 62, boardX - 66), y: tableY + 76, r: 34 };

  // Trick buttons layout (4 cover-up actions)
  const tricks = [];
  const trickDefs = [
    { id: 'hum', label: 'Hum', sub: 'Draw eyes' },
    { id: 'sigh', label: 'Sigh', sub: '-1 doubt' },
    { id: 'biscuits', label: 'Biscuits', sub: 'Distract' },
    { id: 'squirrel', label: 'Squirrel!', sub: 'Window' },
  ];
  if (portrait) {
    const bw = Math.min(82, (w - doorW - 26) / 4 - 4);
    const bh = 50;
    const totalW = bw * 4 + 12;
    const sx = doorW + (w - doorW - totalW) * 0.5;
    const sy = Math.min(h - bh - 12, boardY + boardSize + 18);
    trickDefs.forEach((d, i) => {
      tricks.push({ ...d, x: sx + i * (bw + 4), y: sy, w: bw, h: bh });
    });
  } else {
    const bw = Math.min(168, Math.max(132, propAreaW - 8));
    const bh = 46;
    const sx = rightX + Math.max(0, (propAreaW - bw) * 0.35);
    const sy = Math.max(tableY + 114, boardY + boardSize - bh * 4 - 30);
    trickDefs.forEach((d, i) => {
      tricks.push({ ...d, x: sx, y: sy + i * (bh + 8), w: bw, h: bh });
    });
  }

  // Call her out button (Match 5 after hum)
  const callOutRect = portrait
    ? { x: doorW + (w - doorW - 210) * 0.5, y: Math.min(h - 62, boardY + boardSize + 18), w: 210, h: 48 }
    : { x: rightX + 6, y: boardY + boardSize * 0.45, w: Math.min(176, propAreaW - 8), h: 58 };

  // Multi-jump "Stay here" button
  const stayRect = portrait
    ? { x: boardX + boardSize * 0.5 - 85, y: boardY + boardSize + 14, w: 170, h: 42 }
    : { x: rightX + 6, y: boardY + 12, w: Math.min(172, propAreaW - 8), h: 46 };

  // On the title: her chair pulled out beside the card, and a note under a fridge magnet
  const cardEdge = w / 2 + Math.min(w * 0.46, 235);
  const chairRect = w - cardEdge > 190 ? { x: cardEdge + 14, y: tableY - 118, w: 104, h: 190 } : null;
  const noteRect = portrait
    ? { x: fridgeRect.x + fridgeRect.w * 0.34, y: fridgeRect.y + 18, w: 46, h: 40 }
    : { x: fridgeRect.x + fridgeRect.w - 84, y: fridgeRect.y + fridgeRect.h * 0.52, w: 58, h: 50 };

  // Conversation bubble + 3 short reply chip rects (never overlap the checkers board or HUD pills!)
  let talkBubbleRect, talkReplies;
  if (portrait) {
    const bw = Math.min(344, w - doorW - 22);
    const bx = doorW + (w - doorW - bw) * 0.5;
    const by = Math.max(54, Math.min(tableY - 48, girlY + 42 * girlScale));
    talkBubbleRect = { x: bx, y: by, w: bw, h: 42 };
    const rw = Math.min(356, w - doorW - 22);
    const rx = doorW + (w - doorW - rw) * 0.5;
    const rh = 28;
    const gap = 4;
    const startY = Math.max(boardY + boardSize + 16, h - (rh * 3 + gap * 2) - 6);
    talkReplies = [0, 1, 2].map((i) => ({ x: rx, y: startY + i * (rh + gap), baseY: startY + i * (rh + gap), w: rw, h: rh }));
  } else if (h < 500) {
    // Short landscape (e.g. 780x380): stay right of DOUBT pill and left of Sound button
    const doubtRight = doorW + 10 + 168 + 8 + 132 + 12;
    const bx = Math.max(girlX + 58 * girlScale, doubtRight);
    const bw = Math.max(196, Math.min(266, w - bx - 104));
    const by = 8;
    const bh = 36;
    talkBubbleRect = { x: bx, y: by, w: bw, h: bh };
    const rh = 25;
    const gap = 4;
    const startY = by + bh + 5;
    talkReplies = [0, 1, 2].map((i) => ({ x: bx, y: startY + i * (rh + gap), baseY: startY + i * (rh + gap), w: bw, h: rh }));
  } else {
    // Standard desktop: right beside her face, completely above the table
    const bx = Math.min(w - 314, girlX + 74 * girlScale);
    const bw = Math.max(246, Math.min(304, w - bx - 16));
    const by = Math.max(50, girlY - 90 * girlScale);
    const bh = 42;
    talkBubbleRect = { x: bx, y: by, w: bw, h: bh };
    const rh = 34;
    const gap = 6;
    const startY = by + bh + 8;
    talkReplies = [0, 1, 2].map((i) => ({ x: bx, y: startY + i * (rh + gap), baseY: startY + i * (rh + gap), w: bw, h: rh }));
  }

  return {
    chairRect, noteRect,
    w, h, portrait, doorW, tableY,
    boardX, boardY, boardSize, sq,
    girlX, girlY, girlScale,
    windowRect, fridgeRect, doorRect,
    biscuitsPos, teaPos,
    tricks, callOutRect, stayRect,
    talkBubbleRect, talkReplies,
  };
}

export function squareCenter(L, r, c) {
  return {
    x: L.boardX + (c + 0.5) * L.sq,
    y: L.boardY + (r + 0.5) * L.sq,
  };
}

export function pixelToSquare(L, x, y) {
  const c = Math.floor((x - L.boardX) / L.sq);
  const r = Math.floor((y - L.boardY) / L.sq);
  if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return null;
  return { r, c };
}

// ---------- Kitchen Room Elements ----------

function drawWallAndLighting(ctx, L, ch) {
  const pal = {
    morning: ['#f6ebd4', '#e5cfa9', '#fff6d8'],
    bright: ['#f4ead6', '#dfca9f', '#fff8e2'],
    afternoon: ['#eedbc0', '#d5b78c', '#ffe8be'],
    warm: ['#ebd2b2', '#cfab82', '#ffdfb2'],
    golden: ['#e6c096', '#c59264', '#ffd08f'],
  }[ch.lighting] || ['#f6ebd4', '#e5cfa9', '#fff6d8'];

  const grad = ctx.createLinearGradient(0, 0, L.w, L.tableY);
  grad.addColorStop(0, pal[0]);
  grad.addColorStop(1, pal[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, L.w, L.tableY);

  // Subtle cozy wallpaper stripes
  ctx.fillStyle = 'rgba(255,250,235,0.22)';
  for (let x = L.doorW + 14; x < L.w; x += 32) {
    ctx.fillRect(x, 0, 7, L.tableY);
  }

  // Sunbeam diagonal wash from right window
  ctx.save();
  ctx.fillStyle = pal[2];
  ctx.globalAlpha = ch.lighting === 'golden' ? 0.28 : 0.17;
  ctx.beginPath();
  ctx.moveTo(L.windowRect.x, L.windowRect.y);
  ctx.lineTo(L.windowRect.x + L.windowRect.w, L.windowRect.y);
  ctx.lineTo(L.boardX + L.boardSize * 0.2, L.h);
  ctx.lineTo(L.boardX - L.boardSize * 0.4, L.h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDoorFrameStrip(ctx, L, state) {
  const { x, y, w, h } = L.doorRect;
  const wood = ctx.createLinearGradient(x, 0, x + w, 0);
  wood.addColorStop(0, '#eadbc0');
  wood.addColorStop(0.75, '#f7eedb');
  wood.addColorStop(1, '#d3be9a');
  ctx.fillStyle = wood;
  ctx.fillRect(x, y, w, h);

  // Frame edge shadow
  ctx.fillStyle = 'rgba(84, 56, 32, 0.22)';
  ctx.fillRect(x + w - 4, 0, 4, h);
  ctx.strokeStyle = '#9c7e59';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w, 0);
  ctx.lineTo(x + w, h);
  ctx.stroke();

  // Moulding line
  ctx.strokeStyle = 'rgba(130, 98, 66, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.18, 0);
  ctx.lineTo(x + w * 0.18, h);
  ctx.stroke();

  // Pencilled header at top
  if (w >= 64) {
    ctx.fillStyle = '#6c5642';
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('DOOR', x + w * 0.52, 12);
    ctx.fillText('FRAME', x + w * 0.52, 24);
  }

  // Draw accumulated pencil marks!
  const ratios = [0.76, 0.62, 0.46, 0.32, 0.21];
  for (let i = 0; i < 5; i++) {
    const my = h * ratios[i];
    const mark = state.marks[i];
    if (!mark) {
      ctx.strokeStyle = 'rgba(110, 88, 64, 0.2)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.24, my);
      ctx.lineTo(x + w * 0.48, my);
      ctx.stroke();
      continue;
    }
    ctx.strokeStyle = '#36322e';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.22, my);
    ctx.lineTo(x + w * 0.82, my - 1);
    ctx.stroke();
    if (mark.star) drawGoldStar(ctx, x + w * 0.72, my - 11, 7);

    if (w >= 60) {
      ctx.fillStyle = /LIAR/.test(mark.scrawl) ? '#9a2f26' : '#4a3d33';
      ctx.font = '700 11px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${mark.age}y`, x + w * 0.24, my - 3);
      ctx.fillStyle = '#7b6550';
      ctx.font = '600 9px "Trebuchet MS", sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText(`${mark.heightCm}cm`, x + w * 0.24, my + 3);
    }
  }
}

// Small memory crayon drawing pinned to the fridge from an earlier conversation.
// Fades gently as she grows from 6 to 9, 13, 17, and 22!
function drawMemoryFridgeArt(ctx, art, x, y, w, h, ageDiff) {
  ctx.save();
  const fade = Math.max(0.45, 1 - ageDiff * 0.032);
  ctx.globalAlpha = fade;
  ctx.fillStyle = ageDiff >= 7 ? '#f4e7c8' : ageDiff >= 3 ? '#faf3de' : '#fffdf4';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#c8b69b';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  const cx = x + w * 0.5;
  const cy = y + h * 0.54;
  const u = Math.min(w, h) * 0.34;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (art === 'worm_bonnet') {
    // Iconic worm in a little sun bonnet!
    ctx.strokeStyle = '#cf6f72';
    ctx.lineWidth = Math.max(2.6, u * 0.32);
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.85, cy + u * 0.5);
    ctx.bezierCurveTo(cx - u * 0.3, cy + u * 0.85, cx + u * 0.1, cy - u * 0.1, cx + u * 0.45, cy - u * 0.15);
    ctx.stroke();
    // Little yellow bonnet on the worm's head!
    ctx.fillStyle = '#f2c95d';
    ctx.strokeStyle = '#9a7122';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx + u * 0.48, cy - u * 0.38, u * 0.36, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bonnet ribbon & tiny happy eye
    ctx.fillStyle = '#2d2018';
    ctx.beginPath();
    ctx.arc(cx + u * 0.56, cy - u * 0.18, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'worm_tunnel') {
    // Underground cosy dirt cross-section with two worms
    ctx.fillStyle = '#b48a62';
    ctx.fillRect(x + 2, cy - u * 0.25, w - 4, h * 0.5);
    ctx.strokeStyle = '#df8588';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.7, cy + u * 0.3);
    ctx.quadraticCurveTo(cx, cy - u * 0.05, cx + u * 0.65, cy + u * 0.3);
    ctx.stroke();
  } else if (art === 'tall_gp') {
    // Tall smiling silver-haired grandparent + tiny kid
    ctx.strokeStyle = '#536d92';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(cx + u * 0.25, cy - u * 0.55, u * 0.26, 0, Math.PI * 2);
    ctx.moveTo(cx + u * 0.25, cy - u * 0.28); ctx.lineTo(cx + u * 0.25, cy + u * 0.7);
    ctx.arc(cx - u * 0.45, cy + u * 0.1, u * 0.18, 0, Math.PI * 2);
    ctx.moveTo(cx - u * 0.45, cy + u * 0.28); ctx.lineTo(cx - u * 0.45, cy + u * 0.7);
    ctx.stroke();
    ctx.fillStyle = '#d9d4cb';
    ctx.beginPath();
    ctx.arc(cx + u * 0.25, cy - u * 0.68, u * 0.24, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (art === 'bicycle') {
    // Wonky crayon bicycle
    ctx.strokeStyle = '#40608a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx - u * 0.55, cy + u * 0.35, u * 0.34, 0, Math.PI * 2);
    ctx.moveTo(cx + u * 0.89, cy + u * 0.35);
    ctx.arc(cx + u * 0.55, cy + u * 0.35, u * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#c4543d';
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.55, cy + u * 0.35);
    ctx.lineTo(cx, cy - u * 0.22);
    ctx.lineTo(cx + u * 0.55, cy + u * 0.35);
    ctx.lineTo(cx + u * 0.32, cy - u * 0.45);
    ctx.stroke();
  } else if (art === 'pigeon_book') {
    // Little open notebook + blue bird doodle
    ctx.fillStyle = '#e7edf5';
    ctx.strokeStyle = '#5c6b82';
    ctx.lineWidth = 1.4;
    ctx.fillRect(cx - u * 0.75, cy - u * 0.5, u * 1.5, u * 1.1);
    ctx.strokeRect(cx - u * 0.75, cy - u * 0.5, u * 1.5, u * 1.1);
    ctx.beginPath();
    ctx.moveTo(cx, cy - u * 0.5); ctx.lineTo(cx, cy + u * 0.6);
    ctx.stroke();
    ctx.fillStyle = '#5b84b1';
    ctx.beginPath();
    ctx.arc(cx + u * 0.36, cy + u * 0.05, u * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'chalk_apple') {
    // Green chalkboard + bright red apple
    ctx.fillStyle = '#3d634f';
    ctx.fillRect(cx - u * 0.78, cy - u * 0.55, u * 1.56, u * 1.0);
    ctx.fillStyle = '#d14b3c';
    ctx.beginPath();
    ctx.arc(cx + u * 0.35, cy + u * 0.35, u * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (art === 'beetle_jar') {
    // Glass jar with little green/brown beetles
    ctx.strokeStyle = '#6c8aa3';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - u * 0.5, cy - u * 0.55, u * 1.0, u * 1.15);
    ctx.fillStyle = '#536c45';
    for (const [dx, dy] of [[-0.18, 0.25], [0.18, 0.1], [0, -0.18]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * u, cy + dy * u, u * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (art === 'wind_kite') {
    // Red diamond kite + curly wind
    ctx.fillStyle = '#d65341';
    ctx.beginPath();
    ctx.moveTo(cx + u * 0.15, cy - u * 0.65);
    ctx.lineTo(cx + u * 0.65, cy - u * 0.15);
    ctx.lineTo(cx + u * 0.15, cy + u * 0.35);
    ctx.lineTo(cx - u * 0.35, cy - u * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6f96b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.75, cy + u * 0.45);
    ctx.quadraticCurveTo(cx - u * 0.2, cy + u * 0.15, cx + u * 0.15, cy + u * 0.35);
    ctx.stroke();
  } else if (art === 'teacup_bug') {
    // Steaming teacup crayon sketch
    ctx.fillStyle = '#6c8e7a';
    ctx.beginPath();
    ctx.arc(cx, cy + u * 0.1, u * 0.45, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#c58b4e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - u * 0.12, cy - u * 0.1); ctx.lineTo(cx - u * 0.12, cy - u * 0.55);
    ctx.moveTo(cx + u * 0.14, cy - u * 0.1); ctx.lineTo(cx + u * 0.14, cy - u * 0.55);
    ctx.stroke();
  } else {
    // Starry sky / meadow doodle
    ctx.fillStyle = '#384b6e';
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = '#f5d263';
    for (const [dx, dy] of [[-0.4, -0.35], [0.35, -0.25], [0, 0.22]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * u, cy + dy * u, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cheerful fridge magnet holding the paper up
  ctx.fillStyle = '#4f826a';
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + 2, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFridge(ctx, L, ch, state) {
  const { x, y, w, h } = L.fridgeRect;
  if (w < 50 || h < 70) return;

  // Rounded cream retro fridge body
  ctx.save();
  ctx.fillStyle = 'rgba(84, 56, 32, 0.14)';
  rrect(ctx, x + 5, y + 6, w, h + 14, 14);
  ctx.fill();

  const fg = ctx.createLinearGradient(x, y, x + w, y);
  fg.addColorStop(0, '#f3efe4');
  fg.addColorStop(0.85, '#eae3d2');
  fg.addColorStop(1, '#d7ccb6');
  ctx.fillStyle = fg;
  rrect(ctx, x, y, w, h + 14, 14);
  ctx.fill();
  ctx.strokeStyle = '#a4957e';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Freezer door seam + chrome handle
  const seamY = y + h * 0.34;
  ctx.strokeStyle = '#b4a58d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 4, seamY);
  ctx.lineTo(x + w - 4, seamY);
  ctx.stroke();
  ctx.fillStyle = '#c5beb2';
  rrect(ctx, x + w - 16, y + h * 0.1, 7, h * 0.18, 3);
  ctx.fill();
  rrect(ctx, x + w - 16, seamY + 14, 7, h * 0.28, 3);
  ctx.fill();

  // Evolving fridge drawings & magnets!
  const px = x + 12;
  const pw = Math.min(w - 34, 76);

  // The iconic Age 6 Crayon Sun — stays on the fridge in a corner all the way to Age 22!
  const drawCrayonSun = (sx, sy, sw, sh, faded = false) => {
    ctx.save();
    ctx.globalAlpha = faded ? 0.65 : 1;
    ctx.fillStyle = faded ? '#f6ecd2' : '#fffdf4';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = '#cbbba2';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx, sy, sw, sh);
    // Crayon yellow sun
    ctx.fillStyle = '#f2be35';
    ctx.beginPath();
    ctx.arc(sx + sw * 0.28, sy + sh * 0.3, Math.min(sw, sh) * 0.15, 0, Math.PI * 2);
    ctx.fill();
    // Stick figures holding hands
    ctx.strokeStyle = '#4f6d9a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx + sw * 0.45, sy + sh * 0.56, 3.5, 0, Math.PI * 2);
    ctx.moveTo(sx + sw * 0.45, sy + sh * 0.64);
    ctx.lineTo(sx + sw * 0.45, sy + sh * 0.85);
    ctx.moveTo(sx + sw * 0.72, sy + sh * 0.48);
    ctx.arc(sx + sw * 0.72, sy + sh * 0.48, 4.5, 0, Math.PI * 2);
    ctx.moveTo(sx + sw * 0.72, sy + sh * 0.58);
    ctx.lineTo(sx + sw * 0.72, sy + sh * 0.86);
    ctx.stroke();
    // Red star magnet
    ctx.fillStyle = '#cf4d3f';
    ctx.beginPath();
    ctx.arc(sx + sw * 0.5, sy + 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (ch.fridge === 'age6') {
    drawCrayonSun(px, seamY + 14, pw, Math.min(62, h * 0.42), false);
    // Rainbow magnet on freezer
    ctx.fillStyle = '#e56b55';
    ctx.beginPath(); ctx.arc(px + 18, y + h * 0.19, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f2c249';
    ctx.beginPath(); ctx.arc(px + 18, y + h * 0.19, 5, Math.PI, 0); ctx.fill();
  } else if (ch.fridge === 'age9') {
    // Spelling test A+ on freezer
    ctx.fillStyle = '#fffef8';
    ctx.fillRect(px + 4, y + 10, pw * 0.7, h * 0.2);
    ctx.fillStyle = '#c83e32';
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A+', px + 4 + pw * 0.35, y + 10 + h * 0.1);
    // Horse drawing below
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(px, seamY + 12, pw, 48);
    ctx.strokeStyle = '#7e5536';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px + pw * 0.5, seamY + 38, pw * 0.24, 9, 0, 0, Math.PI * 2);
    ctx.moveTo(px + pw * 0.34, seamY + 44); ctx.lineTo(px + pw * 0.32, seamY + 56);
    ctx.moveTo(px + pw * 0.64, seamY + 44); ctx.lineTo(px + pw * 0.66, seamY + 56);
    ctx.stroke();
    // Smaller crayon sun tucked to the side
    if (w > 110) drawCrayonSun(px + pw + 6, seamY + 24, 34, 38, true);
  } else if (ch.fridge === 'age13') {
    // Band sticker + school photo + faded sun
    ctx.fillStyle = '#2d3345';
    rrect(ctx, px, y + 12, pw * 0.85, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#f4d36c';
    ctx.font = '800 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ SKATE ★', px + pw * 0.42, y + 23);
    // School portrait
    ctx.fillStyle = '#769cb8';
    ctx.fillRect(px + 6, seamY + 14, 34, 42);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(px + 6, seamY + 14, 34, 42);
    drawCrayonSun(px + 44, seamY + 28, Math.min(40, w - 70), 42, true);
  } else if (ch.fridge === 'age17') {
    // University brochure & polaroid
    ctx.fillStyle = '#2c5347';
    ctx.fillRect(px, y + 10, pw * 0.85, 26);
    ctx.fillStyle = '#f4e6c4';
    ctx.font = '700 8px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UNI OPEN DAY', px + pw * 0.42, y + 23);
    // Polaroid of the two of you
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(px + 2, seamY + 12, 42, 50);
    ctx.fillStyle = '#d9b588';
    ctx.fillRect(px + 6, seamY + 16, 34, 32);
    drawCrayonSun(px + 48, seamY + 28, Math.min(36, w - 72), 40, true);
  } else {
    // Age 22: Graduation photo tailored to who she became + yellowed age-6 sun still holding on!
    const gpKind = state?.grownUp?.gradPhoto || 'writes';
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(px + 2, y + 8, 46, 38);
    ctx.fillStyle = gpKind === 'worms' ? '#496b4d' : gpKind === 'bikes' ? '#3d5066' : gpKind === 'teaches' ? '#3b5c49' : '#334055';
    ctx.fillRect(px + 6, y + 12, 38, 26);
    // Tiny vocation detail inside the graduation photo!
    if (gpKind === 'worms') {
      // Field hat & magnifying glass glint
      ctx.fillStyle = '#d8b468';
      ctx.fillRect(px + 14, y + 18, 20, 4);
      ctx.strokeStyle = '#f5e8c8';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(px + 33, y + 28, 5, 0, Math.PI * 2); ctx.stroke();
    } else if (gpKind === 'bikes') {
      // Bicycle wheel spokes in workshop photo
      ctx.strokeStyle = '#dce4ee';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(px + 25, y + 25, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px + 16, y + 25); ctx.lineTo(px + 34, y + 25); ctx.moveTo(px + 25, y + 16); ctx.lineTo(px + 25, y + 34); ctx.stroke();
    } else if (gpKind === 'teaches') {
      // Chalkboard star & tiny apple
      ctx.fillStyle = '#f3d166';
      ctx.beginPath(); ctx.arc(px + 16, y + 20, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d95443';
      ctx.beginPath(); ctx.arc(px + 33, y + 28, 4.2, 0, Math.PI * 2); ctx.fill();
    } else {
      // Graduation cap & open notebook
      ctx.fillStyle = '#f5e5c0';
      ctx.fillRect(px + 15, y + 24, 18, 10);
      ctx.fillStyle = '#202836';
      ctx.fillRect(px + 16, y + 15, 16, 4);
    }
    // Postcard from the city
    ctx.fillStyle = '#e6c99a';
    ctx.fillRect(px, seamY + 12, 46, 32);
    ctx.strokeStyle = '#997a58';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, seamY + 12, 46, 32);
    drawCrayonSun(px + 44, seamY + 34, Math.min(38, w - 68), 40, true);
  }

  // Persistent drawings from your conversations (e.g., worm in a bonnet at 6 -> faded at 17 & 22!)
  const memArts = state?.memory?.fridgeArts || [];
  if (memArts.length > 0 && w >= 72) {
    const first = memArts[0];
    const ageDiff = Math.max(0, ch.age - first.atAge);
    const mw = Math.min(48, Math.max(30, w * 0.34));
    const mh = Math.min(44, Math.max(28, h * 0.24));
    // Place neatly on the right half of the freezer or lower door without covering the handle
    const mx = Math.min(x + w - mw - 22, px + (w > 120 ? pw + 8 : 26));
    const my = ch.age === 6 ? y + 10 : Math.min(y + h - mh - 4, seamY + 66);
    if (my + mh < y + h + 10) {
      drawMemoryFridgeArt(ctx, first.art, mx, my, mw, mh, ageDiff);
    }
    if (memArts.length > 1 && w > 128 && h > 165) {
      const second = memArts[1];
      drawMemoryFridgeArt(ctx, second.art, px + 6, Math.min(y + h - 38, seamY + 74), 38, 34, Math.max(0, ch.age - second.atAge));
    }
  }
  ctx.restore();
}

function drawWindowAndSquirrel(ctx, L, ch, state) {
  const { x, y, w, h } = L.windowRect;
  if (w < 50 || h < 70) return;

  ctx.save();
  // Sky outside (evolves to warm golden hour at 22)
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  if (ch.lighting === 'golden') {
    sky.addColorStop(0, '#f2a365');
    sky.addColorStop(1, '#fae0a8');
  } else if (ch.lighting === 'afternoon' || ch.lighting === 'warm') {
    sky.addColorStop(0, '#9bc7de');
    sky.addColorStop(1, '#f4e3be');
  } else {
    sky.addColorStop(0, '#8cc5e4');
    sky.addColorStop(1, '#dff0f6');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);

  // Clip inside window glass
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 4, y + 4, w - 8, h - 8);
  ctx.clip();

  // Garden fence & oak branch
  ctx.fillStyle = '#7ba167';
  ctx.beginPath();
  ctx.arc(x + w * 0.25, y + h * 0.85, w * 0.45, 0, Math.PI * 2);
  ctx.arc(x + w * 0.82, y + h * 0.78, w * 0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6c4d35';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, y + h * 0.68);
  ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.56, x + w * 0.86, y + h * 0.62);
  ctx.stroke();

  // Little squirrel appears on the branch when pointed out (or peeks occasionally!)
  const sqVis = state.squirrelTimer > 0 ? Math.min(1, state.squirrelTimer * 1.6) : (ch.age === 6 ? 0.15 : 0);
  if (sqVis > 0.05) {
    const sx = x + w * 0.54;
    const sy = y + h * 0.56 - Math.sin(state.clock * 8) * (state.squirrelTimer > 0 ? 3 : 0);
    ctx.save();
    ctx.globalAlpha = sqVis;
    ctx.translate(sx, sy);
    // Fluffy tail
    ctx.fillStyle = '#9b5830';
    ctx.beginPath();
    ctx.ellipse(-11, -8, 10, 14, -0.45, 0, Math.PI * 2);
    ctx.fill();
    // Body & head
    ctx.fillStyle = '#b46a3b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    // Ear & bright eye
    ctx.beginPath();
    ctx.arc(6, -12, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#231812';
    ctx.beginPath();
    ctx.arc(10, -7, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Window mullions & wooden frame
  ctx.strokeStyle = '#fbf4e6';
  ctx.lineWidth = 6;
  ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h * 0.52);
  ctx.lineTo(x + w, y + h * 0.52);
  ctx.stroke();

  // Checked gingham side curtain
  ctx.fillStyle = 'rgba(202, 104, 86, 0.78)';
  ctx.beginPath();
  ctx.moveTo(x + w - 2, y - 2);
  ctx.lineTo(x + w + 10, y - 2);
  ctx.lineTo(x + w + 10, y + h + 4);
  ctx.quadraticCurveTo(x + w - 16, y + h * 0.55, x + w - 2, y - 2);
  ctx.fill();

  // Subtle glow ring if hovering window
  if (state.squirrelTimer > 0) {
    ctx.strokeStyle = '#ffe285';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
  }
  ctx.restore();
}

// ---------- The Granddaughter Across the Table ----------

function drawGranddaughter(ctx, L, ch, state) {
  const s = L.girlScale;
  const cx = L.girlX;
  const cy = L.girlY;
  const age = ch.age;

  // Breathing bob + subtle expressive nod/snort/quiet posture
  const nodBob = state.mood === 'nod' ? Math.sin(state.clock * 11) * 3.2 * s : 0;
  const snortBob = state.mood === 'snort' ? Math.abs(Math.sin(state.clock * 14)) * -2.8 * s : 0;
  const quietDrop = state.mood === 'quiet' ? 4 * s : 0;
  const breath = Math.sin(state.clock * 2.1) * 1.8 * s + nodBob + snortBob + quietDrop;

  ctx.save();
  ctx.translate(cx, cy + breath);

  // Wooden kitchen chair back behind her
  ctx.fillStyle = '#8b5c3b';
  ctx.strokeStyle = '#4e311d';
  ctx.lineWidth = 2.4;
  rrect(ctx, -64 * s, -44 * s, 128 * s, 140 * s, 14 * s);
  ctx.fill();
  ctx.stroke();
  // Chair slats
  ctx.fillStyle = '#6c4529';
  for (const sx of [-36, -12, 12, 36]) {
    rrect(ctx, (sx - 5) * s, -28 * s, 10 * s, 96 * s, 4 * s);
    ctx.fill();
  }

  // Booster cushion at Age 6!
  if (ch.cushion === 'tall') {
    ctx.fillStyle = '#cf5744';
    rrect(ctx, -56 * s, 54 * s, 112 * s, 32 * s, 10 * s);
    ctx.fill();
    ctx.strokeStyle = '#7e2f24';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Red-white gingham stripes on cushion
    ctx.fillStyle = 'rgba(255,245,228,0.45)';
    for (let gx = -44; gx <= 40; gx += 20) {
      ctx.fillRect(gx * s, 56 * s, 8 * s, 28 * s);
    }
  }

  // Body / outfit evolves with age!
  const bodyScale = age === 6 ? 0.82 : age === 9 ? 0.92 : age === 13 ? 1.02 : age === 17 ? 1.08 : 1.12;
  const headY = (age === 6 ? -8 : age === 9 ? -14 : age === 13 ? -22 : -28) * s;
  const headR = (age === 6 ? 37 : age === 9 ? 36 : age === 13 ? 35 : 34) * s;

  // Shoulders & clothing (Age 22 coat & scarf reflect who she grew up to be!)
  const grown = age === 22 ? state.grownUp : null;
  const shirtColor = {
    6: '#e57b5b',   // coral overalls/tee
    9: '#598bb8',   // striped sweater
    13: '#5a637c',  // slate hoodie
    17: '#4c7b68',  // sage cardigan
    22: grown?.coatColor || '#a45646',
  }[age];

  ctx.fillStyle = shirtColor;
  ctx.strokeStyle = age === 22 && grown?.coatBorder ? grown.coatBorder : '#3d281c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-58 * bodyScale * s, 94 * s);
  ctx.quadraticCurveTo(-56 * bodyScale * s, 26 * s, 0, 22 * s);
  ctx.quadraticCurveTo(56 * bodyScale * s, 26 * s, 58 * bodyScale * s, 94 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Outfit details
  if (age === 6) {
    // Denim overall straps
    ctx.fillStyle = '#4e6f98';
    ctx.fillRect(-26 * s, 32 * s, 11 * s, 56 * s);
    ctx.fillRect(15 * s, 32 * s, 11 * s, 56 * s);
    ctx.fillStyle = '#f2c95d';
    ctx.beginPath();
    ctx.arc(-20 * s, 44 * s, 3 * s, 0, Math.PI * 2);
    ctx.arc(20 * s, 44 * s, 3 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (age === 9) {
    ctx.strokeStyle = 'rgba(255,248,232,0.55)';
    ctx.lineWidth = 4 * s;
    for (const sy of [44, 62, 80]) {
      ctx.beginPath();
      ctx.moveTo(-44 * s, sy * s);
      ctx.lineTo(44 * s, sy * s);
      ctx.stroke();
    }
  } else if (age === 13) {
    // Hoodie drawstrings
    ctx.strokeStyle = '#e7dfd0';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(-10 * s, 30 * s); ctx.lineTo(-12 * s, 64 * s);
    ctx.moveTo(10 * s, 30 * s); ctx.lineTo(12 * s, 64 * s);
    ctx.stroke();
  } else if (age === 22) {
    // Scarf & vocation lapel detail matching who she became
    ctx.fillStyle = grown?.scarfColor || '#efe2c7';
    ctx.strokeStyle = grown?.scarfBorder || '#8b7359';
    ctx.lineWidth = 1.8;
    rrect(ctx, -28 * s, 18 * s, 56 * s, 22 * s, 10 * s);
    ctx.fill();
    ctx.stroke();
    rrect(ctx, 8 * s, 32 * s, 16 * s, 44 * s, 6 * s);
    ctx.fill();
    ctx.stroke();
    // Little lapel pin / pocket detail (worm leaf, fountain pen, wrench pin, or chalk/brooch)
    ctx.fillStyle = grown?.pinColor || '#d4b054';
    ctx.beginPath();
    ctx.arc(-26 * s, 50 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    if (grown?.id === 'writes') {
      ctx.strokeStyle = '#2d2420';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(-26 * s, 42 * s);
      ctx.lineTo(-26 * s, 56 * s);
      ctx.stroke();
    }
  }

  // At Age 6 when she looks up to ask you something, she's holding a red checker in the air and forgot about it!
  if (age === 6 && state.talk?.status === 'asking') {
    ctx.save();
    const liftY = 18 * s + Math.sin(state.clock * 3.2) * 2.5 * s;
    // Little raised forearm & hand
    ctx.strokeStyle = shirtColor;
    ctx.lineWidth = 14 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(42 * s, 58 * s);
    ctx.quadraticCurveTo(58 * s, 36 * s, 56 * s, liftY);
    ctx.stroke();
    ctx.fillStyle = '#f8d3b4';
    ctx.strokeStyle = '#533525';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(56 * s, liftY - 2 * s, 8.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Forgotten red checker held up in the air!
    ctx.fillStyle = '#c83a2d';
    ctx.strokeStyle = '#6c1c15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(58 * s, liftY - 12 * s, 10 * s, 8 * s, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Folded arms when she catches you losing!
  if (state.mood === 'caught') {
    ctx.fillStyle = shirtColor;
    ctx.strokeStyle = '#3d281c';
    ctx.lineWidth = 2.4;
    rrect(ctx, -46 * s, 46 * s, 92 * s, 24 * s, 12 * s);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12 * s, 48 * s);
    ctx.lineTo(14 * s, 68 * s);
    ctx.stroke();
  }

  // Age 13 smartphone held on her left side!
  if (ch.hasPhone) {
    ctx.save();
    ctx.translate(-52 * s, 44 * s);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#252936';
    rrect(ctx, -13 * s, -22 * s, 26 * s, 44 * s, 5 * s);
    ctx.fill();
    ctx.fillStyle = '#a8d4f4';
    rrect(ctx, -10 * s, -18 * s, 20 * s, 35 * s, 3 * s);
    ctx.fill();
    ctx.restore();
  }

  // Neck
  ctx.fillStyle = '#f2c7a5';
  ctx.fillRect(-10 * s, headY + headR * 0.72, 20 * s, 20 * s);

  // Back hair layer
  const hairCol = '#5c3824';
  ctx.fillStyle = hairCol;
  if (age === 6) {
    // Cute bouncy pigtails!
    ctx.beginPath();
    ctx.arc(-headR * 1.15, headY - 4 * s, 18 * s, 0, Math.PI * 2);
    ctx.arc(headR * 1.15, headY - 4 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
    // Hair ties
    ctx.fillStyle = '#e55849';
    ctx.beginPath();
    ctx.arc(-headR * 0.92, headY - 8 * s, 5.5 * s, 0, Math.PI * 2);
    ctx.arc(headR * 0.92, headY - 8 * s, 5.5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (age === 9) {
    // Long side braid
    ctx.beginPath();
    ctx.arc(0, headY - 2 * s, headR * 1.08, 0, Math.PI * 2);
    ctx.fill();
    for (let bi = 0; bi < 4; bi++) {
      ctx.beginPath();
      ctx.arc(headR * 0.85, headY + (18 + bi * 13) * s, (10 - bi) * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (age === 13) {
    // Shoulder-length choppy hair hanging naturally along the sides (leaves neck & chin clean)
    ctx.beginPath();
    ctx.arc(0, headY - 4 * s, headR * 1.08, Math.PI, Math.PI * 2);
    ctx.lineTo(headR * 1.12, headY + 46 * s);
    ctx.quadraticCurveTo(headR * 0.92, headY + 52 * s, headR * 0.72, headY + 44 * s);
    ctx.lineTo(headR * 0.68, headY + 8 * s);
    ctx.lineTo(-headR * 0.68, headY + 8 * s);
    ctx.lineTo(-headR * 0.72, headY + 44 * s);
    ctx.quadraticCurveTo(-headR * 0.92, headY + 52 * s, -headR * 1.12, headY + 46 * s);
    ctx.closePath();
    ctx.fill();
  } else if (age === 17) {
    // Long flowing wavy hair framing her shoulders cleanly
    ctx.beginPath();
    ctx.arc(0, headY - 4 * s, headR * 1.1, Math.PI, Math.PI * 2);
    ctx.lineTo(headR * 1.18, headY + 58 * s);
    ctx.quadraticCurveTo(headR * 0.95, headY + 66 * s, headR * 0.74, headY + 54 * s);
    ctx.lineTo(headR * 0.7, headY + 10 * s);
    ctx.lineTo(-headR * 0.7, headY + 10 * s);
    ctx.lineTo(-headR * 0.74, headY + 54 * s);
    ctx.quadraticCurveTo(-headR * 0.95, headY + 66 * s, -headR * 1.18, headY + 58 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    // Age 22: Soft low bun & graceful side sweep
    ctx.beginPath();
    ctx.arc(0, headY - headR * 0.85, 18 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY - 4 * s, headR * 1.04, Math.PI, Math.PI * 2);
    ctx.lineTo(headR * 1.04, headY + 16 * s);
    ctx.lineTo(-headR * 1.04, headY + 16 * s);
    ctx.closePath();
    ctx.fill();
  }

  // Head / Face
  ctx.fillStyle = '#f8d3b4';
  ctx.strokeStyle = '#533525';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, headY, headR * 0.94, headR, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Front bangs / fringe
  ctx.fillStyle = hairCol;
  ctx.beginPath();
  ctx.arc(0, headY - 4 * s, headR * 0.98, Math.PI * 1.05, Math.PI * 1.95);
  ctx.quadraticCurveTo(headR * 0.2, headY - headR * 0.42, -headR * 0.96, headY - 6 * s);
  ctx.fill();

  // Warm rosy cheeks (stronger when caught cheating, snorting, or laughing!)
  ctx.fillStyle = state.mood === 'blush' || state.mood === 'happy' || state.mood === 'warm' || state.mood === 'snort'
    ? 'rgba(232, 114, 98, 0.48)'
    : 'rgba(232, 128, 108, 0.25)';
  ctx.beginPath();
  ctx.ellipse(-headR * 0.54, headY + headR * 0.24, 9 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(headR * 0.54, headY + headR * 0.24, 9 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // ---------- EXPRESSIVE LIVE EYE TRACKING ----------
  // Compute world coordinates of what she is looking at!
  const lookingAtYou = state.mood === 'glare' || state.mood === 'caught' || state.mood === 'warm'
    || state.mood === 'talk' || state.mood === 'look' || state.mood === 'nod'
    || state.gaze?.mode === 'you';
  let targetX = cx;
  let targetY = L.boardY + L.boardSize * 0.5;
  if (lookingAtYou) {
    // Looking straight UP at the grandparent!
    targetX = cx;
    targetY = cy + headY + 12;
  } else if (state.mood === 'quiet') {
    // Dropped gaze after "...never mind."
    targetX = cx;
    targetY = L.tableY + 20;
  } else if (state.squirrelTimer > 0 && !state.squirrelIgnored) {
    targetX = L.windowRect.x + L.windowRect.w * 0.5;
    targetY = L.windowRect.y + L.windowRect.h * 0.5;
  } else if (state.biscuitDistract > 0) {
    targetX = L.biscuitsPos.x;
    targetY = L.biscuitsPos.y;
  } else if (state.gaze && state.gaze.mode === 'phone' && ch.hasPhone) {
    targetX = cx - 52 * s;
    targetY = cy + 44 * s;
  } else if (state.gaze && state.gaze.mode === 'board') {
    const pt = squareCenter(L, state.gaze.r, state.gaze.c);
    targetX = pt.x;
    targetY = pt.y;
  }

  const eyeY = headY + 2 * s;
  const eyeOff = headR * 0.37;
  const eyeR = 7.4 * s;
  const blink = state.mood !== 'look' && (state.clock % 4.3) > 4.16;
  const squint = state.mood === 'glare' || state.mood === 'caught' || state.suspicion >= 2;

  for (const side of [-1, 1]) {
    const ex = side * eyeOff;
    const worldEX = cx + ex;
    const worldEY = cy + breath + eyeY;
    const dx = targetX - worldEX;
    const dy = targetY - worldEY;
    const dist = Math.hypot(dx, dy) || 1;
    const maxShift = 3.2 * s;
    const px = lookingAtYou ? 0 : (dx / dist) * Math.min(maxShift, dist * 0.03);
    const py = lookingAtYou ? -0.6 * s : (dy / dist) * Math.min(maxShift, dist * 0.03);

    if (state.mood === 'snort') {
      // Crinkled happy laughing eyes (^ ^)
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 2 * s, eyeR * 0.85, Math.PI + 0.25, Math.PI * 2 - 0.25);
      ctx.stroke();
    } else if (blink) {
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR * 0.8, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      // Sclera
      ctx.fillStyle = '#fffdf8';
      ctx.strokeStyle = '#4a3122';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeR, squint ? eyeR * 0.62 : eyeR * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Iris & pupil pointing directly at target!
      ctx.fillStyle = '#3f2818';
      ctx.beginPath();
      ctx.arc(ex + px, eyeY + py, 3.8 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + px + 1.3 * s, eyeY + py - 1.3 * s, 1.3 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyebrows!
    ctx.strokeStyle = '#4b2d1c';
    ctx.lineWidth = 2.4 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (state.mood === 'glare' || state.mood === 'caught') {
      ctx.moveTo(ex - 7 * s, eyeY - (10 + side * 2) * s);
      ctx.lineTo(ex + 7 * s, eyeY - (10 - side * 2) * s);
    } else if (state.mood === 'sad' || state.mood === 'quiet') {
      ctx.moveTo(ex - 7 * s, eyeY - (9 - side * 2.5) * s);
      ctx.lineTo(ex + 7 * s, eyeY - (9 + side * 2.5) * s);
    } else if (state.mood === 'look') {
      // Long thoughtful look: one eyebrow gently arched!
      const arch = side > 0 ? 3.5 : 0;
      ctx.moveTo(ex - 7 * s, eyeY - (11 + arch * 0.3) * s);
      ctx.quadraticCurveTo(ex, eyeY - (12.5 + arch) * s, ex + 7 * s, eyeY - (11 + arch * 0.3) * s);
    } else if (state.mood === 'talk') {
      // Open, curious raised eyebrows
      ctx.moveTo(ex - 7 * s, eyeY - 12.5 * s);
      ctx.quadraticCurveTo(ex, eyeY - 15.5 * s, ex + 7 * s, eyeY - 12.5 * s);
    } else if (state.mood === 'hum22' || state.mood === 'nod') {
      ctx.moveTo(ex - 7 * s, eyeY - 12 * s);
      ctx.quadraticCurveTo(ex, eyeY - 15 * s, ex + 7 * s, eyeY - 11.5 * s);
    } else {
      ctx.moveTo(ex - 7 * s, eyeY - 11.5 * s);
      ctx.quadraticCurveTo(ex, eyeY - 13.5 * s, ex + 7 * s, eyeY - 11.5 * s);
    }
    ctx.stroke();
  }

  // Mouth (tongue sticking out when Age 6 is thinking hard!)
  const mouthY = headY + headR * 0.48;
  ctx.strokeStyle = '#533525';
  ctx.lineWidth = 2.1 * s;
  ctx.lineCap = 'round';
  if (state.mood === 'happy' || state.mood === 'warm' || state.mood === 'snort') {
    ctx.beginPath();
    ctx.arc(0, mouthY - 3 * s, (state.mood === 'snort' ? 11.5 : 10) * s, 0.15, Math.PI - 0.15);
    ctx.stroke();
    if (age === 9) {
      // Cute missing front tooth gap grin!
      ctx.fillStyle = '#fffdf8';
      ctx.fillRect(-5 * s, mouthY + 1 * s, 4 * s, 4 * s);
      ctx.fillRect(2 * s, mouthY + 1 * s, 4 * s, 4 * s);
    }
  } else if (state.mood === 'talk') {
    // Open curious little mouth mid-question
    ctx.fillStyle = '#a84b44';
    ctx.beginPath();
    ctx.ellipse(0, mouthY + 1 * s, 4.5 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (state.mood === 'sad') {
    ctx.beginPath();
    ctx.arc(0, mouthY + 7 * s, 7 * s, Math.PI + 0.35, Math.PI * 2 - 0.35);
    ctx.stroke();
  } else if (state.mood === 'quiet') {
    ctx.beginPath();
    ctx.moveTo(-5 * s, mouthY + 2 * s);
    ctx.quadraticCurveTo(0, mouthY + 4 * s, 5 * s, mouthY + 2 * s);
    ctx.stroke();
  } else if (state.mood === 'look') {
    ctx.beginPath();
    ctx.moveTo(-6 * s, mouthY + 1 * s);
    ctx.quadraticCurveTo(2 * s, mouthY + 2 * s, 7 * s, mouthY - 1 * s);
    ctx.stroke();
  } else if (state.mood === 'glare' || state.mood === 'caught') {
    ctx.beginPath();
    ctx.moveTo(-8 * s, mouthY + 2 * s);
    ctx.lineTo(8 * s, mouthY + 1 * s);
    ctx.stroke();
  } else if (state.mood === 'hum22' || state.mood === 'nod') {
    // Soft knowing / warm little smile
    ctx.beginPath();
    ctx.arc(0, mouthY - 2 * s, 7.5 * s, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    // Thinking face! At Age 6 her tongue pokes out the side!
    ctx.beginPath();
    ctx.moveTo(-7 * s, mouthY);
    ctx.quadraticCurveTo(0, mouthY + 3 * s, 8 * s, mouthY - 1 * s);
    ctx.stroke();
    if (age === 6) {
      ctx.fillStyle = '#e56f74';
      ctx.strokeStyle = '#7a3538';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.ellipse(7 * s, mouthY + 3.5 * s, 5.2 * s, 4.2 * s, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawSpeechBubble(ctx, L, state) {
  if (state.talk?.status === 'asking') {
    drawTalkBubbleAndReplies(ctx, L, state);
    return;
  }
  if (!state.speech) return;
  const text = state.speech;
  const maxW = L.portrait ? Math.min(250, L.w - L.doorW - 36) : Math.min(290, L.w * 0.28);
  ctx.save();
  ctx.font = '600 14px Georgia, serif';
  const lines = wrapLines(ctx, text, maxW - 26);
  const lh = 19;
  const bw = Math.min(maxW, Math.max(108, ...lines.map((l) => ctx.measureText(l).width + 28)));
  const bh = lines.length * lh + 18;

  let bx, by;
  if (L.portrait) {
    bx = Math.max(L.doorW + 8, Math.min(L.w - bw - 8, L.girlX - bw / 2));
    by = Math.max(L.girlY + 34 * L.girlScale, L.tableY - bh - 6);
  } else {
    bx = Math.min(L.w - bw - 18, L.girlX + 76 * L.girlScale);
    by = Math.max(16, L.girlY - 56 * L.girlScale);
  }

  ctx.fillStyle = 'rgba(62, 40, 22, 0.16)';
  rrect(ctx, bx + 3, by + 4, bw, bh, 12);
  ctx.fill();

  ctx.fillStyle = state.mood === 'glare' || state.mood === 'caught' ? '#fff2e8' : '#fffbf0';
  ctx.strokeStyle = state.mood === 'glare' || state.mood === 'caught' ? '#a6382b' : '#5e4430';
  ctx.lineWidth = 2.2;
  rrect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#332319';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((ln, i) => {
    ctx.fillText(ln, bx + 14, by + 10 + (i + 0.5) * lh);
  });
  ctx.restore();
}

// Handwritten question bubble beside her face + 3 non-blocking short reply chips.
function drawTalkBubbleAndReplies(ctx, L, state) {
  const talk = state.talk;
  if (!talk || talk.status !== 'asking') return;
  const b = L.talkBubbleRect;
  const short = !L.portrait && L.h < 500;

  ctx.save();
  // Warm glow & handwritten paper bubble sized snugly to wrapped lines
  const fontSize = short ? 12.5 : L.portrait ? 13.5 : 14.5;
  ctx.font = `italic 700 ${fontSize}px Georgia, serif`;
  const lines = wrapLines(ctx, talk.askText, b.w - 24).slice(0, 3);
  const lh = short ? 15.5 : 18.5;
  const bh = lines.length * lh + (short ? 14 : 18);
  const by = L.portrait ? Math.min(L.tableY - bh - 6, b.y) : b.y;

  ctx.fillStyle = 'rgba(62, 40, 22, 0.18)';
  rrect(ctx, b.x + 3, by + 4, b.w, bh, 13);
  ctx.fill();

  ctx.fillStyle = '#fffdf3';
  ctx.strokeStyle = '#735238';
  ctx.lineWidth = 2.4;
  rrect(ctx, b.x, by, b.w, bh, 13);
  ctx.fill();
  ctx.stroke();

  // Speech pointer toward her face
  ctx.fillStyle = '#fffdf3';
  ctx.strokeStyle = '#735238';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (L.portrait) {
    const tx = Math.max(b.x + 24, Math.min(b.x + b.w - 24, L.girlX));
    ctx.moveTo(tx - 8, by + 1);
    ctx.lineTo(tx, by - 9);
    ctx.lineTo(tx + 8, by + 1);
  } else {
    const ty = Math.min(by + bh - 12, Math.max(by + 14, L.girlY - 12));
    ctx.moveTo(b.x + 1, ty - 7);
    ctx.lineTo(b.x - 10, ty);
    ctx.lineTo(b.x + 1, ty + 7);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Faint ruled paper line under handwritten words
  ctx.strokeStyle = 'rgba(130, 108, 165, 0.15)';
  ctx.lineWidth = 1;
  lines.forEach((_, i) => {
    const ly = by + (short ? 9 : 11) + (i + 1) * lh - 2;
    ctx.beginPath();
    ctx.moveTo(b.x + 12, ly);
    ctx.lineTo(b.x + b.w - 12, ly);
    ctx.stroke();
  });

  // Handwritten ink words
  ctx.fillStyle = '#33294d';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((ln, i) => {
    ctx.fillText(ln, b.x + 13, by + (short ? 7 : 9) + (i + 0.5) * lh);
  });

  // Three short reply chips (silly / honest / dodge — none is wrong!)
  const extraShift = !L.portrait ? (bh - b.h) : 0;
  for (let i = 0; i < Math.min(talk.replies.length, L.talkReplies.length); i++) {
    const r = L.talkReplies[i];
    const ry = r.baseY + extraShift;
    // Keep hit-rect synced with rendered position without compounding across frames
    r.y = ry;
    const rp = talk.replies[i];

    ctx.fillStyle = 'rgba(54, 34, 20, 0.16)';
    rrect(ctx, r.x + 2, ry + 3, r.w, r.h, 10);
    ctx.fill();

    ctx.fillStyle = '#faf0d6';
    ctx.strokeStyle = '#5c3d26';
    ctx.lineWidth = 2;
    rrect(ctx, r.x, ry, r.w, r.h, 10);
    ctx.fill();
    ctx.stroke();

    // Small numbered pip (1 / 2 / 3)
    const pipR = short ? 8 : 9.5;
    const pipX = r.x + 14;
    const pipY = ry + r.h * 0.5;
    ctx.fillStyle = '#8c4b37';
    ctx.beginPath();
    ctx.arc(pipX, pipY, pipR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.font = `700 ${short ? 10 : 11}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), pipX, pipY + 0.5);

    // Reply label
    ctx.fillStyle = '#332115';
    ctx.font = `700 ${short ? 11.5 : L.portrait ? 12.5 : 13}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let label = rp.label;
    const avail = r.w - 34;
    while (label.length > 6 && ctx.measureText(label).width > avail) {
      label = label.slice(0, -2) + '…';
    }
    ctx.fillText(label, r.x + 28, pipY + 0.5);
  }

  // Tiny whisper hint under the 3rd reply on desktop
  if (!L.portrait && !short && L.talkReplies.length === 3) {
    const last = L.talkReplies[2];
    ctx.fillStyle = 'rgba(72, 46, 26, 0.72)';
    ctx.font = 'italic 600 11px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('tap a reply — or just move', last.x + last.w - 4, last.y + last.h + 4);
  }
  ctx.restore();
}

// ---------- Wooden Table, Props & Checkers Board ----------

function drawTable(ctx, L) {
  const grad = ctx.createLinearGradient(0, L.tableY, 0, L.h);
  grad.addColorStop(0, '#c89563');
  grad.addColorStop(0.18, '#b9824f');
  grad.addColorStop(1, '#98663a');
  ctx.fillStyle = grad;
  ctx.fillRect(L.doorW, L.tableY, L.w - L.doorW, L.h - L.tableY);

  // Table top edge bevel
  ctx.fillStyle = '#deb180';
  ctx.fillRect(L.doorW, L.tableY, L.w - L.doorW, 6);
  ctx.strokeStyle = '#6c4424';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(L.doorW, L.tableY);
  ctx.lineTo(L.w, L.tableY);
  ctx.stroke();

  // Subtle oak grain lines
  ctx.strokeStyle = 'rgba(92, 54, 24, 0.12)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const gy = L.tableY + 26 + i * ((L.h - L.tableY) / 9);
    ctx.beginPath();
    ctx.moveTo(L.doorW, gy);
    ctx.quadraticCurveTo(L.w * 0.55, gy + ((i % 2) ? 7 : -7), L.w, gy);
    ctx.stroke();
  }
}

function drawTableProps(ctx, L, ch, state) {
  // 1. Teapot & Teacup on left side of board
  const tp = L.teaPos;
  ctx.save();
  ctx.translate(tp.x, tp.y);
  // Saucer & mug
  ctx.fillStyle = 'rgba(56, 32, 16, 0.22)';
  ctx.beginPath(); ctx.ellipse(2, 14, tp.r * 0.9, tp.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6efe0';
  ctx.strokeStyle = '#6b5340';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 10, tp.r * 0.82, tp.r * 0.38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Tea inside cup
  ctx.fillStyle = state.teaMoment ? '#c99762' : '#8a4f28';
  ctx.beginPath(); ctx.ellipse(0, 5, tp.r * 0.52, tp.r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  // Cup body
  ctx.strokeStyle = '#6b5340';
  ctx.beginPath(); ctx.arc(0, 2, tp.r * 0.55, 0, Math.PI); ctx.stroke();
  // Rising steam wisps
  ctx.strokeStyle = 'rgba(255, 252, 244, 0.55)';
  ctx.lineWidth = 2;
  for (const ox of [-7, 5]) {
    const wave = Math.sin(state.clock * 2.5 + ox) * 4;
    ctx.beginPath();
    ctx.moveTo(ox, -6);
    ctx.quadraticCurveTo(ox + wave, -20, ox - wave * 0.5, -34);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Plate of Biscuits on right side of board (tips over when knocked!)
  const bp = L.biscuitsPos;
  ctx.save();
  ctx.translate(bp.x, bp.y);
  const spilled = state.usedTricks.biscuits;
  if (spilled) ctx.rotate(0.42);
  ctx.fillStyle = 'rgba(56, 32, 16, 0.22)';
  ctx.beginPath(); ctx.ellipse(4, 7, bp.r * 1.15, bp.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#faf3e4';
  ctx.strokeStyle = '#8b745d';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, bp.r * 1.1, bp.r * 0.68, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Biscuits (scattered off plate if knocked over!)
  const crumbs = spilled
    ? [[-34, 18, '#b97b42'], [-14, 28, '#5a3624'], [28, 22, '#c58749'], [12, 34, '#b97b42']]
    : [[-10, -4, '#c58749'], [10, -2, '#b97b42'], [0, 6, '#5a3624']];
  for (const [bx, by, col] of crumbs) {
    ctx.fillStyle = col;
    ctx.strokeStyle = '#4e2f1a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(bx, by, bp.r * 0.34, bp.r * 0.24, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCheckerPiece(ctx, x, y, r, cell, { lifted = false, ghost = false } = {}) {
  const isHer = owner(cell) === 'g';
  const king = isKing(cell);
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.45;

  // Drop shadow
  ctx.fillStyle = lifted ? 'rgba(34, 18, 8, 0.36)' : 'rgba(34, 18, 8, 0.3)';
  ctx.beginPath();
  ctx.ellipse(x + (lifted ? 5 : 2), y + (lifted ? 11 : 4.5), r * 0.96, r * 0.88, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3D wooden rim thickness
  ctx.fillStyle = isHer ? '#7a201b' : '#b89f78';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top face gradient
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  if (isHer) {
    g.addColorStop(0, '#e65b4a');
    g.addColorStop(0.75, '#b83227');
    g.addColorStop(1, '#8c221a');
  } else {
    g.addColorStop(0, '#fff9eb');
    g.addColorStop(0.75, '#eddab6');
    g.addColorStop(1, '#c8ae82');
  }
  ctx.fillStyle = g;
  ctx.strokeStyle = isHer ? '#5c1712' : '#6c5335';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Turned wood concentric ridge
  ctx.strokeStyle = isHer ? 'rgba(255, 200, 175, 0.35)' : 'rgba(130, 96, 56, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.68, r * 0.62, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (king) {
    // Carved golden crown!
    ctx.fillStyle = isHer ? '#ffd978' : '#b57b24';
    ctx.strokeStyle = isHer ? '#6b3b12' : '#573612';
    ctx.lineWidth = 1.4;
    const kr = r * 0.42;
    ctx.beginPath();
    ctx.moveTo(x - kr, y + kr * 0.55);
    ctx.lineTo(x - kr, y - kr * 0.45);
    ctx.lineTo(x - kr * 0.35, y + kr * 0.05);
    ctx.lineTo(x, y - kr * 0.65);
    ctx.lineTo(x + kr * 0.35, y + kr * 0.05);
    ctx.lineTo(x + kr, y - kr * 0.45);
    ctx.lineTo(x + kr, y + kr * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawBoard(ctx, L, ch, state) {
  const { boardX: bx, boardY: by, boardSize: bs, sq } = L;
  const pad = 12;

  // Board outer walnut frame + shadow
  ctx.save();
  ctx.fillStyle = 'rgba(42, 22, 10, 0.35)';
  rrect(ctx, bx - pad + 5, by - pad + 8, bs + pad * 2, bs + pad * 2, 12);
  ctx.fill();

  const frameGrad = ctx.createLinearGradient(bx - pad, by - pad, bx + bs + pad, by + bs + pad);
  frameGrad.addColorStop(0, '#6e4527');
  frameGrad.addColorStop(1, '#4b2d18');
  ctx.fillStyle = frameGrad;
  rrect(ctx, bx - pad, by - pad, bs + pad * 2, bs + pad * 2, 11);
  ctx.fill();
  ctx.strokeStyle = '#331d0e';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // 6x6 squares
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const dark = isDark(r, c);
      ctx.fillStyle = dark ? '#7d5030' : '#f1dfc0';
      ctx.fillRect(bx + c * sq, by + r * sq, sq, sq);
      if (dark) {
        ctx.strokeStyle = 'rgba(48, 26, 12, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + c * sq + 0.5, by + r * sq + 0.5, sq - 1, sq - 1);
      }
    }
  }

  // Highlight where her eyes are currently resting!
  const distracted = state.squirrelTimer > 0 && !state.squirrelIgnored || state.biscuitDistract > 0;
  if (!distracted && state.gaze && state.gaze.mode === 'board' && state.phase === 'play') {
    const gx = bx + state.gaze.c * sq;
    const gy = by + state.gaze.r * sq;
    const pulse = 0.55 + 0.45 * Math.sin(state.clock * 4.5);
    const danger = !ch.playForReal && state.gaze.isJump;

    ctx.save();
    ctx.fillStyle = state.mood === 'hum22'
      ? `rgba(255, 224, 130, ${0.28 + pulse * 0.14})`
      : danger
        ? `rgba(242, 118, 84, ${0.22 + pulse * 0.14})`
        : `rgba(255, 238, 178, ${0.15 + pulse * 0.1})`;
    ctx.fillRect(gx + 2, gy + 2, sq - 4, sq - 4);

    ctx.strokeStyle = state.mood === 'hum22'
      ? '#ffe07d'
      : danger
        ? '#f26b4e'
        : 'rgba(255, 234, 165, 0.78)';
    ctx.lineWidth = danger || state.mood === 'hum22' ? 3 : 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(gx + 4, gy + 4, sq - 8, sq - 8);
    ctx.setLineDash([]);

    // Small eye icon in the corner of her focus square so the gaze mechanic is unmistakable!
    const ex = gx + sq - 12;
    const ey = gy + 11;
    ctx.fillStyle = danger ? '#fff0e6' : 'rgba(255, 250, 236, 0.9)';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 7.5, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = danger ? '#b83227' : '#533525';
    ctx.beginPath();
    ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Highlight legal destinations for selected/dragged piece
  if (state.legalTargets?.length) {
    for (const m of state.legalTargets) {
      const pt = squareCenter(L, m.to[0], m.to[1]);
      ctx.save();
      ctx.fillStyle = m.jump ? 'rgba(255, 219, 122, 0.34)' : 'rgba(248, 239, 212, 0.28)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, sq * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = m.jump ? '#ffd974' : '#f7e9c4';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Draw pieces on board (excluding any currently dragged or animating piece)
  const pieceR = sq * 0.38;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const cell = state.board[r][c];
      if (!cell) continue;
      if (state.drag && state.drag.r === r && state.drag.c === c) continue;
      if (state.anim && state.anim.hideTo && state.anim.to[0] === r && state.anim.to[1] === c) continue;
      if (state.anim && !state.anim.hideTo && state.anim.from[0] === r && state.anim.from[1] === c) continue;
      const pt = squareCenter(L, r, c);
      drawCheckerPiece(ctx, pt.x, pt.y, pieceR, cell);
    }
  }

  // Draw moving animated piece (smooth hop arc!)
  if (state.anim) {
    const a = state.anim;
    const t = Math.min(1, Math.max(0, a.t));
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const p0 = a.from[0] < 0
      ? { x: bx + (a.to[1] + 0.5) * sq, y: by - sq * 0.7 }
      : squareCenter(L, a.from[0], a.from[1]);
    const p1 = squareCenter(L, a.to[0], a.to[1]);
    const arcLift = Math.sin(t * Math.PI) * (a.hop ? sq * 0.42 : sq * 0.14);
    drawCheckerPiece(
      ctx,
      p0.x + (p1.x - p0.x) * ease,
      p0.y + (p1.y - p0.y) * ease - arcLift,
      pieceR,
      a.piece,
      { lifted: arcLift > 4 }
    );
  }

  // Draw currently dragged piece (with tender gentle hand tremor in Match 5!)
  if (state.drag) {
    let dx = state.drag.x;
    let dy = state.drag.y;
    if (ch.handTremor > 0) {
      dx += (Math.sin(state.clock * 15.5) * 0.65 + Math.sin(state.clock * 23.1) * 0.35) * ch.handTremor;
      dy += (Math.cos(state.clock * 13.7) * 0.65 + Math.cos(state.clock * 21.3) * 0.35) * ch.handTremor;
    }
    drawCheckerPiece(ctx, dx, dy - 6, pieceR * 1.07, state.drag.piece, { lifted: true });
  }

  ctx.restore();
}

// ---------- HUD: Chapter Banner, Suspicion Pips, Tricks, Match 5 Call-Out ----------

function drawHUD(ctx, L, ch, state) {
  ctx.save();

  // Top-left chapter badge (just right of door frame)
  const bx = L.doorW + 10;
  const by = 10;
  const badgeW = L.portrait ? 156 : 168;
  ctx.fillStyle = 'rgba(54, 34, 20, 0.82)';
  rrect(ctx, bx, by, badgeW, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Match ${ch.index + 1}/5 · Age ${ch.age}`, bx + badgeW / 2, by + 17);

  // Suspicion meter (Matches 1–3 only!)
  if (!ch.playForReal) {
    const sx = bx + badgeW + 8;
    const sw = 132;
    ctx.fillStyle = 'rgba(54, 34, 20, 0.78)';
    rrect(ctx, sx, by, sw, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#f5dfb8';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('DOUBT', sx + 12, by + 17);
    for (let i = 0; i < ch.suspicionMax; i++) {
      const filled = i < state.suspicion;
      const px = sx + 68 + i * 20;
      ctx.fillStyle = filled ? '#e85d46' : 'rgba(255, 240, 212, 0.25)';
      ctx.strokeStyle = filled ? '#fff0d6' : 'rgba(255, 240, 212, 0.5)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(px, by + 17, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    const sx = bx + badgeW + 8;
    ctx.fillStyle = 'rgba(66, 94, 72, 0.88)';
    rrect(ctx, sx, by, 126, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#fff5dc';
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch.age === 17 ? 'Play for real' : 'Play to win', sx + 63, by + 17);
  }

  // Cover-up trick buttons (Matches 1–3; on portrait, yield cleanly to reply chips while she asks a question)
  const hidePortraitTricks = L.portrait && state.talk?.status === 'asking';
  if (!ch.playForReal && state.phase === 'play' && !hidePortraitTricks) {
    for (const btn of L.tricks) {
      const used = Boolean(state.usedTricks[btn.id]);
      const squirrelWarn = btn.id === 'squirrel' && state.squirrelUsedInEarlierMatch && !used;
      ctx.save();
      ctx.fillStyle = used ? 'rgba(92, 68, 48, 0.45)' : '#fbf2dd';
      ctx.strokeStyle = used ? 'rgba(72, 50, 34, 0.4)' : squirrelWarn ? '#b85038' : '#533525';
      ctx.lineWidth = 2.2;
      rrect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = used ? '#dfd0b8' : '#352216';
      ctx.font = L.portrait ? '700 13px "Trebuchet MS", sans-serif' : '700 14px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h * 0.38);

      ctx.fillStyle = used ? '#c9b79c' : squirrelWarn ? '#a6382b' : '#7b6047';
      ctx.font = L.portrait ? '600 10px "Trebuchet MS", sans-serif' : '600 11px "Trebuchet MS", sans-serif';
      const subText = used ? 'used' : squirrelWarn ? 'she remembers' : btn.sub;
      ctx.fillText(subText, btn.x + btn.w / 2, btn.y + btn.h * 0.72);
      ctx.restore();
    }
  }

  // Multi-jump optional skip button
  if (state.chainPiece && state.phase === 'play') {
    const b = L.stayRect;
    ctx.fillStyle = '#f8e6be';
    ctx.strokeStyle = '#533525';
    ctx.lineWidth = 2.4;
    rrect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#332014';
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Stop here (skip 2nd)', b.x + b.w / 2, b.y + b.h / 2);
  }

  // Match 5: "Call her out" button appears once she hums and skips her jump!
  if (ch.age === 22 && state.hum22Seen && state.phase === 'play') {
    const b = L.callOutRect;
    const glow = 0.6 + 0.4 * Math.sin(state.clock * 3.5);
    ctx.save();
    ctx.fillStyle = `rgba(255, 224, 138, ${0.28 + glow * 0.22})`;
    rrect(ctx, b.x - 5, b.y - 5, b.w + 10, b.h + 10, 15);
    ctx.fill();

    ctx.fillStyle = '#fff5dc';
    ctx.strokeStyle = '#9c4330';
    ctx.lineWidth = 2.6;
    rrect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8b2f22';
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Call her out', b.x + b.w / 2, b.y + b.h * 0.38);
    ctx.fillStyle = '#5d4534';
    ctx.font = 'italic 600 11px Georgia, serif';
    ctx.fillText('“You saw that jump.”', b.x + b.w / 2, b.y + b.h * 0.72);
    ctx.restore();
  }

  // Subtle bottom hint strip during play
  if (state.tip && state.phase === 'play' && !L.portrait) {
    ctx.font = '600 12px "Trebuchet MS", sans-serif';
    const tw = Math.min(L.w - L.doorW - 36, ctx.measureText(state.tip).width + 36);
    const tx = Math.max(L.doorW + 14, Math.min(L.w - tw - 14, L.boardX + L.boardSize / 2 - tw / 2));
    const ty = Math.min(L.h - 28, L.boardY + L.boardSize + 18);
    ctx.fillStyle = 'rgba(46, 28, 16, 0.78)';
    rrect(ctx, tx, ty, tw, 24, 12);
    ctx.fill();
    ctx.fillStyle = '#fff4dc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.tip, tx + tw / 2, ty + 12);
  }

  ctx.restore();
}

// Her chair, pulled out and waiting for somebody.
function drawEmptyChair(ctx, L, clock) {
  const { x, y, w, h } = L.chairRect;
  ctx.save();
  ctx.fillStyle = `rgba(255, 226, 133, ${0.28 + 0.14 * Math.sin(clock * 2.6)})`;
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.5, w * 0.78, h * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8b5c3b';
  ctx.strokeStyle = '#4e311d';
  ctx.lineWidth = 2.4;
  for (const q of [0.1, 0.78]) { rrect(ctx, x + w * q, y + h * 0.6, w * 0.12, h * 0.4, 4); ctx.fill(); ctx.stroke(); }
  rrect(ctx, x + w * 0.08, y, w * 0.84, h * 0.62, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6c4529';
  for (const q of [0.24, 0.46, 0.68]) { rrect(ctx, x + w * q, y + h * 0.09, w * 0.1, h * 0.42, 4); ctx.fill(); }
  ctx.fillStyle = '#a06d47';
  rrect(ctx, x, y + h * 0.58, w, h * 0.1, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#cf5744';
  ctx.strokeStyle = '#7e2f24';
  rrect(ctx, x + 6, y + h * 0.45, w - 12, h * 0.15, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,245,228,0.45)';
  for (let i = 0; i < 4; i++) ctx.fillRect(x + 15 + i * 21, y + h * 0.47, 8, h * 0.11);
  ctx.restore();
}

function drawFridgeNote(ctx, L, fresh, clock) {
  const { x, y, w, h } = L.noteRect;
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.rotate(0.07 + (fresh ? Math.sin(clock * 3) * 0.05 : 0));
  ctx.fillStyle = 'rgba(60,34,14,0.25)';
  ctx.fillRect(-w / 2 + 3, 5, w, h);
  ctx.fillStyle = fresh ? '#fff2b0' : '#fffbea';
  ctx.fillRect(-w / 2, 0, w, h);
  ctx.strokeStyle = '#6a6596';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-w * 0.36, h * (0.38 + i * 0.19));
    ctx.quadraticCurveTo(0, h * (0.32 + i * 0.19), w * (i === 2 ? 0.05 : 0.36), h * (0.38 + i * 0.19)); ctx.stroke();
  }
  ctx.fillStyle = '#c04a38';
  ctx.beginPath(); ctx.arc(0, 4, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function renderScene(ctx, L, ch, state) {
  const title = state.mode === 'title';
  ctx.save();
  drawWallAndLighting(ctx, L, ch);
  drawFridge(ctx, L, ch, state);
  if (title && state.notes?.length) drawFridgeNote(ctx, L, state.freshNotes > 0, state.clock);
  drawWindowAndSquirrel(ctx, L, ch, state);
  if (title && state.chairOut && L.chairRect) drawEmptyChair(ctx, L, state.clock);
  else drawGranddaughter(ctx, L, ch, state);
  drawTable(ctx, L);
  drawTableProps(ctx, L, ch, state);
  drawBoard(ctx, L, ch, state);
  drawDoorFrameStrip(ctx, L, state);
  if (state.mode === 'match') {
    drawHUD(ctx, L, ch, state);
    drawSpeechBubble(ctx, L, state);
  }
  ctx.restore();
}
