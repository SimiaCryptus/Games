import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { getDifficultyConfig, DIFFICULTY_CONFIGS } from '../src/difficultyConfig.js';
import { SCENARIOS, TOOLS, OVERLAYS } from '../src/game/scenarios.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function loadWasm() {
  const bytes = await fs.readFile(new URL('../wasm/earth_wasm.wasm', import.meta.url));
  const { instance } = await WebAssembly.instantiate(bytes, {});
  return instance.exports;
}

function writeStr(exp, s) {
  const b = encoder.encode(s);
  const ptr = exp.alloc(b.length);
  new Uint8Array(exp.memory.buffer, ptr, b.length).set(b);
  return { ptr, len: b.length };
}

function readJson(exp) {
  const ptr = exp.json_ptr();
  const len = exp.json_len();
  return JSON.parse(decoder.decode(new Uint8Array(exp.memory.buffer, ptr, len)));
}

test('WASM earth_wasm.wasm builds Goldberg hex icosahedron, steps CA, and packs cell + 2D map buffers', async () => {
  const exp = await loadWasm();
  const g = writeStr(exp, 'compact');
  const s = writeStr(exp, 'living-earth');
  exp.init_world(g.ptr, g.len, s.ptr, s.len, 42);
  exp.dealloc(g.ptr, g.len);
  exp.dealloc(s.ptr, s.len);

  // Frequency 12 icosahedron dual: N = 10 * 12^2 + 2 = 1442 cells (12 pentagons + 1430 hexagons)
  assert.equal(exp.cell_count(), 1442);
  assert.equal(exp.cell_rgba_len(), 1442 * 4);
  assert.equal(exp.cell_aux_len(), 1442 * 4);
  assert.equal(exp.map_width(), 512);
  assert.equal(exp.map_height(), 256);
  assert.equal(exp.map_rgba_len(), 512 * 256 * 4);
  assert.ok(exp.mesh_vert_count() > 1442 * 25);
  assert.ok(exp.mesh_idx_count() > 1442 * 45);

  exp.step_ticks(20);
  const tel = readJson(exp);
  assert.equal(tel.tick, 20);
  assert.equal(tel.cellCount, 1442);
  assert.equal(tel.scenario, 'living-earth');
  assert.ok(Number.isFinite(tel.meanTempC));

  // Verify larger grid preset (ultra: f=48 -> 23,042 hexes) and Eon time scale + 500-tick warp batch
  const gu = writeStr(exp, 'ultra');
  const su = writeStr(exp, 'living-earth');
  exp.init_world(gu.ptr, gu.len, su.ptr, su.len, 42);
  exp.dealloc(gu.ptr, gu.len);
  exp.dealloc(su.ptr, su.len);
  assert.equal(exp.cell_count(), 23042);

  const ts = writeStr(exp, 'eon');
  exp.set_time_scale(ts.ptr, ts.len, 0);
  exp.dealloc(ts.ptr, ts.len);
  exp.step_ticks(300);
  const telUltra = readJson(exp);
  assert.equal(telUltra.tick, 300);
  assert.equal(telUltra.timeScale, 'eon');
  assert.ok(telUltra.yearMyr >= 599);

  // Re-init compact for cell inspection & tool verification
  const gc = writeStr(exp, 'compact');
  const sc = writeStr(exp, 'living-earth');
  exp.init_world(gc.ptr, gc.len, sc.ptr, sc.len, 42);
  exp.dealloc(gc.ptr, gc.len);
  exp.dealloc(sc.ptr, sc.len);
  exp.step_ticks(20);

  // Inspect hex/pent cell by direct ID
  exp.inspect_cell_id(0);
  const cell = readJson(exp);
  assert.equal(cell.cellId, 0);
  assert.ok(cell.sides === 5 || cell.sides === 6);
  assert.ok(typeof cell.biome === 'string' && cell.biome.length > 0);

  // Apply BFS hex-ring tool
  const t = writeStr(exp, 'monolith');
  exp.apply_tool_cell(100, t.ptr, t.len, 2);
  exp.dealloc(t.ptr, t.len);
  const afterTool = readJson(exp);
  assert.equal(afterTool.tick, 20);
});

test('11-level difficulty calibration is monotonic and anchored at grade-10', () => {
  assert.equal(Object.keys(DIFFICULTY_CONFIGS).length, 11);
  const g3 = getDifficultyConfig('grade-3');
  const g10 = getDifficultyConfig('grade-10');
  const ins = getDifficultyConfig('insane');
  assert.equal(g3.omegaMax, Infinity);
  assert.equal(g10.climateSensitivity, 1.0);
  assert.ok(ins.consumptionMult > g10.consumptionMult);
  assert.ok(g10.consumptionMult > g3.consumptionMult);
});

test('Scenarios, tools, and overlays metadata are complete', () => {
  assert.ok(SCENARIOS.length >= 6);
  assert.ok(TOOLS.length >= 10);
  assert.equal(OVERLAYS.length, 6);
});
