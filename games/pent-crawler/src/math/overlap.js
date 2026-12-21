// overlap.js
// Exact convex polygon intersection (Sutherland-Hodgman) to detect Origin Shrines:
// any non-origin pentagon that intersects and occludes > 50% of the Origin pentagon.

import {
  ORIGIN_COORD,
  R_UNIT,
  APOTHEM_UNIT,
  PENT_AREA_UNIT,
  LOCAL_EDGES,
  coordEq,
  coordToXY,
  tileVerticesXY,
} from './pentCoord.js';

const ORIGIN_VERTS = tileVerticesXY(ORIGIN_COORD);
const MAX_OVERLAP_DIST = 2 * R_UNIT + 1e-9;

/**
 * Clip a convex CCW polygon `subject` against a convex CCW polygon `clipPoly`.
 */
export function clipConvexPolygon(subject, clipPoly) {
  let output = subject;
  for (let i = 0; i < clipPoly.length; i++) {
    const a = clipPoly[i];
    const b = clipPoly[(i + 1) % clipPoly.length];
    const input = output;
    output = [];
    if (input.length === 0) break;

    const cross = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const intersect = (p1, p2) => {
      const c1 = cross(p1);
      const c2 = cross(p2);
      const denom = c1 - c2;
      if (Math.abs(denom) < 1e-15) return p1;
      const t = c1 / denom;
      return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
    };

    let s = input[input.length - 1];
    for (const e of input) {
      const eIn = cross(e) >= -1e-12;
      const sIn = cross(s) >= -1e-12;
      if (eIn) {
        if (!sIn) output.push(intersect(s, e));
        output.push(e);
      } else if (sIn) {
        output.push(intersect(s, e));
      }
      s = e;
    }
  }
  return output;
}

/**
 * Compute area of a simple polygon given CCW vertices.
 */
export function polygonArea(pts) {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    sum += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(sum) * 0.5;
}

/**
 * Fraction [0, 1] of the Origin pentagon occluded by `coord`.
 */
export function originOcclusion(coord) {
  if (coordEq(coord, ORIGIN_COORD)) return 1.0;
  const [cx, cy] = coordToXY(coord);
  if (Math.hypot(cx, cy) >= MAX_OVERLAP_DIST) return 0;
  const verts = tileVerticesXY(coord);
  const clipped = clipConvexPolygon(verts, ORIGIN_VERTS);
  const area = polygonArea(clipped);
  return Math.min(1, Math.max(0, area / PENT_AREA_UNIT));
}

/**
 * Returns true if the exact geometric origin point (0, 0) (center of the Origin tile)
 * lies inside (or on the boundary of) the pentagon `coord`.
 */
export function containsOriginPoint(coord) {
  const [cx, cy] = coordToXY(coord);
  if (Math.hypot(cx, cy) > R_UNIT + 1e-9) return false;
  const edges = LOCAL_EDGES[coord.sigma];
  for (let k = 0; k < 5; k++) {
    const n = edges[k].normal;
    // Vector from tile centroid to origin (0, 0) is (-cx, -cy)
    const proj = -cx * n[0] - cy * n[1];
    if (proj > APOTHEM_UNIT + 1e-12) return false;
  }
  return true;
}

/**
 * Returns true if `coord` is an Origin Shrine:
 * any non-origin pentagon that contains the actual exact origin point (0, 0).
 */
export function isOriginShrine(coord) {
  if (coordEq(coord, ORIGIN_COORD)) return false;
  return containsOriginPoint(coord);
}
