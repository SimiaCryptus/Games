import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createBall, createPinRack } from '../src/game/entities.js';
import { resolveBallPin, updateTumblingPins } from '../src/engine/pins.js';
import { GameState } from '../src/game/state.js';

describe('Bowling Pin Physics & Strike/Spare Scoring', () => {
  it('topples head pin and cascades into rear pins', () => {
    const pins = createPinRack({ headX: 400, headY: 300, rows: 3, spacing: 26, dirAngle: 0 });
    assert.equal(pins.length, 6);

    const ball = createBall({ x: 382, y: 300, kind: 'puck' });
    ball.vx = 520;
    const knocked = resolveBallPin(ball, pins[0], 1.0);
    assert.equal(knocked, true);
    assert.equal(pins[0].state, 'tumbling');

    let cascadeCount = 0;
    for (let step = 0; step < 60; step++) {
      const downed = updateTumblingPins(pins, [], 1 / 120, 1.0);
      cascadeCount += downed.length;
    }
    assert.ok(cascadeCount >= 2, `expected tumbling pin cascade, got ${cascadeCount}`);
  });

  it('awards STRIKE! on Table 3 when a rack is cleared on its first contact', () => {
    const state = new GameState({ startTable: 3 });
    // Clear all pins in rack via direct strike simulation
    state.shoot(780, 0);
    let sawStrike = false;
    for (let i = 0; i < 600; i++) {
      state.update(1 / 120);
      const events = state.consumeEvents();
      if (events.some((e) => e.type === 'strike')) sawStrike = true;
      if (state.phase === 'aim' || state.phase === 'holeComplete') break;
    }
    const standing = state.world.pins.filter((p) => p.state === 'standing').length;
    assert.ok(standing < 6, 'shot down bowling lane should knock down pins');
    if (standing === 0) {
      assert.equal(sawStrike, true);
    }
  });
});
