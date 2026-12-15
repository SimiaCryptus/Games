/**
 * Visual effects manager: particles, shockwave rings, floating style callouts,
 * and reduced-motion-safe micro screen shake.
 */

export class EffectsManager {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.callouts = [];
    this.shake = 0;
    this.reducedMotion = false;
  }

  setReducedMotion(val) {
    this.reducedMotion = Boolean(val);
    if (this.reducedMotion) this.shake = 0;
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.callouts.length = 0;
    this.shake = 0;
  }

  addShake(amount) {
    if (this.reducedMotion) return;
    this.shake = Math.min(10, this.shake + amount);
  }

  spawnRing(x, y, maxRadius, colorKey = 'accent', duration = 0.42) {
    this.rings.push({ x, y, maxRadius, colorKey, age: 0, duration });
  }

  spawnBurst(x, y, count = 12, colorKey = 'accent', speed = 170) {
    const n = this.reducedMotion ? Math.min(4, count) : count;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + (i % 3) * 0.14;
      const spd = speed * (0.45 + ((i * 29) % 10) / 14);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + (i % 3) * 1.2,
        colorKey,
        age: 0,
        duration: 0.35 + (i % 4) * 0.08,
      });
    }
  }

  spawnCallout(text, x, y, colorKey = 'text', scale = 1.0) {
    this.callouts.push({
      text,
      x: Math.max(90, Math.min(910, x)),
      y: Math.max(60, Math.min(590, y)),
      colorKey,
      scale,
      age: 0,
      duration: 1.05,
    });
  }

  ingestEvents(events) {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === 'bumper') {
        this.spawnRing(ev.x, ev.y, ev.bumper.radius * 2.4, ev.bumper.colorKey || 'gravity', 0.32);
        this.spawnBurst(ev.x, ev.y, 10, ev.bumper.colorKey || 'gravity', 180);
        this.addShake(2.2);
      } else if (ev.type === 'ballHit' && ev.impact > 120) {
        this.spawnBurst(ev.x, ev.y, 6, 'ball', 110);
      } else if (ev.type === 'novaBlast') {
        this.spawnRing(ev.x, ev.y, ev.radius, 'warning', 0.55);
        this.spawnBurst(ev.x, ev.y, 24, 'warning', 280);
        this.addShake(6.5);
      } else if (ev.type === 'prismWave') {
        this.spawnRing(ev.x, ev.y, 175, 'portal', 0.52);
        this.spawnBurst(ev.x, ev.y, 16, 'portal', 210);
      } else if (ev.type === 'strike') {
        this.spawnRing(ev.x, ev.y, 140, 'success', 0.6);
        this.spawnBurst(ev.x, ev.y, 22, 'success', 240);
        this.addShake(4.5);
      } else if (ev.type === 'multiball') {
        this.spawnRing(ev.x, ev.y, 220, 'portal', 0.65);
        this.spawnBurst(ev.x, ev.y, 26, 'accent', 260);
        this.addShake(5);
      } else if (ev.type === 'pocket') {
        this.spawnRing(ev.x, ev.y, 44, ev.ball.kind === 'cue' ? 'danger' : 'success', 0.38);
        this.spawnBurst(ev.x, ev.y, 10, ev.ball.colorKey || 'accent', 130);
      } else if (ev.type === 'cupCapture' || ev.type === 'holeComplete') {
        this.spawnRing(ev.x, ev.y, 160, 'success', 0.7);
        this.spawnBurst(ev.x, ev.y, 28, 'success', 250);
      } else if (ev.type === 'cupLipout') {
        this.spawnRing(ev.x, ev.y, 38, 'warning', 0.28);
      } else if (ev.type === 'scratch') {
        this.spawnCallout(ev.label, ev.x, ev.y - 16, 'danger', 1.15);
        this.addShake(4);
      } else if (ev.type === 'score' && !ev.silentCallout) {
        const txt = ev.label ? `${ev.label} +${ev.points}` : `+${ev.points}`;
        this.spawnCallout(txt, ev.x, ev.y - 12, ev.accent || 'text', ev.points >= 250 ? 1.2 : 0.95);
      }
    }
  }

  update(dt) {
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 22);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.duration) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-3.5 * dt);
      p.vy *= Math.exp(-3.5 * dt);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.duration) this.rings.splice(i, 1);
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.age += dt;
      c.y -= 28 * dt;
      if (c.age >= c.duration) this.callouts.splice(i, 1);
    }
  }

  draw(ctx, paletteCss) {
    // Rings
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const t = r.age / r.duration;
      const rad = 10 + (r.maxRadius - 10) * (1 - (1 - t) * (1 - t));
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.85);
      ctx.strokeStyle = paletteCss[r.colorKey] || paletteCss.accent;
      ctx.lineWidth = Math.max(1.5, 4 * (1 - t));
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const t = p.age / p.duration;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.fillStyle = paletteCss[p.colorKey] || paletteCss.accent;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Callouts
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < this.callouts.length; i++) {
      const c = this.callouts[i];
      const t = c.age / c.duration;
      const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
      ctx.globalAlpha = alpha;
      const size = Math.round(14 * c.scale);
      ctx.font = `800 ${size}px ui-sans-serif, system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = paletteCss.canvas;
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = paletteCss[c.colorKey] || paletteCss.text;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.restore();
  }
}
