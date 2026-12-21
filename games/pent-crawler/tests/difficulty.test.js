import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DIFFICULTY_LEVELS,
  DEFAULT_DIFFICULTY,
  getDifficultyConfig,
  DIFFICULTY_PRESETS,
} from '../src/difficultyConfig.js';
import { scaleEnemyStats } from '../src/gameplay/enemies.js';

test('grade-10 (Normal) matches the exact original Pent-Crawler baseline', () => {
  const normal = getDifficultyConfig(DEFAULT_DIFFICULTY);
  assert.equal(normal.id, 'grade-10');
  assert.equal(normal.enemyHpMult, 1);
  assert.equal(normal.enemyDmgMult, 1);
  assert.equal(normal.enemySpeedMult, 1);
  assert.equal(normal.enemyWindupMult, 1);
  assert.equal(normal.enemyAttackCdMult, 1);
  assert.equal(normal.enemyBoltSpeedMult, 1);
  assert.equal(normal.heroManaRegenMult, 1);
  assert.equal(normal.heroInvulnTime, 0.25);
  assert.equal(normal.xpGainMult, 1);
  assert.equal(normal.sanctuaryHealMult, 1);
});

test('all 11 difficulty tiers are valid, finite, and strictly monotonic', () => {
  assert.equal(DIFFICULTY_LEVELS.length, 11);
  const configs = DIFFICULTY_LEVELS.map((l) => DIFFICULTY_PRESETS[l.id]);

  // Increasing knobs (harder as rank 3 -> 13)
  const incKnobs = ['enemyHpMult', 'enemyDmgMult', 'enemySpeedMult', 'enemyBoltSpeedMult'];
  // Decreasing knobs (more forgiving at Grade 3, tighter at Insane)
  const decKnobs = [
    'enemyWindupMult',
    'enemyAttackCdMult',
    'heroManaRegenMult',
    'heroInvulnTime',
    'xpGainMult',
    'sanctuaryHealMult',
  ];

  for (let i = 0; i < configs.length; i++) {
    const c = configs[i];
    for (const k of [...incKnobs, ...decKnobs]) {
      assert.ok(Number.isFinite(c[k]) && c[k] > 0, `${c.id}.${k} must be positive finite`);
    }
    if (i > 0) {
      const prev = configs[i - 1];
      for (const k of incKnobs) {
        assert.ok(c[k] >= prev[k], `${k} regressed from ${prev.id} (${prev[k]}) to ${c.id} (${c[k]})`);
      }
      for (const k of decKnobs) {
        assert.ok(c[k] <= prev[k], `${k} regressed from ${prev.id} (${prev[k]}) to ${c.id} (${c[k]})`);
      }
    }
  }

  // Grade 3 vs Normal vs Insane enemy stat sanity at depth 3
  const g3 = scaleEnemyStats('brute', 3, getDifficultyConfig('grade-3'));
  const g10 = scaleEnemyStats('brute', 3, getDifficultyConfig('grade-10'));
  const ins = scaleEnemyStats('brute', 3, getDifficultyConfig('insane'));
  assert.ok(g3.maxHp < g10.maxHp && g10.maxHp < ins.maxHp);
  assert.ok(g3.damage < g10.damage && g10.damage < ins.damage);
  assert.ok(g3.xp > g10.xp && g10.xp > ins.xp);
});
