/**
 * Authoritative GameState machine for Chromatic Balls.
 * Manages modes (circuit, par, arcade), shot lifecycle (aim -> rally -> holeComplete),
 * 6-sport scoring, Billiard Caroms, Bowling Strikes/Spares, Shuffleboard Hangers,
 * Pinball Multiball, Nova shockwaves, and Chromatic Prism impulses.
 */

import { stepPhysics, isWorldSettled, SLEEP_SPEED } from '../engine/physics.js';
import { buildTable } from './tables.js';
import { createBall } from './entities.js';
import { evaluateShuffleboardZones, evaluateGolfPar } from './scoringZones.js';
import { getDifficultyConfig } from '../difficultyConfig.js';

export const MAX_SHOT_SPEED = 860;
const SETTLE_HOLD_TIME = 0.28;

export class GameState {
  constructor({ mode = 'circuit', difficulty = 'grade-10', startTable = 1 } = {}) {
    this.mode = mode;
    this.difficultyId = difficulty;
    this.difficulty = getDifficultyConfig(difficulty);
    this.startTable = startTable;

    this.phase = 'aim'; // 'aim' | 'rally' | 'holeComplete' | 'gameOver'
    this.paused = false;

    this.totalScore = 0;
    this.holeScore = 0;
    this.bestScore = 0;
    this.totalParDiff = 0;
    this.strokes = 0;
    this.combo = 1;
    this.maxCombo = 1;

    // Spin / English controls (-1..+1)
    this.aimSpinX = 0;
    this.aimSpinY = 0;

    // Arcade Rush timer (seconds)
    this.arcadeTimeLeft = 180;

    // Per-stroke trackers
    this._resetStrokeTrackers();

    // Hole completion summary
    this.lastSummary = null;

    // Event queue for renderer & audio consumers
    this.frameEvents = [];

    // Load initial table
    this.loadTable(startTable);
  }

  _resetStrokeTrackers() {
    this.strokeRailsHit = 0;
    this.strokeBallsHit = new Set();
    this.strokeBumperHits = 0;
    this.strokeFlipperHits = 0;
    this.strokePinsDowned = 0;
    this.strokeRacksTouched = new Set();
    this.strokeCaromAwarded = false;
    this.strokeBankAwarded = false;
    this.strokeScratch = false;
    this.settleTimer = 0;
    this.rallyElapsed = 0;
    this.nextStrokeMultiplier = 1.0;
  }

  setDifficulty(difficultyId) {
    this.difficultyId = difficultyId;
    this.difficulty = getDifficultyConfig(difficultyId);
  }

  setMode(mode) {
    this.mode = ['circuit', 'par', 'arcade'].includes(mode) ? mode : 'circuit';
    this.resetRun();
  }

  resetRun(tableNumber = this.startTable) {
    this.totalScore = 0;
    this.totalParDiff = 0;
    this.arcadeTimeLeft = 180;
    this.lastSummary = null;
    this.loadTable(tableNumber);
  }

  loadTable(tableNumber) {
    this.tableNumber = tableNumber;
    this.world = buildTable(tableNumber, this.difficulty);
    this.phase = 'aim';
    this.strokes = 0;
    this.holeScore = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.aimSpinX = 0;
    this.aimSpinY = 0;
    this.multiballTriggered = false;

    // Rack state tracking for Strikes & Spares
    this.rackStats = new Map();
    for (const pin of this.world.pins) {
      if (!this.rackStats.has(pin.rackId)) {
        this.rackStats.set(pin.rackId, {
          total: 0,
          firstTouchedStroke: null,
          cleared: false,
        });
      }
      this.rackStats.get(pin.rackId).total++;
    }

    this._resetStrokeTrackers();
    this.frameEvents.push({ type: 'tableLoaded', table: this.world });
  }

  restartHole() {
    this.loadTable(this.tableNumber);
  }

  nextHole() {
    this.loadTable(this.tableNumber + 1);
  }

  /**
   * Launch the Cue Ball with velocity (vx, vy) and optional English spin.
   */
  shoot(vx, vy, spinX = this.aimSpinX, spinY = this.aimSpinY) {
    if (this.phase !== 'aim' || this.paused) return false;
    const cue = this.world.cueBall;
    if (!cue || !cue.active) return false;

    const spd = Math.hypot(vx, vy);
    if (spd < 18) return false;

    const clampedSpd = Math.min(spd, MAX_SHOT_SPEED);
    const scale = clampedSpd / spd;

    this.world.lastSafeCuePos = { x: cue.x, y: cue.y };
    cue.vx = vx * scale;
    cue.vy = vy * scale;
    cue.spinX = this.difficulty.manualSpin ? Math.max(-1, Math.min(1, spinX)) : 0;
    cue.spinY = this.difficulty.manualSpin ? Math.max(-1, Math.min(1, spinY)) : 0;

    this.strokes++;
    this.phase = 'rally';

    const carryMult = this.nextStrokeMultiplier;
    this._resetStrokeTrackers();
    this.activeStrokeMultiplier = carryMult;

    this.frameEvents.push({
      type: 'shoot',
      speed: clampedSpd,
      x: cue.x,
      y: cue.y,
      spinX: cue.spinX,
      spinY: cue.spinY,
    });
    return true;
  }

  _awardPoints(basePoints, label, x, y, extra = {}) {
    const mult = this.combo * (this.activeStrokeMultiplier || 1);
    const pts = Math.round(basePoints * mult);
    this.holeScore += pts;
    this.totalScore += pts;
    if (this.totalScore > this.bestScore) this.bestScore = this.totalScore;
    this.frameEvents.push({
      type: 'score',
      points: pts,
      label,
      x,
      y,
      combo: this.combo,
      ...extra,
    });
    return pts;
  }

  _bumpCombo(delta = 1) {
    this.combo = Math.min(12, this.combo + delta);
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
  }

  _triggerNovaShockwave(ball) {
    if (!ball.novaArmed) return;
    ball.novaArmed = false;
    const radius = 145;
    for (const other of this.world.balls) {
      if (!other.active || other.id === ball.id) continue;
      const dx = other.x - ball.x;
      const dy = other.y - ball.y;
      const d = Math.hypot(dx, dy);
      if (d > 1 && d < radius) {
        const push = (1 - d / radius) * 420;
        other.vx += (dx / d) * push;
        other.vy += (dy / d) * push;
      }
    }
    for (const pin of this.world.pins) {
      if (pin.state !== 'standing') continue;
      const dx = pin.x - ball.x;
      const dy = pin.y - ball.y;
      const d = Math.hypot(dx, dy);
      if (d < radius) {
        pin.state = 'tumbling';
        pin.tumbleTimer = 0.55;
        const push = Math.max(180, (1 - d / radius) * 440);
        pin.vx = (dx / (d || 1)) * push;
        pin.vy = (dy / (d || 1)) * push;
        pin.rotVel = 16;
        this._handlePinDown(pin);
      }
    }
    this._bumpCombo(2);
    this._awardPoints(200, 'NOVA BLAST!', ball.x, ball.y, { accent: 'warning' });
    this.frameEvents.push({ type: 'novaBlast', x: ball.x, y: ball.y, radius });
  }

  _spawnMultiball() {
    if (this.multiballTriggered && this.mode !== 'arcade') return;
    this.multiballTriggered = true;

    const m1 = createBall({ x: 185, y: 120, kind: 'multiball', colorKey: 'accent' });
    m1.vx = 460;
    m1.vy = 175;
    const m2 = createBall({ x: 815, y: 120, kind: 'multiball', colorKey: 'portal' });
    m2.vx = -440;
    m2.vy = 195;

    this.world.balls.push(m1, m2);
    this._bumpCombo(2);
    this._awardPoints(300, 'CHROMATIC MULTIBALL!', 500, 140, { accent: 'portal' });
    this.frameEvents.push({ type: 'multiball', x: 500, y: 140 });
    this.frameEvents.push({ type: 'prismWave', x: 500, y: 140 });
  }

  _handlePinDown(pin) {
    this.strokePinsDowned++;
    this.strokeRacksTouched.add(pin.rackId);
    const stat = this.rackStats.get(pin.rackId);
    if (stat && stat.firstTouchedStroke === null) {
      stat.firstTouchedStroke = this.strokes;
    }
    this._awardPoints(40, 'PIN', pin.x, pin.y, { silentCallout: true });
    this.frameEvents.push({ type: 'pinSfx', x: pin.x, y: pin.y });

    // Check if the entire rack is now cleared
    if (stat && !stat.cleared) {
      const remaining = this.world.pins.filter(
        (p) => p.rackId === pin.rackId && p.state === 'standing'
      ).length;
      if (remaining === 0) {
        stat.cleared = true;
        if (stat.firstTouchedStroke === this.strokes) {
          this._bumpCombo(2);
          this.nextStrokeMultiplier = 1.5;
          this._awardPoints(300, 'STRIKE! 1.5× NEXT', pin.x, pin.y - 18, { accent: 'success' });
          this.frameEvents.push({ type: 'strike', x: pin.x, y: pin.y });
        } else {
          this._bumpCombo(1);
          this._awardPoints(150, 'SPARE!', pin.x, pin.y - 18, { accent: 'accent' });
          this.frameEvents.push({ type: 'spare', x: pin.x, y: pin.y });
        }
      }
    }
  }

  _handlePhysicsEvents(physEvents) {
    for (let i = 0; i < physEvents.length; i++) {
      const ev = physEvents[i];

      if (ev.type === 'railHit') {
        if (ev.ball.kind === 'cue') {
          this.strokeRailsHit++;
        }
        this.frameEvents.push(ev);
      } else if (ev.type === 'ballHit') {
        this.frameEvents.push(ev);
        const { a, b } = ev;

        // Track Billiard Caroms
        if (a.kind === 'cue' || b.kind === 'cue') {
          const other = a.kind === 'cue' ? b : a;
          this.strokeBallsHit.add(other.id);

          if (!this.strokeCaromAwarded && this.strokeBallsHit.size >= 2) {
            this.strokeCaromAwarded = true;
            this._bumpCombo(1);
            if (this.strokeRailsHit >= 3) {
              this._awardPoints(400, '3-CUSHION CAROM!', ev.x, ev.y, { accent: 'portal' });
              this.frameEvents.push({
                type: 'carom',
                cushions: this.strokeRailsHit,
                x: ev.x,
                y: ev.y,
              });
            } else {
              this._awardPoints(160, 'CAROM CHAIN!', ev.x, ev.y, { accent: 'accent' });
              this.frameEvents.push({
                type: 'carom',
                cushions: this.strokeRailsHit,
                x: ev.x,
                y: ev.y,
              });
            }
          }
        }

        // Prism Ball impulse
        if (a.kind === 'prism' || b.kind === 'prism') {
          this.frameEvents.push({ type: 'prismWave', x: ev.x, y: ev.y });
        }

        // Nova Ball detonation on high-speed impact
        if (a.kind === 'nova' && a.novaArmed && ev.impact > 110) {
          this._triggerNovaShockwave(a);
        } else if (b.kind === 'nova' && b.novaArmed && ev.impact > 110) {
          this._triggerNovaShockwave(b);
        }
      } else if (ev.type === 'bumper') {
        this.strokeBumperHits++;
        // Diminishing returns past 12 hits in one stroke to prevent infinite farming
        const fatigue =
          this.strokeBumperHits <= 12 ? 1.0 : Math.max(0.15, 12 / this.strokeBumperHits);
        if (this.strokeBumperHits <= 6) this._bumpCombo(1);
        this._awardPoints(
          Math.round(60 * fatigue),
          `BUMPER ×${this.strokeBumperHits}`,
          ev.x,
          ev.y,
          {
            silentCallout: this.strokeBumperHits > 10,
          }
        );
        this.frameEvents.push(ev);
      } else if (ev.type === 'slingshot') {
        this.strokeRailsHit++;
        this._awardPoints(35, 'SLINGSHOT', ev.x, ev.y, { silentCallout: true });
        this.frameEvents.push(ev);
      } else if (ev.type === 'flipperHit') {
        this.strokeFlipperHits++;
        this.frameEvents.push(ev);
      } else if (ev.type === 'dropTarget') {
        this._bumpCombo(1);
        this._awardPoints(120, 'DROP TARGET!', ev.x, ev.y);
        this.frameEvents.push(ev);

        // Check if entire drop target bank is cleared -> MULTIBALL!
        const bankId = ev.target.bankId;
        const remaining = this.world.dropTargets.filter(
          (t) => t.bankId === bankId && !t.dropped
        ).length;
        if (remaining === 0) {
          this._spawnMultiball();
          if (this.mode === 'arcade') {
            // Reset targets in Arcade Rush for repeatable multiball
            for (const t of this.world.dropTargets) {
              if (t.bankId === bankId) t.dropped = false;
            }
          }
        }
      } else if (ev.type === 'spinnerTick') {
        const pts = 15 * ev.turns;
        this.holeScore += pts;
        this.totalScore += pts;
        if (this.totalScore > this.bestScore) this.bestScore = this.totalScore;
        this.frameEvents.push(ev);
      } else if (ev.type === 'pinDown') {
        this._handlePinDown(ev.pin);
      } else if (ev.type === 'pocket') {
        if (ev.ball.kind === 'cue') {
          this._handleScratch(ev.x, ev.y, 'SCRATCH!');
        } else if (ev.ball.kind === 'multiball') {
          this.frameEvents.push(ev);
        } else {
          this._bumpCombo(1);
          const bankBonus = this.strokeRailsHit >= 1 ? 100 * Math.min(3, this.strokeRailsHit) : 0;
          const label = bankBonus > 0 ? `BANK POT! (${this.strokeRailsHit}-RAIL)` : 'POTTED!';
          this._awardPoints(150 + bankBonus, label, ev.x, ev.y, { accent: 'success' });
          if (ev.ball.kind === 'prism') {
            this.frameEvents.push({ type: 'prismWave', x: ev.x, y: ev.y });
          }
          this.frameEvents.push(ev);
        }
      } else if (ev.type === 'hazard') {
        if (ev.ball.kind === 'cue') {
          this._handleScratch(ev.x, ev.y, 'GUTTER SCRATCH!');
        } else {
          this.frameEvents.push(ev);
        }
      } else if (ev.type === 'cupLipout') {
        this.frameEvents.push(ev);
      } else if (ev.type === 'cupCapture') {
        this._completeHole();
      }
    }
  }

  _handleScratch(x, y, label) {
    this.strokeScratch = true;
    const pen = this.difficulty.scratchPenalty ?? 1;
    this.strokes += pen;
    if (this.difficulty.scratchResetsCombo) {
      this.combo = 1;
    }
    this.frameEvents.push({
      type: 'scratch',
      penalty: pen,
      label: pen > 0 ? `${label} (+${pen})` : `${label} (FREE RE-TEE)`,
      x,
      y,
    });
  }

  _completeHole() {
    // Evaluate resting Shuffleboard bonus on hole close
    const shuf = evaluateShuffleboardZones(this.world.balls, this.world.shuffleZones);
    if (shuf.totalPoints > 0) {
      this.holeScore += shuf.totalPoints;
      this.totalScore += shuf.totalPoints;
    }

    const parInfo = evaluateGolfPar(this.strokes, this.world.par);
    const parBonusPoints = Math.round(this.holeScore * (parInfo.multiplier - 1));
    this.holeScore += parBonusPoints;
    this.totalScore += parBonusPoints;
    if (this.totalScore > this.bestScore) this.bestScore = this.totalScore;
    this.totalParDiff += parInfo.diff;

    this.phase = 'holeComplete';
    this.lastSummary = {
      tableNumber: this.tableNumber,
      tableName: this.world.name,
      strokes: this.strokes,
      par: this.world.par,
      parLabel: parInfo.label,
      parDiff: parInfo.diff,
      parMultiplier: parInfo.multiplier,
      shuffleboardPoints: shuf.totalPoints,
      hangers: shuf.entries.filter((e) => e.isHanger).length,
      holeScore: this.holeScore,
      totalScore: this.totalScore,
    };

    this.frameEvents.push({
      type: 'holeComplete',
      summary: this.lastSummary,
      x: this.world.cup ? this.world.cup.x : 500,
      y: this.world.cup ? this.world.cup.y : 320,
    });
  }

  _finishStroke() {
    // Clean up vanished multiballs
    this.world.balls = this.world.balls.filter((b) => b.kind !== 'multiball' || b.active);

    // Respawn Cue Ball if scratched
    const cue = this.world.cueBall;
    if (!cue.active) {
      cue.active = true;
      cue.x = this.world.lastSafeCuePos.x;
      cue.y = this.world.lastSafeCuePos.y;
      cue.vx = 0;
      cue.vy = 0;
      cue.spinX = 0;
      cue.spinY = 0;
    }

    // Clamp tiny residual drift to exact zero
    for (const b of this.world.balls) {
      if (b.active && Math.hypot(b.vx, b.vy) <= SLEEP_SPEED * 1.2) {
        b.vx = 0;
        b.vy = 0;
        b.spinX = 0;
        b.spinY = 0;
      }
    }

    // Award Shuffleboard resting points for this stroke
    const shuf = evaluateShuffleboardZones(this.world.balls, this.world.shuffleZones);
    for (const entry of shuf.entries) {
      const lbl = entry.isHanger ? `HANGER! +${entry.points}` : `ZONE +${entry.points}`;
      this._awardPoints(entry.points, lbl, entry.ball.x, entry.ball.y - 16, {
        accent: entry.isHanger ? 'warning' : 'success',
      });
    }

    this.phase = 'aim';
    this.frameEvents.push({ type: 'strokeSettled' });
  }

  /**
   * Main fixed-timestep simulation tick.
   */
  update(dt, input = {}) {
    if (this.paused || this.phase === 'holeComplete' || this.phase === 'gameOver') return;

    if (this.mode === 'arcade') {
      this.arcadeTimeLeft = Math.max(0, this.arcadeTimeLeft - dt);
      if (this.arcadeTimeLeft <= 0) {
        this.phase = 'gameOver';
        this.frameEvents.push({ type: 'gameOver', totalScore: this.totalScore });
        return;
      }
    }

    if (this.phase === 'rally') {
      this.rallyElapsed += dt;
      const physEvents = stepPhysics(this.world, dt, input, {
        slopeScale: this.difficulty.slopeScale,
        bumperScale: this.difficulty.bumperScale,
        pinTipScale: this.difficulty.pinTipScale,
        cupCaptureSpeed: this.difficulty.cupCaptureSpeed,
        pocketRadiusScale: this.difficulty.pocketRadiusScale,
      });

      this._handlePhysicsEvents(physEvents);

      // Update motion trails
      for (const b of this.world.balls) {
        if (!b.active) continue;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 35) {
          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > 14) b.trail.shift();
        } else if (b.trail.length > 0) {
          b.trail.shift();
        }
      }

      if (this.phase === 'rally') {
        if (isWorldSettled(this.world) || this.rallyElapsed > 22) {
          this.settleTimer += dt;
          if (this.settleTimer >= SETTLE_HOLD_TIME || this.rallyElapsed > 22) {
            this._finishStroke();
          }
        } else {
          this.settleTimer = 0;
        }
      }
    }
  }

  consumeEvents() {
    const out = this.frameEvents;
    this.frameEvents = [];
    return out;
  }

  getTotalKineticEnergy() {
    let e = 0;
    for (const b of this.world.balls) {
      if (!b.active) continue;
      e += 0.5 * (b.mass || 1) * (b.vx * b.vx + b.vy * b.vy);
    }
    return e;
  }
}
