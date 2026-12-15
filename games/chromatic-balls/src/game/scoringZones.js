/**
 * Shuffleboard zone & Hanger scoring + Golf Par evaluation helpers.
 */

import { pointInRect } from '../engine/terrain.js';

/**
 * Evaluate all active non-cue balls/pucks resting in Shuffleboard Scoring Zones.
 * Returns { totalPoints, entries: [{ ball, zone, points, isHanger }] }.
 */
export function evaluateShuffleboardZones(balls, shuffleZones = []) {
  if (!shuffleZones.length) return { totalPoints: 0, entries: [] };

  let totalPoints = 0;
  const entries = [];

  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    if (!b.active || b.kind === 'cue') continue;

    // Pick the highest-value zone containing the ball's center
    let bestZone = null;
    for (let z = 0; z < shuffleZones.length; z++) {
      const sz = shuffleZones[z];
      if (pointInRect(b.x, b.y, sz)) {
        if (!bestZone || sz.points > bestZone.points) {
          bestZone = sz;
        }
      }
    }

    if (!bestZone) continue;

    // Check for Shuffleboard Hanger: overhanging the pit edge!
    let isHanger = false;
    const edgeMargin = b.radius * 0.85;
    if (bestZone.hangerEdge === 'right') {
      isHanger = bestZone.x + bestZone.w - b.x <= edgeMargin;
    } else if (bestZone.hangerEdge === 'left') {
      isHanger = b.x - bestZone.x <= edgeMargin;
    } else if (bestZone.hangerEdge === 'top') {
      isHanger = b.y - bestZone.y <= edgeMargin;
    } else if (bestZone.hangerEdge === 'bottom') {
      isHanger = bestZone.y + bestZone.h - b.y <= edgeMargin;
    }

    const pts = isHanger ? bestZone.points * 2 : bestZone.points;
    totalPoints += pts;
    entries.push({ ball: b, zone: bestZone, points: pts, isHanger });
  }

  return { totalPoints, entries };
}

/**
 * Compute Golf Par label and score multiplier for a completed hole.
 */
export function evaluateGolfPar(strokes, par) {
  const diff = strokes - par;
  if (strokes === 1) {
    return { label: 'HOLE-IN-ONE!', diff, multiplier: 2.5 };
  }
  if (diff <= -3) {
    return { label: 'ALBATROSS!', diff, multiplier: 2.5 };
  }
  if (diff === -2) {
    return { label: 'EAGLE!', diff, multiplier: 2.0 };
  }
  if (diff === -1) {
    return { label: 'BIRDIE!', diff, multiplier: 1.5 };
  }
  if (diff === 0) {
    return { label: 'PAR', diff, multiplier: 1.2 };
  }
  if (diff === 1) {
    return { label: 'BOGEY', diff, multiplier: 1.0 };
  }
  if (diff === 2) {
    return { label: 'DOUBLE BOGEY', diff, multiplier: 1.0 };
  }
  return { label: `+${diff} OVER PAR`, diff, multiplier: 1.0 };
}
