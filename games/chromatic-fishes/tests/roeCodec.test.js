import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createStarterSchool } from '../src/genetics/genome.js';
import {
  encodeRoeCode,
  decodeRoeCode,
  exportRoeJson,
  importRoeJson,
} from '../src/genetics/roeCodec.js';

describe('.roe Genome Codec', () => {
  it('round-trips every starter fish losslessly through compact base64url .roe codes', () => {
    for (const fish of createStarterSchool()) {
      const code = encodeRoeCode(fish);
      assert.ok(code.length >= 40 && code.length <= 70);
      const decoded = decodeRoeCode(code, { name: fish.name, biome: fish.biome });
      assert.ok(decoded);
      assert.equal(decoded.seed, fish.seed);
      assert.equal(decoded.generation, fish.generation);
      assert.deepEqual(decoded.loci, fish.loci);
    }
  });

  it('round-trips through .roe.json and rejects malformed inputs safely', () => {
    const fish = createStarterSchool()[2];
    const json = exportRoeJson(fish);
    const restored = importRoeJson(json);
    assert.ok(restored);
    assert.equal(restored.name, fish.name);
    assert.deepEqual(restored.loci, fish.loci);

    assert.equal(decodeRoeCode('invalid!!'), null);
    assert.equal(importRoeJson('{bad json'), null);
  });
});
