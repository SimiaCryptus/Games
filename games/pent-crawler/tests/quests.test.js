import test from 'node:test';
import assert from 'node:assert/strict';

import { ORIGIN_COORD } from '../src/math/pentCoord.js';
import { neighborsOf, neighborOf, minWalkDistance } from '../src/math/pentGraph.js';
import { generatePentLayout } from '../src/world/pentGenerator.js';
import { WorldStore } from '../src/world/worldStore.js';
import { maybeRollQuestGiver, questDirectionEdge } from '../src/gameplay/quests.js';

test('quest giver rolls at ~20% on non-Home tiles and 0% on Home', () => {
  const home = generatePentLayout(ORIGIN_COORD, 'q-seed');
  assert.equal(maybeRollQuestGiver(home, 'q-seed', new Set()), null);

  // Sample 380 tiles at depth 1..5
  const visited = new Map([[ORIGIN_COORD.id, ORIGIN_COORD]]);
  const queue = [ORIGIN_COORD];
  let head = 0;
  while (head < queue.length && visited.size < 380) {
    const cur = queue[head++];
    for (const nb of neighborsOf(cur)) {
      if (!visited.has(nb.id)) {
        visited.set(nb.id, nb);
        queue.push(nb);
      }
    }
  }

  let total = 0;
  let hits = 0;
  const seenTypes = new Set();
  for (const coord of visited.values()) {
    if (coord.id === ORIGIN_COORD.id) continue;
    total++;
    const layout = generatePentLayout(coord, 'q-seed');
    const q = maybeRollQuestGiver(layout, 'q-seed', new Set([ORIGIN_COORD.id, coord.id]));
    if (q) {
      hits++;
      seenTypes.add(q.type);
      assert.ok(q.npcName && q.title && q.dialog.intro && q.dialog.complete);
      assert.ok(q.rewardXp > 0 && q.rewardItem && q.rewardItem.slot);
      assert.ok(q.targetTileId);
    }
  }

  const rate = hits / total;
  assert.ok(rate > 0.13 && rate < 0.27, `Expected ~20% rate, got ${(rate * 100).toFixed(1)}%`);
  assert.ok(seenTypes.has('artifact') && seenTypes.has('escort') && seenTypes.has('cull'));
});

test('quest givers persist across serialize/hydrate and guide toward Origin', () => {
  const store = new WorldStore('persist-q');
  const c1 = neighborOf(ORIGIN_COORD, 0);
  const c2 = neighborOf(c1, 2);
  const layout = generatePentLayout(c2, 'persist-q');

  let rollCount = 0;
  const st1 = store.ensurePentState(layout, (l, visited) => {
    rollCount++;
    return maybeRollQuestGiver(l, 'persist-q', visited, true);
  });
  // Second ensurePentState must NOT re-roll
  store.ensurePentState(layout, () => {
    rollCount++;
    return null;
  });
  assert.equal(rollCount, 1);
  assert.ok(st1.questGiverId);

  const q = store.getQuestAtTile(c2.id);
  assert.ok(q);
  store.updateQuest(q.id, { status: 'active' });
  assert.equal(store.getActiveQuests().length, 1);

  // Serialize & hydrate
  const raw = JSON.parse(JSON.stringify(store.serialize()));
  const store2 = new WorldStore('persist-q');
  store2.hydrate(raw);
  const restored = store2.getQuestAtTile(c2.id);
  assert.equal(restored.id, q.id);
  assert.equal(restored.status, 'active');

  // Verify questDirectionEdge strictly reduces minWalkDistance when heading to Origin
  const edgeK = questDirectionEdge(c2, ORIGIN_COORD.id);
  assert.ok(edgeK >= 0 && edgeK < 5);
  assert.equal(minWalkDistance(neighborOf(c2, edgeK)), minWalkDistance(c2) - 1);
});
