import { CHROMOSOME_COUNT, LOCI, LOCI_BY_CHR, resolveDiscreteLocus } from './loci.js';
import { createFish, mulberry32 } from './genome.js';
import { computeInbreedingF } from './pedigree.js';

/**
 * Produce one haploid gamete from a diploid parent via authentic meiosis:
 * - Independent assortment across 6 chromosomes
 * - Chromosomal crossing-over (0..2 chiasmata per chromosome based on recombinationRate)
 * - Natural point mutations + optional Mutagen Chamber exposure
 */
export function produceGamete(
  parent,
  rng,
  { recombinationRate = 0.65, mutationRate = 0.004, mutagen = 0 } = {}
) {
  const gamete = {};
  const effectiveMut = Math.min(0.45, mutationRate + mutagen * 0.22);

  for (let chr = 0; chr < CHROMOSOME_COUNT; chr++) {
    const chrLoci = LOCI_BY_CHR[chr];
    let activeStrand = rng() < 0.5 ? 0 : 1;

    // Sample 0, 1, or 2 crossover points along [0, 1]
    const chiasmata = [];
    if (rng() < recombinationRate) chiasmata.push(rng());
    if (rng() < recombinationRate * 0.35) chiasmata.push(rng());
    chiasmata.sort((a, b) => a - b);

    let chIdx = 0;
    for (const locus of chrLoci) {
      while (chIdx < chiasmata.length && locus.pos > chiasmata[chIdx]) {
        activeStrand = 1 - activeStrand;
        chIdx++;
      }
      let allele = parent.loci[locus.id][activeStrand];

      // Point mutation / mutagenesis
      if (rng() < effectiveMut) {
        if (locus.type === 'quant') {
          const step = rng() < 0.5 ? -1 : 1;
          const jump = mutagen > 0.5 && rng() < 0.4 ? step * 2 : step;
          allele = Math.max(locus.min, Math.min(locus.max, allele + jump));
        } else {
          const others = locus.alleles.filter((a) => a !== allele);
          allele = others[Math.floor(rng() * others.length)];
        }
      }
      gamete[locus.id] = allele;
    }
  }
  return gamete;
}

/**
 * Breed a clutch of diploid offspring from Sire and Dam.
 */
export function breedClutch(
  sire,
  dam,
  {
    clutchSize = 8,
    seed = (sire.seed ^ (dam.seed * 2654435761)) >>> 0,
    recombinationRate = 0.65,
    mutationRate = 0.004,
    mutagen = 0,
    pedigreeRegistry = null,
    inbreedingPenaltyStart = 0.35,
  } = {}
) {
  const rng = mulberry32(seed || 1337);
  const childGen = Math.max(sire.generation || 0, dam.generation || 0) + 1;

  // Estimate inbreeding F for this pairing; high F reduces viable clutch size
  const estF = computeInbreedingF(sire, dam, pedigreeRegistry);
  let viableCount = clutchSize;
  if (estF > inbreedingPenaltyStart) {
    const excess = (estF - inbreedingPenaltyStart) / Math.max(0.1, 1 - inbreedingPenaltyStart);
    viableCount = Math.max(2, Math.round(clutchSize * (1 - excess * 0.45)));
  }

  const fry = [];
  for (let i = 0; i < viableCount; i++) {
    const gSire = produceGamete(sire, rng, { recombinationRate, mutationRate, mutagen });
    const gDam = produceGamete(dam, rng, { recombinationRate, mutationRate, mutagen });
    const loci = {};
    for (const locus of LOCI) {
      loci[locus.id] = [gSire[locus.id], gDam[locus.id]];
    }
    const childSeed = Math.floor(rng() * 0xffffffff) >>> 0;
    const child = createFish({
      loci,
      seed: childSeed,
      generation: childGen,
      parents: [sire.id, dam.id],
      biome: sire.biome,
      inbreedingF: estF,
    });
    fry.push(child);
  }

  return {
    fry,
    expectedInbreedingF: estF,
    viableCount,
  };
}

/**
 * Compute exact single-locus Mendelian Punnett probabilities for Sire x Dam
 * so the Hatchery UI can display clear breeding forecasts (scaled by difficulty).
 */
export function predictPairingTraits(sire, dam) {
  const highlights = [];
  const keyDiscrete = [
    'MITFA',
    'LEUC_OPQ',
    'DRAGON',
    'PEARL_PB',
    'BIOLUM',
    'CX41_PAT',
    'KOI_MARB',
    'CAUD_FRM',
    'ZIC_DT',
    'RD_CROWN',
    'KCNH8_DE',
  ];

  for (const id of keyDiscrete) {
    const locus = LOCI.find((l) => l.id === id);
    if (!locus) continue;
    const [s1, s2] = sire.loci[id];
    const [d1, d2] = dam.loci[id];
    const combos = [
      [s1, d1],
      [s1, d2],
      [s2, d1],
      [s2, d2],
    ];
    const outcomeCounts = {};
    for (const [a, b] of combos) {
      const res = resolveDiscreteLocus(locus, a, b);
      let label;
      if (locus.codominant) {
        label =
          res.mode === 'homozygous'
            ? locus.labels[res.primary]
            : `${locus.labels[res.primary].split(' ')[1] || res.primary}/${locus.labels[res.secondary].split(' ')[1] || res.secondary}`;
      } else if (locus.incomplete) {
        label =
          res.dosage === 1
            ? locus.labels[locus.alleles[0]]
            : res.dosage === 0.5
              ? `Partial ${locus.labels[locus.alleles[0]]}`
              : locus.labels[locus.alleles[1]];
      } else {
        label = locus.labels[res.expressed] || res.expressed;
      }
      outcomeCounts[label] = (outcomeCounts[label] || 0) + 0.25;
    }

    // Highlight interesting / non-default or polymorphic outcomes
    const entries = Object.entries(outcomeCounts).sort((a, b) => b[1] - a[1]);
    const isWildOnly =
      entries.length === 1 &&
      entries[0][0] === locus.labels[locus.alleles[0]] &&
      id !== 'CX41_PAT' &&
      id !== 'CAUD_FRM';
    if (!isWildOnly) {
      highlights.push({
        locusId: id,
        name: locus.name,
        outcomes: entries.map(([label, prob]) => ({ label, prob })),
      });
    }
  }

  return highlights;
}
