/**
 * Terrain zones, Golf Cup capture/lip-out, Pool Pocket capture, and Hazard checks.
 * Pure DOM-free physics module.
 */

export const WORLD_WIDTH = 1000;
export const WORLD_HEIGHT = 640;

export const SURFACE_FRICTION = {
  felt: 0.28,
  wax: 0.085,
  sand: 0.96,
  slope: 0.24,
  boost: 0.14,
};

export const TABLE_GRAVITY = 380; // px/s^2 scaling factor for rolling friction

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/**
 * Sample terrain properties at (x, y) across all table zones.
 * Later zones in the array override earlier zones.
 */
export function sampleTerrain(x, y, zones = [], slopeScale = 1.0) {
  let surface = 'felt';
  let friction = SURFACE_FRICTION.felt;
  let ax = 0;
  let ay = 0;
  let isHazard = false;

  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (!pointInRect(x, y, z)) continue;

    if (z.type === 'hazard' || z.type === 'gutter') {
      isHazard = true;
      continue;
    }

    if (z.type === 'wax') {
      surface = 'wax';
      friction = z.friction ?? SURFACE_FRICTION.wax;
    } else if (z.type === 'sand') {
      surface = 'sand';
      friction = z.friction ?? SURFACE_FRICTION.sand;
    } else if (z.type === 'slope') {
      surface = 'slope';
      friction = z.friction ?? SURFACE_FRICTION.slope;
      ax += (z.gx ?? 0) * slopeScale;
      ay += (z.gy ?? 0) * slopeScale;
    } else if (z.type === 'boost') {
      surface = 'boost';
      friction = z.friction ?? SURFACE_FRICTION.boost;
      ax += z.bx ?? 0;
      ay += z.by ?? 0;
    }
  }

  return { surface, friction, ax, ay, isHazard };
}

/**
 * Evaluate Golf Cup interaction for a ball.
 * Returns: 'captured' | 'lipout' | null
 */
export function evaluateGolfCup(ball, cup, dt, captureSpeed = 240, radiusScale = 1.0) {
  if (!cup || !ball.active) return null;
  const dx = cup.x - ball.x;
  const dy = cup.y - ball.y;
  const dist = Math.hypot(dx, dy);
  const effRadius = cup.radius * radiusScale;

  if (dist > effRadius + ball.radius * 0.6) return null;

  const speed = Math.hypot(ball.vx, ball.vy);

  // Only Cue Ball (or explicit cup-eligible balls) gets captured into the Golf Cup
  if (ball.kind === 'cue' && dist <= effRadius * 0.85) {
    if (speed <= captureSpeed) {
      return 'captured';
    }
    // Lip-out physics: fast ball curves slightly around the rim and loses some speed
    if (dist > 0.001) {
      const nx = dx / dist;
      const ny = dy / dist;
      // Tangent deflection
      const tx = -ny;
      const ty = nx;
      const vDotT = ball.vx * tx + ball.vy * ty;
      const lipPull = 140 * dt;
      ball.vx += nx * lipPull + tx * Math.sign(vDotT || 1) * 45 * dt;
      ball.vy += ny * lipPull + ty * Math.sign(vDotT || 1) * 45 * dt;
      ball.vx *= 1 - 0.35 * dt;
      ball.vy *= 1 - 0.35 * dt;
    }
    return 'lipout';
  }

  // Gentle rim pull when slow and close
  if (ball.kind === 'cue' && speed < captureSpeed * 1.15 && dist > 0.001) {
    const pull = 220 * dt;
    ball.vx += (dx / dist) * pull;
    ball.vy += (dy / dist) * pull;
  }

  return null;
}

/**
 * Check if a ball fell into any Pool Pocket.
 * Returns the pocket object if captured, or null.
 */
export function evaluatePoolPockets(ball, pockets = [], radiusScale = 1.0) {
  if (!ball.active) return null;
  for (let i = 0; i < pockets.length; i++) {
    const p = pockets[i];
    const dx = p.x - ball.x;
    const dy = p.y - ball.y;
    const effRadius = p.radius * radiusScale;
    if (dx * dx + dy * dy <= effRadius * effRadius) {
      return p;
    }
  }
  return null;
}
