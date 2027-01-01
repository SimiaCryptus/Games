/**
 * Zero-asset procedural Web Audio SFX for Chromatic Chess.
 * Lazy-initialized only after the first user gesture.
 */

export class SfxEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.85;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      this.ctx = new AudioCtx();
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  setVolume(vol) {
    const n = Number(vol);
    if (Number.isFinite(n)) {
      this.volume = Math.max(0, Math.min(1, n));
    }
  }

  _tone(freq, endFreq, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    if (this.muted || !this.ctx || this.volume <= 0) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const peak = Math.max(0.0002, gainPeak * this.volume);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playMove() {
    this._tone(320, 145, 0.075, 'triangle', 0.15);
    this._tone(640, 480, 0.04, 'sine', 0.06, 0.01);
  }

  playCapture() {
    this._tone(210, 75, 0.12, 'sawtooth', 0.14);
    this._tone(520, 780, 0.09, 'triangle', 0.11, 0.015);
  }

  playRifle() {
    this._tone(980, 220, 0.14, 'sawtooth', 0.13);
    this._tone(1480, 620, 0.08, 'sine', 0.09, 0.02);
  }

  playCastle() {
    this._tone(290, 160, 0.07, 'triangle', 0.13, 0);
    this._tone(390, 210, 0.08, 'triangle', 0.13, 0.09);
  }

  playCheck() {
    this._tone(660, 660, 0.12, 'triangle', 0.14, 0);
    this._tone(880, 880, 0.18, 'sine', 0.14, 0.09);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this._tone(f, f, 0.24, 'triangle', 0.12, i * 0.08));
  }
}
