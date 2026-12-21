// enemies.js
// 4 enemy archetypes with strict non-adaptive depth scaling, telegraphed attacks,
// and permanent death + gear drops.

import { enemyXpReward } from '../config.js';

export const ENEMY_ARCHETYPES = Object.freeze({
  skirmisher: {
    label: 'Pent-Wisp',
    baseHp: 34,
    baseDmg: 9,
    speed: 4.9,
    radius: 0.6,
    attackRange: 1.9,
    attackWindup: 0.35,
    attackCooldown: 1.05,
    colorDay: 0xea580c,
    colorNight: 0xf43f5e,
    ranged: false,
  },
  brute: {
    label: 'Obsidian Brute',
    baseHp: 64,
    baseDmg: 16,
    speed: 3.1,
    radius: 0.92,
    attackRange: 2.5,
    attackWindup: 0.58,
    attackCooldown: 1.65,
    colorDay: 0xb91c1c,
    colorNight: 0xa855f7,
    ranged: false,
  },
  caster: {
    label: 'Star-Caster',
    baseHp: 38,
    baseDmg: 12,
    speed: 3.3,
    radius: 0.65,
    attackRange: 10.5,
    preferredDist: 7.5,
    attackWindup: 0.55,
    attackCooldown: 2.0,
    colorDay: 0x0284c7,
    colorNight: 0x38bdf8,
    ranged: true,
  },
  guardian: {
    label: 'Shrine Guardian',
    baseHp: 115,
    baseDmg: 20,
    speed: 3.5,
    radius: 1.15,
    attackRange: 3.1,
    attackWindup: 0.62,
    attackCooldown: 1.75,
    colorDay: 0xd97706,
    colorNight: 0xf59e0b,
    ranged: true,
    isGuardian: true,
  },
});

export function scaleEnemyStats(type, depth, diffCfg = null) {
  const arch = ENEMY_ARCHETYPES[type] || ENEMY_ARCHETYPES.skirmisher;
  const d = Math.max(1, depth | 0);
  const hpMult =
    (1 + 0.42 * (d - 1) + 0.08 * (d - 1) * (d - 1)) * (diffCfg?.enemyHpMult ?? 1.0);
  const dmgMult =
    (1 + 0.32 * (d - 1) + 0.04 * (d - 1) * (d - 1)) * (diffCfg?.enemyDmgMult ?? 1.0);
  const xpMult = diffCfg?.xpGainMult ?? 1.0;
  return {
    maxHp: Math.max(1, Math.round(arch.baseHp * hpMult)),
    damage: Math.max(1, Math.round(arch.baseDmg * dmgMult)),
    xp: Math.max(1, Math.round(enemyXpReward(d, !!arch.isGuardian) * xpMult)),
  };
}

// Fraction of maxHp enemies recover per second while in stasis (outside active pent)
export const ENEMY_STASIS_HEAL_RATE = 0.04;

/**
 * Instantiate live enemies for the active pent, skipping any permanently killed slots.
 * Restores remembered (x, z) positions and applies stasis healing over elapsed time.
 */
export function spawnPentEnemies(
  layout,
  pentState,
  diffCfg = null,
  nowMs = Date.now(),
  stasisHealRate = ENEMY_STASIS_HEAL_RATE
) {
  const killed = new Set(pentState?.killedEnemies || []);
  const savedMap = pentState?.savedEnemies || {};
  const speedMult = diffCfg?.enemySpeedMult ?? 1.0;
  const out = [];
  for (const sp of layout.enemySpawns) {
    if (killed.has(sp.slot)) continue;
    const arch = ENEMY_ARCHETYPES[sp.type];
    const scaled = scaleEnemyStats(sp.type, sp.depth, diffCfg);
    const saved = savedMap[sp.slot];

    let x = sp.x;
    let z = sp.z;
    let hp = scaled.maxHp;
    if (saved) {
      x = saved.x;
      z = saved.z;
      const elapsedSec = Math.max(0, (nowMs - (saved.savedAt || nowMs)) / 1000);
      const healed = scaled.maxHp * stasisHealRate * elapsedSec;
      hp = Math.min(scaled.maxHp, Math.max(1, Math.round((saved.hp ?? scaled.maxHp) + healed)));
    }

    out.push({
      slot: sp.slot,
      type: sp.type,
      label: arch.label,
      depth: sp.depth,
      isGuardian: !!arch.isGuardian,
      x,
      z,
      vx: 0,
      vz: 0,
      radius: arch.radius,
      speed: arch.speed * (layout.coord.sigma === 1 ? 1.06 : 1.0) * speedMult,
      maxHp: scaled.maxHp,
      hp,
      damage: scaled.damage,
      xp: scaled.xp,
      carriedItem: sp.carriedItem,
      facing: 0,
      state: 'idle', // 'idle' | 'chase' | 'windup' | 'recover'
      stateTimer: 0,
      attackCd: (0.5 + (sp.slot % 3) * 0.25) * (diffCfg?.enemyAttackCdMult ?? 1.0),
      radialCd: 3.0 * (diffCfg?.enemyAttackCdMult ?? 1.0),
      hurtFlash: 0,
      telegraphPos: null,
      alive: true,
    });
  }
  return out;
}

/**
 * Proportionally re-scale live enemies when difficulty changes mid-room.
 */
export function applyDifficultyToLiveEnemies(enemies, layout, diffCfg) {
  if (!diffCfg) return;
  for (const e of enemies) {
    if (!e.alive) continue;
    const arch = ENEMY_ARCHETYPES[e.type];
    const scaled = scaleEnemyStats(e.type, e.depth, diffCfg);
    const ratio = e.maxHp > 0 ? e.hp / e.maxHp : 1;
    e.maxHp = scaled.maxHp;
    e.hp = Math.max(1, Math.round(ratio * e.maxHp));
    e.damage = scaled.damage;
    e.xp = scaled.xp;
    e.speed = arch.speed * (layout.coord.sigma === 1 ? 1.06 : 1.0) * diffCfg.enemySpeedMult;
  }
}

/**
 * Advance AI & movement for all live enemies in the active pent.
 * Emits enemy attack events (melee hits or projectile spawns) to `events`.
 */
export function updateEnemies(dt, enemies, hero, layout, events, diffCfg = null) {
  const allColliders = [...layout.obstacles, ...layout.cornerPillars];
  const apothem = layout.apothem;
  const windupMult = diffCfg?.enemyWindupMult ?? 1.0;
  const cdMult = diffCfg?.enemyAttackCdMult ?? 1.0;
  const boltSpeedMult = diffCfg?.enemyBoltSpeedMult ?? 1.0;

  for (const e of enemies) {
    if (!e.alive) continue;
    const arch = ENEMY_ARCHETYPES[e.type];
    e.hurtFlash = Math.max(0, e.hurtFlash - dt);
    e.attackCd = Math.max(0, e.attackCd - dt);
    e.radialCd = Math.max(0, e.radialCd - dt);

    // Apply knockback velocity damping
    if (Math.hypot(e.vx, e.vz) > 0.05) {
      e.x += e.vx * dt;
      e.z += e.vz * dt;
      const damp = Math.exp(-8.5 * dt);
      e.vx *= damp;
      e.vz *= damp;
    } else {
      e.vx = 0;
      e.vz = 0;
    }

    const dx = hero.x - e.x;
    const dz = hero.z - e.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    e.facing = Math.atan2(dz, dx);

    if (e.state === 'windup') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        // Execute telegraphed attack
        if (e.isGuardian && e.telegraphPos?.mode === 'radial') {
          for (let i = 0; i < 5; i++) {
            const a = e.facing + (i * 2 * Math.PI) / 5;
            events.push({
              type: 'enemyBolt',
              x: e.x,
              z: e.z,
              dx: Math.cos(a),
              dz: Math.sin(a),
              speed: 10.5 * boltSpeedMult,
              damage: Math.round(e.damage * 0.85),
              color: 0xf59e0b,
            });
          }
          e.radialCd = 4.2 * cdMult;
        } else if (arch.ranged && !e.isGuardian) {
          events.push({
            type: 'enemyBolt',
            x: e.x,
            z: e.z,
            dx: dx / dist,
            dz: dz / dist,
            speed: 11.5 * boltSpeedMult,
            damage: e.damage,
            color: 0x38bdf8,
          });
        } else {
          // Melee strike check
          if (dist <= arch.attackRange + 0.75) {
            events.push({
              type: 'enemyMeleeHit',
              enemy: e,
              damage: e.damage,
            });
          }
        }
        e.telegraphPos = null;
        e.state = 'chase';
        e.attackCd = arch.attackCooldown * cdMult;
      }
    } else {
      // Decide movement & attack trigger
      if (e.isGuardian && e.radialCd <= 0 && dist < 12.5) {
        e.state = 'windup';
        e.stateTimer = 0.65 * windupMult;
        e.telegraphPos = { x: e.x, z: e.z, radius: 3.4, mode: 'radial' };
      } else if (dist <= arch.attackRange && e.attackCd <= 0) {
        e.state = 'windup';
        e.stateTimer = arch.attackWindup * windupMult;
        e.telegraphPos = {
          x: arch.ranged && !e.isGuardian ? e.x : hero.x,
          z: arch.ranged && !e.isGuardian ? e.z : hero.z,
          radius: arch.ranged && !e.isGuardian ? 1.4 : arch.attackRange * 0.75,
          mode: arch.ranged && !e.isGuardian ? 'cast' : 'melee',
        };
      } else {
        e.state = 'chase';
        let moveDir = 1;
        if (arch.ranged && !e.isGuardian && dist < (arch.preferredDist || 6.5) - 1.2) {
          moveDir = -0.7; // kite slightly back
        } else if (arch.ranged && !e.isGuardian && dist < (arch.preferredDist || 6.5) + 1.2) {
          moveDir = 0;
        }
        if (moveDir !== 0) {
          e.x += (dx / dist) * e.speed * moveDir * dt;
          e.z += (dz / dist) * e.speed * moveDir * dt;
        }
      }
    }

    // Soft enemy-enemy separation
    for (const other of enemies) {
      if (other === e || !other.alive) continue;
      const sx = e.x - other.x;
      const sz = e.z - other.z;
      const sd = Math.hypot(sx, sz);
      const minD = e.radius + other.radius + 0.25;
      if (sd < minD && sd > 1e-4) {
        const push = ((minD - sd) * 0.5) / sd;
        e.x += sx * push;
        e.z += sz * push;
      }
    }

    // Obstacle collisions
    for (const c of allColliders) {
      const cx = e.x - c.x;
      const cz = e.z - c.z;
      const cd = Math.hypot(cx, cz);
      const minD = e.radius + c.r;
      if (cd < minD && cd > 1e-4) {
        const push = (minD - cd) / cd;
        e.x += cx * push;
        e.z += cz * push;
      }
    }

    // Keep enemies strictly inside their home pentagon
    for (const edge of layout.localEdgesXZ) {
      const proj = e.x * edge.normal[0] + e.z * edge.normal[1];
      const limit = apothem - e.radius - 0.5;
      if (proj > limit) {
        const excess = proj - limit;
        e.x -= edge.normal[0] * excess;
        e.z -= edge.normal[1] * excess;
      }
    }
  }
}
