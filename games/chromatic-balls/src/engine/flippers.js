/**
 * Pinball Active Flipper kinematics and swept-capsule ball collision.
 * Supports early/late aiming via exact tangential velocity transfer (omega x r).
 */

import { closestPointOnSegment } from './collisions.js';

export const FLIPPER_ANGULAR_SPEED = 24; // rad/s upward snap
export const FLIPPER_RETURN_SPEED = 14; // rad/s downward return

export function getFlipperTip(flipper) {
  return {
    x: flipper.x + Math.cos(flipper.angle) * flipper.length,
    y: flipper.y + Math.sin(flipper.angle) * flipper.length,
  };
}

/**
 * Advance a flipper's angle toward its active or rest angle and compute angular velocity omega.
 */
export function updateFlipper(flipper, dt, pressed) {
  const target = pressed ? flipper.upAngle : flipper.restAngle;
  const diff = target - flipper.angle;
  const speed = pressed ? FLIPPER_ANGULAR_SPEED : FLIPPER_RETURN_SPEED;
  const maxStep = speed * dt;

  const prevAngle = flipper.angle;
  if (Math.abs(diff) <= maxStep) {
    flipper.angle = target;
  } else {
    flipper.angle += Math.sign(diff) * maxStep;
  }

  flipper.omega = dt > 1e-6 ? (flipper.angle - prevAngle) / dt : 0;
  flipper.active = Boolean(pressed);
}

/**
 * Resolve collision between a ball and a moving tapered-capsule flipper.
 * Returns { hit: boolean, impulse: number }.
 */
export function resolveBallFlipper(ball, flipper) {
  if (!ball.active) return { hit: false, impulse: 0 };

  const tip = getFlipperTip(flipper);
  const cp = closestPointOnSegment(ball.x, ball.y, flipper.x, flipper.y, tip.x, tip.y);

  // Tapered radius from pivot (baseRadius) to tip (tipRadius)
  const baseR = flipper.baseRadius ?? 10;
  const tipR = flipper.tipRadius ?? 6;
  const flipR = baseR + (tipR - baseR) * cp.t;

  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const minDist = ball.radius + flipR;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist) return { hit: false, impulse: 0 };

  const dist = Math.sqrt(distSq) || 0.001;
  const nx = dx / dist;
  const ny = dy / dist;

  // Separate ball out of flipper capsule
  ball.x = cp.x + nx * minDist;
  ball.y = cp.y + ny * minDist;

  // Compute flipper surface velocity at contact point: v = omega x r
  const rx = cp.x - flipper.x;
  const ry = cp.y - flipper.y;
  const surfaceVx = -flipper.omega * ry;
  const surfaceVy = flipper.omega * rx;

  // Relative velocity of ball w.r.t. moving flipper surface
  const rvx = ball.vx - surfaceVx;
  const rvy = ball.vy - surfaceVy;
  const vn = rvx * nx + rvy * ny;

  if (vn >= 0) return { hit: false, impulse: 0 };

  const restitution = Math.abs(flipper.omega) > 1 ? 0.68 : 0.45;
  const j = -(1 + restitution) * vn;

  ball.vx += nx * j;
  ball.vy += ny * j;

  // Extra crisp pinball bat boost when actively swinging upward into the ball
  if (Math.abs(flipper.omega) > 2) {
    const lever = 0.45 + 0.55 * cp.t;
    const batBoost = 190 * lever;
    ball.vx += nx * batBoost + surfaceVx * 0.22;
    ball.vy += ny * batBoost + surfaceVy * 0.22;
  }

  // Cap velocity to prevent tunneling
  const maxSpd = 1040;
  const spd = Math.hypot(ball.vx, ball.vy);
  if (spd > maxSpd) {
    ball.vx = (ball.vx / spd) * maxSpd;
    ball.vy = (ball.vy / spd) * maxSpd;
  }

  return { hit: true, impulse: j };
}
