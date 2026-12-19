import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LOCI, LOCI_BY_ID, resolveDiscreteLocus } from '../src/genetics/loci.js';
import {
  createFish,
  createStarterSchool,
  catchWildFish,
  getHiddenCarriers,
} from '../src/genetics/genome.js';
import { breedClutch, predictPairingTraits } from '../src/genetics/meiosis.js';
import { evaluatePhenotype } from '../src/genetics/phenotype.js';

describe('Diploid Genetics & Meiosis', () => {
  it('defines 6 chromosomes and 30 biological loci', () => {
    assert.equal(LOCI.length, 30);
    const chrs = new Set(LOCI.map((l) => l.chr));
    assert.equal(chrs.size, 6);
  });

  it('enforces Mendelian 3:1 segregation for heterozygous MITFA (M/m_a x M/m_a)', () => {
    const sire = createFish({ seed: 101, loci: { MITFA: ['M', 'm_a'] } });
    const dam = createFish({ seed: 202, loci: { MITFA: ['M', 'm_a'] } });
    const { fry } = breedClutch(sire, dam, {
      clutchSize: 400,
      seed: 4242,
      mutationRate: 0,
      inbreedingPenaltyStart: 1.0,
    });

    let albinoCount = 0;
    for (const f of fry) {
      const pheno = evaluatePhenotype(f);
      if (pheno.pigment.isAlbino) {
        albinoCount++;
        // Epistasis check: albino must completely suppress melanin density
        assert.equal(pheno.pigment.melaninDensity, 0);
      }
    }
    const ratio = albinoCount / fry.length;
    assert.ok(ratio > 0.18 && ratio < 0.32, `Expected ~0.25 albino ratio, got ${ratio.toFixed(3)}`);
  });

  it('handles codominance at CX41_PAT and incomplete dominance at RD_CROWN', () => {
    const hybrid = resolveDiscreteLocus(LOCI_BY_ID.CX41_PAT, 'S', 'L');
    assert.equal(hybrid.mode, 'codominant');
    assert.equal(hybrid.primary, 'S');
    assert.equal(hybrid.secondary, 'L');

    const comb = resolveDiscreteLocus(LOCI_BY_ID.RD_CROWN, 'Rd', 'rd');
    assert.equal(comb.dosage, 0.5);
    const crown = resolveDiscreteLocus(LOCI_BY_ID.RD_CROWN, 'Rd', 'Rd');
    assert.equal(crown.dosage, 1.0);
  });

  it('identifies hidden recessive carriers accurately', () => {
    const starter = createStarterSchool();
    const calypso = starter[0]; // carries m_a, dt, de, p, b
    const carriers = getHiddenCarriers(calypso).map((c) => c.locusId);
    assert.ok(carriers.includes('MITFA'));
    assert.ok(carriers.includes('ZIC_DT'));
    assert.ok(carriers.includes('KCNH8_DE'));
  });

  it('produces valid phenotypes across all 5 wild biomes', () => {
    for (const biome of ['reef', 'stream', 'koi', 'blackwater', 'abyss']) {
      const fish = catchWildFish(biome, 999);
      const pheno = evaluatePhenotype(fish);
      assert.ok(pheno.morphology.bodyLength >= 0.65 && pheno.morphology.bodyLength <= 1.6);
      assert.ok(
        pheno.iridescence.filmThicknessNm >= 100 && pheno.iridescence.filmThicknessNm <= 350
      );
      assert.ok(pheno.summary.length > 5);
    }
  });

  it('computes exact Punnett forecasts for pairings', () => {
    const [sire, dam] = createStarterSchool();
    const forecasts = predictPairingTraits(sire, dam);
    assert.ok(forecasts.length > 0);
    for (const item of forecasts) {
      const sum = item.outcomes.reduce((acc, o) => acc + o.prob, 0);
      assert.ok(Math.abs(sum - 1) < 1e-6);
    }
  });
});
