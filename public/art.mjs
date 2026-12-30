// Hand-crafted Canvas 2D illustrations for every silly item, googly eyes, glue, planks,
// the construction crane, and antique brass plaques.
// All item art is drawn in local item coordinates (+x right, +y DOWN, scaled by ppm).

import { getItemSpec } from './items.mjs';

const INK = '#231f20';

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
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

function drawPolygon(ctx, verts) {
  ctx.beginPath();
  for (let i = 0; i < verts.length; i++) {
    const x = verts[i][0];
    const y = -verts[i][1]; // physics +y is UP -> canvas +y is DOWN
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// Draw one silly item in world coordinates at (sx, sy) with rotation -body.a and scale ppm.
export function drawItem(ctx, body, {
  ppm,
  sx,
  sy,
  lookAtWorld = null,
  stress = 0,
  thingsAbove = 0,
  panicking = false,
  highlight = false,
  showName = true,
  time = 0,
  isHanging = false,
} = {}) {
  const spec = getItemSpec(body.type);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-(body.a || 0));
  ctx.scale(ppm, ppm);

  const lw = Math.max(0.035, 2.2 / ppm);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Optional warm golden halo if highlighted (e.g., returning player's item!)
  if (highlight) {
    ctx.save();
    ctx.strokeStyle = '#ffdf4d';
    ctx.lineWidth = lw * 3.2;
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 5);
    drawPolygon(ctx, spec.verts);
    ctx.stroke();
    ctx.restore();
  }

  // Lashed wooden PLANK underneath if gifted!
  if (body.planked) {
    const halfW = Math.max(1.38, (spec.maxX - spec.minX) * 0.56);
    const py = -spec.minY - 0.04;
    ctx.fillStyle = '#c98b49';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    rr(ctx, -halfW, py, halfW * 2, 0.22, 0.05);
    ctx.fill();
    ctx.stroke();
    // Wood grain & nails
    ctx.strokeStyle = '#99602a';
    ctx.lineWidth = lw * 0.6;
    ctx.beginPath();
    ctx.moveTo(-halfW + 0.18, py + 0.08);
    ctx.lineTo(halfW - 0.24, py + 0.08);
    ctx.moveTo(-halfW + 0.35, py + 0.15);
    ctx.lineTo(halfW - 0.15, py + 0.15);
    ctx.stroke();
    ctx.fillStyle = '#d8dee6';
    for (const nx of [-halfW + 0.18, 0, halfW - 0.18]) {
      ctx.beginPath();
      ctx.ellipse(nx, py + 0.11, 0.04, 0.04, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Translate to geometric art center (undoing any CoM shift so art aligns with verts)
  ctx.save();
  ctx.translate(spec.artOffset[0], -spec.artOffset[1]);
  drawItemShape(ctx, body.type, lw, time, panicking || stress > 0.62);
  ctx.restore();

  // Golden glistening GLUE drips if gifted!
  if (body.glued) {
    ctx.save();
    ctx.fillStyle = '#f5c23b';
    ctx.strokeStyle = '#9e6c0d';
    ctx.lineWidth = lw * 0.7;
    const by = -spec.minY;
    const w = (spec.maxX - spec.minX) * 0.76;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, by - 0.06);
    ctx.lineTo(w * 0.5, by - 0.06);
    ctx.quadraticCurveTo(w * 0.45, by + 0.14, w * 0.30, by + 0.03);
    ctx.quadraticCurveTo(w * 0.12, by + 0.22, 0, by + 0.04);
    ctx.quadraticCurveTo(-w * 0.18, by + 0.18, -w * 0.35, by + 0.03);
    ctx.quadraticCurveTo(-w * 0.48, by + 0.14, -w * 0.5, by - 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Expressive Googly Eyes! (Skip eyes on a hanging item until it lands, or show curious eyes!)
  const isTired = !isHanging && thingsAbove >= 6;
  const isAsleep = body.type === 'cow' && !panicking && !isHanging && stress < 0.55;
  drawGooglyEyes(ctx, spec, body, {
    lw,
    lookAtWorld,
    stress,
    isTired,
    isAsleep,
    panicking,
    time,
  });

  // Owner Name Stamp on placed items
  if (showName && body.ownerName && !isHanging) {
    drawOwnerTag(ctx, spec, body.ownerName, body.isBot, ppm);
  }

  ctx.restore();
}

function drawItemShape(ctx, type, lw, time, awakeCow) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;

  switch (type) {
    case 'stone': {
      // Carved mossy cornerstone
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath();
      ctx.moveTo(-1.7, 0.55);
      ctx.lineTo(1.7, 0.55);
      ctx.lineTo(1.62, -0.55);
      ctx.lineTo(-1.62, -0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Bevel highlight & shadow
      ctx.fillStyle = '#b9c2cc';
      ctx.fillRect(-1.54, -0.48, 3.08, 0.16);
      ctx.fillStyle = '#757e87';
      ctx.fillRect(-1.62, 0.34, 3.24, 0.15);
      // Little moss tufts
      ctx.fillStyle = '#5eb04f';
      ctx.beginPath();
      ctx.ellipse(-1.25, -0.52, 0.28, 0.10, 0, 0, Math.PI * 2);
      ctx.ellipse(1.18, -0.51, 0.22, 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      // Stone chisel cracks
      ctx.strokeStyle = '#606870';
      ctx.lineWidth = lw * 0.65;
      ctx.beginPath();
      ctx.moveTo(-0.9, 0.55);
      ctx.lineTo(-0.78, 0.22);
      ctx.moveTo(1.05, -0.55);
      ctx.lineTo(0.95, -0.25);
      ctx.stroke();
      break;
    }

    case 'bathtub': {
      // Bubbles peeking out the top!
      ctx.fillStyle = '#d9f2ff';
      for (const [bx, by, br] of [[-0.85, -0.52, 0.22], [-0.45, -0.60, 0.26], [0.05, -0.56, 0.24], [0.55, -0.58, 0.25], [0.92, -0.50, 0.20]]) {
        ctx.beginPath();
        ctx.ellipse(bx, by, br, br * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Brass faucet on right
      ctx.strokeStyle = '#d4a135';
      ctx.lineWidth = lw * 1.4;
      ctx.beginPath();
      ctx.moveTo(1.12, -0.46);
      ctx.lineTo(1.12, -0.78);
      ctx.quadraticCurveTo(1.12, -0.88, 0.92, -0.84);
      ctx.stroke();
      // Claw feet
      ctx.fillStyle = '#d4a135';
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      for (const fx of [-0.92, 0.92]) {
        rr(ctx, fx - 0.16, 0.36, 0.32, 0.20, 0.08);
        ctx.fill();
        ctx.stroke();
      }
      // Porcelain tub body
      ctx.fillStyle = '#f8fbff';
      ctx.beginPath();
      ctx.moveTo(-1.32, -0.34);
      ctx.lineTo(1.32, -0.34);
      ctx.quadraticCurveTo(1.26, 0.44, 0.98, 0.46);
      ctx.lineTo(-0.98, 0.46);
      ctx.quadraticCurveTo(-1.26, 0.44, -1.32, -0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Soft porcelain sheen
      ctx.fillStyle = '#dce8f5';
      rr(ctx, -1.02, 0.20, 2.04, 0.18, 0.09);
      ctx.fill();
      // Rolled lip
      ctx.fillStyle = '#ffffff';
      rr(ctx, -1.35, -0.50, 2.70, 0.20, 0.10);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cow': {
      // Plump curled-up sleeping cow
      // Tail
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 1.1;
      ctx.beginPath();
      ctx.moveTo(1.12, 0.12);
      ctx.quadraticCurveTo(1.32, 0.30, 1.24, 0.48);
      ctx.stroke();
      // Body
      ctx.fillStyle = '#fffdf7';
      ctx.lineWidth = lw;
      rr(ctx, -1.16, -0.56, 2.32, 1.14, 0.48);
      ctx.fill();
      ctx.stroke();
      // Cute black dairy spots
      ctx.fillStyle = '#2c2b30';
      ctx.beginPath();
      ctx.ellipse(0.32, -0.24, 0.38, 0.26, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0.84, 0.18, 0.26, 0.22, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-0.18, 0.28, 0.28, 0.20, 0.15, 0, Math.PI * 2);
      ctx.fill();
      // Tucked hooves
      ctx.fillStyle = '#3b373d';
      rr(ctx, -0.78, 0.40, 0.38, 0.20, 0.09);
      ctx.fill();
      ctx.stroke();
      rr(ctx, 0.40, 0.40, 0.38, 0.20, 0.09);
      ctx.fill();
      ctx.stroke();
      // Horns & ears
      ctx.fillStyle = '#e5cfa0';
      ctx.beginPath();
      ctx.ellipse(-0.96, -0.58, 0.09, 0.16, -0.35, 0, Math.PI * 2);
      ctx.ellipse(-0.42, -0.58, 0.09, 0.16, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5a9b8';
      ctx.beginPath();
      ctx.ellipse(-1.16, -0.32, 0.18, 0.10, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Pink muzzle
      ctx.fillStyle = '#f7b2c4';
      rr(ctx, -1.24, -0.02, 0.72, 0.44, 0.20);
      ctx.fill();
      ctx.stroke();
      // Nostrils
      ctx.fillStyle = '#8c4c5d';
      ctx.beginPath();
      ctx.ellipse(-1.02, 0.16, 0.055, 0.04, 0, 0, Math.PI * 2);
      ctx.ellipse(-0.74, 0.16, 0.055, 0.04, 0, 0, Math.PI * 2);
      ctx.fill();
      // Floating Zzz when peacefully asleep
      if (!awakeCow) {
        const bob = Math.sin(time * 2.4) * 0.06;
        ctx.fillStyle = '#4776c2';
        ctx.font = '900 0.26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('z', -1.06, -0.70 + bob);
        ctx.font = '900 0.34px sans-serif';
        ctx.fillText('Z', -0.82, -0.92 - bob);
      }
      break;
    }

    case 'piano': {
      // Glossy black Grand Piano with propped lid & ivory keys
      // Legs
      ctx.fillStyle = '#1b1d24';
      for (const lx of [-1.06, 0.12, 0.96]) {
        ctx.fillRect(lx - 0.10, 0.16, 0.20, 0.52);
        ctx.strokeRect(lx - 0.10, 0.16, 0.20, 0.52);
      }
      // Pedals
      ctx.fillStyle = '#e0b33e';
      ctx.fillRect(-0.34, 0.52, 0.44, 0.14);
      // Propped lid (triangle wedge)
      ctx.fillStyle = '#1f222b';
      ctx.beginPath();
      ctx.moveTo(-1.18, -0.22);
      ctx.lineTo(0.45, -0.72);
      ctx.lineTo(1.22, -0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Brass prop stick
      ctx.strokeStyle = '#e0b33e';
      ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.moveTo(0.40, -0.66);
      ctx.lineTo(0.55, -0.18);
      ctx.stroke();
      // Main glossy body
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      ctx.fillStyle = '#252833';
      rr(ctx, -1.26, -0.26, 2.52, 0.48, 0.08);
      ctx.fill();
      ctx.stroke();
      // Glossy white specular highlight
      ctx.fillStyle = '#484f63';
      rr(ctx, -1.12, -0.18, 1.4, 0.10, 0.04);
      ctx.fill();
      // Ivory keyboard strip!
      ctx.fillStyle = '#fffef5';
      ctx.fillRect(-1.16, 0.02, 1.32, 0.18);
      ctx.strokeRect(-1.16, 0.02, 1.32, 0.18);
      ctx.fillStyle = '#191a20';
      for (let kx = -1.04; kx < 0.06; kx += 0.18) {
        ctx.fillRect(kx, 0.02, 0.09, 0.11);
      }
      break;
    }

    case 'cake': {
      // 3-tier Wedding Cake with scalloped frosting & cherries
      // Bottom tier
      ctx.fillStyle = '#fff5f8';
      rr(ctx, -0.92, 0.24, 1.84, 0.60, 0.08);
      ctx.fill();
      ctx.stroke();
      // Middle tier
      ctx.fillStyle = '#ffe2ec';
      rr(ctx, -0.74, -0.32, 1.48, 0.56, 0.08);
      ctx.fill();
      ctx.stroke();
      // Top tier
      ctx.fillStyle = '#fff5f8';
      rr(ctx, -0.54, -0.82, 1.08, 0.50, 0.08);
      ctx.fill();
      ctx.stroke();
      // Pink frosting drips on each tier
      ctx.fillStyle = '#f57da4';
      for (const [ty, tw] of [[0.24, 1.84], [-0.32, 1.48], [-0.82, 1.08]]) {
        ctx.beginPath();
        ctx.rect(-tw / 2, ty, tw, 0.14);
        ctx.fill();
        for (let sx = -tw / 2 + 0.14; sx < tw / 2 - 0.08; sx += 0.26) {
          ctx.beginPath();
          ctx.ellipse(sx, ty + 0.14, 0.12, 0.09, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Cherry topper
      ctx.fillStyle = '#e0283d';
      ctx.beginPath();
      ctx.ellipse(0, -0.92, 0.12, 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'canoe': {
      // Birchbark / Red Canoe with wooden gunwale & paddle
      ctx.fillStyle = '#d9483b';
      ctx.beginPath();
      ctx.moveTo(-1.74, -0.42);
      ctx.quadraticCurveTo(-1.25, 0.44, 0, 0.46);
      ctx.quadraticCurveTo(1.25, 0.44, 1.74, -0.42);
      ctx.quadraticCurveTo(0, -0.18, -1.74, -0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cream racing stripe
      ctx.strokeStyle = '#ffefc2';
      ctx.lineWidth = lw * 1.4;
      ctx.beginPath();
      ctx.moveTo(-1.38, -0.10);
      ctx.quadraticCurveTo(0, 0.12, 1.38, -0.10);
      ctx.stroke();
      // Wooden trim rim
      ctx.strokeStyle = '#9e5d28';
      ctx.lineWidth = lw * 1.5;
      ctx.beginPath();
      ctx.moveTo(-1.74, -0.42);
      ctx.quadraticCurveTo(0, -0.16, 1.74, -0.42);
      ctx.stroke();
      // Paddle resting across it
      ctx.strokeStyle = '#d69c56';
      ctx.lineWidth = lw * 1.2;
      ctx.beginPath();
      ctx.moveTo(-1.15, -0.34);
      ctx.lineTo(1.05, -0.50);
      ctx.stroke();
      ctx.fillStyle = '#c4833b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.7;
      ctx.beginPath();
      ctx.ellipse(1.12, -0.51, 0.24, 0.09, -0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'fridge': {
      // Retro mint-green refrigerator with chrome handles & magnets
      ctx.fillStyle = '#8de0c6';
      rr(ctx, -0.76, -1.04, 1.52, 2.08, 0.18);
      ctx.fill();
      ctx.stroke();
      // Glossy highlight strip
      ctx.fillStyle = '#b9f2df';
      rr(ctx, -0.62, -0.92, 0.22, 1.84, 0.08);
      ctx.fill();
      // Freezer seam
      ctx.beginPath();
      ctx.moveTo(-0.76, -0.18);
      ctx.lineTo(0.76, -0.18);
      ctx.stroke();
      // Chrome handles
      ctx.fillStyle = '#e5edf2';
      rr(ctx, 0.44, -0.74, 0.14, 0.40, 0.06);
      ctx.fill();
      ctx.stroke();
      rr(ctx, 0.44, 0.02, 0.14, 0.56, 0.06);
      ctx.fill();
      ctx.stroke();
      // Cute fridge magnets & sticky note
      ctx.fillStyle = '#ffeb5e';
      ctx.fillRect(-0.46, 0.12, 0.34, 0.30);
      ctx.strokeRect(-0.46, 0.12, 0.34, 0.30);
      ctx.fillStyle = '#e84a5f';
      ctx.beginPath();
      ctx.ellipse(-0.30, 0.12, 0.07, 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'cheese': {
      // Giant Swiss Cheese Wedge
      ctx.fillStyle = '#ffca3a';
      ctx.beginPath();
      ctx.moveTo(-1.12, 0.56);
      ctx.lineTo(1.12, 0.56);
      ctx.lineTo(1.12, -0.64);
      ctx.lineTo(-1.12, -0.06);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Darker wax rind on top slope
      ctx.strokeStyle = '#e0911b';
      ctx.lineWidth = lw * 1.8;
      ctx.beginPath();
      ctx.moveTo(-1.10, -0.06);
      ctx.lineTo(1.10, -0.62);
      ctx.stroke();
      // Swiss cheese holes
      ctx.fillStyle = '#e09f1f';
      ctx.strokeStyle = '#b87b0f';
      ctx.lineWidth = lw * 0.6;
      for (const [hx, hy, hr] of [[-0.58, 0.22, 0.18], [0.02, 0.32, 0.14], [0.64, 0.26, 0.16], [0.80, -0.26, 0.12], [-0.18, -0.02, 0.10]]) {
        ctx.beginPath();
        ctx.ellipse(hx, hy, hr, hr * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'duck': {
      // Oversized carnival Rubber Ducky
      ctx.fillStyle = '#ffe033';
      // Body
      ctx.beginPath();
      ctx.ellipse(0.08, 0.24, 0.90, 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tail flip
      ctx.beginPath();
      ctx.moveTo(0.70, 0.04);
      ctx.lineTo(1.02, -0.18);
      ctx.lineTo(0.86, 0.30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Head
      ctx.beginPath();
      ctx.ellipse(-0.22, -0.34, 0.48, 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Orange bill
      ctx.fillStyle = '#ff7b24';
      ctx.beginPath();
      ctx.ellipse(-0.74, -0.26, 0.28, 0.13, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Wing curve
      ctx.fillStyle = '#f5ca16';
      ctx.beginPath();
      ctx.ellipse(0.24, 0.22, 0.44, 0.24, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'sofa': {
      // Plush red velvet sofa with plump cushions & wooden feet
      // Wooden feet
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(-1.32, 0.44, 0.22, 0.16);
      ctx.fillRect(1.10, 0.44, 0.22, 0.16);
      // Backrest
      ctx.fillStyle = '#b52b3d';
      rr(ctx, -1.32, -0.62, 2.64, 0.86, 0.24);
      ctx.fill();
      ctx.stroke();
      // Seat cushions
      ctx.fillStyle = '#db3d52';
      rr(ctx, -1.16, -0.06, 1.14, 0.44, 0.14);
      ctx.fill();
      ctx.stroke();
      rr(ctx, 0.02, -0.06, 1.14, 0.44, 0.14);
      ctx.fill();
      ctx.stroke();
      // Base frame
      ctx.fillStyle = '#9e2131';
      rr(ctx, -1.42, 0.26, 2.84, 0.22, 0.08);
      ctx.fill();
      ctx.stroke();
      // Rolled armrests
      ctx.fillStyle = '#c9384a';
      rr(ctx, -1.48, -0.32, 0.34, 0.72, 0.16);
      ctx.fill();
      ctx.stroke();
      rr(ctx, 1.14, -0.32, 0.34, 0.72, 0.16);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'anvil': {
      // Classic cartoon iron blacksmith anvil
      ctx.fillStyle = '#4e5561';
      ctx.beginPath();
      ctx.moveTo(-1.06, -0.54);
      ctx.lineTo(1.08, -0.54);
      ctx.lineTo(0.84, -0.14);
      ctx.lineTo(0.56, 0.14);
      ctx.lineTo(0.86, 0.56);
      ctx.lineTo(-0.86, 0.56);
      ctx.lineTo(-0.56, 0.14);
      ctx.lineTo(-0.76, -0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Metallic highlight
      ctx.fillStyle = '#798496';
      ctx.fillRect(-0.92, -0.46, 1.84, 0.12);
      // "1 TON" stencil
      ctx.fillStyle = '#d4dbe6';
      ctx.font = '900 0.24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('1 TON', 0, 0.44);
      break;
    }

    case 'bookshelf': {
      // Overstuffed wooden bookcase with colorful books
      ctx.fillStyle = '#9c5f2e';
      rr(ctx, -0.96, -0.89, 1.92, 1.78, 0.06);
      ctx.fill();
      ctx.stroke();
      // Inner recessed shelves
      ctx.fillStyle = '#5c3518';
      ctx.fillRect(-0.84, -0.77, 1.68, 0.46);
      ctx.fillRect(-0.84, -0.22, 1.68, 0.46);
      ctx.fillRect(-0.84, 0.33, 1.68, 0.44);
      // Colorful book spines!
      const palette = ['#e6534b', '#3d8de0', '#58b86b', '#f2be35', '#9c5ce0', '#ed823b'];
      const rows = [[-0.77, 0.46], [-0.22, 0.46], [0.33, 0.44]];
      rows.forEach(([ry, rh], r) => {
        let bx = -0.80;
        for (let i = 0; i < 8 && bx < 0.66; i++) {
          const bw = 0.16 + ((i * 7 + r * 3) % 3) * 0.04;
          const bh = rh * (0.76 + ((i + r) % 3) * 0.09);
          ctx.fillStyle = palette[(i + r * 2) % palette.length];
          ctx.fillRect(bx, ry + rh - bh, bw, bh);
          ctx.strokeStyle = INK;
          ctx.lineWidth = lw * 0.55;
          ctx.strokeRect(bx, ry + rh - bh, bw, bh);
          bx += bw + 0.02;
        }
      });
      break;
    }

    case 'suitcase':
    default: {
      // Vintage travel trunk with leather straps & stickers
      ctx.fillStyle = '#995c30';
      rr(ctx, -1.05, -0.62, 2.10, 1.24, 0.12);
      ctx.fill();
      ctx.stroke();
      // Leather straps
      ctx.fillStyle = '#573015';
      ctx.fillRect(-0.68, -0.62, 0.22, 1.24);
      ctx.fillRect(0.46, -0.62, 0.22, 1.24);
      ctx.strokeRect(-0.68, -0.62, 0.22, 1.24);
      ctx.strokeRect(0.46, -0.62, 0.22, 1.24);
      // Brass corner brackets
      ctx.fillStyle = '#e6b83c';
      for (const [cx, cy] of [[-1.05, -0.62], [0.85, -0.62], [-1.05, 0.42], [0.85, 0.42]]) {
        ctx.fillRect(cx, cy, 0.20, 0.20);
        ctx.strokeRect(cx, cy, 0.20, 0.20);
      }
      // Handle
      ctx.strokeStyle = '#573015';
      ctx.lineWidth = lw * 1.4;
      ctx.beginPath();
      ctx.moveTo(-0.26, -0.62);
      ctx.quadraticCurveTo(0, -0.84, 0.26, -0.62);
      ctx.stroke();
      // Travel stickers
      ctx.fillStyle = '#48a8e8';
      ctx.beginPath();
      ctx.ellipse(-0.18, 0.22, 0.20, 0.14, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f55d5d';
      ctx.fillRect(0.08, -0.34, 0.28, 0.20);
      break;
    }
  }
}

function drawGooglyEyes(ctx, spec, body, { lw, lookAtWorld, stress, isTired, isAsleep, panicking, time }) {
  const r = spec.eyeRadius * (panicking ? 1.18 : 1 + Math.min(0.22, stress * 0.2));

  // Compute look direction in local space
  let lx = 0;
  let ly = -1; // default look UP!
  if (lookAtWorld) {
    const dx = lookAtWorld.x - body.x;
    const dy = lookAtWorld.y - body.y;
    const ca = Math.cos(-(body.a || 0));
    const sa = Math.sin(-(body.a || 0));
    const rotX = dx * ca - dy * sa;
    const rotY = dx * sa + dy * ca;
    const len = Math.hypot(rotX, rotY) || 1;
    lx = rotX / len;
    ly = -rotY / len; // canvas +y is DOWN
  }

  for (let i = 0; i < spec.eyes.length; i++) {
    const ex = spec.eyes[i][0];
    const ey = -spec.eyes[i][1];

    if (isAsleep) {
      // Cute closed sleeping eyelids
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 1.1;
      ctx.beginPath();
      ctx.arc(ex, ey, r * 0.72, 0.2, Math.PI - 0.2);
      ctx.stroke();
      continue;
    }

    // White sclera
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.85;
    ctx.beginPath();
    ctx.ellipse(ex, ey, r, r * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pupil
    let px = ex + lx * r * 0.42;
    let py = ey + ly * r * 0.42;
    if (panicking) {
      const spin = time * 12 + i * 2.1;
      px = ex + Math.cos(spin) * r * 0.42;
      py = ey + Math.sin(spin) * r * 0.42;
    }
    const pr = panicking ? r * 0.32 : r * 0.46;
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(px, py, pr, pr, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny white sparkle glint
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(px - pr * 0.32, py - pr * 0.32, pr * 0.30, pr * 0.30, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tired drooping eyelid when buried under 6+ items!
    if (isTired && !panicking) {
      ctx.fillStyle = '#d9c6b0';
      ctx.beginPath();
      ctx.ellipse(ex, ey - r * 0.36, r * 1.02, r * 0.56, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Nervous / tired sweat drop!
  if ((isTired || stress > 0.65) && !isAsleep) {
    const first = spec.eyes[0];
    const sx = first[0] - r * 1.45;
    const sy = -first[1] - r * 0.4 + Math.sin(time * 4) * 0.04;
    ctx.fillStyle = '#6ec8ff';
    ctx.strokeStyle = '#246699';
    ctx.lineWidth = lw * 0.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 0.14);
    ctx.quadraticCurveTo(sx + 0.10, sy + 0.04, sx, sy + 0.12);
    ctx.quadraticCurveTo(sx - 0.10, sy + 0.04, sx, sy - 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawOwnerTag(ctx, spec, name, isBot, ppm) {
  if (ppm < 18) return;
  const label = name.slice(0, 12);
  const y = -spec.minY - 0.23;
  ctx.save();
  const maxW = Math.max(1.1, spec.w * 0.88);
  let fontSize = 0.21;
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
  let measured = ctx.measureText(label).width;
  if (measured + 0.18 > maxW) {
    fontSize = Math.max(0.13, fontSize * ((maxW - 0.18) / Math.max(0.1, measured)));
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
    measured = ctx.measureText(label).width;
  }
  const tw = Math.min(maxW, measured + 0.22);
  const th = 0.29;
  ctx.fillStyle = isBot ? 'rgba(32, 54, 84, 0.84)' : 'rgba(255, 250, 232, 0.90)';
  ctx.strokeStyle = isBot ? '#79b8ff' : '#3a2c1c';
  ctx.lineWidth = 0.03;
  rr(ctx, -tw / 2, y - th / 2, tw, th, 0.12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isBot ? '#e3f2ff' : '#261b10';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, y + 0.01);
  ctx.restore();
}

// Draw the overhead yellow construction crane beam, trolley, cable & claw!
export function drawCrane(ctx, {
  pivotSx,
  pivotSy,
  hangSx,
  hangSy,
  swingA,
  openClaw = false,
  ppm,
  width,
  gustTimer = 0,
  gustDir = 0,
  time = 0,
}) {
  ctx.save();
  // Top crane girder spanning across the screen
  const girderY = pivotSy - ppm * 0.42;
  const girderH = ppm * 0.44;
  ctx.fillStyle = '#f2b824';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.fillRect(0, girderY, width, girderH);
  ctx.beginPath();
  ctx.moveTo(0, girderY);
  ctx.lineTo(width, girderY);
  ctx.moveTo(0, girderY + girderH);
  ctx.lineTo(width, girderY + girderH);
  ctx.stroke();

  // Truss triangles along girder
  ctx.strokeStyle = '#9e6b0d';
  ctx.lineWidth = 2;
  const step = Math.max(26, ppm * 0.72);
  ctx.beginPath();
  for (let x = -step; x < width + step; x += step) {
    ctx.moveTo(x, girderY + girderH);
    ctx.lineTo(x + step * 0.5, girderY);
    ctx.lineTo(x + step, girderY + girderH);
  }
  ctx.stroke();

  // Trolley carriage
  const tw = ppm * 1.15;
  const th = ppm * 0.50;
  ctx.fillStyle = '#333842';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  rr(ctx, pivotSx - tw / 2, pivotSy - th * 0.72, tw, th, 6);
  ctx.fill();
  ctx.stroke();
  // Hazard stripes on trolley
  ctx.fillStyle = '#f5c736';
  ctx.fillRect(pivotSx - tw * 0.34, pivotSy - th * 0.45, tw * 0.68, th * 0.32);

  // Braided steel cable
  ctx.strokeStyle = '#2d323b';
  ctx.lineWidth = Math.max(2.5, ppm * 0.08);
  ctx.beginPath();
  ctx.moveTo(pivotSx, pivotSy);
  ctx.lineTo(hangSx, hangSy);
  ctx.stroke();

  // Crane claw at end of cable
  ctx.save();
  ctx.translate(hangSx, hangSy);
  ctx.rotate(-swingA * 0.7);
  const spread = openClaw ? 0.58 : 0.24;
  ctx.strokeStyle = '#2b303a';
  ctx.lineWidth = Math.max(3, ppm * 0.11);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -ppm * 0.10);
    ctx.lineTo(side * ppm * (0.34 + spread * 0.35), ppm * 0.18);
    ctx.lineTo(side * ppm * (0.20 + spread * 0.45), ppm * 0.44);
    ctx.stroke();
  }
  // Pulley hub
  ctx.fillStyle = '#f5c736';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -ppm * 0.06, ppm * 0.18, ppm * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Swirling wind gust ribbons if a spectator tossed GUST!
  if (gustTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, gustTimer * 1.6);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const d = gustDir || 1;
    for (let i = -1; i <= 1; i++) {
      const yy = hangSy + i * ppm * 0.55;
      const shift = ((time * 9 + i * 2) % 3) * ppm * 0.8 * d;
      ctx.beginPath();
      ctx.moveTo(hangSx - d * ppm * 2.4 + shift, yy);
      ctx.quadraticCurveTo(hangSx - d * ppm * 0.6 + shift, yy - 14, hangSx + d * ppm * 1.2 + shift, yy + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

// Draw a charming brass plaque planted in the meadow grass!
export function drawBrassPlaque(ctx, plaque, { x, y, w, h, detailed = true }) {
  ctx.save();
  // Iron/wood stake in the grass
  ctx.fillStyle = '#4f3a26';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(x - w * 0.06, y + h * 0.35, w * 0.12, h * 0.68);
  ctx.strokeRect(x - w * 0.06, y + h * 0.35, w * 0.12, h * 0.68);

  // Brass plate
  const px = x - w / 2;
  const py = y - h / 2;
  const grad = ctx.createLinearGradient(px, py, px + w, py + h);
  grad.addColorStop(0, '#f2d06b');
  grad.addColorStop(0.45, '#d9a434');
  grad.addColorStop(1, '#a87618');
  ctx.fillStyle = grad;
  rr(ctx, px, py, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#52380b';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Inner engraved border
  ctx.strokeStyle = '#6e4c11';
  ctx.lineWidth = 1.2;
  rr(ctx, px + 6, py + 6, w - 12, h - 12, 5);
  ctx.stroke();

  // Corner brass rivets
  ctx.fillStyle = '#fff0b3';
  for (const [rx, ry] of [
    [px + 11, py + 11],
    [px + w - 11, py + 11],
    [px + 11, py + h - 11],
    [px + w - 11, py + h - 11],
  ]) {
    ctx.beginPath();
    ctx.ellipse(rx, ry, 2.6, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (detailed && w >= 120) {
    const spec = getItemSpec(plaque.breakerItem);
    const innerW = w - 30;
    ctx.fillStyle = '#2e1d05';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fs1 = Math.max(10, Math.min(14, w * 0.056));
    let fs2 = Math.max(10, Math.min(14.5, w * 0.058));
    const line3 = `Then ${plaque.breakerName} added ${spec.article}.`;
    ctx.font = `900 ${fs2}px Georgia, serif`;
    const m3 = ctx.measureText(line3).width;
    if (m3 > innerW) {
      fs2 = Math.max(9, fs2 * (innerW / m3));
    }
    ctx.font = `700 ${fs1}px Georgia, serif`;
    ctx.fillText(`Here stood ${plaque.count} things,`, x, py + h * 0.28);
    ctx.fillText(`${Number(plaque.height).toFixed(1)} metres.`, x, py + h * 0.48);
    ctx.font = `900 ${fs2.toFixed(1)}px Georgia, serif`;
    ctx.fillText(line3, x, py + h * 0.73);
  } else {
    // Mini plaque silhouette in background meadow
    ctx.fillStyle = '#4a3109';
    ctx.fillRect(px + w * 0.2, py + h * 0.34, w * 0.6, 2.5);
    ctx.fillRect(px + w * 0.28, py + h * 0.54, w * 0.44, 2.5);
  }

  ctx.restore();
}
