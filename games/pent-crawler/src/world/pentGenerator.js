// pentGenerator.js
// Deterministic procedural mini-level generator for any pentagon TileCoord.
// Maps 2D math (x, y) to 3D XZ plane via (x3d = x * WORLD_SCALE, z3d = -y * WORLD_SCALE).

import {
  WORLD_SCALE,
  PENT_RADIUS,
  PENT_APOTHEM,
  CORNER_PILLAR_RADIUS,
} from '../config.js';
import {
  ORIGIN_COORD,
  LOCAL_VERTS,
  LOCAL_EDGES,
  coordEq,
  coordToXY,
} from '../math/pentCoord.js';
import { minWalkDistance } from '../math/pentGraph.js';
import { originOcclusion, isOriginShrine } from '../math/overlap.js';
import { tileRng, randRange, randInt, pick } from '../math/prng.js';
import { generateItem } from '../gameplay/loot.js';

/**
 * Convert 2D math [x, y] (unit-edge scale) to 3D world [x, z] (meters).
 */
export function mathToXZ(mx, my) {
  return [mx * WORLD_SCALE, -my * WORLD_SCALE];
}

/**
 * Generate the deterministic static layout and initial enemy roster for a pentagon.
 */
export function generatePentLayout(
  coord,
  worldSeed = 'pent-crawler-v1',
  cityInfo = null,
  biome = null,
  biomeParams = null,
  propDensityMult = 1.0,
  mazeTileInfo = null
) {
  const latticeDepth = minWalkDistance(coord);
  const depth = mazeTileInfo ? mazeTileInfo.mazeLevel : latticeDepth;
  const mazeDist = mazeTileInfo ? mazeTileInfo.mazeDist : null;
  const openEdges = mazeTileInfo
    ? [0, 1, 2, 3, 4].map((k) => Boolean(mazeTileInfo.openEdgesMask & (1 << k)))
    : [true, true, true, true, true];
  const boundaryEdges = mazeTileInfo
    ? [0, 1, 2, 3, 4].map((k) => Boolean(mazeTileInfo.boundaryMask & (1 << k)))
    : [false, false, false, false, false];
  const isHome = coordEq(coord, ORIGIN_COORD);
  const isCity = isHome || !!cityInfo;
  const isExit = !isCity && Boolean(mazeTileInfo?.isExit);
  const isKeystone = !isCity && !isExit && Boolean(mazeTileInfo?.isKeystone);
  const resolvedBiome = isCity || isExit ? 'city' : biome || 'city';
  const bp = biomeParams || {
    elevation: 0.5,
    density: 0.5,
    hueShift: 0,
    hueBucket: 0,
    weathering: 0.3,
    canopyHeight: 1.0,
    driftAngle: 0,
    iceClarity: 0.65,
    bannerColor: 0xb45309,
    flowerColor: 0xfacc15,
    scatterCount: 9,
  };
  const cityName = cityInfo?.name || (isHome ? 'Origin Haven' : null);
  const cityFlavor = cityInfo?.flavor || (isHome ? 'Zero-Depth Citadel · Safe Sanctuary' : null);
  const occlusion = originOcclusion(coord);
  const shrine = !isCity && isOriginShrine(coord);
  const rng = tileRng(worldSeed, coord.id, 'layout');

  const localVertsXZ = LOCAL_VERTS[coord.sigma].map(([vx, vy]) => mathToXZ(vx, vy));
  const localEdgesXZ = LOCAL_EDGES[coord.sigma].map((e) => ({
    k: e.k,
    v0: mathToXZ(e.v0[0], e.v0[1]),
    v1: mathToXZ(e.v1[0], e.v1[1]),
    mid: mathToXZ(e.mid[0], e.mid[1]),
    // Outward normal in XZ: (nx, -ny)
    normal: [e.normal[0], -e.normal[1]],
  }));

  // Solid corner pillars at the 5 vertices (prevent ambiguous corner crossing)
  const cornerPillars = localVertsXZ.map(([x, z], k) => ({
    x,
    z,
    r: CORNER_PILLAR_RADIUS,
    h: 3.4,
    kind: 'corner',
    k,
  }));

  const obstacles = [];
  let archetype = 'courtyard';

  if (isHome) {
    archetype = 'home';
  } else if (isCity) {
    archetype = 'city';
  } else if (isExit) {
    archetype = 'exit';
    // 5 ceremonial pillars framing the Exit Sanctum
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3 + (coord.sigma ? Math.PI / 3 : 0);
      obstacles.push({
        x: Math.cos(a) * 8.4,
        z: Math.sin(a) * 8.4,
        r: 1.2,
        h: 3.6,
        kind: 'obelisk',
      });
    }
  } else if (shrine) {
    archetype = 'shrine';
    // 3 gentle flanking obelisks around the shrine altar (keeping clear center)
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3 + (coord.sigma ? Math.PI / 3 : 0);
      obstacles.push({
        x: Math.cos(a) * 8.6,
        z: Math.sin(a) * 8.6,
        r: 1.15,
        h: 3.2,
        kind: 'obelisk',
      });
    }
  } else {
    archetype = pick(rng, ['courtyard', 'cloister', 'ring']);
    const baseCount =
      archetype === 'courtyard'
        ? randInt(rng, 2, 3)
        : archetype === 'cloister'
          ? randInt(rng, 3, 5)
          : randInt(rng, 2, 4);
    // Modulate obstacle count smoothly with correlated density parameter & user density multiplier
    const count = Math.max(
      1,
      Math.min(7, Math.round(baseCount * (0.65 + bp.density * 0.7) * propDensityMult))
    );
    const heightScale = 0.8 + bp.elevation * 0.45;

    for (let i = 0; i < count; i++) {
      for (let attempt = 0; attempt < 20; attempt++) {
        const ang = rng() * Math.PI * 2;
        const dist =
          archetype === 'ring' ? randRange(rng, 5.5, 9.2) : randRange(rng, 3.2, 9.8);
        const x = Math.cos(ang) * dist;
        const z = Math.sin(ang) * dist;
        const r = randRange(rng, 1.0, 1.65);

        // Keep center clear for floor sigil & spawns
        if (Math.hypot(x, z) < 2.8 + r) continue;

        // Keep open archway approaches clear (closed walls need less clearance)
        let clear = true;
        for (const e of localEdgesXZ) {
          const minEdgeDist = openEdges[e.k] ? 5.2 + r : 2.6 + r;
          if (Math.hypot(x - e.mid[0], z - e.mid[1]) < minEdgeDist) {
            clear = false;
            break;
          }
        }
        if (!clear) continue;

        // Keep obstacles spaced apart so player never gets wedged
        for (const o of obstacles) {
          if (Math.hypot(x - o.x, z - o.z) < r + o.r + 2.4) {
            clear = false;
            break;
          }
        }
        if (!clear) continue;

        obstacles.push({
          x,
          z,
          r,
          h: randRange(rng, 2.0, 3.8) * heightScale,
          kind: archetype === 'cloister' ? 'ruin' : 'pillar',
        });
        break;
      }
    }
  }

  // Non-colliding decorative ground scatter driven by biomeParams
  const decorProps = [];
  const decorRng = tileRng(worldSeed, coord.id, 'decor-v1');
  const decorTarget = Math.round(
    (isCity ? Math.min(6, bp.scatterCount) : bp.scatterCount) * propDensityMult
  );
  for (let i = 0; i < decorTarget; i++) {
    const ang = decorRng() * Math.PI * 2;
    const dist = randRange(decorRng, 3.6, 12.2);
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    // Keep clear of center medallion & archway thresholds
    let ok = Math.hypot(x, z) > 4.2;
    if (ok) {
      for (const e of localEdgesXZ) {
        if (Math.hypot(x - e.mid[0], z - e.mid[1]) < 3.6) {
          ok = false;
          break;
        }
      }
    }
    if (ok) {
      for (const o of obstacles) {
        if (Math.hypot(x - o.x, z - o.z) < o.r + 0.9) {
          ok = false;
          break;
        }
      }
    }
    if (!ok) continue;
    decorProps.push({
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      scale: Number(randRange(decorRng, 0.7, 1.35).toFixed(2)),
      rot: Number((decorRng() * Math.PI * 2).toFixed(2)),
      variant: decorRng() < 0.5 ? 0 : 1,
    });
  }

  // Deterministic enemy spawn roster (strictly scaled by depth d; cities are safe havens)
  const enemySpawns = [];
  if (!isCity) {
    const enemyRng = tileRng(worldSeed, coord.id, 'enemies');
    if (isExit) {
      // Exit Sanctum: 1 Exit Warden (guardian) + 2 escorts
      enemySpawns.push({
        slot: 0,
        type: 'guardian',
        depth,
        x: 0,
        z: -3.6,
        carriedItem: generateItem(enemyRng, depth + 1, `${coord.id}-warden`, {
          minRarity: depth >= 6 ? 'relic' : 'rare',
        }),
      });
      for (let i = 1; i <= 2; i++) {
        const a = (i === 1 ? -1 : 1) * 0.95 + Math.PI / 2;
        enemySpawns.push({
          slot: i,
          type: i === 1 ? 'caster' : 'brute',
          depth,
          x: Math.cos(a) * 6.4,
          z: Math.sin(a) * 6.4,
          carriedItem: generateItem(enemyRng, depth, `${coord.id}-e${i}`),
        });
      }
    } else if (shrine) {
      // Origin Shrine: 1 Shrine Guardian + 2 escorts
      enemySpawns.push({
        slot: 0,
        type: 'guardian',
        depth,
        x: 0,
        z: -3.2,
        carriedItem: generateItem(enemyRng, depth, `${coord.id}-e0`, { minRarity: 'rare' }),
      });
      for (let i = 1; i <= 2; i++) {
        const a = (i === 1 ? -1 : 1) * 0.9 + Math.PI / 2;
        enemySpawns.push({
          slot: i,
          type: i === 1 ? 'caster' : 'skirmisher',
          depth,
          x: Math.cos(a) * 6.2,
          z: Math.sin(a) * 6.2,
          carriedItem: generateItem(enemyRng, depth, `${coord.id}-e${i}`),
        });
      }
    } else {
      const minCount = depth <= 2 ? 2 : depth <= 4 ? 3 : 4;
      const maxCount = Math.min(6, minCount + 1);
      const count = randInt(enemyRng, minCount, maxCount);

      for (let slot = 0; slot < count; slot++) {
        const pool = ['skirmisher'];
        if (depth >= 1 && (coord.sigma === 1 || depth >= 2)) pool.push('brute');
        if (depth >= 2) pool.push('caster');
        if (depth >= 4 && coord.sigma === 1) pool.push('caster');
        const type = pick(enemyRng, pool);

        let sx = 0;
        let sz = 0;
        for (let attempt = 0; attempt < 25; attempt++) {
          const ang = enemyRng() * Math.PI * 2;
          const dist = randRange(enemyRng, 2.5, 9.5);
          const x = Math.cos(ang) * dist;
          const z = Math.sin(ang) * dist;
          let ok = true;
          for (const o of obstacles) {
            if (Math.hypot(x - o.x, z - o.z) < o.r + 1.4) {
              ok = false;
              break;
            }
          }
          if (!ok) continue;
          for (const prev of enemySpawns) {
            if (Math.hypot(x - prev.x, z - prev.z) < 2.6) {
              ok = false;
              break;
            }
          }
          if (ok) {
            sx = x;
            sz = z;
            break;
          }
        }

        enemySpawns.push({
          slot,
          type,
          depth,
          x: sx,
          z: sz,
          carriedItem: generateItem(enemyRng, depth, `${coord.id}-e${slot}`),
        });
      }
    }
  }

  // Relative offset of Origin centroid from this tile (for Shrine Ghost-of-Home overlay)
  let originOffsetXZ = null;
  if (shrine) {
    const [cx, cy] = coordToXY(coord);
    originOffsetXZ = mathToXZ(-cx, -cy);
  }

  // Shrine chest loot (deterministic, one-time)
  let shrineChest = null;
  if (shrine) {
    const chestRng = tileRng(worldSeed, coord.id, 'shrine-chest');
    shrineChest = {
      x: 0,
      z: 0,
      item: generateItem(chestRng, depth + 1, `${coord.id}-chest`, {
        minRarity: depth >= 9 ? 'relic' : 'rare',
      }),
    };
  }

  // Exit Portal & Keystone Altar interactables (Maze Mode)
  const exitPortal = isExit ? { x: 0, z: 0 } : null;
  const keystoneAltar = isKeystone ? { x: 0, z: shrine ? 3.4 : 0 } : null;

  return {
    coord,
    depth,
    latticeDepth,
    mazeDist,
    openEdges,
    boundaryEdges,
    isHome,
    isCity,
    isExit,
    isKeystone,
    exitPortal,
    keystoneAltar,
    biome: resolvedBiome,
    biomeParams: bp,
    cityName,
    cityFlavor,
    isShrine: shrine,
    occlusion,
    archetype,
    localVertsXZ,
    localEdgesXZ,
    cornerPillars,
    obstacles,
    decorProps,
    enemySpawns,
    originOffsetXZ,
    shrineChest,
    radius: PENT_RADIUS,
    apothem: PENT_APOTHEM,
  };
}
