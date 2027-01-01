/**
 * Zero-asset procedural Web Audio SFX engine for planetary terraforming & milestones.
 */
export class SfxEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.volume = 0.8;
    this.lastPlayed = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume;
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.master && !this.muted) this.master.gain.value = this.volume;
  }

  _tone(freq, dur, type = 'sine', gain = 0.14, slideTo = null) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playTool(tool) {
    const now = performance.now();
    if (now - this.lastPlayed < 75) return;
    this.lastPlayed = now;
    if (tool === 'raise' || tool === 'lower' || tool === 'volcano') {
      this._tone(110, 0.18, 'triangle', 0.16, 62);
    } else if (tool === 'asteroid') {
      this._tone(90, 0.42, 'sawtooth', 0.22, 28);
    } else if (tool === 'rain' || tool === 'freeze' || tool === 'co2-down') {
      this._tone(480, 0.16, 'sine', 0.1, 720);
    } else if (tool === 'seed-life' || tool === 'mutate') {
      this._tone(520, 0.22, 'sine', 0.12, 880);
    } else if (tool === 'monolith') {
      this._tone(261.6, 0.45, 'triangle', 0.16, 392.0);
    } else {
      this._tone(340, 0.09, 'sine', 0.08, 280);
    }
  }

  playMilestone(isDisaster = false) {
    if (!this.ctx || this.muted) return;
    if (isDisaster) {
      this._tone(146.8, 0.55, 'sawtooth', 0.14, 98.0);
      setTimeout(() => this._tone(110.0, 0.65, 'triangle', 0.14, 73.4), 160);
    } else {
      const notes = [261.63, 329.63, 392.0, 523.25];
      notes.forEach((f, idx) => {
        setTimeout(() => this._tone(f, 0.34, 'triangle', 0.12), idx * 90);
      });
    }
  }
}
