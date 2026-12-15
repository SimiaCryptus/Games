import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTY_TIERS, getDifficultyConfig } from '../src/difficultyConfig.js';

describe('11-Level Difficulty Calibration', () => {
  it('defines all 11 tiers anchored at grade-10 (Normal)', () => {
    assert.equal(DIFFICULTY_TIERS.length, 11);
    const normal = getDifficultyConfig('grade-10');
    assert.equal(normal.id, 'grade-10');
    assert.equal(normal.label, 'Normal');
    assert.equal(normal.parBonus, 0);
    assert.equal(normal.pocketRadiusScale, 1.0);
    assert.equal(normal.slopeScale, 1.0);
  });

  it('scales monotonically across all 11 tiers from grade-3 to insane', () => {
    let prevCupSpeed = Infinity;
    let prevPocketScale = Infinity;
    let prevSlopeScale = 0;

    for (const id of DIFFICULTY_TIERS) {
      const cfg = getDifficultyConfig(id);
      assert.ok(cfg.cupCaptureSpeed <= prevCupSpeed, `cupCaptureSpeed monotonic at ${id}`);
      assert.ok(cfg.pocketRadiusScale <= prevPocketScale, `pocketRadiusScale monotonic at ${id}`);
      assert.ok(cfg.slopeScale >= prevSlopeScale, `slopeScale monotonic at ${id}`);
      prevCupSpeed = cfg.cupCaptureSpeed;
      prevPocketScale = cfg.pocketRadiusScale;
      prevSlopeScale = cfg.slopeScale;
    }
  });
});
