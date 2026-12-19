import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTY_TIERS, getDifficultyConfig } from '../src/difficultyConfig.js';

describe('11-Level Difficulty Calibration', () => {
  it('defines all 11 canonical tiers anchored at grade-10', () => {
    assert.equal(DIFFICULTY_TIERS.length, 11);
    const normal = getDifficultyConfig('grade-10');
    assert.equal(normal.id, 'grade-10');
    assert.equal(normal.clutchSize, 8);
    assert.equal(normal.inbreedingStart, 0.35);
  });

  it('tightens clutch size, inbreeding onset, and commission tolerance monotonically', () => {
    const configs = DIFFICULTY_TIERS.map((id) => getDifficultyConfig(id));
    for (let i = 1; i < configs.length; i++) {
      assert.ok(configs[i].clutchSize <= configs[i - 1].clutchSize);
      assert.ok(configs[i].inbreedingStart <= configs[i - 1].inbreedingStart);
      assert.ok(configs[i].commissionTolerance <= configs[i - 1].commissionTolerance);
      assert.ok(configs[i].mutationRate <= configs[i - 1].mutationRate);
    }
  });
});
