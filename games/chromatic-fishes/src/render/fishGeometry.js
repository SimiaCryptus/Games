import * as THREE from 'three';

/**
 * Parametric anatomical 3D fish geometry builder.
 * Constructs a smooth lofted superellipse body, operculum relief, 3D layered eyes,
 * and 7 ray-and-membrane fin structures directly from a fish's evaluated Phenotype.
 *
 * Coordinate convention (local fish space):
 *   +X = snout (s = 0), -X = tail (s = 1)
 *   +Y = dorsal, -Y = ventral
 *   ±Z = lateral flanks
 *
 * Custom vertex attributes:
 *   aSpineS  (float): axial spine coord 0 (snout) -> 1 (tail tip)
 *   aFinDist (float): 0 on body, 0..1 from fin base to trailing edge
 *   aFinRay  (float): ray coordinate for bony ray ridges & crowntail cutouts
 *   aPartId  (float): 0=body, 1=median fin, 2=iris, 3=pupil, 4=pectoral, 5=operculum
 */

class MeshBuilder {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.spineS = [];
    this.finDist = [];
    this.finRay = [];
    this.partId = [];
    this.indices = [];
  }

  addVertex(x, y, z, nx, ny, nz, u, v, s, fDist, fRay, pId) {
    const idx = this.positions.length / 3;
    this.positions.push(x, y, z);
    this.normals.push(nx, ny, nz);
    this.uvs.push(u, v);
    this.spineS.push(s);
    this.finDist.push(fDist);
    this.finRay.push(fRay);
    this.partId.push(pId);
    return idx;
  }

  addTri(a, b, c) {
    this.indices.push(a, b, c);
  }

  addQuad(a, b, c, d, doubleSided = false) {
    this.indices.push(a, b, c, a, c, d);
    if (doubleSided) {
      this.indices.push(a, c, b, a, d, c);
    }
  }

  toBufferGeometry() {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geom.setAttribute('aSpineS', new THREE.Float32BufferAttribute(this.spineS, 1));
    geom.setAttribute('aFinDist', new THREE.Float32BufferAttribute(this.finDist, 1));
    geom.setAttribute('aFinRay', new THREE.Float32BufferAttribute(this.finRay, 1));
    geom.setAttribute('aPartId', new THREE.Float32BufferAttribute(this.partId, 1));
    geom.setIndex(this.indices);
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
    return geom;
  }
}

/**
 * Smooth dorsal & ventral height profile along spine s in [0, 1].
 */
function bodyProfile(s, morph) {
  const halfH = morph.bodyDepth * 0.5;
  const halfW = morph.bodyWidth * 0.5;

  // Classic teleost teardrop + smooth caudal peduncle taper
  const headCurve = Math.pow(Math.sin(Math.min(1, s / 0.36) * Math.PI * 0.5), 0.72);
  const tailTaper = s <= 0.36 ? 1.0 : Math.pow(Math.max(0.06, 1 - (s - 0.36) / 0.68), 1.18);
  const env = Math.max(0.015, headCurve * tailTaper);

  // Peduncle minimum height near s=0.95..1.0
  const peduncle = 0.14 * Math.exp(-Math.pow((s - 0.96) / 0.12, 2));
  const h = halfH * (env + peduncle * 0.45);
  const w = halfW * Math.pow(env, 0.92);

  // Snout contour shift (Terminal, Upturned, Inferior/Blunt)
  let yCenter = 0;
  if (morph.snoutType === 'U') {
    yCenter = 0.045 * halfH * Math.pow(Math.max(0, 1 - s * 2.4), 1.6);
  } else if (morph.snoutType === 'I') {
    yCenter = -0.04 * halfH * Math.pow(Math.max(0, 1 - s * 2.4), 1.6);
  }

  // Slight arched back on tall discoid fish
  const dorsalArch = h * 0.08 * Math.sin(s * Math.PI);
  return {
    yTop: yCenter + h + dorsalArch,
    yBot: yCenter - h + dorsalArch * 0.35,
    yCenter: yCenter + dorsalArch * 0.65,
    halfH: h,
    halfW: Math.max(0.008, w),
  };
}

function buildBody(mb, morph, rings = 32, radial = 24) {
  const L = morph.bodyLength;
  const ringStarts = [];

  for (let i = 0; i <= rings; i++) {
    const s = i / rings;
    const x = (0.5 - s) * L;
    const prof = bodyProfile(s, morph);
    const superN = 2.0 + 0.35 * Math.sin(s * Math.PI); // slightly fuller mid-section

    // Operculum (gill cover) ridge around s = 0.21..0.28
    const opercBand = Math.exp(-Math.pow((s - 0.24) / 0.024, 2));

    const startIdx = mb.positions.length / 3;
    ringStarts.push(startIdx);

    for (let j = 0; j <= radial; j++) {
      const theta = (j / radial) * Math.PI * 2; // 0 = dorsal ridge, PI = ventral belly
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const sy = Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 / superN);
      const sz = Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 / superN);

      const y = prof.yCenter + sy * prof.halfH;
      const opercFlare = opercBand * Math.max(0, Math.abs(sinT) - 0.25) * prof.halfW * 0.14;
      const z = sz * prof.halfW + Math.sign(sinT) * opercFlare;

      // Bilateral lateral UV: u along spine (0..1), v from dorsal (1) to ventral (0)
      const u = s;
      const v = 0.5 + 0.5 * cosT;

      mb.addVertex(x, y, z, 0, sy, sz, u, v, s, 0.0, 0.0, 0.0);
    }
  }

  for (let i = 0; i < rings; i++) {
    const r0 = ringStarts[i];
    const r1 = ringStarts[i + 1];
    for (let j = 0; j < radial; j++) {
      const a = r0 + j;
      const b = r1 + j;
      const c = r1 + j + 1;
      const d = r0 + j + 1;
      mb.addQuad(a, b, c, d, false);
    }
  }
}

/**
 * Add realistic 3D eyes (metallic iris ring + glossy dark pupil) on both sides of head.
 */
function buildEyes(mb, morph) {
  const L = morph.bodyLength;
  const sEye = 0.135;
  const prof = bodyProfile(sEye, morph);
  const eyeX = (0.5 - sEye) * L;
  const eyeY = prof.yCenter + prof.halfH * 0.22;
  const eyeZ = prof.halfW * 0.88;
  const rIris = morph.eyeSize * Math.min(1.2, 0.65 + morph.bodyDepth * 0.7);

  for (const side of [-1, 1]) {
    const segs = 14;
    // Iris hemisphere
    const centerIris = mb.addVertex(
      eyeX,
      eyeY,
      side * (eyeZ + rIris * 0.35),
      0,
      0,
      side,
      sEye,
      0.65,
      sEye,
      0,
      0,
      2.0
    );
    const ringIris = [];
    for (let k = 0; k <= segs; k++) {
      const a = (k / segs) * Math.PI * 2;
      const vx = eyeX + Math.cos(a) * rIris;
      const vy = eyeY + Math.sin(a) * rIris;
      const vz = side * (eyeZ - rIris * 0.08);
      ringIris.push(
        mb.addVertex(
          vx,
          vy,
          vz,
          Math.cos(a) * 0.4,
          Math.sin(a) * 0.4,
          side * 0.9,
          sEye,
          0.65,
          sEye,
          0,
          0,
          2.0
        )
      );
    }
    for (let k = 0; k < segs; k++) {
      if (side > 0) mb.addTri(centerIris, ringIris[k], ringIris[k + 1]);
      else mb.addTri(centerIris, ringIris[k + 1], ringIris[k]);
    }

    // Glossy pupil dome slightly proud of iris
    const rPupil = rIris * 0.56;
    const centerPupil = mb.addVertex(
      eyeX + rIris * 0.04,
      eyeY,
      side * (eyeZ + rIris * 0.52),
      0,
      0,
      side,
      sEye,
      0.65,
      sEye,
      0,
      0,
      3.0
    );
    const ringPupil = [];
    for (let k = 0; k <= segs; k++) {
      const a = (k / segs) * Math.PI * 2;
      const vx = eyeX + rIris * 0.04 + Math.cos(a) * rPupil;
      const vy = eyeY + Math.sin(a) * rPupil;
      const vz = side * (eyeZ + rIris * 0.28);
      ringPupil.push(
        mb.addVertex(
          vx,
          vy,
          vz,
          Math.cos(a) * 0.3,
          Math.sin(a) * 0.3,
          side * 0.95,
          sEye,
          0.65,
          sEye,
          0,
          0,
          3.0
        )
      );
    }
    for (let k = 0; k < segs; k++) {
      if (side > 0) mb.addTri(centerPupil, ringPupil[k], ringPupil[k + 1]);
      else mb.addTri(centerPupil, ringPupil[k + 1], ringPupil[k]);
    }
  }
}

/**
 * Helper to build a double-sided ray-and-membrane fin sheet.
 * `samplePoint(u, v)` returns { x, y, z, spineS } for u in [0, 1] (along base/fan)
 * and v in [0, 1] (base -> trailing edge).
 */
function buildFinSheet(mb, segU, segV, rayCount, partId, samplePoint) {
  const grid = [];
  for (let i = 0; i <= segU; i++) {
    const u = i / segU;
    const row = [];
    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      const pt = samplePoint(u, v);
      // Slight organic ray-ridge thickness in Z
      const rayCoord = u * rayCount;
      const idx = mb.addVertex(
        pt.x,
        pt.y,
        pt.z,
        0,
        0,
        1,
        pt.uvU ?? Math.min(1, Math.max(0, pt.spineS)),
        pt.uvV ?? 0.5 + (pt.y >= 0 ? 0.35 : -0.35) * (1 - v * 0.3),
        pt.spineS,
        v,
        rayCoord,
        partId
      );
      row.push(idx);
    }
    grid.push(row);
  }

  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      mb.addQuad(grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1], true);
    }
  }
}

function buildDorsalFin(mb, morph, fins) {
  const L = morph.bodyLength;
  const sStart = fins.isDoubleTail ? 0.28 : 0.36;
  const sEnd = 0.86;
  const maxH = fins.dorsalHeight * (0.62 + morph.bodyDepth * 0.55);

  buildFinSheet(mb, 16, 6, 15, 1.0, (u, v) => {
    const s = sStart + (sEnd - sStart) * u;
    const prof = bodyProfile(s, morph);
    // Graceful sailfin arch sweeping backward
    const envelope = Math.sin(Math.pow(u, 0.75) * Math.PI);
    const sweepBack = v * (0.14 + fins.elongation * 0.14) * (0.4 + 0.6 * u);
    const height = maxH * (0.28 + 0.88 * envelope);
    const x = (0.5 - s) * L - sweepBack * L * 0.45;
    const y = prof.yTop - 0.015 * prof.halfH + v * height;
    const z = Math.sin(u * Math.PI * 2) * 0.004 * v;
    return { x, y, z, spineS: Math.min(1.0, s + v * 0.12), uvU: s, uvV: 0.92 - v * 0.25 };
  });
}

function buildAnalFin(mb, morph, fins) {
  const L = morph.bodyLength;
  const sStart = 0.52;
  const sEnd = 0.88;
  const maxH = fins.dorsalHeight * 0.72 * (0.55 + morph.bodyDepth * 0.45);

  buildFinSheet(mb, 14, 5, 13, 1.0, (u, v) => {
    const s = sStart + (sEnd - sStart) * u;
    const prof = bodyProfile(s, morph);
    const envelope = Math.sin(Math.pow(u, 0.8) * Math.PI);
    const sweepBack = v * (0.1 + fins.elongation * 0.12);
    const x = (0.5 - s) * L - sweepBack * L * 0.45;
    const y = prof.yBot + 0.012 * prof.halfH - v * maxH * (0.3 + 0.82 * envelope);
    const z = -Math.sin(u * Math.PI * 2) * 0.004 * v;
    return { x, y, z, spineS: Math.min(1.0, s + v * 0.12), uvU: s, uvV: 0.08 + v * 0.25 };
  });
}

function buildCaudalFin(mb, morph, fins) {
  const L = morph.bodyLength;
  const prof = bodyProfile(0.96, morph);
  const baseX = (0.5 - 0.96) * L;
  const tailLen = (0.24 + fins.elongation * 0.34) * (0.75 + L * 0.32);

  // Spread angle depends on Caudal Form
  let spreadAngle = 0.62; // Forked default
  if (fins.caudalType === 'H')
    spreadAngle = 1.32; // Halfmoon near-180° fan!
  else if (fins.caudalType === 'V')
    spreadAngle = 0.82; // Veiltail drape
  else if (fins.caudalType === 'L') spreadAngle = 0.95; // Lyretail

  const lobes = fins.isDoubleTail ? [-1, 1] : [0];

  for (const lobe of lobes) {
    buildFinSheet(mb, 18, 7, fins.isDoubleTail ? 12 : 18, 1.0, (u, v) => {
      // u in [0, 1] -> angle across lobe
      const t = u * 2 - 1; // -1 .. +1
      let ang;
      if (lobe === 0) {
        ang = t * spreadAngle;
      } else {
        // Upper or lower split lobe for Double-Tail
        const halfSpread = spreadAngle * 0.52;
        const centerAng = lobe * (halfSpread + 0.12);
        ang = centerAng + t * halfSpread;
      }

      // Edge silhouette by Caudal Type
      let rMod = 1.0;
      const absT = Math.abs(t);
      if (fins.caudalType === 'F') {
        // Forked notch in center
        rMod = 0.56 + 0.54 * Math.pow(absT, 1.45);
      } else if (fins.caudalType === 'L') {
        // Sweeping lyretail tips
        rMod = 0.52 + 0.72 * Math.pow(absT, 2.1);
      } else if (fins.caudalType === 'H') {
        // Crisp rounded Halfmoon 180° D-fan
        rMod = 0.96 + 0.08 * Math.cos(absT * Math.PI * 0.5);
      } else if (fins.caudalType === 'V') {
        // Flowing veil with gentle ventral droop
        rMod = 1.08 - 0.16 * absT * absT;
      }

      const r = v * tailLen * rMod;
      const rootY =
        prof.yCenter + t * prof.halfH * (lobe === 0 ? 0.82 : 0.45) + lobe * prof.halfH * 0.35;
      const droop = fins.caudalType === 'V' ? -v * v * tailLen * 0.16 : 0;
      const x = baseX - Math.cos(ang) * r;
      const y = rootY + Math.sin(ang) * r + droop;
      const z = Math.sin(u * Math.PI * 3) * 0.008 * v;

      return {
        x,
        y,
        z,
        spineS: 0.96 + v * 0.36,
        uvU: Math.min(1, 0.88 + v * 0.12),
        uvV: 0.5 + 0.42 * t,
      };
    });
  }
}

function buildPectoralAndPelvicFins(mb, morph, fins) {
  const L = morph.bodyLength;

  // Paired Pectoral Fins (partId = 4.0 so shader can scull/row them!)
  const sPec = 0.27;
  const profPec = bodyProfile(sPec, morph);
  const pecLen = (0.17 + fins.pectoralScale * 0.14) * (0.7 + L * 0.25);

  for (const side of [-1, 1]) {
    buildFinSheet(mb, 10, 5, 10, 4.0, (u, v) => {
      const ang = (u - 0.45) * 1.15;
      const fanR = v * pecLen * (0.68 + 0.35 * Math.sin(u * Math.PI));
      const rootX = (0.5 - sPec) * L;
      const rootY = profPec.yCenter - profPec.halfH * 0.24;
      const rootZ = side * (profPec.halfW * 0.92);

      // Sweeps outward in Z and backward in -X
      const x = rootX - Math.cos(ang) * fanR * 0.78;
      const y = rootY + Math.sin(ang) * fanR * 0.55 - v * fanR * 0.14;
      const z =
        rootZ +
        side * (v * pecLen * (fins.isDumbo ? 0.68 : 0.46) + Math.sin(u * Math.PI) * 0.02 * v);
      return { x, y, z, spineS: sPec + v * 0.15, uvU: sPec + v * 0.1, uvV: 0.32 + u * 0.2 };
    });
  }

  // Paired Pelvic Ventral Fins
  const sPel = 0.4;
  const profPel = bodyProfile(sPel, morph);
  const pelLen = (0.14 + fins.elongation * 0.14) * (0.6 + morph.bodyDepth * 0.5);

  for (const side of [-1, 1]) {
    buildFinSheet(mb, 7, 4, 7, 1.0, (u, v) => {
      const rootX = (0.5 - sPel) * L - u * 0.06 * L;
      const rootY = profPel.yBot + profPel.halfH * 0.08;
      const rootZ = side * profPel.halfW * 0.32;
      const x = rootX - v * pelLen * 0.75;
      const y = rootY - v * pelLen * (0.7 + 0.25 * (1 - u));
      const z = rootZ + side * v * pelLen * 0.22;
      return { x, y, z, spineS: sPel + v * 0.12, uvU: sPel, uvV: 0.12 };
    });
  }
}

/**
 * Build the complete parametric 3D fish BufferGeometry from an evaluated Phenotype.
 */
export function buildFishGeometry(phenotype, { lod = 'high' } = {}) {
  const mb = new MeshBuilder();
  const rings = lod === 'high' ? 32 : 20;
  const radial = lod === 'high' ? 24 : 16;

  buildBody(mb, phenotype.morphology, rings, radial);
  buildEyes(mb, phenotype.morphology);
  buildDorsalFin(mb, phenotype.morphology, phenotype.fins);
  buildAnalFin(mb, phenotype.morphology, phenotype.fins);
  buildCaudalFin(mb, phenotype.morphology, phenotype.fins);
  buildPectoralAndPelvicFins(mb, phenotype.morphology, phenotype.fins);

  return mb.toBufferGeometry();
}
