/**
 * Dedicated Web Worker hosting the zero-dependency Rust WASM Chromatic Earth
 * Goldberg Hexagonal Icosahedron CA engine.
 * Requires no SharedArrayBuffer or COOP/COEP headers (100% static-site PWA compatible).
 */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

let wasm = null;

async function ensureWasm() {
  if (wasm) return wasm;
  const wasmUrl = new URL('../../wasm/earth_wasm.wasm', import.meta.url);
  const resp = await fetch(wasmUrl);
  if (!resp.ok) {
    throw new Error(`Failed to fetch earth_wasm.wasm: ${resp.status}`);
  }
  const bytes = await resp.arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, {});
  wasm = instance.exports;
  return wasm;
}

function writeString(exp, str) {
  const bytes = encoder.encode(str || '');
  if (bytes.length === 0) return { ptr: 0, len: 0 };
  const ptr = exp.alloc(bytes.length);
  new Uint8Array(exp.memory.buffer, ptr, bytes.length).set(bytes);
  return { ptr, len: bytes.length };
}

function freeString(exp, handle) {
  if (handle.ptr && handle.len > 0) {
    exp.dealloc(handle.ptr, handle.len);
  }
}

function readJson(exp) {
  const ptr = exp.json_ptr();
  const len = exp.json_len();
  if (!ptr || len === 0) return null;
  const bytes = new Uint8Array(exp.memory.buffer, ptr, len);
  return JSON.parse(decoder.decode(bytes));
}

function copyFrameBuffers(exp) {
  const cellCount = exp.cell_count();
  const mapWidth = exp.map_width();
  const mapHeight = exp.map_height();

  const crLen = exp.cell_rgba_len();
  const caLen = exp.cell_aux_len();
  const mrLen = exp.map_rgba_len();
  const maLen = exp.map_aux_len();

  const cellRgba = new Uint8ClampedArray(crLen);
  cellRgba.set(new Uint8Array(exp.memory.buffer, exp.cell_rgba_ptr(), crLen));

  const cellAux = new Uint8ClampedArray(caLen);
  cellAux.set(new Uint8Array(exp.memory.buffer, exp.cell_aux_ptr(), caLen));

  const mapRgba = new Uint8ClampedArray(mrLen);
  mapRgba.set(new Uint8Array(exp.memory.buffer, exp.map_rgba_ptr(), mrLen));

  const mapAux = new Uint8ClampedArray(maLen);
  mapAux.set(new Uint8Array(exp.memory.buffer, exp.map_aux_ptr(), maLen));

  return { cellCount, mapWidth, mapHeight, cellRgba, cellAux, mapRgba, mapAux };
}

function copyMeshBuffers(exp) {
  const vertCount = exp.mesh_vert_count();
  const idxCount = exp.mesh_idx_count();

  const meshPos = new Float32Array(vertCount * 3);
  meshPos.set(new Float32Array(exp.memory.buffer, exp.mesh_pos_ptr(), vertCount * 3));

  const meshNorm = new Float32Array(vertCount * 3);
  meshNorm.set(new Float32Array(exp.memory.buffer, exp.mesh_norm_ptr(), vertCount * 3));

  const meshMeta = new Float32Array(vertCount * 3);
  meshMeta.set(new Float32Array(exp.memory.buffer, exp.mesh_cid_ptr(), vertCount * 3));

  const meshIdx = new Uint32Array(idxCount);
  meshIdx.set(new Uint32Array(exp.memory.buffer, exp.mesh_idx_ptr(), idxCount));

  return { vertCount, idxCount, meshPos, meshNorm, meshMeta, meshIdx };
}

self.onmessage = async (event) => {
  const { id, cmd, payload } = event.data || {};
  try {
    const exp = await ensureWasm();
    let result = null;
    let transfers = [];

    switch (cmd) {
      case 'initWorld': {
        const g = writeString(exp, payload.grid || 'standard');
        const s = writeString(exp, payload.scenario || 'living-earth');
        exp.init_world(g.ptr, g.len, s.ptr, s.len, Number(payload.seed ?? 42) >>> 0);
        freeString(exp, g);
        freeString(exp, s);
        if (payload.overlay) {
          const ov = writeString(exp, payload.overlay);
          exp.set_overlay(ov.ptr, ov.len);
          freeString(exp, ov);
        }
        if (payload.difficulty) {
          const d = payload.difficulty;
          exp.set_difficulty(
            Number(d.climateSensitivity ?? 1.0),
            Number(d.consumptionMult ?? 1.0),
            Number(d.warMult ?? 1.0),
            Number(d.disasterMult ?? 1.0),
            d.allowNukes === false ? 0 : 1,
          );
        }
        const telemetry = readJson(exp);
        const frame = copyFrameBuffers(exp);
        const mesh = copyMeshBuffers(exp);
        result = { telemetry, ...frame, mesh };
        transfers = [
          frame.cellRgba.buffer,
          frame.cellAux.buffer,
          frame.mapRgba.buffer,
          frame.mapAux.buffer,
          mesh.meshPos.buffer,
          mesh.meshNorm.buffer,
          mesh.meshMeta.buffer,
          mesh.meshIdx.buffer,
        ];
        break;
      }

      case 'step': {
        exp.step_ticks(Number(payload.count || 1) >>> 0);
        const telemetry = readJson(exp);
        const frame = copyFrameBuffers(exp);
        result = { telemetry, ...frame };
        transfers = [
          frame.cellRgba.buffer,
          frame.cellAux.buffer,
          frame.mapRgba.buffer,
          frame.mapAux.buffer,
        ];
        break;
      }

      case 'setOverlay': {
        const ov = writeString(exp, payload.overlay || 'biome');
        exp.set_overlay(ov.ptr, ov.len);
        freeString(exp, ov);
        const frame = copyFrameBuffers(exp);
        result = { ...frame };
        transfers = [
          frame.cellRgba.buffer,
          frame.cellAux.buffer,
          frame.mapRgba.buffer,
          frame.mapAux.buffer,
        ];
        break;
      }

      case 'setTimeScale': {
        const ts = writeString(exp, payload.timeScale || 'evolutionary');
        exp.set_time_scale(ts.ptr, ts.len, payload.autoScale === false ? 0 : 1);
        freeString(exp, ts);
        result = { ok: true };
        break;
      }

      case 'setDifficulty': {
        const d = payload || {};
        exp.set_difficulty(
          Number(d.climateSensitivity ?? 1.0),
          Number(d.consumptionMult ?? 1.0),
          Number(d.warMult ?? 1.0),
          Number(d.disasterMult ?? 1.0),
          d.allowNukes === false ? 0 : 1,
        );
        result = { ok: true };
        break;
      }

      case 'applyToolCell': {
        const t = writeString(exp, payload.tool || 'inspect');
        exp.apply_tool_cell(
          Number(payload.cellId || 0) >>> 0,
          t.ptr,
          t.len,
          Number(payload.radius || 3) | 0,
        );
        freeString(exp, t);
        const telemetry = readJson(exp);
        const frame = copyFrameBuffers(exp);
        result = { telemetry, ...frame };
        transfers = [
          frame.cellRgba.buffer,
          frame.cellAux.buffer,
          frame.mapRgba.buffer,
          frame.mapAux.buffer,
        ];
        break;
      }

      case 'applyTool': {
        const t = writeString(exp, payload.tool || 'inspect');
        exp.apply_tool(
          Number(payload.x || 0) >>> 0,
          Number(payload.y || 0) >>> 0,
          t.ptr,
          t.len,
          Number(payload.radius || 3) | 0,
        );
        freeString(exp, t);
        const telemetry = readJson(exp);
        const frame = copyFrameBuffers(exp);
        result = { telemetry, ...frame };
        transfers = [
          frame.cellRgba.buffer,
          frame.cellAux.buffer,
          frame.mapRgba.buffer,
          frame.mapAux.buffer,
        ];
        break;
      }

      case 'inspectCellId': {
        exp.inspect_cell_id(Number(payload.cellId || 0) >>> 0);
        result = readJson(exp);
        break;
      }

      case 'inspectCell': {
        exp.inspect_cell(Number(payload.x || 0) >>> 0, Number(payload.y || 0) >>> 0);
        result = readJson(exp);
        break;
      }

      case 'getTelemetry': {
        exp.get_telemetry();
        result = readJson(exp);
        break;
      }

      default:
        throw new Error(`Unknown worker command: ${cmd}`);
    }

    self.postMessage({ id, ok: true, result }, transfers);
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
