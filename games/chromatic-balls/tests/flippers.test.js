import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createBall, createFlipper, createBumper } from '../src/game/entities.js';
import { updateFlipper, resolveBallFlipper } from '../src/engine/flippers.js';
import { resolveBallBumper } from '../src/engine/collisions.js';

describe('Pinball Flippers & Pop Bumpers', () => {
  it('swings flipper upward when pressed and returns to rest when released', () => {
    const fl = createFlipper({ x: 380, y: 520, side: 'left', length: 82 });
    const rest = fl.angle;
    for (let i = 0; i < 15; i++) updateFlipper(fl, 1 / 120, true);
    assert.ok(fl.angle < rest, 'left flipper should swing upward (negative angle)');
    for (let i = 0; i < 30; i++) updateFlipper(fl, 1 / 120, false);
    assert.ok(Math.abs(fl.angle - rest) < 0.05, 'flipper should return to rest angle');
  });

  it('bats a ball upward with tangential tip impulse when swinging', () => {
    const fl = createFlipper({ x: 380, y: 520, side: 'left', length: 82 });
    updateFlipper(fl, 1 / 120, true); // sets negative omega (upward swing)
    const ball = createBall({ x: 435, y: 522, kind: 'cue' });
    ball.vy = 110;
    const res = resolveBallFlipper(ball, fl);
    assert.equal(res.hit, true);
    assert.ok(ball.vy < -150, `expected strong upward bat, got vy=${ball.vy}`);
  });

  it('kicks a ball radially outward from a Pop Bumper and sets flash', () => {
    const bumper = createBumper(500, 200, 25, 380);
    const ball = createBall({ x: 534, y: 200, kind: 'cue' });
    ball.vx = -180;
    const impact = resolveBallBumper(ball, bumper, 1.0);
    assert.ok(impact > 0);
    assert.ok(ball.vx > 300, `expected strong bumper kick right, got vx=${ball.vx}`);
    assert.equal(bumper.flash, 1.0);
  });
});
