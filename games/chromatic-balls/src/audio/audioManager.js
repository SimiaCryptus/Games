import { defineTartletPlayer } from '../../vendor/tartlet-player.mjs';
import { SfxEngine } from './sfxEngine.js';

/**
 * Coordinates the adaptive Tartlet soundtrack (`<tartlet-player>`) and procedural SfxEngine.
 * Strictly defers Web Audio startup until the first user gesture, and batches
 * parameter IPC at ~5Hz with quantization & diffing.
 */

const PARAM_BATCH_INTERVAL = 0.2;

function quantize(val, step) {
  return Math.round(val / step) * step;
}

export class AudioManager {
  constructor(playerElement) {
    defineTartletPlayer();
    this.player = playerElement;
    this.sfx = new SfxEngine();
    this.unlocked = false;
    this.muted = false;
    this._sourceLoaded = false;
    this._paramAccum = 0;
    this._sentParams = {};
  }

  async unlock() {
    this.sfx.unlock();
    if (this.unlocked) return;
    this.unlocked = true;

    if (!this.player) return;
    try {
      if (!this._sourceLoaded) {
        const res = await fetch('./audio/soundtrack.tartlet');
        if (res.ok) {
          const code = await res.text();
          if (typeof this.player.setCode === 'function') {
            this.player.setCode(code);
          } else {
            this.player.setAttribute('code', code);
          }
          this._sourceLoaded = true;
        }
      }
      if (!this.muted && typeof this.player.play === 'function') {
        await this.player.play();
      }
    } catch {
      // Non-fatal in headless / restricted audio environments
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.sfx.setMuted(this.muted);
    if (!this.player) return;
    try {
      if (this.muted) {
        if (typeof this.player.pause === 'function') this.player.pause();
      } else if (this.unlocked && typeof this.player.play === 'function') {
        this.player.play();
      }
    } catch {
      // ignore
    }
  }

  setVolume(vol) {
    this.sfx.setVolume(vol);
  }

  update(dt, state) {
    if (!this.unlocked || this.muted || !this.player) return;
    this._paramAccum += dt;
    if (this._paramAccum < PARAM_BATCH_INTERVAL) return;
    this._paramAccum = 0;

    const keNorm = Math.min(1, state.getTotalKineticEnergy() / 220000);
    const comboNorm = Math.min(1, (state.combo - 1) / 8);
    const overPar = Math.max(0, state.strokes - state.world.par);
    const isRally = state.phase === 'rally';
    const hasMultiball = state.world.balls.some((b) => b.active && b.kind === 'multiball');

    const next = {
      cutoff: quantize(950 + keNorm * 1650 + comboNorm * 1200, 50),
      space: quantize(isRally ? 0.22 + (1 - keNorm) * 0.2 : 0.48, 0.02),
      energy: quantize(0.28 + comboNorm * 0.42 + keNorm * 0.2, 0.02),
      tension: quantize(0.14 + Math.min(0.45, overPar * 0.15) + (hasMultiball ? 0.24 : 0), 0.02),
      arpMix: quantize(isRally ? 0.22 + keNorm * 0.3 + (hasMultiball ? 0.14 : 0) : 0.08, 0.02),
    };

    const diff = {};
    let changed = false;
    for (const [k, v] of Object.entries(next)) {
      if (this._sentParams[k] !== v) {
        diff[k] = v;
        this._sentParams[k] = v;
        changed = true;
      }
    }

    if (changed && typeof this.player.setParams === 'function') {
      try {
        this.player.setParams(diff);
      } catch {
        // ignore worker IPC errors
      }
    }
  }
}
