// pentGraph.js
// Canonical neighbor transitions and O(1) exact shortest-path distance to Origin.

import { EDGE_STEPS, makeCoord, coordToXY } from './pentCoord.js';

// Exact 20 * M^{-1} integer matrix mapping (xa, xb, yc, yd) -> 20 * (a0, a1, a2, a3)
// in the edge-step basis c = sum_{j=0}^3 a_j * e_j (with a4 = 0).
const INV_BASIS_X20 = Object.freeze([
  Object.freeze([10, -30, 0, 0]),
  Object.freeze([0, -10, 1, -5]),
  Object.freeze([5, -15, -2, 0]),
  Object.freeze([10, -20, 1, -5]),
]);

/**
 * Return the exact neighbor TileCoord across canonical edge k in {0..4}.
 * Because edge k of sigma=0 shares its midpoint and reverses endpoints with
 * edge k of sigma=1, crossing edge k ALWAYS enters edge k of the neighbor.
 */
export function neighborOf(coord, k) {
  const edge = ((k % 5) + 5) % 5;
  const step = EDGE_STEPS[edge];
  const sign = coord.sigma === 0 ? 1 : -1;
  return makeCoord(
    coord.xa + sign * step[0],
    coord.xb + sign * step[1],
    coord.yc + sign * step[2],
    coord.yd + sign * step[3],
    1 - coord.sigma
  );
}

/**
 * Return all 5 neighbors of a tile in canonical edge order k = 0..4.
 */
export function neighborsOf(coord) {
  return [
    neighborOf(coord, 0),
    neighborOf(coord, 1),
    neighborOf(coord, 2),
    neighborOf(coord, 3),
    neighborOf(coord, 4),
  ];
}

/**
 * Convert exact (xa, xb, yc, yd) to exact integer edge-basis coordinates
 * [a0, a1, a2, a3, 0] such that c = sum a_j * e_j.
 */
export function toEdgeBasis(coord) {
  const { xa, xb, yc, yd } = coord;
  const a = [0, 0, 0, 0, 0];
  for (let r = 0; r < 4; r++) {
    const row = INV_BASIS_X20[r];
    const num = row[0] * xa + row[1] * xb + row[2] * yc + row[3] * yd;
    const q = num / 20;
    if (!Number.isInteger(q)) {
      throw new Error(`Invalid pentagon lattice coordinate: ${coord.id}`);
    }
    a[r] = q;
  }
  return a;
}

/**
 * Exact O(1) shortest-path BFS hop distance from ORIGIN_COORD (0,0,0,0:0).
 * Verified with 0 mismatches against exact BFS for all tiles up to depth 8+.
 */
export function minWalkDistance(coord) {
  if (
    coord.xa === 0 &&
    coord.xb === 0 &&
    coord.yc === 0 &&
    coord.yd === 0 &&
    coord.sigma === 0
  ) {
    return 0;
  }
  const a = toEdgeBasis(coord);
  let best = Infinity;
  // Optimal uniform shift m lies at one of -a[j] (or +/-1 for parity boundary).
  for (let i = 0; i < 5; i++) {
    const base = -a[i];
    for (let dm = -1; dm <= 1; dm++) {
      const m = base + dm;
      let pos = 0;
      let neg = 0;
      for (let j = 0; j < 5; j++) {
        const b = a[j] + m;
        if (b > 0) pos += b;
        else if (b < 0) neg -= b;
      }
      const dist =
        coord.sigma === 0
          ? 2 * Math.max(pos, neg)
          : 2 * Math.max(pos - 1, neg) + 1;
      if (dist < best) best = dist;
    }
  }
  return best;
}

/**
 * Return the edge index k in {0..4} of `coord` that strictly decreases
 * minWalkDistance toward Home (useful for subtle homeward compass hints).
 * Returns -1 at Origin.
 */
export function homewardEdge(coord) {
  const d = minWalkDistance(coord);
  if (d === 0) return -1;
  let bestK = -1;
  let bestDist2 = Infinity;
  for (let k = 0; k < 5; k++) {
    const nb = neighborOf(coord, k);
    if (minWalkDistance(nb) === d - 1) {
      const [x, y] = coordToXY(nb);
      const dist2 = x * x + y * y;
      if (dist2 < bestDist2) {
        bestDist2 = dist2;
        bestK = k;
      }
    }
  }
  return bestK;
}
