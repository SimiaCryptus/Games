// sfx.js
// Zero-dependency procedural Web Audio SFX for combat, loot, leveling, and Day/Night transitions.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensure() {
    if (this.muted) return null;
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      this.ctx = new AudioContext();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, endFreq, dur, type = 'triangle', vol = 0.14) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  play(name) {
    switch (name) {
      case 'meleeSwing':
        this._tone(260, 120, 0.11, 'sawtooth', 0.08);
        break;
      case 'meleeHit':
        this._tone(190, 70, 0.14, 'square', 0.14);
        break;
      case 'castBolt':
        this._tone(680, 340, 0.14, 'sine', 0.11);
        break;
      case 'boltHit':
        this._tone(420, 160, 0.12, 'triangle', 0.12);
        break;
      case 'castNova':
        this._tone(240, 620, 0.28, 'sine', 0.16);
        this._tone(160, 80, 0.32, 'triangle', 0.12);
        break;
      case 'heroHit':
        this._tone(150, 55, 0.2, 'sawtooth', 0.18);
        break;
      case 'pickup':
        this._tone(520, 780, 0.14, 'sine', 0.12);
        break;
      case 'chest':
        this._tone(440, 660, 0.18, 'triangle', 0.14);
        setTimeout(() => this._tone(660, 880, 0.26, 'sine', 0.14), 110);
        break;
      case 'levelUp':
        [440, 554, 659, 880].forEach((f, i) =>
          setTimeout(() => this._tone(f, f * 1.02, 0.22, 'triangle', 0.13), i * 85)
        );
        break;
      case 'edgeDay':
        this._tone(392, 523, 0.16, 'sine', 0.08);
        break;
      case 'edgeNight':
        this._tone(330, 247, 0.18, 'sine', 0.08);
        break;
      default:
        break;
    }
  }
}
