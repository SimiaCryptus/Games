/**
 * Coordinates the adaptive Tartlet soundtrack (`<tartlet-player>`) and procedural SfxEngine.
 * Properly registers `<tartlet-player>` via `defineTartletPlayer()`, loads `./audio/soundtrack.tartlet`
 * into `player.source`, defers Web Audio until first user gesture, and syncs with `cognotik:audio`.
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
        // Autoplay deferred until next gesture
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

  updateMood({ energy = 0.4, tension = 0.2, space = 0.35, cutoff = 1200 } = {}) {
    this._pendingParams = {
      energy: Math.round(energy * 20) / 20,
      tension: Math.round(tension * 20) / 20,
      space: Math.round(space * 20) / 20,
      cutoff: Math.round(cutoff / 50) * 50,
    };
    const now = performance.now();
    if (now - this._lastFlush >= 200) {
      this._flush();
    } else if (!this._flushTimer) {
      this._flushTimer = window.setTimeout(() => {
        this._flushTimer = null;
        this._flush();
      }, 200);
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
