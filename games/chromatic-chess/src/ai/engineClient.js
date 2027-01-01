/**
 * Async RPC client for the Chromatic Chess Rust+WASM Web Worker.
 */
export class EngineClient {
  constructor() {
    this._nextId = 1;
    this._pending = new Map();
    this._worker = null;
  }

  _ensureWorker() {
    if (this._worker) return this._worker;
    this._worker = new Worker(new URL('./worker.js', import.meta.url), {
      type: 'module',
    });
    this._worker.onmessage = (event) => {
      const { id, ok, result, error } = event.data || {};
      const entry = this._pending.get(id);
      if (!entry) return;
      this._pending.delete(id);
      if (ok) {
        entry.resolve(result);
      } else {
        entry.reject(new Error(error || 'Engine worker error'));
      }
    };
    this._worker.onerror = (err) => {
      for (const [, entry] of this._pending) {
        entry.reject(new Error(err.message || 'WASM worker crashed'));
      }
      this._pending.clear();
    };
    return this._worker;
  }

  call(cmd, payload = {}) {
    const worker = this._ensureWorker();
    const id = this._nextId++;
    return new Promise((resolve, reject) => {
      this._pending.set(id, { resolve, reject });
      worker.postMessage({ id, cmd, payload });
    });
  }

  initVariant({ preset = 'classic', width = 0, height = 0, seed = 42, customLayout = '' } = {}) {
    return this.call('initVariant', { preset, width, height, seed, customLayout });
  }

  loadFen(fen) {
    return this.call('loadFen', { fen });
  }

  getState() {
    return this.call('getState', {});
  }

  makeMove(uci) {
    return this.call('makeMove', { uci });
  }

  undo() {
    return this.call('undo', {});
  }

  setGenome(genome) {
    return this.call('setGenome', { genome });
  }

  searchBest({ maxDepth = 4, maxNodes = 15000, jitterCp = 0, blunderChance = 0, seed = 1 } = {}) {
    return this.call('searchBest', { maxDepth, maxNodes, jitterCp, blunderChance, seed });
  }

  terminate() {
    if (this._worker) {
      this._worker.terminate();
      this._worker = null;
    }
    this._pending.clear();
  }
}
