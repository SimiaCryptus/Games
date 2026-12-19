/**
 * Biorealistic 6-chromosome, 30-locus genetic architecture for Chromatic Fishes.
 * Modeled on real ornamental teleost genetics (Danio rerio, Betta splendens,
 * Poecilia reticulata, Cyprinus rubrofuscus, Symphysodon).
 */

export const CHROMOSOME_COUNT = 6;

export const CHROMOSOME_NAMES = [
  'Chr 1 · Pigment Pathways',
  'Chr 2 · Structural Iridescence',
  'Chr 3 · Turing Patterning',
  'Chr 4 · Body Morphometrics',
  'Chr 5 · Fin Architecture',
  'Chr 6 · Optics & Behavior',
];

/**
 * Locus types:
 * - 'discrete': alleles are string symbols with explicit dominance rank / rules
 * - 'quant': alleles are integers 0..4 (additive quantitative contribution, 5 discrete steps)
 */
export const LOCI = [
  // ===================== CHROMOSOME 1: PIGMENT PATHWAYS =====================
  {
    id: 'MITFA',
    chr: 0,
    pos: 0.12,
    type: 'discrete',
    alleles: ['M', 'm_b', 'm_a'],
    dominance: { M: 3, m_b: 2, m_a: 1 },
    name: 'Melanophore Switch (mitfa)',
    domain: 'pigment',
    labels: { M: 'Wild Melanin', m_b: 'Blond Dilute', m_a: 'Albino' },
    desc: 'Master regulator of melanin cells. Recessive m_a/m_a epistatically suppresses all black pigment.',
  },
  {
    id: 'MEL_DENS',
    chr: 0,
    pos: 0.31,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Melanin Density',
    domain: 'pigment',
    desc: 'Controls intensity of eumelanin stripes, dorsal saddle, and dark metallic backing.',
  },
  {
    id: 'XAN_CAR',
    chr: 0,
    pos: 0.52,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Xanthophore Gold',
    domain: 'pigment',
    desc: 'Pteridine and carotenoid yellow-to-amber pigment saturation.',
  },
  {
    id: 'ERY_RED',
    chr: 0,
    pos: 0.71,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Erythrophore Crimson',
    domain: 'pigment',
    desc: 'Shifts warm pigments from sunlit gold through coral tangerine to deep vermilion red.',
  },
  {
    id: 'LEUC_OPQ',
    chr: 0,
    pos: 0.89,
    type: 'discrete',
    alleles: ['L', 'l_g'],
    dominance: { L: 2, l_g: 1 },
    name: 'Leucophore Opacity',
    domain: 'pigment',
    labels: { L: 'Opaque Pearl', l_g: 'Glass Ghost' },
    desc: 'Recessive l_g/l_g suppresses white leucophores, revealing a translucent Glass Fish body.',
  },

  // ===================== CHROMOSOME 2: STRUCTURAL IRIDESCENCE =====================
  {
    id: 'IRID_THK_A',
    chr: 1,
    pos: 0.14,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Guanine Platelet Thickness A',
    domain: 'iridescence',
    desc: 'Primary thin-film crystal thickness driving structural color (violet → blue → teal → emerald → gold).',
  },
  {
    id: 'IRID_THK_B',
    chr: 1,
    pos: 0.29,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Guanine Platelet Thickness B',
    domain: 'iridescence',
    desc: 'Secondary polygenic tuner for structural thin-film wavelength.',
  },
  {
    id: 'IRID_DNS',
    chr: 1,
    pos: 0.48,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Iridophore Coverage',
    domain: 'iridescence',
    desc: 'Density and brilliance of reflective guanine crystal scales across body and fin bases.',
  },
  {
    id: 'DRAGON',
    chr: 1,
    pos: 0.66,
    type: 'discrete',
    alleles: ['D', 'd'],
    dominance: { D: 2, d: 1 },
    incomplete: true,
    name: 'Dragon Scale Armor',
    domain: 'iridescence',
    labels: { D: 'Dragon Metallic', d: 'Standard Sheen' },
    desc: 'Incomplete dominant. Thick metallic irido-melanophore scale armor (D/D = full opaque dragon).',
  },
  {
    id: 'PEARL_PB',
    chr: 1,
    pos: 0.81,
    type: 'discrete',
    alleles: ['P', 'p'],
    dominance: { P: 2, p: 1 },
    name: 'Prismatic Opalescence',
    domain: 'iridescence',
    labels: { P: 'Single-Band', p: 'Prismatic Pearl' },
    desc: 'Recessive p/p creates wide-angle rainbow opalescence across scales.',
  },
  {
    id: 'BIOLUM',
    chr: 1,
    pos: 0.94,
    type: 'discrete',
    alleles: ['B', 'b'],
    dominance: { B: 2, b: 1 },
    name: 'Abyssal Photophores',
    domain: 'iridescence',
    labels: { B: 'Non-Luminous', b: 'Bioluminescent' },
    desc: 'Rare recessive b/b activates glowing luciferin lateral-line photophores and fin margins.',
  },

  // ===================== CHROMOSOME 3: TURING PATTERNING =====================
  {
    id: 'CX41_PAT',
    chr: 2,
    pos: 0.16,
    type: 'discrete',
    alleles: ['S', 'B', 'L', 'M'],
    dominance: { S: 2, B: 2, L: 2, M: 2 }, // Codominant!
    codominant: true,
    name: 'Connexin Turing Pattern (cx41.8)',
    domain: 'pattern',
    labels: {
      S: 'Horizontal Stripes',
      B: 'Vertical Bars',
      L: 'Leopard Spots',
      M: 'Labyrinth Maze',
    },
    desc: 'Codominant gap-junction locus setting cellular Turing reaction-diffusion kinetics.',
  },
  {
    id: 'PAT_FREQ',
    chr: 2,
    pos: 0.36,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Pattern Wavelength',
    domain: 'pattern',
    desc: 'Controls Turing morphogen scale from bold wide bands to delicate fine pinstripes/speckles.',
  },
  {
    id: 'PAT_ANIS',
    chr: 2,
    pos: 0.55,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Diffusion Anisotropy',
    domain: 'pattern',
    desc: 'Steers directional chromatophore migration (0 = horizontal, 2 = isotropic, 4 = vertical).',
  },
  {
    id: 'KOI_MARB',
    chr: 2,
    pos: 0.74,
    type: 'discrete',
    alleles: ['K', 'k'],
    dominance: { K: 2, k: 1 },
    name: 'Koi Marble Transposon',
    domain: 'pattern',
    labels: { K: 'Koi Calico', k: 'Uniform Base' },
    desc: 'Dominant jumping-gene blotching that paints high-contrast calico/koi patches over the body.',
  },
  {
    id: 'COUNTER',
    chr: 2,
    pos: 0.9,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Countershading & Lateral Line',
    domain: 'pattern',
    desc: 'Strength of dark dorsal saddle fading to bright belly with a metallic lateral stripe.',
  },

  // ===================== CHROMOSOME 4: BODY MORPHOMETRICS =====================
  {
    id: 'BODY_LEN',
    chr: 3,
    pos: 0.15,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Vertebral Elongation',
    domain: 'morphology',
    desc: 'Controls body length from compact pearl-round to sleek torpedo danio.',
  },
  {
    id: 'BODY_DPH',
    chr: 3,
    pos: 0.35,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Dorsoventral Depth',
    domain: 'morphology',
    desc: 'Controls body height from streamlined fusiform to tall discoid Discus/Angelfish.',
  },
  {
    id: 'BODY_WDT',
    chr: 3,
    pos: 0.56,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Lateral Fullness',
    domain: 'morphology',
    desc: 'Thin blade-like lateral compression vs. plump Koi / Fancy Goldfish girth.',
  },
  {
    id: 'HEAD_SNP',
    chr: 3,
    pos: 0.74,
    type: 'discrete',
    alleles: ['T', 'U', 'I'],
    dominance: { T: 3, U: 2, I: 1 },
    name: 'Snout & Mouth Profile',
    domain: 'morphology',
    labels: { T: 'Terminal', U: 'Upturned Surface', I: 'Blunt Grazer' },
    desc: 'Shapes craniofacial contour and mouth orientation.',
  },
  {
    id: 'SCALE_SZ',
    chr: 3,
    pos: 0.91,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Imbricated Scale Size',
    domain: 'morphology',
    desc: 'Fine velvet micro-scales vs. large glittering mirror/koi scales.',
  },

  // ===================== CHROMOSOME 5: FIN ARCHITECTURE =====================
  {
    id: 'KCNJ15',
    chr: 4,
    pos: 0.14,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Long-Fin Proliferation (kcnj15)',
    domain: 'fins',
    desc: 'Polygenic fin elongation from agile short-fin Plakat to flowing Veiltail / Halfmoon.',
  },
  {
    id: 'CAUD_FRM',
    chr: 4,
    pos: 0.32,
    type: 'discrete',
    alleles: ['F', 'H', 'V', 'L'],
    dominance: { F: 4, V: 3, L: 2, H: 1 },
    name: 'Caudal Tail Geometry',
    domain: 'fins',
    labels: { F: 'Forked', V: 'Veiltail', L: 'Lyretail', H: 'Halfmoon 180°' },
    desc: 'Controls tail fan spread and lobe bifurcation (Halfmoon H/H is prized recessive).',
  },
  {
    id: 'ZIC_DT',
    chr: 4,
    pos: 0.51,
    type: 'discrete',
    alleles: ['Dt', 'dt'],
    dominance: { Dt: 2, dt: 1 },
    name: 'Double-Tail (zic1/zic4)',
    domain: 'fins',
    labels: { Dt: 'Single Tail', dt: 'Double Tail' },
    desc: 'Recessive dt/dt splits the caudal fin into twin symmetrical lobes and widens the dorsal fin.',
  },
  {
    id: 'RD_CROWN',
    chr: 4,
    pos: 0.69,
    type: 'discrete',
    alleles: ['Rd', 'rd'],
    dominance: { Rd: 2, rd: 1 },
    incomplete: true,
    name: 'Crowntail Webbing (Rd)',
    domain: 'fins',
    labels: { Rd: 'Crowntail', rd: 'Full Webbing' },
    desc: 'Incomplete dominant web-reduction: Rd/rd = Combtail fringe, Rd/Rd = spiky Crowntail rays.',
  },
  {
    id: 'KCNH8_DE',
    chr: 4,
    pos: 0.84,
    type: 'discrete',
    alleles: ['De', 'de'],
    dominance: { De: 2, de: 1 },
    name: 'Dumbo Pectorals (kcnh8)',
    domain: 'fins',
    labels: { De: 'Standard Pectorals', de: 'Dumbo Elephant Ear' },
    desc: 'Recessive de/de produces hyper-enlarged, fluttering elephant-ear pectoral fins.',
  },
  {
    id: 'DORS_SL',
    chr: 4,
    pos: 0.95,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Dorsal Sailfin Crest',
    domain: 'fins',
    desc: 'Controls dorsal fin height from sleek reef crest to dramatic soaring Sailfin.',
  },

  // ===================== CHROMOSOME 6: OPTICS & BEHAVIOR =====================
  {
    id: 'EYE_IRIS',
    chr: 5,
    pos: 0.22,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Metallic Iris Tapetum',
    domain: 'behavior',
    desc: 'Controls eye prominence and gleaming metallic iris ring intensity.',
  },
  {
    id: 'SWIM_MOD',
    chr: 5,
    pos: 0.54,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Axial Swimming Cadence',
    domain: 'behavior',
    desc: 'Slow regal veil-drift (0) to brisk darting carangiform propulsion (4).',
  },
  {
    id: 'SCHOOL_B',
    chr: 5,
    pos: 0.82,
    type: 'quant',
    min: 0,
    max: 4,
    name: 'Shoaling Affinity',
    domain: 'behavior',
    desc: 'Independent curious tank explorer (0) vs. tight synchronized schooler (4).',
  },
];

export const LOCI_BY_ID = Object.fromEntries(LOCI.map((l) => [l.id, l]));

export const LOCI_BY_CHR = Array.from({ length: CHROMOSOME_COUNT }, (_, chr) =>
  LOCI.filter((l) => l.chr === chr).sort((a, b) => a.pos - b.pos)
);

/**
 * Resolve effective phenotype value for a discrete locus pair.
 */
export function resolveDiscreteLocus(locus, a1, a2) {
  if (locus.codominant) {
    return a1 === a2
      ? { mode: 'homozygous', primary: a1, secondary: a1 }
      : { mode: 'codominant', primary: a1, secondary: a2 };
  }
  const d1 = locus.dominance[a1] ?? 0;
  const d2 = locus.dominance[a2] ?? 0;
  if (locus.incomplete) {
    const domAllele = locus.alleles[0];
    const count = (a1 === domAllele ? 1 : 0) + (a2 === domAllele ? 1 : 0);
    return {
      mode: count === 2 ? 'homozygous_dom' : count === 1 ? 'heterozygous' : 'homozygous_rec',
      dosage: count / 2,
      expressed: count > 0 ? domAllele : locus.alleles[1],
    };
  }
  const expressed = d1 >= d2 ? a1 : a2;
  const hidden = d1 >= d2 ? a2 : a1;
  return {
    mode: a1 === a2 ? 'homozygous' : 'heterozygous',
    expressed,
    carrier: a1 !== a2 ? hidden : null,
  };
}

/**
 * Resolve normalized 0..1 value for a quantitative locus pair.
 */
export function resolveQuantLocus(locus, a1, a2) {
  const sum = (Number(a1) || 0) + (Number(a2) || 0);
  const maxSum = 2 * locus.max;
  return Math.max(0, Math.min(1, sum / maxSum));
}
