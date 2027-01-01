// Slanted paper-cut Canvas 2D renderer for Snowmelt.
// Matte layered paper hills with cast shadows; bright living water is the only thing that glows.

import {
  WORLD_W, WORLD_L, SEA_Y, GRID_X, GRID_Y, CELL_W, CELL_H,
  ROCKS, clamp, lerp, smoothstep, hash2, baseElevation,
} from './valley.mjs';

const LIVE_SLANT = 0.78;

// Precomputed decorative pine/bush positions on paper slopes (deterministic, zero runtime allocs).
const TREES = [];
for (let i = 0; i < 190; i++) {
  const x = -220 + hash2(i, 11) * (WORLD_W + 440);
  const y = 260 + hash2(i, 29) * (SEA_Y - 480);
  if (y < 520 && Math.abs(x - 600) < 120) continue;
  if (Math.abs(y - 5680) < 150) continue;
  if (Math.hypot(x - 345, y - 2380) < 170) continue;
  if (Math.hypot(x - 845, y - 3200) < 145) continue;
  if (Math.hypot(x - 295, y - 3980) < 160) continue;
  if (Math.hypot(x - 435, y - 5280) < 100) continue;
  TREES.push({
    x,
    y,
    size: 10 + hash2(i, 47) * 12,
    tone: hash2(i, 71),
  });
}

// Compute camera view transform for either live follow or full-valley ending aerial lift.
export function computeCamera(sim, viewW, viewH, reveal = 0, prevCam = null) {
  const r = smoothstep(0, 1, clamp(reveal, 0, 1));
  // Live follow camera: slanted close view showing ~760-920 world width
  const liveScale = clamp(Math.min(viewW / 760, viewH / 560), 0.52, 1.55);
  const targetX = clamp(sim.x, 300, WORLD_W - 300);
  const targetY = clamp(sim.y + 130, 220, SEA_Y + 90);

  let liveX = targetX;
  let liveY = targetY;
  if (prevCam && r < 0.01) {
    liveX = lerp(prevCam.x, targetX, 0.14);
    liveY = lerp(prevCam.y, targetY, 0.14);
  }

  // Aerial overview camera: compress oblique slant slightly on wide monitors so the
  // entire valley from snowy summit to ocean fills the diorama with rich proportions!
  const wide = viewW / Math.max(1, viewH);
  const overSlant = wide > 1.2 ? 0.34 : wide > 0.9 ? 0.48 : 0.68;
  const slant = lerp(LIVE_SLANT, overSlant, r);

  const padX = 48;
  const padTop = 34;
  const padBot = 62;
  const overScaleX = (viewW - padX * 2) / (WORLD_W * 1.15);
  const overScaleY = (viewH - padTop - padBot) / ((WORLD_L + 360) * overSlant);
  const overScale = Math.min(overScaleX, overScaleY);
  const overX = WORLD_W * 0.5;
  const overY = WORLD_L * 0.5 + 140;

  const scale = lerp(liveScale, overScale, r);
  const x = lerp(liveX, overX, r);
  const y = lerp(liveY, overY, r);

  return { x, y, scale, reveal: r, slant };
}

export function stageLabel(vol) {
  if (vol < 1.6) return 'Snow Drip';
  if (vol < 2.8) return 'Trickle';
  if (vol < 4.8) return 'Mountain Brook';
  if (vol < 7.4) return 'Valley River';
  return 'Mighty Torrent';
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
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

export function drawScene(ctx, sim, valley, opts) {
  const {
    w: viewW,
    h: viewH,
    time = 0,
    cam,
    particles = [],
    toast = null,
    showHud = true,
  } = opts;

  const sc = cam.scale;
  const slant = cam.slant;
  const toX = (wx) => viewW * 0.5 + (wx - cam.x) * sc;
  const toY = (wy) => viewH * 0.5 + (wy - cam.y) * slant * sc;

  // Visible world bounds (covering full viewport even in wide panoramic overview!)
  const visHalfW = (viewW * 0.55) / sc;
  const visHalfH = (viewH * 0.65) / (sc * slant);
  const wxLeft = Math.min(-240, cam.x - visHalfW - 140);
  const wxRight = Math.max(WORLD_W + 240, cam.x + visHalfW + 140);
  const yMin = Math.max(-450, cam.y - visHalfH - 280);
  const yMax = Math.min(WORLD_L + 800, cam.y + visHalfH + 340);

  // 1. Matte warm paper backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, viewH);
  bg.addColorStop(0, '#f3efe4');
  bg.addColorStop(0.7, '#d3c4a4');
  bg.addColorStop(1, '#1c4d5e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  // 2. Layered Paper-Cut Valley Terraces stretching seamlessly edge-to-edge!
  const BANDS = [
    { y0: -380, y1: 540, fill: '#f3efe4', edge: '#ffffff', shadow: 'rgba(65,72,82,0.12)', amp: 26, freq: 0.0048 },
    { y0: 440, y1: 1140, fill: '#e4decb', edge: '#f7f3e8', shadow: 'rgba(60,55,48,0.14)', amp: 34, freq: 0.0044 },
    { y0: 1020, y1: 1860, fill: '#d5caa9', edge: '#eae3cc', shadow: 'rgba(58,48,38,0.15)', amp: 40, freq: 0.0041 },
    { y0: 1740, y1: 2700, fill: '#cab68f', edge: '#e2d4b4', shadow: 'rgba(56,44,32,0.15)', amp: 46, freq: 0.0038 },
    { y0: 2560, y1: 3580, fill: '#c3ab82', edge: '#dac8a5', shadow: 'rgba(52,40,28,0.15)', amp: 44, freq: 0.0042 },
    { y0: 3440, y1: 4480, fill: '#bba178', edge: '#d4be9a', shadow: 'rgba(50,37,26,0.15)', amp: 46, freq: 0.0040 },
    { y0: 4340, y1: 5600, fill: '#b49870', edge: '#ccb792', shadow: 'rgba(46,35,25,0.16)', amp: 38, freq: 0.0045 },
    // Waterfall cliff escarpment strata (stepped stone paper ledges)
    { y0: 5520, y1: 5720, fill: '#8a7a69', edge: '#b9a995', shadow: 'rgba(34,26,22,0.26)', amp: 20, freq: 0.0075 },
    { y0: 5660, y1: 5860, fill: '#716254', edge: '#9f8f7d', shadow: 'rgba(28,22,18,0.30)', amp: 18, freq: 0.0085 },
    // Lower valley & coastal sandbar
    { y0: 5800, y1: 6580, fill: '#c0a980', edge: '#d8c6a3', shadow: 'rgba(44,34,24,0.16)', amp: 36, freq: 0.0046 },
    { y0: 6490, y1: 7020, fill: '#ddcda7', edge: '#f0e4c6', shadow: 'rgba(32,52,58,0.18)', amp: 26, freq: 0.005 },
  ];

  const steps = 36;
  for (let b = 0; b < BANDS.length; b++) {
    const band = BANDS[b];
    if (band.y1 < yMin - 160 || band.y0 > yMax + 160) continue;

    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const wx = wxLeft + ((wxRight - wxLeft) * i) / steps;
      const wave = Math.sin(wx * band.freq + b * 1.7) * band.amp
        + Math.cos(wx * band.freq * 2.1 - b * 0.9) * (band.amp * 0.36);
      // Gentle natural valley dip in the middle, rolling hills rising softly toward flanks
      const dMid = clamp((wx - 600) / 720, -1.6, 1.6);
      const bowl = -Math.min(1.8, dMid * dMid) * 44;
      pts.push([toX(wx), toY(band.y0 + wave + bowl)]);
    }
    const bottomSy = toY(band.y1 + 90);
    const sxL = toX(wxLeft);
    const sxR = toX(wxRight);

    ctx.save();
    // Paper cast shadow above contour lip
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] - Math.max(2, 4.5 * sc));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1] - Math.max(2, 4.5 * sc));
    ctx.lineTo(sxR, bottomSy);
    ctx.lineTo(sxL, bottomSy);
    ctx.closePath();
    ctx.fillStyle = band.shadow;
    ctx.fill();

    // Matte paper cutout layer
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineTo(sxR, bottomSy);
    ctx.lineTo(sxL, bottomSy);
    ctx.closePath();
    ctx.fillStyle = band.fill;
    ctx.fill();

    // Sunlit cut paper highlight rim
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = band.edge;
    ctx.lineWidth = Math.max(1, 2 * sc);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Soft layered paper mountain flanks framing left & right valley walls seamlessly
  drawValleyFlanks(ctx, toX, toY, sc, wxLeft, wxRight, yMin, yMax);

  // 4. Open Sea at bottom stretching full viewport width with smooth paper-cut waves!
  if (yMax > SEA_Y - 140) {
    drawOcean(ctx, toX, toY, sc, time, wxLeft, wxRight, viewW, viewH);
  }

  // 5. Strangers' Carved Legacy: smooth pale dried riverbeds & deep terraced canyons!
  drawSharedBedsAndCanyons(ctx, sim.beds, valley?.rivers || [], toX, toY, sc, yMin, yMax);

  // 6. Smooth organic Spreading Living Green along your river corridor!
  drawSpreadingGreen(ctx, sim, toX, toY, sc, yMin, yMax, cam.reveal);

  // 7. Abandoned Bend Oxbow Lakes with bobbing ducks!
  for (let i = 0; i < sim.oxbows.length; i++) {
    const ox = sim.oxbows[i];
    if (ox.y < yMin - 90 || ox.y > yMax + 90) continue;
    drawOxbow(ctx, ox, toX(ox.x), toY(ox.y), sc, slant, time);
  }

  // 8. Ground Landmarks (Farmer's field & Frog Bend)
  drawField(ctx, sim.landmarks.field, toX, toY, sc, slant, time);
  drawFrogBend(ctx, sim.landmarks.frogs, toX, toY, sc, slant, time);

  // 9. Unswallowed Tributary Trickles (glowing cyan streams on the hillsides)
  drawTrickles(ctx, sim.trickles, toX, toY, sc, time, yMin, yMax);

  // 10. THE BRIGHT LIVING GLOWING RIVER + rock pools!
  drawLivingRiver(ctx, sim, toX, toY, sc, slant, time, cam.reveal, yMin, yMax);

  // 11. Paper-cut Rocks (with over-spill foam crest when pooling)
  for (let i = 0; i < ROCKS.length; i++) {
    const r = ROCKS[i];
    if (r.y < yMin - 100 || r.y > yMax + 100) continue;
    drawRock(ctx, r, toX(r.x), toY(r.y), sc, slant, sim.poolRockId === r.id ? sim.pooling : 0, time);
  }

  // 12. Standing Paper-Cut Miniatures (Trees, Mill, Villages, Named Bridges, Sheep)
  drawTrees(ctx, toX, toY, sc, yMin, yMax);
  drawMill(ctx, sim.landmarks.mill, toX, toY, sc, time);
  for (let i = 0; i < sim.villages.length; i++) {
    const v = sim.villages[i];
    if (v.y < yMin - 140 || v.y > yMax + 140) continue;
    drawVillage(ctx, v, toX, toY, sc, time);
  }
  const drawnPlaques = [];
  for (let i = 0; i < sim.bridges.length; i++) {
    const br = sim.bridges[i];
    if (br.y < yMin - 100 || br.y > yMax + 100) continue;
    drawBridge(ctx, br, toX(br.x), toY(br.y), sc, cam.reveal, drawnPlaques);
  }
  for (let i = 0; i < sim.sheep.length; i++) {
    const sh = sim.sheep[i];
    if (sh.y < yMin - 80 || sh.y > yMax + 80) continue;
    drawSheep(ctx, sh, toX(sh.x + sh.offsetX), toY(sh.y + sh.offsetY), sc, time);
  }

  // 13. Waterfall mist & rainbow
  if (sim.landmarks.waterfall.y > yMin - 180 && sim.landmarks.waterfall.y < yMax + 180) {
    drawWaterfallEffects(ctx, sim.landmarks.waterfall, toX, toY, sc, time);
  }

  // 14. Floating & waiting Flotsam (Boot, Furious Goose, Fisherman, Piano, Red Barn)
  for (let i = 0; i < sim.flotsam.length; i++) {
    const fl = sim.flotsam[i];
    if (fl.fy < yMin - 160 || fl.fy > yMax + 220) continue;
    drawFlotsam(ctx, fl, toX, toY, sc, time, cam.reveal, sim.finished);
  }

  // 15. Snowflake (before melt) or luminous leading drip head
  if (!sim.finished) {
    drawRiverHead(ctx, sim, toX, toY, sc, time);
  }

  // 16. Splash / sparkle particles
  drawParticles(ctx, particles, toX, toY, sc);

  // 17. Minimal paper HUD (fades softly away during the ending aerial lift!)
  if (showHud && cam.reveal < 0.85) {
    ctx.save();
    ctx.globalAlpha = 1 - smoothstep(0.15, 0.85, cam.reveal);
    drawHud(ctx, sim, valley, viewW, viewH, toast, time);
    ctx.restore();
  }
}

function drawValleyFlanks(ctx, toX, toY, sc, wxLeft, wxRight, yMin, yMax) {
  const y0 = Math.max(-420, Math.floor(yMin / 180) * 180 - 180);
  const y1 = Math.min(SEA_Y + 20, Math.ceil(yMax / 180) * 180 + 180);

  for (const side of [-1, 1]) {
    const baseEdge = side < 0 ? 20 : WORLD_W - 20;
    const farX = side < 0 ? wxLeft - 80 : wxRight + 80;
    const layers = [
      { inset: 125, fill: 'rgba(154, 142, 118, 0.22)', edge: 'rgba(248, 242, 228, 0.42)' },
      { inset: 25, fill: 'rgba(136, 124, 102, 0.22)', edge: 'rgba(238, 228, 206, 0.36)' },
      { inset: -240, fill: 'rgba(122, 112, 94, 0.18)', edge: 'rgba(226, 214, 192, 0.30)' },
    ];
    for (let l = 0; l < layers.length; l++) {
      const ly = layers[l];
      ctx.beginPath();
      ctx.moveTo(toX(farX), toY(y0));
      for (let wy = y0; wy <= y1; wy += 140) {
        const ridge = ly.inset + Math.sin(wy * 0.0028 + l * 2.2 + side) * 52
          + Math.cos(wy * 0.0064 - l * 1.1) * 24;
        const taper = 1 - smoothstep(6150, 6940, wy);
        const wx = baseEdge - side * ridge * taper;
        ctx.lineTo(toX(wx), toY(wy));
      }
      ctx.lineTo(toX(farX), toY(y1));
      ctx.closePath();
      ctx.fillStyle = ly.fill;
      ctx.fill();
      ctx.strokeStyle = ly.edge;
      ctx.lineWidth = Math.max(1, 1.6 * sc);
      ctx.stroke();
    }
  }
}

function drawOcean(ctx, toX, toY, sc, time, wxLeft, wxRight, viewW, viewH) {
  const bands = [
    { dy: 0, fill: '#4ca6b5', edge: '#ddf8fc', amp: 14, spd: 1.05 },
    { dy: 85, fill: '#338396', edge: '#8cd6e2', amp: 12, spd: -0.85 },
    { dy: 190, fill: '#226578', edge: '#5ea8ba', amp: 10, spd: 0.65 },
    { dy: 320, fill: '#184b5c', edge: '#3f8396', amp: 8, spd: -0.5 },
  ];
  const steps = 40;
  for (let b = 0; b < bands.length; b++) {
    const band = bands[b];
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const wx = wxLeft + ((wxRight - wxLeft) * i) / steps;
      const wy = SEA_Y + band.dy + Math.sin(wx * 0.009 + time * band.spd + b * 1.4) * band.amp;
      if (i === 0) ctx.moveTo(toX(wx), toY(wy));
      else ctx.lineTo(toX(wx), toY(wy));
    }
    ctx.lineTo(viewW + 60, viewH + 60);
    ctx.lineTo(-60, viewH + 60);
    ctx.closePath();
    ctx.fillStyle = band.fill;
    ctx.fill();
    ctx.strokeStyle = band.edge;
    ctx.lineWidth = Math.max(1, (b === 0 ? 3 : 1.5) * sc);
    ctx.stroke();
  }
}

// Smooth organic carved channels & stepped paper-cut canyons (local-maxima trough tracing — zero ribs!)
function drawSharedBedsAndCanyons(ctx, beds, pastRivers, toX, toY, sc, yMin, yMax) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (beds && beds.length) {
    const gyStart = clamp(Math.floor(yMin / CELL_H) - 1, 0, GRID_Y - 2);
    const gyEnd = clamp(Math.ceil(yMax / CELL_H) + 1, 0, GRID_Y - 2);

    // Find sub-cell trough centers (local depth maxima in each row) so each bed draws ONE sleek continuous ribbon!
    const rowPeaks = new Map();
    for (let gy = gyStart; gy <= gyEnd + 1; gy++) {
      const peaks = [];
      for (let gx = 1; gx < GRID_X - 1; gx++) {
        const d = beds[gy * GRID_X + gx];
        if (d < 15) continue;
        const dL = beds[gy * GRID_X + gx - 1];
        const dR = beds[gy * GRID_X + gx + 1];
        if (d >= dL && d > dR) {
          // Parabolic sub-cell refinement for silky organic curves
          const denom = (dL - 2 * d + dR);
          const shift = denom < -1 ? clamp(0.5 * (dL - dR) / denom, -0.45, 0.45) : 0;
          peaks.push({ x: (gx + 0.5 + shift) * CELL_W, y: (gy + 0.5) * CELL_H, d });
        }
      }
      rowPeaks.set(gy, peaks);
    }

    const paleSegs = [];
    const canyonSegs = [];
    for (let gy = gyStart; gy <= gyEnd; gy++) {
      const cur = rowPeaks.get(gy) || [];
      const next = rowPeaks.get(gy + 1) || [];
      for (const a of cur) {
        let best = null;
        let bestDist = 115;
        for (const b of next) {
          const dx = Math.abs(b.x - a.x);
          if (dx < bestDist) { bestDist = dx; best = b; }
        }
        if (!best) continue;
        const seg = [toX(a.x), toY(a.y), toX(best.x), toY(best.y), (a.d + best.d) * 0.5];
        if (seg[4] >= 52) canyonSegs.push(seg);
        else paleSegs.push(seg);
      }
    }

    // Pale dried beds (gentle parchment grooves etched in soft earth)
    if (paleSegs.length) {
      ctx.strokeStyle = 'rgba(104, 88, 68, 0.18)';
      ctx.lineWidth = Math.max(4, 32 * sc);
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of paleSegs) { ctx.moveTo(x0, y0 - 2 * sc); ctx.lineTo(x1, y1 - 2 * sc); }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(238, 228, 204, 0.62)';
      ctx.lineWidth = Math.max(2.5, 22 * sc);
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of paleSegs) { ctx.moveTo(x0, y0 + 1 * sc); ctx.lineTo(x1, y1 + 1 * sc); }
      ctx.stroke();
    }

    // Deep multi-tiered canyons (smooth stepped shadowed paper gorge walls!)
    if (canyonSegs.length) {
      ctx.strokeStyle = 'rgba(72, 58, 46, 0.42)';
      ctx.lineWidth = Math.max(8, 72 * sc);
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of canyonSegs) { ctx.moveTo(x0, y0 - 2 * sc); ctx.lineTo(x1, y1 - 2 * sc); }
      ctx.stroke();

      ctx.strokeStyle = '#7c6956';
      ctx.lineWidth = Math.max(6, 56 * sc);
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of canyonSegs) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
      ctx.stroke();

      ctx.strokeStyle = '#5e4e3f';
      ctx.lineWidth = Math.max(4.5, 38 * sc);
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of canyonSegs) { ctx.moveTo(x0, y0 + 1.5 * sc); ctx.lineTo(x1, y1 + 1.5 * sc); }
      ctx.stroke();

      ctx.strokeStyle = '#d3c4a7';
      ctx.lineWidth = Math.max(2.2, 20 * sc);
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of canyonSegs) { ctx.moveTo(x0, y0 + 3 * sc); ctx.lineTo(x1, y1 + 3 * sc); }
      ctx.stroke();
    }
  }

  // Smooth recent strangers' dried river splines laid cleanly on top
  const limit = Math.min(8, pastRivers.length);
  for (let r = 0; r < limit; r++) {
    const sp = pastRivers[r].spine;
    if (!sp || sp.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(toX(sp[0][0]), toY(sp[0][1]));
    for (let i = 1; i < sp.length; i++) ctx.lineTo(toX(sp[i][0]), toY(sp[i][1]));
    ctx.strokeStyle = r === 0 ? 'rgba(243, 234, 212, 0.72)' : 'rgba(232, 221, 194, 0.32)';
    ctx.lineWidth = Math.max(1.5, (14 - r * 1.1) * sc);
    ctx.stroke();
  }

  ctx.restore();
}

// Continuous smooth organic green blooming along the riverbanks!
function drawSpreadingGreen(ctx, sim, toX, toY, sc, yMin, yMax, reveal) {
  const trail = sim.trail;
  if (trail.length < 3) return;
  const bloom = 1 + reveal * 1.45;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Build one smooth path for the meadow corridor (between snowline and beach)
  const buildPath = () => {
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < trail.length; i += 2) {
      const [wx, wy] = trail[i];
      if (wy < 430 || wy > SEA_Y - 35) continue;
      if (wy < yMin - 240 || wy > yMax + 240) continue;
      const sx = toX(wx);
      const sy = toY(wy);
      if (!started) { ctx.moveTo(sx, sy); started = true; }
      else ctx.lineTo(sx, sy);
    }
    return started;
  };

  if (buildPath()) {
    // Soft outer sage meadow wash
    ctx.strokeStyle = 'rgba(134, 176, 104, 0.48)';
    ctx.lineWidth = Math.max(16, 118 * bloom * sc);
    ctx.stroke();

    // Rich inner lush green riverbanks
    ctx.strokeStyle = 'rgba(104, 154, 84, 0.56)';
    ctx.lineWidth = Math.max(10, 74 * bloom * sc);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOxbow(ctx, ox, sx, sy, sc, slant, time) {
  const rx = ox.r * 1.25 * sc;
  const ry = ox.r * 0.96 * slant * sc;

  ctx.fillStyle = '#85ac6c';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2 * sc, rx * 1.3, ry * 1.3, 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(46, 54, 44, 0.28)';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 1.5 * sc, rx * 1.05, ry * 1.05, 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5eb6c2';
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c8f1f5';
  ctx.lineWidth = Math.max(0.8, 1.4 * sc);
  ctx.stroke();

  const count = ox.ducks || 2;
  for (let d = 0; d < count; d++) {
    const a = time * 0.45 + d * 2.2 + ox.x * 0.05;
    const dx = sx + Math.cos(a) * rx * 0.42;
    const dy = sy + Math.sin(a) * ry * 0.36;
    ctx.strokeStyle = 'rgba(225, 252, 255, 0.55)';
    ctx.lineWidth = Math.max(0.6, 1 * sc);
    ctx.beginPath();
    ctx.ellipse(dx, dy + 1.5 * sc, 5.5 * sc, 2.8 * sc, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff9ea';
    ctx.beginPath();
    ctx.ellipse(dx, dy, 4.2 * sc, 2.8 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx + 3 * sc, dy - 2.6 * sc, 2.2 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f08b32';
    ctx.beginPath();
    ctx.moveTo(dx + 4.8 * sc, dy - 2.8 * sc);
    ctx.lineTo(dx + 7.2 * sc, dy - 2.1 * sc);
    ctx.lineTo(dx + 4.8 * sc, dy - 1.4 * sc);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTrickles(ctx, trickles, toX, toY, sc, time, yMin, yMax) {
  for (let i = 0; i < trickles.length; i++) {
    const tr = trickles[i];
    if (tr.taken || tr.y < yMin - 120 || tr.y > yMax + 120) continue;
    const x0 = toX(tr.fromX);
    const y0 = toY(tr.y - 72);
    const x1 = toX(tr.x);
    const y1 = toY(tr.y);
    const mx = (x0 + x1) * 0.5 + Math.sin(i * 1.9) * 18 * sc;
    const my = (y0 + y1) * 0.5;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(mx, my, x1, y1);
    ctx.strokeStyle = 'rgba(84, 232, 255, 0.34)';
    ctx.lineWidth = Math.max(3, 12 * sc);
    ctx.stroke();

    ctx.strokeStyle = '#6af0ff';
    ctx.lineWidth = Math.max(1.8, 5 * sc);
    ctx.stroke();

    const pulse = 1 + Math.sin(time * 4 + i) * 0.16;
    ctx.fillStyle = 'rgba(130, 245, 255, 0.42)';
    ctx.beginPath();
    ctx.arc(x1, y1, 13 * pulse * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8ffff';
    ctx.beginPath();
    ctx.arc(x1, y1, 5.5 * pulse * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawLivingRiver(ctx, sim, toX, toY, sc, slant, time, reveal, yMin, yMax) {
  const trail = sim.trail;
  if (trail.length < 2) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < sim.pools.length; i++) {
    const p = sim.pools[i];
    if (p.y < yMin - 100 || p.y > yMax + 100) continue;
    const sx = toX(p.x);
    const sy = toY(p.y);
    ctx.fillStyle = 'rgba(82, 232, 255, 0.34)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, (p.r + 12) * sc, (p.r + 12) * slant * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38d8f5';
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.r * sc, p.r * slant * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b4fbff';
    ctx.beginPath();
    ctx.ellipse(sx - 3 * sc, sy - 2 * sc, p.r * 0.55 * sc, p.r * 0.42 * slant * sc, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (sim.pooling > 0.04) {
    const pr = (sim.width * 0.65 + sim.pooling * 42) * sc;
    const sx = toX(sim.poolX);
    const sy = toY(sim.poolY);
    ctx.fillStyle = 'rgba(92, 238, 255, 0.36)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, pr * 1.32, pr * 1.2 * slant, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4de2ff';
    ctx.beginPath();
    ctx.ellipse(sx, sy, pr, pr * 0.88 * slant, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ecffff';
    ctx.lineWidth = Math.max(1.2, 2.2 * sc);
    ctx.beginPath();
    ctx.ellipse(sx, sy, pr * (0.45 + (time * 0.9 % 0.55)), pr * 0.78 * slant * (0.45 + (time * 0.9 % 0.55)), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const stride = reveal > 0.35 ? 2 : 1;
  const passes = [
    { scaleW: 2.95, color: 'rgba(66, 224, 255, 0.25)' },
    { scaleW: 2.08, color: '#22c7ec' },
    { scaleW: 1.36, color: '#6beeff' },
    { scaleW: 0.54, color: '#e8ffff' },
  ];

  for (let p = 0; p < passes.length; p++) {
    const pass = passes[p];
    ctx.strokeStyle = pass.color;
    for (let i = stride; i < trail.length; i += stride) {
      const a = trail[i - stride];
      const b = trail[i];
      if (b[1] < yMin - 120 || a[1] > yMax + 120) continue;
      const hw = (a[2] + b[2]) * 0.5;
      const minPx = reveal > 0.4 ? (p === 0 ? 8.5 : p === 1 ? 5.2 : p === 2 ? 3.0 : 1.5) : 1.2;
      ctx.lineWidth = Math.max(minPx, hw * pass.scaleW * sc);
      ctx.beginPath();
      ctx.moveTo(toX(a[0]), toY(a[1]));
      ctx.lineTo(toX(b[0]), toY(b[1]));
      ctx.stroke();
    }
  }

  if (reveal < 0.7) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.setLineDash([12 * sc, 18 * sc]);
    ctx.lineWidth = Math.max(1.2, 2.4 * sc);
    ctx.beginPath();
    let started = false;
    const offset = Math.floor(time * 8) % 3;
    for (let i = offset; i < trail.length; i += 2) {
      const pt = trail[i];
      if (pt[1] < yMin - 80 || pt[1] > yMax + 80) continue;
      const wiggle = Math.sin(pt[1] * 0.045 - time * 5.2) * pt[2] * 0.25;
      const sx = toX(pt[0] + wiggle);
      const sy = toY(pt[1]);
      if (!started) { ctx.moveTo(sx, sy); started = true; }
      else ctx.lineTo(sx, sy);
    }
    if (started) ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawRock(ctx, rock, sx, sy, sc, slant, pooling, time) {
  const rx = rock.rx * sc;
  const ry = rock.ry * slant * sc;

  ctx.fillStyle = 'rgba(38, 32, 28, 0.28)';
  ctx.beginPath();
  ctx.ellipse(sx + 4 * sc, sy + 7 * sc, rx * 1.03, ry * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#625e5c';
  ctx.beginPath();
  ctx.moveTo(sx - rx, sy + ry * 0.15);
  ctx.lineTo(sx - rx * 0.68, sy - ry * 0.78);
  ctx.lineTo(sx + rx * 0.12, sy - ry * 1.05);
  ctx.lineTo(sx + rx * 0.82, sy - ry * 0.56);
  ctx.lineTo(sx + rx, sy + ry * 0.25);
  ctx.lineTo(sx + rx * 0.48, sy + ry * 0.88);
  ctx.lineTo(sx - rx * 0.55, sy + ry * 0.82);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#7e7975';
  ctx.beginPath();
  ctx.moveTo(sx - rx * 0.78, sy - ry * 0.05);
  ctx.lineTo(sx - rx * 0.56, sy - ry * 0.72);
  ctx.lineTo(sx + rx * 0.12, sy - ry * 0.96);
  ctx.lineTo(sx + rx * 0.68, sy - ry * 0.46);
  ctx.lineTo(sx + rx * 0.22, sy + ry * 0.12);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#aba6a0';
  ctx.lineWidth = Math.max(1, 1.5 * sc);
  ctx.stroke();

  if (pooling > 0.35) {
    const a = (pooling - 0.35) / 0.65;
    ctx.strokeStyle = `rgba(190, 252, 255, ${a * 0.9})`;
    ctx.lineWidth = Math.max(2, (3 + a * 4) * sc);
    ctx.beginPath();
    ctx.moveTo(sx - rx * 0.45, sy - ry * 0.55);
    ctx.quadraticCurveTo(sx, sy - ry * 0.85 + Math.sin(time * 9) * 2 * sc, sx + rx * 0.45, sy - ry * 0.45);
    ctx.stroke();
  }
}

function drawTrees(ctx, toX, toY, sc, yMin, yMax) {
  for (let i = 0; i < TREES.length; i++) {
    const t = TREES[i];
    if (t.y < yMin - 50 || t.y > yMax + 50) continue;
    const sx = toX(t.x);
    const sy = toY(t.y);
    const s = Math.max(3, t.size * sc);

    ctx.fillStyle = 'rgba(42, 36, 30, 0.16)';
    ctx.beginPath();
    ctx.ellipse(sx + s * 0.28, sy + s * 0.18, s * 0.62, s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    const col = t.tone > 0.5 ? '#6d8260' : '#5e7356';
    const hi = t.tone > 0.5 ? '#849a74' : '#738a68';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sx, sy - s * 1.45);
    ctx.lineTo(sx + s * 0.72, sy + s * 0.1);
    ctx.lineTo(sx - s * 0.72, sy + s * 0.1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.moveTo(sx, sy - s * 1.45);
    ctx.lineTo(sx, sy + s * 0.1);
    ctx.lineTo(sx - s * 0.72, sy + s * 0.1);
    ctx.closePath();
    ctx.fill();
  }
}

function drawField(ctx, field, toX, toY, sc, slant, time) {
  const sx = toX(field.x);
  const sy = toY(field.y);
  const w = field.rx * 1.9 * sc;
  const h = field.ry * 1.7 * slant * sc;
  const p = field.progress;

  ctx.save();
  ctx.fillStyle = 'rgba(42, 32, 22, 0.18)';
  roundRectPath(ctx, sx - w * 0.5 + 4 * sc, sy - h * 0.5 + 5 * sc, w, h, 14 * sc);
  ctx.fill();

  const soil = p > 0.5 ? '#7ca85d' : p > 0.1 ? '#9e9c62' : '#9c7c54';
  ctx.fillStyle = soil;
  roundRectPath(ctx, sx - w * 0.5, sy - h * 0.5, w, h, 14 * sc);
  ctx.fill();
  ctx.strokeStyle = '#d6c39c';
  ctx.lineWidth = Math.max(1, 2 * sc);
  ctx.stroke();

  const rows = 6;
  for (let r = 0; r < rows; r++) {
    const ry = sy - h * 0.36 + (h * 0.72 * r) / (rows - 1);
    ctx.beginPath();
    ctx.moveTo(sx - w * 0.42, ry);
    ctx.lineTo(sx + w * 0.42, ry);
    ctx.strokeStyle = p > 0.55 ? '#e6c85c' : '#6c5032';
    ctx.lineWidth = Math.max(1, (p > 0.55 ? 3.5 : 1.6) * sc);
    ctx.stroke();
    if (p > 0.55) {
      const sway = Math.sin(time * 3 + r) * 3 * sc;
      for (let c = -3; c <= 3; c++) {
        const wx = sx + c * (w * 0.11);
        ctx.beginPath();
        ctx.moveTo(wx, ry);
        ctx.lineTo(wx + sway, ry - 9 * sc * p);
        ctx.strokeStyle = '#f2d972';
        ctx.lineWidth = Math.max(1, 2 * sc);
        ctx.stroke();
      }
    }
  }

  const fx = sx - w * 0.48;
  const fy = sy - h * 0.3;
  ctx.fillStyle = '#4e6880';
  ctx.fillRect(fx - 3 * sc, fy - 8 * sc, 6 * sc, 9 * sc);
  ctx.fillStyle = '#f2cf7e';
  ctx.beginPath();
  ctx.ellipse(fx, fy - 11 * sc, 7 * sc, 2.5 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(fx, fy - 12 * sc, 3.6 * sc, Math.PI, 0);
  ctx.fill();

  drawLandmarkTag(ctx, sx, sy - h * 0.5 - 12 * sc, field.done ? 'FIELD BLOOMING' : 'DRY FIELD', field.done, sc);
  ctx.restore();
}

function drawMill(ctx, mill, toX, toY, sc, time) {
  const sx = toX(mill.x);
  const sy = toY(mill.y);

  ctx.save();
  ctx.fillStyle = 'rgba(42, 32, 26, 0.24)';
  ctx.beginPath();
  ctx.ellipse(sx + 6 * sc, sy + 14 * sc, 46 * sc, 24 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d9cfc0';
  ctx.fillRect(sx - 28 * sc, sy - 26 * sc, 56 * sc, 40 * sc);
  ctx.fillStyle = '#c4b8a6';
  ctx.fillRect(sx + 4 * sc, sy - 26 * sc, 24 * sc, 40 * sc);

  ctx.fillStyle = '#b95843';
  ctx.beginPath();
  ctx.moveTo(sx - 35 * sc, sy - 24 * sc);
  ctx.lineTo(sx, sy - 54 * sc);
  ctx.lineTo(sx + 35 * sc, sy - 24 * sc);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#df8d76';
  ctx.lineWidth = Math.max(1, 1.5 * sc);
  ctx.stroke();

  ctx.fillStyle = '#8b7e72';
  ctx.fillRect(sx + 12 * sc, sy - 52 * sc, 10 * sc, 18 * sc);
  if (mill.done) {
    for (let k = 0; k < 3; k++) {
      const puff = ((time * 0.7 + k * 0.33) % 1);
      ctx.fillStyle = `rgba(252, 248, 238, ${(1 - puff) * 0.75})`;
      ctx.beginPath();
      ctx.arc(sx + (17 + puff * 18) * sc, sy - (56 + puff * 28) * sc, (4 + puff * 7) * sc, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const wx = sx - 32 * sc;
  const wy = sy - 2 * sc;
  const wr = 20 * sc;
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(mill.wheelAngle || 0);
  ctx.strokeStyle = '#734b30';
  ctx.lineWidth = Math.max(1.5, 3.2 * sc);
  ctx.beginPath();
  ctx.arc(0, 0, wr, 0, Math.PI * 2);
  ctx.stroke();
  for (let s = 0; s < 8; s++) {
    const a = (s * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * wr * 1.12, Math.sin(a) * wr * 1.12);
    ctx.stroke();
  }
  ctx.restore();

  drawLandmarkTag(ctx, sx, sy - 64 * sc, mill.done ? 'MILL TURNING' : 'DRY MILL', mill.done, sc);
  ctx.restore();
}

function drawFrogBend(ctx, frogs, toX, toY, sc, slant, time) {
  const sx = toX(frogs.x);
  const sy = toY(frogs.y);
  const rx = frogs.rx * 0.85 * sc;
  const ry = frogs.ry * 0.75 * slant * sc;

  ctx.save();
  ctx.fillStyle = frogs.done ? '#6ca86a' : '#9ba176';
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, -0.2, 0, Math.PI * 2);
  ctx.fill();

  const spots = [[-0.45, -0.25], [0.15, -0.35], [-0.15, 0.25], [0.42, 0.15]];
  for (let i = 0; i < spots.length; i++) {
    const px = sx + spots[i][0] * rx;
    const py = sy + spots[i][1] * ry;
    ctx.fillStyle = frogs.done ? '#4d9954' : '#7a8a5e';
    ctx.beginPath();
    ctx.arc(px, py, 10 * sc, 0.25, Math.PI * 2 - 0.25);
    ctx.lineTo(px, py);
    ctx.closePath();
    ctx.fill();

    const hop = frogs.done ? Math.abs(Math.sin(time * 5 + i * 1.7)) * 12 * sc : 0;
    ctx.fillStyle = frogs.done ? '#63d15e' : '#6a8e58';
    ctx.beginPath();
    ctx.ellipse(px, py - 3 * sc - hop, 5.5 * sc, 4.2 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9df';
    ctx.beginPath();
    ctx.arc(px - 2 * sc, py - 6.5 * sc - hop, 1.8 * sc, 0, Math.PI * 2);
    ctx.arc(px + 2 * sc, py - 6.5 * sc - hop, 1.8 * sc, 0, Math.PI * 2);
    ctx.fill();
  }

  drawLandmarkTag(ctx, sx, sy - ry - 14 * sc, frogs.done ? 'FROGS SINGING' : 'FROG BEND', frogs.done, sc);
  ctx.restore();
}

function drawVillage(ctx, v, toX, toY, sc, time) {
  const cx = toX(v.x);
  const cy = toY(v.y);
  const roofs = ['#c46049', '#d19843', '#5a7285', '#b5564b', '#7b875e', '#c97e4a', '#6d627d'];
  const count = v.houses || 5;

  ctx.save();
  ctx.fillStyle = 'rgba(176, 160, 134, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * sc, 72 * sc, 44 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.4;
    const dist = (i === 0 ? 0 : 28 + (i % 2) * 18) * sc;
    const bob = v.flooded ? Math.sin(time * 4 + i) * 2.5 * sc : 0;
    const hx = cx + Math.cos(a) * dist;
    const hy = cy + Math.sin(a) * dist * 0.65 + bob;
    const hw = (15 + (i % 2) * 5) * sc;
    const hh = (12 + (i % 3) * 2) * sc;

    ctx.fillStyle = 'rgba(38, 30, 24, 0.24)';
    ctx.fillRect(hx - hw * 0.5 + 3 * sc, hy - hh * 0.4 + 4 * sc, hw, hh);
    ctx.fillStyle = '#efe5d1';
    ctx.fillRect(hx - hw * 0.5, hy - hh * 0.5, hw, hh);
    ctx.fillStyle = v.spared ? '#ffd978' : '#7b6c5c';
    ctx.fillRect(hx - 2.5 * sc, hy - 2 * sc, 5 * sc, 5 * sc);
    ctx.fillStyle = roofs[i % roofs.length];
    ctx.beginPath();
    ctx.moveTo(hx - hw * 0.65, hy - hh * 0.48);
    ctx.lineTo(hx, hy - hh * 1.15);
    ctx.lineTo(hx + hw * 0.65, hy - hh * 0.48);
    ctx.closePath();
    ctx.fill();
  }

  if (v.id === 'v2') {
    const lbl = v.flooded ? 'VILLAGE SPLASHED!' : v.spared ? 'VILLAGE SPARED' : v.name.toUpperCase();
    drawLandmarkTag(ctx, cx, cy - 48 * sc, lbl, v.spared, sc);
  }
  ctx.restore();
}

function drawBridge(ctx, br, sx, sy, sc, reveal, drawnPlaques) {
  const w = Math.max(46, br.width || 64) * sc;
  const h = 15 * sc;

  ctx.save();
  ctx.fillStyle = 'rgba(26, 36, 44, 0.34)';
  ctx.fillRect(sx - w * 0.5, sy + 5 * sc, w, h * 0.75);

  ctx.fillStyle = '#9c734c';
  ctx.beginPath();
  ctx.moveTo(sx - w * 0.55, sy + 4 * sc);
  ctx.quadraticCurveTo(sx, sy - 10 * sc, sx + w * 0.55, sy + 4 * sc);
  ctx.lineTo(sx + w * 0.55, sy - 4 * sc);
  ctx.quadraticCurveTo(sx, sy - 18 * sc, sx - w * 0.55, sy - 4 * sc);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e5cfa9';
  ctx.lineWidth = Math.max(1, 1.8 * sc);
  ctx.stroke();

  ctx.fillStyle = '#6c4d32';
  ctx.fillRect(sx - w * 0.52, sy - 10 * sc, 4 * sc, 14 * sc);
  ctx.fillRect(sx + w * 0.52 - 4 * sc, sy - 10 * sc, 4 * sc, 14 * sc);

  if (br.riverName && (sc > 0.32 || reveal > 0.5)) {
    const fontPx = Math.max(9, Math.round(10.5 * Math.max(sc, 0.75)));
    ctx.font = `700 ${fontPx}px Georgia, serif`;
    const tw = ctx.measureText(br.riverName).width + 14;
    const th = fontPx + 7;
    const py = sy - 22 * Math.max(sc, 0.7);
    const box = { x0: sx - tw * 0.5 - 4, x1: sx + tw * 0.5 + 4, y0: py - th * 0.5 - 3, y1: py + th * 0.5 + 3 };
    const collides = drawnPlaques.some((o) => !(box.x1 < o.x0 || box.x0 > o.x1 || box.y1 < o.y0 || box.y0 > o.y1));
    if (!collides) {
      drawnPlaques.push(box);
      ctx.fillStyle = br.crossed ? '#fff6da' : 'rgba(246, 238, 218, 0.94)';
      roundRectPath(ctx, sx - tw * 0.5, py - th * 0.5, tw, th, 5);
      ctx.fill();
      ctx.strokeStyle = br.crossed ? '#32bdd8' : '#8b6e4c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#3f3226';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(br.riverName, sx, py + 0.5);
    }
  }
  ctx.restore();
}

function drawSheep(ctx, sh, sx, sy, sc, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(42, 36, 28, 0.2)';
  ctx.beginPath();
  ctx.ellipse(sx + 2 * sc, sy + 7 * sc, 16 * sc, 8 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3f3936';
  ctx.fillRect(sx - 9 * sc, sy + 3 * sc, 3 * sc, 6 * sc);
  ctx.fillRect(sx + 5 * sc, sy + 3 * sc, 3 * sc, 6 * sc);

  const breath = 1 + Math.sin(time * 2.2 + sh.x) * 0.05;
  ctx.fillStyle = '#f8f4ea';
  const puffs = [[-8, 0, 8], [0, -4, 9.5], [8, 0, 8], [0, 3, 8.5]];
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(sx + px * sc, sy + py * sc, pr * breath * sc, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3f3936';
  ctx.beginPath();
  ctx.ellipse(sx - 12 * sc, sy - 1 * sc, 5.5 * sc, 4.2 * sc, -0.2, 0, Math.PI * 2);
  ctx.fill();

  if (sc > 0.35) {
    ctx.font = `700 ${Math.max(9, Math.round(11 * sc))}px sans-serif`;
    ctx.textAlign = 'center';
    if (sh.wakeTimer > 0) {
      ctx.fillStyle = '#c84b36';
      ctx.fillText(sh.nudged ? 'BAA!' : '!', sx - 12 * sc, sy - 14 * sc);
    } else {
      const floatZ = (time * 10) % 10;
      ctx.fillStyle = 'rgba(72, 66, 62, 0.72)';
      ctx.fillText('z', sx - 10 * sc, sy - (12 + floatZ) * sc);
    }
  }
  ctx.restore();
}

function drawWaterfallEffects(ctx, wf, toX, toY, sc, time) {
  const sx = toX(wf.x);
  const sy = toY(wf.y);
  ctx.save();
  if (wf.done && wf.mighty) {
    for (let i = 0; i < 6; i++) {
      const mx = sx + Math.sin(time * 2 + i * 1.4) * 58 * sc;
      const my = sy + 42 * sc + Math.cos(time * 1.6 + i) * 12 * sc;
      ctx.fillStyle = 'rgba(225, 252, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(mx, my, (24 + (i % 3) * 10) * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    const cols = ['rgba(255,115,105,0.48)', 'rgba(255,205,95,0.48)', 'rgba(115,225,145,0.48)', 'rgba(95,215,255,0.48)'];
    for (let c = 0; c < cols.length; c++) {
      ctx.strokeStyle = cols[c];
      ctx.lineWidth = Math.max(1.5, 3.8 * sc);
      ctx.beginPath();
      ctx.arc(sx, sy + 52 * sc, (78 - c * 5) * sc, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
  }
  drawLandmarkTag(ctx, sx, sy - 34 * sc, wf.done ? (wf.mighty ? 'MIGHTY FALLS!' : 'GENTLE FALLS') : 'WATERFALL CLIFF', wf.mighty, sc);
  ctx.restore();
}

function drawFlotsam(ctx, fl, toX, toY, sc, time, reveal, finished) {
  let wx = fl.fx;
  let wy = fl.fy;
  if (fl.state === 'sea' && finished) {
    const drift = reveal * 165;
    wy = SEA_Y + 62 + drift + Math.sin(time * 1.4 + fl.bobPhase) * 8;
    wx += Math.sin(time * 0.6 + fl.bobPhase) * 28 + (fl.kind === 'fisherman' ? reveal * 55 : 0);
  }
  const sx = toX(wx);
  const sy = toY(wy);
  const bob = (fl.state === 'floating' || fl.state === 'sea') ? Math.sin(time * 4.5 + fl.bobPhase) * 2.4 * sc : 0;
  const itemSc = sc * (fl.state === 'sea' && reveal > 0.35 ? lerp(1, 2.5, (reveal - 0.35) / 0.65) : 1);

  ctx.save();
  ctx.translate(sx, sy + bob);

  if (fl.state === 'floating' || fl.state === 'sea') {
    const peril = fl.state === 'floating' && Math.abs(fl.lat) > 0.68;
    ctx.strokeStyle = peril ? 'rgba(255, 224, 140, 0.9)' : 'rgba(235, 255, 255, 0.75)';
    ctx.lineWidth = Math.max(1, 2 * itemSc);
    ctx.beginPath();
    ctx.ellipse(0, 4 * itemSc, 18 * itemSc, 9 * itemSc, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.rotate(fl.rot * 0.35);

  if (fl.kind === 'boot') {
    ctx.fillStyle = '#6c4529';
    ctx.beginPath();
    ctx.moveTo(-6 * itemSc, -12 * itemSc);
    ctx.lineTo(4 * itemSc, -12 * itemSc);
    ctx.lineTo(5 * itemSc, 2 * itemSc);
    ctx.lineTo(13 * itemSc, 4 * itemSc);
    ctx.lineTo(12 * itemSc, 9 * itemSc);
    ctx.lineTo(-7 * itemSc, 9 * itemSc);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c89b6e';
    ctx.lineWidth = Math.max(1, 1.4 * itemSc);
    ctx.stroke();
  } else if (fl.kind === 'goose') {
    const flap = Math.sin(time * 18) * 6 * itemSc;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 2 * itemSc, 11 * itemSc, 6.5 * itemSc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4 * itemSc, 0);
    ctx.lineTo(-14 * itemSc, -10 * itemSc + flap);
    ctx.lineTo(2 * itemSc, -3 * itemSc);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4 * itemSc, 0);
    ctx.lineTo(14 * itemSc, -10 * itemSc - flap);
    ctx.lineTo(-2 * itemSc, -3 * itemSc);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, 4 * itemSc);
    ctx.beginPath();
    ctx.moveTo(6 * itemSc, 0);
    ctx.quadraticCurveTo(12 * itemSc, -8 * itemSc, 9 * itemSc, -13 * itemSc);
    ctx.stroke();
    ctx.fillStyle = '#f27424';
    ctx.beginPath();
    ctx.moveTo(11 * itemSc, -14 * itemSc);
    ctx.lineTo(18 * itemSc, -12 * itemSc);
    ctx.lineTo(11 * itemSc, -10 * itemSc);
    ctx.closePath();
    ctx.fill();
    if (fl.state === 'floating' && Math.sin(time * 3.5) > 0.65) {
      ctx.font = `800 ${Math.max(8, Math.round(10 * itemSc))}px sans-serif`;
      ctx.fillStyle = '#fff5d6';
      ctx.textAlign = 'center';
      ctx.fillText('HONK!', 0, -21 * itemSc);
    }
  } else if (fl.kind === 'fisherman') {
    ctx.fillStyle = '#8b5732';
    ctx.beginPath();
    ctx.moveTo(-18 * itemSc, 0);
    ctx.quadraticCurveTo(0, 12 * itemSc, 18 * itemSc, 0);
    ctx.lineTo(14 * itemSc, -5 * itemSc);
    ctx.lineTo(-14 * itemSc, -5 * itemSc);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d4a373';
    ctx.lineWidth = Math.max(1, 1.5 * itemSc);
    ctx.stroke();
    ctx.fillStyle = '#385e72';
    ctx.fillRect(-4 * itemSc, -14 * itemSc, 8 * itemSc, 10 * itemSc);
    ctx.fillStyle = '#f5d276';
    ctx.beginPath();
    ctx.ellipse(0, -16 * itemSc, 8.5 * itemSc, 2.8 * itemSc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -17 * itemSc, 4.2 * itemSc, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#5c4128';
    ctx.lineWidth = Math.max(1, 1.8 * itemSc);
    ctx.beginPath();
    ctx.moveTo(4 * itemSc, -11 * itemSc);
    ctx.quadraticCurveTo(18 * itemSc, -26 * itemSc, 26 * itemSc, -18 * itemSc);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.lineWidth = Math.max(0.7, 1 * itemSc);
    ctx.beginPath();
    ctx.moveTo(26 * itemSc, -18 * itemSc);
    ctx.lineTo(28 * itemSc, 6 * itemSc);
    ctx.stroke();
    ctx.fillStyle = '#e64c3c';
    ctx.beginPath();
    ctx.arc(28 * itemSc, 6 * itemSc, 2.4 * itemSc, 0, Math.PI * 2);
    ctx.fill();
  } else if (fl.kind === 'piano') {
    ctx.fillStyle = '#3f2822';
    ctx.fillRect(-15 * itemSc, -16 * itemSc, 30 * itemSc, 22 * itemSc);
    ctx.strokeStyle = '#734b3e';
    ctx.lineWidth = Math.max(1, 1.4 * itemSc);
    ctx.strokeRect(-15 * itemSc, -16 * itemSc, 30 * itemSc, 22 * itemSc);
    ctx.fillStyle = '#fbf7ec';
    ctx.fillRect(-13 * itemSc, -4 * itemSc, 26 * itemSc, 5.5 * itemSc);
    ctx.fillStyle = '#221816';
    for (let k = -10; k <= 10; k += 4) {
      ctx.fillRect(k * itemSc, -4 * itemSc, 2 * itemSc, 3.2 * itemSc);
    }
  } else if (fl.kind === 'barn') {
    ctx.fillStyle = '#b43a34';
    ctx.fillRect(-20 * itemSc, -14 * itemSc, 40 * itemSc, 24 * itemSc);
    ctx.fillStyle = '#7d2825';
    ctx.beginPath();
    ctx.moveTo(-24 * itemSc, -13 * itemSc);
    ctx.lineTo(-14 * itemSc, -26 * itemSc);
    ctx.lineTo(0, -32 * itemSc);
    ctx.lineTo(14 * itemSc, -26 * itemSc);
    ctx.lineTo(24 * itemSc, -13 * itemSc);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#faf5ea';
    ctx.lineWidth = Math.max(1.2, 2 * itemSc);
    ctx.strokeRect(-9 * itemSc, -4 * itemSc, 18 * itemSc, 14 * itemSc);
    ctx.beginPath();
    ctx.moveTo(-9 * itemSc, -4 * itemSc);
    ctx.lineTo(9 * itemSc, 10 * itemSc);
    ctx.moveTo(9 * itemSc, -4 * itemSc);
    ctx.lineTo(-9 * itemSc, 10 * itemSc);
    ctx.stroke();
    if (fl.state === 'waiting') {
      drawLandmarkTag(ctx, 0, -40 * itemSc, 'RED BARN', false, itemSc);
    }
  }

  ctx.restore();
}

function drawRiverHead(ctx, sim, toX, toY, sc, time) {
  const sx = toX(sim.x);
  const sy = toY(sim.y);

  ctx.save();
  if (!sim.started) {
    ctx.translate(sx, sy);
    ctx.rotate(time * 0.45);
    ctx.fillStyle = 'rgba(110, 238, 255, 0.38)';
    ctx.beginPath();
    ctx.arc(0, 0, 26 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.8, 2.8 * sc);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const c = Math.cos(a), s = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(c * 16 * sc, s * 16 * sc);
      ctx.moveTo(c * 10 * sc, s * 10 * sc);
      ctx.lineTo((c * 14 - s * 4) * sc, (s * 14 + c * 4) * sc);
      ctx.moveTo(c * 10 * sc, s * 10 * sc);
      ctx.lineTo((c * 14 + s * 4) * sc, (s * 14 - c * 4) * sc);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const r = Math.max(7, sim.width * 0.55) * sc;
  ctx.fillStyle = 'rgba(108, 240, 255, 0.34)';
  ctx.beginPath();
  ctx.arc(sx, sy, r * 1.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8ffff';
  ctx.beginPath();
  ctx.arc(sx, sy, r * 0.62, 0, Math.PI * 2);
  ctx.fill();

  if (Math.abs(sim.lean) > 0.06) {
    ctx.strokeStyle = 'rgba(235, 255, 255, 0.72)';
    ctx.lineWidth = Math.max(1.5, 2.6 * sc);
    ctx.beginPath();
    const ang = Math.PI * 0.5 - sim.lean * 0.85;
    ctx.arc(sx, sy, r * 1.45 + 6 * sc, ang - 0.32, ang + 0.32);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, particles, toX, toY, sc) {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.life <= 0) continue;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.beginPath();
    ctx.arc(toX(p.x), toY(p.y), Math.max(1.2, p.r * sc), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawLandmarkTag(ctx, x, y, text, done, sc) {
  if (sc < 0.34) return;
  const fontPx = Math.max(9, Math.round(10.5 * Math.min(sc, 1.1)));
  ctx.font = `700 ${fontPx}px sans-serif`;
  const tw = ctx.measureText(text).width + 14;
  const th = fontPx + 8;
  ctx.fillStyle = done ? 'rgba(65, 134, 88, 0.92)' : 'rgba(66, 54, 44, 0.78)';
  roundRectPath(ctx, x - tw * 0.5, y - th * 0.5, tw, th, 6);
  ctx.fill();
  ctx.fillStyle = '#faf5e8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
}

function drawHud(ctx, sim, valley, viewW, viewH, toast, time) {
  const compact = viewW < 560;
  const pad = compact ? 10 : 16;

  // Top-left parchment progress pill (pure vector icons, zero emoji dependency)
  const pillW = compact ? Math.min(238, viewW - 118) : 284;
  const pillH = compact ? 54 : 62;
  ctx.fillStyle = 'rgba(247, 241, 228, 0.92)';
  roundRectPath(ctx, pad, pad, pillW, pillH, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(130, 110, 86, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#382f27';
  ctx.font = `700 ${compact ? 12 : 13.5}px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(stageLabel(sim.volume), pad + 12, pad + 9);

  const carried = sim.flotsam.filter((f) => f.state === 'floating' || f.state === 'sea').length;
  const lit = (sim.landmarks.field.done ? 1 : 0)
    + (sim.landmarks.mill.done ? 1 : 0)
    + (sim.landmarks.frogs.done ? 1 : 0)
    + (sim.landmarks.waterfall.mighty ? 1 : 0);

  // Crisp tiny vector landmark & flotsam counters
  const rx = pad + pillW - 12;
  const ry = pad + 15;
  ctx.font = `700 ${compact ? 10.5 : 11.5}px sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#5a4e42';
  ctx.fillText(`${carried}`, rx, ry);
  // Tiny boat icon next to carried count
  ctx.fillStyle = '#8b5732';
  ctx.beginPath();
  ctx.moveTo(rx - 22, ry - 1);
  ctx.quadraticCurveTo(rx - 16, ry + 5, rx - 10, ry - 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#5a4e42';
  ctx.fillText(`${lit}`, rx - 32, ry);
  // Tiny green sprout/diamond icon next to landmarks count
  ctx.fillStyle = '#4f9c60';
  ctx.beginPath();
  ctx.arc(rx - 46, ry, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Journey progress track: Peak -> Sea
  const barX = pad + 12;
  const barY = pad + (compact ? 34 : 38);
  const barW = pillW - 24;
  const pct = clamp(sim.y / SEA_Y, 0, 1);
  ctx.fillStyle = 'rgba(155, 138, 114, 0.35)';
  roundRectPath(ctx, barX, barY, barW, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#29c9eb';
  roundRectPath(ctx, barX, barY, Math.max(8, barW * pct), 8, 4);
  ctx.fill();

  if (!sim.started) {
    const bw = Math.min(350, viewW - 36);
    const bh = 68;
    const bx = (viewW - bw) * 0.5;
    const by = viewH - bh - (compact ? 34 : 44);
    const pulse = 0.88 + Math.sin(time * 2.5) * 0.12;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(42, 36, 32, 0.86)';
    roundRectPath(ctx, bx, by, bw, bh, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(124, 240, 255, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#fbf7ec';
    ctx.font = `700 ${compact ? 14 : 16}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Drag left or right to melt & steer', viewW * 0.5, by + 25);
    ctx.fillStyle = '#a8eef8';
    ctx.font = `600 ${compact ? 11 : 12}px sans-serif`;
    const runTxt = valley?.runs ? `Shared valley · ${valley.runs} rivers carved before you` : 'A snowflake on the peak · the sea is far below';
    ctx.fillText(runTxt, viewW * 0.5, by + 48);
    ctx.restore();
  }

  if (toast && toast.alpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = toast.alpha;
    ctx.font = `700 ${compact ? 12.5 : 14}px Georgia, serif`;
    const tw = Math.min(viewW - 40, ctx.measureText(toast.text).width + 30);
    const th = 34;
    const tx = (viewW - tw) * 0.5;
    const ty = compact ? pad + 64 : pad + 14;
    ctx.fillStyle = 'rgba(38, 33, 30, 0.86)';
    roundRectPath(ctx, tx, ty, tw, th, 17);
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 236, 255, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#f8f5ea';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(toast.text, viewW * 0.5, ty + th * 0.5 + 0.5);
    ctx.restore();
  }
}
