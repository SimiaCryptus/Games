import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateShuffleboardZones, evaluateGolfPar } from '../src/game/scoringZones.js';
import { createBall, createShuffleZone } from '../src/game/entities.js';
import { TABLE_CATALOG, buildTable } from '../src/game/tables.js';
import { GameState } from '../src/game/state.js';

describe('Shuffleboard, Golf Par, & 10-Table Grand Circuit', () => {
  it('scores resting shuffleboard pucks and doubles Hanger edge pucks', () => {
    const zones = [
      createShuffleZone({ x: 500, y: 200, w: 100, h: 160, points: 20 }),
      createShuffleZone({ x: 600, y: 200, w: 60, h: 160, points: 50, hangerEdge: 'right' }),
    ];
    const normalPuck = createBall({ x: 540, y: 260, kind: 'puck' });
    const hangerPuck = createBall({ x: 652, y: 280, kind: 'puck' }); // within radius*0.85 of 660
    const cueBall = createBall({ x: 650, y: 240, kind: 'cue' }); // cue ball ignored for zone score

    const res = evaluateShuffleboardZones([cueBall, normalPuck, hangerPuck], zones);
    assert.equal(res.entries.length, 2);
    assert.equal(res.totalPoints, 20 + 100);
    assert.equal(res.entries[1].isHanger, true);
  });

  it('computes accurate Golf Par labels and multipliers', () => {
    assert.equal(evaluateGolfPar(1, 3).label, 'HOLE-IN-ONE!');
    assert.equal(evaluateGolfPar(1, 3).multiplier, 2.5);
    assert.equal(evaluateGolfPar(2, 4).label, 'EAGLE!');
    assert.equal(evaluateGolfPar(2, 3).label, 'BIRDIE!');
    assert.equal(evaluateGolfPar(3, 3).label, 'PAR');
    assert.equal(evaluateGolfPar(4, 3).label, 'BOGEY');
  });

  it('builds all 10 Grand Circuit tables plus Endless Tour (Table 11+)', () => {
    assert.equal(TABLE_CATALOG.length, 10);
    for (let i = 1; i <= 12; i++) {
      const world = buildTable(i);
      assert.ok(world.cueBall && world.cueBall.kind === 'cue');
      assert.ok(world.cup, `table ${i} should have a Golf Cup`);
      assert.ok(world.walls.length >= 4, `table ${i} should have boundary walls`);
    }
    const endless = buildTable(11);
    assert.ok(endless.name.includes('+1'), 'Endless Tour table should show loop suffix');
  });

  it('triggers Chromatic Multiball when all Drop Targets in a bank are cleared', () => {
    const state = new GameState({ startTable: 8 });
    const initialBallCount = state.world.balls.length;
    assert.equal(state.world.dropTargets.length, 3);

    // Manually drop 2 targets and hit the 3rd via physics event handling
    state.world.dropTargets[0].dropped = true;
    state.world.dropTargets[1].dropped = true;
    state.world.dropTargets[2].dropped = true;
    state._handlePhysicsEvents([
      {
        type: 'dropTarget',
        ball: state.world.cueBall,
        target: state.world.dropTargets[2],
        x: 540,
        y: 96,
      },
    ]);

    assert.equal(state.world.balls.length, initialBallCount + 2);
    assert.ok(
      state.world.balls.some((b) => b.kind === 'multiball'),
      'should spawn silver multiballs'
    );
  });
});
