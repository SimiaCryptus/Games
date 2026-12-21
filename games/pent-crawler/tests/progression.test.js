import test from 'node:test';
import assert from 'node:assert/strict';

import { ORIGIN_COORD } from '../src/math/pentCoord.js';
import { neighborOf } from '../src/math/pentGraph.js';
import { generatePentLayout } from '../src/world/pentGenerator.js';
import { WorldStore } from '../src/world/worldStore.js';
import { Hero } from '../src/gameplay/hero.js';
import { scaleEnemyStats, spawnPentEnemies } from '../src/gameplay/enemies.js';
import { CombatSystem } from '../src/gameplay/combat.js';

test('strictly non-adaptive enemy scaling depends only on pent depth d', () => {
  const s1 = scaleEnemyStats('skirmisher', 1);
  const s5 = scaleEnemyStats('skirmisher', 5);
  assert.ok(s5.maxHp > s1.maxHp * 2.5);
  assert.ok(s5.damage > s1.damage * 2.0);
  assert.ok(s5.xp > s1.xp * 4.0);

  // Depth 0 (Home) spawns zero enemies; depth 1 spawns non-empty roster
  const home = generatePentLayout(ORIGIN_COORD, 'seed-1');
  assert.equal(home.isHome, true);
  assert.equal(home.enemySpawns.length, 0);

  const d1 = generatePentLayout(neighborOf(ORIGIN_COORD, 0), 'seed-1');
  assert.equal(d1.depth, 1);
  assert.ok(d1.enemySpawns.length >= 2);
});

test('permanent per-pent kills, gear drops, and Origin Shrine chest persistence', () => {
  const store = new WorldStore('seed-test');
  const hero = new Hero();
  store.bindHeroSnapshot(() => hero.snapshot());

  // Find a Level 3 Origin Shrine (there are 5 at depth 3)
  let c = null;
  for (let a = 0; a < 5 && !c; a++) {
    const c1 = neighborOf(ORIGIN_COORD, a);
    for (let b = 0; b < 5 && !c; b++) {
      const c2 = neighborOf(c1, b);
      for (let d = 0; d < 5 && !c; d++) {
        const c3 = neighborOf(c2, d);
        const testLayout = generatePentLayout(c3, 'seed-test');
        if (testLayout.depth === 3 && testLayout.isShrine) {
          c = c3;
        }
      }
    }
  }
  assert.ok(c, 'Expected to find a Level 3 Origin Shrine');
  const layout = generatePentLayout(c, 'seed-test');
  assert.equal(layout.depth, 3);
  assert.equal(layout.isShrine, true);
  assert.ok(layout.shrineChest);

  const state = store.ensurePentState(layout);
  const enemies = spawnPentEnemies(layout, state);
  assert.equal(enemies.length, 3);

  // Kill enemy 0 via CombatSystem
  const combat = new CombatSystem();
  combat.applyEnemyDamage(enemies[0], 9999, 0, 0, hero, {
    onEnemyKilled: (enemy) => {
      store.recordEnemyKill(c.id, enemy.slot, enemy.carriedItem, enemy.x, enemy.z);
    },
  });

  // Open one-time shrine chest
  assert.equal(store.openShrineChest(c.id, layout.shrineChest.item, 0, 0), true);
  assert.equal(store.openShrineChest(c.id, layout.shrineChest.item, 0, 0), false);

  // Serialize & hydrate into a fresh WorldStore
  const serialized = JSON.parse(JSON.stringify(store.serialize()));
  const store2 = new WorldStore('seed-test');
  const restoredHero = store2.hydrate(serialized);
  assert.equal(restoredHero.kills, 1);

  const restoredState = store2.getPentState(c.id);
  assert.equal(restoredState.chestOpened, true);
  assert.equal(restoredState.groundLoot.length, 2); // enemy drop + chest relic

  // Respawning pent enemies must permanently omit killed slot 0
  const respawned = spawnPentEnemies(layout, restoredState);
  assert.equal(respawned.length, 2);
  assert.ok(respawned.every((e) => e.slot !== 0));
});

test('hero leveling and equipment swap update derived stats cleanly', () => {
  const hero = new Hero();
  const baseHp = hero.maxHp;
  const leveled = hero.gainXp(100);
  assert.equal(leveled, true);
  assert.equal(hero.level, 2);
  assert.ok(hero.maxHp > baseHp);

  const betterBlade = {
    id: 'test-blade',
    name: 'Test Blade +3',
    slot: 'weapon',
    tier: 3,
    rarity: 'rare',
    stats: { meleeDmg: 30, manaOnHit: 2 },
  };
  const old = hero.equip(betterBlade);
  assert.equal(old.id, 'starter-weapon');
  assert.equal(hero.gear.weapon.id, 'test-blade');
  assert.equal(hero.manaOnHitBonus, 2);
});

test('enemy positions are remembered on reentry and heal over time in stasis', () => {
  const store = new WorldStore('stasis-test');
  const c1 = neighborOf(ORIGIN_COORD, 0);
  const layout = generatePentLayout(c1, 'stasis-test');
  const state = store.ensurePentState(layout);
  const enemies = spawnPentEnemies(layout, state, null, 1000);
  assert.ok(enemies.length >= 2);

  // Move enemy 0 to a custom position and wound it to 10 HP
  enemies[0].x = 7.25;
  enemies[0].z = -4.5;
  enemies[0].hp = 10;
  store.savePentEnemies(c1.id, enemies, 1000);

  // Reenter after 5 seconds in stasis -> exact position preserved, partially healed
  const after5s = spawnPentEnemies(layout, store.getPentState(c1.id), null, 6000);
  const e0 = after5s.find((e) => e.slot === enemies[0].slot);
  assert.equal(e0.x, 7.25);
  assert.equal(e0.z, -4.5);
  assert.ok(e0.hp > 10 && e0.hp < e0.maxHp, `Expected partial stasis heal, got ${e0.hp}/${e0.maxHp}`);

  // Reenter after 60 seconds in stasis -> healed back to full maxHp, still at remembered position
  const after60s = spawnPentEnemies(layout, store.getPentState(c1.id), null, 61000);
  const e0Full = after60s.find((e) => e.slot === enemies[0].slot);
  assert.equal(e0Full.x, 7.25);
  assert.equal(e0Full.z, -4.5);
  assert.equal(e0Full.hp, e0Full.maxHp);
});
