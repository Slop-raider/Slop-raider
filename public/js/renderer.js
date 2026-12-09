// High-contrast 60fps 2D Canvas Cyber-Foundry renderer
export class ArenaRenderer {
  constructor(canvas, vfx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.vfx = vfx;
    this.dpr = 1;
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.camX = 1000;
    this.camY = 650;
    this.trails = new Map(); // playerId -> [{x,y,a}]

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  }

  screenToWorld(sx, sy) {
    return {
      x: sx - this.width / 2 + this.camX,
      y: sy - this.height / 2 + this.camY,
    };
  }

  updateCamera(targetX, targetY, mouseX, mouseY, arenaW, arenaH, dt) {
    const lookX = (mouseX - this.width / 2) * 0.14;
    const lookY = (mouseY - this.height / 2) * 0.14;
    const desiredX = targetX + lookX;
    const desiredY = targetY + lookY;

    const smooth = 1 - Math.exp(-9 * dt);
    this.camX += (desiredX - this.camX) * smooth;
    this.camY += (desiredY - this.camY) * smooth;

    const pad = 110;
    if (arenaW > this.width - pad * 2) {
      this.camX = Math.max(this.width / 2 - pad, Math.min(arenaW - this.width / 2 + pad, this.camX));
    } else {
      this.camX = arenaW / 2;
    }
    if (arenaH > this.height - pad * 2) {
      this.camY = Math.max(this.height / 2 - pad, Math.min(arenaH - this.height / 2 + pad, this.camY));
    } else {
      this.camY = arenaH / 2;
    }
  }

  render(state, config, myId, time, dt) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Outer void backdrop
    ctx.fillStyle = '#06080f';
    ctx.fillRect(0, 0, this.width, this.height);

    const shakeX = this.vfx.shake > 0.1 ? (Math.random() - 0.5) * this.vfx.shake : 0;
    const shakeY = this.vfx.shake > 0.1 ? (Math.random() - 0.5) * this.vfx.shake : 0;

    ctx.save();
    ctx.translate(
      Math.round(this.width / 2 - this.camX + shakeX),
      Math.round(this.height / 2 - this.camY + shakeY)
    );

    const arenaW = config.arenaW || 2000;
    const arenaH = config.arenaH || 1300;
    const pillars = config.pillars || [];

    this.drawArenaFloor(ctx, arenaW, arenaH, time);
    this.vfx.renderDecals(ctx);

    if (state) {
      this.drawHazards(ctx, state.hazards || [], time);
      this.drawDrops(ctx, state.drops || [], time);
      this.drawPillars(ctx, pillars, time);
      this.drawEnemies(ctx, state.enemies || [], time);
      if (state.boss) this.drawBoss(ctx, state.boss, time);
      this.drawPlayers(ctx, state.players || [], myId, time, dt);
      this.drawBullets(ctx, state.bullets || [], time);
      this.drawEnemyBullets(ctx, state.eBullets || [], time);
    } else {
      this.drawPillars(ctx, pillars, time);
    }

    this.vfx.renderEffects(ctx);
    ctx.restore();

    // Subtle vignette for arcade focus
    const grad = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      Math.min(this.width, this.height) * 0.36,
      this.width / 2,
      this.height / 2,
      Math.max(this.width, this.height) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(3,5,12,0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    if (state && this.width > 560) {
      this.drawMinimap(ctx, state, config, myId);
    }

    ctx.restore();
  }

  drawArenaFloor(ctx, w, h, time) {
    // Foundry floor base
    const floorGrad = ctx.createRadialGradient(w / 2, h / 2, 120, w / 2, h / 2, w * 0.65);
    floorGrad.addColorStop(0, '#111828');
    floorGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle grid lines
    const tile = 80;
    ctx.strokeStyle = 'rgba(56, 248, 255, 0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = tile; x < w; x += tile) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = tile; y < h; y += tile) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Center reactor emblem on floor
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = 'rgba(56, 248, 255, 0.11)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 155, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([14, 14]);
    ctx.rotate(time * 0.12);
    ctx.beginPath();
    ctx.arc(0, 0, 195, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Glowing arena containment walls
    ctx.save();
    ctx.strokeStyle = '#38f8ff';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#38f8ff';
    ctx.shadowBlur = 16;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.restore();

    // Inner hazard border trim
    ctx.strokeStyle = 'rgba(124, 255, 107, 0.18)';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, w - 36, h - 36);
  }

  drawPillars(ctx, pillars, time) {
    for (const pil of pillars) {
      // Base shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.arc(pil.x + 5, pil.y + 8, pil.r + 3, 0, Math.PI * 2);
      ctx.fill();

      // Metallic industrial cylinder
      const grad = ctx.createRadialGradient(pil.x - 10, pil.y - 10, 6, pil.x, pil.y, pil.r);
      grad.addColorStop(0, '#273652');
      grad.addColorStop(1, '#121a2a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.r, 0, Math.PI * 2);
      ctx.fill();

      // Neon perimeter ring
      ctx.strokeStyle = 'rgba(56, 248, 255, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.r - 2, 0, Math.PI * 2);
      ctx.stroke();

      // Pulsing acid reactor core
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.4 + pil.x);
      ctx.fillStyle = `rgba(124, 255, 107, ${0.25 + pulse * 0.35})`;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7cff6b';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  drawHazards(ctx, hazards, time) {
    for (const h of hazards) {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.fillStyle = 'rgba(255, 59, 120, 0.14)';
      ctx.beginPath();
      ctx.arc(0, 0, h.r, 0, Math.PI * 2);
      ctx.fill();

      // Expanding fill indicator showing exact detonation moment
      ctx.fillStyle = 'rgba(255, 59, 120, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, h.r * Math.min(1, h.p), 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = h.c || '#ff4d79';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.rotate(time * 2.2);
      ctx.beginPath();
      ctx.arc(0, 0, h.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawDrops(ctx, drops, time) {
    for (const d of drops) {
      const bob = Math.sin(time * 5 + d.x * 0.05) * 3;
      ctx.save();
      ctx.translate(d.x, d.y + bob);
      if (d.k === 'xp') {
        ctx.rotate(time * 2.4 + d.x);
        ctx.fillStyle = '#38f8ff';
        ctx.shadowColor = '#38f8ff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(6.5, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(-6.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e6ffff';
        ctx.beginPath();
        ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Medkit
        ctx.fillStyle = 'rgba(107, 255, 149, 0.2)';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#6bff95';
        ctx.shadowColor = '#6bff95';
        ctx.shadowBlur = 12;
        ctx.fillRect(-3.5, -9, 7, 18);
        ctx.fillRect(-9, -3.5, 18, 7);
      }
      ctx.restore();
    }
  }

  drawEnemies(ctx, enemies, time) {
    for (const e of enemies) {
      // Glitch stalker blink line telegraph
      if (e.bt) {
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 245, 212, 0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.bx, e.by);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(e.bx, e.by, e.r * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(e.x, e.y);

      const fill = e.f ? '#ffffff' : e.c;
      ctx.shadowColor = e.c;
      ctx.shadowBlur = e.f ? 18 : 10;

      if (e.t === 'blob' || e.t === 'miniblob') {
        const wobX = 1 + Math.sin(time * 7 + e.id) * 0.1;
        const wobY = 1 - Math.sin(time * 7 + e.id) * 0.1;
        ctx.scale(wobX, wobY);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(0, 0, e.r, 0, Math.PI * 2);
        ctx.fill();

        // Inner slime shine & cute-angry eyes
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.arc(-e.r * 0.32, -e.r * 0.3, e.r * 0.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#09150a';
        ctx.beginPath();
        ctx.arc(-e.r * 0.28, -1, e.r * 0.14, 0, Math.PI * 2);
        ctx.arc(e.r * 0.28, -1, e.r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.t === 'wisp') {
        ctx.rotate(time * 6 + e.id);
        ctx.fillStyle = fill;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * e.r * 1.25, Math.sin(a) * e.r * 1.25);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * e.r * 0.45, Math.sin(a + Math.PI / 4) * e.r * 0.45);
        }
        ctx.closePath();
        ctx.fill();
      } else if (e.t === 'spitter') {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(0, 0, e.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = e.ac;
        ctx.lineWidth = 4;
        ctx.stroke();
        const pulse = 0.35 + 0.2 * Math.sin(time * 8 + e.id);
        ctx.fillStyle = '#ff006e';
        ctx.beginPath();
        ctx.arc(0, 0, e.r * pulse, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.t === 'brute') {
        ctx.rotate(Math.sin(time * 2 + e.id) * 0.12);
        ctx.fillStyle = fill;
        this.polygonPath(ctx, 8, e.r);
        ctx.fill();
        ctx.strokeStyle = e.ac;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(-10, -4, 7, 5);
        ctx.fillRect(3, -4, 7, 5);
      } else if (e.t === 'stalker') {
        ctx.rotate(Math.PI / 4 + Math.sin(time * 12 + e.id) * 0.08);
        ctx.fillStyle = fill;
        ctx.fillRect(-e.r * 0.85, -e.r * 0.85, e.r * 1.7, e.r * 1.7);
        ctx.strokeStyle = e.ac;
        ctx.lineWidth = 3;
        ctx.strokeRect(-e.r * 0.5, -e.r * 0.5, e.r, e.r);
      } else if (e.t === 'turret') {
        ctx.rotate(time * 1.4 + e.id);
        ctx.fillStyle = '#1b1426';
        this.polygonPath(ctx, 6, e.r);
        ctx.fill();
        ctx.strokeStyle = fill;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = e.ac;
        ctx.beginPath();
        ctx.arc(0, 0, e.r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Mini HP bar for damaged tougher enemies
      if (e.hp < e.mhp && e.mhp >= 55) {
        const bw = e.r * 2;
        const bx = e.x - bw / 2;
        const by = e.y - e.r - 12;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(bx, by, bw, 5);
        ctx.fillStyle = e.c;
        ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.mhp), 5);
      }
    }
  }

  drawBoss(ctx, b, time) {
    ctx.save();
    ctx.translate(b.x, b.y);

    // Menacing pulsing aura
    const auraR = b.r + 22 + Math.sin(time * 6) * 8;
    const aura = ctx.createRadialGradient(0, 0, b.r * 0.4, 0, 0, auraR);
    aura.addColorStop(0, 'rgba(255,255,255,0.12)');
    aura.addColorStop(0.6, b.stage === 3 ? 'rgba(255, 224, 102, 0.32)' : 'rgba(255, 59, 154, 0.22)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Rotating armored orbital petals
    ctx.save();
    ctx.rotate(b.angle);
    const petals = 6 + b.stage;
    for (let i = 0; i < petals; i++) {
      const a = (i * Math.PI * 2) / petals;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = b.f ? '#ffffff' : b.accent;
      ctx.shadowColor = b.accent;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(b.r - 8, -11);
      ctx.lineTo(b.r + 16, 0);
      ctx.lineTo(b.r - 8, 11);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Main boss body
    ctx.save();
    ctx.rotate(-b.angle * 0.6);
    ctx.fillStyle = b.f ? '#ffffff' : b.color;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 24;
    this.polygonPath(ctx, 10, b.r);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = b.core;
    ctx.stroke();
    ctx.restore();

    // Inner cyber-eye / exposed core
    const corePulse = 0.42 + Math.sin(time * (b.stage === 3 ? 14 : 6)) * 0.08;
    ctx.fillStyle = b.stage === 3 ? '#ffe066' : b.core;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, b.r * corePulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#090a12';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, b.r * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawPlayers(ctx, players, myId, time, dt) {
    const activeIds = new Set();
    for (const p of players) {
      activeIds.add(p.id);

      // Dash trail storage
      if (!this.trails.has(p.id)) this.trails.set(p.id, []);
      const tr = this.trails.get(p.id);
      if (p.dashing) {
        tr.push({ x: p.x, y: p.y, a: 0.7 });
      }
      for (let i = tr.length - 1; i >= 0; i--) {
        tr[i].a -= dt * 3.8;
        if (tr[i].a <= 0) tr.splice(i, 1);
      }

      // Render dash afterimages
      for (const ghost of tr) {
        ctx.save();
        ctx.globalAlpha = ghost.a * 0.55;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(ghost.x, ghost.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Downed revive ring
      if (p.downed) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.strokeStyle = 'rgba(255, 94, 126, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#6bff95';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.revive);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 94, 126, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '800 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd166';
        ctx.fillText('REBOOTING...', 0, -28);
        ctx.fillStyle = '#fff';
        ctx.fillText(p.name, 0, 34);
        ctx.restore();
        continue;
      }

      // Orbital drones
      if (p.drones > 0) {
        for (let i = 0; i < p.drones; i++) {
          const ang = p.droneAngle + (i * Math.PI * 2) / p.drones;
          const dx = p.x + Math.cos(ang) * 44;
          const dy = p.y + Math.sin(ang) * 44;
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(ang + time * 4);
          ctx.fillStyle = '#38f8ff';
          ctx.shadowColor = '#38f8ff';
          ctx.shadowBlur = 10;
          this.polygonPath(ctx, 3, 7);
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.save();
      ctx.translate(p.x, p.y);

      // Overdrive golden aura
      if (p.overdrive > 0) {
        ctx.save();
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ffe066';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(0, 0, 26 + Math.sin(time * 16) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Spawn / i-frame shield bubble
      if (p.shield) {
        ctx.strokeStyle = 'rgba(56, 248, 255, 0.75)';
        ctx.fillStyle = 'rgba(56, 248, 255, 0.14)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Rotate toward aim
      ctx.save();
      ctx.rotate(p.aim);

      // Weapon barrel silhouette
      ctx.fillStyle = '#dce8ff';
      if (p.weapon === 'scatter') {
        ctx.fillRect(10, -6.5, 16, 13);
      } else if (p.weapon === 'railgun') {
        ctx.fillStyle = '#c77dff';
        ctx.fillRect(10, -3.5, 25, 7);
      } else if (p.weapon === 'saw') {
        ctx.fillStyle = '#7cff6b';
        ctx.beginPath();
        ctx.arc(20, 0, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(10, -3.5, 18, 7);
      }

      // Raider exo-suit body
      ctx.fillStyle = p.hitFlash ? '#ffffff' : p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.id === myId ? 16 : 10;
      ctx.beginPath();
      ctx.arc(0, 0, 16.5, 0, Math.PI * 2);
      ctx.fill();

      // Visor
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#07111e';
      ctx.beginPath();
      ctx.arc(5.5, 0, 7.5, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8, -2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Callsign & mini HP bar above player
      ctx.textAlign = 'center';
      ctx.font = p.id === myId ? '800 11px Inter, sans-serif' : '700 11px Inter, sans-serif';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillText(p.name, 1, -27);
      ctx.fillStyle = p.id === myId ? '#ffffff' : '#cfe3ff';
      ctx.fillText(p.name, 0, -28);

      const bw = 36;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(-bw / 2, -22, bw, 4);
      ctx.fillStyle = p.hp / p.maxHp < 0.3 ? '#ff4d6d' : '#5ef28e';
      ctx.fillRect(-bw / 2, -22, bw * Math.max(0, p.hp / p.maxHp), 4);

      ctx.restore();
    }

    for (const id of this.trails.keys()) {
      if (!activeIds.has(id)) this.trails.delete(id);
    }
  }

  drawBullets(ctx, bullets, time) {
    ctx.save();
    for (const b of bullets) {
      ctx.shadowColor = b.c;
      ctx.shadowBlur = 10;
      ctx.fillStyle = b.c;

      if (b.w === 'saw') {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(time * 20);
        this.polygonPath(ctx, 6, b.r + 1.5);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (b.w === 'railgun') {
        const ang = Math.atan2(b.vy, b.vx);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.fillRect(-20, -3.5, 28, 7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-14, -1.5, 20, 3);
        ctx.restore();
      } else {
        const ang = Math.atan2(b.vy, b.vx);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, b.r * 1.7, b.r * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.r * 0.4, 0, b.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  drawEnemyBullets(ctx, eBullets, time) {
    ctx.save();
    for (const b of eBullets) {
      ctx.fillStyle = b.c || '#ff595e';
      ctx.shadowColor = b.c || '#ff595e';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + Math.sin(time * 12) * 0.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff5f5';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawMinimap(ctx, state, config, myId) {
    const mapW = 166;
    const mapH = Math.round(mapW * ((config.arenaH || 1300) / (config.arenaW || 2000)));
    const mx = this.width - mapW - 14;
    const my = this.height - mapH - 14;
    const sx = mapW / (config.arenaW || 2000);
    const sy = mapH / (config.arenaH || 1300);

    ctx.save();
    ctx.translate(mx, my);
    ctx.fillStyle = 'rgba(8, 12, 22, 0.78)';
    ctx.strokeStyle = 'rgba(56, 248, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(0, 0, mapW, mapH, 8);
    ctx.fill();
    ctx.stroke();

    // Pillars
    ctx.fillStyle = 'rgba(142, 163, 190, 0.35)';
    for (const pil of config.pillars || []) {
      ctx.beginPath();
      ctx.arc(pil.x * sx, pil.y * sy, Math.max(2, pil.r * sx), 0, Math.PI * 2);
      ctx.fill();
    }

    // Enemies
    ctx.fillStyle = '#ff5e7e';
    for (const e of state.enemies || []) {
      ctx.fillRect(e.x * sx - 1.5, e.y * sy - 1.5, 3, 3);
    }

    // Boss
    if (state.boss) {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(state.boss.x * sx, state.boss.y * sy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Players
    for (const p of state.players || []) {
      ctx.fillStyle = p.id === myId ? '#ffffff' : p.color;
      ctx.beginPath();
      ctx.arc(p.x * sx, p.y * sy, p.id === myId ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  polygonPath(ctx, sides, radius) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
}
