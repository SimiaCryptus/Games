import test from 'node:test';
import assert from 'node:assert/strict';

import { ORIGIN_COORD } from '../src/math/pentCoord.js';
import { neighborOf, neighborsOf } from '../src/math/pentGraph.js';
import {
  BIOME_IDS,
  BIOMES,
  resolveBiomeForTile,
  resolveBiomeParams,
  getBiomeStyle,
  tintHexColor,
} from '../src/world/biomes.js';
import { generatePentLayout } from '../src/world/pentGenerator.js';
import { WorldStore } from '../src/world/worldStore.js';

test('all 4 biomes provide complete Day and Night styles and cities always resolve to city', () => {
  assert.deepEqual(BIOME_IDS, ['city', 'forest', 'plains', 'snow']);
  for (const id of BIOME_IDS) {
    const day = getBiomeStyle(id, 0);
    const night = getBiomeStyle(id, 1);
    assert.ok(BIOMES[id].label && BIOMES[id].icon);
    assert.ok(day.floorBase && day.wallBase && day.pillarBase);
    assert.ok(night.floorBase && night.wallBase && night.pillarBase);
  }
  assert.equal(resolveBiomeForTile(ORIGIN_COORD, 'b-seed', new Map(), true), 'city');
});

test('first-reveal biome resolution is heavily weighted by adjacent resolved tiles', () => {
  const target = neighborOf(neighborOf(ORIGIN_COORD, 0), 2);
  const nbs = neighborsOf(target);

  // Place 2 resolved 'snow' neighbors adjacent to target
  const snowMap = new Map([
    [nbs[0].id, { id: nbs[0].id, biome: 'snow' }],
    [nbs[1].id, { id: nbs[1].id, biome: 'snow' }],
  ]);
  let snowHits = 0;
  for (let i = 0; i < 200; i++) {
    if (resolveBiomeForTile(target, `seed-${i}`, snowMap, false) === 'snow') snowHits++;
  }
  assert.ok(snowHits / 200 > 0.7, `Expected heavy snow clustering (>70%), got ${(snowHits / 2).toFixed(1)}%`);

  // Place 2 resolved 'forest' neighbors adjacent to target
  const forestMap = new Map([
    [nbs[0].id, { id: nbs[0].id, biome: 'forest' }],
    [nbs[1].id, { id: nbs[1].id, biome: 'forest' }],
  ]);
  let forestHits = 0;
  for (let i = 0; i < 200; i++) {
    if (resolveBiomeForTile(target, `seed-${i}`, forestMap, false) === 'forest') forestHits++;
  }
  assert.ok(forestHits / 200 > 0.7, `Expected heavy forest clustering (>70%), got ${(forestHits / 2).toFixed(1)}%`);
});

test('resolved tile biome and biomeParams lock permanently in WorldStore across serialize/hydrate', () => {
  const store = new WorldStore('biome-persist');
  const c1 = neighborOf(ORIGIN_COORD, 1);
  const resolved = store.getBiomeForTile(c1);
  const resolvedParams = store.getBiomeParamsForTile(c1, resolved);
  assert.ok(BIOME_IDS.includes(resolved));
  assert.ok(typeof resolvedParams.hueShift === 'number' && typeof resolvedParams.density === 'number');

  const layout = generatePentLayout(c1, 'biome-persist', null, resolved, resolvedParams);
  assert.ok(Array.isArray(layout.decorProps));
  const st = store.ensurePentState(layout);
  assert.equal(st.biome, resolved);
  assert.deepEqual(st.biomeParams, resolvedParams);

  const raw = JSON.parse(JSON.stringify(store.serialize()));
  const store2 = new WorldStore('biome-persist');
  store2.hydrate(raw);
  assert.equal(store2.getPentState(c1.id).biome, resolved);
  assert.deepEqual(store2.getPentState(c1.id).biomeParams, resolvedParams);
  assert.deepEqual(store2.getBiomeParamsForTile(c1), resolvedParams);
});

test('parametric biome details stay visually correlated along adjacent resolved tiles', () => {
  const target = neighborOf(neighborOf(ORIGIN_COORD, 2), 4);
  const nbs = neighborsOf(target);

  // Neighboring forest tiles with high autumn hueShift (0.9) and tall canopyHeight (1.4)
  const autumnNeighbors = new Map([
    [
      nbs[0].id,
      {
        id: nbs[0].id,
        biome: 'forest',
        biomeParams: { hueShift: 0.9, canopyHeight: 1.4, density: 0.9, elevation: 0.85, driftAngle: 1.5, bannerColor: 0x0f766e, flowerColor: 0xf472b6 },
      },
    ],
    [
      nbs[1].id,
      {
        id: nbs[1].id,
        biome: 'forest',
        biomeParams: { hueShift: 0.85, canopyHeight: 1.35, density: 0.85, elevation: 0.8, driftAngle: 1.4, bannerColor: 0x0f766e, flowerColor: 0xf472b6 },
      },
    ],
  ]);

  let hueSum = 0;
  let canopySum = 0;
  for (let i = 0; i < 100; i++) {
    const p = resolveBiomeParams(target, 'forest', `corr-seed-${i}`, autumnNeighbors);
    assert.ok(p.hueShift >= -1 && p.hueShift <= 1);
    assert.ok(p.canopyHeight >= 0.72 && p.canopyHeight <= 1.45);
    hueSum += p.hueShift;
    canopySum += p.canopyHeight;
  }
  // Mean hueShift should track near the neighbors (~0.85), far above unbiased 0.0
  assert.ok(hueSum / 100 > 0.65, `Expected correlated hueShift > 0.65, got ${(hueSum / 100).toFixed(2)}`);
  assert.ok(canopySum / 100 > 1.2, `Expected correlated canopyHeight > 1.2, got ${(canopySum / 100).toFixed(2)}`);

  // tintHexColor produces valid 6-digit hex strings
  assert.match(tintHexColor('#2f4f32', 'forest', 0.8), /^#[0-9a-f]{6}$/);
});
