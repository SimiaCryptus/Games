// loot.js
// Deterministic gear generation scaled strictly by pent depth d (no adaptive scaling).

import { RARITIES } from '../config.js';
import { pick } from '../math/prng.js';

const WEAPON_PREFIX = ['Iron', 'Gilded', 'Pentic', 'Dusk', 'Sunforged', 'Obsidian', 'Astral', 'Golden'];
const WEAPON_NOUN = ['Blade', 'Cleaver', 'Spear', 'Edge', 'Falchion', 'Glaive'];

const FOCUS_PREFIX = ['Quartz', 'Lunar', 'Prism', 'Resonant', 'Starlit', 'Aether', 'Harmonic', 'Radiant'];
const FOCUS_NOUN = ['Orb', 'Wand', 'Chime', 'Prism', 'Staff', 'Sigil'];

const ARMOR_PREFIX = ['Woven', 'Stone', 'Ward', 'Twilight', 'Solar', 'Aegis', 'Crystalline', 'Runed'];
const ARMOR_NOUN = ['Mantle', 'Vest', 'Cuirass', 'Cloak', 'Plate', 'Shroud'];

const SLOTS = ['weapon', 'focus', 'armor'];

export function createStarterGear() {
  return {
    weapon: {
      id: 'starter-weapon',
      name: 'Traveler Blade',
      slot: 'weapon',
      tier: 0,
      rarity: 'common',
      stats: { meleeDmg: 4 },
    },
    focus: {
      id: 'starter-focus',
      name: 'Apprentice Prism',
      slot: 'focus',
      tier: 0,
      rarity: 'common',
      stats: { spellPower: 4, maxMana: 8, manaRegen: 1 },
    },
    armor: {
      id: 'starter-armor',
      name: 'Wanderer Cloak',
      slot: 'armor',
      tier: 0,
      rarity: 'common',
      stats: { maxHp: 15, defense: 1 },
    },
  };
}

function rollRarity(rng, guaranteedMinRarity = null) {
  if (guaranteedMinRarity === 'relic') return 'relic';
  const r = rng();
  if (guaranteedMinRarity === 'rare') {
    return r < 0.35 ? 'relic' : 'rare';
  }
  if (r < 0.06) return 'relic';
  if (r < 0.24) return 'rare';
  if (r < 0.58) return 'uncommon';
  return 'common';
}

/**
 * Generate a gear item of strict tier `depth` using deterministic `rng`.
 */
export function generateItem(rng, depth, idSeed, opts = {}) {
  const tier = Math.max(1, depth | 0);
  const slot = opts.slot || pick(rng, SLOTS);
  const rarity = rollRarity(rng, opts.minRarity || null);
  const rMult = RARITIES[rarity].mult;
  const scale = (1 + 0.38 * (tier - 1) + 0.055 * (tier - 1) * (tier - 1)) * rMult;

  let name = '';
  const stats = {};

  if (slot === 'weapon') {
    name = `${pick(rng, WEAPON_PREFIX)} ${pick(rng, WEAPON_NOUN)} +${tier}`;
    stats.meleeDmg = Math.max(3, Math.round(7 * scale));
    if (rarity === 'rare' || rarity === 'relic') {
      stats.manaOnHit = rarity === 'relic' ? 3 : 2;
    }
  } else if (slot === 'focus') {
    name = `${pick(rng, FOCUS_PREFIX)} ${pick(rng, FOCUS_NOUN)} +${tier}`;
    stats.spellPower = Math.max(3, Math.round(8 * scale));
    stats.maxMana = Math.max(6, Math.round(10 * scale));
    stats.manaRegen = Number((1.0 * scale).toFixed(1));
  } else {
    name = `${pick(rng, ARMOR_PREFIX)} ${pick(rng, ARMOR_NOUN)} +${tier}`;
    stats.maxHp = Math.max(12, Math.round(24 * scale));
    stats.defense = Math.max(1, Math.round(2.4 * scale));
  }

  return {
    id: `item-${idSeed}`,
    name,
    slot,
    tier,
    rarity,
    stats,
  };
}

/**
 * Format item stats as a concise array of strings for UI tooltips.
 */
export function formatItemStats(item) {
  if (!item || !item.stats) return [];
  const s = item.stats;
  const out = [];
  if (s.meleeDmg) out.push(`+${s.meleeDmg} Melee`);
  if (s.manaOnHit) out.push(`+${s.manaOnHit} Mana/Hit`);
  if (s.spellPower) out.push(`+${s.spellPower} Spell`);
  if (s.maxMana) out.push(`+${s.maxMana} Mana`);
  if (s.manaRegen) out.push(`+${s.manaRegen}/s Regen`);
  if (s.maxHp) out.push(`+${s.maxHp} HP`);
  if (s.defense) out.push(`+${s.defense} Def`);
  return out;
}

/**
 * Compute scalar power score for quick comparison indicator.
 */
export function itemScore(item) {
  if (!item || !item.stats) return 0;
  const s = item.stats;
  return (
    (s.meleeDmg || 0) * 3.0 +
    (s.manaOnHit || 0) * 4.0 +
    (s.spellPower || 0) * 2.8 +
    (s.maxMana || 0) * 0.5 +
    (s.manaRegen || 0) * 3.0 +
    (s.maxHp || 0) * 0.45 +
    (s.defense || 0) * 4.5
  );
}
