import * as THREE from 'three';

/**
 * Physically-based WebGL2 GLSL optical fish shader:
 * - Traveling-wave undulatory swimming + secondary veil-fin flutter + pectoral sculling + gill flare
 * - Crowntail inter-ray membrane cutout
 * - Thin-film guanine interference (structural iridescence) + Irido-Melanophore Unit
 * - Backlit Subsurface Scattering (SSS) through translucent fins & glass/albino tissue
 * - Dual-lobe wet-epidermis clearcoat + imbricated scale normal specular
 * - World-space triplanar animated water caustics + bioluminescent photophores + underwater fog
 */

const FISH_VERT = /* glsl */ `
  attribute float aSpineS;
  attribute float aFinDist;
  attribute float aFinRay;
  attribute float aPartId;

  uniform float uTime;
  uniform float uSwimPhase;
  uniform float uSwimFreq;
  uniform float uSwimAmp;
  uniform float uTurnCurvature;
  uniform float uFinElong;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vSpineS;
  varying float vFinDist;
  varying float vFinRay;
  varying float vPartId;

  void main() {
    vUv = uv;
    vSpineS = aSpineS;
    vFinDist = aFinDist;
    vFinRay = aFinRay;
    vPartId = aPartId;

    vec3 pos = position;
    vec3 nrm = normal;

    // 1. Primary undulatory traveling wave along spine (head rigid, tail fluid)
    float sClamp = clamp(aSpineS, 0.0, 1.45);
    float env = pow(sClamp, 1.75);
    float wavePhase = uSwimPhase - sClamp * 5.2;
    float wave = sin(wavePhase) * uSwimAmp * env;

    // Secondary delayed silk flutter for long trailing veil fins
    float finLag = aFinDist * aFinDist * (0.045 + uFinElong * 0.045);
    float finWave = sin(wavePhase - aFinDist * 3.1) * finLag;

    // Turn banking curvature (bends tail cleanly into turns)
    float bend = uTurnCurvature * sClamp * sClamp * 0.28;

    // Pectoral fin sculling (aPartId == 4.0)
    if (aPartId > 3.5 && aPartId < 4.5) {
      float side = sign(pos.z);
      float row = sin(uTime * (uSwimFreq * 0.85) + side * 0.7) * 0.22 * aFinDist;
      pos.x += row * 0.14;
      pos.z += side * cos(uTime * (uSwimFreq * 0.85)) * 0.05 * aFinDist;
    }

    // Operculum gill-breathing micro-flare smoothly centered at aSpineS ~= 0.24
    if (aPartId < 0.5) {
      float opercMask = exp(-pow((aSpineS - 0.24) / 0.025, 2.0)) * smoothstep(0.02, 0.08, abs(pos.z));
      float breath = (0.5 + 0.5 * sin(uTime * 3.1 + uSwimPhase * 0.2)) * 0.014 * opercMask;
      pos.z += sign(pos.z) * breath;
    }

    float totalZ = wave + finWave + bend;
    pos.z += totalZ;

    // Approximate analytical normal rotation from wave slope dz/dx
    float slope = cos(wavePhase) * uSwimAmp * env * 4.2 + uTurnCurvature * sClamp * 0.45;
    vec3 bentNrm = normalize(vec3(nrm.x - nrm.z * slope, nrm.y, nrm.z + nrm.x * slope));

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * bentNrm);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FISH_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uChromaMap;
  uniform sampler2D uScaleNormalMap;
  uniform float uTime;
  uniform vec3 uPigmentRgb;
  uniform float uFilmNm;
  uniform float uDragonScale;
  uniform float uIsAlbino;
  uniform float uIsGlass;
  uniform float uIsPrismatic;
  uniform float uIsBiolum;
  uniform float uCrowntail;
  uniform float uIrisMetallic;
  uniform float uTranslucency;
  uniform float uSelected;

  uniform vec3 uLightDir;
  uniform vec3 uWaterShallow;
  uniform vec3 uWaterDeep;
  uniform vec3 uCausticColor;
  uniform float uCausticStrength;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vSpineS;
  varying float vFinDist;
  varying float vFinRay;
  varying float vPartId;

  // Procedural world-space wave-interference caustics (zero UV swimming)
  float causticPattern(vec2 p, float t) {
    vec2 a = p * 1.4 + vec2(t * 0.32, t * 0.21);
    vec2 b = p * 1.9 - vec2(t * 0.24, -t * 0.29);
    float w1 = sin(a.x + sin(a.y * 1.3 + t * 0.6));
    float w2 = cos(b.y + cos(b.x * 1.2 - t * 0.5));
    float w3 = sin((a.x + b.y) * 0.85 + t * 0.4);
    float c = abs(w1 + w2 + w3) * 0.333;
    return pow(clamp(1.0 - c, 0.0, 1.0), 3.4);
  }

  // Physically-inspired thin-film interference over guanine crystal thickness (nm)
  vec3 thinFilmIridescence(float cosTheta, float filmNm, float prismatic) {
    // n_guanine = 1.83, n_water = 1.33 -> Snell refracted cosine
    float sinT2 = (1.33 / 1.83) * (1.33 / 1.83) * max(0.0, 1.0 - cosTheta * cosTheta);
    float cosT = sqrt(max(0.05, 1.0 - sinT2));
    float opd = 2.0 * 1.83 * filmNm * cosT;
    // RGB visible wavelengths in nm (650, 532, 460)
    vec3 lambda = vec3(650.0, 532.0, 460.0);
    vec3 phase = 6.2831853 * opd / lambda;
    vec3 irid = 0.5 + 0.5 * cos(phase);
    if (prismatic > 0.5) {
      vec3 phase2 = 6.2831853 * (opd * 1.42 + 110.0) / lambda;
      irid = mix(irid, 0.5 + 0.5 * cos(phase2), 0.48);
    }
    // Slight vivid saturation boost
    float luma = dot(irid, vec3(0.299, 0.587, 0.114));
    return clamp(mix(vec3(luma), irid, 1.32), 0.0, 1.0);
  }

  void main() {
    bool isFin = (vPartId > 0.5 && vPartId < 1.5) || (vPartId > 3.5 && vPartId < 4.5);
    bool isIris = (vPartId > 1.5 && vPartId < 2.5);
    bool isPupil = (vPartId > 2.5 && vPartId < 3.5);

    // 1. Crowntail web-reduction cutout & scalloped fin margin
    float rayWave = 0.5 + 0.5 * cos(vFinRay * 6.2831853);
    if (isFin) {
      float webCutoff = 1.0 - uCrowntail * 0.46 * (1.0 - pow(rayWave, 2.2));
      if (vFinDist > webCutoff) discard;
    }

    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uLightDir);
    vec3 H = normalize(L + V);

    // 2. Layered 3D Eye rendering
    if (isPupil) {
      vec3 pupilBase = uIsAlbino > 0.5 ? vec3(0.42, 0.03, 0.05) : vec3(0.02, 0.025, 0.035);
      float spec = pow(max(dot(N, H), 0.0), 140.0) * 1.4;
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.25;
      gl_FragColor = vec4(pupilBase + vec3(spec) + uWaterShallow * rim, 1.0);
      return;
    }
    if (isIris) {
      float ndv = max(dot(N, V), 0.0);
      vec3 irisColor = uIsAlbino > 0.5
        ? vec3(0.95, 0.34, 0.38)
        : mix(vec3(0.86, 0.72, 0.34), thinFilmIridescence(ndv, uFilmNm, 0.0), 0.55);
      float diff = 0.45 + 0.55 * max(dot(N, L), 0.0);
      float spec = pow(max(dot(N, H), 0.0), 64.0) * (0.6 + uIrisMetallic * 0.7);
      gl_FragColor = vec4(irisColor * diff + vec3(spec), 1.0);
      return;
    }

    // 3. Sample GPU-baked Chromatophore & Imbricated Scale Normal maps
    vec4 chroma = texture2D(uChromaMap, vUv);
    vec4 scaleTex = texture2D(uScaleNormalMap, vUv);

    float melanin = chroma.r;
    float xantho = chroma.g;
    float iridMask = chroma.b;
    float thickness = chroma.a;
    float roughness = scaleTex.b;
    float biolumMask = scaleTex.a;

    // Perturb world normal with imbricated scale dome or fin ray ridges
    vec2 nPerturb = (scaleTex.rg * 2.0 - 1.0) * (isFin ? 0.14 : 0.42);
    if (isFin) {
      nPerturb.x += sin(vFinRay * 6.2831853) * 0.24;
    }
    vec3 upHint = abs(N.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 T = normalize(cross(upHint, N));
    vec3 B = cross(N, T);
    N = normalize(N + T * nPerturb.x + B * nPerturb.y);

    float ndl = max(dot(N, L), 0.0);
    float ndv = max(dot(N, V), 0.0);
    float ndh = max(dot(N, H), 0.0);

    // 4. Basal Pigment Albedo (Leucophore Pearl + Xanthophore/Erythrophore + Melanin)
    vec3 baseWhite = uIsAlbino > 0.5 ? vec3(0.98, 0.87, 0.85) : vec3(0.89, 0.92, 0.95);
    vec3 warmTone = mix(baseWhite, uPigmentRgb, clamp(xantho * 1.12, 0.0, 1.0));
    vec3 melaninTint = vec3(0.05, 0.055, 0.075);
    vec3 albedo = mix(warmTone, melaninTint, clamp(melanin * (isFin ? 0.65 : 0.92), 0.0, 1.0));

    // Fin ray highlights & delicate trailing margin tint
    if (isFin) {
      vec3 rayColor = mix(albedo, uPigmentRgb * 1.15, 0.35);
      albedo = mix(albedo * 0.88, rayColor, rayWave * 0.45);
      // Slight glowing pale rim on Halfmoon / Veil fins
      albedo = mix(albedo, baseWhite, smoothstep(0.76, 1.0, vFinDist) * 0.22);
    }

    // 5. Thin-Film Structural Iridescence (Irido-Melanophore Unit)
    vec3 iridCol = thinFilmIridescence(ndv, uFilmNm, uIsPrismatic);
    float fresnel = 0.04 + 0.96 * pow(1.0 - ndv, 3.2);
    // Underlying melanin absorbs stray scatter -> boosts structural iridescence pop!
    float iridoUnit = (0.45 + 0.55 * melanin + uDragonScale * 0.55) * iridMask;
    float iridWeight = clamp(iridoUnit * (0.28 + fresnel * 0.88) * (isFin ? 0.68 : 1.0), 0.0, 0.92);
    vec3 litBase = mix(albedo, iridCol, iridWeight * 0.68);

    // Diffuse + soft aquatic hemisphere ambient
    vec3 hemiAmb = mix(uWaterDeep * 0.55, uWaterShallow * 0.85, N.y * 0.5 + 0.5);
    vec3 diffuse = litBase * (hemiAmb * 0.62 + vec3(1.0, 0.98, 0.94) * ndl * 0.88);

    // Iridescent grazing sheen additive flash
    vec3 iridSpecular = iridCol * fresnel * iridoUnit * (0.48 + uDragonScale * 0.45) * (0.35 + 0.65 * ndl);

    // 6. Dual-Lobe Wet Clearcoat & Scale Specular
    float scaleSpec = pow(ndh, mix(24.0, 76.0, 1.0 - roughness)) * (0.32 + uDragonScale * 0.45);
    float wetCoat = pow(ndh, 130.0) * (0.42 + fresnel * 0.55);
    vec3 specCol = mix(vec3(1.0), iridCol, 0.35) * scaleSpec + vec3(0.95, 0.99, 1.0) * wetCoat;

    // 7. Backlit Subsurface Scattering (SSS)
    vec3 backL = normalize(-L + N * 0.35);
    float sss = pow(clamp(dot(V, backL), 0.0, 1.0), 2.8);
    float wrap = max(0.0, (dot(N, L) + 0.55) / 1.55);
    float thinFactor = isFin ? (0.45 + 0.55 * vFinDist) : (1.0 - thickness);
    vec3 sssTint = uIsAlbino > 0.5 ? vec3(1.0, 0.46, 0.42) : mix(uPigmentRgb, vec3(1.0, 0.62, 0.38), 0.45);
    vec3 sssCol = sssTint * (sss * 0.72 + wrap * 0.22) * thinFactor * (0.45 + uTranslucency * 0.85);

    // 8. World-Space Triplanar Animated Water Caustics (top-projected onto dorsal & flanks)
    float caustic = causticPattern(vWorldPos.xz * 0.85 + vec2(vWorldPos.y * 0.18), uTime);
    float topMask = smoothstep(-0.15, 0.85, N.y);
    vec3 causticLight = uCausticColor * caustic * topMask * uCausticStrength * (0.55 + 0.45 * (1.0 - melanin * 0.4));

    // 9. Bioluminescent Photophores (rare recessive b/b)
    vec3 biolumCol = vec3(0.0);
    if (uIsBiolum > 0.5) {
      float pulse = 0.72 + 0.28 * sin(uTime * 2.4 - vSpineS * 5.0);
      float finGlow = isFin ? smoothstep(0.62, 1.0, vFinDist) * (0.5 + 0.5 * rayWave) * 0.85 : 0.0;
      vec3 glowHue = mix(vec3(0.15, 0.95, 1.0), iridCol * 1.4 + vec3(0.1, 0.25, 0.4), 0.45);
      biolumCol = glowHue * (biolumMask * 1.25 + finGlow) * pulse;
    }

    vec3 color = diffuse + iridSpecular + specCol + sssCol + causticLight + biolumCol;

    // Subtle selection halo in Macro Inspect mode
    if (uSelected > 0.5) {
      color += uWaterShallow * pow(1.0 - ndv, 3.0) * 0.32;
    }

    // 10. Beer-Lambert Underwater Depth Fog
    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-dist * 0.068);
    vec3 fogColor = mix(uWaterDeep, uWaterShallow, 0.32);
    color = mix(color, fogColor, clamp(fogFactor * 0.55, 0.0, 0.65));

    // Alpha: translucent fin membranes & Glass Ghost fish
    float alpha = 1.0;
    if (isFin) {
      alpha = clamp(mix(0.88, 0.38, vFinDist) + rayWave * 0.18 + melanin * 0.12 - uIsGlass * 0.15, 0.26, 0.96);
    } else if (uIsGlass > 0.5) {
      alpha = clamp(0.46 + fresnel * 0.42 + iridMask * 0.16, 0.42, 0.94);
    }

    gl_FragColor = vec4(color, alpha);
  }
`;

/**
 * Create a custom ShaderMaterial configured for a fish's Phenotype and baked textures.
 */
export function createFishMaterial(phenotype, bakedMaps, sharedUniforms) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: FISH_VERT,
    fragmentShader: FISH_FRAG,
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    uniforms: {
      uChromaMap: { value: bakedMaps.chromaMap },
      uScaleNormalMap: { value: bakedMaps.scaleNormalMap },
      uTime: sharedUniforms.uTime,
      uSwimPhase: { value: Math.random() * Math.PI * 2 },
      uSwimFreq: { value: phenotype.behavior.undulationFreq },
      uSwimAmp: { value: phenotype.behavior.undulationAmp },
      uTurnCurvature: { value: 0 },
      uFinElong: { value: phenotype.fins.elongation },

      uPigmentRgb: { value: new THREE.Vector3(...phenotype.pigment.pigmentRgb) },
      uFilmNm: { value: phenotype.iridescence.filmThicknessNm },
      uDragonScale: { value: phenotype.iridescence.dragonScale },
      uIsAlbino: { value: phenotype.pigment.isAlbino ? 1.0 : 0.0 },
      uIsGlass: { value: phenotype.pigment.isGlass ? 1.0 : 0.0 },
      uIsPrismatic: { value: phenotype.iridescence.isPrismatic ? 1.0 : 0.0 },
      uIsBiolum: { value: phenotype.iridescence.isBioluminescent ? 1.0 : 0.0 },
      uCrowntail: { value: phenotype.fins.crowntail },
      uIrisMetallic: { value: phenotype.morphology.irisMetallic },
      uTranslucency: { value: phenotype.pigment.translucency },
      uSelected: { value: 0.0 },

      uLightDir: sharedUniforms.uLightDir,
      uWaterShallow: sharedUniforms.uWaterShallow,
      uWaterDeep: sharedUniforms.uWaterDeep,
      uCausticColor: sharedUniforms.uCausticColor,
      uCausticStrength: sharedUniforms.uCausticStrength,
    },
  });
  return mat;
}
