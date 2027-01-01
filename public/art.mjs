// Painterly Canvas 2D bedroom renderer, 24 surreal blink mutations, eyelids,
// watering eye-strain overlay, and the tactile Morning Flipbook renderer.
import { ROOM_W, ROOM_H, getMutation } from './room.mjs';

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

function drawDoor(ctx, x, y, w, h, skew, opts = {}) {
  const { ajar = false, nose = false, knobRight = true } = opts;
  ctx.save();
  // Door casing / frame
  ctx.fillStyle = '#3b2b27';
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 8);
  ctx.lineTo(x + w + 7, y - 8 + skew);
  ctx.lineTo(x + w + 7, y + h - skew * 0.45);
  ctx.lineTo(x - 7, y + h);
  ctx.closePath();
  ctx.fill();

  if (ajar) {
    // Warm golden hallway light inside cracked doorway
    const glow = ctx.createLinearGradient(x, y, x + w, y);
    glow.addColorStop(0, '#ffd480');
    glow.addColorStop(0.55, '#d6883c');
    glow.addColorStop(1, '#2a1812');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + skew);
    ctx.lineTo(x + w, y + h - skew * 0.45);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    // Two wide curious eyes peeking through the lit vertical slit on the right edge
    const ex = x + w - 12;
    const ey = y + h * 0.43;
    ctx.fillStyle = '#1b1116';
    ctx.beginPath();
    ctx.ellipse(ex - 4, ey, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const dy of [-5, 5]) {
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.ellipse(ex - 3, ey + dy, 4.6, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#100c14';
      ctx.beginPath();
      ctx.arc(ex - 1.5, ey + dy, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.8, ey + dy - 0.7, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Slightly swung-in door leaf leaving a bright gap on the right side
    const dw = w * 0.74;
    ctx.fillStyle = '#6c4738';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dw, y + skew * 0.8 + 8);
    ctx.lineTo(x + dw, y + h - skew * 0.35 - 5);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3b241d';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Spilled floor light wedge from ajar door
    ctx.fillStyle = 'rgba(255, 206, 118, 0.24)';
    ctx.beginPath();
    ctx.moveTo(x + dw, y + h - 4);
    ctx.lineTo(x + w + 5, y + h - skew * 0.45);
    ctx.lineTo(x + w + 88, y + h + 46);
    ctx.lineTo(x + dw + 14, y + h + 40);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  // Closed paneled wooden door leaf
  const leaf = ctx.createLinearGradient(x, y, x + w, y);
  leaf.addColorStop(0, '#724c3c');
  leaf.addColorStop(0.5, '#624032');
  leaf.addColorStop(1, '#513429');
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y + skew);
  ctx.lineTo(x + w, y + h - skew * 0.45);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#301f19';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Two recessed vertical wood panels
  const drawPanel = (t0, t1) => {
    const px0 = x + w * 0.17;
    const px1 = x + w * 0.83;
    const topL = y + h * t0 + skew * 0.17;
    const topR = y + h * t0 + skew * 0.83;
    const botL = y + h * t1 - skew * 0.45 * 0.17;
    const botR = y + h * t1 - skew * 0.45 * 0.83;
    ctx.fillStyle = '#53352a';
    ctx.beginPath();
    ctx.moveTo(px0, topL);
    ctx.lineTo(px1, topR);
    ctx.lineTo(px1, botR);
    ctx.lineTo(px0, botL);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#875e4b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  };
  drawPanel(0.08, 0.46);
  drawPanel(0.54, 0.90);

  // Hinges on left edge
  ctx.fillStyle = '#b48f52';
  for (const hy of [0.18, 0.78]) {
    ctx.fillRect(x - 1, y + h * hy, 4, 14);
  }

  // Handle / Nose doorknob
  const kx = knobRight ? x + w * 0.82 : x + w * 0.2;
  const ky = y + h * 0.52;
  if (nose) {
    // Brass escutcheon plate
    ctx.fillStyle = '#c89e4e';
    ctx.beginPath();
    ctx.ellipse(kx - 2, ky, 8, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6f5222';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Sculpted human nose sticking prominently out of the second door!
    const ng = ctx.createLinearGradient(kx - 4, ky - 14, kx + 22, ky + 12);
    ng.addColorStop(0, '#f0b892');
    ng.addColorStop(0.6, '#db966d');
    ng.addColorStop(1, '#a76443');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.moveTo(kx - 3, ky - 14);
    ctx.quadraticCurveTo(kx + 8, ky - 4, kx + 21, ky + 4);
    ctx.quadraticCurveTo(kx + 24, ky + 11, kx + 14, ky + 14);
    ctx.quadraticCurveTo(kx + 4, ky + 16, kx - 4, ky + 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5e3422';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Rounded nostril flare & nostril shadow
    ctx.fillStyle = '#e5a47d';
    ctx.beginPath();
    ctx.ellipse(kx + 8, ky + 10, 6.5, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7b462e';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#472216';
    ctx.beginPath();
    ctx.ellipse(kx + 11, ky + 11.5, 3.6, 2.2, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Highlight along bridge of the nose
    ctx.strokeStyle = 'rgba(255,244,228,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(kx + 1, ky - 9);
    ctx.lineTo(kx + 14, ky + 3);
    ctx.stroke();
  } else {
    // Ordinary brass doorknob
    ctx.fillStyle = '#8b6830';
    ctx.beginPath();
    ctx.arc(kx + 1, ky + 1, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2be6c';
    ctx.beginPath();
    ctx.arc(kx, ky, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(kx - 1.5, ky - 1.6, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTinySepiaMan(ctx, x, y, scale = 1, pose = 'stand') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Vintage sepia paper outline halo so he reads cleanly anywhere in the room
  ctx.strokeStyle = '#f2dec0';
  ctx.lineWidth = 2.4;

  // Legs
  ctx.strokeStyle = '#432d1c';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  if (pose === 'sit') {
    ctx.beginPath();
    ctx.moveTo(-4, 8); ctx.lineTo(-7, 22);
    ctx.moveTo(4, 8); ctx.lineTo(8, 22);
    ctx.stroke();
  } else if (pose === 'push') {
    ctx.beginPath();
    ctx.moveTo(-3, 8); ctx.lineTo(-10, 21);
    ctx.moveTo(3, 8); ctx.lineTo(8, 21);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-4, 8); ctx.lineTo(-5, 22);
    ctx.moveTo(4, 8); ctx.lineTo(5, 22);
    ctx.stroke();
  }

  // Sepia jacket / torso
  ctx.fillStyle = '#6f4c31';
  ctx.strokeStyle = '#ead2ad';
  ctx.lineWidth = 1.3;
  rrect(ctx, -9, -10, 18, 20, 5);
  ctx.fill();
  ctx.stroke();

  // Shirt V & bow tie
  ctx.fillStyle = '#eed9b8';
  ctx.beginPath();
  ctx.moveTo(-4, -10); ctx.lineTo(4, -10); ctx.lineTo(0, -1); ctx.closePath();
  ctx.fill();

  // Arms
  ctx.strokeStyle = '#6f4c31';
  ctx.lineWidth = 3.8;
  if (pose === 'push') {
    ctx.beginPath();
    ctx.moveTo(5, -6); ctx.lineTo(18, -4);
    ctx.moveTo(3, -3); ctx.lineTo(16, 1);
    ctx.stroke();
  } else if (pose === 'sit') {
    ctx.beginPath();
    ctx.moveTo(-8, -5); ctx.lineTo(-13, 6);
    ctx.moveTo(8, -5); ctx.lineTo(13, 6);
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = '#e8cba0';
  ctx.strokeStyle = '#4e3521';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -18, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes & signature mustache
  ctx.fillStyle = '#332012';
  ctx.beginPath();
  ctx.arc(-2.6, -19.5, 1.2, 0, Math.PI * 2);
  ctx.arc(2.8, -19.5, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3b2415';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-5.2, -15.2);
  ctx.quadraticCurveTo(-2, -17.4, 0, -15.8);
  ctx.quadraticCurveTo(2, -17.4, 5.2, -15.2);
  ctx.stroke();

  // Little bowler hat
  ctx.fillStyle = '#3f2a1b';
  ctx.beginPath();
  ctx.ellipse(0, -24.5, 10.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -25, 6.8, Math.PI, 0);
  ctx.fill();

  ctx.restore();
}

function drawSeaPainting(ctx, has) {
  const x = 304, y = 132, w = 176, h = 132;
  ctx.save();
  // Drop shadow
  ctx.fillStyle = 'rgba(7, 9, 20, 0.42)';
  ctx.fillRect(x + 5, y + 7, w, h);

  // Ornate gilded wooden frame
  const fr = ctx.createLinearGradient(x, y, x + w, y + h);
  fr.addColorStop(0, '#c89e4e');
  fr.addColorStop(0.5, '#8f6928');
  fr.addColorStop(1, '#d7b268');
  ctx.fillStyle = fr;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#4f3815';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  // Inner artwork area
  const ix = x + 11, iy = y + 11, iw = w - 22, ih = h - 22;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ix, iy, iw, ih);
  ctx.clip();

  // Painted night/twilight coastal sky
  const sky = ctx.createLinearGradient(ix, iy, ix, iy + ih * 0.56);
  sky.addColorStop(0, '#2a4569');
  sky.addColorStop(1, '#6f92a8');
  ctx.fillStyle = sky;
  ctx.fillRect(ix, iy, iw, ih);

  // Soft painted clouds
  ctx.fillStyle = 'rgba(232, 238, 240, 0.48)';
  ctx.beginPath();
  ctx.ellipse(ix + 40, iy + 24, 24, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(ix + 118, iy + 18, 28, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const drained = has('sea_cart');
  if (!drained) {
    // Ordinary serene turquoise ocean & sailboat
    const sea = ctx.createLinearGradient(ix, iy + ih * 0.48, ix, iy + ih * 0.85);
    sea.addColorStop(0, '#1e5b78');
    sea.addColorStop(0.6, '#2b7e96');
    sea.addColorStop(1, '#4ba0ad');
    ctx.fillStyle = sea;
    ctx.fillRect(ix, iy + ih * 0.48, iw, ih * 0.42);

    // Gentle wave glints
    ctx.strokeStyle = 'rgba(218, 245, 248, 0.55)';
    ctx.lineWidth = 1.6;
    for (const [wx, wy] of [[24, 62], [72, 68], [116, 60], [45, 78], [102, 80]]) {
      ctx.beginPath();
      ctx.moveTo(ix + wx, iy + wy);
      ctx.quadraticCurveTo(ix + wx + 10, iy + wy - 3, ix + wx + 20, iy + wy);
      ctx.stroke();
    }

    // Small strip of beach at bottom
    ctx.fillStyle = '#d8bf8c';
    ctx.beginPath();
    ctx.moveTo(ix, iy + ih * 0.84);
    ctx.quadraticCurveTo(ix + iw * 0.5, iy + ih * 0.78, ix + iw, iy + ih * 0.85);
    ctx.lineTo(ix + iw, iy + ih);
    ctx.lineTo(ix, iy + ih);
    ctx.closePath();
    ctx.fill();

    // Little white sailboat sailing on the sea
    const bx = ix + 102, by = iy + 54;
    ctx.fillStyle = '#5c3123';
    ctx.beginPath();
    ctx.moveTo(bx - 16, by); ctx.lineTo(bx + 16, by); ctx.lineTo(bx + 10, by + 7); ctx.lineTo(bx - 11, by + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8f2e1';
    ctx.beginPath();
    ctx.moveTo(bx, by - 25); ctx.lineTo(bx + 14, by - 2); ctx.lineTo(bx, by - 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - 2, by - 20); ctx.lineTo(bx - 12, by - 2); ctx.lineTo(bx - 2, by - 2);
    ctx.closePath();
    ctx.fill();
  } else {
    // MUTATION: The sea went out completely! Wet sand + stranded sailboat + shopping cart!
    const sand = ctx.createLinearGradient(ix, iy + ih * 0.46, ix, iy + ih);
    sand.addColorStop(0, '#bfa06e');
    sand.addColorStop(0.45, '#d5ba89');
    sand.addColorStop(1, '#c8a875');
    ctx.fillStyle = sand;
    ctx.fillRect(ix, iy + ih * 0.48, iw, ih * 0.54);

    // Distant tiny sliver of receding sea on the far horizon
    ctx.fillStyle = '#3c7185';
    ctx.fillRect(ix, iy + ih * 0.46, iw, 4);

    // Wet sand ripples
    ctx.strokeStyle = 'rgba(130, 97, 56, 0.35)';
    ctx.lineWidth = 1.4;
    for (let r = 0; r < 5; r++) {
      ctx.beginPath();
      ctx.moveTo(ix + 10 + r * 12, iy + 62 + r * 9);
      ctx.quadraticCurveTo(ix + 65, iy + 58 + r * 9, ix + 135, iy + 64 + r * 9);
      ctx.stroke();
    }

    // Little sailboat stranded sideways on the far left sand
    ctx.save();
    ctx.translate(ix + 30, iy + 68);
    ctx.rotate(-0.48);
    ctx.fillStyle = '#5c3123';
    ctx.beginPath();
    ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(8, 6); ctx.lineTo(-9, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#efe7d2';
    ctx.beginPath();
    ctx.moveTo(0, -17); ctx.lineTo(10, -1); ctx.lineTo(0, -1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Stranded metallic shopping cart on the sand!
    const cx = ix + 96, cy = iy + 78;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.08);
    // Cart shadow on sand
    ctx.fillStyle = 'rgba(72, 50, 26, 0.34)';
    ctx.beginPath();
    ctx.ellipse(2, 17, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wheels
    ctx.fillStyle = '#262b30';
    ctx.beginPath();
    ctx.arc(-14, 15, 4.2, 0, Math.PI * 2);
    ctx.arc(15, 15, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // Wire frame & handle
    ctx.strokeStyle = '#dde6ee';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, -15); // handle
    ctx.lineTo(-19, -15);
    ctx.lineTo(-14, 6);
    ctx.lineTo(20, 6);
    ctx.lineTo(25, -13);
    ctx.lineTo(-18, -13);
    ctx.stroke();
    // Red plastic handle grip
    ctx.strokeStyle = '#d9453a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-29, -15); ctx.lineTo(-21, -15);
    ctx.stroke();
    // Wire basket grid lines
    ctx.strokeStyle = '#b9cad6';
    ctx.lineWidth = 1.2;
    for (let gx = -12; gx <= 16; gx += 7) {
      ctx.beginPath(); ctx.moveTo(gx, -12); ctx.lineTo(gx - 2, 6); ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-16, -6); ctx.lineTo(23, -6);
    ctx.moveTo(-15, 0); ctx.lineTo(21, 0);
    ctx.stroke();
    // Lower chassis bar
    ctx.strokeStyle = '#cfdce6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, 6); ctx.lineTo(-14, 13); ctx.lineTo(15, 13); ctx.lineTo(17, 6);
    ctx.stroke();
    ctx.restore();

    // MUTATION Stage 3: The man from the family photo is now INSIDE the painting pushing the cart!
    if (has('man_cart')) {
      drawTinySepiaMan(ctx, ix + 62, iy + 74, 0.92, 'push');
    }
  }

  ctx.restore(); // end inner clip

  // Inner gilt lip
  ctx.strokeStyle = '#5c4119';
  ctx.lineWidth = 2;
  ctx.strokeRect(ix, iy, iw, ih);

  // MUTATION: Seawater dripping out of the painting onto the dresser (kept clear of the family photo!)
  if (has('sea_puddle')) {
    ctx.fillStyle = 'rgba(72, 174, 206, 0.82)';
    for (const [dx, len] of [[86, 54], [114, 58], [142, 46]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx - 3.6, y + h - 2);
      ctx.quadraticCurveTo(x + dx - 1, y + h + len * 0.5, x + dx - 2.2, y + h + len);
      ctx.arc(x + dx, y + h + len, 3.0, Math.PI, 0, true);
      ctx.quadraticCurveTo(x + dx + 2, y + h + len * 0.5, x + dx + 3.6, y + h - 2);
      ctx.closePath();
      ctx.fill();
    }
    // Puddle on the dresser top between photo and clock
    ctx.fillStyle = 'rgba(66, 176, 210, 0.78)';
    ctx.beginPath();
    ctx.ellipse(x + 112, 326, 46, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(195, 240, 252, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(x + 110, 325, 30, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Cute tiny red crab sitting by the puddle!
    const crx = x + 110, cry = 321;
    ctx.fillStyle = '#e04f3d';
    ctx.beginPath();
    ctx.ellipse(crx, cry, 7.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e04f3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(crx - 5.5, cry - 2); ctx.lineTo(crx - 11, cry - 8);
    ctx.moveTo(crx + 5.5, cry - 2); ctx.lineTo(crx + 11, cry - 8);
    ctx.stroke();
    ctx.fillStyle = '#151214';
    ctx.beginPath();
    ctx.arc(crx - 2.8, cry - 3.8, 1.3, 0, Math.PI * 2);
    ctx.arc(crx + 2.8, cry - 3.8, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawWindow(ctx, has, isMorning) {
  const x = 532, y = 104, w = 220, h = 212;
  ctx.save();

  // Window sky clip
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 8, y + 8, w - 16, h - 16);
  ctx.clip();

  // Night sky (or warm golden sunrise on the Dawn morning flipbook final page!)
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  if (isMorning) {
    sky.addColorStop(0, '#5a8cc4');
    sky.addColorStop(0.55, '#f0b67d');
    sky.addColorStop(1, '#fde3a8');
  } else {
    sky.addColorStop(0, '#091129');
    sky.addColorStop(0.65, '#16274f');
    sky.addColorStop(1, '#253c6b');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);

  // Stars (night only)
  if (!isMorning) {
    ctx.fillStyle = '#eef4ff';
    for (const [sx, sy, sr] of [
      [28, 30, 1.5], [64, 22, 1.2], [116, 40, 1.6], [156, 26, 1.3],
      [186, 56, 1.5], [44, 88, 1.2], [134, 82, 1.4], [174, 108, 1.2],
      [96, 114, 1.1],
    ]) {
      ctx.beginPath();
      ctx.arc(x + sx, y + sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Moon OR MUTATION: Giant sunny-side-up fried egg!
  if (has('moon_egg')) {
    const ex = x + 78, ey = y + 60;
    // Soft warm glow
    const glow = ctx.createRadialGradient(ex, ey, 8, ex, ey, 46);
    glow.addColorStop(0, 'rgba(255, 228, 128, 0.35)');
    glow.addColorStop(1, 'rgba(255, 228, 128, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ex, ey, 46, 0, Math.PI * 2);
    ctx.fill();

    // Wavy egg white
    ctx.fillStyle = '#fcf8ec';
    ctx.beginPath();
    ctx.moveTo(ex - 32, ey - 4);
    ctx.bezierCurveTo(ex - 34, ey - 28, ex - 4, ey - 32, ex + 14, ey - 24);
    ctx.bezierCurveTo(ex + 38, ey - 20, ex + 36, ey + 10, ex + 22, ey + 24);
    ctx.bezierCurveTo(ex + 6, ey + 34, ex - 22, ey + 30, ex - 30, ey + 16);
    ctx.bezierCurveTo(ex - 38, ey + 6, ex - 32, ey + 2, ex - 32, ey - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d7c69a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Bright sunny yolk
    const yg = ctx.createRadialGradient(ex - 3, ey - 3, 2, ex, ey, 16);
    yg.addColorStop(0, '#ffe158');
    yg.addColorStop(0.75, '#f6a71c');
    yg.addColorStop(1, '#d87e0c');
    ctx.fillStyle = yg;
    ctx.beginPath();
    ctx.arc(ex + 2, ey + 1, 15.5, 0, Math.PI * 2);
    ctx.fill();
    // Glossy yolk highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(ex - 4, ey - 5, 4.5, 2.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ordinary bright crescent moon
    const mx = x + 76, my = y + 58;
    const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 40);
    mg.addColorStop(0, 'rgba(235, 242, 255, 0.34)');
    mg.addColorStop(1, 'rgba(235, 242, 255, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, 40, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f5eed0';
    ctx.beginPath();
    ctx.arc(mx, my, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isMorning ? '#7ba2cc' : '#0f1c3d';
    ctx.beginPath();
    ctx.arc(mx + 8, my - 4, 17.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant pine silhouettes along the bottom of the window
  ctx.fillStyle = isMorning ? '#2b4739' : '#0a1526';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  for (let i = 0; i <= 11; i++) {
    const px = x + i * 21;
    const peak = 28 + ((i * 19) % 24);
    ctx.lineTo(px, y + h - peak);
    ctx.lineTo(px + 10, y + h - 14);
  }
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();

  // MUTATION: A polite giraffe peering into the right windowpane!
  if (has('window_giraffe')) {
    const gx = x + 162, gy = y + 92;
    // Long neck rising from bottom right
    ctx.fillStyle = '#e7b54f';
    ctx.strokeStyle = '#6c4816';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx - 12, y + h + 4);
    ctx.lineTo(gx - 4, gy + 12);
    ctx.lineTo(gx + 22, gy + 16);
    ctx.lineTo(gx + 34, y + h + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Giraffe spots on neck
    ctx.fillStyle = '#8b4e1e';
    for (const [sx, sy, rx, ry] of [[4, 34, 6, 8], [14, 56, 7, 9], [2, 78, 7, 8], [18, 96, 8, 9], [6, 114, 6, 7]]) {
      ctx.beginPath();
      ctx.ellipse(gx + sx, gy + sy, rx, ry, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ossicones (little horns) & ears
    ctx.strokeStyle = '#995c24';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(gx + 4, gy - 14); ctx.lineTo(gx + 1, gy - 32);
    ctx.moveTo(gx + 14, gy - 14); ctx.lineTo(gx + 17, gy - 31);
    ctx.stroke();
    ctx.fillStyle = '#5a3212';
    ctx.beginPath();
    ctx.arc(gx + 1, gy - 33, 3.6, 0, Math.PI * 2);
    ctx.arc(gx + 17, gy - 32, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#e7b54f';
    ctx.beginPath();
    ctx.ellipse(gx + 24, gy - 12, 11, 5, -0.35, 0, Math.PI * 2);
    ctx.ellipse(gx - 10, gy - 14, 10, 4.5, 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Head + snout turned toward the room
    ctx.fillStyle = '#eebc58';
    ctx.beginPath();
    ctx.ellipse(gx + 5, gy - 3, 21, 18, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6c4816';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Muzzle
    ctx.fillStyle = '#f8dea2';
    ctx.beginPath();
    ctx.ellipse(gx - 8, gy + 5, 13, 10, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // Friendly dark eyes & nostrils
    ctx.fillStyle = '#1d140e';
    ctx.beginPath();
    ctx.arc(gx + 2, gy - 6, 3.4, 0, Math.PI * 2);
    ctx.arc(gx + 14, gy - 5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(gx + 3, gy - 7.2, 1.2, 0, Math.PI * 2);
    ctx.arc(gx + 15, gy - 6.2, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6a4424';
    ctx.beginPath();
    ctx.arc(gx - 12, gy + 4, 1.8, 0, Math.PI * 2);
    ctx.arc(gx - 5, gy + 4.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end sky clip

  // Window wooden frame & sash muntins
  ctx.strokeStyle = '#d4cbb8';
  ctx.lineWidth = 10;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  ctx.strokeStyle = '#473e3c';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);

  // Cross panes
  ctx.fillStyle = '#d4cbb8';
  ctx.fillRect(x + w / 2 - 4, y + 6, 8, h - 12);
  ctx.fillRect(x + 6, y + h / 2 - 4, w - 12, 8);
  ctx.strokeStyle = '#7b7063';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + w / 2 - 4, y + 6, 8, h - 12);
  ctx.strokeRect(x + 6, y + h / 2 - 4, w - 12, 8);

  // Wooden windowsill
  ctx.fillStyle = '#cbbca4';
  rrect(ctx, x - 14, y + h - 4, w + 28, 15, 4);
  ctx.fill();
  ctx.strokeStyle = '#5a4e42';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Curtain rod
  ctx.fillStyle = '#594230';
  ctx.fillRect(x - 36, y - 12, w + 72, 6);
  for (const fx of [x - 38, x + w + 38]) {
    ctx.fillStyle = '#b9934c';
    ctx.beginPath();
    ctx.arc(fx, y - 9, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Curtains OR MUTATION: Hanging jungle vines!
  if (has('curtain_vines')) {
    for (const side of [-1, 1]) {
      const bx = side < 0 ? x - 14 : x + w + 14;
      // Lush layered hanging vines
      for (let v = 0; v < 4; v++) {
        const vx = bx + (v - 1.5) * 11;
        const vlen = 195 + (v % 2) * 38;
        ctx.strokeStyle = v % 2 ? '#296e3c' : '#3a8c4a';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(vx, y - 8);
        ctx.bezierCurveTo(vx - side * 12, y + vlen * 0.35, vx + side * 14, y + vlen * 0.7, vx - side * 6, y + vlen);
        ctx.stroke();
        // Leaves along each vine
        for (let l = 0; l < 8; l++) {
          const t = (l + 0.6) / 8.5;
          const lx = vx + Math.sin(t * 7 + v) * 8;
          const ly = y + t * vlen;
          ctx.fillStyle = l % 2 ? '#4bb356' : '#2f823e';
          ctx.beginPath();
          ctx.ellipse(lx + (l % 2 ? 7 : -7), ly, 9, 4.8, l % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Small bright coral flowers on the vines
      ctx.fillStyle = '#ff9f6e';
      for (const fy of [y + 52, y + 132, y + 196]) {
        ctx.beginPath();
        ctx.arc(bx + side * 4, fy, 4.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Soft cream tied curtains
    for (const side of [-1, 1]) {
      const cx = side < 0 ? x - 26 : x + w - 20;
      const cg = ctx.createLinearGradient(cx, y, cx + 46, y);
      cg.addColorStop(0, '#a69c92');
      cg.addColorStop(0.45, '#dad1c2');
      cg.addColorStop(1, '#8f847c');
      ctx.fillStyle = cg;
      ctx.beginPath();
      if (side < 0) {
        ctx.moveTo(x - 28, y - 6);
        ctx.lineTo(x + 28, y - 6);
        ctx.quadraticCurveTo(x + 14, y + 100, x - 4, y + 148);
        ctx.quadraticCurveTo(x + 12, y + 190, x + 6, y + h + 22);
        ctx.lineTo(x - 28, y + h + 22);
      } else {
        ctx.moveTo(x + w - 28, y - 6);
        ctx.lineTo(x + w + 28, y - 6);
        ctx.lineTo(x + w + 28, y + h + 22);
        ctx.lineTo(x + w - 6, y + h + 22);
        ctx.quadraticCurveTo(x + w - 12, y + 190, x + w + 4, y + 148);
        ctx.quadraticCurveTo(x + w - 14, y + 100, x + w - 28, y - 6);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#685f5a';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Curtain tie-back ribbon
      ctx.strokeStyle = '#b9934c';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      if (side < 0) {
        ctx.moveTo(x - 27, y + 146); ctx.lineTo(x - 2, y + 149);
      } else {
        ctx.moveTo(x + w + 2, y + 149); ctx.lineTo(x + w + 27, y + 146);
      }
      ctx.stroke();
    }
  }

  // MUTATION Stage 2: The man from the family photo sitting on the windowsill (until he hops into the painting!)
  if (has('man_sill') && !has('man_cart')) {
    drawTinySepiaMan(ctx, x + 54, y + h - 8, 1.08, 'sit');
  }

  ctx.restore();
}

function drawDresserAndItems(ctx, has) {
  const dx = 286, dy = 324, dw = 210, dh = 132;
  ctx.save();

  // Wooden dresser body
  const dg = ctx.createLinearGradient(dx, dy, dx, dy + dh);
  dg.addColorStop(0, '#6e4937');
  dg.addColorStop(1, '#4c3024');
  ctx.fillStyle = dg;
  rrect(ctx, dx, dy, dw, dh, 5);
  ctx.fill();
  ctx.strokeStyle = '#2d1c16';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Dresser top slab overhang
  ctx.fillStyle = '#845943';
  rrect(ctx, dx - 7, dy - 6, dw + 14, 14, 4);
  ctx.fill();
  ctx.strokeStyle = '#2d1c16';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Three drawers with brass pulls
  for (let i = 0; i < 3; i++) {
    const ry = dy + 15 + i * 36;
    ctx.fillStyle = '#5c3b2c';
    rrect(ctx, dx + 14, ry, dw - 28, 28, 3);
    ctx.fill();
    ctx.strokeStyle = '#3a241b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    for (const px of [dx + 66, dx + dw - 66]) {
      ctx.fillStyle = '#d4ad5b';
      ctx.beginPath();
      ctx.arc(px, ry + 14, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- Family Photo Frame (left side of dresser) ----
  const fx = 308, fy = 278, fw = 64, fh = 50;
  // Wooden frame
  ctx.fillStyle = '#9b7346';
  rrect(ctx, fx, fy, fw, fh, 3);
  ctx.fill();
  ctx.strokeStyle = '#3d2817';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Sepia photograph interior
  const px = fx + 5, py = fy + 5, pw = fw - 10, ph = fh - 10;
  const sep = ctx.createLinearGradient(px, py, px, py + ph);
  sep.addColorStop(0, '#ead4ad');
  sep.addColorStop(1, '#c8a777');
  ctx.fillStyle = sep;
  ctx.fillRect(px, py, pw, ph);

  // Cute little dog on the left of the family photo
  ctx.fillStyle = '#5e3d23';
  ctx.beginPath();
  ctx.ellipse(px + 11, py + 31, 6, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px + 11, py + 24, 4.2, 0, Math.PI * 2);
  ctx.fill();
  // Dog floppy ears
  ctx.beginPath();
  ctx.ellipse(px + 7.2, py + 25, 1.8, 3.8, 0.2, 0, Math.PI * 2);
  ctx.ellipse(px + 14.8, py + 25, 1.8, 3.8, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Smiling woman in the center of the family photo
  ctx.fillStyle = '#6c472b';
  ctx.beginPath();
  ctx.moveTo(px + 19, py + 39);
  ctx.lineTo(px + 25, py + 21);
  ctx.lineTo(px + 33, py + 39);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f0d8b2';
  ctx.beginPath();
  ctx.arc(px + 26, py + 16, 5.2, 0, Math.PI * 2);
  ctx.fill();
  // Hair bun
  ctx.fillStyle = '#472c18';
  ctx.beginPath();
  ctx.arc(px + 26, py + 14, 5.5, Math.PI, 0);
  ctx.fill();

  const manLeft = has('man_gone');
  if (!manLeft) {
    // Ordinary photo: the mustachioed man standing happily on the right!
    ctx.fillStyle = '#593a22';
    ctx.fillRect(px + 36, py + 20, 12, 19);
    ctx.fillStyle = '#f0d8b2';
    ctx.beginPath();
    ctx.arc(px + 42, py + 14, 5.4, 0, Math.PI * 2);
    ctx.fill();
    // Bowler hat & mustache
    ctx.fillStyle = '#332011';
    ctx.fillRect(px + 36, py + 8.5, 12, 2);
    ctx.beginPath();
    ctx.arc(px + 42, py + 9, 4.5, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(px + 39, py + 15.6, 6, 1.6);
  } else {
    // MUTATION: Empty bright outline where the man used to stand!
    ctx.strokeStyle = 'rgba(110, 74, 42, 0.55)';
    ctx.setLineDash([2.5, 2.5]);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(px + 42, py + 14, 5.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(px + 36.5, py + 20.5, 11, 18);
    ctx.setLineDash([]);

    // Woman looks sideways toward the empty spot
    ctx.fillStyle = '#2d1a0d';
    ctx.beginPath();
    ctx.arc(px + 26, py + 16, 1.0, 0, Math.PI * 2);
    ctx.arc(px + 29, py + 16, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // If he hasn't moved to the sill yet, show a tiny sepia shoe print / boot climbing over the bottom lip
    if (!has('man_sill')) {
      ctx.fillStyle = '#53351f';
      ctx.beginPath();
      ctx.ellipse(fx + 48, fy + fh + 2, 6, 3.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ead2ad';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // ---- Twin-Bell Alarm Clock (right side of dresser) ----
  const cx = 450, cy = 307;
  if (has('clock_melt')) {
    // MUTATION: Dalí-style melted alarm clock drooping down the front of the dresser!
    ctx.fillStyle = '#c94a41';
    ctx.strokeStyle = '#381814';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy - 8);
    ctx.bezierCurveTo(cx - 22, cy - 22, cx + 22, cy - 22, cx + 22, cy - 4);
    ctx.bezierCurveTo(cx + 24, cy + 20, cx + 26, cy + 56, cx + 10, cy + 68);
    ctx.bezierCurveTo(cx - 4, cy + 78, cx - 18, cy + 64, cx - 14, cy + 40);
    ctx.bezierCurveTo(cx - 12, cy + 20, cx - 18, cy + 8, cx - 20, cy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Drooping white clock face
    ctx.fillStyle = '#f6eed9';
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy - 4);
    ctx.bezierCurveTo(cx - 14, cy - 14, cx + 14, cy - 14, cx + 14, cy - 2);
    ctx.bezierCurveTo(cx + 16, cy + 18, cx + 18, cy + 48, cx + 6, cy + 58);
    ctx.bezierCurveTo(cx - 4, cy + 64, cx - 10, cy + 50, cx - 8, cy + 32);
    ctx.closePath();
    ctx.fill();

    // Bent limp clock hands
    ctx.strokeStyle = '#261f1e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy + 16);
    ctx.quadraticCurveTo(cx + 6, cy + 32, cx + 1, cy + 46);
    ctx.moveTo(cx + 2, cy + 16);
    ctx.quadraticCurveTo(cx - 4, cy + 10, cx - 8, cy + 2);
    ctx.stroke();

    // Softly slumped brass bells on top
    ctx.fillStyle = '#dfb75c';
    ctx.beginPath();
    ctx.ellipse(cx - 13, cy - 16, 8, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 13, cy - 15, 8, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ordinary sturdy twin-bell bedside alarm clock (frozen at 12:04 so nothing drifts unasked)
    // Little brass feet
    ctx.fillStyle = '#cfa44c';
    ctx.beginPath();
    ctx.arc(cx - 11, cy + 16, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 11, cy + 16, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Bells on top
    ctx.fillStyle = '#e0b85e';
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 15, 7, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 12, cy - 15, 7, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    // Body
    ctx.fillStyle = '#c44b42';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3d1917';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Face
    ctx.fillStyle = '#f6efd9';
    ctx.beginPath();
    ctx.arc(cx, cy, 13.5, 0, Math.PI * 2);
    ctx.fill();
    // Hands pointing to 12:04
    ctx.strokeStyle = '#201c1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 8);
    ctx.moveTo(cx, cy); ctx.lineTo(cx + 5, cy - 8);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBookshelfAndItems(ctx, has) {
  const x = 790, y = 148, w = 132, h = 304;
  ctx.save();

  // ---- Top Potted Plant OR MUTATION: Giant Watching Sunflower! ----
  const px = x + w * 0.5, py = y;
  // Terracotta pot
  ctx.fillStyle = '#b45c3e';
  ctx.beginPath();
  ctx.moveTo(px - 22, py - 24);
  ctx.lineTo(px + 22, py - 24);
  ctx.lineTo(px + 16, py);
  ctx.lineTo(px - 16, py);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#572818';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#c96c4a';
  rrect(ctx, px - 25, py - 30, 50, 8, 3);
  ctx.fill();
  ctx.stroke();

  if (has('plant_sunflower')) {
    // Tall thick stem + leaves
    ctx.strokeStyle = '#3e8438';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(px, py - 30);
    ctx.quadraticCurveTo(px - 8, py - 60, px, py - 76);
    ctx.stroke();
    ctx.fillStyle = '#4c9c43';
    ctx.beginPath();
    ctx.ellipse(px - 18, py - 48, 16, 8, -0.4, 0, Math.PI * 2);
    ctx.ellipse(px + 18, py - 52, 16, 8, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Giant golden sunflower petals
    const fy = py - 84;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ctx.save();
      ctx.translate(px + Math.cos(a) * 26, fy + Math.sin(a) * 26);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 ? '#ffd230' : '#f4b51b';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Dark brown disk
    ctx.fillStyle = '#4c2c16';
    ctx.beginPath();
    ctx.arc(px, fy, 20, 0, Math.PI * 2);
    ctx.fill();
    // Wide unblinking eye in the center of the sunflower!
    ctx.fillStyle = '#fff9eb';
    ctx.beginPath();
    ctx.ellipse(px, fy, 15, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a7a5c';
    ctx.beginPath();
    ctx.arc(px, fy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#121014';
    ctx.beginPath();
    ctx.arc(px, fy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px - 2.2, fy - 2.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ordinary small green potted fern
    const leaves = [
      [-18, -36, -0.7], [-8, -46, -0.3], [4, -48, 0.2], [18, -38, 0.7],
      [-24, -29, -1.0], [24, -30, 1.0],
    ];
    for (const [lx, ly, ang] of leaves) {
      ctx.save();
      ctx.translate(px + lx, py + ly);
      ctx.rotate(ang);
      ctx.fillStyle = '#3f7c46';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- Wooden Bookshelf Cabinet ----
  ctx.fillStyle = '#5c3b2c';
  rrect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = '#2c1b15';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Recessed interior
  ctx.fillStyle = '#2c1d18';
  ctx.fillRect(x + 9, y + 10, w - 18, h - 22);

  // Shelf planks
  const shelves = [y + 84, y + 160, y + 236];
  for (const sy of shelves) {
    ctx.fillStyle = '#6c4736';
    ctx.fillRect(x + 6, sy, w - 12, 8);
  }

  // ---- Shelves 1 & 2: Colorful Books OR MUTATION: Loaves of Bread! ----
  if (has('books_bread')) {
    for (const sy of [shelves[0], shelves[1]]) {
      // Plump golden crusty loaves & baguettes stacked on the shelves
      for (const [bx, bw, bh] of [[14, 34, 24], [52, 42, 28], [94, 26, 48]]) {
        const loafY = sy - bh;
        const bg = ctx.createLinearGradient(x + bx, loafY, x + bx, sy);
        bg.addColorStop(0, '#eab054');
        bg.addColorStop(0.55, '#cf8831');
        bg.addColorStop(1, '#9d5d1f');
        ctx.fillStyle = bg;
        rrect(ctx, x + bx, loafY, bw, bh, 11);
        ctx.fill();
        ctx.strokeStyle = '#633812';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Diagonal bakery score marks
        ctx.strokeStyle = '#f6d697';
        ctx.lineWidth = 2;
        for (let s = 0; s < 2; s++) {
          ctx.beginPath();
          ctx.moveTo(x + bx + 6 + s * 11, loafY + 6);
          ctx.lineTo(x + bx + 13 + s * 11, loafY + 13);
          ctx.stroke();
        }
      }
      // Second loaf stacked on top
      ctx.fillStyle = '#e5a84b';
      rrect(ctx, x + 22, sy - 46, 56, 22, 10);
      ctx.fill();
      ctx.strokeStyle = '#633812';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  } else {
    // Ordinary neat rows of colorful books
    const palette = ['#a7403a', '#3c6e8f', '#4c7a50', '#c48d3a', '#6c4d7a', '#8c5338', '#3e6268'];
    for (let row = 0; row < 2; row++) {
      const sy = shelves[row];
      let bx = x + 13;
      let idx = row * 5;
      while (bx < x + w - 22) {
        const bw = 11 + ((idx * 7) % 7);
        const bh = 42 + ((idx * 13) % 20);
        ctx.fillStyle = palette[idx % palette.length];
        ctx.fillRect(bx, sy - bh, bw, bh);
        ctx.strokeStyle = 'rgba(20, 12, 10, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, sy - bh, bw, bh);
        // Gold spine stripe
        ctx.fillStyle = 'rgba(244, 218, 152, 0.5)';
        ctx.fillRect(bx + 2, sy - bh + 8, bw - 4, 2.5);
        bx += bw + 1.5;
        idx++;
      }
    }
  }

  // ---- Shelf 3: Decorative Globe & Small Ceramic Cat OR MUTATION: Giant Real Staring Black Cat! ----
  // Little desk globe on left of shelf 3
  const glx = x + 32, gly = shelves[2] - 24;
  ctx.fillStyle = '#3f7688';
  ctx.beginPath();
  ctx.arc(glx, gly, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#64945a';
  ctx.beginPath();
  ctx.ellipse(glx - 4, gly - 3, 6, 4, 0.4, 0, Math.PI * 2);
  ctx.ellipse(glx + 5, gly + 4, 5, 3, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c59d4f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(glx, gly, 17, -1.2, 1.8);
  ctx.stroke();
  ctx.fillStyle = '#8b6830';
  ctx.fillRect(glx - 9, shelves[2] - 5, 18, 5);

  if (!has('cat_giant')) {
    // Tiny white ceramic cat figurine on right of shelf 3
    const cx = x + 88, cy = shelves[2] - 12;
    ctx.fillStyle = '#e7e1d4';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy - 11, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 15); ctx.lineTo(cx - 3, cy - 22); ctx.lineTo(cx, cy - 16);
    ctx.moveTo(cx + 5, cy - 15); ctx.lineTo(cx + 3, cy - 22); ctx.lineTo(cx, cy - 16);
    ctx.fill();
  } else {
    // MUTATION: Huge sleek real black cat sitting on the lower shelf/floor staring straight at you!
    const cx = x + 66, cy = y + h - 42;
    // Curled tail sweeping around the side
    ctx.strokeStyle = '#14131c';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 22, cy + 32);
    ctx.bezierCurveTo(cx + 62, cy + 34, cx + 66, cy - 4, cx + 42, cy - 14);
    ctx.stroke();

    // Plump sitting silhouette
    ctx.fillStyle = '#16151f';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 32, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.beginPath();
    ctx.arc(cx, cy - 28, 23, 0, Math.PI * 2);
    ctx.fill();
    // Pointed ears
    ctx.beginPath();
    ctx.moveTo(cx - 21, cy - 37); ctx.lineTo(cx - 17, cy - 62); ctx.lineTo(cx - 4, cy - 47);
    ctx.moveTo(cx + 21, cy - 37); ctx.lineTo(cx + 17, cy - 62); ctx.lineTo(cx + 4, cy - 47);
    ctx.fill();
    // Subtle dark-blue rim light so the cat pops cleanly against the shelf
    ctx.strokeStyle = '#48506e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 28, 23, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Giant glowing amber eyes with slit pupils staring directly at you!
    for (const ex of [cx - 9, cx + 9]) {
      ctx.fillStyle = '#ffd54a';
      ctx.beginPath();
      ctx.ellipse(ex, cy - 29, 6.4, 5.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0d0c10';
      ctx.beginPath();
      ctx.ellipse(ex, cy - 29, 1.8, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 1.8, cy - 30.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tiny pink nose & whiskers
    ctx.fillStyle = '#d98996';
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy - 20); ctx.lineTo(cx + 3, cy - 20); ctx.lineTo(cx, cy - 17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 224, 240, 0.55)';
    ctx.lineWidth = 1.1;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 8, cy - 19); ctx.lineTo(cx + side * 32, cy - 22);
      ctx.moveTo(cx + side * 8, cy - 16); ctx.lineTo(cx + side * 31, cy - 15);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawRightWallAndNightstand(ctx, has) {
  ctx.save();

  // ---- Round Wall Mirror (upper right angled wall) ----
  const mx = 1018, my = 198, mrx = 46, mry = 58;
  // Frame shadow
  ctx.fillStyle = 'rgba(8, 10, 20, 0.35)';
  ctx.beginPath();
  ctx.ellipse(mx + 4, my + 6, mrx + 8, mry + 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Brass mirror frame
  ctx.fillStyle = '#c49a4c';
  ctx.beginPath();
  ctx.ellipse(mx, my, mrx + 7, mry + 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c4119';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Mirror glass clip
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(mx, my, mrx, mry, 0, 0, Math.PI * 2);
  ctx.clip();

  const mg = ctx.createLinearGradient(mx - mrx, my - mry, mx + mrx, my + mry);
  mg.addColorStop(0, '#364a6c');
  mg.addColorStop(0.5, '#253552');
  mg.addColorStop(1, '#19243b');
  ctx.fillStyle = mg;
  ctx.fillRect(mx - mrx, my - mry, mrx * 2, mry * 2);

  if (has('mirror_dog')) {
    // MUTATION: A cheerful golden retriever wearing your striped pajamas sitting up in the mirror!
    // Striped pajama shoulders
    ctx.fillStyle = '#4e73a6';
    ctx.beginPath();
    ctx.ellipse(mx, my + 56, 36, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d7e6fa';
    ctx.lineWidth = 3;
    for (let sx = -24; sx <= 24; sx += 12) {
      ctx.beginPath(); ctx.moveTo(mx + sx, my + 34); ctx.lineTo(mx + sx, my + 62); ctx.stroke();
    }

    // Golden retriever floppy ears
    ctx.fillStyle = '#c88735';
    ctx.beginPath();
    ctx.ellipse(mx - 23, my + 4, 11, 22, 0.25, 0, Math.PI * 2);
    ctx.ellipse(mx + 23, my + 4, 11, 22, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy golden head
    ctx.fillStyle = '#eab356';
    ctx.beginPath();
    ctx.arc(mx, my - 2, 24, 0, Math.PI * 2);
    ctx.fill();
    // Lighter snout
    ctx.fillStyle = '#f6d591';
    ctx.beginPath();
    ctx.ellipse(mx, my + 9, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Big shiny black dog nose & happy tongue
    ctx.fillStyle = '#231915';
    ctx.beginPath();
    ctx.ellipse(mx, my + 5, 7.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eb7c8e';
    ctx.beginPath();
    ctx.ellipse(mx, my + 18, 5.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Friendly dark eyes
    ctx.fillStyle = '#1f1714';
    ctx.beginPath();
    ctx.arc(mx - 9, my - 6, 3.2, 0, Math.PI * 2);
    ctx.arc(mx + 9, my - 6, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx - 8, my - 7, 1.1, 0, Math.PI * 2);
    ctx.arc(mx + 10, my - 7, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ordinary dim silhouette reflection of you sitting in bed
    ctx.fillStyle = 'rgba(13, 19, 34, 0.72)';
    ctx.beginPath();
    ctx.ellipse(mx, my + 48, 28, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx, my + 8, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle diagonal glass sheen
  ctx.strokeStyle = 'rgba(210, 232, 255, 0.22)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(mx - 36, my - 10);
  ctx.lineTo(mx + 16, my - 56);
  ctx.stroke();
  ctx.restore(); // end mirror clip

  // ---- Bedside Nightstand ----
  const nx = 936, ny = 420, nw = 150, nh = 112;
  ctx.fillStyle = '#5e3c2d';
  ctx.beginPath();
  ctx.moveTo(nx, ny);
  ctx.lineTo(nx + nw, ny + 18);
  ctx.lineTo(nx + nw, ny + nh + 18);
  ctx.lineTo(nx, ny + nh);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2d1c15';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Nightstand top surface
  ctx.fillStyle = '#7e543f';
  ctx.beginPath();
  ctx.moveTo(nx - 10, ny - 4);
  ctx.lineTo(nx + nw + 8, ny + 12);
  ctx.lineTo(nx + nw, ny + 22);
  ctx.lineTo(nx - 4, ny + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Drawer on nightstand
  ctx.fillStyle = '#4e3124';
  ctx.beginPath();
  ctx.moveTo(nx + 12, ny + 20);
  ctx.lineTo(nx + nw - 12, ny + 34);
  ctx.lineTo(nx + nw - 12, ny + 68);
  ctx.lineTo(nx + 12, ny + 54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d7b25f';
  ctx.beginPath();
  ctx.arc(nx + nw * 0.5, ny + 44, 4, 0, Math.PI * 2);
  ctx.fill();

  // ---- Water Glass on Nightstand OR MUTATION: Goldfish inside! ----
  const gx = 958, gy = 406;
  // Glass body
  ctx.fillStyle = 'rgba(182, 224, 246, 0.28)';
  ctx.strokeStyle = 'rgba(220, 242, 255, 0.72)';
  ctx.lineWidth = 1.6;
  const gScale = has('water_goldfish') ? 1.32 : 1.0;
  ctx.save();
  ctx.translate(gx, gy);
  ctx.scale(gScale, gScale);
  ctx.beginPath();
  ctx.moveTo(-12, -24); ctx.lineTo(12, -24); ctx.lineTo(9, 10); ctx.lineTo(-9, 10);
  ctx.closePath();
  ctx.fill();
  // Water inside
  ctx.fillStyle = 'rgba(116, 198, 238, 0.48)';
  ctx.beginPath();
  ctx.moveTo(-10.8, -12); ctx.lineTo(10.8, -12); ctx.lineTo(8.5, 9); ctx.lineTo(-8.5, 9);
  ctx.closePath();
  ctx.fill();

  if (has('water_goldfish')) {
    // Bright orange goldfish swimming inside the glass!
    ctx.fillStyle = '#ff7b24';
    ctx.beginPath();
    ctx.ellipse(-1, -1, 7.5, 4.6, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Tail fin
    ctx.fillStyle = '#ffa33a';
    ctx.beginPath();
    ctx.moveTo(5, -1); ctx.lineTo(11, -6); ctx.lineTo(10.5, 4.5);
    ctx.closePath();
    ctx.fill();
    // Eye & tiny bubbles
    ctx.fillStyle = '#181414';
    ctx.beginPath();
    ctx.arc(-5, -2.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e5f8ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-4, -9, 1.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-1, -14, 1.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Rim highlight
  ctx.strokeStyle = 'rgba(225, 244, 255, 0.78)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-12, -24); ctx.lineTo(12, -24); ctx.lineTo(9, 10); ctx.lineTo(-9, 10);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // ---- Bedside Reading Lamp OR MUTATION: Glowing Bioluminescent Jellyfish! ----
  const lx = 1026, ly = 414;
  // Ceramic lamp base
  ctx.fillStyle = '#385769';
  ctx.beginPath();
  ctx.ellipse(lx, ly + 2, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(lx, ly - 18, 16, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e313d';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Brass neck
  ctx.fillStyle = '#cfa44c';
  ctx.fillRect(lx - 3.5, ly - 56, 7, 18);

  if (has('lamp_jellyfish')) {
    // Glowing pink-cyan jellyfish floating right where the shade was!
    const jy = ly - 78;
    const jglow = ctx.createRadialGradient(lx, jy, 10, lx, jy, 95);
    jglow.addColorStop(0, 'rgba(255, 134, 214, 0.45)');
    jglow.addColorStop(0.5, 'rgba(116, 224, 255, 0.22)');
    jglow.addColorStop(1, 'rgba(116, 224, 255, 0)');
    ctx.fillStyle = jglow;
    ctx.beginPath();
    ctx.arc(lx, jy, 95, 0, Math.PI * 2);
    ctx.fill();

    // Trailing glowing tentacles
    for (let t = -3; t <= 3; t++) {
      ctx.strokeStyle = t % 2 ? 'rgba(255, 152, 222, 0.85)' : 'rgba(128, 236, 255, 0.85)';
      ctx.lineWidth = t === 0 ? 2.8 : 2.0;
      const tx = lx + t * 9.5;
      const len = 42 + ((Math.abs(t) * 11) % 24);
      ctx.beginPath();
      ctx.moveTo(tx, jy + 10);
      ctx.bezierCurveTo(tx - 8, jy + 24, tx + 9, jy + 36, tx - 3, jy + 12 + len);
      ctx.stroke();
    }

    // Translucent bell dome
    const bell = ctx.createRadialGradient(lx - 10, jy - 12, 4, lx, jy, 44);
    bell.addColorStop(0, 'rgba(255, 228, 250, 0.96)');
    bell.addColorStop(0.55, 'rgba(240, 128, 208, 0.86)');
    bell.addColorStop(1, 'rgba(104, 208, 246, 0.82)');
    ctx.fillStyle = bell;
    ctx.beginPath();
    ctx.arc(lx, jy + 8, 40, Math.PI, 0);
    ctx.quadraticCurveTo(lx + 24, jy + 18, lx + 12, jy + 10);
    ctx.quadraticCurveTo(lx, jy + 18, lx - 12, jy + 10);
    ctx.quadraticCurveTo(lx - 24, jy + 18, lx - 40, jy + 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffdcf6';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    // Ordinary warm pleated fabric lampshade
    const sy = ly - 78;
    const warm = ctx.createRadialGradient(lx, sy + 6, 8, lx, sy + 6, 118);
    warm.addColorStop(0, 'rgba(255, 214, 134, 0.36)');
    warm.addColorStop(1, 'rgba(255, 214, 134, 0)');
    ctx.fillStyle = warm;
    ctx.beginPath();
    ctx.arc(lx, sy + 6, 118, 0, Math.PI * 2);
    ctx.fill();

    const sg = ctx.createLinearGradient(lx, sy - 24, lx, sy + 24);
    sg.addColorStop(0, '#f3d398');
    sg.addColorStop(1, '#ffefb8');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(lx - 26, sy - 22);
    ctx.lineTo(lx + 26, sy - 22);
    ctx.lineTo(lx + 42, sy + 24);
    ctx.lineTo(lx - 42, sy + 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8b6836';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  ctx.restore();
}

function drawCeilingAndFixtures(ctx, has) {
  ctx.save();
  // Ceiling trapezoid
  const cg = ctx.createLinearGradient(0, 0, 0, 108);
  cg.addColorStop(0, '#182138');
  cg.addColorStop(1, '#26324f');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(ROOM_W, 0);
  ctx.lineTo(955, 92);
  ctx.lineTo(245, 92);
  ctx.closePath();
  ctx.fill();

  // Crown molding line
  ctx.strokeStyle = '#3c4a6b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 26); ctx.lineTo(245, 92); ctx.lineTo(955, 92); ctx.lineTo(ROOM_W, 26);
  ctx.stroke();

  // MUTATION: Upside-down pink slippers stuck to the ceiling!
  if (has('ceiling_slippers')) {
    for (const [sx, sy, rot] of [[352, 68, -0.14], [408, 65, 0.12]]) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      // Soft shadow on plaster
      ctx.fillStyle = 'rgba(10, 14, 28, 0.4)';
      ctx.beginPath();
      ctx.ellipse(2, 6, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      // Fuzzy pink slipper
      ctx.fillStyle = '#eb7c9c';
      ctx.strokeStyle = '#733146';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 21, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cream fleece collar
      ctx.fillStyle = '#f8e6ea';
      ctx.beginPath();
      ctx.ellipse(-6, 0, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- Overhead Ceiling Fixture OR MUTATION: Disco Ball! ----
  const cx = 642, cy = 62;
  // Ceiling canopy & stem
  ctx.fillStyle = '#9a7a42';
  ctx.beginPath();
  ctx.ellipse(cx, 36, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 2.5, 36, 5, 22);

  if (has('ceiling_disco')) {
    // Sparkling scattered polka-dots of disco light on upper ceiling & wall
    const dots = [
      [488, 56, '#9ce8ff'], [528, 86, '#ffd2f6'], [574, 48, '#fff7a8'],
      [712, 46, '#a6ffd8'], [758, 76, '#9ce8ff'], [804, 52, '#ffd2f6'],
      [612, 108, '#ffffff'], [684, 112, '#ffe9a8'], [456, 114, '#b8f0ff'],
    ];
    for (const [dx, dy, col] of dots) {
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(dx, dy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Faceted silver disco ball
    const r = 24;
    const dg = ctx.createRadialGradient(cx - 7, cy + 8, 3, cx, cy + 14, r);
    dg.addColorStop(0, '#ffffff');
    dg.addColorStop(0.55, '#b8c8db');
    dg.addColorStop(1, '#4c5c75');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(cx, cy + 14, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#313d52';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Mirror tile grid on the ball
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 14, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(30, 42, 62, 0.55)';
    ctx.lineWidth = 1;
    for (let gy = -r; gy <= r; gy += 7) {
      ctx.beginPath(); ctx.moveTo(cx - r, cy + 14 + gy); ctx.lineTo(cx + r, cy + 14 + gy); ctx.stroke();
    }
    for (let gx = -r; gx <= r; gx += 7) {
      ctx.beginPath(); ctx.moveTo(cx + gx, cy + 14 - r); ctx.lineTo(cx + gx, cy + 14 + r); ctx.stroke();
    }
    // Bright specular tiles
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 10, cy + 4, 6, 6);
    ctx.fillRect(cx + 4, cy + 12, 6, 6);
    ctx.fillRect(cx - 3, cy + 20, 6, 6);
    ctx.restore();
  } else {
    // Ordinary frosted glass dome ceiling light
    ctx.fillStyle = '#c5a258';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const dome = ctx.createRadialGradient(cx, cy + 4, 4, cx, cy + 6, 32);
    dome.addColorStop(0, '#eef1df');
    dome.addColorStop(1, '#9ca6aa');
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.arc(cx, cy - 1, 29, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c523c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.restore();
}

function drawFloorRugAndSlippers(ctx, has) {
  ctx.save();
  // Hardwood floor trapezoid
  const fg = ctx.createLinearGradient(0, 444, 0, 610);
  fg.addColorStop(0, '#3a2720');
  fg.addColorStop(1, '#261815');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(245, 444);
  ctx.lineTo(955, 444);
  ctx.lineTo(ROOM_W, 560);
  ctx.lineTo(ROOM_W, ROOM_H);
  ctx.lineTo(0, ROOM_H);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();

  // Perspective floorboard lines
  ctx.strokeStyle = 'rgba(20, 11, 9, 0.45)';
  ctx.lineWidth = 1.5;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(600 + i * 70, 444);
    ctx.lineTo(600 + i * 135, 610);
    ctx.stroke();
  }

  // ---- Center Bedroom Rug OR MUTATION: Koi Pond! ----
  const rx = 612, ry = 516, rrx = 172, rry = 46;
  if (has('rug_pond')) {
    // Stone rim around recessed koi pond
    ctx.fillStyle = '#6c747e';
    ctx.beginPath();
    ctx.ellipse(rx, ry, rrx + 8, rry + 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Deep glistening pond water
    const pg = ctx.createRadialGradient(rx - 20, ry - 8, 12, rx, ry, rrx);
    pg.addColorStop(0, '#2a7da0');
    pg.addColorStop(0.65, '#144c6b');
    pg.addColorStop(1, '#0b2a40');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(rx, ry, rrx, rry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Water ripples
    ctx.strokeStyle = 'rgba(176, 232, 250, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(rx - 44, ry + 4, 34, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(rx + 56, ry - 6, 28, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Green lily pads
    for (const [lx, ly, lr] of [[rx - 102, ry + 6, 17], [rx + 96, ry + 12, 15], [rx + 28, ry - 22, 13]]) {
      ctx.fillStyle = '#3b8c4e';
      ctx.beginPath();
      ctx.ellipse(lx, ly, lr, lr * 0.48, 0, 0.25, Math.PI * 2 - 0.15);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.fill();
    }

    // Two vivid orange-and-white koi fish!
    const drawKoi = (kx, ky, dir) => {
      ctx.save();
      ctx.translate(kx, ky);
      ctx.scale(dir, 1);
      ctx.fillStyle = '#ff6b2b';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5e4';
      ctx.beginPath();
      ctx.ellipse(-4, -1, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8b3d';
      ctx.beginPath();
      ctx.moveTo(-20, 0); ctx.lineTo(-32, -8); ctx.lineTo(-30, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawKoi(rx - 30, ry + 4, 1);
    drawKoi(rx + 46, ry - 2, -1);
  } else {
    // Ordinary cozy striped oval bedroom rug
    ctx.fillStyle = '#6c4347';
    ctx.beginPath();
    ctx.ellipse(rx, ry, rrx, rry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9e7464';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(rx, ry, rrx - 14, rry - 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#845452';
    ctx.beginPath();
    ctx.ellipse(rx, ry, rrx - 34, rry - 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- Bedroom Slippers on Left Floor OR MUTATION: Two Plump Ducks! ----
  const sx = 334, sy = 516;
  if (has('slippers_ducks')) {
    for (const [dx, dy, face] of [[sx - 24, sy + 2, 1], [sx + 26, sy + 8, -1]]) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.scale(face, 1);
      // Soft floor shadow
      ctx.fillStyle = 'rgba(14, 8, 8, 0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 21, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Plump white duck body
      ctx.fillStyle = '#f6f2e8';
      ctx.strokeStyle = '#736c62';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 3, 21, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tail tuft
      ctx.beginPath();
      ctx.moveTo(-17, 1); ctx.lineTo(-27, -7); ctx.lineTo(-15, -5);
      ctx.closePath();
      ctx.fill();
      // Head
      ctx.beginPath();
      ctx.arc(14, -12, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bright orange bill
      ctx.fillStyle = '#f58b22';
      ctx.beginPath();
      ctx.ellipse(25, -10, 7.5, 3.6, 0.1, 0, Math.PI * 2);
      ctx.fill();
      // Eye
      ctx.fillStyle = '#181414';
      ctx.beginPath();
      ctx.arc(16.5, -14, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Ordinary pair of dark-blue bedroom slippers neatly aligned
    for (const ox of [-20, 20]) {
      ctx.fillStyle = 'rgba(12, 8, 8, 0.42)';
      ctx.beginPath();
      ctx.ellipse(sx + ox + 2, sy + 12, 15, 7, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3c587c';
      ctx.strokeStyle = '#1e2e44';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(sx + ox, sy + 6, 13, 19, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Inner heel cavity
      ctx.fillStyle = '#20314a';
      ctx.beginPath();
      ctx.ellipse(sx + ox + 2, sy + 12, 8, 9, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawBedForeground(ctx, has) {
  ctx.save();
  // Wooden footboard rail & posts framing the bottom POV (you are sitting up in bed!)
  ctx.fillStyle = '#4b2f23';
  ctx.strokeStyle = '#24140f';
  ctx.lineWidth = 2.5;
  // Left and right footboard finials
  for (const fx of [136, ROOM_W - 136]) {
    ctx.fillRect(fx - 13, 558, 26, 192);
    ctx.strokeRect(fx - 13, 558, 26, 192);
    ctx.fillStyle = '#633f2f';
    ctx.beginPath();
    ctx.arc(fx, 556, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4b2f23';
  }

  // Footboard rail
  ctx.fillStyle = '#563628';
  rrect(ctx, 146, 580, ROOM_W - 292, 26, 6);
  ctx.fill();
  ctx.stroke();

  // Your duvet / blanket curved softly across the bottom
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(90, ROOM_H);
  ctx.lineTo(132, 608);
  ctx.quadraticCurveTo(360, 582, 600, 594);
  ctx.quadraticCurveTo(840, 582, 1068, 608);
  ctx.lineTo(1110, ROOM_H);
  ctx.closePath();

  if (has('duvet_checker')) {
    // MUTATION: Red-and-white gingham picnic tablecloth duvet!
    ctx.fillStyle = '#f8f2ea';
    ctx.fill();
    ctx.save();
    ctx.clip();
    const cell = 38;
    for (let gx = 80; gx < ROOM_W; gx += cell) {
      for (let gy = 574; gy < ROOM_H; gy += cell) {
        const ix = Math.floor(gx / cell), iy = Math.floor(gy / cell);
        if ((ix + iy) % 2 === 0) {
          ctx.fillStyle = 'rgba(204, 52, 56, 0.78)';
          ctx.fillRect(gx, gy, cell, cell);
        } else if (ix % 2 === 0 || iy % 2 === 0) {
          ctx.fillStyle = 'rgba(222, 104, 108, 0.34)';
          ctx.fillRect(gx, gy, cell, cell);
        }
      }
    }
    ctx.restore();
  } else {
    // Ordinary calm indigo quilted bedroom duvet
    const bg = ctx.createLinearGradient(0, 586, 0, ROOM_H);
    bg.addColorStop(0, '#3e537d');
    bg.addColorStop(0.4, '#304369');
    bg.addColorStop(1, '#202e4b');
    ctx.fillStyle = bg;
    ctx.fill();

    // Soft quilted stripes
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(182, 204, 238, 0.16)';
    ctx.lineWidth = 3;
    for (let sx = 180; sx <= 1020; sx += 76) {
      ctx.beginPath();
      ctx.moveTo(sx, 585);
      ctx.quadraticCurveTo(sx + (sx - 600) * 0.12, 665, sx + (sx - 600) * 0.2, ROOM_H);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Folded cream top sheet cuff along duvet rim
  ctx.strokeStyle = '#dcd4c4';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(136, 610);
  ctx.quadraticCurveTo(360, 585, 600, 597);
  ctx.quadraticCurveTo(840, 585, 1064, 610);
  ctx.stroke();
  ctx.restore();

  // MUTATION: A curled-up sleeping russet fox right at the foot of your bed!
  if (has('bed_fox')) {
    const fx = 792, fy = 610;
    ctx.save();
    ctx.translate(fx, fy);
    // Soft weight shadow on blanket
    ctx.fillStyle = 'rgba(18, 12, 20, 0.34)';
    ctx.beginPath();
    ctx.ellipse(2, 16, 62, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Curled russet body
    ctx.fillStyle = '#db6828';
    ctx.strokeStyle = '#6c2d10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 54, 26, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy tail wrapped in front with snowy white tip!
    ctx.fillStyle = '#e57632';
    ctx.beginPath();
    ctx.ellipse(18, 14, 38, 14, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbf6ec';
    ctx.beginPath();
    ctx.ellipse(-10, 16, 16, 10, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Fox head resting on paws
    ctx.fillStyle = '#e36f2b';
    ctx.beginPath();
    ctx.ellipse(-28, -4, 22, 16, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pointed ears with dark tips
    for (const [ex, ey, rot] of [[-40, -18, -0.35], [-20, -21, 0.15]]) {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(rot);
      ctx.fillStyle = '#db6828';
      ctx.beginPath();
      ctx.moveTo(-8, 6); ctx.lineTo(0, -14); ctx.lineTo(8, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2d1c16';
      ctx.beginPath();
      ctx.moveTo(-4, -4); ctx.lineTo(0, -14); ctx.lineTo(4, -4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Cream cheeks & peaceful closed eyes
    ctx.fillStyle = '#f8ebd6';
    ctx.beginPath();
    ctx.ellipse(-28, 3, 14, 7, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#361f16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-34, -3, 4.5, 0.1, Math.PI - 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-20, -1, 4.5, 0.1, Math.PI - 0.1);
    ctx.stroke();
    // Little black nose
    ctx.fillStyle = '#1b1414';
    ctx.beginPath();
    ctx.arc(-27, 6, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// Draws the entire 1200x750 bedroom for a given set of active mutation IDs.
export function drawRoom(ctx, activeList, opts = {}) {
  const active = activeList instanceof Set ? activeList : new Set(activeList || []);
  const has = (id) => active.has(id);
  const isMorning = Boolean(opts.morning);

  ctx.save();

  // ---- Back Wall ----
  const wg = ctx.createLinearGradient(0, 92, 0, 444);
  if (isMorning) {
    wg.addColorStop(0, '#5a6a8a');
    wg.addColorStop(1, '#47536c');
  } else {
    wg.addColorStop(0, '#2c3959');
    wg.addColorStop(1, '#212c46');
  }
  ctx.fillStyle = wg;
  ctx.fillRect(245, 92, 710, 352);

  // Subtle vertical wallpaper stripes on back wall
  ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
  for (let wx = 258; wx < 950; wx += 28) {
    ctx.fillRect(wx, 92, 10, 352);
  }

  // ---- Left Angled Wall ----
  const lwg = ctx.createLinearGradient(0, 92, 245, 92);
  lwg.addColorStop(0, isMorning ? '#495674' : '#222d47');
  lwg.addColorStop(1, isMorning ? '#556586' : '#2a3756');
  ctx.fillStyle = lwg;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.lineTo(245, 92);
  ctx.lineTo(245, 444);
  ctx.lineTo(0, 560);
  ctx.closePath();
  ctx.fill();

  // ---- Right Angled Wall ----
  const rwg = ctx.createLinearGradient(955, 92, ROOM_W, 92);
  rwg.addColorStop(0, isMorning ? '#556586' : '#2a3756');
  rwg.addColorStop(1, isMorning ? '#4a556e' : '#222b44');
  ctx.fillStyle = rwg;
  ctx.beginPath();
  ctx.moveTo(955, 92);
  ctx.lineTo(ROOM_W, 26);
  ctx.lineTo(ROOM_W, 560);
  ctx.lineTo(955, 444);
  ctx.closePath();
  ctx.fill();

  // Subtle corner wall creases & baseboard trim
  ctx.strokeStyle = 'rgba(10, 14, 26, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(245, 92); ctx.lineTo(245, 444);
  ctx.moveTo(955, 92); ctx.lineTo(955, 444);
  ctx.stroke();

  // Baseboard molding
  ctx.fillStyle = '#382a27';
  ctx.fillRect(245, 434, 710, 12);

  // ---- Ceiling & Overhead Fixture ----
  drawCeilingAndFixtures(ctx, has);

  // ---- Floor, Rug & Slippers ----
  drawFloorRugAndSlippers(ctx, has);

  // ---- Left Wall Door(s) ----
  // Door 1 (always present; may crack ajar)
  drawDoor(ctx, 114, 152, 68, 294, 22, { ajar: has('door_ajar'), nose: false, knobRight: true });
  // Door 2 (MUTATION: "There are now two doors." + chained "nose_handle"!)
  if (has('two_doors')) {
    drawDoor(ctx, 192, 174, 72, 268, 18, { ajar: false, nose: has('nose_handle'), knobRight: true });
  }

  // ---- Back Wall Elements ----
  drawWindow(ctx, has, isMorning);
  drawDresserAndItems(ctx, has);
  drawSeaPainting(ctx, has);
  drawBookshelfAndItems(ctx, has);

  // ---- Right Wall Mirror & Nightstand ----
  drawRightWallAndNightstand(ctx, has);

  // ---- Soft Slanted Moonlight / Morning Sunbeams ----
  ctx.save();
  ctx.fillStyle = isMorning ? 'rgba(255, 224, 156, 0.14)' : 'rgba(164, 198, 255, 0.055)';
  ctx.beginPath();
  ctx.moveTo(540, 112);
  ctx.lineTo(744, 112);
  ctx.lineTo(860, 560);
  ctx.lineTo(420, 560);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // ---- Bed Footboard & Duvet Foreground ----
  drawBedForeground(ctx, has);

  // Optional chalk/gold highlight ring around a spotted or missed mutation!
  if (opts.highlightId) {
    const mut = getMutation(opts.highlightId);
    if (mut) {
      const [fx, fy] = mut.focus;
      const box = mut.boxes[0];
      const rx = Math.max(42, box[2] * 0.54);
      const ry = Math.max(38, box[3] * 0.54);
      ctx.save();
      ctx.strokeStyle = opts.highlightColor || '#ffd978';
      ctx.lineWidth = opts.highlightWidth || 4.5;
      if (opts.highlightDashed) ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  ctx.restore();
}

// Draws realistic watering-eye blur/sheen and anatomical closing eyelids over the viewport.
export function drawEyelids(ctx, w, h, { close = 0, water = 0, pulse = 0 } = {}) {
  ctx.save();

  // Watering eyes effect when holding open past ~5.2s (water in 0..1)
  if (water > 0.01) {
    // Moist hazy vignette creeping in from the edges
    const rg = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * (0.42 - water * 0.24), w * 0.5, h * 0.48, Math.max(w, h) * 0.64);
    rg.addColorStop(0, 'rgba(170, 212, 248, 0)');
    rg.addColorStop(0.55, `rgba(148, 198, 244, ${(water * 0.34).toFixed(3)})`);
    rg.addColorStop(1, `rgba(196, 232, 255, ${(water * 0.72).toFixed(3)})`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);

    // Shimmering translucent tear meniscus pooling along the bottom rim
    const tearH = (26 + water * 72) * (1 + Math.sin(pulse * 5) * 0.08);
    const tg = ctx.createLinearGradient(0, h - tearH, 0, h);
    tg.addColorStop(0, 'rgba(204, 236, 255, 0)');
    tg.addColorStop(0.5, `rgba(195, 232, 255, ${(water * 0.38).toFixed(3)})`);
    tg.addColorStop(1, `rgba(225, 246, 255, ${(water * 0.62).toFixed(3)})`);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h - tearH * 0.78);
    ctx.quadraticCurveTo(w * 0.25, h - tearH * 1.15, w * 0.5, h - tearH * 0.92);
    ctx.quadraticCurveTo(w * 0.75, h - tearH * 1.18, w, h - tearH * 0.75);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Soft watery bokeh glints & glistening droplets around the perimeter
    for (let i = 0; i < 12; i++) {
      const bx = ((i + 0.5) / 12) * w + Math.sin(pulse * 2.4 + i * 1.7) * 14;
      const by = (i % 3 === 0 ? 22 + ((i * 19) % 36) : h - 22 - ((i * 23) % 58)) * (i % 3 === 0 ? water : 1);
      const br = 12 + (i % 3) * 11 * water;
      ctx.fillStyle = `rgba(232, 248, 255, ${(water * 0.32).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 255, 255, ${(water * 0.42).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // Anatomical upper & lower eyelids
  const c = Math.max(0, Math.min(1, close));
  if (c > 0.002) {
    const meetY = h * 0.54;
    const upperEdge = meetY * c;
    const lowerEdge = h - (h - meetY) * c;
    const arch = (1 - c) * Math.min(w, h) * 0.11;

    // Upper lid
    const ug = ctx.createLinearGradient(0, 0, 0, upperEdge + 26);
    ug.addColorStop(0, '#070912');
    ug.addColorStop(0.78, '#0c0f1d');
    ug.addColorStop(1, '#171b2d');
    ctx.fillStyle = ug;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, upperEdge + arch);
    ctx.quadraticCurveTo(w * 0.5, upperEdge - arch * 0.85, 0, upperEdge + arch);
    ctx.closePath();
    ctx.fill();

    // Lower lid
    const lg = ctx.createLinearGradient(0, lowerEdge - 26, 0, h);
    lg.addColorStop(0, '#171b2d');
    lg.addColorStop(0.24, '#0c0f1d');
    lg.addColorStop(1, '#070912');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w, h);
    ctx.lineTo(w, lowerEdge - arch);
    ctx.quadraticCurveTo(w * 0.5, lowerEdge + arch * 0.85, 0, lowerEdge - arch);
    ctx.closePath();
    ctx.fill();

    // Full pitch-black seal right at close >= 0.96
    if (c >= 0.96) {
      ctx.fillStyle = '#060810';
      ctx.fillRect(0, 0, w, h);
    }
  }

  ctx.restore();
}

// Renders the sunlit tactile Morning Flipbook card around a live bedroom frame!
export function drawFlipbookCard(ctx, rect, { activeIds, page, totalPages, highlightId, missed, isDawn }) {
  const { x, y, w, h } = rect;
  ctx.save();

  // Stacked paper edges on the right side (fanned thickness reacts to current page!)
  const remaining = Math.max(0, totalPages - page);
  const edgeLayers = Math.min(7, Math.max(1, Math.ceil(remaining * 0.6)));
  for (let i = edgeLayers; i >= 1; i--) {
    ctx.fillStyle = i % 2 ? '#e6d8be' : '#f1e5ce';
    rrect(ctx, x + i * 2.6, y + i * 1.4, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 92, 62, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Soft table drop shadow
  ctx.fillStyle = 'rgba(72, 50, 26, 0.2)';
  rrect(ctx, x + 8, y + 12, w, h, 14);
  ctx.fill();

  // Main warm cream cardstock page
  ctx.fillStyle = '#fbf5e6';
  rrect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9b492';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Left binding spine rivets / wire rings
  const bindX = x + 15;
  ctx.strokeStyle = 'rgba(130, 104, 72, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 28, y + 8);
  ctx.lineTo(x + 28, y + h - 8);
  ctx.stroke();
  const rings = 6;
  for (let i = 0; i < rings; i++) {
    const ry = y + 32 + (i * (h - 64)) / (rings - 1);
    ctx.fillStyle = '#8b7355';
    ctx.beginPath();
    ctx.arc(bindX, ry, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a4935';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - 6, ry);
    ctx.lineTo(bindX + 2, ry);
    ctx.stroke();
  }

  // Inner room illustration viewport
  const padL = 36, padR = 14, padT = 14, padB = 14;
  const vx = x + padL, vy = y + padT, vw = w - padL - padR, vh = h - padT - padB;
  ctx.save();
  rrect(ctx, vx, vy, vw, vh, 8);
  ctx.clip();

  const scale = Math.min(vw / ROOM_W, vh / ROOM_H);
  const drawW = ROOM_W * scale;
  const drawH = ROOM_H * scale;
  const ox = vx + (vw - drawW) * 0.5;
  const oy = vy + (vh - drawH) * 0.5;
  ctx.fillStyle = '#182138';
  ctx.fillRect(vx, vy, vw, vh);
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  drawRoom(ctx, activeIds, {
    morning: isDawn,
    highlightId,
    highlightColor: missed ? '#ff6f61' : '#ffd86b',
    highlightDashed: Boolean(missed),
    highlightWidth: 5.5,
  });
  ctx.restore();

  // Crisp inner picture border
  ctx.strokeStyle = '#c8b698';
  ctx.lineWidth = 1.6;
  rrect(ctx, vx, vy, vw, vh, 8);
  ctx.stroke();

  ctx.restore();
}
