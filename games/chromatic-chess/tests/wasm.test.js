import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const enc = new TextEncoder();
const dec = new TextDecoder();

async function loadWasm() {
  const bytes = await readFile(new URL('../wasm/chromatic_wasm.wasm', import.meta.url));
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const exp = instance.exports;
  const writeStr = (s) => {
    const b = enc.encode(s);
    if (!b.length) return { ptr: 0, len: 0 };
    const ptr = exp.alloc(b.length);
    new Uint8Array(exp.memory.buffer, ptr, b.length).set(b);
    return { ptr, len: b.length };
  };
  const readJson = () => {
    const ptr = exp.result_ptr();
    const len = exp.result_len();
    return JSON.parse(dec.decode(new Uint8Array(exp.memory.buffer, ptr, len)));
  };
  return { exp, writeStr, readJson };
}

test('WASM engine boots classic, plays legal move, switches to Exotic Citadel, and runs AI search', async () => {
  const { exp, writeStr, readJson } = await loadWasm();

  // 1. Classic 8x8 startpos
  const p1 = writeStr('classic');
  exp.init_variant(p1.ptr, p1.len, 8, 8, 42, 0, 0);
  exp.dealloc(p1.ptr, p1.len);
  const st1 = readJson();
  assert.equal(st1.width, 8);
  assert.equal(st1.height, 8);
  assert.equal(st1.legalMoves.length, 20);
  assert.equal(st1.turn, 'w');

  // 2. Make e2e4
  const mv = writeStr('e2e4');
  exp.make_uci_move(mv.ptr, mv.len);
  exp.dealloc(mv.ptr, mv.len);
  const st2 = readJson();
  assert.equal(st2.turn, 'b');
  assert.deepEqual(st2.history, ['e4']);

  // 3. Set Berserker personality and search best reply
  const pers = writeStr('berserker');
  exp.set_genome_json(pers.ptr, pers.len);
  exp.dealloc(pers.ptr, pers.len);
  const g = readJson();
  assert.equal(g.name, 'Berserker');

  exp.search_best_move(3, 5000, 0, 0, 99);
  const search = readJson();
  assert.ok(search.uci.length >= 4, 'AI should return a legal UCI move');
  assert.ok(search.nodes > 0);

  // 4. Exotic Citadel (12x10)
  const p2 = writeStr('exotic-citadel');
  exp.init_variant(p2.ptr, p2.len, 12, 10, 42, 0, 0);
  exp.dealloc(p2.ptr, p2.len);
  const st3 = readJson();
  assert.equal(st3.width, 12);
  assert.equal(st3.height, 10);
  assert.ok(st3.pieces.some((p) => p.k === 'H'), 'Archer present in Exotic Citadel');
  assert.ok(st3.pieces.some((p) => p.k === 'J'), 'Jester present in Exotic Citadel');
  assert.ok(st3.legalMoves.length > 30);

  // 5. Gliński Hexagonal Chess (91 hexes)
  const p3 = writeStr('hex-glinski');
  exp.init_variant(p3.ptr, p3.len, 11, 11, 42, 0, 0);
  exp.dealloc(p3.ptr, p3.len);
  const st4 = readJson();
  assert.equal(st4.topology, 'hex');
  assert.equal(st4.hexRadius, 5);
  assert.equal(st4.hexCells.length, 91);
  assert.equal(st4.pieces.length, 36);
  assert.ok(st4.legalMoves.length >= 25);

  // Play a hex move and let AI reply on the hex board
  const hmv = writeStr(st4.legalMoves[0].uci);
  exp.make_uci_move(hmv.ptr, hmv.len);
  exp.dealloc(hmv.ptr, hmv.len);
  const st5 = readJson();
  assert.equal(st5.turn, 'b');
  exp.search_best_move(2, 3000, 0, 0, 77);
  const hexSearch = readJson();
  assert.ok(hexSearch.uci.length >= 4, 'AI should find a legal hex move');
});
