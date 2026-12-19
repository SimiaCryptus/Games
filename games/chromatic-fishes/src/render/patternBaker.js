import * as THREE from 'three';

/**
 * GPU-accelerated WebGL2 Anisotropic Gray-Scott / Kondo Cellular Turing
 * Reaction-Diffusion & Chromatophore Map Baker.
 *
 * When a fish hatches, runs ~90 fast offscreen GPU iterations to synthesize
 * biologically authentic stripes, bars, leopard spots, or labyrinth mazes,
 * then composes two cached textures per fish:
 *   - chromaMap (RGBA): R=Melanin, G=Xanthophore/Erythrophore, B=Iridophore/Dragon, A=Thickness
 *   - scaleNormalMap (RGBA): RG=Imbricated cycloid scale normals, B=Roughness, A=Biolum mask
 */

const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const SEED_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uSeed;
  uniform float uScale;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21) + uSeed);
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec2 p = vUv * (8.0 * uScale);
    float n = noise(p) * 0.65 + noise(p * 2.3 + 7.1) * 0.35;
    float v = smoothstep(0.56, 0.72, n);
    // Slight anatomical lateral-line nucleation bias
    float latLine = exp(-pow((vUv.y - 0.52) * 14.0, 2.0)) * 0.35;
    v = clamp(v + latLine * step(0.45, noise(p * 1.4)), 0.0, 1.0);
    float u = 1.0 - v * 0.5;
    gl_FragColor = vec4(u, v, 0.0, 1.0);
  }
`;

const STEP_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uPrev;
  uniform vec2 uTexel;
  uniform float uFeed;
  uniform float uKill;
  uniform float uAniso;

  void main() {
    // Anisotropic diffusion weights: negative -> horizontal stripes, positive -> vertical bars
    float wx = 1.0 - uAniso * 0.55;
    float wy = 1.0 + uAniso * 0.55;
    float norm = 2.0 * (wx + wy);

    vec2 c = texture2D(uPrev, vUv).rg;
    vec2 n = texture2D(uPrev, vUv + vec2(0.0, uTexel.y)).rg;
    vec2 s = texture2D(uPrev, vUv - vec2(0.0, uTexel.y)).rg;
    vec2 e = texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)).rg;
    vec2 w = texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)).rg;

    vec2 lap = ((e + w) * wx + (n + s) * wy) / norm - c;

    float u = c.r;
    float v = c.g;
    float uvv = u * v * v;
    float du = 0.82 * lap.r - uvv + uFeed * (1.0 - u);
    float dv = 0.41 * lap.g + uvv - (uFeed + uKill) * v;

    vec2 next = clamp(c + vec2(du, dv) * 1.0, 0.0, 1.0);
    gl_FragColor = vec4(next, 0.0, 1.0);
  }
`;

const COMPOSE_CHROMA_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTuring;
  uniform float uSeed;
  uniform float uMelanin;
  uniform float uXantho;
  uniform float uIridCov;
  uniform float uDragon;
  uniform float uKoiMarble;
  uniform float uCounter;
  uniform float uTranslucency;
  uniform float uScaleFreq;

  float hash(vec2 p) {
    p = fract(p * vec2(234.34, 435.345) + uSeed * 0.17);
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float turingV = texture2D(uTuring, vUv).g;
    float pat = smoothstep(0.14, 0.44, turingV);

    // Dorsal-ventral countershading (vUv.y = 1 is dorsal ridge, 0 is ventral belly)
    float dorsalMask = smoothstep(0.25, 0.92, vUv.y);
    float bellyMask = smoothstep(0.45, 0.05, vUv.y);
    float lateralStripe = exp(-pow((vUv.y - 0.54) * 11.0, 2.0));

    // Koi / Marble transposon calico blotches
    float koiBlack = 0.0;
    float koiRed = 0.0;
    float koiWhite = 0.0;
    if (uKoiMarble > 0.5) {
      float m1 = fbm(vUv * vec2(4.2, 3.6) + vec2(uSeed * 3.1, 1.7));
      float m2 = fbm(vUv * vec2(5.1, 4.4) + vec2(2.3, uSeed * 4.7));
      koiRed = smoothstep(0.46, 0.58, m1);
      koiBlack = smoothstep(0.60, 0.70, m2);
      koiWhite = clamp(1.0 - max(koiRed, koiBlack), 0.0, 1.0);
    }

    // Channel R: Melanophore density
    float mel = uMelanin * clamp(pat * 0.78 + dorsalMask * uCounter * 0.48 - bellyMask * 0.45, 0.0, 1.0);
    if (uKoiMarble > 0.5) {
      mel = uMelanin * clamp(mix(mel * 0.35, 1.0, koiBlack) * (1.0 - koiWhite * 0.75), 0.0, 1.0);
    }

    // Channel G: Xanthophore / Erythrophore pigment
    float xan = uXantho * clamp((1.0 - pat * 0.52) * 0.85 + (1.0 - bellyMask) * 0.25, 0.0, 1.0);
    if (uKoiMarble > 0.5) {
      xan = uXantho * clamp(mix(0.08, 1.0, koiRed) * (1.0 - koiBlack * 0.7), 0.0, 1.0);
    }

    // Channel B: Iridophore guanine coverage + Dragon scale armor
    float irid = uIridCov * clamp(0.32 + (1.0 - pat) * 0.45 + lateralStripe * 0.45 + uDragon * 0.45, 0.0, 1.0);
    // Modulate slightly by imbricated scale cells for sparkling dragon-scale plates
    vec2 sc = vUv * vec2(uScaleFreq * 1.45, uScaleFreq * 0.9);
    sc.y += mod(floor(sc.x), 2.0) * 0.5;
    float cellDist = length(fract(sc) - vec2(0.5));
    float scaleRim = smoothstep(0.55, 0.2, cellDist);
    irid = clamp(irid * mix(0.82, 1.15, scaleRim * (0.4 + 0.6 * uDragon)), 0.0, 1.0);

    // Channel A: Tissue thickness (1 = opaque core, 0 = thin translucent)
    float thickness = clamp((1.0 - uTranslucency) * (0.55 + 0.45 * (1.0 - abs(vUv.y - 0.5) * 1.5)), 0.08, 1.0);

    gl_FragColor = vec4(mel, xan, irid, thickness);
  }
`;

const COMPOSE_SCALE_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTuring;
  uniform float uScaleFreq;
  uniform float uBiolum;
  uniform float uDragon;

  void main() {
    // Imbricated (overlapping) cycloid fish scales normal map
    vec2 grid = vUv * vec2(uScaleFreq * 1.5, uScaleFreq * 0.95);
    float col = floor(grid.x);
    grid.y += mod(col, 2.0) * 0.5;
    vec2 f = fract(grid) - vec2(0.5);

    // Rounded overlapping scale dome
    float d = length(f);
    float dome = smoothstep(0.56, 0.12, d);
    vec2 grad = -f * (1.4 + uDragon * 1.2) * dome;

    // Subtle head smoothing (scales fade out on snout & operculum s < 0.22)
    float scaleMask = smoothstep(0.18, 0.28, vUv.x);
    vec2 nxy = grad * scaleMask;

    // Micro-roughness (B channel): smoother on glossy scales, slightly higher in scale seams
    float rough = mix(0.32, 0.14, dome * scaleMask);

    // Bioluminescent photophores (A channel): lateral-line pearls + Turing peak accents
    float biolum = 0.0;
    if (uBiolum > 0.5) {
      float tV = texture2D(uTuring, vUv).g;
      float latDots = exp(-pow((vUv.y - 0.52) * 26.0, 2.0)) * smoothstep(0.45, 0.85, sin(vUv.x * 58.0));
      float turingGlow = smoothstep(0.36, 0.58, tV) * 0.55;
      biolum = clamp(latDots + turingGlow, 0.0, 1.0);
    }

    gl_FragColor = vec4(nxy * 0.5 + 0.5, rough, biolum);
  }
`;

export class PatternBaker {
  constructor(renderer, { turingSize = 256, outputSize = 512 } = {}) {
    this.renderer = renderer;
    this.turingSize = turingSize;
    this.outputSize = outputSize;

    this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeom = new THREE.PlaneGeometry(2, 2);

    const rtOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    };
    this.rtA = new THREE.WebGLRenderTarget(turingSize, turingSize, rtOpts);
    this.rtB = new THREE.WebGLRenderTarget(turingSize, turingSize, rtOpts);

    this.seedMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: SEED_FRAG,
      uniforms: {
        uSeed: { value: 0 },
        uScale: { value: 1 },
      },
    });

    this.stepMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: STEP_FRAG,
      uniforms: {
        uPrev: { value: null },
        uTexel: { value: new THREE.Vector2(1 / turingSize, 1 / turingSize) },
        uFeed: { value: 0.037 },
        uKill: { value: 0.06 },
        uAniso: { value: 0.0 },
      },
    });

    this.chromaMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: COMPOSE_CHROMA_FRAG,
      uniforms: {
        uTuring: { value: null },
        uSeed: { value: 0 },
        uMelanin: { value: 0.8 },
        uXantho: { value: 0.6 },
        uIridCov: { value: 0.7 },
        uDragon: { value: 0 },
        uKoiMarble: { value: 0 },
        uCounter: { value: 0.5 },
        uTranslucency: { value: 0.2 },
        uScaleFreq: { value: 30 },
      },
    });

    this.scaleMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: COMPOSE_SCALE_FRAG,
      uniforms: {
        uTuring: { value: null },
        uScaleFreq: { value: 30 },
        uBiolum: { value: 0 },
        uDragon: { value: 0 },
      },
    });

    this.quadMesh = new THREE.Mesh(this.quadGeom, this.seedMat);
    this.scene = new THREE.Scene();
    this.scene.add(this.quadMesh);
  }

  /**
   * Bake cached GPU chromatophore & scale-normal RenderTargets for a Phenotype.
   */
  bake(phenotype, { iterations = 84 } = {}) {
    const prevTarget = this.renderer.getRenderTarget();
    const seedNorm = ((phenotype.pattern.seed % 10000) / 10000) * 19.37 + 0.13;

    // 1. Seed initial Turing morphogen field
    this.seedMat.uniforms.uSeed.value = seedNorm;
    this.seedMat.uniforms.uScale.value = phenotype.pattern.scale;
    this.quadMesh.material = this.seedMat;
    this.renderer.setRenderTarget(this.rtA);
    this.renderer.render(this.scene, this.orthoCam);

    // 2. Ping-pong anisotropic Gray-Scott iterations
    this.stepMat.uniforms.uFeed.value = phenotype.pattern.feed;
    this.stepMat.uniforms.uKill.value = phenotype.pattern.kill;
    this.stepMat.uniforms.uAniso.value = phenotype.pattern.anisotropy;
    this.quadMesh.material = this.stepMat;

    let readRT = this.rtA;
    let writeRT = this.rtB;
    for (let i = 0; i < iterations; i++) {
      this.stepMat.uniforms.uPrev.value = readRT.texture;
      this.renderer.setRenderTarget(writeRT);
      this.renderer.render(this.scene, this.orthoCam);
      const tmp = readRT;
      readRT = writeRT;
      writeRT = tmp;
    }

    // 3. Allocate dedicated cached output textures for this fish
    const outOpts = {
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: true,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    };
    const chromaTarget = new THREE.WebGLRenderTarget(this.outputSize, this.outputSize, outOpts);
    const scaleTarget = new THREE.WebGLRenderTarget(this.outputSize, this.outputSize, outOpts);

    // Compose Chromatophore map
    this.chromaMat.uniforms.uTuring.value = readRT.texture;
    this.chromaMat.uniforms.uSeed.value = seedNorm;
    this.chromaMat.uniforms.uMelanin.value = phenotype.pigment.melaninDensity;
    this.chromaMat.uniforms.uXantho.value = phenotype.pigment.xanthophore;
    this.chromaMat.uniforms.uIridCov.value = phenotype.iridescence.coverage;
    this.chromaMat.uniforms.uDragon.value = phenotype.iridescence.dragonScale;
    this.chromaMat.uniforms.uKoiMarble.value = phenotype.pattern.isKoiMarble ? 1.0 : 0.0;
    this.chromaMat.uniforms.uCounter.value = phenotype.pattern.countershading;
    this.chromaMat.uniforms.uTranslucency.value = phenotype.pigment.translucency;
    this.chromaMat.uniforms.uScaleFreq.value = phenotype.morphology.scaleSize;

    this.quadMesh.material = this.chromaMat;
    this.renderer.setRenderTarget(chromaTarget);
    this.renderer.render(this.scene, this.orthoCam);

    // Compose Imbricated Scale Normal & Bioluminescence map
    this.scaleMat.uniforms.uTuring.value = readRT.texture;
    this.scaleMat.uniforms.uScaleFreq.value = phenotype.morphology.scaleSize;
    this.scaleMat.uniforms.uBiolum.value = phenotype.iridescence.isBioluminescent ? 1.0 : 0.0;
    this.scaleMat.uniforms.uDragon.value = phenotype.iridescence.dragonScale;

    this.quadMesh.material = this.scaleMat;
    this.renderer.setRenderTarget(scaleTarget);
    this.renderer.render(this.scene, this.orthoCam);

    this.renderer.setRenderTarget(prevTarget);

    return {
      chromaTarget,
      scaleTarget,
      chromaMap: chromaTarget.texture,
      scaleNormalMap: scaleTarget.texture,
      dispose() {
        chromaTarget.dispose();
        scaleTarget.dispose();
      },
    };
  }

  dispose() {
    this.rtA.dispose();
    this.rtB.dispose();
    this.quadGeom.dispose();
    this.seedMat.dispose();
    this.stepMat.dispose();
    this.chromaMat.dispose();
    this.scaleMat.dispose();
  }
}
