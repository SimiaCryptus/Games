import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ORIGIN_COORD,
  coordEq,
  coordToXY,
  parseCoordId,
} from '../src/math/pentCoord.js';
import {
  neighborOf,
  neighborsOf,
  minWalkDistance,
  homewardEdge,
} from '../src/math/pentGraph.js';
import { originOcclusion, containsOriginPoint, isOriginShrine } from '../src/math/overlap.js';
import { makeRng } from '../src/math/prng.js';

test('edge crossing is an exact involution and flips sigma (Z2 bipartite)', () => {
  const rng = makeRng(42);
  let cur = ORIGIN_COORD;
  for (let step = 0; step < 500; step++) {
    const k = Math.floor(rng() * 5);
    const next = neighborOf(cur, k);
    assert.equal(next.sigma, 1 - cur.sigma);
    const back = neighborOf(next, k);
    assert.ok(coordEq(back, cur), `step ${step}: crossing edge ${k} twice did not return`);
    assert.ok(coordEq(parseCoordId(next.id), next));
    cur = next;
  }
});

test('10-step vertex loop closes exactly with trivial Z2 holonomy', () => {
  // Geometrically walk around vertex 0 of Origin (0, +R) by always crossing
  // the other edge incident to that exact vertex.
  const [vx, vy] = [0, 0.85065080835204];
  let cur = ORIGIN_COORD;
  let cameFromEdge = -1;
  const visited = new Set([cur.id]);
  for (let step = 0; step < 10; step++) {
    // Find the edge incident to (vx, vy) that is not cameFromEdge
    let nextEdge = -1;
    const [cx, cy] = coordToXY(cur);
    for (let k = 0; k < 5; k++) {
      if (k === cameFromEdge) continue;
      // Check if neighbor across k shares the vertex (vx, vy)
      const nb = neighborOf(cur, k);
      const [nx, ny] = coordToXY(nb);
      // Both tile centers must be at circumradius R from (vx, vy)
      if (Math.abs(Math.hypot(nx - vx, ny - vy) - 0.85065080835204) < 1e-6) {
        nextEdge = k;
        break;
      }
    }
    assert.ok(nextEdge !== -1, `no incident edge found at step ${step}`);
    cur = neighborOf(cur, nextEdge);
    cameFromEdge = nextEdge;
    if (step < 9) {
      assert.ok(!visited.has(cur.id), `premature closure at step ${step + 1}`);
      visited.add(cur.id);
    }
  }
  assert.ok(coordEq(cur, ORIGIN_COORD), `10-step loop ended at ${cur.id}`);
  assert.equal(cur.sigma, 0);
});

test('O(1) minWalkDistance matches exact BFS for all tiles up to depth 8', () => {
  const visited = new Map();
  visited.set(ORIGIN_COORD.id, { coord: ORIGIN_COORD, depth: 0 });
  const queue = [ORIGIN_COORD];
  let head = 0;

  while (head < queue.length) {
    const cur = queue[head++];
    const d = visited.get(cur.id).depth;
    if (d >= 8) continue;
    for (const nb of neighborsOf(cur)) {
      if (!visited.has(nb.id)) {
        visited.set(nb.id, { coord: nb, depth: d + 1 });
        queue.push(nb);
      }
    }
  }

  assert.equal(visited.size, 2031);
  for (const { coord, depth } of visited.values()) {
    assert.equal(
      minWalkDistance(coord),
      depth,
      `minWalkDistance mismatch at ${coord.id} (BFS=${depth})`
    );
    if (depth > 0) {
      const hk = homewardEdge(coord);
      assert.ok(hk >= 0 && hk < 5);
      assert.equal(minWalkDistance(neighborOf(coord, hk)), depth - 1);
    }
  }
});

test('Origin Shrines (contains exact origin point 0,0) match exact counts at depths 0..10', () => {
  const visited = new Map();
  visited.set(ORIGIN_COORD.id, { coord: ORIGIN_COORD, depth: 0 });
  const queue = [ORIGIN_COORD];
  let head = 0;

  while (head < queue.length) {
    const cur = queue[head++];
    const d = visited.get(cur.id).depth;
    if (d >= 10) continue;
    for (const nb of neighborsOf(cur)) {
      if (!visited.has(nb.id)) {
        visited.set(nb.id, { coord: nb, depth: d + 1 });
        queue.push(nb);
      }
    }
  }

  const shrinesByDepth = {};
  for (const { coord, depth } of visited.values()) {
    if (isOriginShrine(coord)) {
      shrinesByDepth[depth] = (shrinesByDepth[depth] || 0) + 1;
      assert.equal(containsOriginPoint(coord), true);
    }
  }

  assert.deepEqual(shrinesByDepth, { 3: 5, 6: 10, 9: 5, 10: 10 });
  assert.equal(containsOriginPoint(ORIGIN_COORD), true);
  assert.equal(originOcclusion(ORIGIN_COORD), 1.0);
  assert.equal(isOriginShrine(ORIGIN_COORD), false);

  // Sanity check that centroid distance for depth 3 shrines is ~0.5257
  for (const { coord, depth } of visited.values()) {
    if (depth === 3 && isOriginShrine(coord)) {
      const [x, y] = coordToXY(coord);
      assert.ok(Math.abs(Math.hypot(x, y) - 0.52573) < 1e-3);
    }
  }
});
