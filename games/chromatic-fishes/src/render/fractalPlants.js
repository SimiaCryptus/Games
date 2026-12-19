import * as THREE from 'three';
import { mulberry32 } from '../genetics/genome.js';

/**
 * Procedural L-system & ribbon fractal aquatic flora generator (homage to El-Fish's
 * fractal plant studio). All flora sway organically in the tank current via a
 * lightweight vertex shader.
 */

const PLANT_VERT = /* glsl */ `
  attribute float aFlex;
  attribute vec3 aColor;
  uniform float uTime;
  varying vec3 vColor;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

  void main() {
    vColor = aColor;
    vec3 pos = position;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    float sway = sin(uTime * 1.25 + wp.x * 0.9 + wp.z * 0.7) * 0.14 * aFlex * aFlex;
    float swayZ = cos(uTime * 0.95 + wp.z * 1.1) * 0.08 * aFlex * aFlex;
    pos.x += sway;
    pos.z += swayZ;

    vec4 finalWp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = finalWp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * finalWp;
  }
`;

const PLANT_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uLightDir;
  uniform vec3 uWaterShallow;
  uniform vec3 uWaterDeep;
  uniform vec3 uFloraTint;
  uniform float uTime;

  varying vec3 vColor;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

  void main() {
    vec3 N = normalize(vNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 L = normalize(uLightDir);
    vec3 V = normalize(cameraPosition - vWorldPos);

    float ndl = max(dot(N, L), 0.0);
    // Backlit leaf translucency
    float sss = pow(clamp(dot(V, normalize(-L + N * 0.3)), 0.0, 1.0), 2.5) * 0.45;
    vec3 base = mix(vColor, vColor * uFloraTint * 1.35, 0.35);
    vec3 amb = mix(uWaterDeep * 0.6, uWaterShallow * 0.75, 0.5);
    vec3 col = base * (amb * 0.65 + ndl * 0.85) + base * vec3(0.4, 0.95, 0.45) * sss;

    float dist = length(cameraPosition - vWorldPos);
    float fog = clamp(1.0 - exp(-dist * 0.068), 0.0, 0.62);
    col = mix(col, mix(uWaterDeep, uWaterShallow, 0.3), fog * 0.55);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function pushRibbon(
  buf,
  baseX,
  baseZ,
  height,
  width,
  leanX,
  leanZ,
  colorBase,
  colorTip,
  segs = 12
) {
  const baseIdx = buf.pos.length / 3;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const w = width * (1.0 - t * 0.72) * Math.sin(Math.min(1, t * 4.5) * Math.PI * 0.5);
    const y = t * height;
    const x = baseX + leanX * t * t;
    const z = baseZ + leanZ * t * t;
    const twist = t * 1.4;
    const dx = Math.cos(twist) * w * 0.5;
    const dz = Math.sin(twist) * w * 0.5;
    const c = new THREE.Color().lerpColors(colorBase, colorTip, t);

    buf.pos.push(x - dx, y, z - dz, x + dx, y, z + dz);
    buf.nrm.push(0, 0.3, 1, 0, 0.3, 1);
    buf.flex.push(t, t);
    buf.col.push(c.r, c.g, c.b, c.r, c.g, c.b);
  }
  for (let i = 0; i < segs; i++) {
    const a = baseIdx + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    buf.idx.push(a, b, d, a, d, c);
  }
}

function pushFractalBranch(buf, origin, dir, len, radius, depth, rng, colorBase, colorTip) {
  if (depth <= 0 || len < 0.08) return;
  const tip = origin.clone().addScaledVector(dir, len);
  const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(radius);
  const flex0 = Math.min(1, origin.y / 2.2);
  const flex1 = Math.min(1, tip.y / 2.2);
  const c0 = new THREE.Color().lerpColors(colorBase, colorTip, flex0);
  const c1 = new THREE.Color().lerpColors(colorBase, colorTip, flex1);

  const idx = buf.pos.length / 3;
  buf.pos.push(
    origin.x - side.x,
    origin.y,
    origin.z - side.z,
    origin.x + side.x,
    origin.y,
    origin.z + side.z,
    tip.x - side.x * 0.55,
    tip.y,
    tip.z - side.z * 0.55,
    tip.x + side.x * 0.55,
    tip.y,
    tip.z + side.z * 0.55
  );
  buf.nrm.push(0, 0.4, 1, 0, 0.4, 1, 0, 0.4, 1, 0, 0.4, 1);
  buf.flex.push(flex0, flex0, flex1, flex1);
  buf.col.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c1.r, c1.g, c1.b);
  buf.idx.push(idx, idx + 1, idx + 3, idx, idx + 3, idx + 2);

  // Leaf blades radiating at each node
  const leafCount = depth === 1 ? 3 : 2;
  for (let k = 0; k < leafCount; k++) {
    const yaw = (k / leafCount) * Math.PI * 2 + rng() * 1.2;
    const leafDir = new THREE.Vector3(
      Math.cos(yaw) * 0.7,
      0.45 + rng() * 0.35,
      Math.sin(yaw) * 0.7
    ).normalize();
    const lTip = tip.clone().addScaledVector(leafDir, len * 0.72);
    const lSide = new THREE.Vector3(-leafDir.z, 0.1, leafDir.x)
      .normalize()
      .multiplyScalar(radius * 2.1);
    const lIdx = buf.pos.length / 3;
    const lc = new THREE.Color().lerpColors(colorBase, colorTip, Math.min(1, flex1 + 0.2));
    buf.pos.push(
      tip.x,
      tip.y,
      tip.z,
      tip.x + (lTip.x - tip.x) * 0.5 - lSide.x,
      tip.y + (lTip.y - tip.y) * 0.5,
      tip.z + (lTip.z - tip.z) * 0.5 - lSide.z,
      lTip.x,
      lTip.y,
      lTip.z,
      tip.x + (lTip.x - tip.x) * 0.5 + lSide.x,
      tip.y + (lTip.y - tip.y) * 0.5,
      tip.z + (lTip.z - tip.z) * 0.5 + lSide.z
    );
    buf.nrm.push(0, 0.6, 0.8, 0, 0.6, 0.8, 0, 0.6, 0.8, 0, 0.6, 0.8);
    buf.flex.push(flex1, flex1 + 0.08, flex1 + 0.14, flex1 + 0.08);
    buf.col.push(lc.r, lc.g, lc.b, lc.r, lc.g, lc.b, lc.r, lc.g, lc.b, lc.r, lc.g, lc.b);
    buf.idx.push(lIdx, lIdx + 1, lIdx + 2, lIdx, lIdx + 2, lIdx + 3);
  }

  // Recursive L-system fork
  const branches = depth > 2 ? 2 : 2;
  for (let b = 0; b < branches; b++) {
    const angle = (b === 0 ? -1 : 1) * (0.28 + rng() * 0.35);
    const rotY = rng() * Math.PI * 2;
    const nextDir = dir
      .clone()
      .add(
        new THREE.Vector3(Math.cos(rotY) * Math.sin(angle), 0.15, Math.sin(rotY) * Math.sin(angle))
      )
      .normalize();
    pushFractalBranch(
      buf,
      tip,
      nextDir,
      len * (0.7 + rng() * 0.12),
      radius * 0.72,
      depth - 1,
      rng,
      colorBase,
      colorTip
    );
  }
}

export const PLANT_SPECIES = {
  vallisneria: {
    name: 'Vallisneria Ribbon',
    baseColor: 0x165e3a,
    tipColor: 0x52c774,
  },
  cabomba: {
    name: 'Fractal Cabomba',
    baseColor: 0x1c694b,
    tipColor: 0x7be082,
  },
  crimsonFern: {
    name: 'Rotala Crimson Fern',
    baseColor: 0x5c2338,
    tipColor: 0xe36278,
  },
  abyssKelp: {
    name: 'Bioluminescent Kelp',
    baseColor: 0x164d6e,
    tipColor: 0x4ef0e2,
  },
};

export function createFractalPlant(speciesId, seed, sharedUniforms, position = [0, -1.9, 0]) {
  const spec = PLANT_SPECIES[speciesId] || PLANT_SPECIES.vallisneria;
  const rng = mulberry32(seed);
  const buf = { pos: [], nrm: [], flex: [], col: [], idx: [] };
  const cBase = new THREE.Color(spec.baseColor);
  const cTip = new THREE.Color(spec.tipColor);

  if (speciesId === 'vallisneria' || speciesId === 'abyssKelp') {
    const blades = 9 + Math.floor(rng() * 5);
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2 + rng() * 0.5;
      const r = rng() * 0.18;
      const h = 1.2 + rng() * 1.45;
      const w = 0.085 + rng() * 0.06;
      pushRibbon(
        buf,
        Math.cos(a) * r,
        Math.sin(a) * r,
        h,
        w,
        (rng() - 0.5) * 0.45,
        (rng() - 0.5) * 0.45,
        cBase,
        cTip
      );
    }
  } else {
    const stems = 2 + Math.floor(rng() * 2);
    for (let s = 0; s < stems; s++) {
      const origin = new THREE.Vector3((rng() - 0.5) * 0.18, 0, (rng() - 0.5) * 0.18);
      const dir = new THREE.Vector3((rng() - 0.5) * 0.25, 1, (rng() - 0.5) * 0.25).normalize();
      pushFractalBranch(buf, origin, dir, 0.52 + rng() * 0.2, 0.042, 4, rng, cBase, cTip);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nrm, 3));
  geom.setAttribute('aFlex', new THREE.Float32BufferAttribute(buf.flex, 1));
  geom.setAttribute('aColor', new THREE.Float32BufferAttribute(buf.col, 3));
  geom.setIndex(buf.idx);
  geom.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    vertexShader: PLANT_VERT,
    fragmentShader: PLANT_FRAG,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: sharedUniforms.uTime,
      uLightDir: sharedUniforms.uLightDir,
      uWaterShallow: sharedUniforms.uWaterShallow,
      uWaterDeep: sharedUniforms.uWaterDeep,
      uFloraTint: sharedUniforms.uFloraTint,
    },
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.userData = { speciesId, seed };
  return mesh;
}
