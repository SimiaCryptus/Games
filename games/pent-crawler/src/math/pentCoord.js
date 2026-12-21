// pentCoord.js
// Exact 4D rational/integer coordinate system for regular pentagon centroids
// over Q(sqrt(5), S) where S = sqrt(10 + 2*sqrt(5)) = 4*sin(72 deg).
//
// Every pentagon centroid (x, y) in the infinite edge-reflection lattice has:
//   x = (xa + xb * sqrt(5)) / 4
//   y = (yc + yd * sqrt(5)) * S / 40
// where xa, xb, yc, yd are EXACT integers, plus orientation bit sigma in {0, 1}
// (0 = upright / Day pent, 1 = inverted / Night pent) per sheet_fix.md.

export const SQRT5 = Math.sqrt(5);
export const S_CONST = Math.sqrt(10 + 2 * SQRT5); // 4 * sin(72 deg) ~= 3.804226065180614
export const R_UNIT = (S_CONST * SQRT5) / 10; // unit-edge circumradius ~= 0.85065080835204
export const APOTHEM_UNIT = 1 / (2 * Math.tan(Math.PI / 5)); // ~= 0.6881909602355868
export const PENT_AREA_UNIT = (5 * 1 * APOTHEM_UNIT) / 2; // ~= 1.720477400588967

// Exact integer edge-step vectors e_k for sigma = 0 -> 1.
// Edge k connects CCW vertex k to vertex (k+1) mod 5, starting at v0 = (0, +R) for sigma = 0.
// For sigma = 1 -> 0 (v0 = (0, -R)), the step vector across edge k is -EDGE_STEPS[k].
export const EDGE_STEPS = Object.freeze([
  Object.freeze([-1, -1, 5, 3]), // k = 0: upper-left
  Object.freeze([-3, -1, 0, -2]), // k = 1: lower-left
  Object.freeze([0, 0, -10, -2]), // k = 2: bottom horizontal
  Object.freeze([3, 1, 0, -2]), // k = 3: lower-right
  Object.freeze([1, 1, 5, 3]), // k = 4: upper-right
]);

// Canonical unit-edge pentagon vertices (float64) for sigma = 0 (apex +y) and sigma = 1 (apex -y).
function makeLocalVerts(sigma) {
  const baseAngle = sigma === 0 ? Math.PI / 2 : -Math.PI / 2;
  const verts = [];
  for (let k = 0; k < 5; k++) {
    const a = baseAngle + k * ((2 * Math.PI) / 5);
    verts.push(Object.freeze([R_UNIT * Math.cos(a), R_UNIT * Math.sin(a)]));
  }
  return Object.freeze(verts);
}

export const LOCAL_VERTS = Object.freeze([makeLocalVerts(0), makeLocalVerts(1)]);

// Outward unit normal & edge midpoint (in unit-edge local coordinates) for each edge k and sigma.
function makeLocalEdges(sigma) {
  const verts = LOCAL_VERTS[sigma];
  const edges = [];
  for (let k = 0; k < 5; k++) {
    const v0 = verts[k];
    const v1 = verts[(k + 1) % 5];
    const mx = (v0[0] + v1[0]) * 0.5;
    const my = (v0[1] + v1[1]) * 0.5;
    const len = Math.hypot(mx, my);
    edges.push(
      Object.freeze({
        k,
        v0,
        v1,
        mid: Object.freeze([mx, my]),
        normal: Object.freeze([mx / len, my / len]), // outward unit normal
        tangent: Object.freeze([v1[0] - v0[0], v1[1] - v0[1]]), // unit edge tangent (CCW)
      })
    );
  }
  return Object.freeze(edges);
}

export const LOCAL_EDGES = Object.freeze([makeLocalEdges(0), makeLocalEdges(1)]);

/**
 * Construct a canonical immutable TileCoord.
 */
export function makeCoord(xa, xb, yc, yd, sigma = 0) {
  const s = sigma & 1;
  return Object.freeze({
    xa: xa | 0,
    xb: xb | 0,
    yc: yc | 0,
    yd: yd | 0,
    sigma: s,
    id: `${xa | 0},${xb | 0},${yc | 0},${yd | 0}:${s}`,
  });
}

export const ORIGIN_COORD = makeCoord(0, 0, 0, 0, 0);

/**
 * Parse a canonical tile ID back into a TileCoord.
 */
export function parseCoordId(id) {
  const [coords, sStr] = id.split(':');
  const [xa, xb, yc, yd] = coords.split(',').map((n) => parseInt(n, 10));
  return makeCoord(xa, xb, yc, yd, parseInt(sStr, 10));
}

/**
 * Exact equality check.
 */
export function coordEq(a, b) {
  return (
    a.xa === b.xa &&
    a.xb === b.xb &&
    a.yc === b.yc &&
    a.yd === b.yd &&
    a.sigma === b.sigma
  );
}

/**
 * Project exact 4D coordinate to 2D Cartesian float64 [x, y] (unit-edge scale).
 */
export function coordToXY(c) {
  const x = (c.xa + c.xb * SQRT5) * 0.25;
  const y = (c.yc + c.yd * SQRT5) * S_CONST * 0.025;
  return [x, y];
}

/**
 * Human-readable algebraic string for HUD / debug display.
 */
export function coordToLabel(c) {
  return `(${c.xa}, ${c.xb}, ${c.yc}, ${c.yd}) · ${c.sigma === 0 ? 'Day' : 'Night'}`;
}

/**
 * World-space vertices (unit-edge scale) of a tile.
 */
export function tileVerticesXY(c) {
  const [cx, cy] = coordToXY(c);
  const local = LOCAL_VERTS[c.sigma];
  return local.map(([vx, vy]) => [cx + vx, cy + vy]);
}
