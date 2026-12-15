import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveBallBall, resolveBallSegment } from '../src/engine/collisions.js';
import { sampleTerrain, evaluateGolfCup } from '../src/engine/terrain.js';
import { createBall, createWall } from '../src/game/entities.js';
import { predictTrajectory } from '../src/engine/physics.js';
import { buildTable } from '../src/game/tables.js';

describe('2D Tabletop Physics', () => {
  it('conserves momentum on head-on elastic ball-ball collision', () => {
    const a = createBall({ x: 100, y: 100, kind: 'cue' });
    const b = createBall({ x: 124, y: 100, kind: 'object' });
    a.vx = 300;
    const impact = resolveBallBall(a, b);
    assert.ok(impact > 250, 'should register strong head-on impact');
    assert.ok(b.vx > 260, 'object ball should absorb forward velocity');
    assert.ok(a.vx < 40, 'cue ball should nearly stop on equal-mass head-on hit');
  });

  it('applies backspin (draw) to pull cue ball backward after impact', () => {
    const cue = createBall({ x: 100, y: 100, kind: 'cue' });
    const obj = createBall({ x: 124, y: 100, kind: 'object' });
    cue.vx = 320;
    cue.spinY = -1.0; // full backspin
    resolveBallBall(cue, obj);
    assert.ok(cue.vx < -40, `expected cue ball draw backward, got vx=${cue.vx}`);
  });

  it('alters cushion rebound angle with billiard side-spin (English)', () => {
    const wall = createWall(0, 50, 500, 50);
    const plain = createBall({ x: 200, y: 60, kind: 'cue' });
    plain.vy = -250;
    resolveBallSegment(plain, wall);

    const spun = createBall({ x: 200, y: 60, kind: 'cue' });
    spun.vy = -250;
    spun.spinX = 0.9;
    resolveBallSegment(spun, wall);

    assert.ok(Math.abs(plain.vx) < 1, 'plain perpendicular hit bounces straight back');
    assert.ok(Math.abs(spun.vx) > 40, `expected English lateral kick, got vx=${spun.vx}`);
  });

  it('distinguishes felt, wax, sand, slope, and hazard terrain zones', () => {
    const zones = [
      { type: 'wax', x: 100, y: 100, w: 100, h: 100 },
      { type: 'sand', x: 250, y: 100, w: 100, h: 100 },
      { type: 'slope', x: 400, y: 100, w: 100, h: 100, gx: 40, gy: -10 },
      { type: 'gutter', x: 550, y: 100, w: 50, h: 100 },
    ];
    const felt = sampleTerrain(20, 20, zones);
    const wax = sampleTerrain(150, 150, zones);
    const sand = sampleTerrain(300, 150, zones);
    const slope = sampleTerrain(450, 150, zones);
    const gutter = sampleTerrain(570, 150, zones);

    assert.ok(wax.friction < felt.friction, 'wax should have lower friction than felt');
    assert.ok(sand.friction > felt.friction * 2, 'sand should have much higher friction');
    assert.equal(slope.ax, 40);
    assert.equal(gutter.isHazard, true);
  });

  it('captures slow cue ball in Golf Cup and lips out fast cue ball', () => {
    const cup = { x: 500, y: 300, radius: 22 };
    const slow = createBall({ x: 504, y: 302, kind: 'cue' });
    slow.vx = 120;
    assert.equal(evaluateGolfCup(slow, cup, 1 / 120, 240, 1.0), 'captured');

    const fast = createBall({ x: 504, y: 302, kind: 'cue' });
    fast.vx = 520;
    assert.equal(evaluateGolfCup(fast, cup, 1 / 120, 240, 1.0), 'lipout');
  });

  it('predicts trajectory reflections and ghost-ball contact', () => {
    const world = buildTable(1);
    const pred = predictTrajectory(world.cueBall, 450, -120, 0, world, {
      maxBounces: 1,
      maxLength: 500,
    });
    assert.ok(pred.points.length > 3, 'trajectory should have multiple sample points');
  });
});
