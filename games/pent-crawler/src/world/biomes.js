// biomes.js
// 4 biome types: 'city' (brick/flagstone), 'forest', 'plains', and 'snow'.
// A tile's biome is determined when first revealed and is heavily weighted by
// adjacencies to any already-resolved neighbor tiles in the pentagonal graph.

import { neighborsOf } from '../math/pentGraph.js';
import { tileRng, randRange, pick } from '../math/prng.js';
import { isEdgeOpen } from './mazeGenerator.js';

export const BIOME_IDS = Object.freeze(['city', 'forest', 'plains', 'snow']);

export const BIOMES = Object.freeze({
  city: {
    id: 'city',
    label: 'Dungeon',
    cityLabel: 'City',
    icon: '🏛',
    day: {
      floorBase: '#5e5343',
      floorAccent: '#786a55',
      floorMortar: '#2c251d',
      floorVein: '#d4a95e',
      wallBase: '#6e6253',
      wallMortar: '#332c24',
      pillarBase: '#7d705e',
      trimHex: 0xe2b661,
    },
    night: {
      floorBase: '#1d253d',
      floorAccent: '#273252',
      floorMortar: '#0d1221',
      floorVein: '#6366f1',
      wallBase: '#2d3859',
      wallMortar: '#111829',
      pillarBase: '#394770',
      trimHex: 0x818cf8,
    },
  },
  forest: {
    id: 'forest',
    label: 'Forest',
    icon: '🌲',
    day: {
      floorBase: '#2f4f32',
      floorAccent: '#3d633b',
      floorMortar: '#1f3320',
      floorVein: '#84cc16',
      wallBase: '#4a3d2e',
      wallMortar: '#261f17',
      pillarBase: '#3f5236',
      trimHex: 0x84cc16,
      foliageHex: 0x166534,
      foliageAltHex: 0x15803d,
      trunkHex: 0x5c4033,
    },
    night: {
      floorBase: '#152924',
      floorAccent: '#1c3830',
      floorMortar: '#0b1714',
      floorVein: '#34d399',
      wallBase: '#242e28',
      wallMortar: '#111714',
      pillarBase: '#1e332b',
      trimHex: 0x34d399,
      foliageHex: 0x064e3b,
      foliageAltHex: 0x047857,
      trunkHex: 0x3b2c26,
    },
  },
  plains: {
    id: 'plains',
    label: 'Plains',
    icon: '🌾',
    day: {
      floorBase: '#6b7d3b',
      floorAccent: '#829446',
      floorMortar: '#4e5c2c',
      floorVein: '#eab308',
      wallBase: '#7c7361',
      wallMortar: '#474136',
      pillarBase: '#8c826e',
      trimHex: 0xfacc15,
      rockHex: 0x8a8375,
    },
    night: {
      floorBase: '#26332c',
      floorAccent: '#314237',
      floorMortar: '#17211c',
      floorVein: '#a3e635',
      wallBase: '#3c4540',
      wallMortar: '#1d2420',
      pillarBase: '#49544e',
      trimHex: 0xa3e635,
      rockHex: 0x4b5563,
    },
  },
  snow: {
    id: 'snow',
    label: 'Snow',
    icon: '❄',
    day: {
      floorBase: '#cfdbe8',
      floorAccent: '#e2ebf5',
      floorMortar: '#8fa6bf',
      floorVein: '#38bdf8',
      wallBase: '#8fa3b8',
      wallMortar: '#4d6175',
      pillarBase: '#a8bdd1',
      trimHex: 0x38bdf8,
      iceHex: 0x7dd3fc,
    },
    night: {
      floorBase: '#334761',
      floorAccent: '#415a7a',
      floorMortar: '#1b283b',
      floorVein: '#7dd3fc',
      wallBase: '#3b506e',
      wallMortar: '#1a2738',
      pillarBase: '#4c6587',
      trimHex: 0x7dd3fc,
      iceHex: 0x38bdf8,
    },
  },
});

// Heavy adjacency bonus for matching already-resolved neighboring tiles.
// City/Dungeon can also spawn naturally in the wilderness as brick dungeons/ruins.
export const ADJACENCY_WEIGHT_WILD = 5.5;
export const ADJACENCY_WEIGHT_CITY = 4.2;

/**
 * Resolve a tile's biome when first uncovered, heavily weighted by any
 * already-resolved adjacent tiles in `pentsMap` (and known city tiles).
 */
export function resolveBiomeForTile(
  coord,
  worldSeed,
  pentsMap,
  isCity = false,
  genOpts = null,
  mazeData = null
) {
  if (isCity) return 'city';

  const wildAdj = genOpts?.biomeAdjacencyWeight ?? ADJACENCY_WEIGHT_WILD;
  const cityAdj = wildAdj * 0.76;
  const dungeonBase = genOpts?.dungeonWildWeight ?? 0.85;

  // Base weights for wilderness tiles: all 4 biomes (Dungeon/City, Forest, Plains, Snow)
  const weights = {
    forest: 1.0,
    plains: 1.0,
    snow: 0.9,
    city: dungeonBase,
  };

  if (pentsMap) {
    const nbs = neighborsOf(coord);
    for (let k = 0; k < nbs.length; k++) {
      if (mazeData && !isEdgeOpen(mazeData, coord.id, k)) continue;
      const st = pentsMap.get(nbs[k].id);
      if (st && st.biome && weights[st.biome] !== undefined) {
        weights[st.biome] += st.biome === 'city' ? cityAdj : wildAdj;
      }
    }
  }

  let total = 0;
  for (const id of BIOME_IDS) total += weights[id];

  const rng = tileRng(worldSeed, coord.id, 'biome-v1');
  let roll = rng() * total;
  for (const id of BIOME_IDS) {
    roll -= weights[id];
    if (roll <= 0) return id;
  }
  return 'plains';
}

export function getBiomeStyle(biomeId, sigma) {
  const b = BIOMES[biomeId] || BIOMES.city;
  return sigma === 0 ? b.day : b.night;
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

/**
 * Blend a continuous parameter from already-resolved adjacent tiles (weighting
 * same-biome neighbors 2.5x and different-biome neighbors 0.75x) plus a small
 * deterministic per-tile innovation, creating smooth visual continuity along any path.
 */
function resolveCorrelatedScalar(
  nbs,
  pentsMap,
  biomeId,
  key,
  rng,
  min,
  max,
  stepJitter
) {
  let sum = 0;
  let weight = 0;
  if (pentsMap) {
    for (const nb of nbs) {
      const st = pentsMap.get(nb.id);
      if (st && st.biomeParams && typeof st.biomeParams[key] === 'number') {
        const w = st.biome === biomeId ? 2.5 : 0.75;
        sum += st.biomeParams[key] * w;
        weight += w;
      }
    }
  }
  if (weight > 0) {
    const avg = sum / weight;
    const jitter = (rng() * 2 - 1) * stepJitter;
    return round2(clamp(avg + jitter, min, max));
  }
  return round2(randRange(rng, min, max));
}

/**
 * Blend a discrete palette choice from same-biome resolved neighbors (75% inherit)
 * so districts (city banner colors) and flower meadows stay visually coherent.
 */
function resolveCorrelatedChoice(nbs, pentsMap, biomeId, key, choices, rng) {
  const inherited = [];
  if (pentsMap) {
    for (const nb of nbs) {
      const st = pentsMap.get(nb.id);
      if (st && st.biome === biomeId && st.biomeParams && st.biomeParams[key] != null) {
        inherited.push(st.biomeParams[key]);
      }
    }
  }
  if (inherited.length > 0 && rng() < 0.78) {
    return pick(rng, inherited);
  }
  return pick(rng, choices);
}

const CITY_BANNER_COLORS = [0xb45309, 0x0f766e, 0x991b1b, 0x4338ca, 0x854d0e];
const PLAINS_FLOWER_COLORS = [0xfacc15, 0xf472b6, 0x60a5fa, 0xc084fc, 0xfb923c];

/**
 * Resolve parametric visual/structural details for a tile when first revealed.
 * Neighbor-correlated parameters diffuse smoothly across adjacent resolved tiles.
 */
export function resolveBiomeParams(coord, biomeId, worldSeed, pentsMap, mazeData = null) {
  const rng = tileRng(worldSeed, coord.id, `bparams-${biomeId}-v1`);
  const allNbs = neighborsOf(coord);
  const nbs = mazeData
    ? allNbs.filter((_, k) => isEdgeOpen(mazeData, coord.id, k))
    : allNbs;

  // Universal smoothly-correlated environmental parameters
  const elevation = resolveCorrelatedScalar(nbs, pentsMap, biomeId, 'elevation', rng, 0.0, 1.0, 0.24);
  const density = resolveCorrelatedScalar(nbs, pentsMap, biomeId, 'density', rng, 0.15, 1.0, 0.24);
  const hueShift = resolveCorrelatedScalar(nbs, pentsMap, biomeId, 'hueShift', rng, -1.0, 1.0, 0.38);
  const weathering = resolveCorrelatedScalar(nbs, pentsMap, biomeId, 'weathering', rng, 0.0, 1.0, 0.26);

  // Biome-specific correlated & local parameters
  const canopyHeight = resolveCorrelatedScalar(
    nbs,
    pentsMap,
    biomeId,
    'canopyHeight',
    rng,
    0.72,
    1.45,
    0.22
  );
  const driftAngle = resolveCorrelatedScalar(
    nbs,
    pentsMap,
    biomeId,
    'driftAngle',
    rng,
    -3.14,
    3.14,
    0.45
  );
  const iceClarity = resolveCorrelatedScalar(
    nbs,
    pentsMap,
    biomeId,
    'iceClarity',
    rng,
    0.25,
    1.0,
    0.25
  );
  const bannerColor = resolveCorrelatedChoice(
    nbs,
    pentsMap,
    biomeId,
    'bannerColor',
    CITY_BANNER_COLORS,
    rng
  );
  const flowerColor = resolveCorrelatedChoice(
    nbs,
    pentsMap,
    biomeId,
    'flowerColor',
    PLAINS_FLOWER_COLORS,
    rng
  );

  // Quantized hue bucket [-1, -0.5, 0, 0.5, 1] for fast texture caching
  const hueBucket = Math.round(hueShift * 2) / 2;

  return {
    elevation,
    density,
    hueShift,
    hueBucket,
    weathering,
    canopyHeight,
    driftAngle,
    iceClarity,
    bannerColor,
    flowerColor,
    scatterCount: Math.round(5 + density * 11),
  };
}

/**
 * Shift a hex color string (#rrggbb) subtly in warmth/tint by `shift` in [-1, 1].
 */
export function tintHexColor(hexStr, biomeId, shift = 0) {
  if (!shift || Math.abs(shift) < 0.05) return hexStr;
  const n = parseInt(hexStr.replace('#', ''), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;

  if (biomeId === 'forest') {
    // -1 = deep pine blue-green, +1 = warm autumn russet/gold
    r = clamp(Math.round(r + shift * 34), 0, 255);
    g = clamp(Math.round(g + shift * 10), 0, 255);
    b = clamp(Math.round(b - shift * 20), 0, 255);
  } else if (biomeId === 'plains') {
    // -1 = lush spring green, +1 = golden dry savanna
    r = clamp(Math.round(r + shift * 30), 0, 255);
    g = clamp(Math.round(g - shift * 6), 0, 255);
    b = clamp(Math.round(b - shift * 18), 0, 255);
  } else if (biomeId === 'snow') {
    // -1 = crisp icy cyan, +1 = twilight frost lavender
    r = clamp(Math.round(r + shift * 18), 0, 255);
    g = clamp(Math.round(g - shift * 14), 0, 255);
    b = clamp(Math.round(b + shift * 14), 0, 255);
  } else {
    // city: -1 = cool slate stone, +1 = warm sandstone/terracotta
    r = clamp(Math.round(r + shift * 22), 0, 255);
    g = clamp(Math.round(g + shift * 8), 0, 255);
    b = clamp(Math.round(b - shift * 16), 0, 255);
  }

  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
