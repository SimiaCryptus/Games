import { LOCI, LOCI_BY_ID, resolveDiscreteLocus } from './loci.js';

/**
 * Deterministic PRNG (Mulberry32) so every fish, Turing seed, and breeding clutch
 * is reproducible for tests, .roe sharing, and demos.
 */
export function mulberry32(seed) {
  let s = seed >>> 0 || 1;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

const NAME_PREFIXES = [
  'Aurelia',
  'Cobalt',
  'Nautilus',
  'Zephyr',
  'Coralis',
  'Vesper',
  'Saffron',
  'Calypso',
  'Opaline',
  'Lyra',
  'Indigo',
  'Solstice',
  'Nereid',
  'Koiya',
  'Prism',
  'Cinder',
  'Beryl',
  'Maris',
  'Lumen',
  'Tethys',
];

const NAME_SUFFIXES = [
  'fin',
  'crest',
  'gleam',
  'drift',
  'scale',
  'ripple',
  'shimmer',
  'flare',
  'spark',
  'veil',
  'tide',
  'plume',
];

export function generateFishName(seed) {
  const rng = mulberry32(seed);
  const pre = NAME_PREFIXES[Math.floor(rng() * NAME_PREFIXES.length)];
  const suf = NAME_SUFFIXES[Math.floor(rng() * NAME_SUFFIXES.length)];
  return `${pre} ${suf.charAt(0).toUpperCase()}${suf.slice(1)}`;
}

let _fishCounter = 1;
export function nextFishId(prefix = 'F') {
  return `${prefix}${(_fishCounter++).toString(36).toUpperCase()}`;
}

/**
 * Create a diploid fish record from an explicit map of locus -> [a1, a2].
 */
export function createFish({
  id,
  name,
  loci,
  seed = 1001,
  generation = 0,
  parents = null,
  biome = 'reef',
  inbreedingF = 0,
} = {}) {
  const normalizedLoci = {};
  const rng = mulberry32(seed);

  for (const locus of LOCI) {
    const pair = loci?.[locus.id];
    if (Array.isArray(pair) && pair.length === 2) {
      if (locus.type === 'quant') {
        normalizedLoci[locus.id] = [
          Math.max(locus.min, Math.min(locus.max, Math.round(Number(pair[0]) || 0))),
          Math.max(locus.min, Math.min(locus.max, Math.round(Number(pair[1]) || 0))),
        ];
      } else {
        const a1 = locus.alleles.includes(pair[0]) ? pair[0] : locus.alleles[0];
        const a2 = locus.alleles.includes(pair[1]) ? pair[1] : locus.alleles[0];
        normalizedLoci[locus.id] = [a1, a2];
      }
    } else if (locus.type === 'quant') {
      normalizedLoci[locus.id] = [
        Math.floor(rng() * (locus.max + 1)),
        Math.floor(rng() * (locus.max + 1)),
      ];
    } else {
      normalizedLoci[locus.id] = [locus.alleles[0], locus.alleles[0]];
    }
  }

  return {
    id: id || nextFishId(),
    name: name || generateFishName(seed),
    seed: seed >>> 0,
    generation,
    parents, // null for wild founders, or [sireId, damId]
    biome,
    inbreedingF: Math.max(0, Math.min(1, inbreedingF)),
    loci: normalizedLoci,
  };
}

/**
 * Compute observed genome-wide heterozygosity ratio (0..1).
 */
export function computeHeterozygosity(fish) {
  let het = 0;
  for (const locus of LOCI) {
    const [a1, a2] = fish.loci[locus.id];
    if (a1 !== a2) het++;
  }
  return het / LOCI.length;
}

/**
 * Return list of hidden recessive alleles carried by a fish (heterozygous carriers).
 */
export function getHiddenCarriers(fish) {
  const carriers = [];
  for (const locus of LOCI) {
    if (locus.type !== 'discrete' || locus.codominant || locus.incomplete) continue;
    const [a1, a2] = fish.loci[locus.id];
    const res = resolveDiscreteLocus(locus, a1, a2);
    if (res.carrier) {
      carriers.push({
        locusId: locus.id,
        allele: res.carrier,
        label: locus.labels?.[res.carrier] || res.carrier,
      });
    }
  }
  return carriers;
}

function pickWeighted(rng, entries) {
  let total = 0;
  for (const [, w] of entries) total += w;
  let r = rng() * total;
  for (const [val, w] of entries) {
    r -= w;
    if (r <= 0) return val;
  }
  return entries[entries.length - 1][0];
}

function randQuant(rng, mean, spread = 1.1) {
  const u = (rng() + rng() + rng()) / 3; // bell-shaped 0..1
  const v = Math.round(mean + (u - 0.5) * 2 * spread);
  return Math.max(0, Math.min(4, v));
}

/**
 * 5 Ecological Wild Pond Biomes — each carries distinct natural allele frequencies
 * so outcrossing and expedition fishing yield genuinely novel genetic material.
 */
export const WILD_BIOMES = {
  reef: {
    id: 'reef',
    name: 'Coral Lagoon',
    desc: 'Electric turquoise iridophores, bold vertical reef bars, and sailfin crests.',
    unlockCommissions: 0,
    sample(rng) {
      return {
        MITFA: [
          pickWeighted(rng, [
            ['M', 82],
            ['m_b', 14],
            ['m_a', 4],
          ]),
          pickWeighted(rng, [
            ['M', 82],
            ['m_b', 14],
            ['m_a', 4],
          ]),
        ],
        MEL_DENS: [randQuant(rng, 2.2), randQuant(rng, 2.2)],
        XAN_CAR: [randQuant(rng, 2.8), randQuant(rng, 2.8)],
        ERY_RED: [randQuant(rng, 1.8), randQuant(rng, 1.8)],
        LEUC_OPQ: [
          pickWeighted(rng, [
            ['L', 90],
            ['l_g', 10],
          ]),
          pickWeighted(rng, [
            ['L', 90],
            ['l_g', 10],
          ]),
        ],
        IRID_THK_A: [randQuant(rng, 1.6, 1.4), randQuant(rng, 1.6, 1.4)],
        IRID_THK_B: [randQuant(rng, 1.8, 1.4), randQuant(rng, 1.8, 1.4)],
        IRID_DNS: [randQuant(rng, 3.2), randQuant(rng, 3.2)],
        DRAGON: [
          pickWeighted(rng, [
            ['d', 82],
            ['D', 18],
          ]),
          pickWeighted(rng, [
            ['d', 82],
            ['D', 18],
          ]),
        ],
        PEARL_PB: [
          pickWeighted(rng, [
            ['P', 80],
            ['p', 20],
          ]),
          pickWeighted(rng, [
            ['P', 80],
            ['p', 20],
          ]),
        ],
        BIOLUM: [
          'B',
          pickWeighted(rng, [
            ['B', 94],
            ['b', 6],
          ]),
        ],
        CX41_PAT: [
          pickWeighted(rng, [
            ['B', 45],
            ['S', 25],
            ['L', 20],
            ['M', 10],
          ]),
          pickWeighted(rng, [
            ['B', 45],
            ['S', 25],
            ['L', 20],
            ['M', 10],
          ]),
        ],
        PAT_FREQ: [randQuant(rng, 2.0), randQuant(rng, 2.0)],
        PAT_ANIS: [randQuant(rng, 2.8), randQuant(rng, 2.8)],
        KOI_MARB: [
          pickWeighted(rng, [
            ['k', 92],
            ['K', 8],
          ]),
          'k',
        ],
        COUNTER: [randQuant(rng, 2.3), randQuant(rng, 2.3)],
        BODY_LEN: [randQuant(rng, 1.9), randQuant(rng, 1.9)],
        BODY_DPH: [randQuant(rng, 2.8), randQuant(rng, 2.8)],
        BODY_WDT: [randQuant(rng, 1.4), randQuant(rng, 1.4)],
        HEAD_SNP: [
          pickWeighted(rng, [
            ['T', 70],
            ['U', 20],
            ['I', 10],
          ]),
          'T',
        ],
        SCALE_SZ: [randQuant(rng, 1.8), randQuant(rng, 1.8)],
        KCNJ15: [randQuant(rng, 2.3), randQuant(rng, 2.3)],
        CAUD_FRM: [
          pickWeighted(rng, [
            ['F', 40],
            ['L', 30],
            ['V', 15],
            ['H', 15],
          ]),
          pickWeighted(rng, [
            ['F', 40],
            ['L', 30],
            ['V', 15],
            ['H', 15],
          ]),
        ],
        ZIC_DT: [
          'Dt',
          pickWeighted(rng, [
            ['Dt', 86],
            ['dt', 14],
          ]),
        ],
        RD_CROWN: [
          pickWeighted(rng, [
            ['rd', 82],
            ['Rd', 18],
          ]),
          'rd',
        ],
        KCNH8_DE: [
          'De',
          pickWeighted(rng, [
            ['De', 85],
            ['de', 15],
          ]),
        ],
        DORS_SL: [randQuant(rng, 3.0), randQuant(rng, 3.0)],
        EYE_IRIS: [randQuant(rng, 3.0), randQuant(rng, 3.0)],
        SWIM_MOD: [randQuant(rng, 2.6), randQuant(rng, 2.6)],
        SCHOOL_B: [randQuant(rng, 2.8), randQuant(rng, 2.8)],
      };
    },
  },
  stream: {
    id: 'stream',
    name: 'Sunlit Stream',
    desc: 'Agile striped danios, wild horizontal Turing patterns, and hidden Crowntail/Veil carriers.',
    unlockCommissions: 0,
    sample(rng) {
      return {
        MITFA: [
          pickWeighted(rng, [
            ['M', 80],
            ['m_b', 12],
            ['m_a', 8],
          ]),
          pickWeighted(rng, [
            ['M', 80],
            ['m_b', 12],
            ['m_a', 8],
          ]),
        ],
        MEL_DENS: [randQuant(rng, 3.0), randQuant(rng, 3.0)],
        XAN_CAR: [randQuant(rng, 2.4), randQuant(rng, 2.4)],
        ERY_RED: [randQuant(rng, 1.2), randQuant(rng, 1.2)],
        LEUC_OPQ: [
          'L',
          pickWeighted(rng, [
            ['L', 86],
            ['l_g', 14],
          ]),
        ],
        IRID_THK_A: [randQuant(rng, 2.1), randQuant(rng, 2.1)],
        IRID_THK_B: [randQuant(rng, 2.2), randQuant(rng, 2.2)],
        IRID_DNS: [randQuant(rng, 2.5), randQuant(rng, 2.5)],
        DRAGON: [
          'd',
          pickWeighted(rng, [
            ['d', 88],
            ['D', 12],
          ]),
        ],
        PEARL_PB: [
          'P',
          pickWeighted(rng, [
            ['P', 85],
            ['p', 15],
          ]),
        ],
        BIOLUM: ['B', 'B'],
        CX41_PAT: [
          pickWeighted(rng, [
            ['S', 55],
            ['L', 30],
            ['M', 10],
            ['B', 5],
          ]),
          pickWeighted(rng, [
            ['S', 55],
            ['L', 30],
            ['M', 10],
            ['B', 5],
          ]),
        ],
        PAT_FREQ: [randQuant(rng, 2.8), randQuant(rng, 2.8)],
        PAT_ANIS: [randQuant(rng, 0.7), randQuant(rng, 0.7)],
        KOI_MARB: ['k', 'k'],
        COUNTER: [randQuant(rng, 3.2), randQuant(rng, 3.2)],
        BODY_LEN: [randQuant(rng, 3.3), randQuant(rng, 3.3)],
        BODY_DPH: [randQuant(rng, 1.2), randQuant(rng, 1.2)],
        BODY_WDT: [randQuant(rng, 1.8), randQuant(rng, 1.8)],
        HEAD_SNP: [
          pickWeighted(rng, [
            ['T', 60],
            ['U', 35],
            ['I', 5],
          ]),
          'T',
        ],
        SCALE_SZ: [randQuant(rng, 1.5), randQuant(rng, 1.5)],
        KCNJ15: [randQuant(rng, 1.6), randQuant(rng, 1.6)],
        CAUD_FRM: [
          pickWeighted(rng, [
            ['F', 50],
            ['V', 28],
            ['L', 12],
            ['H', 10],
          ]),
          pickWeighted(rng, [
            ['F', 50],
            ['V', 28],
            ['L', 12],
            ['H', 10],
          ]),
        ],
        ZIC_DT: [
          'Dt',
          pickWeighted(rng, [
            ['Dt', 90],
            ['dt', 10],
          ]),
        ],
        RD_CROWN: [
          pickWeighted(rng, [
            ['rd', 75],
            ['Rd', 25],
          ]),
          'rd',
        ],
        KCNH8_DE: [
          'De',
          pickWeighted(rng, [
            ['De', 88],
            ['de', 12],
          ]),
        ],
        DORS_SL: [randQuant(rng, 1.8), randQuant(rng, 1.8)],
        EYE_IRIS: [randQuant(rng, 2.4), randQuant(rng, 2.4)],
        SWIM_MOD: [randQuant(rng, 3.4), randQuant(rng, 3.4)],
        SCHOOL_B: [randQuant(rng, 3.5), randQuant(rng, 3.5)],
      };
    },
  },
  koi: {
    id: 'koi',
    name: 'Koi Mountain Spring',
    desc: 'Crimson-gold erythrophores, calico Koi marble transposons, Dragon armor, and plump silhouettes.',
    unlockCommissions: 1,
    sample(rng) {
      return {
        MITFA: [
          pickWeighted(rng, [
            ['M', 65],
            ['m_b', 25],
            ['m_a', 10],
          ]),
          pickWeighted(rng, [
            ['M', 65],
            ['m_b', 25],
            ['m_a', 10],
          ]),
        ],
        MEL_DENS: [randQuant(rng, 2.6), randQuant(rng, 2.6)],
        XAN_CAR: [randQuant(rng, 3.4), randQuant(rng, 3.4)],
        ERY_RED: [randQuant(rng, 3.4), randQuant(rng, 3.4)],
        LEUC_OPQ: ['L', 'L'],
        IRID_THK_A: [randQuant(rng, 3.2), randQuant(rng, 3.2)],
        IRID_THK_B: [randQuant(rng, 3.0), randQuant(rng, 3.0)],
        IRID_DNS: [randQuant(rng, 2.6), randQuant(rng, 2.6)],
        DRAGON: [
          pickWeighted(rng, [
            ['D', 45],
            ['d', 55],
          ]),
          pickWeighted(rng, [
            ['D', 45],
            ['d', 55],
          ]),
        ],
        PEARL_PB: [
          pickWeighted(rng, [
            ['P', 70],
            ['p', 30],
          ]),
          pickWeighted(rng, [
            ['P', 70],
            ['p', 30],
          ]),
        ],
        BIOLUM: ['B', 'B'],
        CX41_PAT: [
          pickWeighted(rng, [
            ['L', 40],
            ['M', 35],
            ['S', 15],
            ['B', 10],
          ]),
          pickWeighted(rng, [
            ['L', 40],
            ['M', 35],
            ['S', 15],
            ['B', 10],
          ]),
        ],
        PAT_FREQ: [randQuant(rng, 1.3), randQuant(rng, 1.3)],
        PAT_ANIS: [randQuant(rng, 2.0), randQuant(rng, 2.0)],
        KOI_MARB: [
          pickWeighted(rng, [
            ['K', 65],
            ['k', 35],
          ]),
          pickWeighted(rng, [
            ['K', 40],
            ['k', 60],
          ]),
        ],
        COUNTER: [randQuant(rng, 1.5), randQuant(rng, 1.5)],
        BODY_LEN: [randQuant(rng, 2.1), randQuant(rng, 2.1)],
        BODY_DPH: [randQuant(rng, 2.2), randQuant(rng, 2.2)],
        BODY_WDT: [randQuant(rng, 3.4), randQuant(rng, 3.4)],
        HEAD_SNP: [
          pickWeighted(rng, [
            ['I', 55],
            ['T', 45],
          ]),
          'T',
        ],
        SCALE_SZ: [randQuant(rng, 3.4), randQuant(rng, 3.4)],
        KCNJ15: [randQuant(rng, 3.0), randQuant(rng, 3.0)],
        CAUD_FRM: [
          pickWeighted(rng, [
            ['V', 35],
            ['H', 35],
            ['L', 20],
            ['F', 10],
          ]),
          pickWeighted(rng, [
            ['V', 35],
            ['H', 35],
            ['L', 20],
            ['F', 10],
          ]),
        ],
        ZIC_DT: [
          'Dt',
          pickWeighted(rng, [
            ['Dt', 72],
            ['dt', 28],
          ]),
        ],
        RD_CROWN: [
          pickWeighted(rng, [
            ['rd', 75],
            ['Rd', 25],
          ]),
          'rd',
        ],
        KCNH8_DE: [
          pickWeighted(rng, [
            ['De', 70],
            ['de', 30],
          ]),
          'De',
        ],
        DORS_SL: [randQuant(rng, 2.5), randQuant(rng, 2.5)],
        EYE_IRIS: [randQuant(rng, 2.8), randQuant(rng, 2.8)],
        SWIM_MOD: [randQuant(rng, 1.5), randQuant(rng, 1.5)],
        SCHOOL_B: [randQuant(rng, 2.0), randQuant(rng, 2.0)],
      };
    },
  },
  blackwater: {
    id: 'blackwater',
    name: 'Amazonian Blackwater',
    desc: 'Tall discoid Angelfish & Discus bodies, labyrinthine Turing patterns, Halfmoon & Dumbo genes.',
    unlockCommissions: 2,
    sample(rng) {
      return {
        MITFA: [
          pickWeighted(rng, [
            ['M', 72],
            ['m_b', 16],
            ['m_a', 12],
          ]),
          pickWeighted(rng, [
            ['M', 72],
            ['m_b', 16],
            ['m_a', 12],
          ]),
        ],
        MEL_DENS: [randQuant(rng, 3.2), randQuant(rng, 3.2)],
        XAN_CAR: [randQuant(rng, 2.5), randQuant(rng, 2.5)],
        ERY_RED: [randQuant(rng, 2.6), randQuant(rng, 2.6)],
        LEUC_OPQ: [
          pickWeighted(rng, [
            ['L', 70],
            ['l_g', 30],
          ]),
          pickWeighted(rng, [
            ['L', 70],
            ['l_g', 30],
          ]),
        ],
        IRID_THK_A: [randQuant(rng, 1.2), randQuant(rng, 1.2)],
        IRID_THK_B: [randQuant(rng, 1.5), randQuant(rng, 1.5)],
        IRID_DNS: [randQuant(rng, 3.3), randQuant(rng, 3.3)],
        DRAGON: [
          pickWeighted(rng, [
            ['d', 75],
            ['D', 25],
          ]),
          'd',
        ],
        PEARL_PB: [
          pickWeighted(rng, [
            ['P', 65],
            ['p', 35],
          ]),
          pickWeighted(rng, [
            ['P', 65],
            ['p', 35],
          ]),
        ],
        BIOLUM: [
          'B',
          pickWeighted(rng, [
            ['B', 85],
            ['b', 15],
          ]),
        ],
        CX41_PAT: [
          pickWeighted(rng, [
            ['M', 45],
            ['B', 35],
            ['L', 15],
            ['S', 5],
          ]),
          pickWeighted(rng, [
            ['M', 45],
            ['B', 35],
            ['L', 15],
            ['S', 5],
          ]),
        ],
        PAT_FREQ: [randQuant(rng, 2.2), randQuant(rng, 2.2)],
        PAT_ANIS: [randQuant(rng, 2.4), randQuant(rng, 2.4)],
        KOI_MARB: [
          pickWeighted(rng, [
            ['k', 80],
            ['K', 20],
          ]),
          'k',
        ],
        COUNTER: [randQuant(rng, 2.0), randQuant(rng, 2.0)],
        BODY_LEN: [randQuant(rng, 1.2), randQuant(rng, 1.2)],
        BODY_DPH: [randQuant(rng, 3.5), randQuant(rng, 3.5)],
        BODY_WDT: [randQuant(rng, 0.9), randQuant(rng, 0.9)],
        HEAD_SNP: [
          pickWeighted(rng, [
            ['T', 55],
            ['U', 30],
            ['I', 15],
          ]),
          'T',
        ],
        SCALE_SZ: [randQuant(rng, 2.2), randQuant(rng, 2.2)],
        KCNJ15: [randQuant(rng, 3.4), randQuant(rng, 3.4)],
        CAUD_FRM: [
          pickWeighted(rng, [
            ['H', 45],
            ['V', 30],
            ['L', 20],
            ['F', 5],
          ]),
          pickWeighted(rng, [
            ['H', 45],
            ['V', 30],
            ['L', 20],
            ['F', 5],
          ]),
        ],
        ZIC_DT: [
          pickWeighted(rng, [
            ['Dt', 65],
            ['dt', 35],
          ]),
          'Dt',
        ],
        RD_CROWN: [
          pickWeighted(rng, [
            ['Rd', 40],
            ['rd', 60],
          ]),
          'rd',
        ],
        KCNH8_DE: [
          pickWeighted(rng, [
            ['De', 60],
            ['de', 40],
          ]),
          pickWeighted(rng, [
            ['De', 60],
            ['de', 40],
          ]),
        ],
        DORS_SL: [randQuant(rng, 3.6), randQuant(rng, 3.6)],
        EYE_IRIS: [randQuant(rng, 3.4), randQuant(rng, 3.4)],
        SWIM_MOD: [randQuant(rng, 1.2), randQuant(rng, 1.2)],
        SCHOOL_B: [randQuant(rng, 2.5), randQuant(rng, 2.5)],
      };
    },
  },
  abyss: {
    id: 'abyss',
    name: 'Abyssal Trench',
    desc: 'Rare bioluminescent photophores, translucent Glass Ghost fish, violet thin-film iridescence, and Crowntail spines.',
    unlockCommissions: 3,
    sample(rng) {
      return {
        MITFA: [
          pickWeighted(rng, [
            ['M', 55],
            ['m_a', 35],
            ['m_b', 10],
          ]),
          pickWeighted(rng, [
            ['M', 55],
            ['m_a', 35],
            ['m_b', 10],
          ]),
        ],
        MEL_DENS: [randQuant(rng, 3.5), randQuant(rng, 3.5)],
        XAN_CAR: [randQuant(rng, 1.2), randQuant(rng, 1.2)],
        ERY_RED: [randQuant(rng, 1.6), randQuant(rng, 1.6)],
        LEUC_OPQ: [
          pickWeighted(rng, [
            ['l_g', 55],
            ['L', 45],
          ]),
          pickWeighted(rng, [
            ['l_g', 55],
            ['L', 45],
          ]),
        ],
        IRID_THK_A: [randQuant(rng, 0.6), randQuant(rng, 0.6)],
        IRID_THK_B: [randQuant(rng, 0.9), randQuant(rng, 0.9)],
        IRID_DNS: [randQuant(rng, 3.6), randQuant(rng, 3.6)],
        DRAGON: [
          pickWeighted(rng, [
            ['D', 35],
            ['d', 65],
          ]),
          'd',
        ],
        PEARL_PB: [
          pickWeighted(rng, [
            ['p', 50],
            ['P', 50],
          ]),
          pickWeighted(rng, [
            ['p', 50],
            ['P', 50],
          ]),
        ],
        BIOLUM: [
          pickWeighted(rng, [
            ['b', 58],
            ['B', 42],
          ]),
          pickWeighted(rng, [
            ['b', 58],
            ['B', 42],
          ]),
        ],
        CX41_PAT: [
          pickWeighted(rng, [
            ['L', 40],
            ['M', 35],
            ['S', 15],
            ['B', 10],
          ]),
          pickWeighted(rng, [
            ['L', 40],
            ['M', 35],
            ['S', 15],
            ['B', 10],
          ]),
        ],
        PAT_FREQ: [randQuant(rng, 2.9), randQuant(rng, 2.9)],
        PAT_ANIS: [randQuant(rng, 1.8), randQuant(rng, 1.8)],
        KOI_MARB: ['k', 'k'],
        COUNTER: [randQuant(rng, 1.6), randQuant(rng, 1.6)],
        BODY_LEN: [randQuant(rng, 2.8), randQuant(rng, 2.8)],
        BODY_DPH: [randQuant(rng, 2.0), randQuant(rng, 2.0)],
        BODY_WDT: [randQuant(rng, 1.3), randQuant(rng, 1.3)],
        HEAD_SNP: [
          pickWeighted(rng, [
            ['U', 50],
            ['T', 40],
            ['I', 10],
          ]),
          'T',
        ],
        SCALE_SZ: [randQuant(rng, 1.6), randQuant(rng, 1.6)],
        KCNJ15: [randQuant(rng, 3.5), randQuant(rng, 3.5)],
        CAUD_FRM: [
          pickWeighted(rng, [
            ['L', 40],
            ['H', 35],
            ['V', 20],
            ['F', 5],
          ]),
          pickWeighted(rng, [
            ['L', 40],
            ['H', 35],
            ['V', 20],
            ['F', 5],
          ]),
        ],
        ZIC_DT: [
          pickWeighted(rng, [
            ['dt', 35],
            ['Dt', 65],
          ]),
          pickWeighted(rng, [
            ['dt', 35],
            ['Dt', 65],
          ]),
        ],
        RD_CROWN: [
          pickWeighted(rng, [
            ['Rd', 55],
            ['rd', 45],
          ]),
          pickWeighted(rng, [
            ['Rd', 40],
            ['rd', 60],
          ]),
        ],
        KCNH8_DE: [
          pickWeighted(rng, [
            ['de', 40],
            ['De', 60],
          ]),
          'De',
        ],
        DORS_SL: [randQuant(rng, 3.2), randQuant(rng, 3.2)],
        EYE_IRIS: [randQuant(rng, 3.8), randQuant(rng, 3.8)],
        SWIM_MOD: [randQuant(rng, 1.6), randQuant(rng, 1.6)],
        SCHOOL_B: [randQuant(rng, 1.4), randQuant(rng, 1.4)],
      };
    },
  },
};

export function catchWildFish(biomeId = 'reef', seed = Date.now() & 0xffffffff) {
  const biome = WILD_BIOMES[biomeId] || WILD_BIOMES.reef;
  const rng = mulberry32(seed);
  const loci = biome.sample(rng);
  return createFish({
    loci,
    seed,
    generation: 0,
    parents: null,
    biome: biome.id,
    inbreedingF: 0,
  });
}

/**
 * Curated, visually breathtaking starter school showcasing the breadth of
 * optical shaders, Turing patterns, and 3D morphotypes right on frame 1!
 */
export function createStarterSchool() {
  return [
    // 1. Electric Turquoise Halfmoon Betta (carries Albino & Double-Tail!)
    createFish({
      id: 'S1',
      name: 'Calypso Veil',
      seed: 10101,
      biome: 'reef',
      loci: {
        MITFA: ['M', 'm_a'],
        MEL_DENS: [3, 3],
        XAN_CAR: [1, 1],
        ERY_RED: [0, 1],
        LEUC_OPQ: ['L', 'L'],
        IRID_THK_A: [1, 2],
        IRID_THK_B: [1, 2],
        IRID_DNS: [4, 4],
        DRAGON: ['D', 'd'],
        PEARL_PB: ['P', 'p'],
        BIOLUM: ['B', 'b'],
        CX41_PAT: ['S', 'M'],
        PAT_FREQ: [2, 3],
        PAT_ANIS: [1, 1],
        KOI_MARB: ['k', 'k'],
        COUNTER: [2, 2],
        BODY_LEN: [2, 3],
        BODY_DPH: [2, 2],
        BODY_WDT: [1, 2],
        HEAD_SNP: ['U', 'T'],
        SCALE_SZ: [2, 2],
        KCNJ15: [4, 4],
        CAUD_FRM: ['H', 'H'],
        ZIC_DT: ['Dt', 'dt'],
        RD_CROWN: ['Rd', 'rd'],
        KCNH8_DE: ['De', 'de'],
        DORS_SL: [3, 4],
        EYE_IRIS: [3, 4],
        SWIM_MOD: [1, 2],
        SCHOOL_B: [1, 2],
      },
    }),
    // 2. Crimson-Gold Koi Marble (plump, large mirror scales, calico blotches)
    createFish({
      id: 'S2',
      name: 'Solstice Koi',
      seed: 20202,
      biome: 'koi',
      loci: {
        MITFA: ['M', 'm_b'],
        MEL_DENS: [3, 2],
        XAN_CAR: [4, 4],
        ERY_RED: [4, 3],
        LEUC_OPQ: ['L', 'L'],
        IRID_THK_A: [3, 4],
        IRID_THK_B: [3, 3],
        IRID_DNS: [3, 3],
        DRAGON: ['D', 'D'],
        PEARL_PB: ['P', 'P'],
        BIOLUM: ['B', 'B'],
        CX41_PAT: ['L', 'L'],
        PAT_FREQ: [1, 2],
        PAT_ANIS: [2, 2],
        KOI_MARB: ['K', 'k'],
        COUNTER: [1, 1],
        BODY_LEN: [2, 2],
        BODY_DPH: [2, 3],
        BODY_WDT: [4, 3],
        HEAD_SNP: ['I', 'T'],
        SCALE_SZ: [4, 3],
        KCNJ15: [3, 3],
        CAUD_FRM: ['V', 'H'],
        ZIC_DT: ['Dt', 'dt'],
        RD_CROWN: ['rd', 'rd'],
        KCNH8_DE: ['De', 'De'],
        DORS_SL: [2, 3],
        EYE_IRIS: [3, 3],
        SWIM_MOD: [1, 2],
        SCHOOL_B: [2, 2],
      },
    }),
    // 3. Royal Discus / Angelfish (tall compressed disc, vertical bars, soaring sailfin)
    createFish({
      id: 'S3',
      name: 'Indigo Sail',
      seed: 30303,
      biome: 'blackwater',
      loci: {
        MITFA: ['M', 'M'],
        MEL_DENS: [3, 4],
        XAN_CAR: [2, 3],
        ERY_RED: [3, 2],
        LEUC_OPQ: ['L', 'l_g'],
        IRID_THK_A: [1, 1],
        IRID_THK_B: [2, 2],
        IRID_DNS: [4, 3],
        DRAGON: ['d', 'd'],
        PEARL_PB: ['p', 'p'],
        BIOLUM: ['B', 'B'],
        CX41_PAT: ['B', 'M'],
        PAT_FREQ: [2, 2],
        PAT_ANIS: [4, 3],
        KOI_MARB: ['k', 'k'],
        COUNTER: [2, 2],
        BODY_LEN: [1, 1],
        BODY_DPH: [4, 4],
        BODY_WDT: [0, 1],
        HEAD_SNP: ['T', 'T'],
        SCALE_SZ: [2, 2],
        KCNJ15: [4, 3],
        CAUD_FRM: ['L', 'L'],
        ZIC_DT: ['Dt', 'Dt'],
        RD_CROWN: ['rd', 'rd'],
        KCNH8_DE: ['De', 'de'],
        DORS_SL: [4, 4],
        EYE_IRIS: [4, 4],
        SWIM_MOD: [1, 1],
        SCHOOL_B: [2, 3],
      },
    }),
    // 4. Emerald Zebra Danio (classic horizontal Turing stripes, sleek swift swimmer)
    createFish({
      id: 'S4',
      name: 'Beryl Ripple',
      seed: 40404,
      biome: 'stream',
      loci: {
        MITFA: ['M', 'm_a'],
        MEL_DENS: [4, 3],
        XAN_CAR: [3, 3],
        ERY_RED: [1, 0],
        LEUC_OPQ: ['L', 'l_g'],
        IRID_THK_A: [2, 3],
        IRID_THK_B: [2, 3],
        IRID_DNS: [3, 4],
        DRAGON: ['d', 'd'],
        PEARL_PB: ['P', 'p'],
        BIOLUM: ['B', 'b'],
        CX41_PAT: ['S', 'S'],
        PAT_FREQ: [3, 3],
        PAT_ANIS: [0, 0],
        KOI_MARB: ['k', 'k'],
        COUNTER: [3, 3],
        BODY_LEN: [4, 3],
        BODY_DPH: [1, 1],
        BODY_WDT: [2, 2],
        HEAD_SNP: ['T', 'U'],
        SCALE_SZ: [1, 2],
        KCNJ15: [2, 2],
        CAUD_FRM: ['F', 'F'],
        ZIC_DT: ['Dt', 'Dt'],
        RD_CROWN: ['Rd', 'rd'],
        KCNH8_DE: ['De', 'De'],
        DORS_SL: [2, 2],
        EYE_IRIS: [3, 2],
        SWIM_MOD: [4, 3],
        SCHOOL_B: [4, 4],
      },
    }),
    // 5. Bioluminescent Abyssal Crowntail (glowing photophores, translucent fins, violet sheen)
    createFish({
      id: 'S5',
      name: 'Vesper Lumen',
      seed: 50505,
      biome: 'abyss',
      loci: {
        MITFA: ['M', 'm_a'],
        MEL_DENS: [4, 4],
        XAN_CAR: [1, 0],
        ERY_RED: [1, 2],
        LEUC_OPQ: ['l_g', 'l_g'],
        IRID_THK_A: [0, 1],
        IRID_THK_B: [0, 1],
        IRID_DNS: [4, 4],
        DRAGON: ['d', 'd'],
        PEARL_PB: ['p', 'p'],
        BIOLUM: ['b', 'b'],
        CX41_PAT: ['L', 'M'],
        PAT_FREQ: [3, 3],
        PAT_ANIS: [2, 2],
        KOI_MARB: ['k', 'k'],
        COUNTER: [1, 2],
        BODY_LEN: [3, 2],
        BODY_DPH: [2, 2],
        BODY_WDT: [1, 1],
        HEAD_SNP: ['U', 'T'],
        SCALE_SZ: [1, 2],
        KCNJ15: [4, 4],
        CAUD_FRM: ['L', 'H'],
        ZIC_DT: ['dt', 'dt'],
        RD_CROWN: ['Rd', 'Rd'],
        KCNH8_DE: ['de', 'de'],
        DORS_SL: [3, 4],
        EYE_IRIS: [4, 4],
        SWIM_MOD: [1, 2],
        SCHOOL_B: [1, 2],
      },
    }),
  ];
}

export { LOCI_BY_ID };
