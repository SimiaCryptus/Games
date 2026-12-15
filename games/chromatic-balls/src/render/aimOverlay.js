/**
 * Aim Overlay renderer: draws the slingshot cue stick, power ring,
 * predicted trajectory reflections, and billiard ghost-ball contact indicator.
 */

import { predictTrajectory } from '../engine/physics.js';
import { MAX_SHOT_SPEED } from '../game/state.js';

export function drawAimOverlay(ctx, state, aim, paletteCss, forceAimGuide = false) {
  if (state.phase !== 'aim' || !aim || !aim.active) return;
  const cue = state.world.cueBall;
  if (!cue || !cue.active) return;

  const { vx, vy, power } = aim;
  const spd = Math.hypot(vx, vy);
  if (spd < 15) return;

  const ux = vx / spd;
  const uy = vy / spd;

  const diff = state.difficulty;
  const maxBounces = forceAimGuide ? 2 : diff.aimBounces;
  const maxLength = forceAimGuide ? 620 : diff.aimLength;

  // 1. Predicted trajectory & ghost ball
  if (maxLength > 20) {
    const pred = predictTrajectory(cue, vx, vy, state.aimSpinX, state.world, {
      maxBounces,
      maxLength: maxLength * (0.4 + 0.6 * power),
    });

    if (pred.points.length >= 2) {
      ctx.save();
      ctx.strokeStyle = paletteCss.accent;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.72;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(pred.points[0].x, pred.points[0].y);
      for (let i = 1; i < pred.points.length; i++) {
        ctx.lineTo(pred.points[i].x, pred.points[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Ghost ball & target deflection arrow
      if (pred.ghostHit) {
        const gh = pred.ghostHit;
        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = paletteCss.ball;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gh.x, gh.y, cue.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Target ball direction vector
        ctx.strokeStyle = paletteCss.success;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(gh.targetX, gh.targetY);
        ctx.lineTo(gh.targetX + gh.nx * 56, gh.targetY + gh.ny * 56);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 2. Power ring around Cue Ball
  const powerNorm = Math.min(1, spd / MAX_SHOT_SPEED);
  ctx.save();
  ctx.strokeStyle = powerNorm > 0.8 ? paletteCss.warning : paletteCss.brand;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(cue.x, cue.y, cue.radius + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * powerNorm);
  ctx.stroke();

  // 3. Tapered Cue Stick behind Cue Ball
  const pullback = 18 + powerNorm * 78;
  const stickLen = 148;
  const tipX = cue.x - ux * pullback;
  const tipY = cue.y - uy * pullback;
  const buttX = cue.x - ux * (pullback + stickLen);
  const buttY = cue.y - uy * (pullback + stickLen);

  // Cue shadow
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(tipX + 2, tipY + 4);
  ctx.lineTo(buttX + 2, buttY + 4);
  ctx.stroke();

  // Cue body
  ctx.strokeStyle = paletteCss.brand;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(buttX, buttY);
  ctx.stroke();

  // Cue chalk tip
  ctx.strokeStyle = paletteCss.ball;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - ux * 10, tipY - uy * 10);
  ctx.stroke();
  ctx.restore();
}
