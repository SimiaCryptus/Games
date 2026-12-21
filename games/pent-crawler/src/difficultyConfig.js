/**
 * Pent-Crawler 11-level difficulty calibration table.
 *
 * Maps the canonical Cognotik difficulty scale (`grade-3`..`grade-10` [Normal],
 * `hard`, `very-hard`, `insane`) onto Pent-Crawler's action-RPG combat & pacing.
 *
 * Design invariants:
 *   1. Anchor: `grade-10` (Grade 10 (Normal)) matches Pent-Crawler's exact original
 *      Normal baseline (1.0x multipliers, 0.25s post-hit invulnerability) so default
 *      gameplay experiences zero regression.
 *   2. Non-adaptive leveling preserved: pent difficulty levels remain strictly fixed
 *      by exact minimum walk distance d from Origin. This table calibrates global
 *      combat intensity, telegraph windows, and pacing without dynamic level scaling.
 *   3. Monotonicity: every knob progresses monotonically from `grade-3` (rank 3)
 *      to `insane` (rank 13).
 */

import {
  DIFFICULTY_LEVELS,
  DEFAULT_DIFFICULTY,
  normalizeDifficulty,
  describeDifficulty,
  interpolateDifficulty,
} from './difficultySync.js';

export { DIFFICULTY_LEVELS, DEFAULT_DIFFICULTY, normalizeDifficulty, describeDifficulty };

function roundTo(value, decimals = 3) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Compute calibrated Pent-Crawler gameplay parameters for any canonical ID,
 * alias, numeric rank (3-13), or info object.
 */
export function getDifficultyConfig(levelOrId = DEFAULT_DIFFICULTY) {
  const info = describeDifficulty(levelOrId);
  const id = info.id;

  return Object.freeze({
    id,
    label: info.label,
    shortLabel: info.shortLabel,
    rank: info.rank,
    tier: info.tier,

    // Enemy HP multiplier (0.58 at Grade 3; 1.0 at Normal; 1.55 at Insane)
    enemyHpMult: roundTo(interpolateDifficulty(0.58, 1.0, 1.55, id)),

    // Enemy damage multiplier (0.52 at Grade 3; 1.0 at Normal; 1.60 at Insane)
    enemyDmgMult: roundTo(interpolateDifficulty(0.52, 1.0, 1.6, id)),

    // Enemy movement speed multiplier (0.68 at Grade 3; 1.0 at Normal; 1.28 at Insane)
    enemySpeedMult: roundTo(interpolateDifficulty(0.68, 1.0, 1.28, id)),

    // Enemy attack telegraph windup duration multiplier (1.65 at Grade 3; 1.0 at Normal; 0.72 at Insane)
    enemyWindupMult: roundTo(interpolateDifficulty(1.65, 1.0, 0.72, id)),

    // Enemy cooldown between attacks multiplier (1.50 at Grade 3; 1.0 at Normal; 0.75 at Insane)
    enemyAttackCdMult: roundTo(interpolateDifficulty(1.5, 1.0, 0.75, id)),

    // Enemy projectile speed multiplier (0.68 at Grade 3; 1.0 at Normal; 1.32 at Insane)
    enemyBoltSpeedMult: roundTo(interpolateDifficulty(0.68, 1.0, 1.32, id)),

    // Hero passive mana regeneration multiplier (1.45 at Grade 3; 1.0 at Normal; 0.82 at Insane)
    heroManaRegenMult: roundTo(interpolateDifficulty(1.45, 1.0, 0.82, id)),

    // Post-hit invulnerability window in seconds (0.55s at Grade 3; 0.25s at Normal; 0.15s at Insane)
    heroInvulnTime: roundTo(interpolateDifficulty(0.55, 0.25, 0.15, id), 2),

    // XP gain multiplier (1.40 at Grade 3; 1.0 at Normal; 0.85 at Insane)
    xpGainMult: roundTo(interpolateDifficulty(1.4, 1.0, 0.85, id)),

    // Home & Origin Shrine sanctuary heal speed multiplier (1.60 at Grade 3; 1.0 at Normal; 0.75 at Insane)
    sanctuaryHealMult: roundTo(interpolateDifficulty(1.6, 1.0, 0.75, id)),
  });
}

export const DIFFICULTY_PRESETS = Object.freeze(
  Object.fromEntries(DIFFICULTY_LEVELS.map((lvl) => [lvl.id, getDifficultyConfig(lvl.id)]))
);
