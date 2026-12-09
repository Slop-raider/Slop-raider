// Lightweight, crisp client-side VFX: particles, shockwaves, lightning arcs, decals & damage numbers
export class VFXSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.arcs = [];
    this.splats = [];
    this.texts = [];
    this.shake = 0;
  }

  addShake(amount) {
    this.shake = Math.min(22, this.shake + amount);
  }

  burst(x, y, color, count = 12, speedMin = 60, speedMax = 260, sizeMin = 2, sizeMax = 5.5, life = 0.45) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 420) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: sizeMin + Math.random() * (sizeMax - sizeMin),
        color,
        life: life * (0.65 + Math.random() * 0.5),
        maxLife: life,
      });
    }
  }

  muzzle(x, y, angle, color) {
    for (let i = 0; i < 4; i++) {
      const a = angle + (Math.random() - 0.5) * 0.55;
      const spd = 120 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 2.5,
        color,
        life: 0.14,
        maxLife: 0.14,
      });
    }
  }

  ring(x, y, maxR, color, duration = 0.35, width = 4) {
    this.rings.push({ x, y, r: 8, maxR, color, life: duration, maxLife: duration, width });
  }

  arc(x1, y1, x2, y2, color = '#a78bfa') {
    const pts = [{ x: x1, y: y1 }];
    const steps = 5;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 26,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.arcs.push({ pts, color, life: 0.22, maxLife: 0.22 });
  }

  splat(x, y, r, color) {
    if (this.splats.length > 75) this.splats.shift();
    const blobs = [];
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * r * 0.9;
      blobs.push({
        ox: Math.cos(a) * d,
        oy: Math.sin(a) * d,
        r: r * (0.28 + Math.random() * 0.45),
      });
    }
    this.splats.push({ x, y, color, blobs, life: 14, maxLife: 14 });
  }

  damageText(x, y, text, color = '#ffffff', big = false) {
    if (this.texts.length > 60) this.texts.shift();
    this.texts.push({
      x: x + (Math.random() - 0.5) * 16,
      y: y - 10,
      vy: big ? -75 : -54,
      text: String(text),
      color,
      big,
      life: big ? 0.85 : 0.62,
      maxLife: big ? 0.85 : 0.62,
    });
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 36);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      r.r = r.maxR * (1 - Math.pow(1 - prog, 2.2));
    }

    for (let i = this.arcs.length - 1; i >= 0; i--) {
      this.arcs[i].life -= dt;
      if (this.arcs[i].life <= 0) this.arcs.splice(i, 1);
    }

    for (let i = this.splats.length - 1; i >= 0; i--) {
      this.splats[i].life -= dt;
      if (this.splats[i].life <= 0) this.splats.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.95;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  renderDecals(ctx) {
    for (const s of this.splats) {
      const alpha = Math.min(0.28, (s.life / s.maxLife) * 0.34);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      for (const b of s.blobs) {
        ctx.beginPath();
        ctx.arc(s.x + b.ox, s.y + b.oy, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  renderEffects(ctx) {
    // Shockwave rings
    for (const r of this.rings) {
      const a = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * a + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Lightning arcs
    for (const arc of this.arcs) {
      const a = Math.max(0, arc.life / arc.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 3;
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      arc.pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Additive-style glowing particles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + a * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Floating damage numbers
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      const a = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.globalAlpha = a;
      ctx.font = t.big ? '900 18px Inter, system-ui, sans-serif' : '800 13px Inter, system-ui, sans-serif';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(6, 8, 16, 0.9)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}
