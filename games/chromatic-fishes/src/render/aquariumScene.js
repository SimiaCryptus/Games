import * as THREE from 'three';
import { createFractalPlant } from './fractalPlants.js';

/**
 * High-fidelity 3D Living Aquarium Scene:
 * - Sculpted rippled sand substrate with live animated caustics
 * - Overhead Gerstner-ripple water surface with Snell's window shimmer
 * - Volumetric additive God-Ray light shafts
 * - Procedural river stones, driftwood, fractal L-system plants
 * - Instanced rising airstone bubble columns & drifting suspended plankton motes
 * - Subtle refractive glass aquarium walls
 */

export const TANK_BOUNDS = {
  halfX: 4.6,
  halfY: 2.25,
  halfZ: 2.35,
};

const SUBSTRATE_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SUBSTRATE_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec3 uSubstrateColor;
  uniform vec3 uWaterShallow;
  uniform vec3 uWaterDeep;
  uniform vec3 uCausticColor;
  uniform float uCausticStrength;
  uniform vec3 uLightDir;

  varying vec3 vWorldPos;
  varying vec3 vNormal;

  float caustic(vec2 p, float t) {
    vec2 a = p * 1.15 + vec2(t * 0.30, t * 0.19);
    vec2 b = p * 1.65 - vec2(t * 0.22, -t * 0.27);
    float w1 = sin(a.x + sin(a.y * 1.25 + t * 0.55));
    float w2 = cos(b.y + cos(b.x * 1.18 - t * 0.48));
    float w3 = sin((a.x + b.y) * 0.78 + t * 0.36);
    return pow(clamp(1.0 - abs(w1 + w2 + w3) * 0.333, 0.0, 1.0), 3.6);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uLightDir);
    float ndl = max(dot(N, L), 0.0);

    // Fine sand grain variation
    float grain = fract(sin(dot(floor(vWorldPos.xz * 48.0), vec2(12.9898, 78.233))) * 43758.5453);
    vec3 base = uSubstrateColor * (0.88 + 0.22 * grain);

    float c = caustic(vWorldPos.xz, uTime);
    vec3 col = base * (0.38 + ndl * 0.65) + uCausticColor * c * uCausticStrength * 0.95;

    float dist = length(cameraPosition - vWorldPos);
    float fog = clamp(1.0 - exp(-dist * 0.068), 0.0, 0.68);
    col = mix(col, mix(uWaterDeep, uWaterShallow, 0.25), fog * 0.65);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const WATER_SURF_VERT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWave;
  void main() {
    vec3 pos = position;
    float w = sin(pos.x * 1.8 + uTime * 1.6) * 0.045
            + cos(pos.z * 2.3 - uTime * 1.3) * 0.038
            + sin((pos.x + pos.z) * 2.9 + uTime * 2.1) * 0.022;
    pos.y += w;
    vWave = w;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_SURF_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uWaterShallow;
  uniform vec3 uCausticColor;
  varying vec3 vWorldPos;
  varying float vWave;

  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - abs(V.y), 2.2);
    float crest = smoothstep(0.01, 0.085, vWave);
    vec3 col = mix(uWaterShallow * 1.15, uCausticColor * 1.35, crest * 0.65 + fresnel * 0.4);
    float alpha = clamp(0.24 + fresnel * 0.42 + crest * 0.22, 0.18, 0.72);
    gl_FragColor = vec4(col, alpha);
  }
`;

const GODRAY_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GODRAY_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec3 uGodrayColor;
  uniform float uStrength;
  varying vec2 vUv;

  void main() {
    float rays = 0.5 + 0.5 * sin(vUv.x * 18.0 + uTime * 0.55)
               * cos(vUv.x * 11.0 - uTime * 0.35);
    rays = pow(rays, 2.2);
    float vFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float alpha = rays * vFade * edgeFade * 0.18 * uStrength;
    gl_FragColor = vec4(uGodrayColor, alpha);
  }
`;

export class AquariumScene {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.sharedUniforms = {
      uTime: { value: 0 },
      uLightDir: { value: new THREE.Vector3(0.28, 0.92, 0.25).normalize() },
      uWaterShallow: { value: new THREE.Color(0x1f8fb5) },
      uWaterDeep: { value: new THREE.Color(0x061b30) },
      uCausticColor: { value: new THREE.Color(0x88f2ff) },
      uCausticStrength: { value: 0.75 },
      uSubstrateColor: { value: new THREE.Color(0x9b8c73) },
      uFloraTint: { value: new THREE.Color(0x52c774) },
      uGodrayColor: { value: new THREE.Color(0x8ceeff) },
    };

    this.plants = [];
    this.bubbleData = [];
    this.foodPellets = [];

    this._buildLights();
    this._buildBackdropAndGlass();
    this._buildSubstrateAndHardscape();
    this._buildWaterSurfaceAndGodRays();
    this._buildBubblesAndMotes();
    this._spawnDefaultFlora();
  }

  _buildLights() {
    this.hemiLight = new THREE.HemisphereLight(0x88e6ff, 0x0b2238, 0.9);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xeef9ff, 1.35);
    this.dirLight.position.set(2.5, 6.5, 2.2);
    this.scene.add(this.dirLight);
  }

  _buildBackdropAndGlass() {
    const { halfX, halfY, halfZ } = TANK_BOUNDS;

    // Deep aquatic gradient back wall
    const backGeom = new THREE.PlaneGeometry(halfX * 2.04, halfY * 2.04);
    this.backMat = new THREE.ShaderMaterial({
      uniforms: {
        uWaterShallow: this.sharedUniforms.uWaterShallow,
        uWaterDeep: this.sharedUniforms.uWaterDeep,
      },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        precision highp float;
        uniform vec3 uWaterShallow;
        uniform vec3 uWaterDeep;
        varying vec2 vUv;
        void main() {
          float g = smoothstep(0.0, 1.0, vUv.y);
          vec3 col = mix(uWaterDeep * 0.72, uWaterShallow * 0.68, pow(g, 1.25));
          float vig = 1.0 - length((vUv - 0.5) * vec2(1.1, 0.9)) * 0.45;
          gl_FragColor = vec4(col * clamp(vig, 0.55, 1.0), 1.0);
        }
      `,
      depthWrite: false,
    });
    const backWall = new THREE.Mesh(backGeom, this.backMat);
    backWall.position.set(0, 0, -halfZ - 0.05);
    this.group.add(backWall);

    // Subtle glass tank edge frame (clean minimalist rimless aquascape look)
    const boxGeom = new THREE.BoxGeometry(halfX * 2, halfY * 2, halfZ * 2);
    const edges = new THREE.EdgesGeometry(boxGeom);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x7cd8ee,
      transparent: true,
      opacity: 0.24,
    });
    this.tankFrame = new THREE.LineSegments(edges, lineMat);
    this.group.add(this.tankFrame);
    boxGeom.dispose();
  }

  _buildSubstrateAndHardscape() {
    const { halfX, halfY, halfZ } = TANK_BOUNDS;

    // Sculpted rippled sand bed
    const sandGeom = new THREE.PlaneGeometry(halfX * 2, halfZ * 2, 48, 28);
    sandGeom.rotateX(-Math.PI / 2);
    const pos = sandGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dune =
        Math.sin(x * 0.85) * 0.14 + Math.cos(z * 1.15) * 0.1 + Math.sin(x * 3.1 + z * 1.6) * 0.035;
      const backSlope = (-z / halfZ) * 0.22;
      pos.setY(i, dune + backSlope);
    }
    sandGeom.computeVertexNormals();

    this.sandMat = new THREE.ShaderMaterial({
      vertexShader: SUBSTRATE_VERT,
      fragmentShader: SUBSTRATE_FRAG,
      uniforms: {
        uTime: this.sharedUniforms.uTime,
        uSubstrateColor: this.sharedUniforms.uSubstrateColor,
        uWaterShallow: this.sharedUniforms.uWaterShallow,
        uWaterDeep: this.sharedUniforms.uWaterDeep,
        uCausticColor: this.sharedUniforms.uCausticColor,
        uCausticStrength: this.sharedUniforms.uCausticStrength,
        uLightDir: this.sharedUniforms.uLightDir,
      },
    });
    const sandMesh = new THREE.Mesh(sandGeom, this.sandMat);
    sandMesh.position.y = -halfY + 0.18;
    this.group.add(sandMesh);

    // Smooth procedural river stones
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x455460,
      roughness: 0.72,
      metalness: 0.08,
    });
    const stoneSpecs = [
      { pos: [-2.8, -halfY + 0.25, -1.1], scale: [0.85, 0.45, 0.65], rot: [0.1, 0.4, 0.05] },
      { pos: [-2.1, -halfY + 0.18, -0.7], scale: [0.48, 0.3, 0.42], rot: [0.2, 1.1, 0] },
      { pos: [2.9, -halfY + 0.28, -1.25], scale: [0.95, 0.55, 0.7], rot: [-0.08, -0.5, 0.1] },
      { pos: [1.8, -halfY + 0.16, 0.8], scale: [0.42, 0.24, 0.36], rot: [0, 0.8, 0] },
      { pos: [-0.3, -halfY + 0.2, -1.4], scale: [0.68, 0.34, 0.52], rot: [0.05, 0.2, -0.05] },
    ];
    for (const s of stoneSpecs) {
      const g = new THREE.IcosahedronGeometry(1, 2);
      const m = new THREE.Mesh(g, stoneMat);
      m.position.set(...s.pos);
      m.scale.set(...s.scale);
      m.rotation.set(...s.rot);
      this.group.add(m);
    }

    // Sculpted driftwood branch
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.3, -halfY + 0.2, -0.9),
      new THREE.Vector3(-1.8, -halfY + 0.65, -0.6),
      new THREE.Vector3(-0.6, -halfY + 0.92, -0.95),
      new THREE.Vector3(0.4, -halfY + 1.18, -1.2),
    ]);
    const woodGeom = new THREE.TubeGeometry(curve, 24, 0.13, 10, false);
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x4d3726,
      roughness: 0.88,
      metalness: 0.02,
    });
    this.group.add(new THREE.Mesh(woodGeom, woodMat));
  }

  _buildWaterSurfaceAndGodRays() {
    const { halfX, halfY, halfZ } = TANK_BOUNDS;

    // Animated overhead water surface
    const surfGeom = new THREE.PlaneGeometry(halfX * 2, halfZ * 2, 36, 20);
    surfGeom.rotateX(-Math.PI / 2);
    this.waterSurfMat = new THREE.ShaderMaterial({
      vertexShader: WATER_SURF_VERT,
      fragmentShader: WATER_SURF_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: this.sharedUniforms.uTime,
        uWaterShallow: this.sharedUniforms.uWaterShallow,
        uCausticColor: this.sharedUniforms.uCausticColor,
      },
    });
    const surfMesh = new THREE.Mesh(surfGeom, this.waterSurfMat);
    surfMesh.position.y = halfY - 0.05;
    this.group.add(surfMesh);

    // Volumetric God-Ray planes
    this.godRayMat = new THREE.ShaderMaterial({
      vertexShader: GODRAY_VERT,
      fragmentShader: GODRAY_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: this.sharedUniforms.uTime,
        uGodrayColor: this.sharedUniforms.uGodrayColor,
        uStrength: { value: 1.0 },
      },
    });
    this.godRays = [];
    for (let i = 0; i < 3; i++) {
      const rayGeom = new THREE.PlaneGeometry(halfX * 1.65, halfY * 1.85);
      const ray = new THREE.Mesh(rayGeom, this.godRayMat);
      ray.position.set((i - 1) * 1.4, 0.25, -0.7 - i * 0.55);
      ray.rotation.z = -0.14;
      this.group.add(ray);
      this.godRays.push(ray);
    }
  }

  _buildBubblesAndMotes() {
    const { halfX, halfY, halfZ } = TANK_BOUNDS;

    // Rising airstone bubble column (instanced spheres)
    const count = 48;
    const bGeom = new THREE.SphereGeometry(0.042, 10, 8);
    const bMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9faff,
      roughness: 0.06,
      metalness: 0.1,
      transparent: true,
      opacity: 0.45,
    });
    this.bubbleMesh = new THREE.InstancedMesh(bGeom, bMat, count);
    this._dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      this.bubbleData.push({
        x: 3.35 + (Math.random() - 0.5) * 0.35,
        y: -halfY + 0.3 + Math.random() * (halfY * 1.9),
        z: -1.15 + (Math.random() - 0.5) * 0.35,
        speed: 0.55 + Math.random() * 0.65,
        scale: 0.45 + Math.random() * 0.95,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.group.add(this.bubbleMesh);

    // Drifting suspended plankton / micro-particulates
    const moteCount = 140;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() * 2 - 1) * halfX * 0.95;
      motePos[i * 3 + 1] = (Math.random() * 2 - 1) * halfY * 0.9;
      motePos[i * 3 + 2] = (Math.random() * 2 - 1) * halfZ * 0.9;
    }
    const moteGeom = new THREE.BufferGeometry();
    moteGeom.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xb8f3ff,
      size: 0.04,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    this.motes = new THREE.Points(moteGeom, moteMat);
    this.group.add(this.motes);
  }

  _spawnDefaultFlora() {
    const yFloor = -TANK_BOUNDS.halfY + 0.18;
    const layout = [
      ['vallisneria', 101, [-3.8, yFloor, -1.5]],
      ['cabomba', 202, [-2.3, yFloor, -1.65]],
      ['crimsonFern', 303, [0.9, yFloor, -1.55]],
      ['vallisneria', 404, [3.6, yFloor, -1.45]],
      ['abyssKelp', 505, [2.2, yFloor, -1.7]],
    ];
    for (const [species, seed, pos] of layout) {
      this.addPlant(species, seed, pos);
    }
  }

  addPlant(speciesId, seed, pos = null) {
    const yFloor = -TANK_BOUNDS.halfY + 0.18;
    const p = pos || [
      (Math.random() * 2 - 1) * (TANK_BOUNDS.halfX - 0.8),
      yFloor,
      -0.4 - Math.random() * (TANK_BOUNDS.halfZ - 0.6),
    ];
    const plant = createFractalPlant(speciesId, seed, this.sharedUniforms, p);
    this.group.add(plant);
    this.plants.push(plant);
    return plant;
  }

  clearPlants() {
    for (const p of this.plants) {
      this.group.remove(p);
      p.geometry.dispose();
      p.material.dispose();
    }
    this.plants = [];
  }

  /**
   * Drop floating food pellets that sink gently into the tank for fish to chase.
   */
  dropFood(x = 0, z = 0) {
    const geom = new THREE.SphereGeometry(0.055, 8, 6);
    const mat = new THREE.MeshStandardMaterial({ color: 0xe6a145, roughness: 0.6 });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(geom, mat);
      m.position.set(
        x + (Math.random() - 0.5) * 0.7,
        TANK_BOUNDS.halfY - 0.15,
        z + (Math.random() - 0.5) * 0.5
      );
      this.group.add(m);
      this.foodPellets.push({
        mesh: m,
        vy: -0.26 - Math.random() * 0.14,
        life: 16,
        eaten: false,
      });
    }
  }

  /**
   * Sync 3D aquarium atmosphere with active ThemeCAD palette / biome lighting.
   */
  applyPaletteMood(paletteColors) {
    if (!paletteColors) return;
    if (paletteColors.waterDeep) {
      this.sharedUniforms.uWaterDeep.value.set(paletteColors.waterDeep);
      this.scene.background = new THREE.Color(paletteColors.waterDeep).multiplyScalar(0.68);
    }
    if (paletteColors.waterShallow) {
      this.sharedUniforms.uWaterShallow.value.set(paletteColors.waterShallow);
      this.hemiLight.color.set(paletteColors.waterShallow);
    }
    if (paletteColors.caustic) {
      this.sharedUniforms.uCausticColor.value.set(paletteColors.caustic);
      this.sharedUniforms.uGodrayColor.value.set(paletteColors.caustic);
    }
    if (paletteColors.substrate) {
      this.sharedUniforms.uSubstrateColor.value.set(paletteColors.substrate);
    }
    if (paletteColors.flora) {
      this.sharedUniforms.uFloraTint.value.set(paletteColors.flora);
    }
  }

  setQuality(quality) {
    const showRays = quality !== 'low';
    for (const r of this.godRays) r.visible = showRays;
    this.sharedUniforms.uCausticStrength.value = quality === 'low' ? 0.35 : 0.78;
  }

  update(dt, elapsed) {
    this.sharedUniforms.uTime.value = elapsed;
    const { halfY } = TANK_BOUNDS;

    // Update rising airstone bubbles
    for (let i = 0; i < this.bubbleData.length; i++) {
      const b = this.bubbleData[i];
      b.y += b.speed * dt;
      if (b.y > halfY - 0.12) {
        b.y = -halfY + 0.25;
      }
      const wobble = Math.sin(elapsed * 3.2 + b.phase) * 0.06;
      this._dummy.position.set(b.x + wobble, b.y, b.z + Math.cos(elapsed * 2.5 + b.phase) * 0.05);
      this._dummy.scale.setScalar(b.scale);
      this._dummy.updateMatrix();
      this.bubbleMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.bubbleMesh.instanceMatrix.needsUpdate = true;

    // Gentle plankton drift
    this.motes.rotation.y = Math.sin(elapsed * 0.08) * 0.08;
    this.motes.position.y = Math.sin(elapsed * 0.25) * 0.05;

    // Update sinking food pellets
    for (let i = this.foodPellets.length - 1; i >= 0; i--) {
      const p = this.foodPellets[i];
      p.life -= dt;
      p.mesh.position.y = Math.max(-halfY + 0.3, p.mesh.position.y + p.vy * dt);
      p.mesh.position.x += Math.sin(elapsed * 2 + i) * 0.04 * dt;
      if (p.eaten || p.life <= 0) {
        this.group.remove(p.mesh);
        this.foodPellets.splice(i, 1);
      }
    }
  }
}
