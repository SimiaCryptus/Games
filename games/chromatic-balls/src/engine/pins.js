/**
 * Bowling Pin physics: standing -> tumbling -> down state machine with
 * cascading pin-action collisions (tumbling pins knock over neighboring pins).
 */

import { closestPointOnSegment } from './collisions.js';

export const PIN_BASE_TIP_SPEED = 48; // px/s minimum impact to topple a pin

/**
 * Resolve collision between a live ball and a standing bowling pin.
 * Returns true if the pin was knocked over.
 */
export function resolveBallPin(ball, pin, tipScale = 1.0) {
  if (!ball.active || pin.state !== 'standing') return false;
  const dx = pin.x - ball.x;
  const dy = pin.y - ball.y;
  const minDist = ball.radius + pin.radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-8) return false;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;

  const approachSpeed = ball.vx * nx + ball.vy * ny;
  const totalSpeed = Math.hypot(ball.vx, ball.vy);
  const effectiveImpact = Math.max(approachSpeed, totalSpeed * 0.6) * (ball.mass || 1);

  if (effectiveImpact >= PIN_BASE_TIP_SPEED * tipScale) {
    // Topple the pin into a tumbling projectile
    pin.state = 'tumbling';
    pin.tumbleTimer = 0.58;
    const kickSpeed = Math.min(540, Math.max(150, totalSpeed * 0.85));
    // Slight deterministic angular scatter based on pin id for natural pin action
    const scatter = (((pin.id * 37) % 11) - 5) * 0.032;
    const cosS = Math.cos(scatter);
    const sinS = Math.sin(scatter);
    const kx = nx * cosS - ny * sinS;
    const ky = nx * sinS + ny * cosS;

    pin.vx = kx * kickSpeed;
    pin.vy = ky * kickSpeed;
    pin.rotVel = (scatter >= 0 ? 1 : -1) * (10 + (pin.id % 5) * 2.5);

    // Light momentum loss on the ball (heavy shuffle pucks plow right through!)
    const dragFactor = ball.kind === 'puck' ? 0.96 : 0.89;
    ball.vx *= dragFactor;
    ball.vy *= dragFactor;
    return true;
  }

  // Gentle brush without enough momentum to tip: soft deflection
  const overlap = minDist - dist;
  ball.x -= nx * overlap;
  ball.y -= ny * overlap;
  if (approachSpeed > 0) {
    ball.vx -= 1.2 * approachSpeed * nx;
    ball.vy -= 1.2 * approachSpeed * ny;
  }
  return false;
}

/**
 * Update all tumbling pins, checking cascades against standing pins and walls.
 * Returns array of newly toppled pins during this step.
 */
export function updateTumblingPins(pins, walls, dt, tipScale = 1.0) {
  const newlyDowned = [];

  for (let i = 0; i < pins.length; i++) {
    const p = pins[i];
    if (p.state !== 'tumbling') continue;

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += p.rotVel * dt;

    // Friction on tumbling pin
    const damp = Math.exp(-3.4 * dt);
    p.vx *= damp;
    p.vy *= damp;
    p.rotVel *= damp;
    p.tumbleTimer -= dt;

    // Bounce off walls so pins can rebound across the lane!
    for (let w = 0; w < walls.length; w++) {
      const seg = walls[w];
      const cp = closestPointOnSegment(p.x, p.y, seg.x1, seg.y1, seg.x2, seg.y2);
      const dx = p.x - cp.x;
      const dy = p.y - cp.y;
      const r = p.radius + 2;
      const dSq = dx * dx + dy * dy;
      if (dSq < r * r && dSq > 1e-8) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const ny = dy / d;
        p.x = cp.x + nx * r;
        p.y = cp.y + ny * r;
        const vn = p.vx * nx + p.vy * ny;
        if (vn < 0) {
          p.vx -= 1.5 * vn * nx;
          p.vy -= 1.5 * vn * ny;
        }
      }
    }

    // Cascade collision with standing pins
    const pSpeed = Math.hypot(p.vx, p.vy);
    if (pSpeed > PIN_BASE_TIP_SPEED * 0.72 * tipScale) {
      for (let j = 0; j < pins.length; j++) {
        if (i === j) continue;
        const other = pins[j];
        if (other.state !== 'standing') continue;

        const dx = other.x - p.x;
        const dy = other.y - p.y;
        const minDist = p.radius + other.radius + 3; // slightly generous for tumbling pin length
        const dSq = dx * dx + dy * dy;
        if (dSq < minDist * minDist && dSq > 1e-8) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const ny = dy / d;

          other.state = 'tumbling';
          other.tumbleTimer = 0.52;
          const cascadeSpeed = Math.max(125, pSpeed * 0.8);
          other.vx = nx * cascadeSpeed;
          other.vy = ny * cascadeSpeed;
          other.rotVel = -p.rotVel * 0.9 || 12;

          p.vx *= 0.65;
          p.vy *= 0.65;
          newlyDowned.push(other);
        }
      }
    }

    if (p.tumbleTimer <= 0 || Math.hypot(p.vx, p.vy) < 18) {
      p.state = 'down';
      p.vx = 0;
      p.vy = 0;
      p.rotVel = 0;
    }
  }

  return newlyDowned;
}
