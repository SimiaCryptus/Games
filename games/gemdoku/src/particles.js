/**
 * Lightweight Bejeweled-style sparkle particle burst & completion-wave system.
 */

import { drawSparkleStar } from './gems.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.waves = [];
    this.reducedMotion = false;
  }

  setReducedMotion(val) {
    this.reducedMotion = Boolean(val);
    if (this.reducedMotion) {
      this.particles.length = 0;
      this.waves.length = 0;
    }
  }

  /** Burst faceted sparkles when a gem is socketed into a cell. */
  burst(x, y, color, count = 14) {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 45 + Math.random() * 125;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        size: 3 + Math.random() * 5.5,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.32,
        color: i % 3 === 0 ? '#ffffff' : color,
        star: i % 2 === 0,
      });
    }
  }

  /** Celebratory fountain burst on puzzle victory. */
  celebrate(width, height, colors) {
    if (this.reducedMotion) return;
    for (let i = 0; i < 65; i++) {
      const color = colors[i % colors.length];
      this.particles.push({
        x: width * (0.15 + Math.random() * 0.7),
        y: height * (0.2 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 260,
        vy: -90 - Math.random() * 210,
        size: 4 + Math.random() * 7,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.75,
        color,
        star: true,
      });
    }
  }

  /** Add a shimmering golden wave across a completed row, column, or box. */
  addUnitWave(cells) {
    if (this.reducedMotion) return;
    this.waves.push({
      cells,
      elapsed: 0,
      duration: 0.75,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
      p.vx *= Math.pow(0.25, dt);
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      this.waves[i].elapsed += dt;
      if (this.waves[i].elapsed >= this.waves[i].duration) {
        this.waves.splice(i, 1);
      }
    }
  }

  /** Get wave glow intensity (0..1) for a specific cell index. */
  getCellWaveGlow(cellIdx) {
    let best = 0;
    for (const w of this.waves) {
      const pos = w.cells.indexOf(cellIdx);
      if (pos === -1) continue;
      const t = w.elapsed / w.duration;
      const waveCenter = t * (w.cells.length + 2) - 1;
      const dist = Math.abs(pos - waveCenter);
      if (dist < 2.2) {
        const g = (1 - dist / 2.2) * (1 - t * 0.5);
        if (g > best) best = g;
      }
    }
    return best;
  }

  draw(ctx) {
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t * t);
      if (p.star) {
        drawSparkleStar(ctx, p.x, p.y, p.size * (1 - t * 0.35), alpha);
      } else {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.55 * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  hasActive() {
    return this.particles.length > 0 || this.waves.length > 0;
  }
}
