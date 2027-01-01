/**
 * Coordinates the adaptive Tartlet soundtrack (`<tartlet-player>`) and procedural SfxEngine.
 * Defers Web Audio until first user gesture and syncs bidirectionally with `cognotik:audio`.
 */
import { defineTartletPlayer } from '../../vendor/tartlet-player.mjs';
import { SfxEngine } from './sfxEngine.js';

export class AudioManager {
  constructor() {
    defineTartletPlayer();
    this.sfx = new SfxEngine();
    this.player = null;
    this.unlocked = false;
    this._sourceLoaded = false;

    this.muted = false;
    this.musicMuted = false;
    this.sfxMuted = false;
    this.volume = 1;

    this._pendingParams = null;
    this._lastFlush = 0;
    this._flushTimer = null;
  }

  attachPlayer(el) {
    this.player = el;
    if (this.player) {
      this.loadSoundtrack();
    }
  }

  async loadSoundtrack(url = './audio/soundtrack.tartlet') {
    if (this._sourceLoaded || !this.player) return;
    try {
      const resp = await fetch(url);
      if (!resp.ok) return;
      this.player.source = await resp.text();
      this._sourceLoaded = true;
    } catch (err) {
      console.warn('Could not load Tartlet soundtrack:', err);
    }
  }

  async unlock() {
    this.sfx.unlock();
    this.unlocked = true;
    if (!this._sourceLoaded) {
      await this.loadSoundtrack();
    }
    if (!this.muted && !this.musicMuted && this.player && !this.player.playing) {
      try {
        await this.player.play();
      } catch {
        // Deferred until next gesture
      }
    }
  }

  setAudioPrefs({ muted = false, musicMuted = false, sfxMuted = false, volume = 1 } = {}) {
    this.muted = Boolean(muted);
    this.musicMuted = Boolean(musicMuted);
    this.sfxMuted = Boolean(sfxMuted);
    this.volume = Number.isFinite(Number(volume)) ? Math.max(0, Math.min(1, Number(volume))) : 1;

    this.sfx.setMuted(this.muted || this.sfxMuted);
    this.sfx.setVolume(0.85 * this.volume);

    if (!this.player) return;
    if (this.muted || this.musicMuted) {
      if (this.player.playing && typeof this.player.stop === 'function') {
        try {
          this.player.stop();
        } catch {
          // Ignore
        }
      }
    } else if (this.unlocked && !this.player.playing && typeof this.player.play === 'function') {
      this.player.play().catch(() => {});
    }
  }

  updateFromTelemetry(t) {
    if (!t) return;
    const bio = Number(t.biodiversity || 0);
    const stress = Math.min(1, Number(t.meanStress || 0));
    const phase = t.civPhase || 'pre-sapient';
    let energy = 0.28 + bio * 0.4;
    let tension = 0.12 + stress * 0.65;
    let space = 0.42;
    let cutoff = 1100 + bio * 1100;

    if (phase === 'achievement') {
      energy = 0.68;
      tension = 0.18;
      cutoff = 2100;
    } else if (phase === 'overshoot' || phase === 'acceleration') {
      energy = 0.78;
      tension = 0.55 + stress * 0.3;
      cutoff = 1600 - stress * 600;
    } else if (phase === 'collapse') {
      energy = 0.22;
      tension = 0.48;
      space = 0.68;
      cutoff = 680;
    }

    this._pendingParams = {
      energy: Math.round(energy * 20) / 20,
      tension: Math.round(tension * 20) / 20,
      space: Math.round(space * 20) / 20,
      cutoff: Math.round(cutoff / 50) * 50,
    };
    const now = performance.now();
    if (now - this._lastFlush >= 220) {
      this._flush();
    } else if (!this._flushTimer) {
      this._flushTimer = window.setTimeout(() => {
        this._flushTimer = null;
        this._flush();
      }, 220);
    }
  }

  _flush() {
    if (
      !this._pendingParams ||
      !this.player ||
      this.muted ||
      this.musicMuted ||
      !this.unlocked ||
      !this.player.playing
    ) {
      return;
    }
    this._lastFlush = performance.now();
    if (typeof this.player.setParams === 'function') {
      try {
        this.player.setParams(this._pendingParams);
      } catch {
        // Ignore worker startup race
      }
    }
  }
}
