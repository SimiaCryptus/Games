/**
 * Entity factories for Chromatic Balls:
 * Cue Ball, Object Balls, Prism Ball, Heavy Shuffle Puck, Nova Ball, Multiball,
 * Bowling Pin Racks, Pop Bumpers, Flippers, Drop Targets, Spinners, Pockets, Walls.
 */

let nextId = 1;

export function resetEntityIds() {
  nextId = 1;
}

export function createBall({
  x,
  y,
  kind = 'object',
  colorKey = 'brick1',
  number = null,
  radius,
  mass,
  restitution,
}) {
  const defaults = {
    cue: { radius: 13, mass: 1.0, restitution: 0.94, colorKey: 'ball' },
    object: { radius: 13, mass: 1.0, restitution: 0.94, colorKey },
    prism: { radius: 14, mass: 1.05, restitution: 0.96, colorKey: 'portal' },
    puck: { radius: 16, mass: 1.8, restitution: 0.72, colorKey: 'brick4' },
    nova: { radius: 14, mass: 1.1, restitution: 0.92, colorKey: 'warning' },
    multiball: { radius: 12, mass: 0.85, restitution: 0.95, colorKey: 'accent' },
  };
  const d = defaults[kind] || defaults.object;

  return {
    id: nextId++,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    spinX: 0,
    spinY: 0,
    radius: radius ?? d.radius,
    mass: mass ?? d.mass,
    restitution: restitution ?? d.restitution,
    colorKey: colorKey || d.colorKey,
    number,
    active: true,
    surface: 'felt',
    novaArmed: kind === 'nova',
    trail: [],
  };
}

export function createWall(x1, y1, x2, y2, opts = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  return {
    id: nextId++,
    x1,
    y1,
    x2,
    y2,
    nx: opts.nx ?? -dy / len,
    ny: opts.ny ?? dx / len,
    restitution: opts.restitution ?? 0.86,
    thickness: opts.thickness ?? 8,
    type: opts.type ?? 'rail', // 'rail' | 'slingshot'
    kick: opts.kick ?? 340,
    oneWay: Boolean(opts.oneWay),
    flash: 0,
  };
}

/**
 * Create a closed rectangular outer border with optional pocket cutouts.
 */
export function createBorderWalls(x, y, w, h, pocketGaps = []) {
  const walls = [];
  const addSegmented = (x1, y1, x2, y2) => {
    // Cut gaps where pockets sit along this edge
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const ux = dx / len;
    const uy = dy / len;

    const cuts = [];
    for (const pg of pocketGaps) {
      // Project pocket center onto edge
      const t = (pg.x - x1) * ux + (pg.y - y1) * uy;
      const px = x1 + ux * t;
      const py = y1 + uy * t;
      const perp = Math.hypot(pg.x - px, pg.y - py);
      if (perp <= pg.radius + 14 && t > -pg.radius && t < len + pg.radius) {
        cuts.push([Math.max(0, t - pg.radius * 0.92), Math.min(len, t + pg.radius * 0.92)]);
      }
    }
    cuts.sort((a, b) => a[0] - b[0]);

    let cursor = 0;
    for (const [start, end] of cuts) {
      if (start > cursor + 4) {
        walls.push(
          createWall(x1 + ux * cursor, y1 + uy * cursor, x1 + ux * start, y1 + uy * start)
        );
      }
      cursor = Math.max(cursor, end);
    }
    if (len > cursor + 4) {
      walls.push(createWall(x1 + ux * cursor, y1 + uy * cursor, x2, y2));
    }
  };

  addSegmented(x, y, x + w, y);
  addSegmented(x + w, y, x + w, y + h);
  addSegmented(x + w, y + h, x, y + h);
  addSegmented(x, y + h, x, y);
  return walls;
}

export function createPocket(x, y, radius = 22) {
  return { id: nextId++, x, y, radius };
}

export function createBumper(x, y, radius = 24, kick = 360, colorKey = 'gravity') {
  return {
    id: nextId++,
    x,
    y,
    radius,
    kick,
    colorKey,
    flash: 0,
  };
}

export function createFlipper({
  x,
  y,
  side = 'left',
  length = 74,
  restAngle,
  upAngle,
  baseRadius = 10,
  tipRadius = 6,
}) {
  const defRest = side === 'left' ? 0.34 : Math.PI - 0.34;
  const defUp = side === 'left' ? -0.58 : Math.PI + 0.58;
  const rAngle = restAngle ?? defRest;
  const uAngle = upAngle ?? defUp;

  return {
    id: nextId++,
    x,
    y,
    side,
    length,
    restAngle: rAngle,
    upAngle: uAngle,
    angle: rAngle,
    omega: 0,
    baseRadius,
    tipRadius,
    active: false,
  };
}

export function createDropTarget(x1, y1, x2, y2, bankId = 'A') {
  const seg = createWall(x1, y1, x2, y2, { thickness: 8, restitution: 0.9, type: 'dropTarget' });
  seg.bankId = bankId;
  seg.dropped = false;
  return seg;
}

export function createSpinner(x1, y1, x2, y2) {
  return {
    id: nextId++,
    x1,
    y1,
    x2,
    y2,
    angle: 0,
    spinVel: 0,
    _cooldowns: new Map(),
  };
}

/**
 * Create a triangular bowling pin rack pointing along `dirAngle` (radians).
 * rows = 2 (3 pins), 3 (6 pins), or 4 (10 pins).
 */
export function createPinRack({
  headX,
  headY,
  rows = 3,
  spacing = 28,
  dirAngle = 0, // direction from head pin toward back row
  rackId = 'rack-1',
}) {
  const pins = [];
  const ux = Math.cos(dirAngle);
  const uy = Math.sin(dirAngle);
  const px = -uy;
  const py = ux;
  const rowStep = spacing * 0.866;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col <= row; col++) {
      const lateral = (col - row * 0.5) * spacing;
      const forward = row * rowStep;
      pins.push({
        id: nextId++,
        rackId,
        x: headX + ux * forward + px * lateral,
        y: headY + uy * forward + py * lateral,
        vx: 0,
        vy: 0,
        radius: 8.5,
        angle: 0,
        rotVel: 0,
        tumbleTimer: 0,
        state: 'standing', // 'standing' | 'tumbling' | 'down'
      });
    }
  }

  return pins;
}

export function createShuffleZone({
  x,
  y,
  w,
  h,
  points = 20,
  hangerEdge = null, // 'right' | 'left' | 'top' | 'bottom' | null
  colorKey = 'brick2',
}) {
  return {
    id: nextId++,
    x,
    y,
    w,
    h,
    points,
    hangerEdge,
    colorKey,
  };
}
