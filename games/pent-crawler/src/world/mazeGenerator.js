// mazeGenerator.js
// Deterministic bounded pentagonal labyrinth generator over the exact Q(sqrt(5), S) lattice.
// Uses graph-depth shells B_G(R) (optionally capped to a target room count) to guarantee a
// finite connected domain, carves passages via Backtracker / Growing-Tree / Prim's, supports
// optional braiding loops, places an Exit Sanctum at maximum maze-path distance, and provides
// exact BFS routing over open passages.

import { ORIGIN_COORD, parseCoordId } from '../math/pentCoord.js';
import { neighborOf, neighborsOf, minWalkDistance } from '../math/pentGraph.js';
import { isOriginShrine } from '../math/overlap.js';
import { makeRng, hashString } from '../math/prng.js';

export const MAZE_SIZE_PRESETS = Object.freeze({
  small: {
    id: 'small',
    label: 'Small',
    maxDepth: 3,
    targetRooms: 30,
    maxLevel: 4,
    waystations: 0,
    keystones: 1,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    maxDepth: 4,
    targetRooms: 75,
    maxLevel: 6,
    waystations: 1,
    keystones: 2,
  },
  large: {
    id: 'large',
    label: 'Large',
    maxDepth: 5,
    targetRooms: 170,
    maxLevel: 8,
    waystations: 2,
    keystones: 3,
  },
  grand: {
    id: 'grand',
    label: 'Grand',
    maxDepth: 6,
    targetRooms: 340,
    maxLevel: 10,
    waystations: 2,
    keystones: 3,
  },
});

export const MAZE_ALGORITHMS = Object.freeze(['backtracker', 'growing-tree', 'prims']);
export const MAZE_GOAL_TYPES = Object.freeze(['exit', 'shrines-and-exit']);

function popcount5(mask) {
  let m = mask & 31;
  let c = 0;
  while (m) {
    c += m & 1;
    m >>= 1;
  }
  return c;
}

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Build the finite connected domain V_maze of pentagon coordinates inside B_G(maxDepth).
 */
function buildBoundedDomain(preset, fullShell, rng) {
  const maxDepth = preset.maxDepth;
  const target = fullShell ? Infinity : preset.targetRooms;
  const domain = new Map();
  domain.set(ORIGIN_COORD.id, ORIGIN_COORD);

  if (fullShell) {
    const queue = [ORIGIN_COORD];
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      for (const nb of neighborsOf(cur)) {
        if (domain.has(nb.id)) continue;
        if (minWalkDistance(nb) <= maxDepth) {
          domain.set(nb.id, nb);
          queue.push(nb);
        }
      }
    }
    return domain;
  }

  // Seeded randomized frontier growth starting from Origin
  const frontier = [];
  const inFrontier = new Set();
  for (const nb of neighborsOf(ORIGIN_COORD)) {
    if (minWalkDistance(nb) <= maxDepth) {
      frontier.push(nb);
      inFrontier.add(nb.id);
    }
  }

  while (domain.size < target && frontier.length > 0) {
    // Slightly bias toward earlier (closer) frontier nodes while keeping organic shape
    const pickIdx =
      rng() < 0.65
        ? Math.floor(rng() * Math.min(frontier.length, 8))
        : Math.floor(rng() * frontier.length);
    const chosen = frontier.splice(pickIdx, 1)[0];
    if (domain.has(chosen.id)) continue;
    domain.set(chosen.id, chosen);

    for (const nb of neighborsOf(chosen)) {
      if (domain.has(nb.id) || inFrontier.has(nb.id)) continue;
      if (minWalkDistance(nb) <= maxDepth) {
        frontier.push(nb);
        inFrontier.add(nb.id);
      }
    }
  }

  return domain;
}

/**
 * Generate a complete, deterministic bounded pentagonal maze.
 */
export function generateMaze(worldSeed = 'pent-crawler-v1', rawConfig = {}) {
  const sizeKey = MAZE_SIZE_PRESETS[rawConfig.mazeSize] ? rawConfig.mazeSize : 'medium';
  const preset = MAZE_SIZE_PRESETS[sizeKey];
  const algorithm = MAZE_ALGORITHMS.includes(rawConfig.mazeAlgorithm)
    ? rawConfig.mazeAlgorithm
    : 'backtracker';
  const loopChance = Math.min(0.35, Math.max(0, Number(rawConfig.mazeLoopChance) || 0));
  const fullShell = Boolean(rawConfig.mazeFullShell);
  const goalType = MAZE_GOAL_TYPES.includes(rawConfig.mazeGoalType)
    ? rawConfig.mazeGoalType
    : 'exit';

  const config = {
    mazeSize: sizeKey,
    mazeAlgorithm: algorithm,
    mazeLoopChance: Math.round(loopChance * 100) / 100,
    mazeFullShell: fullShell,
    mazeGoalType: goalType,
  };

  const sig = `${worldSeed}|maze-v1|${config.mazeSize}|${config.mazeAlgorithm}|${config.mazeLoopChance}|${config.mazeFullShell ? 1 : 0}|${config.mazeGoalType}`;
  const rng = makeRng(hashString(sig));

  // 1. Bounded domain V_maze
  const domain = buildBoundedDomain(preset, fullShell, rng);

  // 2. Initialize masks and boundary flags
  const openMasks = new Map();
  const boundMasks = new Map();
  for (const [id, coord] of domain.entries()) {
    openMasks.set(id, 0);
    let bMask = 0;
    for (let k = 0; k < 5; k++) {
      if (!domain.has(neighborOf(coord, k).id)) {
        bMask |= 1 << k;
      }
    }
    boundMasks.set(id, bMask);
  }

  // 3. Carve spanning tree from ORIGIN_COORD
  const visited = new Set([ORIGIN_COORD.id]);
  const active = [ORIGIN_COORD];

  while (active.length > 0) {
    let idx;
    if (algorithm === 'backtracker') {
      idx = active.length - 1;
    } else if (algorithm === 'prims') {
      idx = Math.floor(rng() * active.length);
    } else {
      // growing-tree: 70% newest, 30% random
      idx = rng() < 0.7 ? active.length - 1 : Math.floor(rng() * active.length);
    }

    const cur = active[idx];
    const unvisitedEdges = [];
    for (let k = 0; k < 5; k++) {
      const nb = neighborOf(cur, k);
      if (domain.has(nb.id) && !visited.has(nb.id)) {
        unvisitedEdges.push({ k, nb });
      }
    }

    if (unvisitedEdges.length === 0) {
      active.splice(idx, 1);
      continue;
    }

    const chosen = unvisitedEdges[Math.floor(rng() * unvisitedEdges.length)];
    // Symmetric edge opening: edge k on cur <-> edge k on nb
    openMasks.set(cur.id, openMasks.get(cur.id) | (1 << chosen.k));
    openMasks.set(chosen.nb.id, openMasks.get(chosen.nb.id) | (1 << chosen.k));
    visited.add(chosen.nb.id);
    active.push(chosen.nb);
  }

  // 4. Optional braiding (open a fraction of internal closed walls, preferring dead ends)
  if (loopChance > 0) {
    const deadEndWalls = [];
    const otherWalls = [];
    for (const [id, coord] of domain.entries()) {
      const mask = openMasks.get(id);
      for (let k = 0; k < 5; k++) {
        if (mask & (1 << k)) continue;
        const nb = neighborOf(coord, k);
        if (!domain.has(nb.id)) continue;
        if (id >= nb.id) continue; // deduplicate undirected edge
        const isDeadEnd = popcount5(mask) === 1 || popcount5(openMasks.get(nb.id)) === 1;
        if (isDeadEnd) deadEndWalls.push({ u: id, v: nb.id, k });
        else otherWalls.push({ u: id, v: nb.id, k });
      }
    }
    shuffleInPlace(deadEndWalls, rng);
    shuffleInPlace(otherWalls, rng);
    const ordered = [...deadEndWalls, ...otherWalls];
    const targetOpens = Math.round(ordered.length * loopChance);
    for (let i = 0; i < targetOpens && i < ordered.length; i++) {
      const { u, v, k } = ordered[i];
      openMasks.set(u, openMasks.get(u) | (1 << k));
      openMasks.set(v, openMasks.get(v) | (1 << k));
    }
  }

  // 5. BFS from ORIGIN_COORD over open edges to compute exact maze-path distances
  const mazeDist = new Map();
  mazeDist.set(ORIGIN_COORD.id, 0);
  const bfsQueue = [ORIGIN_COORD];
  let qHead = 0;
  let maxMazeDist = 0;

  while (qHead < bfsQueue.length) {
    const cur = bfsQueue[qHead++];
    const d = mazeDist.get(cur.id);
    if (d > maxMazeDist) maxMazeDist = d;
    const mask = openMasks.get(cur.id);
    for (let k = 0; k < 5; k++) {
      if (!(mask & (1 << k))) continue;
      const nb = neighborOf(cur, k);
      if (!mazeDist.has(nb.id)) {
        mazeDist.set(nb.id, d + 1);
        bfsQueue.push(nb);
      }
    }
  }

  // 6. Pick Exit Sanctum at maximum maze-path distance (tie-break: dead-end, then lattice depth)
  let exitTileId = ORIGIN_COORD.id;
  let bestExitScore = -Infinity;
  for (const [id, coord] of domain.entries()) {
    if (id === ORIGIN_COORD.id) continue;
    const d = mazeDist.get(id) ?? 0;
    const deadEndBonus = popcount5(openMasks.get(id)) === 1 ? 0.5 : 0;
    const latticeD = minWalkDistance(coord);
    const score = d * 100 + deadEndBonus * 10 + latticeD * 0.1;
    if (score > bestExitScore || (score === bestExitScore && id < exitTileId)) {
      bestExitScore = score;
      exitTileId = id;
    }
  }

  // 7. Pick Keystone tiles if goalType === 'shrines-and-exit'
  const keystoneTileIds = [];
  if (goalType === 'shrines-and-exit') {
    const desired = preset.keystones;
    const candidates = [];
    for (const [id, coord] of domain.entries()) {
      if (id === ORIGIN_COORD.id || id === exitTileId) continue;
      const d = mazeDist.get(id) ?? 0;
      if (d < 2) continue;
      const shrine = isOriginShrine(coord);
      const deadEnd = popcount5(openMasks.get(id)) === 1;
      candidates.push({
        id,
        score: (shrine ? 200 : 0) + (deadEnd ? 60 : 0) + d * 4 + rng() * 5,
      });
    }
    candidates.sort((a, b) => b.score - a.score);
    for (let i = 0; i < desired && i < candidates.length; i++) {
      keystoneTileIds.push(candidates[i].id);
    }
  }
  const keystoneSet = new Set(keystoneTileIds);

  // 8. Assemble per-tile maze records with permanent non-adaptive mazeLevel
  const tiles = new Map();
  const denom = Math.max(1, maxMazeDist - 1);
  for (const [id, coord] of domain.entries()) {
    const d = mazeDist.get(id) ?? 0;
    const level =
      id === ORIGIN_COORD.id
        ? 0
        : Math.max(1, Math.round(1 + (preset.maxLevel - 1) * ((d - 1) / denom)));
    tiles.set(id, {
      id,
      openEdgesMask: openMasks.get(id),
      boundaryMask: boundMasks.get(id),
      mazeDist: d,
      mazeLevel: level,
      latticeDepth: minWalkDistance(coord),
      isExit: id === exitTileId,
      isKeystone: keystoneSet.has(id),
    });
  }

  return {
    seed: worldSeed,
    config,
    tiles,
    exitTileId,
    keystoneTileIds,
    shortestPathLength: mazeDist.get(exitTileId) ?? 0,
    totalRooms: tiles.size,
  };
}

export function getOpenEdges(mazeData, tileId) {
  if (!mazeData) return [true, true, true, true, true];
  const rec = mazeData.tiles.get(tileId);
  if (!rec) return [false, false, false, false, false];
  const m = rec.openEdgesMask;
  return [
    Boolean(m & 1),
    Boolean(m & 2),
    Boolean(m & 4),
    Boolean(m & 8),
    Boolean(m & 16),
  ];
}

export function getBoundaryEdges(mazeData, tileId) {
  if (!mazeData) return [false, false, false, false, false];
  const rec = mazeData.tiles.get(tileId);
  if (!rec) return [true, true, true, true, true];
  const m = rec.boundaryMask;
  return [
    Boolean(m & 1),
    Boolean(m & 2),
    Boolean(m & 4),
    Boolean(m & 8),
    Boolean(m & 16),
  ];
}

export function isEdgeOpen(mazeData, tileId, k) {
  if (!mazeData) return true;
  const rec = mazeData.tiles.get(tileId);
  if (!rec) return false;
  return Boolean(rec.openEdgesMask & (1 << (((k % 5) + 5) % 5)));
}

export function isBoundaryEdge(mazeData, tileId, k) {
  if (!mazeData) return false;
  const rec = mazeData.tiles.get(tileId);
  if (!rec) return true;
  return Boolean(rec.boundaryMask & (1 << (((k % 5) + 5) % 5)));
}

/**
 * Exact BFS on the carved maze graph returning the first edge k in {0..4}
 * on a shortest open path from `fromTileId` to `targetTileId`, or -1 if same/unreachable.
 */
export function mazeShortestNextEdge(mazeData, fromTileId, targetTileId) {
  if (!mazeData || fromTileId === targetTileId) return -1;
  if (!mazeData.tiles.has(fromTileId) || !mazeData.tiles.has(targetTileId)) return -1;

  // BFS backwards from targetTileId so the first edge reached from fromTileId is immediately known
  const visited = new Set([targetTileId]);
  const queue = [targetTileId];
  let head = 0;

  while (head < queue.length) {
    const curId = queue[head++];
    const rec = mazeData.tiles.get(curId);
    if (!rec) continue;
    const coord = parseCoordId(curId);
    const mask = rec.openEdgesMask;

    for (let k = 0; k < 5; k++) {
      if (!(mask & (1 << k))) continue;
      const nb = neighborOf(coord, k);
      if (nb.id === fromTileId) {
        // Because edge k is symmetric, fromTileId crosses edge k to reach curId
        return k;
      }
      if (!visited.has(nb.id) && mazeData.tiles.has(nb.id)) {
        visited.add(nb.id);
        queue.push(nb.id);
      }
    }
  }
  return -1;
}

export function serializeMaze(mazeData) {
  if (!mazeData) return null;
  const tiles = [];
  for (const t of mazeData.tiles.values()) {
    tiles.push([
      t.id,
      t.openEdgesMask,
      t.boundaryMask,
      t.mazeDist,
      t.mazeLevel,
      t.latticeDepth,
    ]);
  }
  return {
    seed: mazeData.seed,
    config: mazeData.config,
    exitTileId: mazeData.exitTileId,
    keystoneTileIds: mazeData.keystoneTileIds,
    shortestPathLength: mazeData.shortestPathLength,
    totalRooms: mazeData.totalRooms,
    tiles,
  };
}

export function hydrateMaze(raw) {
  if (!raw || !Array.isArray(raw.tiles)) return null;
  const keystoneSet = new Set(raw.keystoneTileIds || []);
  const tiles = new Map();
  for (const row of raw.tiles) {
    if (!Array.isArray(row) || row.length < 5) continue;
    const [id, openEdgesMask, boundaryMask, mazeDist, mazeLevel, latticeDepth] = row;
    tiles.set(id, {
      id,
      openEdgesMask,
      boundaryMask,
      mazeDist,
      mazeLevel,
      latticeDepth: latticeDepth ?? 0,
      isExit: id === raw.exitTileId,
      isKeystone: keystoneSet.has(id),
    });
  }
  return {
    seed: raw.seed || 'pent-crawler-v1',
    config: raw.config || {},
    tiles,
    exitTileId: raw.exitTileId,
    keystoneTileIds: raw.keystoneTileIds || [],
    shortestPathLength: raw.shortestPathLength ?? 0,
    totalRooms: tiles.size,
  };
}
