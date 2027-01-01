/**
 * Procedural sculpted Staunton & Chromatic Exotic 3D chessmen for Three.js.
 *
 * Design principles:
 * - Watertight, closed LatheGeometry profiles with duplicated crease vertices so
 *   underside normals never bleed dark shading bands onto the plinths.
 * - Beveled ExtrudeGeometry silhouettes for horse heads (Knight, Chancellor, Amazon)
 *   and TubeGeometry horns for Jester.
 * - All BufferGeometries are cached once and shared across instances (zero GPU leaks).
 * - Forward direction for White pieces is `-Z` (toward rank 8); View3D rotates Black
 *   pieces by `Math.PI` around Y so both armies face each other across the board.
 */
import * as THREE from 'three';

const geoCache = new Map();

function cached(key, builder) {
  let g = geoCache.get(key);
  if (!g) {
    g = builder();
    geoCache.set(key, g);
  }
  return g;
}

/**
 * Builds a closed LatheGeometry from `[radius, y]` pairs.
 * Automatically duplicates sharp-angle crease vertices (> 38 deg turn) so collars
 * and moldings render with crisp specular highlights instead of muddy averaged normals.
 */
function sculptedLathe(profile, segments = 32) {
  const pts = [];
  for (let i = 0; i < profile.length; i++) {
    const [r, y] = profile[i];
    if (i > 0 && i < profile.length - 1) {
      const [r0, y0] = profile[i - 1];
      const [r2, y2] = profile[i + 1];
      const v1x = r - r0;
      const v1y = y - y0;
      const v2x = r2 - r;
      const v2y = y2 - y;
      const l1 = Math.hypot(v1x, v1y) || 1;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const cos = (v1x * v2x + v1y * v2y) / (l1 * l2);
      if (cos < 0.78) {
        pts.push(new THREE.Vector2(r, y));
        pts.push(new THREE.Vector2(r, y));
        continue;
      }
    }
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted Staunton horse-head & arched neck ExtrudeGeometry, centered on X=0
 * and facing `-Z` (forward).
 */
function buildKnightHeadGeo(scale = 1.0) {
  // Dramatic Staunton warhorse silhouette in (x_forward, y_up), rotated to face -Z
  const s = new THREE.Shape();
  s.moveTo(-0.16 * scale, 0.0); // back base of neck
  // Proudly arched muscular neck & cresting mane curve
  s.bezierCurveTo(-0.26 * scale, 0.16 * scale, -0.27 * scale, 0.42 * scale, -0.13 * scale, 0.57 * scale);
  // Crown poll behind ears
  s.bezierCurveTo(-0.08 * scale, 0.61 * scale, -0.02 * scale, 0.60 * scale, 0.03 * scale, 0.56 * scale);
  // Long, aristocratic forehead & nasal bridge extending proudly forward
  s.bezierCurveTo(0.13 * scale, 0.50 * scale, 0.24 * scale, 0.40 * scale, 0.31 * scale, 0.30 * scale);
  // Flared nostril & upper lip
  s.bezierCurveTo(0.33 * scale, 0.26 * scale, 0.30 * scale, 0.21 * scale, 0.25 * scale, 0.21 * scale);
  // Open mouth notch & sculpted chin
  s.lineTo(0.17 * scale, 0.24 * scale);
  s.lineTo(0.22 * scale, 0.19 * scale);
  s.bezierCurveTo(0.18 * scale, 0.15 * scale, 0.09 * scale, 0.17 * scale, 0.04 * scale, 0.23 * scale);
  // Deep Staunton cheek / throat tuck sweeping down to broad chest
  s.bezierCurveTo(0.01 * scale, 0.15 * scale, 0.14 * scale, 0.09 * scale, 0.15 * scale, 0.0);
  s.closePath();

  const depth = 0.115 * scale;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.028 * scale,
    bevelThickness: 0.028 * scale,
    curveSegments: 20,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildKnightManeGeo(scale = 1.0) {
  const s = new THREE.Shape();
  s.moveTo(-0.15 * scale, 0.04 * scale);
  s.bezierCurveTo(-0.29 * scale, 0.18 * scale, -0.31 * scale, 0.43 * scale, -0.14 * scale, 0.59 * scale);
  s.lineTo(-0.08 * scale, 0.54 * scale);
  s.bezierCurveTo(-0.21 * scale, 0.40 * scale, -0.20 * scale, 0.18 * scale, -0.11 * scale, 0.04 * scale);
  s.closePath();

  const depth = 0.048 * scale;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.014 * scale,
    bevelThickness: 0.014 * scale,
    curveSegments: 16,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function addMesh(group, geo, mat, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

function addBaseTrimRing(group, accentMat, radius = 0.355, y = 0.075) {
  const geo = cached(`trim_${radius.toFixed(3)}`, () => {
    const g = new THREE.TorusGeometry(radius, 0.018, 10, 32);
    g.rotateX(Math.PI / 2);
    return g;
  });
  addMesh(group, geo, accentMat, { y });
}

function addCollarRing(group, accentMat, radius, y, tube = 0.022) {
  const geo = cached(`collar_${radius.toFixed(3)}_${tube.toFixed(3)}`, () => {
    const g = new THREE.TorusGeometry(radius, tube, 10, 28);
    g.rotateX(Math.PI / 2);
    return g;
  });
  addMesh(group, geo, accentMat, { y });
}

export function createPieceMesh(kind, bodyMat, accentMat) {
  const group = new THREE.Group();

  switch (kind) {
    case 'P': {
      // Classic Staunton Pawn: molded plinth, concave stem, crisp collar, spherical head
      const body = cached('pawn_body', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.32, 0.0],
          [0.33, 0.05],
          [0.29, 0.09],
          [0.27, 0.13],
          [0.19, 0.21],
          [0.13, 0.36],
          [0.11, 0.48],
          [0.17, 0.51],
          [0.11, 0.54],
          [0.155, 0.60],
          [0.165, 0.67],
          [0.13, 0.74],
          [0.06, 0.78],
          [0.0, 0.79],
        ]),
      );
      addMesh(group, body, bodyMat);
      addBaseTrimRing(group, accentMat, 0.315, 0.065);
      addCollarRing(group, accentMat, 0.165, 0.515, 0.018);
      break;
    }

    case 'R': {
      // Staunton Fortress Rook: tapered column, corbel flare, sunken parapet + 6 battlements
      const body = cached('rook_body', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.36, 0.0],
          [0.37, 0.06],
          [0.33, 0.11],
          [0.28, 0.18],
          [0.22, 0.32],
          [0.19, 0.58],
          [0.24, 0.65],
          [0.25, 0.73],
          [0.17, 0.73],
          [0.17, 0.69],
          [0.0, 0.69],
        ]),
      );
      addMesh(group, body, bodyMat);
      addBaseTrimRing(group, accentMat, 0.355, 0.075);
      addCollarRing(group, accentMat, 0.235, 0.64, 0.02);

      const merlonGeo = cached('rook_merlon', () => new THREE.BoxGeometry(0.11, 0.15, 0.075));
      const rMerlon = 0.205;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        addMesh(group, merlonGeo, i % 2 === 0 ? bodyMat : accentMat, {
          x: Math.sin(a) * rMerlon,
          y: 0.79,
          z: Math.cos(a) * rMerlon,
          ry: a,
        });
      }
      break;
    }

    case 'N': {
      // Sculpted Staunton Knight: turned pedestal + beveled horse head + chromatic mane crest
      const pedestal = cached('knight_pedestal', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.36, 0.0],
          [0.37, 0.06],
          [0.33, 0.11],
          [0.27, 0.19],
          [0.22, 0.28],
          [0.24, 0.32],
          [0.19, 0.35],
          [0.0, 0.35],
        ]),
      );
      const headGeo = cached('knight_head', () => buildKnightHeadGeo(1.06));
      const maneGeo = cached('knight_mane', () => buildKnightManeGeo(1.06));
      const earGeo = cached('knight_ear', () => new THREE.ConeGeometry(0.036, 0.13, 6));
      const eyeGeo = cached('knight_eye', () => new THREE.SphereGeometry(0.024, 10, 8));

      addMesh(group, pedestal, bodyMat);
      addBaseTrimRing(group, accentMat, 0.355, 0.075);
      addCollarRing(group, accentMat, 0.235, 0.32, 0.018);

      // Angle horse head 24 deg so its dramatic sculpted profile is clearly visible from front & player cameras
      const headGroup = new THREE.Group();
      headGroup.position.y = 0.34;
      headGroup.rotation.y = 0.42;
      addMesh(headGroup, headGeo, bodyMat);
      addMesh(headGroup, maneGeo, accentMat);
      addMesh(headGroup, earGeo, bodyMat, { x: 0.052, y: 0.64, z: 0.05, rx: -0.22, rz: -0.14 });
      addMesh(headGroup, earGeo, bodyMat, { x: -0.052, y: 0.64, z: 0.05, rx: -0.22, rz: 0.14 });
      addMesh(headGroup, eyeGeo, accentMat, { x: 0.082, y: 0.47, z: -0.09 });
      addMesh(headGroup, eyeGeo, accentMat, { x: -0.082, y: 0.47, z: -0.09 });
      group.add(headGroup);
      break;
    }

    case 'B': {
      // Staunton Bishop: slender stem, double collar, ogive mitre dome, diagonal sash & finial
      const body = cached('bishop_body', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.35, 0.0],
          [0.36, 0.06],
          [0.32, 0.11],
          [0.25, 0.20],
          [0.16, 0.42],
          [0.13, 0.62],
          [0.19, 0.66],
          [0.14, 0.70],
          [0.20, 0.80],
          [0.19, 0.90],
          [0.13, 0.99],
          [0.05, 1.05],
          [0.0, 1.07],
        ]),
      );
      const finial = cached('bishop_finial', () => new THREE.SphereGeometry(0.055, 14, 12));
      const sash = cached('bishop_sash', () => new THREE.TorusGeometry(0.175, 0.02, 10, 26));

      addMesh(group, body, bodyMat);
      addBaseTrimRing(group, accentMat, 0.345, 0.075);
      addCollarRing(group, accentMat, 0.19, 0.66, 0.02);
      addMesh(group, sash, accentMat, { y: 0.86, rx: Math.PI / 3.2 });
      addMesh(group, finial, accentMat, { y: 1.11 });
      break;
    }

    case 'Q': {
      // Staunton Queen: hourglass column, flared imperial chalice, 8 crown pearls & royal orb
      const body = cached('queen_body', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.38, 0.0],
          [0.39, 0.065],
          [0.35, 0.12],
          [0.27, 0.22],
          [0.17, 0.48],
          [0.14, 0.74],
          [0.21, 0.78],
          [0.15, 0.82],
          [0.18, 0.92],
          [0.24, 1.06],
          [0.18, 1.09],
          [0.15, 1.16],
          [0.08, 1.21],
          [0.0, 1.23],
        ]),
      );
      const pearlGeo = cached('queen_pearl', () => new THREE.SphereGeometry(0.038, 12, 10));
      const topFinial = cached('queen_finial', () => new THREE.SphereGeometry(0.055, 14, 12));

      addMesh(group, body, bodyMat);
      addBaseTrimRing(group, accentMat, 0.375, 0.075);
      addCollarRing(group, accentMat, 0.21, 0.78, 0.022);

      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        addMesh(group, pearlGeo, accentMat, {
          x: Math.sin(a) * 0.225,
          y: 1.10,
          z: Math.cos(a) * 0.225,
        });
      }
      addMesh(group, topFinial, accentMat, { y: 1.27 });
      break;
    }

    case 'K': {
      // Staunton King: broad royal column, double collar, flared crown, beveled 3D cross
      const body = cached('king_body', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.40, 0.0],
          [0.41, 0.07],
          [0.37, 0.13],
          [0.29, 0.24],
          [0.19, 0.52],
          [0.16, 0.80],
          [0.23, 0.84],
          [0.17, 0.88],
          [0.20, 1.00],
          [0.25, 1.14],
          [0.21, 1.19],
          [0.12, 1.22],
          [0.0, 1.23],
        ]),
      );
      const crossV = cached('king_cross_v', () => new THREE.BoxGeometry(0.068, 0.25, 0.068));
      const crossH = cached('king_cross_h', () => new THREE.BoxGeometry(0.21, 0.068, 0.068));
      const orb = cached('king_orb', () => new THREE.SphereGeometry(0.07, 14, 12));

      addMesh(group, body, bodyMat);
      addBaseTrimRing(group, accentMat, 0.395, 0.08);
      addCollarRing(group, accentMat, 0.23, 0.84, 0.024);
      addCollarRing(group, accentMat, 0.245, 1.14, 0.02);
      addMesh(group, orb, accentMat, { y: 1.25 });
      addMesh(group, crossV, accentMat, { y: 1.39 });
      addMesh(group, crossH, accentMat, { y: 1.42 });
      break;
    }

    case 'Z': {
      // Amazon (Queen + Knight): Tallest exotic — Queen chalice + twin valkyrie wings + radiant star crystal
      const body = cached('amazon_body', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.40, 0.0],
          [0.41, 0.07],
          [0.36, 0.13],
          [0.27, 0.24],
          [0.17, 0.54],
          [0.15, 0.78],
          [0.23, 0.83],
          [0.16, 0.88],
          [0.23, 1.04],
          [0.14, 1.08],
          [0.0, 1.08],
        ]),
      );
      const star = cached('amazon_star', () => new THREE.OctahedronGeometry(0.19, 0));
      const halo = cached('amazon_halo', () => new THREE.TorusGeometry(0.25, 0.025, 10, 32));
      const wing = cached('amazon_wing', () => buildKnightManeGeo(0.95));

      addMesh(group, body, bodyMat);
      addBaseTrimRing(group, accentMat, 0.395, 0.08);
      addCollarRing(group, accentMat, 0.23, 0.83, 0.024);
      addMesh(group, star, accentMat, { y: 1.26 });
      addMesh(group, halo, bodyMat, { y: 1.26, rx: Math.PI / 3 });
      // Twin swept valkyrie crests on left and right flanks
      addMesh(group, wing, accentMat, { x: 0.14, y: 0.78, ry: Math.PI / 2, rz: -0.18 });
      addMesh(group, wing, accentMat, { x: -0.14, y: 0.78, ry: -Math.PI / 2, rz: 0.18 });
      break;
    }

    case 'C': {
      // Chancellor (Rook + Knight): Crenellated fortress tower crowned with a sculpted charger horse head
      const tower = cached('chancellor_tower', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.37, 0.0],
          [0.38, 0.06],
          [0.34, 0.12],
          [0.27, 0.22],
          [0.22, 0.50],
          [0.26, 0.58],
          [0.26, 0.65],
          [0.19, 0.65],
          [0.0, 0.65],
        ]),
      );
      const merlon = cached('chancellor_merlon', () => new THREE.BoxGeometry(0.10, 0.12, 0.07));
      const head = cached('chancellor_head', () => buildKnightHeadGeo(0.88));
      const mane = cached('chancellor_mane', () => buildKnightManeGeo(0.88));
      const ear = cached('chancellor_ear', () => new THREE.ConeGeometry(0.03, 0.11, 6));

      addMesh(group, tower, bodyMat);
      addBaseTrimRing(group, accentMat, 0.365, 0.075);
      addCollarRing(group, accentMat, 0.255, 0.58, 0.02);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        addMesh(group, merlon, accentMat, {
          x: Math.sin(a) * 0.22,
          y: 0.69,
          z: Math.cos(a) * 0.22,
          ry: a,
        });
      }
      const headGroup = new THREE.Group();
      headGroup.position.y = 0.63;
      headGroup.rotation.y = 0.42;
      addMesh(headGroup, head, bodyMat);
      addMesh(headGroup, mane, accentMat);
      addMesh(headGroup, ear, bodyMat, { x: 0.045, y: 0.54, z: 0.04, rx: -0.2, rz: -0.14 });
      addMesh(headGroup, ear, bodyMat, { x: -0.045, y: 0.54, z: 0.04, rx: -0.2, rz: 0.14 });
      group.add(headGroup);
      break;
    }

    case 'A': {
      // Archbishop (Bishop + Knight): Tall pointed cathedral mitre + crossed twin astrolabe halos + horse crest
      const body = cached('archbishop_body', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.36, 0.0],
          [0.37, 0.06],
          [0.33, 0.11],
          [0.25, 0.22],
          [0.16, 0.48],
          [0.21, 0.54],
          [0.15, 0.59],
          [0.21, 0.76],
          [0.18, 0.94],
          [0.09, 1.08],
          [0.0, 1.14],
        ]),
      );
      const ring = cached('archbishop_ring', () => new THREE.TorusGeometry(0.23, 0.02, 10, 28));
      const crest = cached('archbishop_crest', () => buildKnightManeGeo(0.85));
      const spireTip = cached('archbishop_tip', () => new THREE.OctahedronGeometry(0.075, 0));

      addMesh(group, body, bodyMat);
      addBaseTrimRing(group, accentMat, 0.355, 0.075);
      addCollarRing(group, accentMat, 0.21, 0.54, 0.02);
      addMesh(group, ring, accentMat, { y: 0.84, rx: Math.PI / 4, ry: Math.PI / 4 });
      addMesh(group, ring, accentMat, { y: 0.84, rx: -Math.PI / 4, ry: Math.PI / 4 });
      addMesh(group, crest, accentMat, { y: 0.58 });
      addMesh(group, spireTip, accentMat, { y: 1.20 });
      break;
    }

    case 'H': {
      // Archer (Diagonal Slider + Ranged Rifle Shot): Tapered turret + sculpted recurve bow + drawn arrow
      const pedestal = cached('archer_pedestal', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.35, 0.0],
          [0.36, 0.06],
          [0.32, 0.11],
          [0.24, 0.21],
          [0.16, 0.46],
          [0.19, 0.52],
          [0.13, 0.56],
          [0.11, 0.76],
          [0.0, 0.78],
        ]),
      );
      const bowArc = cached('archer_bow', () =>
        new THREE.TorusGeometry(0.24, 0.032, 12, 28, Math.PI * 1.18),
      );
      const stringGeo = cached('archer_string', () => new THREE.CylinderGeometry(0.008, 0.008, 0.46, 6));
      const arrowShaft = cached('archer_shaft', () => new THREE.CylinderGeometry(0.018, 0.018, 0.50, 10));
      const arrowHead = cached('archer_head', () => new THREE.ConeGeometry(0.055, 0.14, 8));

      addMesh(group, pedestal, bodyMat);
      addBaseTrimRing(group, accentMat, 0.345, 0.075);
      addCollarRing(group, accentMat, 0.19, 0.52, 0.02);

      // Sub-group tilted upward at 28 deg aiming forward (-Z)
      const turret = new THREE.Group();
      turret.position.set(0, 0.86, 0);
      turret.rotation.x = 0.42; // tilts -Z forward end upward!
      // Bow arc lying in XZ plane curving forward (-Z)
      addMesh(turret, bowArc, bodyMat, { rx: Math.PI / 2, rz: -Math.PI * 0.09 - Math.PI / 2 });
      addMesh(turret, stringGeo, accentMat, { z: 0.07, rz: Math.PI / 2 });
      // Arrow pointing along -Z
      addMesh(turret, arrowShaft, accentMat, { z: -0.06, rx: -Math.PI / 2 });
      addMesh(turret, arrowHead, accentMat, { z: -0.34, rx: -Math.PI / 2 });
      group.add(turret);
      break;
    }

    case 'E': {
      // Empress (Rook + Short-Diag + Cannon): Tiered imperial pagoda tower + angled cannon barrel
      const pagoda = cached('empress_pagoda', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.37, 0.0],
          [0.38, 0.06],
          [0.34, 0.12],
          [0.26, 0.22],
          [0.20, 0.40],
          [0.28, 0.45],
          [0.18, 0.49],
          [0.16, 0.66],
          [0.25, 0.71],
          [0.15, 0.75],
          [0.0, 0.76],
        ]),
      );
      const barrel = cached('empress_barrel', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.11, 0.0],
          [0.12, 0.10],
          [0.095, 0.34],
          [0.125, 0.40],
          [0.125, 0.44],
          [0.07, 0.44],
          [0.07, 0.32],
          [0.0, 0.32],
        ], 24),
      );

      addMesh(group, pagoda, bodyMat);
      addBaseTrimRing(group, accentMat, 0.365, 0.075);
      addCollarRing(group, accentMat, 0.27, 0.45, 0.018);
      addCollarRing(group, accentMat, 0.24, 0.71, 0.018);

      // Angled imperial cannon mortar pointing forward & upward (-Z, +Y)
      const mount = new THREE.Group();
      mount.position.set(0, 0.76, 0.04);
      mount.rotation.x = -0.58;
      addMesh(mount, barrel, bodyMat);
      addCollarRing(mount, accentMat, 0.115, 0.16, 0.018);
      addCollarRing(mount, accentMat, 0.125, 0.41, 0.018);
      group.add(mount);
      break;
    }

    case 'M': {
      // Marshal (Short-Queen + Knight): Hexagonal armored command pillar + 3 heraldic shields + star baton
      const pillar = cached('marshal_pillar', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.36, 0.0],
          [0.37, 0.06],
          [0.33, 0.11],
          [0.25, 0.22],
          [0.20, 0.50],
          [0.24, 0.76],
          [0.18, 0.84],
          [0.14, 0.96],
          [0.0, 0.98],
        ], 6), // crisp 6-sided hexagonal armor facets!
      );
      const shield = cached('marshal_shield', () => new THREE.BoxGeometry(0.16, 0.24, 0.05));
      const star = cached('marshal_star', () => new THREE.OctahedronGeometry(0.13, 0));

      addMesh(group, pillar, bodyMat);
      addBaseTrimRing(group, accentMat, 0.355, 0.075);
      addCollarRing(group, accentMat, 0.215, 0.52, 0.02);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        addMesh(group, shield, accentMat, {
          x: Math.sin(a) * 0.22,
          y: 0.72,
          z: Math.cos(a) * 0.22,
          ry: a,
          rx: -0.14,
        });
      }
      addMesh(group, star, accentMat, { y: 1.10 });
      break;
    }

    case 'J': {
      // Jester (Void-Mimic): Twisted harlequin pedestal + 3 curved cap horns tipped with chromatic bells
      const body = cached('jester_body', () =>
        sculptedLathe([
          [0.0, 0.0],
          [0.34, 0.0],
          [0.35, 0.06],
          [0.31, 0.11],
          [0.22, 0.22],
          [0.13, 0.42],
          [0.18, 0.56],
          [0.12, 0.64],
          [0.19, 0.74],
          [0.14, 0.80],
          [0.0, 0.81],
        ]),
      );
      const hornGeo = cached('jester_horn', () => {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.0, 0.04),
          new THREE.Vector3(0, 0.15, 0.13),
          new THREE.Vector3(0, 0.24, 0.24),
          new THREE.Vector3(0, 0.17, 0.31),
        ]);
        return new THREE.TubeGeometry(curve, 16, 0.042, 10, false);
      });
      const bellGeo = cached('jester_bell', () => new THREE.SphereGeometry(0.062, 12, 10));

      addMesh(group, body, bodyMat);
      addBaseTrimRing(group, accentMat, 0.335, 0.075);
      addCollarRing(group, accentMat, 0.185, 0.56, 0.02);

      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const spoke = new THREE.Group();
        spoke.position.set(0, 0.76, 0);
        spoke.rotation.y = a;
        addMesh(spoke, hornGeo, i % 2 === 0 ? bodyMat : accentMat);
        addMesh(spoke, bellGeo, accentMat, { y: 0.16, z: 0.31 });
        group.add(spoke);
      }
      break;
    }

    default: {
      const fallback = cached('fallback_orb', () => new THREE.SphereGeometry(0.22, 16, 12));
      addMesh(group, fallback, accentMat, { y: 0.4 });
    }
  }

  return group;
}
