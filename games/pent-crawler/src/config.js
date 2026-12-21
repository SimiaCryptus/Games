// config.js
// Central game constants, world geometry scale, balance formulas, and palettes.

import { R_UNIT, APOTHEM_UNIT } from './math/pentCoord.js';

// World geometry (meters per unit pentagon edge)
export const WORLD_SCALE = 22.0;
export const PENT_RADIUS = R_UNIT * WORLD_SCALE; // ~18.71 m
export const PENT_APOTHEM = APOTHEM_UNIT * WORLD_SCALE; // ~15.14 m
export const ARCHWAY_HALF_WIDTH = 4.2; // 8.4m wide open doorway centered on each edge
export const CORNER_PILLAR_RADIUS = 2.15; // solid pillar at each vertex prevents corner ambiguity
export const EDGE_CROSS_MARGIN = 0.25; // slight hysteresis past apothem to trigger edge transition

// Hero movement & physics
export const HERO_RADIUS = 0.65;
export const HERO_BASE_SPEED = 8.8;
export const HERO_DASH_SPEED = 20.0;
export const HERO_DASH_DURATION = 0.16;
export const HERO_DASH_COOLDOWN = 1.1;

// Combat timings & costs
export const MELEE_COOLDOWN = 0.36;
export const MELEE_RANGE = 3.2;
export const MELEE_ARC_COS = Math.cos((62 * Math.PI) / 180); // 124 deg cone
export const MELEE_MANA_ON_HIT = 5;
export const MELEE_KNOCKBACK = 7.5;

export const BOLT_COST = 14;
export const BOLT_COOLDOWN = 0.3;
export const BOLT_SPEED = 20.0;
export const BOLT_RANGE = 20.0;
export const BOLT_RADIUS = 0.42;

export const NOVA_COST = 32;
export const NOVA_COOLDOWN = 2.4;
export const NOVA_RADIUS = 6.0;
export const NOVA_MULT = 1.4;
export const NOVA_KNOCKBACK = 11.0;

// Sanctuary healing
export const HOME_HEAL_RATE = 0.28; // fraction of max HP/MP per sec
export const SHRINE_HEAL_RATE = 0.16;
export const SHRINE_AURA_RADIUS = 5.5;

// Night pent gameplay flavor (subtle, readable)
export const NIGHT_MANA_REGEN_MULT = 1.25;
export const DAY_KNOCKBACK_MULT = 1.12;

// Rarity definitions
export const RARITIES = Object.freeze({
  common: { label: 'Common', mult: 1.0, color: '#cbd5e1', hex: 0xcbd5e1 },
  uncommon: { label: 'Uncommon', mult: 1.22, color: '#4ade80', hex: 0x4ade80 },
  rare: { label: 'Rare', mult: 1.48, color: '#60a5fa', hex: 0x60a5fa },
  relic: { label: 'Relic', mult: 1.82, color: '#f59e0b', hex: 0xf59e0b },
});

// Day vs Night lighting & material palettes
export const PALETTES = Object.freeze({
  day: {
    sky: 0x1e293b,
    fog: 0x1e293b,
    floor: 0x3b352c,
    floorInner: 0x4a4236,
    floorHome: 0x4e432c,
    wall: 0x6b6052,
    pillar: 0x7c7060,
    edgeTrim: 0xd4a95e,
    ambient: 0xfff3d6,
    ambientIntensity: 0.72,
    dirColor: 0xffebc2,
    dirIntensity: 1.15,
    hemiSky: 0xffe9c7,
    hemiGround: 0x3a3228,
  },
  night: {
    sky: 0x0b1020,
    fog: 0x0b1020,
    floor: 0x1a2035,
    floorInner: 0x222a45,
    floorHome: 0x252d4a,
    wall: 0x313c5e,
    pillar: 0x3d4b75,
    edgeTrim: 0x6366f1,
    ambient: 0xa5b4fc,
    ambientIntensity: 0.58,
    dirColor: 0x93c5fd,
    dirIntensity: 0.92,
    hemiSky: 0x818cf8,
    hemiGround: 0x111827,
  },
});

export function xpForNextLevel(level) {
  return Math.floor(60 * Math.pow(level, 1.55));
}

export function enemyXpReward(depth, isGuardian = false) {
  const base = Math.round(18 * Math.pow(Math.max(1, depth), 1.35));
  return isGuardian ? Math.round(base * 2.5) : base;
}

export function threatColor(depth, heroLevel) {
  if (depth === 0) return '#f59e0b';
  const diff = depth - heroLevel;
  if (diff <= -2) return '#94a3b8';
  if (diff <= 0) return '#4ade80';
  if (diff === 1) return '#fbbf24';
  return '#f87171';
}

export function toRoman(n) {
  if (n === 0) return '0';
  const map = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rem = n;
  let out = '';
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}
