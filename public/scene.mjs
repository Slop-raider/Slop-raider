// Full-screen Canvas 2D world renderer:
// - Altitude-reactive sky (meadow -> birds -> clouds -> swerving airplane -> stars -> THE MOON!)
// - Crooked neighboring skyline of other towers racing for the record
// - Living elastic tower sway, crane, aim sightline, 3-second breath-hold ring, confetti & FX
// - Strollable grassy Field of Brass Plaques!

import { getItemSpec } from './items.mjs';
import { PEDESTAL_H, PEDESTAL_W } from './physics.mjs';
import { drawBrassPlaque, drawCrane, drawItem } from './art.mjs';

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  const a = hexToRgb(c1), b = hexToRgb(c2);
  const r = Math.round(a[0] + (b[0] - a[0]) * k);
  const g = Math.round(a[1] + (b[1] - a[1]) * k);
  const bl = Math.round(a[2] + (b[2] - a[2]) * k);
  return `rgb(${r},${g},${bl})`;
}

// Altitude sky palette stops (in metres!)
const SKY_STOPS = [
  { h: 0, top: '#6ec0f5', bot: '#d9f2ff' },     // Sunlit Meadow
  { h: 16, top: '#479ee6', bot: '#b2e1ff' },    // Birds Zone
  { h: 35, top: '#2b70c9', bot: '#8bc3f7' },    // Clouds Zone
  { h: 60, top: '#163573', bot: '#3c6db8' },    // Stratosphere / Airplane
  { h: 86, top: '#091430', bot: '#1b2e63' },    // Stars & Twilight
  { h: 112, top: '#040714', bot: '#0c1633' },   // THE MOON!
];

export function skyColorsAt(altitudeM) {
  const h = Math.max(0, altitudeM);
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    const a = SKY_STOPS[i], b = SKY_STOPS[i + 1];
    if (h <= b.h) {
      const t = (h - a.h) / (b.h - a.h);
      return { top: lerpColor(a.top, b.top, t), bot: lerpColor(a.bot, b.bot, t) };
    }
  }
  const last = SKY_STOPS[SKY_STOPS.length - 1];
  return { top: last.top, bot: last.bot };
}

export function altitudeZoneLabel(h) {
  if (h >= 100) return 'THE MOON';
  if (h >= 70) return 'STARLIGHT';
  if (h >= 45) return 'AIRPLANE ZONE';
  if (h >= 22) return 'THE CLOUDS';
  if (h >= 10) return 'BIRD HEIGHT';
  return 'THE MEADOW';
}

export class SceneRenderer {
  constructor() {
    this.camX = 0;
    this.camY = 4.2;
    this.ppm = 44; // pixels per metre
    this.time = 0;

    // Ambient living world entities
    this.birds = [];
    this.clouds = Array.from({ length: 14 }, (_, i) => ({
      x: -22 + (i * 7.3) % 44,
      y: 20 + (i * 5.7) % 48,
      scale: 0.7 + (i % 4) * 0.32,
      speed: 0.45 + (i % 3) * 0.25,
      front: i % 5 === 0,
    }));
    this.stars = Array.from({ length: 90 }, (_, i) => ({
      u: ((i * 73.13) % 100) / 100,
      v: ((i * 41.71) % 100) / 100,
      size: 1 + (i % 3) * 0.85,
      phase: i * 1.37,
    }));
    this.plane = { active: false, x: -24, y: 50, dir: 1, swerve: 0, cooldown: 3 };
    this.particles = [];
    this.banners = []; // floating in-world gift/event callouts

    // Field of Plaques stroll camera offset (in pixels)
    this.strollX = 0;
    this.strollTargetX = 0;
  }

  addBanner(text, color = '#fff7d6', worldY = null) {
    this.banners.push({
      text,
      color,
      worldY: worldY ?? this.camY + 2.2,
      life: 2.3,
      maxLife: 2.3,
    });
  }

  spawnConfetti(wx, wy, count = 28) {
    const colors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#b46be8', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 6.5;
      this.particles.push({
        kind: 'confetti',
        x: wx,
        y: wy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp + 3.2,
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 10,
        size: 0.14 + Math.random() * 0.10,
        color: colors[i % colors.length],
        life: 1.4 + Math.random() * 0.8,
        maxLife: 2.2,
      });
    }
  }

  spawnDust(wx, wy, count = 8) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust',
        x: wx + (Math.random() - 0.5) * 0.8,
        y: wy,
        vx: (Math.random() - 0.5) * 3.0,
        vy: 0.4 + Math.random() * 1.4,
        size: 0.18 + Math.random() * 0.22,
        color: '#f2eadc',
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
      });
    }
  }

  spawnGiftPop(wx, wy, kind) {
    const color = kind === 'glue' ? '#f5c23b' : kind === 'plank' ? '#d99652' : '#d6f2ff';
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      this.particles.push({
        kind: 'dust',
        x: wx,
        y: wy,
        vx: Math.cos(ang) * (1.8 + Math.random() * 3),
        vy: Math.sin(ang) * (1.8 + Math.random() * 3),
        size: 0.15 + Math.random() * 0.14,
        color,
        life: 0.65,
        maxLife: 0.65,
      });
    }
  }

  updateAmbient(dt, state, onAmbientSound) {
    this.time += dt;

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') {
        p.vy -= 9.5 * dt;
        p.rot += p.vr * dt;
      } else {
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }

    // Update banners
    for (let i = this.banners.length - 1; i >= 0; i--) {
      this.banners[i].life -= dt;
      this.banners[i].worldY += 0.45 * dt;
      if (this.banners[i].life <= 0) this.banners.splice(i, 1);
    }

    // Update clouds
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > 26) c.x = -26;
    }

    // Update Birds (appear once tower > 9m or camera > 8m, and perch on protruding items!)
    const wantsBirds = state.height >= 8.5 || this.camY >= 10;
    if (wantsBirds && this.birds.length < 4 && Math.random() < dt * 0.7) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      const perchCandidates = state.bodies.filter((b) => b.y > 7.5 && b.y < 36);
      const target = perchCandidates.length && Math.random() < 0.65
        ? perchCandidates[Math.floor(Math.random() * perchCandidates.length)]
        : null;
      this.birds.push({
        x: -dir * 16,
        y: target ? target.y + 4 : 11 + Math.random() * 14,
        dir,
        speed: 4.0 + Math.random() * 2.0,
        perchId: target ? target.id : null,
        perchSide: Math.random() < 0.5 ? -0.65 : 0.65,
        perched: false,
        perchTime: 0,
        flap: Math.random() * 6,
        color: ['#e85d5d', '#4fa3e8', '#f5b938', '#f7f9fc'][Math.floor(Math.random() * 4)],
      });
    }

    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i];
      b.flap += dt * (b.perched ? 2 : 14);
      const host = b.perchId ? state.bodies.find((o) => o.id === b.perchId) : null;
      const startled = state.phase === 'collapse' || state.phase === 'drop' || state.stress > 0.78;

      if (b.perched) {
        b.perchTime += dt;
        if (!host || startled || b.perchTime > 7) {
          b.perched = false;
          b.perchId = null;
          b.dir = b.x >= 0 ? 1 : -1;
          if (startled) onAmbientSound?.('bird');
        } else {
          const spec = getItemSpec(host.type);
          b.x = host.x + b.perchSide * (spec.w * 0.36);
          b.y = host.y + spec.maxY + 0.14;
        }
      } else if (host && !startled) {
        const spec = getItemSpec(host.type);
        const tx = host.x + b.perchSide * (spec.w * 0.36);
        const ty = host.y + spec.maxY + 0.14;
        const dx = tx - b.x;
        const dy = ty - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.25) {
          b.perched = true;
          b.perchTime = 0;
          onAmbientSound?.('bird');
        } else {
          b.dir = dx >= 0 ? 1 : -1;
          b.x += (dx / dist) * b.speed * dt;
          b.y += (dy / dist) * b.speed * dt;
        }
      } else {
        b.x += b.dir * b.speed * dt;
        b.y += Math.sin(this.time * 3 + i) * 0.8 * dt;
        if (Math.abs(b.x) > 22) this.birds.splice(i, 1);
      }
    }

    // Update Swerving Airplane (once tower >= 42m!)
    const plane = this.plane;
    if (state.height >= 42) {
      if (!plane.active) {
        plane.cooldown -= dt;
        if (plane.cooldown <= 0) {
          plane.active = true;
          plane.dir = Math.random() < 0.5 ? 1 : -1;
          plane.x = -plane.dir * 22;
          plane.baseY = Math.min(76, Math.max(44, state.topY - 2.5));
          plane.y = plane.baseY;
          plane.swerve = 0;
          onAmbientSound?.('plane');
        }
      } else {
        plane.x += plane.dir * 9.5 * dt;
        // Swerve dramatically up and over the tower when approaching x = state.topX!
        const dist = Math.abs(plane.x - state.topX);
        const wantSwerve = dist < 7.5 ? Math.cos((dist / 7.5) * Math.PI * 0.5) * 5.2 : 0;
        plane.swerve += (wantSwerve - plane.swerve) * Math.min(1, dt * 5.5);
        plane.y = (plane.baseY ?? plane.y) + plane.swerve;
        if (Math.abs(plane.x) > 25) {
          plane.active = false;
          plane.cooldown = 9 + Math.random() * 8;
        }
      }
    } else {
      plane.active = false;
    }
  }

  worldToScreen(wx, wy, width, height) {
    return {
      x: width * 0.5 + (wx - this.camX) * this.ppm,
      y: height * 0.68 - (wy - this.camY) * this.ppm,
    };
  }

  screenToWorldX(sx, width) {
    return this.camX + (sx - width * 0.5) / this.ppm;
  }

  render(ctx, width, height, state, {
    strollMode = false,
    plaques = [],
    skyline = null,
    highlightBodyId = null,
    peekWorldY = null,
    dt = 1 / 60,
    onAmbientSound = null,
  } = {}) {
    this.updateAmbient(dt, state, onAmbientSound);

    if (strollMode) {
      this.renderPlaqueField(ctx, width, height, plaques, dt);
      return;
    }

    // Responsive zoom & smooth camera framing
    const isNarrow = width < 560;
    const basePpm = isNarrow
      ? Math.max(24, Math.min(44, width / 11.2))
      : Math.max(30, Math.min(54, Math.min(width / 15, height / 13.5)));

    let targetPpm = basePpm;
    let targetCamX = state.topX || 0;
    let targetCamY = Math.max(3.6, (state.topY || PEDESTAL_H) + 1.8);

    if (peekWorldY !== null) {
      targetCamY = Math.max(2.5, peekWorldY);
    } else if (state.phase === 'collapse') {
      // Zoom out slightly so everybody sees the glorious slow-motion collapse!
      targetPpm = basePpm * 0.78;
      targetCamY = Math.max(3.5, (state.topY || 6) * 0.68);
    } else if (state.phase === 'plaque') {
      targetCamY = 2.6;
      targetCamX = 0;
    } else if (state.phase === 'drop' && state.drop) {
      targetCamY = Math.max(3.6, (state.topY + state.drop.y) * 0.5 + 0.6);
    }

    this.ppm += (targetPpm - this.ppm) * Math.min(1, dt * 4.5);
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 4.0);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 4.2);

    // 1. Altitude Sky Gradient
    const sky = skyColorsAt(this.camY);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, sky.top);
    skyGrad.addColorStop(1, sky.bot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Stars & THE MOON at high altitudes!
    if (this.camY > 56) {
      const starAlpha = Math.min(1, (this.camY - 56) / 26);
      ctx.save();
      for (const s of this.stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(this.time * 2.5 + s.phase);
        ctx.globalAlpha = starAlpha * twinkle;
        ctx.fillStyle = '#fffbe6';
        ctx.beginPath();
        ctx.ellipse(s.u * width, s.v * height * 0.85, s.size, s.size, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.camY > 82) {
      this.drawMoon(ctx, width, height);
    }

    // 3. Background Clouds (22m+)
    this.drawClouds(ctx, width, height, false);

    // 4. Swerving Airplane (45m+)
    if (this.plane.active) {
      this.drawAirplane(ctx, width, height);
    }

    // 5. Distant Hills & Crooked Neighboring Skyline
    this.drawMeadowAndSkyline(ctx, width, height, skyline, state.towerId, plaques);

    // 6. Golden Record Height Line in the Sky!
    if (state.recordHeight > 0) {
      this.drawRecordLine(ctx, width, height, state.recordHeight);
    }

    // 7. Foundation Pedestal
    this.drawPedestal(ctx, width, height);

    // 8. Standing Tower Bodies (with subtle living elastic sway!)
    const lookTarget = this.getLookTarget(state);
    const swayAmp = state.phase === 'collapse'
      ? 0
      : Math.min(0.45, (state.stress || 0) * 0.24 + (state.phase === 'hold' ? 0.08 : 0.02));
    const swayFreq = state.phase === 'hold' ? 5.2 : 1.9;
    const swayBase = Math.sin(this.time * swayFreq) * swayAmp;

    const sorted = [...state.bodies].sort((a, b) => a.y - b.y);
    const totalCount = sorted.length;

    for (let i = 0; i < totalCount; i++) {
      const b = sorted[i];
      const heightFrac = Math.max(0, (b.y - PEDESTAL_H) / Math.max(8, state.topY));
      const visualSwayX = swayBase * heightFrac * heightFrac * 1.4;
      const p = this.worldToScreen(b.x + visualSwayX, b.y, width, height);
      if (p.y < -this.ppm * 4 || p.y > height + this.ppm * 4) continue;
      const thingsAbove = Math.max(0, totalCount - 1 - i);
      drawItem(ctx, b, {
        ppm: this.ppm,
        sx: p.x,
        sy: p.y,
        lookAtWorld: lookTarget,
        stress: state.stress,
        thingsAbove,
        panicking: state.phase === 'collapse' || (state.phase === 'hold' && state.stress > 0.85),
        highlight: highlightBodyId !== null && b.id === highlightBodyId,
        showName: true,
        time: this.time,
      });
    }

    // 9. Active Dropping/Settling Body
    if (state.drop) {
      const p = this.worldToScreen(state.drop.x, state.drop.y, width, height);
      drawItem(ctx, state.drop, {
        ppm: this.ppm,
        sx: p.x,
        sy: p.y,
        lookAtWorld: { x: state.topX, y: state.topY },
        stress: state.stress,
        thingsAbove: 0,
        panicking: state.drop.missed || state.phase === 'collapse',
        showName: state.phase === 'hold',
        time: this.time,
      });
    }

    // 10. Crane & Hanging Item during AIM phase
    if (state.phase === 'aim' && state.turn) {
      const tr = state.turn;
      const piv = this.worldToScreen(tr.trolleyX, tr.pivotY, width, height);
      const hang = this.worldToScreen(tr.hangX, tr.hangY, width, height);
      const topScreen = this.worldToScreen(tr.hangX, state.topY, width, height);

      // Subtle vertical drop sightline
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(hang.x, hang.y + this.ppm * 0.4);
      ctx.lineTo(hang.x, Math.min(height - 16, topScreen.y));
      ctx.stroke();
      ctx.setLineDash([]);
      // Soft landing target reticle
      ctx.fillStyle = 'rgba(255, 232, 117, 0.45)';
      ctx.beginPath();
      ctx.ellipse(hang.x, Math.min(height - 20, topScreen.y), this.ppm * 0.45, this.ppm * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawCrane(ctx, {
        pivotSx: piv.x,
        pivotSy: Math.max(22, piv.y),
        hangSx: hang.x,
        hangSy: hang.y,
        swingA: tr.swingA,
        openClaw: false,
        ppm: this.ppm,
        width,
        gustTimer: tr.gustTimer,
        gustDir: tr.gustDir,
        time: this.time,
      });

      drawItem(ctx, {
        type: tr.itemType,
        x: tr.hangX,
        y: tr.hangY,
        a: tr.angle + tr.swingA * 0.45,
        glued: tr.glued,
        planked: tr.planked,
        ownerName: tr.builderName,
        isBot: tr.isBot,
      }, {
        ppm: this.ppm,
        sx: hang.x,
        sy: hang.y,
        lookAtWorld: { x: state.topX, y: state.topY },
        stress: 0,
        showName: false,
        isHanging: true,
        time: this.time,
      });
    } else if (state.phase === 'drop' && state.turn) {
      // Show opened crane claw right after release
      const tr = state.turn;
      const piv = this.worldToScreen(tr.trolleyX, tr.pivotY, width, height);
      const hang = this.worldToScreen(tr.hangX, tr.hangY, width, height);
      drawCrane(ctx, {
        pivotSx: piv.x,
        pivotSy: Math.max(22, piv.y),
        hangSx: hang.x,
        hangSy: hang.y,
        swingA: tr.swingA * 0.4,
        openClaw: true,
        ppm: this.ppm,
        width,
        time: this.time,
      });
    }

    // 11. Perching & Flying Birds + Foreground Cloud Wisps
    this.drawBirds(ctx, width, height);
    this.drawClouds(ctx, width, height, true);

    // 12. Particles & Floating Banners
    this.drawParticles(ctx, width, height);
    this.drawBanners(ctx, width, height);

    // 13. Breath-Hold 3-Second Countdown Ring!
    if (state.phase === 'hold') {
      this.drawHoldCountdown(ctx, width, height, state.timer, state.stress);
    }

    // 14. Slow-Motion Collapse Vignette + Fresh Brass Plaque Reveal
    if (state.phase === 'collapse') {
      this.drawSlowMoBanner(ctx, width, height);
    } else if (state.phase === 'plaque' && state.lastPlaque) {
      const pw = Math.min(width - 40, 340);
      const ph = 136;
      drawBrassPlaque(ctx, state.lastPlaque, {
        x: width * 0.5,
        y: height * 0.54,
        w: pw,
        h: ph,
        detailed: true,
      });
    }
  }

  getLookTarget(state) {
    if (state.drop) return { x: state.drop.x, y: state.drop.y };
    if (state.phase === 'aim' && state.turn) return { x: state.turn.hangX, y: state.turn.hangY };
    return { x: state.topX, y: state.topY + 4 };
  }

  drawMoon(ctx, width, height) {
    const alpha = Math.min(1, (this.camY - 82) / 22);
    const mx = width * 0.78;
    const my = height * 0.24;
    const mr = Math.min(width, height) * 0.14;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Soft moon halo
    const halo = ctx.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 2.2);
    halo.addColorStop(0, 'rgba(255, 248, 214, 0.35)');
    halo.addColorStop(1, 'rgba(255, 248, 214, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(mx, my, mr * 2.2, mr * 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Moon disc
    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.ellipse(mx, my, mr, mr, 0, 0, Math.PI * 2);
    ctx.fill();
    // Craters
    ctx.fillStyle = '#e8d79b';
    for (const [cx, cy, cr] of [[-0.3, -0.2, 0.22], [0.28, 0.18, 0.28], [-0.12, 0.36, 0.15], [0.22, -0.34, 0.12]]) {
      ctx.beginPath();
      ctx.ellipse(mx + cx * mr, my + cy * mr, cr * mr, cr * mr * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawClouds(ctx, width, height, foreground) {
    ctx.save();
    for (const c of this.clouds) {
      if (Boolean(c.front) !== foreground) continue;
      const p = this.worldToScreen(c.x, c.y, width, height);
      if (p.y < -160 || p.y > height + 160) continue;
      const r = this.ppm * 1.15 * c.scale;
      ctx.globalAlpha = foreground ? 0.30 : 0.78;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * 1.5, r * 0.56, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x - r * 0.65, p.y + r * 0.08, r * 0.85, r * 0.45, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x + r * 0.7, p.y + r * 0.1, r * 0.9, r * 0.46, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x + r * 0.1, p.y - r * 0.24, r * 0.75, r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawBirds(ctx, width, height) {
    ctx.save();
    for (const b of this.birds) {
      const p = this.worldToScreen(b.x, b.y, width, height);
      if (p.y < -60 || p.y > height + 60) continue;
      const s = Math.max(8, this.ppm * 0.26);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(b.dir, 1);
      // Body
      ctx.fillStyle = b.color;
      ctx.strokeStyle = '#231f20';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, s, s * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Wing
      const wingY = b.perched ? 0 : Math.sin(b.flap) * s * 0.9;
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, 0);
      ctx.quadraticCurveTo(-s * 0.5, -s * 0.9 + wingY, -s * 1.1, -s * 0.2 + wingY);
      ctx.stroke();
      // Beak & eye
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.moveTo(s * 0.9, -s * 0.1);
      ctx.lineTo(s * 1.45, s * 0.05);
      ctx.lineTo(s * 0.9, s * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.ellipse(s * 0.45, -s * 0.18, s * 0.16, s * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawAirplane(ctx, width, height) {
    const pl = this.plane;
    const p = this.worldToScreen(pl.x, pl.y, width, height);
    if (p.y < -120 || p.y > height + 120) return;
    ctx.save();
    // Contrail
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(p.x - pl.dir * 24, p.y);
    ctx.lineTo(p.x - pl.dir * 210, p.y + pl.swerve * 6);
    ctx.stroke();

    ctx.translate(p.x, p.y);
    const pitch = -pl.dir * Math.min(0.35, pl.swerve * 0.08);
    ctx.rotate(pitch);
    ctx.scale(pl.dir, 1);

    // Fuselage
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#231f20';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tail fin
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(-26, -6);
    ctx.lineTo(-42, -26);
    ctx.lineTo(-16, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Wing
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(-6, 4);
    ctx.lineTo(-22, 22);
    ctx.lineTo(8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cockpit window
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(24, -3, 8, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawMeadowAndSkyline(ctx, width, height, skyline, myTowerId, plaques) {
    const groundY = this.worldToScreen(0, 0, width, height).y;

    // Crooked Neighboring Skyline Towers (visible even from high up in atmospheric perspective!)
    if (skyline && Array.isArray(skyline.towers) && skyline.towers.length > 1) {
      const others = skyline.towers.filter((t) => t.id !== myTowerId);
      others.forEach((other, idx) => {
        const side = idx % 2 === 0 ? -1 : 1;
        const slot = Math.floor(idx / 2);
        const wx = side * (6.6 + slot * 4.2);
        const base = this.worldToScreen(wx, 0, width, height);
        const top = this.worldToScreen(wx + (other.leanDir || 0) * Math.min(2.2, other.height * 0.06), PEDESTAL_H + other.height, width, height);
        const towerW = Math.max(18, this.ppm * 1.45);

        ctx.save();
        ctx.globalAlpha = 0.26;
        ctx.fillStyle = '#26446b';
        ctx.beginPath();
        ctx.moveTo(base.x - towerW * 0.58, base.y);
        ctx.lineTo(base.x + towerW * 0.58, base.y);
        ctx.lineTo(top.x + towerW * 0.40, top.y);
        ctx.lineTo(top.x - towerW * 0.40, top.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1b314f';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Tiny crooked label above neighbor tower
        ctx.globalAlpha = 0.76;
        ctx.fillStyle = '#1e3552';
        ctx.font = '800 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${other.name} · ${other.height.toFixed(1)}m`, top.x, Math.max(54, top.y - 10));
        ctx.restore();
      });
    }

    if (groundY > height + 180) return;

    // Rolling distant green hills
    ctx.save();
    ctx.fillStyle = '#74c365';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, groundY - 34);
    ctx.quadraticCurveTo(width * 0.25, groundY - 90, width * 0.55, groundY - 30);
    ctx.quadraticCurveTo(width * 0.82, groundY + 12, width, groundY - 56);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Foreground meadow grass
    const grassGrad = ctx.createLinearGradient(0, groundY, 0, Math.max(groundY + 120, height));
    grassGrad.addColorStop(0, '#58b34d');
    grassGrad.addColorStop(1, '#2f7d32');
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, groundY, width, Math.max(220, height - groundY + 100));

    // Crisp meadow horizon rim
    ctx.strokeStyle = '#3c8a36';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(width, groundY);
    ctx.stroke();

    // Mini Brass Plaques visible in the meadow left & right of the pedestal!
    const visiblePlaques = plaques.slice(0, 6);
    visiblePlaques.forEach((p, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const rank = Math.floor(idx / 2);
      const px = this.worldToScreen(side * (5.2 + rank * 2.6), 0, width, height).x;
      drawBrassPlaque(ctx, p, { x: px, y: groundY - 8, w: 38, h: 24, detailed: false });
    });

    ctx.restore();
  }

  drawPedestal(ctx, width, height) {
    const tl = this.worldToScreen(-PEDESTAL_W / 2, PEDESTAL_H, width, height);
    const br = this.worldToScreen(PEDESTAL_W / 2, 0, width, height);
    if (tl.y > height + 40) return;
    const w = br.x - tl.x;
    const h = br.y - tl.y;

    ctx.save();
    ctx.fillStyle = '#c4bab0';
    ctx.strokeStyle = '#231f20';
    ctx.lineWidth = 2.5;
    ctx.fillRect(tl.x, tl.y, w, h);
    ctx.strokeRect(tl.x, tl.y, w, h);
    // Stone top cap
    ctx.fillStyle = '#e0d8ce';
    ctx.fillRect(tl.x - 6, tl.y, w + 12, Math.max(6, h * 0.28));
    ctx.strokeRect(tl.x - 6, tl.y, w + 12, Math.max(6, h * 0.28));
    ctx.restore();
  }

  drawRecordLine(ctx, width, height, recordHeight) {
    const p = this.worldToScreen(0, PEDESTAL_H + recordHeight, width, height);
    if (p.y < 10 || p.y > height - 10) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 215, 64, 0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(0, p.y);
    ctx.lineTo(width, p.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Golden flag badge on right edge
    const label = `RECORD ${recordHeight.toFixed(1)}m`;
    ctx.font = '800 11px system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 18;
    ctx.fillStyle = '#f5be2e';
    ctx.strokeStyle = '#5c3f05';
    ctx.lineWidth = 1.5;
    ctx.fillRect(width - tw - 12, p.y - 11, tw, 22);
    ctx.strokeRect(width - tw - 12, p.y - 11, tw, 22);
    ctx.fillStyle = '#2e1e02';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, width - tw / 2 - 12, p.y);
    ctx.restore();
  }

  drawHoldCountdown(ctx, width, height, timer, stress) {
    const cx = width * 0.5;
    const cy = Math.min(height * 0.24, 152);
    const r = 34;
    const frac = Math.max(0, Math.min(1, timer / 3.0));
    const num = Math.max(1, Math.ceil(timer));
    const pulse = 1 + Math.sin(this.time * 16) * (0.04 + Math.min(0.08, stress * 0.08));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);

    ctx.fillStyle = 'rgba(20, 24, 34, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, 0, r + 8, r + 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Countdown arc
    ctx.strokeStyle = stress > 0.78 ? '#ff595e' : '#ffdf4d';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 0, -2);

    ctx.font = '800 9px system-ui, sans-serif';
    ctx.fillStyle = '#ffe58f';
    ctx.fillText('HOLD!', 0, 19);
    ctx.restore();
  }

  drawSlowMoBanner(ctx, width, height) {
    ctx.save();
    // Subtle dramatic vignette
    const vg = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.3, width / 2, height / 2, Math.max(width, height) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(30, 8, 8, 0.48)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#ffdf4d';
    ctx.strokeStyle = '#231f20';
    ctx.lineWidth = 5;
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('TIMBER!!', width * 0.5, 118);
    ctx.fillText('TIMBER!!', width * 0.5, 118);
    ctx.restore();
  }

  drawParticles(ctx, width, height) {
    ctx.save();
    for (const p of this.particles) {
      const s = this.worldToScreen(p.x, p.y, width, height);
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(p.rot);
        const sz = p.size * this.ppm;
        ctx.fillRect(-sz / 2, -sz * 0.3, sz, sz * 0.6);
        ctx.restore();
      } else {
        const rad = p.size * this.ppm;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, rad, rad, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawBanners(ctx, width, height) {
    ctx.save();
    for (const b of this.banners) {
      const p = this.worldToScreen(this.camX, b.worldY, width, height);
      ctx.globalAlpha = Math.min(1, b.life * 1.4);
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#231f20';
      ctx.lineWidth = 4;
      ctx.strokeText(b.text, width * 0.5, Math.max(90, Math.min(height - 130, p.y)));
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, width * 0.5, Math.max(90, Math.min(height - 130, p.y)));
    }
    ctx.restore();
  }

  // Dedicated strollable grassy Field of Brass Plaques!
  renderPlaqueField(ctx, width, height, plaques, dt) {
    this.strollX += (this.strollTargetX - this.strollX) * Math.min(1, dt * 8);

    // Warm golden afternoon sky
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#72c2f5');
    sky.addColorStop(0.55, '#dff3ff');
    sky.addColorStop(0.56, '#62b853');
    sky.addColorStop(1, '#2b6e2f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const horizonY = height * 0.55;
    // Soft sunlit hills
    ctx.fillStyle = '#7acc68';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= width + 60; x += 60) {
      const wy = horizonY - 26 - Math.sin((x + this.strollX * 0.25) * 0.008) * 24;
      ctx.lineTo(x, wy);
    }
    ctx.lineTo(width, horizonY + 40);
    ctx.lineTo(0, horizonY + 40);
    ctx.closePath();
    ctx.fill();

    // Title
    ctx.fillStyle = '#1f361e';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE FIELD OF PLAQUES', width * 0.5, 86);
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = '#2d4f2b';
    ctx.fillText(
      plaques.length
        ? 'Drag left or right to stroll through fallen towers'
        : 'No tower has toppled yet — the meadow awaits its first brass plaque.',
      width * 0.5,
      110
    );

    // Render brass plaques planted along the meadow!
    const spacing = Math.min(340, Math.max(270, width * 0.68));
    const pw = Math.min(290, spacing - 34);
    const ph = 128;

    plaques.forEach((p, idx) => {
      const x = width * 0.5 + idx * spacing - this.strollX;
      if (x < -pw || x > width + pw) return;
      const y = horizonY + 58 + (idx % 2) * 14;
      drawBrassPlaque(ctx, p, { x, y, w: pw, h: ph, detailed: true });

      // Tiny date & tower caption beneath stake
      ctx.fillStyle = '#e7f7df';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${p.towerName || 'Tower #1'} · #${plaques.length - idx}`, x, y + ph * 0.94);
    });
  }
}
