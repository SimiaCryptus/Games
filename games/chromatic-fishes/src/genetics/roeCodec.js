import { LOCI } from './loci.js';
import { createFish } from './genome.js';

/**
 * Portable .roe genome codec honoring El-Fish (1993).
 * Supports both human-readable .roe.json files and compact base64url strings
 * for ?roe= URL sharing.
 */

const ROE_VERSION = 1;

function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  if (typeof atob === 'function') {
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

/**
 * Pack diploid genome into a compact binary buffer:
 * - byte 0: version
 * - bytes 1..4: uint32 seed
 * - byte 5: generation (0..255)
 * - byte 6: inbreedingF quantized (0..255)
 * - bytes 7..(7 + LOCI.length - 1): packed nibbles [a1Idx << 4 | a2Idx]
 */
export function encodeRoeCode(fish) {
  const bytes = new Uint8Array(7 + LOCI.length);
  bytes[0] = ROE_VERSION;
  const seed = fish.seed >>> 0;
  bytes[1] = (seed >>> 24) & 0xff;
  bytes[2] = (seed >>> 16) & 0xff;
  bytes[3] = (seed >>> 8) & 0xff;
  bytes[4] = seed & 0xff;
  bytes[5] = Math.max(0, Math.min(255, fish.generation || 0));
  bytes[6] = Math.max(0, Math.min(255, Math.round((fish.inbreedingF || 0) * 255)));

  for (let i = 0; i < LOCI.length; i++) {
    const locus = LOCI[i];
    const [a1, a2] = fish.loci[locus.id];
    let i1 = 0;
    let i2 = 0;
    if (locus.type === 'quant') {
      i1 = Math.max(0, Math.min(15, Number(a1) || 0));
      i2 = Math.max(0, Math.min(15, Number(a2) || 0));
    } else {
      i1 = Math.max(0, locus.alleles.indexOf(a1));
      i2 = Math.max(0, locus.alleles.indexOf(a2));
    }
    bytes[7 + i] = ((i1 & 0x0f) << 4) | (i2 & 0x0f);
  }
  return toBase64Url(bytes);
}

/**
 * Decode a compact base64url .roe string back into a Fish object.
 * Returns null if invalid or corrupted.
 */
export function decodeRoeCode(code, { name, biome = 'reef' } = {}) {
  if (typeof code !== 'string' || code.length < 12) return null;
  try {
    const bytes = fromBase64Url(code.trim());
    if (bytes.length < 7 + LOCI.length || bytes[0] !== ROE_VERSION) return null;
    const seed = ((bytes[1] << 24) | (bytes[2] << 16) | (bytes[3] << 8) | bytes[4]) >>> 0;
    const generation = bytes[5];
    const inbreedingF = bytes[6] / 255;

    const loci = {};
    for (let i = 0; i < LOCI.length; i++) {
      const locus = LOCI[i];
      const packed = bytes[7 + i];
      const i1 = (packed >>> 4) & 0x0f;
      const i2 = packed & 0x0f;
      if (locus.type === 'quant') {
        loci[locus.id] = [
          Math.max(locus.min, Math.min(locus.max, i1)),
          Math.max(locus.min, Math.min(locus.max, i2)),
        ];
      } else {
        loci[locus.id] = [
          locus.alleles[i1] ?? locus.alleles[0],
          locus.alleles[i2] ?? locus.alleles[0],
        ];
      }
    }

    return createFish({
      name,
      seed,
      generation,
      inbreedingF,
      biome,
      loci,
    });
  } catch {
    return null;
  }
}

export function exportRoeJson(fish) {
  return JSON.stringify(
    {
      format: 'chromatic-fishes.roe',
      version: ROE_VERSION,
      name: fish.name,
      biome: fish.biome,
      generation: fish.generation,
      inbreedingF: Number((fish.inbreedingF || 0).toFixed(4)),
      seed: fish.seed,
      roeCode: encodeRoeCode(fish),
      loci: fish.loci,
    },
    null,
    2
  );
}

export function importRoeJson(jsonText) {
  try {
    const parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.loci && typeof parsed.loci === 'object') {
      return createFish({
        name: typeof parsed.name === 'string' ? parsed.name.slice(0, 40) : undefined,
        biome: typeof parsed.biome === 'string' ? parsed.biome : 'reef',
        generation: Number(parsed.generation) || 0,
        inbreedingF: Number(parsed.inbreedingF) || 0,
        seed: Number(parsed.seed) >>> 0,
        loci: parsed.loci,
      });
    }
    if (typeof parsed.roeCode === 'string') {
      return decodeRoeCode(parsed.roeCode, { name: parsed.name, biome: parsed.biome });
    }
    return null;
  } catch {
    return null;
  }
}
