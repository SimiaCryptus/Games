import { LOCI_BY_ID, resolveDiscreteLocus, resolveQuantLocus } from './loci.js';
import { mulberry32 } from './genome.js';

/**
 * Convert thin-film guanine platelet thickness (nm) to an approximate RGB color label
 * and human-readable structural color name.
 */
function describeIridescentHue(filmNm) {
  if (filmNm < 145) return 'Royal Violet';
  if (filmNm < 175) return 'Electric Sapphire';
  if (filmNm < 210) return 'Metallic Turquoise';
  if (filmNm < 250) return 'Emerald Sheen';
  if (filmNm < 285) return 'Gilded Chartreuse';
  return 'Copper Gold';
}

function describePigmentTone(melaninMode, xan, ery) {
  if (melaninMode === 'm_a') return 'Albino';
  if (melaninMode === 'm_b') return ery > 0.6 ? 'Coral Blond' : 'Golden Blond';
  if (ery > 0.65 && xan > 0.45) return 'Vermilion';
  if (xan > 0.68) return 'Sunburst Gold';
  if (ery > 0.5) return 'Crimson';
  return 'Obsidian';
}

/**
 * Turing (Feed, Kill) presets inspired by Shigeru Kondo's zebrafish & angelfish
 * cellular reaction-diffusion regimes.
 */
const TURING_PRESETS = {
  S: { feed: 0.037, kill: 0.06, anisoBias: -0.65, label: 'Horizontal Stripes' },
  B: { feed: 0.039, kill: 0.061, anisoBias: 0.65, label: 'Vertical Bars' },
  L: { feed: 0.026, kill: 0.061, anisoBias: 0.0, label: 'Leopard Spots' },
  M: { feed: 0.029, kill: 0.057, anisoBias: 0.05, label: 'Labyrinth Maze' },
};

/**
 * Evaluate a diploid fish genome into its complete 3D morphological, optical,
 * Turing pattern, behavioral, and display Phenotype.
 */
export function evaluatePhenotype(fish) {
  const L = fish.loci;
  const rng = mulberry32((fish.seed ^ 0x9e3779b9) >>> 0);
  const devNoise = () => (rng() - 0.5) * 0.06;

  // Inbreeding vigor penalty (smoothly lowers vibrancy & symmetry at high F)
  const F = Math.max(0, Math.min(1, fish.inbreedingF || 0));
  const vigor = Math.max(0.45, 1 - Math.max(0, F - 0.3) * 0.72);

  // ---- 1. Chromatophore Pigment Pathways ----
  const mitfa = resolveDiscreteLocus(LOCI_BY_ID.MITFA, L.MITFA[0], L.MITFA[1]);
  const melRaw = resolveQuantLocus(LOCI_BY_ID.MEL_DENS, L.MEL_DENS[0], L.MEL_DENS[1]);
  const xanRaw = resolveQuantLocus(LOCI_BY_ID.XAN_CAR, L.XAN_CAR[0], L.XAN_CAR[1]);
  const eryRaw = resolveQuantLocus(LOCI_BY_ID.ERY_RED, L.ERY_RED[0], L.ERY_RED[1]);
  const leuc = resolveDiscreteLocus(LOCI_BY_ID.LEUC_OPQ, L.LEUC_OPQ[0], L.LEUC_OPQ[1]);

  const isAlbino = mitfa.expressed === 'm_a';
  const isBlond = mitfa.expressed === 'm_b';
  const isGlass = leuc.expressed === 'l_g';

  // Epistasis: Albino suppresses melanin completely; Blond cuts melanin by 68%
  const melaninDensity = isAlbino ? 0.0 : isBlond ? melRaw * 0.32 : 0.25 + melRaw * 0.75;
  const xanthophore = Math.min(1, (0.12 + xanRaw * 0.88) * (0.78 + 0.22 * vigor));
  const erythrophore = Math.min(1, eryRaw * (0.78 + 0.22 * vigor));

  // Warm pigment base RGB (pteridine yellow -> carotenoid orange -> crimson red)
  const pigmentRgb = [
    Math.min(1, 0.28 + xanthophore * 0.68 + erythrophore * 0.14),
    Math.min(1, 0.22 + xanthophore * 0.62 * (1 - erythrophore * 0.76)),
    Math.min(1, 0.14 + (1 - xanthophore) * 0.22 * (1 - erythrophore * 0.6)),
  ];

  // ---- 2. Structural Iridescence & Rare Optical Traits ----
  const thkA = resolveQuantLocus(LOCI_BY_ID.IRID_THK_A, L.IRID_THK_A[0], L.IRID_THK_A[1]);
  const thkB = resolveQuantLocus(LOCI_BY_ID.IRID_THK_B, L.IRID_THK_B[0], L.IRID_THK_B[1]);
  const filmThicknessNm = 120 + ((thkA + thkB) * 0.5 + devNoise()) * 205; // 120..325 nm
  const iridCoverage = Math.min(
    1,
    Math.max(
      0.05,
      resolveQuantLocus(LOCI_BY_ID.IRID_DNS, L.IRID_DNS[0], L.IRID_DNS[1]) * (0.8 + 0.2 * vigor)
    )
  );
  const dragon = resolveDiscreteLocus(LOCI_BY_ID.DRAGON, L.DRAGON[0], L.DRAGON[1]);
  const dragonScale = dragon.dosage; // 0, 0.5, 1.0
  const pearl = resolveDiscreteLocus(LOCI_BY_ID.PEARL_PB, L.PEARL_PB[0], L.PEARL_PB[1]);
  const isPrismatic = pearl.expressed === 'p';
  const biolum = resolveDiscreteLocus(LOCI_BY_ID.BIOLUM, L.BIOLUM[0], L.BIOLUM[1]);
  const isBioluminescent = biolum.expressed === 'b';

  // ---- 3. Turing Reaction-Diffusion Patterning ----
  const cx41 = resolveDiscreteLocus(LOCI_BY_ID.CX41_PAT, L.CX41_PAT[0], L.CX41_PAT[1]);
  const p1 = TURING_PRESETS[cx41.primary] || TURING_PRESETS.S;
  const p2 = TURING_PRESETS[cx41.secondary] || p1;
  const patFreq = resolveQuantLocus(LOCI_BY_ID.PAT_FREQ, L.PAT_FREQ[0], L.PAT_FREQ[1]);
  const patAnisRaw = resolveQuantLocus(LOCI_BY_ID.PAT_ANIS, L.PAT_ANIS[0], L.PAT_ANIS[1]);
  const koiMarb = resolveDiscreteLocus(LOCI_BY_ID.KOI_MARB, L.KOI_MARB[0], L.KOI_MARB[1]);
  const countershading = resolveQuantLocus(LOCI_BY_ID.COUNTER, L.COUNTER[0], L.COUNTER[1]);

  const turingFeed = (p1.feed + p2.feed) * 0.5;
  const turingKill = (p1.kill + p2.kill) * 0.5;
  const anisoBlend = (p1.anisoBias + p2.anisoBias) * 0.5;
  const turingAnisotropy = Math.max(
    -1,
    Math.min(1, anisoBlend * 0.65 + (patAnisRaw * 2 - 1) * 0.45)
  );
  const turingScale = 0.65 + patFreq * 1.15; // spatial frequency multiplier
  const isKoiMarble = koiMarb.expressed === 'K';

  const patternLabel =
    cx41.mode === 'homozygous'
      ? p1.label
      : `${p1.label.split(' ')[1]}-${p2.label.split(' ')[1]} Hybrid`;

  // ---- 4. Body Morphometrics ----
  const lenRaw = resolveQuantLocus(LOCI_BY_ID.BODY_LEN, L.BODY_LEN[0], L.BODY_LEN[1]);
  const dphRaw = resolveQuantLocus(LOCI_BY_ID.BODY_DPH, L.BODY_DPH[0], L.BODY_DPH[1]);
  const wdtRaw = resolveQuantLocus(LOCI_BY_ID.BODY_WDT, L.BODY_WDT[0], L.BODY_WDT[1]);
  const snout = resolveDiscreteLocus(LOCI_BY_ID.HEAD_SNP, L.HEAD_SNP[0], L.HEAD_SNP[1]);
  const scaleSize = resolveQuantLocus(LOCI_BY_ID.SCALE_SZ, L.SCALE_SZ[0], L.SCALE_SZ[1]);

  const bodyLength = 0.78 + lenRaw * 0.64 + devNoise(); // 0.75 .. 1.45
  const bodyDepth = 0.23 + dphRaw * 0.52 + devNoise(); // 0.22 .. 0.77 (discoid)
  const bodyWidth = 0.11 + wdtRaw * 0.25 + devNoise() * 0.5; // 0.10 .. 0.37 (plump)

  // ---- 5. Fin Architecture ----
  const finElong = resolveQuantLocus(LOCI_BY_ID.KCNJ15, L.KCNJ15[0], L.KCNJ15[1]);
  const caudForm = resolveDiscreteLocus(LOCI_BY_ID.CAUD_FRM, L.CAUD_FRM[0], L.CAUD_FRM[1]);
  const doubleTail = resolveDiscreteLocus(LOCI_BY_ID.ZIC_DT, L.ZIC_DT[0], L.ZIC_DT[1]);
  const crown = resolveDiscreteLocus(LOCI_BY_ID.RD_CROWN, L.RD_CROWN[0], L.RD_CROWN[1]);
  const dumbo = resolveDiscreteLocus(LOCI_BY_ID.KCNH8_DE, L.KCNH8_DE[0], L.KCNH8_DE[1]);
  const dorsSail = resolveQuantLocus(LOCI_BY_ID.DORS_SL, L.DORS_SL[0], L.DORS_SL[1]);

  const isDoubleTail = doubleTail.expressed === 'dt';
  const crowntail = crown.dosage; // 0 = full web, 0.5 = combtail, 1 = full crowntail
  const isDumbo = dumbo.expressed === 'de';
  const caudalType = caudForm.expressed; // 'F', 'V', 'L', 'H'

  const finLengthScale = 0.55 + finElong * 1.15; // 0.55 .. 1.70
  const dorsalHeight =
    (0.24 + dorsSail * 0.58) * (0.75 + 0.35 * finElong) * (isDoubleTail ? 1.25 : 1.0);
  const pectoralScale = isDumbo ? 1.85 + finElong * 0.45 : 0.72 + finElong * 0.38;

  // ---- 6. Optics & Behavior ----
  const eyeIris = resolveQuantLocus(LOCI_BY_ID.EYE_IRIS, L.EYE_IRIS[0], L.EYE_IRIS[1]);
  const swimCadence = resolveQuantLocus(LOCI_BY_ID.SWIM_MOD, L.SWIM_MOD[0], L.SWIM_MOD[1]);
  const schooling = resolveQuantLocus(LOCI_BY_ID.SCHOOL_B, L.SCHOOL_B[0], L.SCHOOL_B[1]);

  // ---- 7. Summary Tags & Rarity Score ----
  const tags = [];
  if (isAlbino) tags.push('Albino');
  else if (isBlond) tags.push('Blond');
  if (isGlass) tags.push('Glass Ghost');
  if (dragonScale >= 0.9) tags.push('Dragon Scale');
  else if (dragonScale >= 0.4) tags.push('Metallic');
  if (isPrismatic) tags.push('Prismatic');
  if (isBioluminescent) tags.push('Bioluminescent');
  if (isKoiMarble) tags.push('Koi Marble');
  if (isDoubleTail) tags.push('Double-Tail');
  if (crowntail >= 0.9) tags.push('Crowntail');
  else if (crowntail >= 0.4) tags.push('Combtail');
  if (isDumbo) tags.push('Dumbo Ear');
  if (caudalType === 'H') tags.push('Halfmoon');
  else if (caudalType === 'L') tags.push('Lyretail');
  else if (caudalType === 'V') tags.push('Veiltail');
  if (bodyDepth > 0.58) tags.push('Discoid');
  if (dorsSail > 0.75) tags.push('Sailfin');

  const rarity =
    10 +
    (isAlbino ? 22 : 0) +
    (isGlass ? 20 : 0) +
    (isBioluminescent ? 28 : 0) +
    (isDoubleTail ? 20 : 0) +
    (crowntail >= 0.9 ? 18 : crowntail >= 0.4 ? 8 : 0) +
    (isDumbo ? 16 : 0) +
    (caudalType === 'H' ? 14 : caudalType === 'L' ? 8 : 0) +
    (isPrismatic ? 14 : 0) +
    (dragonScale >= 0.9 ? 14 : 0) +
    (isKoiMarble ? 10 : 0) +
    Math.round(iridCoverage * 8 + finElong * 8);

  const iridName = describeIridescentHue(filmThicknessNm);
  const pigName = describePigmentTone(mitfa.expressed, xanthophore, erythrophore);
  const tailName = LOCI_BY_ID.CAUD_FRM.labels[caudalType] || 'Forked';
  const leadColor = iridCoverage > 0.58 && !isAlbino ? iridName : pigName;
  const finDesc = [
    crowntail >= 0.9 ? 'Crowntail' : crowntail >= 0.4 ? 'Combtail' : null,
    isDoubleTail ? 'Double-Tail' : tailName.split(' ')[0],
  ]
    .filter(Boolean)
    .join(' ');
  const summary = `${leadColor} ${finDesc} · ${patternLabel}`;

  return {
    summary,
    tags,
    rarity,
    vigor,
    inbreedingF: F,
    pigment: {
      melaninMode: mitfa.expressed,
      isAlbino,
      isBlond,
      isGlass,
      melaninDensity,
      xanthophore,
      erythrophore,
      pigmentRgb,
      translucency: isGlass ? 0.78 : isAlbino ? 0.52 : 0.16 + (1 - melaninDensity) * 0.18,
    },
    iridescence: {
      filmThicknessNm,
      coverage: iridCoverage,
      dragonScale,
      isPrismatic,
      isBioluminescent,
      iridName,
    },
    pattern: {
      primary: cx41.primary,
      secondary: cx41.secondary,
      label: patternLabel,
      feed: turingFeed,
      kill: turingKill,
      anisotropy: turingAnisotropy,
      scale: turingScale,
      isKoiMarble,
      countershading,
      seed: fish.seed,
    },
    morphology: {
      bodyLength,
      bodyDepth,
      bodyWidth,
      snoutType: snout.expressed,
      scaleSize: 16 + (1 - scaleSize) * 34, // scale grid frequency (16 large mirror -> 50 fine velvet)
      eyeSize: 0.055 + eyeIris * 0.032,
      irisMetallic: 0.35 + eyeIris * 0.65,
      finAsymmetry: Math.max(0, F - 0.4) * 0.15,
    },
    fins: {
      elongation: finLengthScale,
      caudalType,
      isDoubleTail,
      crowntail,
      isDumbo,
      dorsalHeight,
      pectoralScale,
    },
    behavior: {
      swimSpeed: (0.48 + swimCadence * 0.78) * (0.82 + 0.18 * vigor) * (1.12 - finElong * 0.25),
      undulationFreq: 3.4 + swimCadence * 3.8,
      undulationAmp: 0.08 + (1 - swimCadence * 0.3) * 0.06,
      schooling,
      curiosity: 0.4 + (1 - schooling) * 0.55,
    },
  };
}
