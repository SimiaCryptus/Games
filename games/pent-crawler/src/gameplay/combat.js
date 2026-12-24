// combat.js
// Melee cleave, Arcane Bolt, Pent-Nova shockwave, projectiles, and combat event resolution.

import {
  MELEE_COOLDOWN,
  MELEE_RANGE,
  MELEE_ARC_COS,
  MELEE_MANA_ON_HIT,
  MELEE_KNOCKBACK,
  BOLT_COST,
  BOLT_COOLDOWN,
  BOLT_SPEED,
  BOLT_RANGE,
  BOLT_RADIUS,
  NOVA_COST,
  NOVA_COOLDOWN,
  NOVA_RADIUS,
  NOVA_MULT,
  NOVA_KNOCKBACK,
  DAY_KNOCKBACK_MULT,
  HERO_RADIUS,
} from '../config.js';

export class CombatSystem {
  constructor() {
    this.projectiles = [];
    this.vfx = []; // transient visual effects (cleave arcs, nova rings, impact bursts)
    this.floaters = []; // floating damage / XP numbers in world space
  }

  clearRoom() {
    this.projectiles.length = 0;
    this.vfx.length = 0;
    this.floaters.length = 0;
  }

  spawnFloater(x, z, text, color = '#ffffff') {
    this.floaters.push({ x, y: 1.9, z, text, color, life: 0.85, maxLife: 0.85 });
  }

  tryMelee(hero, enemies, layout, callbacks) {
    if (hero.meleeCd > 0) return false;
    hero.meleeCd = MELEE_COOLDOWN;
    hero.swingAnim = 0.22;

    const fx = Math.cos(hero.facingAngle);
    const fz = Math.sin(hero.facingAngle);
    const kbMult = layout.coord.sigma === 0 ? DAY_KNOCKBACK_MULT : 1.0;

    this.vfx.push({
      type: 'cleave',
      x: hero.x,
      z: hero.z,
      angle: hero.facingAngle,
      radius: MELEE_RANGE,
      life: 0.18,
      maxLife: 0.18,
    });

    let hits = 0;
    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = e.x - hero.x;
      const dz = e.z - hero.z;
      const dist = Math.hypot(dx, dz);
      if (dist > MELEE_RANGE + e.radius) continue;
      const dot = dist > 1e-4 ? (dx * fx + dz * fz) / dist : 1;
      if (dot < MELEE_ARC_COS && dist > 1.1) continue;

      hits++;
      const dmg = hero.meleeDmg;
      this.applyEnemyDamage(e, dmg, (dx / (dist || 1)) * MELEE_KNOCKBACK * kbMult, (dz / (dist || 1)) * MELEE_KNOCKBACK * kbMult, hero, callbacks);
      hero.mana = Math.min(hero.maxMana, hero.mana + MELEE_MANA_ON_HIT + hero.manaOnHitBonus);
    }

    callbacks.onSfx?.(hits > 0 ? 'meleeHit' : 'meleeSwing');
    return true;
  }

  tryBolt(hero, callbacks) {
    if (hero.boltCd > 0 || hero.mana < BOLT_COST) return false;
    hero.boltCd = BOLT_COOLDOWN;
    hero.mana -= BOLT_COST;

    const dx = Math.cos(hero.facingAngle);
    const dz = Math.sin(hero.facingAngle);
    this.projectiles.push({
      fromHero: true,
      x: hero.x + dx * 0.9,
      z: hero.z + dz * 0.9,
      dx,
      dz,
      speed: BOLT_SPEED,
      traveled: 0,
      maxRange: BOLT_RANGE,
      radius: BOLT_RADIUS,
      damage: hero.spellPower,
      color: 0x60a5fa,
    });
    callbacks.onSfx?.('castBolt');
    return true;
  }

  tryNova(hero, enemies, callbacks) {
    if (hero.novaCd > 0 || hero.mana < NOVA_COST) return false;
    hero.novaCd = NOVA_COOLDOWN;
    hero.mana -= NOVA_COST;

    this.vfx.push({
      type: 'nova',
      x: hero.x,
      z: hero.z,
      radius: NOVA_RADIUS,
      life: 0.36,
      maxLife: 0.36,
    });

    const dmg = Math.round(hero.spellPower * NOVA_MULT);
    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = e.x - hero.x;
      const dz = e.z - hero.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist <= NOVA_RADIUS + e.radius) {
        this.applyEnemyDamage(
          e,
          dmg,
          (dx / dist) * NOVA_KNOCKBACK,
          (dz / dist) * NOVA_KNOCKBACK,
          hero,
          callbacks
        );
      }
    }
    callbacks.onSfx?.('castNova');
    return true;
  }

  spawnEnemyBolt(evt) {
    this.projectiles.push({
      fromHero: false,
      x: evt.x + evt.dx * 0.8,
      z: evt.z + evt.dz * 0.8,
      dx: evt.dx,
      dz: evt.dz,
      speed: evt.speed,
      traveled: 0,
      maxRange: 22.0,
      radius: 0.38,
      damage: evt.damage,
      color: evt.color || 0x38bdf8,
    });
  }

  applyEnemyDamage(enemy, dmg, kx, kz, hero, callbacks) {
    enemy.hp -= dmg;
    enemy.hurtFlash = 0.16;
    enemy.vx += kx;
    enemy.vz += kz;
    this.spawnFloater(enemy.x, enemy.z, `-${dmg}`, '#fef08a');

    if (enemy.hp <= 0 && enemy.alive) {
      enemy.alive = false;
      hero.kills += 1;
      const leveledUp = hero.gainXp(enemy.xp);
      this.spawnFloater(enemy.x, enemy.z - 0.5, `+${enemy.xp} XP`, '#a7f3d0');
      this.vfx.push({
        type: 'burst',
        x: enemy.x,
        z: enemy.z,
        color: 0xf59e0b,
        life: 0.3,
        maxLife: 0.3,
      });
      callbacks.onEnemyKilled?.(enemy, leveledUp);
    }
  }

  update(dt, hero, enemies, layout, callbacks, diffCfg = null) {
    const allColliders = [...layout.obstacles, ...layout.cornerPillars];
    const apothem = layout.apothem;

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const step = p.speed * dt;
      p.x += p.dx * step;
      p.z += p.dz * step;
      p.traveled += step;

      let hit = p.traveled >= p.maxRange;

      // Pent boundary & closed maze wall check
      if (!hit) {
        for (const edge of layout.localEdgesXZ) {
          const proj = p.x * edge.normal[0] + p.z * edge.normal[1];
          const edgeOpen = !layout.openEdges || layout.openEdges[edge.k];
          const limit = edgeOpen ? apothem + 0.2 : apothem - p.radius - 0.35;
          if (proj > limit) {
            hit = true;
            break;
          }
        }
      }

      // Obstacle check
      if (!hit) {
        for (const c of allColliders) {
          if (Math.hypot(p.x - c.x, p.z - c.z) < p.radius + c.r) {
            hit = true;
            break;
          }
        }
      }

      // Entity hit check
      if (!hit && p.fromHero) {
        for (const e of enemies) {
          if (!e.alive) continue;
          if (Math.hypot(p.x - e.x, p.z - e.z) < p.radius + e.radius) {
            this.applyEnemyDamage(e, p.damage, p.dx * 4.5, p.dz * 4.5, hero, callbacks);
            callbacks.onSfx?.('boltHit');
            hit = true;
            break;
          }
        }
      } else if (!hit && !p.fromHero) {
        if (Math.hypot(p.x - hero.x, p.z - hero.z) < p.radius + HERO_RADIUS) {
          const dealt = hero.takeDamage(p.damage, diffCfg);
          if (dealt > 0) {
            this.spawnFloater(hero.x, hero.z, `-${dealt}`, '#f87171');
            callbacks.onHeroHit?.(dealt);
          }
          hit = true;
        }
      }

      if (hit) {
        this.vfx.push({
          type: 'burst',
          x: p.x,
          z: p.z,
          color: p.color,
          life: 0.2,
          maxLife: 0.2,
        });
        this.projectiles.splice(i, 1);
      }
    }

    // Update VFX
    for (let i = this.vfx.length - 1; i >= 0; i--) {
      this.vfx[i].life -= dt;
      if (this.vfx[i].life <= 0) this.vfx.splice(i, 1);
    }

    // Update floaters
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.y += 1.8 * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
  }
}
