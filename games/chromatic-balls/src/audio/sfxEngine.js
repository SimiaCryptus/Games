/**
 * Procedural Web Audio SFX Engine for all 6 sports in Chromatic Balls.
 * Zero external audio assets; safely deferred until user gesture.
 */

export class SfxEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.volume = 0.7;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  _tone(freq, dur, type = 'sine', gainVal = 0.16, freqEnd = null, delay = 0) {
    if (!this.ctx || !this.master || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.01);
  }

  playShoot(speed) {
    const norm = Math.min(1, speed / 860);
    this._tone(180 + norm * 160, 0.075, 'triangle', 0.22 * (0.4 + 0.6 * norm), 75);
  }

  playBallHit(impact) {
    const norm = Math.min(1, impact / 500);
    if (norm < 0.04) return;
    // Crisp billiard ivory clack
    this._tone(1650 + norm * 650, 0.032, 'triangle', 0.18 * norm, 720);
    this._tone(420, 0.045, 'sine', 0.12 * norm, 190);
  }

  playRailHit(impact) {
    const norm = Math.min(1, impact / 520);
    if (norm < 0.05) return;
    this._tone(145 + norm * 60, 0.06, 'sine', 0.14 * norm, 68);
  }

  playBumper(combo = 1) {
    const scale = [261.6, 311.1, 349.2, 392.0, 466.2, 523.3, 622.3, 698.5];
    const base = scale[(combo - 1) % scale.length];
    this._tone(base, 0.11, 'sawtooth', 0.16, base * 1.35);
    this._tone(base * 0.5, 0.09, 'sine', 0.18, 90);
  }

  playFlipper() {
    this._tone(210, 0.05, 'square', 0.1, 95);
  }

  playSpinner() {
    this._tone(1280, 0.025, 'triangle', 0.06, 860);
  }

  playPinDown() {
    const jitter = (Math.random() - 0.5) * 90;
    this._tone(580 + jitter, 0.07, 'triangle', 0.12, 310);
    this._tone(920 + jitter, 0.045, 'sine', 0.08, 460, 0.015);
  }

  playPocket(isScratch = false) {
    if (isScratch) {
      this._tone(260, 0.22, 'sawtooth', 0.16, 95);
      this._tone(190, 0.28, 'sine', 0.14, 72, 0.08);
    } else {
      this._tone(320, 0.11, 'sine', 0.16, 150);
      this._tone(523.3, 0.14, 'triangle', 0.12, 698.5, 0.05);
    }
  }

  playCupLipout() {
    this._tone(880, 0.06, 'triangle', 0.11, 520);
  }

  playCupCapture() {
    const notes = [349.2, 440.0, 523.3, 698.5];
    notes.forEach((n, i) => {
      this._tone(n, 0.22, 'triangle', 0.16, null, i * 0.07);
    });
  }

  playStrike() {
    const notes = [349.2, 466.2, 523.3, 698.5, 880.0];
    notes.forEach((n, i) => {
      this._tone(n, 0.24, 'sawtooth', 0.12, null, i * 0.055);
    });
  }

  playMultiball() {
    const notes = [293.7, 349.2, 440.0, 587.3, 698.5, 880.0];
    notes.forEach((n, i) => {
      this._tone(n, 0.2, 'square', 0.11, null, i * 0.045);
    });
  }

  playNova() {
    this._tone(140, 0.34, 'sawtooth', 0.22, 38);
    this._tone(420, 0.22, 'triangle', 0.14, 90);
  }

  ingestEvents(events) {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === 'shoot') this.playShoot(ev.speed);
      else if (ev.type === 'ballHit') this.playBallHit(ev.impact);
      else if (ev.type === 'railHit') this.playRailHit(ev.impact);
      else if (ev.type === 'bumper') this.playBumper(ev.combo || 1);
      else if (ev.type === 'slingshot') this.playBumper(2);
      else if (ev.type === 'spinnerTick') this.playSpinner();
      else if (ev.type === 'pinSfx') this.playPinDown();
      else if (ev.type === 'pocket') this.playPocket(ev.ball.kind === 'cue');
      else if (ev.type === 'scratch') this.playPocket(true);
      else if (ev.type === 'cupLipout') this.playCupLipout();
      else if (ev.type === 'holeComplete') this.playCupCapture();
      else if (ev.type === 'strike' || ev.type === 'carom') this.playStrike();
      else if (ev.type === 'multiball') this.playMultiball();
      else if (ev.type === 'novaBlast') this.playNova();
    }
  }
}
