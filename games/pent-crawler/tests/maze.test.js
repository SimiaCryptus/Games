import test from 'node:test';
import assert from 'node:assert/strict';

import { ORIGIN_COORD, parseCoordId } from '../src/math/pentCoord.js';
import { neighborOf, minWalkDistance } from '../src/math/pentGraph.js';
import {
  MAZE_SIZE_PRESETS,
  MAZE_ALGORITHMS,
  generateMaze,
  getOpenEdges,
  isEdgeOpen,
  isBoundaryEdge,
  mazeShortestNextEdge,
  serializeMaze,
  hydrateMaze,
} from '../src/world/mazeGenerator.js';

function verifyMazeInvariants(maze, expectTree = false) {
  assert.ok(maze.tiles.has(ORIGIN_COORD.id), 'Origin must be in maze');
  assert.ok(maze.tiles.has(maze.exitTileId), 'Exit must be in maze');
  assert.notEqual(maze.exitTileId, ORIGIN_COORD.id, 'Exit must not be Origin');
  assert.equal(maze.totalRooms, maze.tiles.size);

  let undirectedOpenEdges = 0;

  for (const [id, rec] of maze.tiles.entries()) {
    const coord = parseCoordId(id);
    for (let k = 0; k < 5; k++) {
      const nb = neighborOf(coord, k);
      const nbInMaze = maze.tiles.has(nb.id);
      const open = Boolean(rec.openEdgesMask & (1 << k));
      const bound = Boolean(rec.boundaryMask & (1 << k));

      // Boundary invariant: boundary flag matches outside-domain status, never open
      assert.equal(bound, !nbInMaze, `boundaryMask mismatch at ${id} edge ${k}`);
      if (!nbInMaze) {
        assert.equal(open, false, `outer boundary edge ${k} of ${id} must be closed`);
      } else {
        // Symmetry invariant
        const nbRec = maze.tiles.get(nb.id);
        const nbOpen = Boolean(nbRec.openEdgesMask & (1 << k));
        assert.equal(open, nbOpen, `asymmetric edge ${k} between ${id} and ${nb.id}`);
        if (open && id < nb.id) undirectedOpenEdges++;
      }
    }
  }

  if (expectTree) {
    assert.equal(
      undirectedOpenEdges,
      maze.tiles.size - 1,
      'Perfect maze (loopChance=0) must be a spanning tree with |E| = |V| - 1'
    );
  }

  // Connectivity & BFS distance verification
  const dist = new Map([[ORIGIN_COORD.id, 0]]);
  const queue = [ORIGIN_COORD.id];
  for (let i = 0; i < queue.length; i++) {
    const curId = queue[i];
    const coord = parseCoordId(curId);
    const mask = maze.tiles.get(curId).openEdgesMask;
    for (let k = 0; k < 5; k++) {
      if (!(mask & (1 << k))) continue;
      const nbId = neighborOf(coord, k).id;
      assert.ok(maze.tiles.has(nbId), 'Open edge must stay inside domain');
      if (!dist.has(nbId)) {
        dist.set(nbId, dist.get(curId) + 1);
        queue.push(nbId);
      }
    }
  }

  assert.equal(dist.size, maze.tiles.size, 'All maze tiles must be reachable from Origin');
  for (const [id, rec] of maze.tiles.entries()) {
    assert.equal(rec.mazeDist, dist.get(id), `mazeDist mismatch at ${id}`);
  }
  assert.equal(maze.shortestPathLength, dist.get(maze.exitTileId));
}

test('all maze algorithms satisfy symmetry, boundedness, connectivity, and tree invariants', () => {
  for (const algo of MAZE_ALGORITHMS) {
    const maze = generateMaze('test-seed-1', {
      mazeSize: 'small',
      mazeAlgorithm: algo,
      mazeLoopChance: 0,
      mazeFullShell: false,
      mazeGoalType: 'exit',
    });
    assert.equal(maze.totalRooms, MAZE_SIZE_PRESETS.small.targetRooms);
    verifyMazeInvariants(maze, true);
  }
});

test('full shell small maze equals exact |B_G(3)| = 76 tiles and braided mazes add loops', () => {
  const full = generateMaze('shell-seed', {
    mazeSize: 'small',
    mazeAlgorithm: 'backtracker',
    mazeLoopChance: 0,
    mazeFullShell: true,
  });
  assert.equal(full.totalRooms, 76);
  for (const id of full.tiles.keys()) {
    assert.ok(minWalkDistance(parseCoordId(id)) <= 3);
  }
  verifyMazeInvariants(full, true);

  const braided = generateMaze('shell-seed', {
    mazeSize: 'small',
    mazeAlgorithm: 'backtracker',
    mazeLoopChance: 0.25,
    mazeFullShell: true,
  });
  verifyMazeInvariants(braided, false);
  // Count edges in braided maze > |V| - 1
  let edges = 0;
  for (const [id, rec] of braided.tiles.entries()) {
    const coord = parseCoordId(id);
    for (let k = 0; k < 5; k++) {
      if (rec.openEdgesMask & (1 << k)) {
        const nbId = neighborOf(coord, k).id;
        if (id < nbId) edges++;
      }
    }
  }
  assert.ok(edges > braided.totalRooms - 1, 'Braided maze must have cycles');
});

test('maze generation is deterministic and survives serialize/hydrate round-trip', () => {
  const a = generateMaze('det-seed-42', {
    mazeSize: 'medium',
    mazeAlgorithm: 'growing-tree',
    mazeLoopChance: 0.1,
    mazeGoalType: 'shrines-and-exit',
  });
  const b = generateMaze('det-seed-42', {
    mazeSize: 'medium',
    mazeAlgorithm: 'growing-tree',
    mazeLoopChance: 0.1,
    mazeGoalType: 'shrines-and-exit',
  });

  assert.equal(a.exitTileId, b.exitTileId);
  assert.deepEqual(a.keystoneTileIds, b.keystoneTileIds);
  assert.equal(a.keystoneTileIds.length, MAZE_SIZE_PRESETS.medium.keystones);
  assert.deepEqual(serializeMaze(a), serializeMaze(b));

  const restored = hydrateMaze(JSON.parse(JSON.stringify(serializeMaze(a))));
  assert.equal(restored.exitTileId, a.exitTileId);
  assert.equal(restored.totalRooms, a.totalRooms);
  verifyMazeInvariants(restored, false);
});

test('mazeShortestNextEdge follows open passages all the way from Origin to Exit', () => {
  const maze = generateMaze('path-seed', {
    mazeSize: 'medium',
    mazeAlgorithm: 'backtracker',
    mazeLoopChance: 0,
  });

  let curId = ORIGIN_COORD.id;
  let steps = 0;
  const maxSteps = maze.shortestPathLength + 5;
  while (curId !== maze.exitTileId && steps < maxSteps) {
    const k = mazeShortestNextEdge(maze, curId, maze.exitTileId);
    assert.ok(k >= 0 && k < 5, `expected valid edge from ${curId}, got ${k}`);
    assert.equal(isEdgeOpen(maze, curId, k), true, 'BFS step must use an open edge');
    assert.equal(isBoundaryEdge(maze, curId, k), false, 'BFS step must not cross boundary');
    curId = neighborOf(parseCoordId(curId), k).id;
    steps++;
  }
  assert.equal(curId, maze.exitTileId);
  assert.equal(steps, maze.shortestPathLength);

  // Open world (mazeData === null) keeps all 5 edges open
  assert.deepEqual(getOpenEdges(null, ORIGIN_COORD.id), [true, true, true, true, true]);
});

import { Hero } from '../src/gameplay/hero.js';
import { generatePentLayout } from '../src/world/pentGenerator.js';
import { WorldStore } from '../src/world/worldStore.js';
import { questDirectionEdge } from '../src/gameplay/quests.js';

test('hero physics blocks closed maze walls and allows passage through open edges', () => {
  const maze = generateMaze('physics-seed', {
    mazeSize: 'small',
    mazeAlgorithm: 'backtracker',
    mazeLoopChance: 0,
  });
  const originRec = maze.tiles.get(ORIGIN_COORD.id);
  const layout = generatePentLayout(ORIGIN_COORD, 'physics-seed', null, 'city', null, 1.0, originRec);

  const closedK = layout.openEdges.findIndex((o) => !o);
  const openK = layout.openEdges.findIndex((o) => o);
  assert.ok(closedK >= 0 && openK >= 0, 'Origin should have both open and closed edges in a tree maze');

  // Attempt to walk straight through the closed edge midpoint
  const closedEdge = layout.localEdgesXZ[closedK];
  const hero1 = new Hero(null);
  hero1.x = closedEdge.mid[0] * 0.92;
  hero1.z = closedEdge.mid[1] * 0.92;
  const resClosed = hero1.update(
    0.25,
    { x: closedEdge.normal[0], z: closedEdge.normal[1] },
    layout,
    0
  );
  assert.equal(resClosed.crossedEdge, -1, 'Hero must not cross a closed maze wall');

  // Attempt to walk straight through an open edge midpoint
  const openEdge = layout.localEdgesXZ[openK];
  const hero2 = new Hero(null);
  hero2.x = openEdge.mid[0] * 0.96;
  hero2.z = openEdge.mid[1] * 0.96;
  const resOpen = hero2.update(
    0.25,
    { x: openEdge.normal[0], z: openEdge.normal[1] },
    layout,
    0
  );
  assert.equal(resOpen.crossedEdge, openK, 'Hero must cross an open maze archway');
});

test('WorldStore persists Maze Mode state, Keystones, Exit unlock, and quest BFS routing', () => {
  const store = new WorldStore('store-maze-seed', {
    worldMode: 'maze',
    mazeSize: 'small',
    mazeAlgorithm: 'backtracker',
    mazeLoopChance: 0,
    mazeGoalType: 'shrines-and-exit',
  });
  assert.equal(store.isMazeMode(), true);
  assert.equal(store.getRemainingKeystones(), 1);
  assert.equal(store.isExitUnlocked(0), false);

  const ksId = store.mazeData.keystoneTileIds[0];
  assert.equal(store.activateKeystone(ksId), true);
  assert.equal(store.getRemainingKeystones(), 0);
  assert.equal(store.isExitUnlocked(2), false, 'Exit stays sealed while Warden is alive');
  assert.equal(store.isExitUnlocked(0), true, 'Exit unlocks when Warden defeated and Keystones active');

  // Quest direction edge uses maze BFS rather than pointing through walls
  const dirK = questDirectionEdge(ORIGIN_COORD, store.mazeData.exitTileId, store.mazeData);
  assert.ok(dirK >= 0 && isEdgeOpen(store.mazeData, ORIGIN_COORD.id, dirK));

  // Serialize & hydrate preserves maze mode & keystone state
  const raw = JSON.parse(JSON.stringify(store.serialize()));
  const restored = new WorldStore('other-seed', { worldMode: 'open' });
  restored.hydrate(raw);
  assert.equal(restored.isMazeMode(), true);
  assert.equal(restored.mazeData.exitTileId, store.mazeData.exitTileId);
  assert.equal(restored.isKeystoneActivated(ksId), true);
  assert.equal(restored.isExitUnlocked(0), true);
});
