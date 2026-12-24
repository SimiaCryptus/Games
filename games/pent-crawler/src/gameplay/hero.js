// hero.js
// Hero state, non-adaptive XP/leveling, equipment stat derivation, smooth movement,
// obstacle collision resolution, and pentagon edge-crossing detection.

import {
  HERO_RADIUS,
  HERO_BASE_SPEED,
  HERO_DASH_SPEED,
  HERO_DASH_DURATION,
  HERO_DASH_COOLDOWN,
  ARCHWAY_HALF_WIDTH,
  EDGE_CROSS_MARGIN,
  HOME_HEAL_RATE,
  SHRINE_HEAL_RATE,
  SHRINE_AURA_RADIUS,
  NIGHT_MANA_REGEN_MULT,
  xpForNextLevel,
} from '../config.js';
import { ORIGIN_COORD } from '../math/pentCoord.js';
import { createStarterGear } from './loot.js';

export class Hero {
  constructor(saved = null) {
    this.level = saved?.level ?? 1;
    this.xp = saved?.xp ?? 0;
    this.kills = saved?.kills ?? 0;
    this.shrinesFound = saved?.shrinesFound ?? 0;
    this.deepestDepth = saved?.deepestDepth ?? 0;
    this.gear = saved?.gear ? structuredClone(saved.gear) : createStarterGear();

    this.tileId = saved?.tileId || ORIGIN_COORD.id;
    this.x = saved?.x ?? 0;
    this.z = saved?.z ?? 2.5;
    this.facingAngle = 0; // radians in XZ plane (0 = +x)

    this.recomputeStats();
    this.hp = Math.min(this.maxHp, saved?.hp ?? this.maxHp);
    this.mana = Math.min(this.maxMana, saved?.mana ?? this.maxMana);

    // Cooldowns & transient combat timers
    this.meleeCd = 0;
    this.boltCd = 0;
    this.novaCd = 0;
    this.dashCd = 0;
    this.dashTimer = 0;
    this.dashDirX = 0;
    this.dashDirZ = 0;
    this.hurtFlash = 0;
    this.invulnTimer = 0;
    this.swingAnim = 0;
  }

  recomputeStats() {
    const lvl = this.level - 1;
    const w = this.gear.weapon?.stats || {};
    const f = this.gear.focus?.stats || {};
    const a = this.gear.armor?.stats || {};

    this.maxHp = 100 + lvl * 22 + (a.maxHp || 0) + (w.maxHp || 0) + (f.maxHp || 0);
    this.maxMana = 60 + lvl * 10 + (f.maxMana || 0) + (a.maxMana || 0);
    this.manaRegen = 8 + lvl * 1.2 + (f.manaRegen || 0);
    this.meleeDmg = 16 + lvl * 4 + (w.meleeDmg || 0);
    this.manaOnHitBonus = w.manaOnHit || 0;
    this.spellPower = 22 + lvl * 5 + (f.spellPower || 0);
    this.defense = 2 + lvl * 1 + (a.defense || 0);
    this.moveSpeed = HERO_BASE_SPEED;
  }

  equip(item) {
    if (!item || !item.slot) return null;
    const prev = this.gear[item.slot] || null;
    const hpRatio = this.maxHp > 0 ? this.hp / this.maxHp : 1;
    const manaRatio = this.maxMana > 0 ? this.mana / this.maxMana : 1;
    this.gear[item.slot] = item;
    this.recomputeStats();
    this.hp = Math.min(this.maxHp, Math.max(1, Math.round(hpRatio * this.maxHp)));
    this.mana = Math.min(this.maxMana, manaRatio * this.maxMana);
    return prev;
  }

  gainXp(amount) {
    this.xp += amount;
    let leveledUp = false;
    while (this.xp >= xpForNextLevel(this.level)) {
      this.xp -= xpForNextLevel(this.level);
      this.level += 1;
      leveledUp = true;
      this.recomputeStats();
      this.hp = this.maxHp;
      this.mana = this.maxMana;
    }
    return leveledUp;
  }

  takeDamage(rawAmount, diffCfg = null) {
    if (this.invulnTimer > 0) return 0;
    const mitigated = Math.max(1, Math.round(rawAmount - this.defense * 0.65));
    this.hp = Math.max(0, this.hp - mitigated);
    this.hurtFlash = 0.22;
    this.invulnTimer = diffCfg?.heroInvulnTime ?? 0.25;
    return mitigated;
  }

  triggerDash(dirX, dirZ) {
    if (this.dashCd > 0 || this.dashTimer > 0) return false;
    const len = Math.hypot(dirX, dirZ);
    if (len < 0.01) {
      this.dashDirX = Math.cos(this.facingAngle);
      this.dashDirZ = Math.sin(this.facingAngle);
    } else {
      this.dashDirX = dirX / len;
      this.dashDirZ = dirZ / len;
    }
    this.dashTimer = HERO_DASH_DURATION;
    this.dashCd = HERO_DASH_COOLDOWN;
    this.invulnTimer = Math.max(this.invulnTimer, HERO_DASH_DURATION);
    return true;
  }

  respawnAtHome() {
    this.tileId = ORIGIN_COORD.id;
    this.x = 0;
    this.z = 2.5;
    this.hp = this.maxHp;
    this.mana = this.maxMana;
    this.invulnTimer = 0.8;
    this.dashTimer = 0;
  }

  snapshot() {
    return {
      level: this.level,
      xp: this.xp,
      kills: this.kills,
      shrinesFound: this.shrinesFound,
      deepestDepth: this.deepestDepth,
      gear: this.gear,
      tileId: this.tileId,
      x: Number(this.x.toFixed(2)),
      z: Number(this.z.toFixed(2)),
      hp: Math.round(this.hp),
      mana: Math.round(this.mana),
    };
  }

  /**
   * Update movement, regeneration, collision against pent obstacles & walls,
   * and return crossed edge index k in {0..4} if the hero walked through an archway, else -1.
   */
  update(dt, inputVec, layout, activeEnemyCount, diffCfg = null, gameplayOpts = null) {
    this.meleeCd = Math.max(0, this.meleeCd - dt);
    this.boltCd = Math.max(0, this.boltCd - dt);
    this.novaCd = Math.max(0, this.novaCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.swingAnim = Math.max(0, this.swingAnim - dt);

    // Passive mana regen (boosted in Night pents and calibrated by difficulty)
    const nightMult = layout.coord.sigma === 1 ? NIGHT_MANA_REGEN_MULT : 1.0;
    const manaDiffMult = diffCfg?.heroManaRegenMult ?? 1.0;
    this.mana = Math.min(this.maxMana, this.mana + this.manaRegen * nightMult * manaDiffMult * dt);

    // Sanctuary healing aura at any City Haven (Origin or Frontier) or cleared Origin Shrine
    const healDiffMult =
      (diffCfg?.sanctuaryHealMult ?? 1.0) * (gameplayOpts?.sanctuaryHealMult ?? 1.0);
    let healing = false;
    if (layout.isCity) {
      this.hp = Math.min(this.maxHp, this.hp + this.maxHp * HOME_HEAL_RATE * healDiffMult * dt);
      this.mana = Math.min(this.maxMana, this.mana + this.maxMana * HOME_HEAL_RATE * healDiffMult * dt);
      healing = true;
    } else if (layout.isShrine) {
      const nearAltar = Math.hypot(this.x, this.z) <= SHRINE_AURA_RADIUS;
      if (nearAltar && activeEnemyCount === 0) {
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * SHRINE_HEAL_RATE * healDiffMult * dt);
        this.mana = Math.min(this.maxMana, this.mana + this.maxMana * SHRINE_HEAL_RATE * healDiffMult * dt);
        healing = true;
      }
    }

    // Movement integration
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.x += this.dashDirX * HERO_DASH_SPEED * dt;
      this.z += this.dashDirZ * HERO_DASH_SPEED * dt;
    } else {
      const len = Math.hypot(inputVec.x, inputVec.z);
      if (len > 0.01) {
        const nx = inputVec.x / len;
        const nz = inputVec.z / len;
        const spd = this.moveSpeed * (gameplayOpts?.moveSpeedMult ?? 1.0);
        this.x += nx * spd * dt;
        this.z += nz * spd * dt;
      }
    }

    // Resolve circle collisions with interior obstacles and corner pillars
    const allColliders = [...layout.obstacles, ...layout.cornerPillars];
    for (const c of allColliders) {
      const dx = this.x - c.x;
      const dz = this.z - c.z;
      const dist = Math.hypot(dx, dz);
      const minDist = HERO_RADIUS + c.r;
      if (dist < minDist) {
        if (dist < 1e-5) {
          this.x += minDist;
        } else {
          const push = (minDist - dist) / dist;
          this.x += dx * push;
          this.z += dz * push;
        }
      }
    }

    // Check pentagon boundary walls & open archway transitions
    let crossedEdge = -1;
    const apothem = layout.apothem;
    for (const e of layout.localEdgesXZ) {
      const proj = this.x * e.normal[0] + this.z * e.normal[1];
      if (proj > apothem - HERO_RADIUS) {
        // Compute lateral offset along the edge from midpoint
        const dx = this.x - e.mid[0];
        const dz = this.z - e.mid[1];
        // Tangent vector perpendicular to normal
        const tx = -e.normal[1];
        const tz = e.normal[0];
        const along = Math.abs(dx * tx + dz * tz);

        const edgeOpen = !layout.openEdges || layout.openEdges[e.k];
        if (edgeOpen && along <= ARCHWAY_HALF_WIDTH) {
          // Inside open archway! Check if hero crossed threshold into neighbor
          if (proj > apothem + EDGE_CROSS_MARGIN) {
            crossedEdge = e.k;
            break;
          }
        } else {
          // Solid wall (flanking segment or closed maze wall): clamp inside pentagon
          const excess = proj - (apothem - HERO_RADIUS);
          this.x -= e.normal[0] * excess;
          this.z -= e.normal[1] * excess;
        }
      }
    }

    return { crossedEdge, healing };
  }
}
