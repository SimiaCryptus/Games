/**
 * Rigid-body 2D collision resolution for Chromatic Balls:
 * - Elastic ball-ball collisions with mass weighting & topspin/backspin (follow/draw)
 * - Circle-segment rail collisions with side-spin (English) deflection
 * - Pinball Pop Bumpers, Slingshots, Drop Targets, and Speed Spinners
 */

export function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-8) return { x: ax, y: ay, t: 0 };
  let t = ((px - ax) * abx + (py - ay) * aby) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  return { x: ax + abx * t, y: ay + aby * t, t };
}

/**
 * Resolve elastic collision between two circular balls/pucks.
 * Returns impact speed (>0) if collision occurred, else 0.
 */
export function resolveBallBall(a, b) {
  if (!a.active || !b.active) return 0;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.radius + b.radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-9) return 0;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;

  // Positional separation weighted by inverse mass
  const invMassA = 1 / (a.mass || 1);
  const invMassB = 1 / (b.mass || 1);
  const invMassSum = invMassA + invMassB;
  const overlap = minDist - dist;

  a.x -= nx * overlap * (invMassA / invMassSum);
  a.y -= ny * overlap * (invMassA / invMassSum);
  b.x += nx * overlap * (invMassB / invMassSum);
  b.y += ny * overlap * (invMassB / invMassSum);

  // Relative velocity along normal
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const velAlongNormal = rvx * nx + rvy * ny;
  if (velAlongNormal > 0) return 0;

  const restitution = Math.min(a.restitution ?? 0.94, b.restitution ?? 0.94);
  const j = (-(1 + restitution) * velAlongNormal) / invMassSum;

  const impulseX = j * nx;
  const impulseY = j * ny;

  a.vx -= impulseX * invMassA;
  a.vy -= impulseY * invMassA;
  b.vx += impulseX * invMassB;
  b.vy += impulseY * invMassB;

  const impactSpeed = -velAlongNormal;

  // Topspin (follow) & Backspin (draw) transfer on Cue Ball impact
  if (a.kind === 'cue' && Math.abs(a.spinY) > 0.05 && impactSpeed > 30) {
    const followMag = a.spinY * Math.min(impactSpeed * 0.42, 190);
    a.vx += nx * followMag;
    a.vy += ny * followMag;
    a.spinY *= 0.25;
  } else if (b.kind === 'cue' && Math.abs(b.spinY) > 0.05 && impactSpeed > 30) {
    const followMag = b.spinY * Math.min(impactSpeed * 0.42, 190);
    b.vx -= nx * followMag;
    b.vy -= ny * followMag;
    b.spinY *= 0.25;
  }

  return impactSpeed;
}

/**
 * Resolve ball collision against a wall / cushion segment.
 * Supports side-spin (English) angle kick on felt rails and active slingshot kickers.
 * Returns { hit: boolean, impactSpeed: number, isSlingshot: boolean }
 */
export function resolveBallSegment(ball, seg, bumperScale = 1.0) {
  if (!ball.active) return { hit: false, impactSpeed: 0, isSlingshot: false };

  // One-way gate: only block when moving against allowed normal
  if (seg.oneWay) {
    const dot = ball.vx * seg.nx + ball.vy * seg.ny;
    if (dot >= 0) return { hit: false, impactSpeed: 0, isSlingshot: false };
  }

  const cp = closestPointOnSegment(ball.x, ball.y, seg.x1, seg.y1, seg.x2, seg.y2);
  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const distSq = dx * dx + dy * dy;
  const r = ball.radius + (seg.thickness ? seg.thickness * 0.5 : 0);

  if (distSq >= r * r) return { hit: false, impactSpeed: 0, isSlingshot: false };

  const dist = Math.sqrt(distSq);
  let nx, ny;
  if (dist > 1e-6) {
    nx = dx / dist;
    ny = dy / dist;
  } else {
    // Fallback to segment normal
    const sdx = seg.x2 - seg.x1;
    const sdy = seg.y2 - seg.y1;
    const slen = Math.hypot(sdx, sdy) || 1;
    nx = -sdy / slen;
    ny = sdx / slen;
  }

  // Push out of overlap
  const overlap = r - dist;
  ball.x += nx * overlap;
  ball.y += ny * overlap;

  const vn = ball.vx * nx + ball.vy * ny;
  if (vn >= 0) return { hit: false, impactSpeed: 0, isSlingshot: false };

  const restitution = seg.restitution ?? 0.86;
  const impactSpeed = -vn;

  ball.vx -= (1 + restitution) * vn * nx;
  ball.vy -= (1 + restitution) * vn * ny;

  // Apply Billiard Side-Spin (English) tangent kick along the rail
  if (Math.abs(ball.spinX) > 0.04 && impactSpeed > 25) {
    const tx = -ny;
    const ty = nx;
    const englishKick = ball.spinX * Math.min(impactSpeed * 0.34, 160);
    ball.vx += tx * englishKick;
    ball.vy += ty * englishKick;
    ball.spinX *= 0.45;
  }

  // Active pinball slingshot kicker
  let isSlingshot = false;
  if (seg.type === 'slingshot' && impactSpeed > 20) {
    const kick = (seg.kick ?? 340) * bumperScale;
    ball.vx += nx * kick;
    ball.vy += ny * kick;
    isSlingshot = true;
  }

  return { hit: true, impactSpeed, isSlingshot };
}

/**
 * Resolve ball collision with a Pinball Pop Bumper (active outward impulse).
 * Returns impactSpeed if hit, else 0.
 */
export function resolveBallBumper(ball, bumper, bumperScale = 1.0) {
  if (!ball.active) return 0;
  const dx = ball.x - bumper.x;
  const dy = ball.y - bumper.y;
  const minDist = ball.radius + bumper.radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist) return 0;

  const dist = Math.sqrt(distSq) || 0.001;
  const nx = dx / dist;
  const ny = dy / dist;

  ball.x = bumper.x + nx * minDist;
  ball.y = bumper.y + ny * minDist;

  const vn = ball.vx * nx + ball.vy * ny;
  const impactSpeed = Math.max(40, -vn);
  if (vn < 0) {
    ball.vx -= 1.85 * vn * nx;
    ball.vy -= 1.85 * vn * ny;
  }

  const kick = (bumper.kick ?? 360) * bumperScale;
  const outSpeed = Math.hypot(ball.vx, ball.vy);
  const targetKick = Math.max(kick, outSpeed * 0.35);
  ball.vx += nx * targetKick;
  ball.vy += ny * targetKick;

  // Cap extreme bumper speed for controllability
  const maxSpd = 980;
  const newSpd = Math.hypot(ball.vx, ball.vy);
  if (newSpd > maxSpd) {
    ball.vx = (ball.vx / newSpd) * maxSpd;
    ball.vy = (ball.vy / newSpd) * maxSpd;
  }

  bumper.flash = 1.0;
  return impactSpeed;
}

/**
 * Resolve ball collision with a Pinball Drop Target (line segment that drops when hit).
 */
export function resolveBallDropTarget(ball, target) {
  if (!ball.active || target.dropped) return false;
  const res = resolveBallSegment(ball, target, 1.0);
  if (res.hit && res.impactSpeed > 25) {
    target.dropped = true;
    target.flash = 1.0;
    return true;
  }
  return false;
}

/**
 * Evaluate ball passing through a Pinball Speed Spinner.
 * Returns true if the ball triggered a fresh spin impulse.
 */
export function evaluateBallSpinner(ball, spinner) {
  if (!ball.active) return false;
  const cp = closestPointOnSegment(ball.x, ball.y, spinner.x1, spinner.y1, spinner.x2, spinner.y2);
  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const r = ball.radius + 4;
  const inside = dx * dx + dy * dy <= r * r;

  if (inside && !spinner._cooldowns.has(ball.id)) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 45) {
      spinner.spinVel = Math.min(48, spinner.spinVel + speed * 0.065);
      spinner._cooldowns.set(ball.id, 0.25);
      return true;
    }
  }
  return false;
}
