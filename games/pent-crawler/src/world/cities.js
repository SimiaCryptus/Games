// cities.js
// Origin is always a City Tile; additional random frontier City Tiles are placed
// N hops into the unknown when spawning a run (and can expand deeper as you explore).

import { ORIGIN_COORD, parseCoordId } from '../math/pentCoord.js';
import { neighborsOf, minWalkDistance } from '../math/pentGraph.js';
import { isOriginShrine } from '../math/overlap.js';
import { makeRng, hashString, pick, randInt } from '../math/prng.js';
import { MAZE_SIZE_PRESETS } from './mazeGenerator.js';

const CITY_NAMES = [
  'Pentapolis',
  'Vespera Crossing',
  'Gilded Apothem',
  'Folded Bazaar',
  'Spire of Five',
  'Twin-Sheet Bastion',
  'Golden Deficit',
  'Lantern Alcove',
  'Astral Market',
  'Hollow Vertex',
  'Suncrown Haven',
  'Nightfold Keep',
];

const CITY_FLAVORS = [
  'Safe Haven · Five-Way Trade Plaza',
  'Safe Haven · Cartographers’ Outpost',
  'Safe Haven · Lantern-Lit Waystation',
  'Safe Haven · Free Port of the Covering Space',
  'Safe Haven · Guild of Bent Compasses',
];

/**
 * Walk `targetHops` steps into the unknown from `startCoord`, preferring tiles
 * whose exact minWalkDistance equals `minDepth`..`maxDepth` and avoiding
 * existing cities and Origin Shrines.
 */
function pickUnknownCityCoord(startCoord, targetHops, existingIds, rng) {
  let best = null;
  let bestDiff = Infinity;

  for (let attempt = 0; attempt < 40; attempt++) {
    let cur = startCoord;
    let prevId = null;
    for (let step = 0; step < targetHops; step++) {
      const nbs = neighborsOf(cur).filter((n) => n.id !== prevId && n.id !== ORIGIN_COORD.id);
      if (nbs.length === 0) break;
      // Bias outward so cities actually reach N hops into the unknown
      const curD = minWalkDistance(cur);
      const outward = nbs.filter((n) => minWalkDistance(n) > curD);
      prevId = cur.id;
      cur = pick(rng, outward.length > 0 && rng() < 0.78 ? outward : nbs);
    }

    if (existingIds.has(cur.id)) continue;
    if (isOriginShrine(cur)) continue;
    const d = minWalkDistance(cur);
    const diff = Math.abs(d - targetHops);
    if (diff === 0) return cur;
    if (diff < bestDiff) {
      bestDiff = diff;
      best = cur;
    }
  }
  return best;
}

/**
 * Generate the initial set of City Tiles for a run:
 * - Origin (0,0,0,0:0) is always the first City Tile ("Origin Haven").
 * - `count` random frontier City Tiles placed at escalating unknown hop distances N.
 */
export function generateInitialCities(worldSeed = 'pent-crawler-v1', count = 5) {
  const rng = makeRng(hashString(`${worldSeed}|cities-v1`));
  const cities = [];
  const existingIds = new Set([ORIGIN_COORD.id]);
  const usedNames = new Set(['Origin Haven']);

  cities.push({
    tileId: ORIGIN_COORD.id,
    name: 'Origin Haven',
    flavor: 'Zero-Depth Citadel · Safe Sanctuary',
    depth: 0,
    isOrigin: true,
    discovered: true,
  });

  // Escalating frontier distances N tiles into the unknown
  const targetDistances = [3, 5, 7, 9, 12];
  for (let i = 0; i < count; i++) {
    const baseN = targetDistances[i] ?? 12 + (i - 4) * 3;
    const hops = baseN + randInt(rng, 0, 1);
    const coord = pickUnknownCityCoord(ORIGIN_COORD, hops, existingIds, rng);
    if (!coord) continue;
    existingIds.add(coord.id);

    const availNames = CITY_NAMES.filter((n) => !usedNames.has(n));
    const name = availNames.length > 0 ? pick(rng, availNames) : `Frontier Haven ${i + 1}`;
    usedNames.add(name);

    cities.push({
      tileId: coord.id,
      name,
      flavor: pick(rng, CITY_FLAVORS),
      depth: minWalkDistance(coord),
      isOrigin: false,
      discovered: false,
    });
  }

  return cities;
}

/**
 * Generate safe haven Waystations inside a bounded Maze:
 * - Origin Haven is always the start city.
 * - 0..2 mid-maze Waystations placed near intermediate maze-path depths.
 */
export function generateMazeWaystations(mazeData, worldSeed = 'pent-crawler-v1') {
  const cities = [
    {
      tileId: ORIGIN_COORD.id,
      name: 'Origin Haven',
      flavor: 'Zero-Depth Citadel · Labyrinth Entrance',
      depth: 0,
      isOrigin: true,
      discovered: true,
    },
  ];
  if (!mazeData) return cities;

  const preset = MAZE_SIZE_PRESETS[mazeData.config?.mazeSize] || MAZE_SIZE_PRESETS.medium;
  const count = preset.waystations || 0;
  if (count <= 0) return cities;

  const rng = makeRng(hashString(`${worldSeed}|maze-waystations-v1|${mazeData.totalRooms}`));
  const usedIds = new Set([ORIGIN_COORD.id, mazeData.exitTileId, ...(mazeData.keystoneTileIds || [])]);
  const usedNames = new Set(['Origin Haven']);

  const candidates = [];
  for (const t of mazeData.tiles.values()) {
    if (usedIds.has(t.id)) continue;
    if (t.mazeDist < 3) continue;
    const coord = parseCoordId(t.id);
    if (isOriginShrine(coord)) continue;
    candidates.push(t);
  }

  const maxD = Math.max(4, mazeData.shortestPathLength);
  for (let i = 0; i < count && candidates.length > 0; i++) {
    const targetFrac = (i + 1) / (count + 1);
    const targetDist = Math.round(maxD * targetFrac);
    candidates.sort(
      (a, b) => Math.abs(a.mazeDist - targetDist) - Math.abs(b.mazeDist - targetDist)
    );
    const pool = candidates.slice(0, Math.min(5, candidates.length));
    const chosen = pick(rng, pool);
    if (!chosen || usedIds.has(chosen.id)) continue;
    usedIds.add(chosen.id);
    const idx = candidates.indexOf(chosen);
    if (idx !== -1) candidates.splice(idx, 1);

    const availNames = CITY_NAMES.filter((n) => !usedNames.has(n));
    const name = availNames.length > 0 ? pick(rng, availNames) : `Waystation ${i + 1}`;
    usedNames.add(name);

    cities.push({
      tileId: chosen.id,
      name,
      flavor: 'Safe Haven · Labyrinth Waystation',
      depth: chosen.mazeLevel,
      isOrigin: false,
      discovered: false,
    });
  }

  return cities;
}
