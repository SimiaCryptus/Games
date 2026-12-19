import { defineTartletPlayer } from '../../vendor/tartlet-player.mjs';
import { SfxEngine } from './sfxEngine.js';

/**
 * Coordinates the adaptive Tartlet aquatic ambient soundtrack (`<tartlet-player>`)
 * and procedural SfxEngine. Strictly defers Web Audio startup until first user gesture
 * and batches parameter IPC at 5Hz with quantization & diffing.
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

  update(dt, { avgSpeed = 0.6, iridescenceAvg = 0.5, isZen = false, feedingActive = false } = {}) {
    if (!this.unlocked || this.muted || !this.player) return;
    this._paramAccum += dt;
    if (this._paramAccum < PARAM_BATCH_INTERVAL) return;
    this._paramAccum = 0;

    const speedNorm = Math.min(1, avgSpeed / 1.4);
    const next = {
      cutoff: quantize(980 + iridescenceAvg * 1400 + (feedingActive ? 650 : 0), 50),
      space: quantize(isZen ? 0.78 : 0.56, 0.02),
      energy: quantize(0.18 + speedNorm * 0.34 + (feedingActive ? 0.16 : 0), 0.02),
      shimmer: quantize(0.14 + iridescenceAvg * 0.42, 0.02),
      arpMix: quantize(0.12 + speedNorm * 0.22 + (feedingActive ? 0.18 : 0), 0.02),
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
      this.player.setParams(diff);
    }
  }
}
