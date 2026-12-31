// Canvas 2D storybook rendering for the Museum of Lost Things:
// velvet cushions, museum-shaded stroke drawings, glass cases, offerings, furniture,
// the night guard, and Curator Barnaby the tortoise.
import { PALETTE, ROOM_BY_ID } from './catalog.mjs';

export function roundRectPath(ctx, x, y, w, h, r) {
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

function darkenHex(hex, amt = 0.38) {
  const h = hex.replace('#', '');
  const r = Math.max(0, Math.round(parseInt(h.slice(0, 2), 16) * (1 - amt)));
  const g = Math.max(0, Math.round(parseInt(h.slice(2, 4), 16) * (1 - amt)));
  const b = Math.max(0, Math.round(parseInt(h.slice(4, 6), 16) * (1 - amt)));
  return `rgb(${r},${g},${b})`;
}

// Plush tufted museum velvet cushion with gold piping & tassels.
export function drawVelvetCushion(ctx, x, y, w, h, color = '#6f222c', light = '#8c313d', dented = false) {
  ctx.save();
  // Soft shadow underneath cushion
  ctx.fillStyle = 'rgba(10, 5, 4, 0.55)';
  roundRectPath(ctx, x + 2, y + 4, w, h, Math.min(w, h) * 0.24);
  ctx.fill();

  // Main pillow gradient
  const g = ctx.createRadialGradient(x + w * 0.38, y + h * 0.34, w * 0.08, x + w * 0.5, y + h * 0.5, w * 0.65);
  g.addColorStop(0, light);
  g.addColorStop(0.68, color);
  g.addColorStop(1, darkenHex(color, 0.42));
  ctx.fillStyle = g;
  roundRectPath(ctx, x, y, w, h, Math.min(w, h) * 0.24);
  ctx.fill();

  // Subtle gold braided piping
  ctx.strokeStyle = 'rgba(222, 178, 92, 0.72)';
  ctx.lineWidth = Math.max(1.2, w * 0.025);
  roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, Math.min(w, h) * 0.2);
  ctx.stroke();

  // 4 tiny corner gold tassels
  ctx.fillStyle = '#d9a74e';
  const r = Math.max(1.8, w * 0.042);
  for (const [cx, cy] of [[x + 2, y + 2], [x + w - 2, y + 2], [x + 2, y + h - 2], [x + w - 2, y + h - 2]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Indented hollow when an exhibit ran away or was found
  if (dented) {
    const dg = ctx.createRadialGradient(x + w * 0.5, y + h * 0.52, w * 0.03, x + w * 0.5, y + h * 0.52, w * 0.32);
    dg.addColorStop(0, 'rgba(12, 5, 8, 0.48)');
    dg.addColorStop(1, 'rgba(12, 5, 8, 0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 0.52, w * 0.3, h * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function traceStroke(ctx, pts, ox, oy, size) {
  ctx.beginPath();
  if (pts.length === 1) {
    const px = ox + pts[0][0] * size;
    const py = oy + pts[0][1] * size;
    ctx.moveTo(px, py);
    ctx.lineTo(px + 0.4, py + 0.4);
    return;
  }
  ctx.moveTo(ox + pts[0][0] * size, oy + pts[0][1] * size);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
    const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
    ctx.quadraticCurveTo(ox + pts[i][0] * size, oy + pts[i][1] * size, ox + mx * size, oy + my * size);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(ox + last[0] * size, oy + last[1] * size);
}

// Renders any player or curator drawing with cast shadow, depth rim, gouache pigment, and warm highlight.
export function drawExhibitStrokes(ctx, strokes, x, y, size, { shadow = true } = {}) {
  if (!strokes || !strokes.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pass 1: Soft cast shadow onto the velvet cushion underneath
  if (shadow) {
    const sx = size * 0.045;
    const sy = size * 0.065;
    ctx.strokeStyle = 'rgba(12, 6, 4, 0.42)';
    for (const s of strokes) {
      ctx.lineWidth = Math.max(2, s.w * size * 1.06);
      traceStroke(ctx, s.pts, x + sx, y + sy, size);
      ctx.stroke();
    }
  }

  // Pass 2: Subtle dark rim for hand-painted volume
  for (const s of strokes) {
    const hex = PALETTE[s.c]?.hex || PALETTE[0].hex;
    ctx.strokeStyle = darkenHex(hex, 0.46);
    ctx.lineWidth = Math.max(2.4, s.w * size * 1.18);
    traceStroke(ctx, s.pts, x + size * 0.008, y + size * 0.012, size);
    ctx.stroke();
  }

  // Pass 3: Main gouache color stroke
  for (const s of strokes) {
    const hex = PALETTE[s.c]?.hex || PALETTE[0].hex;
    ctx.strokeStyle = hex;
    ctx.lineWidth = Math.max(1.8, s.w * size);
    traceStroke(ctx, s.pts, x, y, size);
    ctx.stroke();
  }

  // Pass 4: Delicate warm top-left museum spotlight sheen
  ctx.strokeStyle = 'rgba(255, 245, 220, 0.34)';
  for (const s of strokes) {
    ctx.lineWidth = Math.max(1, s.w * size * 0.32);
    traceStroke(ctx, s.pts, x - size * 0.012, y - size * 0.014, size);
    ctx.stroke();
  }

  ctx.restore();
}

// Draws a complete exhibit preview (velvet cushion + framed shaded strokes) onto a canvas.
export function drawExhibitPortrait(ctx, exhibit, w, h, { dented = false, showItem = true } = {}) {
  const room = ROOM_BY_ID[exhibit?.room] || ROOM_BY_ID.small;
  ctx.save();
  // Dark wood interior background
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.1, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, '#3a271d');
  bg.addColorStop(1, '#1a110d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const pad = Math.min(w, h) * 0.12;
  const cw = w - pad * 2;
  const ch = h - pad * 2;
  drawVelvetCushion(ctx, pad, pad + ch * 0.08, cw, ch * 0.86, room.velvet, room.velvetLight, dented);

  if (showItem && exhibit?.strokes?.length) {
    const s = Math.min(cw, ch) * 0.82;
    drawExhibitStrokes(ctx, exhibit.strokes, (w - s) / 2, (h - s) / 2 + ch * 0.02, s);
  }
  ctx.restore();
}

export function drawOffering(ctx, item, x, y, scale = 1, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (item === 'candle') {
    // Tiny brass saucer
    ctx.fillStyle = '#b98b3e';
    ctx.beginPath();
    ctx.ellipse(0, 4, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cream wax body
    ctx.fillStyle = '#f2e6cc';
    roundRectPath(ctx, -3.5, -7, 7, 11, 2);
    ctx.fill();
    ctx.fillStyle = '#dfd0b0';
    ctx.fillRect(0.5, -6, 2.5, 9);
    // Flickering flame
    const sway = Math.sin(time * 9 + x) * 1.1;
    const h = 7.5 + Math.sin(time * 13 + y) * 1.1;
    ctx.fillStyle = '#ff9c38';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.quadraticCurveTo(-4 + sway, -11, sway * 0.8, -7 - h);
    ctx.quadraticCurveTo(4 + sway, -11, 0, -7);
    ctx.fill();
    ctx.fillStyle = '#fff5b8';
    ctx.beginPath();
    ctx.ellipse(sway * 0.3, -10.2, 1.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'flower') {
    // Pressed museum flower
    ctx.strokeStyle = '#5f8a58';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, 5);
    ctx.quadraticCurveTo(-1, 0, 1, -4);
    ctx.stroke();
    ctx.fillStyle = '#e8b4b8';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.ellipse(1 + Math.cos(a) * 3.4, -4.5 + Math.sin(a) * 3.4, 2.6, 2.1, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8be4a';
    ctx.beginPath();
    ctx.arc(1, -4.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'biscuit') {
    // Little golden round biscuit
    ctx.fillStyle = '#8b5c2f';
    ctx.beginPath();
    ctx.arc(0, 1.5, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7a15a';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5c2f';
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2], [0, 0]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawGlassCase(ctx, ex, x, y, time, {
  empty = false,
  sulkingExhibit = null,
  highlighted = false,
  restless = false,
} = {}) {
  const room = ROOM_BY_ID[ex.room] || ROOM_BY_ID.small;
  const w = 114, h = 92;
  const left = x - w / 2, top = y - h / 2;
  const isSulking = Boolean(sulkingExhibit);
  const shakeX = isSulking ? Math.sin(time * 28 + x) * 2.5 : (restless ? Math.sin(time * 22) * 1.3 : 0);
  const shakeY = isSulking ? Math.cos(time * 24 + y) * 1.5 : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Ground shadow on oak floorboards
  ctx.fillStyle = 'rgba(7, 4, 3, 0.56)';
  roundRectPath(ctx, left + 4, top + 10, w, h + 6, 8);
  ctx.fill();

  // Mahogany wooden pedestal base
  const wood = ctx.createLinearGradient(left, top, left, top + h + 8);
  wood.addColorStop(0, '#5a3925');
  wood.addColorStop(0.65, '#3b2417');
  wood.addColorStop(1, '#26160e');
  ctx.fillStyle = wood;
  roundRectPath(ctx, left, top, w, h + 6, 7);
  ctx.fill();
  ctx.strokeStyle = highlighted ? '#f5cb73' : '#7a5235';
  ctx.lineWidth = highlighted ? 2.4 : 1.5;
  ctx.stroke();

  // Velvet interior recess
  const ix = left + 9, iy = top + 9, iw = w - 18, ih = h - 24;
  ctx.fillStyle = '#1b110c';
  roundRectPath(ctx, ix - 2, iy - 2, iw + 4, ih + 4, 5);
  ctx.fill();

  // Plush velvet cushion
  const dented = empty || ex.found;
  drawVelvetCushion(ctx, ix + 5, iy + 5, iw - 10, ih - 10, room.velvet, room.velvetLight, dented);

  // Exhibit inside case (either rightful exhibit, or wrong sulking exhibit!)
  const shown = isSulking ? sulkingExhibit : (!empty && !ex.found ? ex : null);
  if (shown) {
    const s = 54;
    const ox = x - s / 2;
    const oy = iy + (ih - s) / 2 + (isSulking ? 3 : 0);
    ctx.save();
    if (isSulking) {
      // Turned away / hunched slightly while sulking
      ctx.translate(x, oy + s / 2);
      ctx.rotate(-0.18 + Math.sin(time * 16) * 0.06);
      ctx.translate(-x, -(oy + s / 2));
    }
    drawExhibitStrokes(ctx, shown.strokes, ox, oy, s);
    ctx.restore();
  }

  // Bevelled glass vitrine cover
  if (ex.found) {
    // Standing open & empty! Propped glass lid tilted neatly at the top
    ctx.save();
    ctx.fillStyle = 'rgba(215, 238, 255, 0.16)';
    ctx.strokeStyle = 'rgba(230, 210, 165, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(left + 7, top + 6);
    ctx.lineTo(left + 16, top - 16);
    ctx.lineTo(left + w - 16, top - 16);
    ctx.lineTo(left + w - 7, top + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // Glass pane over cushion (slightly ajar if runaway escaped!)
    const ajar = empty ? -6 : 0;
    ctx.fillStyle = empty ? 'rgba(205, 228, 245, 0.09)' : 'rgba(215, 236, 248, 0.13)';
    roundRectPath(ctx, ix + ajar, iy + ajar * 0.5, iw, ih, 4);
    ctx.fill();

    // Diagonal glass reflection glint
    ctx.save();
    roundRectPath(ctx, ix + ajar, iy + ajar * 0.5, iw, ih, 4);
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 250, 235, 0.12)';
    ctx.beginPath();
    ctx.moveTo(ix + 10 + ajar, iy);
    ctx.lineTo(ix + 34 + ajar, iy);
    ctx.lineTo(ix + 4 + ajar, iy + ih);
    ctx.lineTo(ix - 18 + ajar, iy + ih);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Brass frame corners
    ctx.strokeStyle = empty ? 'rgba(235, 195, 110, 0.72)' : 'rgba(214, 174, 96, 0.55)';
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, ix + ajar, iy + ajar * 0.5, iw, ih, 4);
    ctx.stroke();
  }

  // Brass case number plaque on front rim
  const pw = 54, ph = 15;
  ctx.fillStyle = ex.found ? '#d9b566' : '#c99c49';
  roundRectPath(ctx, x - pw / 2, top + h - 11, pw, ph, 3);
  ctx.fill();
  ctx.strokeStyle = '#6e4c19';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#24140a';
  ctx.font = '700 10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ex.found ? 'FOUND' : `CASE ${ex.caseNum}`, x, top + h - 3.5);

  // Small brass "curated by Barnaby" tortoise dot or "me too" pip
  if (ex.meToo > 0) {
    ctx.fillStyle = '#f2d084';
    ctx.font = '700 9px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(`+${ex.meToo}`, left + w - 6, top + h - 3.5);
  }

  // Offerings lined up neatly on the floor ledge in front of the case
  const icons = [];
  if (ex.offerings?.candle > 0) icons.push('candle');
  if (ex.offerings?.flower > 0) icons.push('flower');
  if (ex.offerings?.biscuit > 0) icons.push('biscuit');
  if (ex.offerings?.candle > 1) icons.push('candle');
  icons.slice(0, 4).forEach((item, idx) => {
    const ox = left + 18 + idx * 24;
    const oy = top + h + 11;
    drawOffering(ctx, item, ox, oy, 1.05, time + idx * 0.7);
  });

  // Pending back-room gentle tag for owner
  if (ex.status === 'pending') {
    ctx.fillStyle = 'rgba(34, 22, 16, 0.85)';
    roundRectPath(ctx, x - 44, top - 14, 88, 15, 4);
    ctx.fill();
    ctx.strokeStyle = '#cfa04f';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f5dfb2';
    ctx.font = '700 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('IN BACK ROOM', x, top - 6.5);
  }

  ctx.restore();
}

export function drawFurniture(ctx, prop, time) {
  const { kind, x, y } = prop;
  ctx.save();
  ctx.translate(x, y);

  if (kind === 'umbrella_stand') {
    // Shadow
    ctx.fillStyle = 'rgba(8, 5, 4, 0.5)';
    ctx.beginPath();
    ctx.ellipse(3, 18, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Umbrellas peeking out
    const handles = [
      [-10, -24, '#c84b44', -0.2],
      [2, -28, '#557fa8', 0.05],
      [11, -22, '#e0a846', 0.24],
    ];
    for (const [hx, hy, col, rot] of handles) {
      ctx.save();
      ctx.rotate(rot);
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx, 8);
      ctx.lineTo(hx, hy);
      ctx.arc(hx + 4, hy, 4, Math.PI, 0, false);
      ctx.stroke();
      ctx.restore();
    }
    // Ceramic dark-teal & brass stand
    const g = ctx.createLinearGradient(-18, -8, 18, 18);
    g.addColorStop(0, '#365558');
    g.addColorStop(1, '#1c2f32');
    ctx.fillStyle = g;
    roundRectPath(ctx, -18, -8, 36, 28, 8);
    ctx.fill();
    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -6, 17, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'bench') {
    ctx.fillStyle = 'rgba(8, 5, 4, 0.5)';
    roundRectPath(ctx, -56, -12, 116, 36, 9);
    ctx.fill();
    // Turned wooden legs
    ctx.fillStyle = '#382114';
    ctx.fillRect(-48, 12, 8, 12);
    ctx.fillRect(40, 12, 8, 12);
    // Tufted crimson leather seat
    const g = ctx.createLinearGradient(0, -16, 0, 16);
    g.addColorStop(0, '#7d2930');
    g.addColorStop(1, '#4c161c');
    ctx.fillStyle = g;
    roundRectPath(ctx, -54, -15, 108, 30, 8);
    ctx.fill();
    ctx.strokeStyle = '#a87c3d';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Tufted buttons
    ctx.fillStyle = '#3b1015';
    for (const bx of [-30, 0, 30]) {
      ctx.beginPath();
      ctx.arc(bx, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'clock') {
    // Tall dark mahogany grandfather clock
    ctx.fillStyle = 'rgba(8, 5, 4, 0.5)';
    roundRectPath(ctx, -20, -34, 46, 76, 7);
    ctx.fill();
    ctx.fillStyle = '#402617';
    roundRectPath(ctx, -22, -38, 44, 76, 6);
    ctx.fill();
    ctx.strokeStyle = '#8b6136';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Clock dial
    ctx.fillStyle = '#f2e4c2';
    ctx.beginPath();
    ctx.arc(0, -18, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c29647';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Moving hands
    ctx.strokeStyle = '#25150c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(Math.cos(time * 0.25) * 7, -18 + Math.sin(time * 0.25) * 7);
    ctx.moveTo(0, -18);
    ctx.lineTo(Math.cos(time * 0.04) * 5, -18 + Math.sin(time * 0.04) * 5);
    ctx.stroke();
    // Pendulum window
    ctx.fillStyle = '#1b100a';
    roundRectPath(ctx, -11, 0, 22, 28, 4);
    ctx.fill();
    const swing = Math.sin(time * 2.2) * 6;
    ctx.strokeStyle = '#d4a64f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(swing, 21);
    ctx.stroke();
    ctx.fillStyle = '#e5ba5f';
    ctx.beginPath();
    ctx.arc(swing, 22, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'fern') {
    ctx.fillStyle = 'rgba(8, 5, 4, 0.45)';
    ctx.beginPath();
    ctx.ellipse(2, 16, 22, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#73422b';
    roundRectPath(ctx, -13, 0, 26, 18, 5);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI + (i / 6) * Math.PI * 2 + Math.sin(time * 0.8 + i) * 0.04;
      ctx.fillStyle = i % 2 ? '#396342' : '#4a7a51';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 14, -4 + Math.sin(a) * 11, 12, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'coat_rack') {
    ctx.fillStyle = 'rgba(8, 5, 4, 0.45)';
    ctx.beginPath();
    ctx.ellipse(2, 20, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, 20);
    ctx.stroke();
    // Draped scarf & coat
    ctx.fillStyle = '#364d63';
    roundRectPath(ctx, -14, -14, 24, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#b94e43';
    roundRectPath(ctx, -4, -18, 12, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#d4a64f';
    ctx.beginPath();
    ctx.arc(0, -24, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'curtain') {
    ctx.fillStyle = 'rgba(8, 5, 4, 0.48)';
    roundRectPath(ctx, -20, -28, 44, 62, 6);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#611c26' : '#7b2531';
      roundRectPath(ctx, -20 + i * 10, -28, 11, 58, 4);
      ctx.fill();
    }
    ctx.strokeStyle = '#d1a24b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-23, -29);
    ctx.lineTo(23, -29);
    ctx.stroke();
  } else if (kind === 'crates') {
    ctx.fillStyle = 'rgba(8, 5, 4, 0.48)';
    roundRectPath(ctx, -24, -14, 52, 42, 4);
    ctx.fill();
    ctx.fillStyle = '#6c4d32';
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 2;
    roundRectPath(ctx, -24, -16, 46, 38, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-24, -16);
    ctx.lineTo(22, 22);
    ctx.moveTo(22, -16);
    ctx.lineTo(-24, 22);
    ctx.stroke();
  } else if (kind === 'desk') {
    ctx.fillStyle = 'rgba(8, 5, 4, 0.5)';
    roundRectPath(ctx, -28, -26, 60, 58, 6);
    ctx.fill();
    ctx.fillStyle = '#4e311f';
    roundRectPath(ctx, -28, -28, 56, 54, 5);
    ctx.fill();
    ctx.strokeStyle = '#8b6239';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Tiny open ledger & green banker's lamp
    ctx.fillStyle = '#efe2c3';
    roundRectPath(ctx, -18, -10, 22, 16, 2);
    ctx.fill();
    ctx.fillStyle = '#34724a';
    roundRectPath(ctx, 6, -18, 14, 9, 3);
    ctx.fill();
    // Barnaby peeking neatly behind his desk
    drawTortoise(ctx, 2, 14, 0.46, time);
  }
  ctx.restore();
}

// Curator Barnaby: a very old tortoise with gold spectacles, bow tie, and clipboard.
export function drawTortoise(ctx, x, y, scale = 1, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = Math.sin(time * 1.8) * 1.6;
  // Shadow
  ctx.fillStyle = 'rgba(8, 5, 4, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 32, 42, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = '#6c7c56';
  roundRectPath(ctx, -30, 14, 14, 18, 6);
  ctx.fill();
  roundRectPath(ctx, 16, 14, 14, 18, 6);
  ctx.fill();

  // Domed old tortoise shell
  const sg = ctx.createRadialGradient(-10, -14 + bob, 6, 0, 0 + bob, 42);
  sg.addColorStop(0, '#6e6340');
  sg.addColorStop(0.7, '#4d462e');
  sg.addColorStop(1, '#312c1d');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.ellipse(0, 2 + bob, 36, 26, 0, Math.PI, 0, false);
  ctx.lineTo(36, 14 + bob);
  ctx.quadraticCurveTo(0, 22 + bob, -36, 14 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9c8a56';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Shell hexagonal patches
  ctx.strokeStyle = 'rgba(218, 198, 142, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -4 + bob, 13, 0, Math.PI * 2);
  ctx.stroke();

  // Wise head extending right
  ctx.fillStyle = '#7e8f66';
  ctx.beginPath();
  ctx.ellipse(38, -2 + bob, 16, 13, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#48543a';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Warm smile
  ctx.strokeStyle = '#2d3523';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(43, 1 + bob, 6, 0.15, 1.3);
  ctx.stroke();

  // Tiny gold spectacles
  ctx.strokeStyle = '#e8bd5e';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(43, -5 + bob, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1b1e16';
  ctx.beginPath();
  ctx.arc(44, -5 + bob, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Burgundy bow tie
  ctx.fillStyle = '#9e2e36';
  ctx.beginPath();
  ctx.moveTo(26, 9 + bob);
  ctx.lineTo(19, 5 + bob);
  ctx.lineTo(19, 13 + bob);
  ctx.closePath();
  ctx.moveTo(26, 9 + bob);
  ctx.lineTo(33, 5 + bob);
  ctx.lineTo(33, 13 + bob);
  ctx.closePath();
  ctx.fill();

  // Wooden clipboard tucked neatly at the side
  ctx.save();
  ctx.translate(-34, 4 + bob);
  ctx.rotate(-0.22);
  ctx.fillStyle = '#8d5b34';
  roundRectPath(ctx, -12, -16, 24, 30, 3);
  ctx.fill();
  ctx.fillStyle = '#f5e9ce';
  ctx.fillRect(-9, -11, 18, 22);
  ctx.fillStyle = '#c89e4b';
  ctx.fillRect(-5, -18, 10, 5);
  ctx.strokeStyle = '#7b6447';
  ctx.lineWidth = 1.2;
  for (let ly = -5; ly <= 6; ly += 4.5) {
    ctx.beginPath();
    ctx.moveTo(-6, ly);
    ctx.lineTo(6, ly);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

// Night guard with peaked cap, brass ring of keys, torch, and optional carried runaway.
export function drawGuard(ctx, x, y, angle, walkPhase, carrying, time) {
  ctx.save();
  ctx.translate(x, y);

  // Ground shadow
  ctx.fillStyle = 'rgba(6, 4, 3, 0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const stride = Math.sin(walkPhase) * 3.5;
  ctx.rotate(angle);

  // Shoulders / dark navy guard coat
  ctx.fillStyle = '#253244';
  ctx.strokeStyle = '#121924';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brass buttons & key ring at hip
  ctx.strokeStyle = '#e5b85a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(-4, -18 + stride * 0.2, 4.5, 0, Math.PI * 2);
  ctx.stroke();

  // Torch hand extending forward
  ctx.fillStyle = '#d9b596';
  ctx.beginPath();
  ctx.arc(17, 9, 5, 0, Math.PI * 2);
  ctx.fill();
  // Brass torch barrel
  ctx.fillStyle = '#c99842';
  roundRectPath(ctx, 14, 5.5, 16, 7, 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(30, 9, 2.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Peaked guard cap
  ctx.fillStyle = '#1a2433';
  ctx.beginPath();
  ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
  ctx.fill();
  // Cap brim facing forward
  ctx.fillStyle = '#0f141d';
  ctx.beginPath();
  ctx.ellipse(9, 0, 7, 9, 0, -Math.PI * 0.55, Math.PI * 0.55);
  ctx.fill();
  // Tiny brass cap badge
  ctx.fillStyle = '#e8bd5e';
  ctx.beginPath();
  ctx.arc(6, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // If carrying a caught runaway, draw it nestled safely beside the guard!
  if (carrying) {
    const cx = x + Math.cos(angle - 0.85) * 26;
    const cy = y + Math.sin(angle - 0.85) * 26 - 6 + Math.sin(time * 4) * 1.4;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 232, 175, 0.24)';
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    drawExhibitStrokes(ctx, carrying.strokes, cx - 18, cy - 18, 36, { shadow: false });
    ctx.restore();
  }
}
