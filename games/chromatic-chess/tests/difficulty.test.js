import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIFFICULTY_CONFIGS, getDifficultyConfig } from '../src/difficultyConfig.js';
import { DIFFICULTY_LEVELS, normalizeDifficulty } from '../src/difficultySync.js';

test('11-level difficulty calibration is monotonic and anchored at grade-10', () => {
  assert.equal(DIFFICULTY_LEVELS.length, 11);
  let prevDepth = 0;
  let prevNodes = 0;
  let prevJitter = Infinity;
  let prevBlunder = Infinity;

  for (const level of DIFFICULTY_LEVELS) {
    const cfg = DIFFICULTY_CONFIGS[level.id];
    assert.ok(cfg, `Missing config for ${level.id}`);
    assert.ok(cfg.maxDepth >= prevDepth, `${level.id} maxDepth must be non-decreasing`);
    assert.ok(cfg.maxNodes > prevNodes, `${level.id} maxNodes must be strictly increasing`);
    assert.ok(cfg.jitterCp <= prevJitter, `${level.id} jitterCp must be non-increasing`);
    assert.ok(cfg.blunderChance <= prevBlunder, `${level.id} blunderChance must be non-increasing`);
    prevDepth = cfg.maxDepth;
    prevNodes = cfg.maxNodes;
    prevJitter = cfg.jitterCp;
    prevBlunder = cfg.blunderChance;
  }

  const normal = getDifficultyConfig('normal');
  assert.equal(normal.id, 'grade-10');
  assert.equal(normalizeDifficulty('unknown'), 'grade-10');
});
