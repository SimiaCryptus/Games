/**
 * Unified 2D rigid-body physics stepper for Chromatic Balls.
 * Combines terrain friction/slopes, spin (English), sub-stepped collisions,
 * active flippers, bowling pin cascades, pockets, and Golf Cup capture.
 */

import {
  sampleTerrain,
  evaluateGolfCup,
  evaluatePoolPockets,
  TABLE_GRAVITY,
  WORLD_WIDTH,
  WORLD_HEIGHT,
} from './terrain.js';
import {
  resolveBallBall,
  resolveBallSegment,
  resolveBallBumper,
  resolveBallDropTarget,
  evaluateBallSpinner,
} from './collisions.js';
import { updateFlipper, resolveBallFlipper } from './flippers.js';
import { resolveBallPin, updateTumblingPins } from './pins.js';

export const SLEEP_SPEED = 7.5;
const SUBSTEPS = 4;

/**
 * Step the entire tabletop simulation by dt seconds.
 * Emits structured events into `events[]` for scoring, audio, and visual FX.
 */
export function stepPhysics(world, dt, input = {}, config = {}) {
  const events = [];
  const subDt = dt / SUBSTEPS;

  const slopeScale = config.slopeScale ?? 1.0;
  const bumperScale = config.bumperScale ?? 1.0;
  const tipScale = config.pinTipScale ?? 1.0;
  const captureSpeed = config.cupCaptureSpeed ?? 240;
  const radiusScale = config.pocketRadiusScale ?? 1.0;

  // Decay visual flashes & spinner velocities once per tick
  for (let i = 0; i < world.bumpers.length; i++) {
    world.bumpers[i].flash = Math.max(0, world.bumpers[i].flash - dt * 4.5);
  }
  for (let i = 0; i < world.dropTargets.length; i++) {
    world.dropTargets[i].flash = Math.max(0, world.dropTargets[i].flash - dt * 4);
  }
  for (let i = 0; i < world.spinners.length; i++) {
    const sp = world.spinners[i];
    if (sp.spinVel > 0.2) {
      const prevTurns = Math.floor(sp.angle / Math.PI);
      sp.angle += sp.spinVel * dt;
      const nextTurns = Math.floor(sp.angle / Math.PI);
      if (nextTurns > prevTurns) {
        events.push({ type: 'spinnerTick', spinner: sp, turns: nextTurns - prevTurns });
      }
      sp.spinVel *= Math.exp(-1.9 * dt);
    } else {
      sp.spinVel = 0;
    }
    for (const [bid, cd] of sp._cooldowns.entries()) {
      if (cd - dt <= 0) sp._cooldowns.delete(bid);
      else sp._cooldowns.set(bid, cd - dt);
    }
  }

  for (let step = 0; step < SUBSTEPS; step++) {
    // 1. Update active flippers
    for (let i = 0; i < world.flippers.length; i++) {
      const fl = world.flippers[i];
      const pressed = fl.side === 'left' ? Boolean(input.leftFlipper) : Boolean(input.rightFlipper);
      updateFlipper(fl, subDt, pressed);
    }

    // 2. Integrate balls & apply terrain forces
    for (let i = 0; i < world.balls.length; i++) {
      const b = world.balls[i];
      if (!b.active) continue;

      const terrain = sampleTerrain(b.x, b.y, world.zones, slopeScale);
      b.surface = terrain.surface;

      if (terrain.isHazard) {
        events.push({ type: 'hazard', ball: b, x: b.x, y: b.y });
        b.active = false;
        b.vx = 0;
        b.vy = 0;
        continue;
      }

      // Slope / boost acceleration
      b.vx += terrain.ax * subDt;
      b.vy += terrain.ay * subDt;

      // Subtle side-spin Magnus curve on felt
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 20 && Math.abs(b.spinX) > 0.04 && terrain.surface !== 'sand') {
        const nx = -b.vy / spd;
        const ny = b.vx / spd;
        const swerve = b.spinX * 65 * subDt;
        b.vx += nx * swerve;
        b.vy += ny * swerve;
      }

      // Rolling friction deceleration
      if (spd > 0.001) {
        const decel = terrain.friction * TABLE_GRAVITY * subDt;
        if (decel >= spd && Math.hypot(terrain.ax, terrain.ay) < 5) {
          b.vx = 0;
          b.vy = 0;
          b.spinX = 0;
          b.spinY = 0;
        } else {
          const factor = Math.max(0, spd - decel) / spd;
          b.vx *= factor;
          b.vy *= factor;
        }
      }

      // Spin decay (sand strips spin quickly)
      const spinDecay = terrain.surface === 'sand' ? Math.exp(-8 * subDt) : Math.exp(-1.4 * subDt);
      b.spinX *= spinDecay;
      b.spinY *= spinDecay;

      b.x += b.vx * subDt;
      b.y += b.vy * subDt;

      // World boundary safety clamp
      const pad = b.radius + 10;
      if (b.x < pad) {
        b.x = pad;
        if (b.vx < 0) b.vx = -b.vx * 0.82;
      } else if (b.x > WORLD_WIDTH - pad) {
        b.x = WORLD_WIDTH - pad;
        if (b.vx > 0) b.vx = -b.vx * 0.82;
      }
      if (b.y < pad) {
        b.y = pad;
        if (b.vy < 0) b.vy = -b.vy * 0.82;
      } else if (b.y > WORLD_HEIGHT - pad) {
        b.y = WORLD_HEIGHT - pad;
        if (b.vy > 0) b.vy = -b.vy * 0.82;
      }
    }

    // 3. Ball-Ball collisions
    for (let i = 0; i < world.balls.length; i++) {
      const a = world.balls[i];
      if (!a.active) continue;
      for (let j = i + 1; j < world.balls.length; j++) {
        const b = world.balls[j];
        if (!b.active) continue;
        const impact = resolveBallBall(a, b);
        if (impact > 5) {
          events.push({
            type: 'ballHit',
            a,
            b,
            impact,
            x: (a.x + b.x) * 0.5,
            y: (a.y + b.y) * 0.5,
          });
        }
      }
    }

    // 4. Ball vs Walls, Slingshots, Bumpers, Flippers, Drop Targets, Spinners, Pins, Pockets, Cup
    for (let i = 0; i < world.balls.length; i++) {
      const b = world.balls[i];
      if (!b.active) continue;

      // Walls & Slingshots
      for (let w = 0; w < world.walls.length; w++) {
        const seg = world.walls[w];
        const res = resolveBallSegment(b, seg, bumperScale);
        if (res.hit) {
          if (res.isSlingshot) {
            events.push({
              type: 'slingshot',
              ball: b,
              seg,
              impact: res.impactSpeed,
              x: b.x,
              y: b.y,
            });
          } else if (res.impactSpeed > 18) {
            events.push({ type: 'railHit', ball: b, impact: res.impactSpeed, x: b.x, y: b.y });
          }
        }
      }

      // Pop Bumpers
      for (let k = 0; k < world.bumpers.length; k++) {
        const bmp = world.bumpers[k];
        const impact = resolveBallBumper(b, bmp, bumperScale);
        if (impact > 0) {
          events.push({ type: 'bumper', ball: b, bumper: bmp, impact, x: bmp.x, y: bmp.y });
        }
      }

      // Flippers
      for (let k = 0; k < world.flippers.length; k++) {
        const fl = world.flippers[k];
        const res = resolveBallFlipper(b, fl);
        if (res.hit && res.impulse > 20) {
          events.push({
            type: 'flipperHit',
            ball: b,
            flipper: fl,
            impulse: res.impulse,
            x: b.x,
            y: b.y,
          });
        }
      }

      // Drop Targets
      for (let k = 0; k < world.dropTargets.length; k++) {
        const dtgt = world.dropTargets[k];
        if (resolveBallDropTarget(b, dtgt)) {
          events.push({ type: 'dropTarget', ball: b, target: dtgt, x: b.x, y: b.y });
        }
      }

      // Spinners
      for (let k = 0; k < world.spinners.length; k++) {
        const sp = world.spinners[k];
        if (evaluateBallSpinner(b, sp)) {
          events.push({ type: 'spinner', ball: b, spinner: sp, x: b.x, y: b.y });
        }
      }

      // Bowling Pins
      for (let k = 0; k < world.pins.length; k++) {
        const pin = world.pins[k];
        if (resolveBallPin(b, pin, tipScale)) {
          events.push({ type: 'pinDown', pin, byBall: b, x: pin.x, y: pin.y });
        }
      }

      // Pool Pockets
      const pocket = evaluatePoolPockets(b, world.pockets, radiusScale);
      if (pocket) {
        b.active = false;
        b.vx = 0;
        b.vy = 0;
        events.push({ type: 'pocket', ball: b, pocket, x: pocket.x, y: pocket.y });
        continue;
      }

      // Golf Cup
      if (world.cup) {
        const cupRes = evaluateGolfCup(b, world.cup, subDt, captureSpeed, radiusScale);
        if (cupRes === 'captured') {
          b.active = false;
          b.x = world.cup.x;
          b.y = world.cup.y;
          b.vx = 0;
          b.vy = 0;
          events.push({
            type: 'cupCapture',
            ball: b,
            cup: world.cup,
            x: world.cup.x,
            y: world.cup.y,
          });
        } else if (cupRes === 'lipout' && step === 0) {
          events.push({
            type: 'cupLipout',
            ball: b,
            cup: world.cup,
            x: world.cup.x,
            y: world.cup.y,
          });
        }
      }
    }

    // 5. Update tumbling bowling pins & cascades
    const cascaded = updateTumblingPins(world.pins, world.walls, subDt, tipScale);
    for (let i = 0; i < cascaded.length; i++) {
      events.push({
        type: 'pinDown',
        pin: cascaded[i],
        byBall: null,
        x: cascaded[i].x,
        y: cascaded[i].y,
      });
    }
  }

  return events;
}

/**
 * Returns true if all active balls and tumbling pins have settled to rest.
 */
export function isWorldSettled(world) {
  for (let i = 0; i < world.balls.length; i++) {
    const b = world.balls[i];
    if (!b.active) continue;
    const spd = Math.hypot(b.vx, b.vy);
    const terrain = sampleTerrain(b.x, b.y, world.zones, 1.0);
    if (spd > SLEEP_SPEED || Math.hypot(terrain.ax, terrain.ay) > 25) {
      return false;
    }
  }
  for (let i = 0; i < world.pins.length; i++) {
    if (world.pins[i].state === 'tumbling') return false;
  }
  return true;
}

/**
 * Predicts the Cue Ball's aim trajectory for the live Aim Overlay.
 * Simulates a lightweight phantom ball with wall reflections and first-ball ghost contact.
 */
export function predictTrajectory(cueBall, vx, vy, spinX, world, options = {}) {
  const maxBounces = options.maxBounces ?? 1;
  const maxLength = options.maxLength ?? 420;
  const points = [{ x: cueBall.x, y: cueBall.y }];

  const phantom = {
    active: true,
    x: cueBall.x,
    y: cueBall.y,
    vx,
    vy,
    spinX,
    spinY: 0,
    radius: cueBall.radius,
    kind: 'cue',
  };

  let traveled = 0;
  let bounces = 0;
  let ghostHit = null;
  const stepDt = 1 / 120;

  for (let iter = 0; iter < 180 && traveled < maxLength; iter++) {
    const prevX = phantom.x;
    const prevY = phantom.y;

    const spd = Math.hypot(phantom.vx, phantom.vy);
    if (spd < 15) break;

    if (Math.abs(phantom.spinX) > 0.04) {
      const nx = -phantom.vy / spd;
      const ny = phantom.vx / spd;
      phantom.vx += nx * phantom.spinX * 65 * stepDt;
      phantom.vy += ny * phantom.spinX * 65 * stepDt;
    }

    phantom.x += phantom.vx * stepDt;
    phantom.y += phantom.vy * stepDt;
    traveled += Math.hypot(phantom.x - prevX, phantom.y - prevY);

    // Check first hit against any active object ball/puck
    let hitObj = false;
    for (let i = 0; i < world.balls.length; i++) {
      const ob = world.balls[i];
      if (!ob.active || ob.id === cueBall.id) continue;
      const dx = ob.x - phantom.x;
      const dy = ob.y - phantom.y;
      const minDist = phantom.radius + ob.radius;
      if (dx * dx + dy * dy <= minDist * minDist) {
        const dist = Math.hypot(dx, dy) || 1;
        ghostHit = {
          x: phantom.x,
          y: phantom.y,
          targetX: ob.x,
          targetY: ob.y,
          nx: dx / dist,
          ny: dy / dist,
        };
        hitObj = true;
        break;
      }
    }
    if (hitObj) {
      points.push({ x: phantom.x, y: phantom.y });
      break;
    }

    // Check walls
    for (let w = 0; w < world.walls.length; w++) {
      const res = resolveBallSegment(phantom, world.walls[w], 1.0);
      if (res.hit) {
        bounces++;
        points.push({ x: phantom.x, y: phantom.y });
        if (bounces > maxBounces) {
          return { points, ghostHit };
        }
        break;
      }
    }

    if (iter % 3 === 0) {
      points.push({ x: phantom.x, y: phantom.y });
    }
  }

  return { points, ghostHit };
}
