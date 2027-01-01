/**
 * Promise-based async RPC client for the Chromatic Earth Web Worker.
 */
export class SimClient {
  constructor() {
    this.worker = new Worker(new URL('./worker.js', import.meta.url), {
      type: 'module',
    });
    this.nextId = 1;
    this.pending = new Map();
    this.worker.onmessage = (ev) => {
      const { id, ok, result, error } = ev.data || {};
      const entry = this.pending.get(id);
      if (!entry) return;
      this.pending.delete(id);
      if (ok) entry.resolve(result);
      else entry.reject(new Error(error || 'Worker error'));
    };
    this.worker.onerror = (err) => {
      for (const entry of this.pending.values()) {
        entry.reject(new Error(err.message || 'Worker crashed'));
      }
      this.pending.clear();
    };
  }

  call(cmd, payload = {}) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ id, cmd, payload });
    });
  }

  initWorld(opts) {
    return this.call('initWorld', opts);
  }

  step(count = 1) {
    return this.call('step', { count });
  }

  setOverlay(overlay) {
    return this.call('setOverlay', { overlay });
  }

  setTimeScale(timeScale, autoScale = true) {
    return this.call('setTimeScale', { timeScale, autoScale });
  }

  setDifficulty(diff) {
    return this.call('setDifficulty', diff);
  }

  applyToolCell(cellId, tool, radius = 3) {
    return this.call('applyToolCell', { cellId, tool, radius });
  }

  applyTool(x, y, tool, radius = 3) {
    return this.call('applyTool', { x, y, tool, radius });
  }

  inspectCellId(cellId) {
    return this.call('inspectCellId', { cellId });
  }

  inspectCell(x, y) {
    return this.call('inspectCell', { x, y });
  }

  getTelemetry() {
    return this.call('getTelemetry', {});
  }

  terminate() {
    this.worker.terminate();
    this.pending.clear();
  }
}
