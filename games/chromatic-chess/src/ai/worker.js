/**
 * Dedicated Web Worker hosting the zero-dep Rust WASM Chromatic Chess engine.
 * Requires no SharedArrayBuffer or COOP/COEP headers (100% static-site PWA compatible).
 */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

let wasm = null;

async function ensureWasm() {
  if (wasm) return wasm;
  const wasmUrl = new URL('../../wasm/chromatic_wasm.wasm', import.meta.url);
  const resp = await fetch(wasmUrl);
  if (!resp.ok) {
    throw new Error(`Failed to fetch chromatic_wasm.wasm: ${resp.status}`);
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

function readResultJson(exp) {
  const ptr = exp.result_ptr();
  const len = exp.result_len();
  if (!ptr || len === 0) return null;
  const bytes = new Uint8Array(exp.memory.buffer, ptr, len);
  const text = decoder.decode(bytes);
  return JSON.parse(text);
}

self.onmessage = async (event) => {
  const { id, cmd, payload } = event.data || {};
  try {
    const exp = await ensureWasm();
    let result = null;

    switch (cmd) {
      case 'initVariant': {
        const p = writeString(exp, payload.preset || 'classic');
        const c = writeString(exp, payload.customLayout || '');
        exp.init_variant(
          p.ptr,
          p.len,
          Number(payload.width || 0),
          Number(payload.height || 0),
          Number(payload.seed || 42) >>> 0,
          c.ptr,
          c.len,
        );
        freeString(exp, p);
        freeString(exp, c);
        result = readResultJson(exp);
        break;
      }
      case 'loadFen': {
        const f = writeString(exp, payload.fen || '');
        exp.load_fen(f.ptr, f.len);
        freeString(exp, f);
        result = readResultJson(exp);
        break;
      }
      case 'getState': {
        exp.get_state();
        result = readResultJson(exp);
        break;
      }
      case 'makeMove': {
        const m = writeString(exp, payload.uci || '');
        exp.make_uci_move(m.ptr, m.len);
        freeString(exp, m);
        result = readResultJson(exp);
        break;
      }
      case 'undo': {
        exp.undo_move();
        result = readResultJson(exp);
        break;
      }
      case 'setGenome': {
        const g = writeString(
          exp,
          typeof payload.genome === 'string'
            ? payload.genome
            : JSON.stringify(payload.genome || {}),
        );
        exp.set_genome_json(g.ptr, g.len);
        freeString(exp, g);
        result = readResultJson(exp);
        break;
      }
      case 'searchBest': {
        exp.search_best_move(
          Number(payload.maxDepth || 4),
          Number(payload.maxNodes || 15000),
          Number(payload.jitterCp || 0),
          Math.round(Number(payload.blunderChance || 0) * 100),
          (Number(payload.seed || Date.now()) >>> 0),
        );
        result = readResultJson(exp);
        break;
      }
      default:
        throw new Error(`Unknown worker command: ${cmd}`);
    }

    self.postMessage({ id, ok: true, result });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
