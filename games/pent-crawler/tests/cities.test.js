import test from 'node:test';
import assert from 'node:assert/strict';

import { ORIGIN_COORD, parseCoordId } from '../src/math/pentCoord.js';
import { isOriginShrine } from '../src/math/overlap.js';
import { generateInitialCities } from '../src/world/cities.js';
import { generatePentLayout } from '../src/world/pentGenerator.js';
import { WorldStore } from '../src/world/worldStore.js';
import { createCityQuest } from '../src/gameplay/quests.js';

test('Origin is a City Tile and random frontier cities spawn N tiles into the unknown', () => {
  const cities = generateInitialCities('city-seed-1', 5);
  assert.equal(cities.length, 6); // Origin + 5 frontier cities
  assert.equal(cities[0].tileId, ORIGIN_COORD.id);
  assert.equal(cities[0].isOrigin, true);
  assert.equal(cities[0].discovered, true);

  const ids = new Set();
  for (const c of cities) {
    assert.ok(!ids.has(c.tileId), `Duplicate city tileId ${c.tileId}`);
    ids.add(c.tileId);
    const coord = parseCoordId(c.tileId);
    assert.equal(isOriginShrine(coord), false, 'City should not overlap an Origin Shrine');
    if (!c.isOrigin) {
      assert.equal(c.discovered, false);
      assert.ok(c.depth >= 2, `Frontier city ${c.name} should be placed into the unknown (d=${c.depth})`);
    }
    const layout = generatePentLayout(coord, 'city-seed-1', c);
    assert.equal(layout.isCity, true);
    assert.equal(layout.enemySpawns.length, 0, 'City tiles must be safe havens with 0 enemies');
  }
});

test('Origin and frontier cities provide city-to-city quests and persist in WorldStore', () => {
  const store = new WorldStore('city-quest-seed');
  const allCities = store.getAllCities();
  assert.ok(allCities.length >= 6);
  assert.equal(store.isCityTile(ORIGIN_COORD.id), true);

  const originInfo = store.getCity(ORIGIN_COORD.id);
  const originLayout = generatePentLayout(ORIGIN_COORD, 'city-quest-seed', originInfo);
  const originQuest = createCityQuest(
    originLayout,
    originInfo,
    allCities,
    'city-quest-seed',
    new Set([ORIGIN_COORD.id])
  );

  assert.equal(originQuest.type, 'deliver');
  assert.ok(store.isCityTile(originQuest.targetTileId));
  assert.notEqual(originQuest.targetTileId, ORIGIN_COORD.id);
  assert.ok(originQuest.rewardXp > 0 && originQuest.rewardItem);

  // Mark a frontier city discovered and verify serialize/hydrate preserves cities
  const destId = originQuest.targetTileId;
  assert.equal(store.markCityDiscovered(destId), true);
  const raw = JSON.parse(JSON.stringify(store.serialize()));
  const store2 = new WorldStore('city-quest-seed');
  store2.hydrate(raw);
  assert.equal(store2.getCity(destId).discovered, true);
  assert.equal(store2.getAllCities().length, allCities.length);
});
