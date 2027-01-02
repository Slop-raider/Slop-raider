// Renders the kitchen door frame with all five childhood pencil marks,
// both on-screen and as a high-resolution shareable PNG poster (720 x 1280).

function rrect(ctx, x, y, w, h, r) {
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

function drawDoodle(ctx, kind, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#4e4842';
  ctx.fillStyle = '#4e4842';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'squirrel') {
    // Little graphite squirrel doodle
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5, -4, 3.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, 1);
    ctx.bezierCurveTo(-13, -4, -12, -14, -4, -11);
    ctx.stroke();
  } else if (kind === 'biscuit') {
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    for (const [dx, dy] of [[-2, -2], [2, -1], [0, 2], [-2, 2]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-7, 4);
    ctx.lineTo(-7, -4);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(0, -6);
    ctx.lineTo(2.5, 0);
    ctx.lineTo(7, -4);
    ctx.lineTo(7, 4);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'note') {
    ctx.beginPath();
    ctx.arc(-3, 4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -8);
    ctx.lineTo(7, -5);
    ctx.stroke();
  } else if (kind === 'worm') {
    // Little worm in a bonnet doodle!
    ctx.beginPath();
    ctx.moveTo(-7, 4);
    ctx.bezierCurveTo(-2, 7, 1, -2, 6, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6, -3, 3.2, Math.PI, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'book') {
    ctx.strokeRect(-7, -5, 14, 10);
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(0, 5);
    ctx.stroke();
  } else if (kind === 'wheel') {
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.moveTo(-6.5, 0); ctx.lineTo(6.5, 0);
    ctx.moveTo(0, -6.5); ctx.lineTo(0, 6.5);
    ctx.stroke();
  } else if (kind === 'apple') {
    ctx.beginPath();
    ctx.arc(0, 1, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.quadraticCurveTo(2, -8, 5, -7);
    ctx.stroke();
  }
  ctx.restore();
}

// For a fib nobody caught.
export function drawGoldStar(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = '#f0b62e';
  ctx.strokeStyle = '#8f620d';
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5 + 0.12, q = i % 2 ? r * 0.45 : r;
    if (i) ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    else ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function wrapText(ctx, text, maxW) {
  const words = String(text || '').split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Heights mapped proportionally on the door frame (Age 6 near bottom -> Age 22 near top)
const MARK_RATIOS = [0.78, 0.635, 0.485, 0.335, 0.175];

export function drawDoorFramePoster(ctx, w, h, { marks = [], gp = 'Grandpa', stats = null } = {}) {
  ctx.save();
  // Warm kitchen wall backdrop around the wooden doorframe trim
  const wall = ctx.createLinearGradient(0, 0, w, h);
  wall.addColorStop(0, '#ead8ba');
  wall.addColorStop(1, '#d8be98');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, h);

  // Subtle wallpaper vertical stripes on the kitchen wall
  ctx.fillStyle = 'rgba(255, 248, 232, 0.25)';
  for (let x = 18; x < w; x += 36) ctx.fillRect(x, 0, 8, h);

  // The painted cream wooden door frame casing
  const frameX = w * 0.08;
  const frameW = w * 0.84;
  const frameY = h * 0.03;
  const frameH = h * 0.94;

  // Drop shadow on wall
  ctx.fillStyle = 'rgba(72, 46, 26, 0.22)';
  rrect(ctx, frameX + 8, frameY + 10, frameW, frameH, 8);
  ctx.fill();

  // Main painted cream timber
  const wood = ctx.createLinearGradient(frameX, 0, frameX + frameW, 0);
  wood.addColorStop(0, '#f3e7cf');
  wood.addColorStop(0.08, '#fbf4e4');
  wood.addColorStop(0.9, '#f6ebd5');
  wood.addColorStop(1, '#e1cfa9');
  ctx.fillStyle = wood;
  rrect(ctx, frameX, frameY, frameW, frameH, 6);
  ctx.fill();
  ctx.strokeStyle = '#9c7e59';
  ctx.lineWidth = Math.max(2, w * 0.004);
  ctx.stroke();

  // Inner moulding bead grooves on left & right of frame
  ctx.strokeStyle = 'rgba(130, 98, 66, 0.35)';
  ctx.lineWidth = Math.max(1.5, w * 0.0025);
  ctx.beginPath();
  ctx.moveTo(frameX + frameW * 0.06, frameY + 10);
  ctx.lineTo(frameX + frameW * 0.06, frameY + frameH - 10);
  ctx.moveTo(frameX + frameW * 0.94, frameY + 10);
  ctx.lineTo(frameX + frameW * 0.94, frameY + frameH - 10);
  ctx.stroke();

  // Faint wood grain & aged kitchen scuffs
  ctx.strokeStyle = 'rgba(155, 124, 86, 0.08)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 18; i++) {
    const gx = frameX + frameW * (0.1 + (i * 0.047));
    ctx.beginPath();
    ctx.moveTo(gx, frameY + 12);
    ctx.quadraticCurveTo(gx + ((i % 2) ? 4 : -4), frameY + frameH * 0.5, gx, frameY + frameH - 12);
    ctx.stroke();
  }

  // Ruler tick marks along the left moulding (100cm to 180cm)
  const tickLeft = frameX + frameW * 0.06;
  ctx.strokeStyle = 'rgba(92, 75, 58, 0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= 32; i++) {
    const ty = frameY + frameH * (0.14 + (i / 32) * 0.72);
    const long = i % 4 === 0;
    ctx.beginPath();
    ctx.moveTo(tickLeft, ty);
    ctx.lineTo(tickLeft + frameW * (long ? 0.038 : 0.02), ty);
    ctx.stroke();
  }

  // Header engraved/pencilled at top of doorframe
  const pad = w * 0.04;
  ctx.fillStyle = '#4e3b2b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(w * 0.048)}px Georgia, serif`;
  ctx.fillText("DON'T YOU DARE", w / 2, frameY + h * 0.055);
  ctx.fillStyle = '#7e634b';
  ctx.font = `italic 500 ${Math.round(w * 0.026)}px Georgia, serif`;
  ctx.fillText(`Kitchen Door Frame · ${gp}’s Table`, w / 2, frameY + h * 0.095);

  // Thin graphite divider
  ctx.strokeStyle = 'rgba(92, 75, 58, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(frameX + frameW * 0.14, frameY + h * 0.122);
  ctx.lineTo(frameX + frameW * 0.86, frameY + h * 0.122);
  ctx.stroke();

  // Draw each of the 5 pencil marks!
  const markStartX = frameX + frameW * 0.08;
  const markLineEnd = frameX + frameW * 0.25;
  const textX = frameX + frameW * 0.28;
  const maxTextW = frameW * 0.62;

  for (let i = 0; i < 5; i++) {
    const m = marks[i];
    const y = frameY + frameH * MARK_RATIOS[i];

    if (!m) {
      // Faint dotted placeholder for future years
      ctx.save();
      ctx.strokeStyle = 'rgba(130, 110, 88, 0.25)';
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(markStartX, y);
      ctx.lineTo(markLineEnd, y);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    // Hand-drawn double-pass graphite pencil tick
    ctx.save();
    ctx.strokeStyle = '#383431';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2.4, w * 0.0042);
    ctx.beginPath();
    ctx.moveTo(markStartX, y + 0.5);
    ctx.quadraticCurveTo((markStartX + markLineEnd) / 2, y - 1.2, markLineEnd, y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 52, 49, 0.45)';
    ctx.lineWidth = Math.max(1.2, w * 0.0022);
    ctx.beginPath();
    ctx.moveTo(markStartX + 4, y + 2);
    ctx.lineTo(markLineEnd - 3, y + 1.4);
    ctx.stroke();
    ctx.restore();

    if (m.star) drawGoldStar(ctx, (markStartX + markLineEnd) / 2, y - h * 0.021, w * 0.021);

    // Age & Height label (neat grandparent pencil)
    const hasTalk = Boolean(m.talkLine);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#3e352e';
    ctx.font = `700 ${Math.round(w * 0.03)}px Georgia, serif`;
    ctx.fillText(`Age ${m.age}  ·  ${m.heightCm} cm (${m.heightImp})`, textX, y - h * (hasTalk ? 0.022 : 0.015));

    // One line in her handwriting from that year's conversation!
    let nextY = y + h * 0.012;
    if (hasTalk) {
      ctx.save();
      ctx.font = `italic 700 ${Math.round(w * 0.024)}px Georgia, serif`;
      ctx.fillStyle = '#3b426b';
      const talkWrapped = wrapText(ctx, `“${m.talkLine}”`, maxTextW);
      talkWrapped.slice(0, 1).forEach((ln) => {
        ctx.fillText(ln, textX, y + h * 0.004);
      });
      ctx.restore();
      nextY = y + h * 0.031;
    }

    // Match quote in maturing handwriting feel (always show full 1-2 lines!)
    const quoteFont = i === 0
      ? `700 ${Math.round(w * 0.023)}px "Trebuchet MS", sans-serif`
      : i === 1
        ? `600 ${Math.round(w * 0.023)}px "Trebuchet MS", sans-serif`
        : i === 2
          ? `italic 600 ${Math.round(w * 0.023)}px "Trebuchet MS", sans-serif`
          : `italic 500 ${Math.round(w * 0.024)}px Georgia, serif`;
    ctx.font = quoteFont;
    ctx.fillStyle = '#53473d';
    const lines = wrapText(ctx, m.quote, maxTextW).slice(0, 2);
    const quoteStep = 0.022;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, textX, nextY + h * (idx * quoteStep));
    });

    // Marginalia / "GRANDPA IS A LIAR" scrawl!
    if (m.scrawl) {
      const isLiar = /LIAR/.test(m.scrawl);
      const scrawlY = hasTalk
        ? nextY + h * (lines.length > 1 ? 0.044 : 0.024)
        : y + h * (lines.length > 1 ? 0.056 : 0.036);
      ctx.save();
      ctx.translate(textX + maxTextW * 0.52, scrawlY);
      ctx.rotate(isLiar ? -0.05 : -0.02);
      ctx.textAlign = 'left';
      ctx.font = isLiar
        ? `800 ${Math.round(w * 0.024)}px "Trebuchet MS", sans-serif`
        : `italic 600 ${Math.round(w * 0.02)}px Georgia, serif`;
      ctx.fillStyle = isLiar ? '#9d3228' : '#7b634b';
      ctx.fillText(isLiar ? '★ ' + m.scrawl : '— ' + m.scrawl, -maxTextW * 0.52, 0);
      ctx.restore();
    }

    // Little graphite doodles aligned neatly beside Age & Height so they never touch the talk line
    if (m.doodles?.length) {
      const dScale = Math.max(0.8, w / 650);
      m.doodles.slice(0, 2).forEach((dk, di) => {
        drawDoodle(ctx, dk, frameX + frameW * (0.87 - di * 0.055), y - h * (hasTalk ? 0.022 : 0.014), dScale);
      });
    }
  }

  // Footer note on bottom of doorframe (including who she grew into!)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const grownLabel = marks[4]?.grownUpLabel;
  ctx.fillStyle = '#5c4736';
  ctx.font = `italic 600 ${Math.round(w * 0.0235)}px Georgia, serif`;
  ctx.fillText(grownLabel || 'One childhood, in five pencil marks.', w / 2, frameY + frameH * 0.908);

  if (stats && stats.completed > 0 && (stats.callOut + stats.takeWin) > 0) {
    const total = stats.callOut + stats.takeWin;
    const pctWin = Math.round((stats.takeWin / total) * 100);
    const pctCall = 100 - pctWin;
    ctx.fillStyle = '#8b735a';
    ctx.font = `600 ${Math.round(w * 0.02)}px "Trebuchet MS", sans-serif`;
    ctx.fillText(`${pctWin}% took the win at 22 · ${pctCall}% called her out`, w / 2, frameY + frameH * 0.948);
  }

  void pad;
  ctx.restore();
}

export function renderDoorFrameDataURL({ marks, gp, stats }) {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 1280;
  const ctx = c.getContext('2d');
  drawDoorFramePoster(ctx, c.width, c.height, { marks, gp, stats });
  return c.toDataURL ? c.toDataURL('image/png') : '';
}
