/**
 * Canvas 2D Tabletop Renderer for Chromatic Balls.
 * Renders all 6 sports coherently using live ThemeCAD OKLab palette tokens:
 * Felt, Wax, Sand, Slopes, Boosts, Gutters, Shuffleboard Zones, Pool Pockets,
 * Golf Cup, Rails, Slingshots, Bumpers, Flippers, Spinners, Drop Targets, Pins, & Balls.
 */

import { WORLD_WIDTH, WORLD_HEIGHT } from '../engine/terrain.js';
import { getFlipperTip } from '../engine/flippers.js';
import { drawAimOverlay } from './aimOverlay.js';

export class TabletopRenderer {
  constructor(canvas, effects) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.effects = effects;
    this.time = 0;

    // Viewport transform (letterboxed 1000x640 -> canvas CSS size)
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  resize(width, height, dpr = window.devicePixelRatio || 1) {
    const w = Math.max(300, Math.floor(width));
    const h = Math.max(200, Math.floor(height));
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    this.dpr = dpr;
    this.viewW = w;
    this.viewH = h;

    const sx = w / WORLD_WIDTH;
    const sy = h / WORLD_HEIGHT;
    this.scale = Math.min(sx, sy);
    this.offsetX = (w - WORLD_WIDTH * this.scale) * 0.5;
    this.offsetY = (h - WORLD_HEIGHT * this.scale) * 0.5;
  }

  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (clientX - rect.left - this.offsetX) / this.scale;
    const y = (clientY - rect.top - this.offsetY) / this.scale;
    return { x, y };
  }

  render(dt, state, aim, paletteCss, options = {}) {
    this.time += dt;
    const ctx = this.ctx;
    const w = this.viewW || WORLD_WIDTH;
    const h = this.viewH || WORLD_HEIGHT;

    ctx.save();
    ctx.scale(this.dpr || 1, this.dpr || 1);

    // Background fill
    ctx.fillStyle = paletteCss.canvas;
    ctx.fillRect(0, 0, w, h);

    // Apply letterbox transform + micro screen shake
    const shakeX = this.effects.shake > 0 ? Math.sin(this.time * 65) * this.effects.shake : 0;
    const shakeY = this.effects.shake > 0 ? Math.cos(this.time * 53) * this.effects.shake : 0;
    ctx.translate(this.offsetX + shakeX, this.offsetY + shakeY);
    ctx.scale(this.scale, this.scale);

    const world = state.world;

    // 1. Tabletop felt frame
    this._drawTableBase(ctx, paletteCss);

    // 2. Terrain zones (wax, sand, slope, boost, gutter)
    this._drawTerrainZones(ctx, world.zones, paletteCss);

    // 3. Shuffleboard scoring zones
    this._drawShuffleZones(ctx, world.shuffleZones, paletteCss);

    // 4. Tee marker
    this._drawTeeMarker(ctx, world.tee, paletteCss);

    // 5. Pool Pockets & Golf Cup
    this._drawPockets(ctx, world.pockets, paletteCss);
    if (world.cup) this._drawGolfCup(ctx, world.cup, paletteCss);

    // 6. Rails, Slingshots, Drop Targets, Spinners
    this._drawWalls(ctx, world.walls, paletteCss);
    this._drawDropTargets(ctx, world.dropTargets, paletteCss);
    this._drawSpinners(ctx, world.spinners, paletteCss);

    // 7. Pinball Pop Bumpers & Flippers
    this._drawBumpers(ctx, world.bumpers, paletteCss);
    this._drawFlippers(ctx, world.flippers, paletteCss);

    // 8. Bowling Pins
    this._drawPins(ctx, world.pins, paletteCss);

    // 9. Balls & Heavy Shuffle Pucks
    this._drawBalls(ctx, world.balls, paletteCss);

    // 10. Aim Overlay
    drawAimOverlay(ctx, state, aim, paletteCss, options.forceAimGuide);

    // 11. Particles, rings & floating callouts
    this.effects.draw(ctx, paletteCss);

    ctx.restore();
  }

  _drawTableBase(ctx, p) {
    // Outer wooden/metallic apron
    ctx.save();
    ctx.fillStyle = p.surface2;
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(30, 26, 940, 588, 22);
    ctx.fill();
    ctx.stroke();

    // Inner felt surface
    ctx.fillStyle = p.surface1;
    ctx.beginPath();
    ctx.roundRect(48, 44, 904, 552, 12);
    ctx.fill();

    // Subtle geometric felt grid
    ctx.strokeStyle = p.border;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1;
    for (let x = 100; x < 950; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 44);
      ctx.lineTo(x, 596);
      ctx.stroke();
    }
    for (let y = 94; y < 596; y += 50) {
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(952, y);
      ctx.stroke();
    }

    // Classic billiard rail diamonds on the apron
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = p.textMuted;
    const diamondXs = [161, 274, 387, 613, 726, 839];
    for (const dx of diamondXs) {
      this._drawDiamond(ctx, dx, 35, 3.5);
      this._drawDiamond(ctx, dx, 605, 3.5);
    }
    const diamondYs = [182, 320, 458];
    for (const dy of diamondYs) {
      this._drawDiamond(ctx, 39, dy, 3.5);
      this._drawDiamond(ctx, 961, dy, 3.5);
    }
    ctx.restore();
  }

  _drawDiamond(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fill();
  }

  _drawTerrainZones(ctx, zones, p) {
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      ctx.save();
      if (z.type === 'wax') {
        ctx.fillStyle = p.brick3;
        ctx.globalAlpha = 0.16;
        ctx.fillRect(z.x, z.y, z.w, z.h);
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = p.brick3;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(z.x, z.y, z.w, z.h);
      } else if (z.type === 'sand') {
        ctx.fillStyle = p.warning;
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.roundRect(z.x, z.y, z.w, z.h, 18);
        ctx.fill();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = p.warning;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (z.type === 'gutter' || z.type === 'hazard') {
        ctx.fillStyle = p.canvas;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(z.x, z.y, z.w, z.h);
        ctx.strokeStyle = p.danger;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 2;
        ctx.strokeRect(z.x, z.y, z.w, z.h);
      } else if (z.type === 'slope' || z.type === 'boost') {
        const isBoost = z.type === 'boost';
        ctx.fillStyle = isBoost ? p.success : p.gravity;
        ctx.globalAlpha = isBoost ? 0.18 : 0.12;
        ctx.fillRect(z.x, z.y, z.w, z.h);

        // Directional chevrons
        const vx = isBoost ? z.bx : z.gx;
        const vy = isBoost ? z.by : z.gy;
        const angle = Math.atan2(vy || 0, vx || 1);
        ctx.strokeStyle = isBoost ? p.success : p.gravity;
        ctx.globalAlpha = isBoost ? 0.72 : 0.45;
        ctx.lineWidth = 2;

        const step = 46;
        const drift = (this.time * (isBoost ? 48 : 20)) % step;
        ctx.beginPath();
        ctx.rect(z.x, z.y, z.w, z.h);
        ctx.clip();

        for (let gx = z.x + 24; gx < z.x + z.w; gx += step) {
          for (let gy = z.y + 24; gy < z.y + z.h; gy += step) {
            ctx.save();
            ctx.translate(gx + Math.cos(angle) * drift * 0.5, gy + Math.sin(angle) * drift * 0.5);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(-6, -6);
            ctx.lineTo(4, 0);
            ctx.lineTo(-6, 6);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      ctx.restore();
    }
  }

  _drawShuffleZones(ctx, shuffleZones, p) {
    for (let i = 0; i < shuffleZones.length; i++) {
      const sz = shuffleZones[i];
      const col = p[sz.colorKey] || p.accent;
      ctx.save();
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.18;
      ctx.fillRect(sz.x, sz.y, sz.w, sz.h);

      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2;
      ctx.strokeRect(sz.x, sz.y, sz.w, sz.h);

      // Hanger glowing rim
      if (sz.hangerEdge === 'right') {
        ctx.strokeStyle = p.warning;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.moveTo(sz.x + sz.w, sz.y);
        ctx.lineTo(sz.x + sz.w, sz.y + sz.h);
        ctx.stroke();
      }

      // Score value label
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = col;
      ctx.font = '800 18px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(sz.points), sz.x + sz.w * 0.5, sz.y + 22);
      if (sz.hangerEdge) {
        ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('2× EDGE', sz.x + sz.w * 0.5, sz.y + sz.h - 14);
      }
      ctx.restore();
    }
  }

  _drawTeeMarker(ctx, tee, p) {
    ctx.save();
    ctx.strokeStyle = p.textMuted;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(tee.x, tee.y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = p.textMuted;
    ctx.beginPath();
    ctx.arc(tee.x, tee.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawPockets(ctx, pockets, p) {
    for (let i = 0; i < pockets.length; i++) {
      const pk = pockets[i];
      ctx.save();
      ctx.fillStyle = p.canvas;
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, pk.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = p.accent;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, pk.radius - 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawGolfCup(ctx, cup, p) {
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.2);
    ctx.save();

    // Pulsing beacon ring
    ctx.strokeStyle = p.success;
    ctx.globalAlpha = 0.35 + pulse * 0.35;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cup.x, cup.y, cup.radius + 7 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();

    // Cup hole interior
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.canvas;
    ctx.beginPath();
    ctx.arc(cup.x, cup.y, cup.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = p.success;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Mini golf flagstick
    ctx.strokeStyle = p.text;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cup.x, cup.y);
    ctx.lineTo(cup.x, cup.y - 34);
    ctx.stroke();

    ctx.fillStyle = p.success;
    ctx.beginPath();
    ctx.moveTo(cup.x, cup.y - 34);
    ctx.lineTo(cup.x + 20, cup.y - 26);
    ctx.lineTo(cup.x, cup.y - 18);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawWalls(ctx, walls, p) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      const isSling = w.type === 'slingshot';
      ctx.strokeStyle = isSling ? p.accent : p.border;
      ctx.lineWidth = w.thickness || 8;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      // Inner highlight
      ctx.strokeStyle = isSling ? p.warning : p.textMuted;
      ctx.globalAlpha = isSling ? 0.9 : 0.32;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  _drawDropTargets(ctx, targets, p) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      ctx.globalAlpha = t.dropped ? 0.2 : 1;
      ctx.strokeStyle = t.dropped ? p.textMuted : p.portal;
      ctx.lineWidth = t.dropped ? 4 : 9;
      ctx.beginPath();
      ctx.moveTo(t.x1, t.y1);
      ctx.lineTo(t.x2, t.y2);
      ctx.stroke();

      if (!t.dropped) {
        ctx.strokeStyle = p.ball;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(t.x1, t.y1);
        ctx.lineTo(t.x2, t.y2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawSpinners(ctx, spinners, p) {
    for (let i = 0; i < spinners.length; i++) {
      const sp = spinners[i];
      const mx = (sp.x1 + sp.x2) * 0.5;
      const my = (sp.y1 + sp.y2) * 0.5;
      const dx = sp.x2 - sp.x1;
      const dy = sp.y2 - sp.y1;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const flipScale = Math.cos(sp.angle);

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(ang);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, 0);
      ctx.lineTo(len * 0.5, 0);
      ctx.stroke();
      ctx.setLineDash([]);

      // Spinning plate
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.85;
      const plateH = Math.max(3, Math.abs(flipScale) * 14);
      ctx.fillRect(-len * 0.35, -plateH * 0.5, len * 0.7, plateH);
      ctx.restore();
    }
  }

  _drawBumpers(ctx, bumpers, p) {
    for (let i = 0; i < bumpers.length; i++) {
      const b = bumpers[i];
      const col = p[b.colorKey] || p.gravity;
      const expand = b.flash * 5;
      ctx.save();

      // Glow halo
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.2 + b.flash * 0.45;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 7 + expand, 0, Math.PI * 2);
      ctx.fill();

      // Main mushroom cap
      ctx.globalAlpha = 1;
      ctx.fillStyle = p.surface2;
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + expand * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner neon core
      ctx.fillStyle = b.flash > 0.2 ? p.ball : col;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawFlippers(ctx, flippers, p) {
    for (let i = 0; i < flippers.length; i++) {
      const fl = flippers[i];
      const tip = getFlipperTip(fl);
      ctx.save();
      ctx.lineCap = 'round';

      // Shadow
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = fl.baseRadius * 2 + 2;
      ctx.beginPath();
      ctx.moveTo(fl.x, fl.y + 4);
      ctx.lineTo(tip.x, tip.y + 4);
      ctx.stroke();

      // Flipper arm
      ctx.strokeStyle = fl.active ? p.accent : p.paddle;
      ctx.lineWidth = fl.baseRadius + fl.tipRadius;
      ctx.beginPath();
      ctx.moveTo(fl.x, fl.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();

      // Pivot bolt
      ctx.fillStyle = p.ball;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawPins(ctx, pins, p) {
    for (let i = 0; i < pins.length; i++) {
      const pin = pins[i];
      if (pin.state === 'down') continue;

      ctx.save();
      ctx.translate(pin.x, pin.y);

      if (pin.state === 'tumbling') {
        ctx.rotate(pin.angle);
        ctx.globalAlpha = Math.max(0.25, pin.tumbleTimer / 0.58);
        ctx.fillStyle = p.ball;
        ctx.strokeStyle = p.danger;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-13, -5, 26, 10, 5);
        ctx.fill();
        ctx.stroke();
      } else {
        // Standing bowling pin top-down view
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.arc(2, 3, pin.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.ball;
        ctx.strokeStyle = p.border;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, pin.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Classic red/danger collar ring
        ctx.strokeStyle = p.danger;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, pin.radius * 0.52, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawBalls(ctx, balls, p) {
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (!b.active) continue;
      const col = p[b.colorKey] || p.ball;

      // Motion trail
      if (b.trail.length > 1) {
        ctx.save();
        for (let t = 0; t < b.trail.length; t++) {
          const pt = b.trail[t];
          const frac = (t + 1) / b.trail.length;
          ctx.globalAlpha = frac * 0.28;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, b.radius * frac * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.arc(b.x + 2, b.y + 4, b.radius, 0, Math.PI * 2);
      ctx.fill();

      // Ball body
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();

      // Special styling per kind
      if (b.kind === 'puck') {
        // Shuffleboard heavy steel rim + top cap
        ctx.strokeStyle = p.text;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = p.surface1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'prism') {
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (b.kind === 'nova' && b.novaArmed) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 8);
        ctx.strokeStyle = p.danger;
        ctx.lineWidth = 2 + pulse * 2;
        ctx.stroke();
      } else if (b.kind === 'cue') {
        ctx.strokeStyle = p.brand;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Specular highlight
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(b.x - b.radius * 0.3, b.y - b.radius * 0.3, b.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();

      // Pool ball number badge
      if (b.number !== null && b.number !== undefined) {
        ctx.fillStyle = p.canvas;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.text;
        ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(b.number), b.x, b.y + 0.5);
      }

      ctx.restore();
    }
  }
}
