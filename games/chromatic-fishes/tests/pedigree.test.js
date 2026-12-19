import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createStarterSchool, catchWildFish } from '../src/genetics/genome.js';
import { breedClutch } from '../src/genetics/meiosis.js';
import { PedigreeRegistry, computeInbreedingF } from '../src/genetics/pedigree.js';

describe('Pedigree & Inbreeding Coefficient (F)', () => {
  it('yields F = 0 for unrelated wild founders and F = 0.25 for full-sibling mating', () => {
    const [s1, s2] = createStarterSchool();
    const reg = new PedigreeRegistry([s1, s2]);

    const fUnrelated = computeInbreedingF(s1, s2, reg);
    assert.equal(fUnrelated, 0);

    const { fry } = breedClutch(s1, s2, { clutchSize: 4, seed: 777, pedigreeRegistry: reg });
    for (const child of fry) reg.register(child);

    const fSiblings = computeInbreedingF(fry[0], fry[1], reg);
    assert.ok(
      Math.abs(fSiblings - 0.25) < 0.02,
      `Expected ~0.25 for full siblings, got ${fSiblings}`
    );
  });

  it('recovers F = 0 when outcrossing an inbred line with a fresh wild Pond fish', () => {
    const [s1, s2] = createStarterSchool();
    const reg = new PedigreeRegistry([s1, s2]);
    const f1 = breedClutch(s1, s2, { clutchSize: 4, seed: 888, pedigreeRegistry: reg }).fry;
    f1.forEach((f) => reg.register(f));
    const f2 = breedClutch(f1[0], f1[1], { clutchSize: 4, seed: 889, pedigreeRegistry: reg }).fry;
    f2.forEach((f) => reg.register(f));

    assert.ok(f2[0].inbreedingF >= 0.24);

    const wild = catchWildFish('abyss', 123456);
    reg.register(wild);
    const outcrossF = computeInbreedingF(f2[0], wild, reg);
    assert.equal(outcrossF, 0);
  });
});
