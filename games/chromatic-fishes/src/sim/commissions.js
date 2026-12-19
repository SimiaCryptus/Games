import { evaluatePhenotype } from '../genetics/phenotype.js';

/**
 * Progressive Ichthyology Commissions (Breeding Goals) for Expedition & Challenge modes.
 * Completing commissions unlocks new Wild Pond ecological biomes and celebrates
 * mastery of Mendelian inheritance, epistasis, and Turing pattern selection.
 */
export const COMMISSIONS = [
  {
    id: 'c1-albino-veil',
    title: 'Ivory Silk: Recessive Albinism',
    patron: 'Dr. M. Vance · Freshwater Genetics Lab',
    reward: 'Unlocks Koi Mountain Spring Pond',
    parGenerations: 2,
    brief: 'Breed any Albino fish (m_a/m_a) by pairing two heterozygous carriers or outcrossing.',
    hint: 'Both Calypso Veil and Beryl Ripple quietly carry a hidden Albino (m_a) allele!',
    check(fish, pheno) {
      return {
        matched: pheno.pigment.isAlbino,
        progress: pheno.pigment.isAlbino ? 1 : fish.loci.MITFA.includes('m_a') ? 0.5 : 0,
        criteria: [{ label: 'Albino (m_a/m_a)', ok: pheno.pigment.isAlbino }],
      };
    },
  },
  {
    id: 'c2-double-halfmoon',
    title: 'Twin Crescent: Double-Tail Elegance',
    patron: 'Kyoto Ornamental Society',
    reward: 'Unlocks Amazonian Blackwater Pond',
    parGenerations: 3,
    brief: 'Breed a Double-Tail (dt/dt) specimen with strong fin elongation (≥ 1.15×).',
    hint: 'Calypso Veil and Solstice Koi both carry hidden Double-Tail (dt) alleles.',
    check(fish, pheno, tol = 0.12) {
      const dt = pheno.fins.isDoubleTail;
      const longFin = pheno.fins.elongation >= 1.15 - tol * 0.5;
      return {
        matched: dt && longFin,
        progress: (dt ? 0.6 : 0) + (longFin ? 0.4 : 0),
        criteria: [
          { label: 'Double-Tail (dt/dt)', ok: dt },
          { label: 'Flowing Fins', ok: longFin },
        ],
      };
    },
  },
  {
    id: 'c3-crowntail-turquoise',
    title: 'Electric Crown: Thin-Film & Web Regression',
    patron: 'Coral Reef Conservatory',
    reward: 'Unlocks Abyssal Trench Pond',
    parGenerations: 3,
    brief: 'Breed a full Crowntail (Rd/Rd) with vibrant iridescence (coverage ≥ 65%).',
    hint: 'Pair two Combtail (Rd/rd) fish—or breed with Vesper Lumen—to concentrate Rd/Rd!',
    check(fish, pheno, tol = 0.12) {
      const crown = pheno.fins.crowntail >= 0.9;
      const irid = pheno.iridescence.coverage >= 0.65 - tol;
      return {
        matched: crown && irid,
        progress: (crown ? 0.6 : pheno.fins.crowntail >= 0.4 ? 0.3 : 0) + (irid ? 0.4 : 0),
        criteria: [
          { label: 'Full Crowntail (Rd/Rd)', ok: crown },
          { label: 'High Iridescence', ok: irid },
        ],
      };
    },
  },
  {
    id: 'c4-koi-dragon',
    title: 'Imperial Dragon: Calico Metallic Armor',
    patron: 'Imperial Koi Guild',
    reward: 'Master Breeder Crest',
    parGenerations: 4,
    brief:
      'Breed a Koi Marble (K/_) fish with full Dragon Scale armor (D/D) and crimson/gold pigment.',
    hint: 'Catch wild fish in Koi Mountain Spring and line-breed for homozygous Dragon (D/D).',
    check(fish, pheno, tol = 0.12) {
      const koi = pheno.pattern.isKoiMarble;
      const dragon = pheno.iridescence.dragonScale >= 0.9;
      const warm =
        pheno.pigment.xanthophore >= 0.55 - tol || pheno.pigment.erythrophore >= 0.5 - tol;
      return {
        matched: koi && dragon && warm,
        progress: (koi ? 0.35 : 0) + (dragon ? 0.4 : 0) + (warm ? 0.25 : 0),
        criteria: [
          { label: 'Koi Marble (K/_)', ok: koi },
          { label: 'Full Dragon Armor (D/D)', ok: dragon },
          { label: 'Warm Gold/Crimson', ok: warm },
        ],
      };
    },
  },
  {
    id: 'c5-abyssal-ghost',
    title: 'Phantom Lantern: Bioluminescent Glass Discus',
    patron: 'Deep-Sea Optical Institute',
    reward: 'Grand Ichthyologist Distinction',
    parGenerations: 5,
    brief:
      'Breed a Bioluminescent (b/b) Glass Ghost (l_g/l_g) fish with tall discoid body or Dumbo fins.',
    hint: 'Combine Abyssal Trench & Amazonian Blackwater lineages while outcrossing to keep inbreeding low.',
    check(fish, pheno, tol = 0.12) {
      const bio = pheno.iridescence.isBioluminescent;
      const glass = pheno.pigment.isGlass;
      const form = pheno.morphology.bodyDepth >= 0.5 - tol || pheno.fins.isDumbo;
      return {
        matched: bio && glass && form,
        progress: (bio ? 0.4 : 0) + (glass ? 0.35 : 0) + (form ? 0.25 : 0),
        criteria: [
          { label: 'Bioluminescent (b/b)', ok: bio },
          { label: 'Glass Ghost (l_g/l_g)', ok: glass },
          { label: 'Discoid or Dumbo Ear', ok: form },
        ],
      };
    },
  },
];

export function evaluateCommission(commission, fish, tolerance = 0.12) {
  const pheno = evaluatePhenotype(fish);
  return commission.check(fish, pheno, tolerance);
}
