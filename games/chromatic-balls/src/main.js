/**
 * Chromatic Balls — Main Entrypoint
 * Connects GameState, TabletopRenderer, EffectsManager, ChromaticGraph, AudioManager,
 * DifficultySync, URLSettings, Slingshot/Keyboard/Touch input, and window.__CHROMATIC_BALLS__.
 */

import { GameLoop } from './engine/loop.js';
import { GameState, MAX_SHOT_SPEED } from './game/state.js';
import { TabletopRenderer } from './render/renderer.js';
import { TabletopRenderer3D } from './render/renderer3d.js';
import { EffectsManager } from './render/effects.js';
import { ChromaticGraph } from './color/chromaticGraph.js';
import { createThemeSync } from './color/themeSync.js';
import { AudioManager } from './audio/audioManager.js';
import { createAudioSync } from './audio/audioSync.js';
import { createDifficultySync } from './difficultySync.js';
import { createUrlSettings } from './urlSettings.js';
import { themes } from '../themes.js';

const STORAGE_BEST_KEY = 'chromatic-balls:best-score';

const PALETTE_KEYS = [
  'canvas',
  'surface1',
  'surface2',
  'text',
  'textMuted',
  'border',
  'brand',
  'brandHover',
  'link',
  'accent',
  'onAccent',
  'paddle',
  'ball',
  'brick1',
  'brick2',
  'brick3',
  'brick4',
  'brick5',
  'brick6',
  'gravity',
  'portal',
  'danger',
  'warning',
  'success',
];

function sampleCssPalette(graph) {
  const out = {};
  for (const key of PALETTE_KEYS) {
    out[key] = graph.get(key);
  }
  return out;
}

// --- URL Settings ---
const urlSettings = createUrlSettings({
  schema: {
    mode: {
      default: 'circuit',
      parse: (raw) => (['circuit', 'par', 'arcade'].includes(raw) ? raw : 'circuit'),
    },
    table: {
      default: 1,
      parse: (raw) => {
        const n = Number.parseInt(raw, 10);
        return Number.isFinite(n) && n >= 1 ? Math.min(99, n) : 1;
      },
    },
    camera: {
      default: 'table',
      parse: (raw) => (['table', 'follow', 'overhead'].includes(raw) ? raw : 'table'),
    },
    lockTheme: {
      default: false,
      parse: (raw) => raw === '1' || raw === 'true',
      serialize: (v) => (v ? '1' : null),
    },
    aimGuide: {
      default: false,
      parse: (raw) => raw === '1' || raw === 'true',
      serialize: (v) => (v ? '1' : null),
    },
  },
});

const initialUrl = urlSettings.read();

// --- Core Systems ---
const canvas = document.getElementById('game-canvas');
const overlayCanvas = document.getElementById('hud-overlay-canvas');
const effects = new EffectsManager();
let renderer;
try {
  renderer = new TabletopRenderer3D(canvas, effects, overlayCanvas);
  renderer.setCameraMode(initialUrl.camera);
} catch {
  // Graceful fallback to 2D Canvas renderer if WebGL is unavailable
  renderer = new TabletopRenderer(canvas, effects);
}
const chromatic = new ChromaticGraph();
const audio = new AudioManager(document.getElementById('tartlet-player'));

const state = new GameState({
  mode: initialUrl.mode,
  startTable: initialUrl.table,
  difficulty: 'grade-10',
});

try {
  const savedBest = Number(localStorage.getItem(STORAGE_BEST_KEY) || 0);
  if (Number.isFinite(savedBest) && savedBest > 0) state.bestScore = savedBest;
} catch {
  // ignore storage restriction
}

// --- Reduced Motion ---
const reducedMotionMq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
effects.setReducedMotion(Boolean(reducedMotionMq?.matches));
reducedMotionMq?.addEventListener?.('change', (e) => effects.setReducedMotion(e.matches));

// --- DOM Elements ---
const elTable = document.getElementById('hud-table');
const elModeBadge = document.getElementById('hud-mode-badge');
const elDiffBadge = document.getElementById('hud-difficulty-badge');
const elPar = document.getElementById('hud-par');
const elScore = document.getElementById('hud-score');
const elHigh = document.getElementById('hud-high');
const elCombo = document.getElementById('hud-combo');
const elTimerWrap = document.getElementById('stat-timer-wrap');
const elTimer = document.getElementById('hud-timer');
const elPillSports = document.getElementById('pill-sports');
const elPillPhase = document.getElementById('pill-phase');
const elPillTip = document.getElementById('pill-tip');
const elPillSpectrum = document.getElementById('pill-spectrum');

const elOverlay = document.getElementById('overlay');
const elOverlayKicker = document.getElementById('overlay-kicker');
const elOverlayTitle = document.getElementById('overlay-title');
const elOverlayBody = document.getElementById('overlay-body');
const elOverlayControlsRow = document.getElementById('overlay-controls-row');
const elSelectMode = document.getElementById('select-mode');
const elSelectTable = document.getElementById('select-table');
const btnPrimary = document.getElementById('btn-primary');
const btnSecondary = document.getElementById('btn-secondary');

const btnCamera = document.getElementById('btn-camera');
const btnRestart = document.getElementById('btn-restart');
const btnPause = document.getElementById('btn-pause');
const btnMute = document.getElementById('btn-mute');
const btnAudioDrawer = document.getElementById('btn-audio-drawer');
const elAudioDrawer = document.getElementById('audio-drawer');
const btnCloseAudio = document.getElementById('btn-close-audio');
const btnHelp = document.getElementById('btn-help');
const elHelpModal = document.getElementById('help-modal');
const btnCloseHelp = document.getElementById('btn-close-help');

const toggleLockTheme = document.getElementById('toggle-lock-theme');
const elThemeList = document.getElementById('theme-list');

const elSpinPad = document.getElementById('spin-pad');
const elSpinDot = document.getElementById('spin-dot');
const btnSpinReset = document.getElementById('btn-spin-reset');

const elFlipperControls = document.getElementById('flipper-controls');
const btnFlipLeft = document.getElementById('btn-flip-left');
const btnFlipRight = document.getElementById('btn-flip-right');
const btnFastFwd = document.getElementById('btn-fast-fwd');

// Sync initial selects with URL
elSelectMode.value = initialUrl.mode;
elSelectTable.value = String(initialUrl.table);
toggleLockTheme.checked = initialUrl.lockTheme;
chromatic.setLocked(initialUrl.lockTheme);

let overlayVisible = true;
let overlayMode = 'title'; // 'title' | 'pause' | 'holeComplete' | 'gameOver'
let forceAimGuide = initialUrl.aimGuide;

// --- Site-Wide Theme, Audio, & Difficulty Sync ---
const themeSync = createThemeSync({
  gameId: 'chromatic-balls',
  themes,
  onApply(themeId) {
    if (themeId) {
      chromatic.selectTheme(themeId);
      renderThemeList();
    }
  },
});

const audioSync = createAudioSync({
  onApply({ muted, volume }) {
    if (typeof muted === 'boolean') {
      audio.setMuted(muted);
      updateMuteButton();
    }
    if (typeof volume === 'number') {
      audio.setVolume(volume);
    }
  },
});

const difficultySync = createDifficultySync({
  gameId: 'chromatic-balls',
  onApply(info) {
    state.setDifficulty(info.id);
    elDiffBadge.textContent = state.difficulty.label;
    elDiffBadge.hidden = info.id === 'grade-10';
    syncHud();
  },
});

const initDiff = difficultySync.get();
state.setDifficulty(initDiff);
elDiffBadge.textContent = state.difficulty.label;
elDiffBadge.hidden = initDiff === 'grade-10';

// --- Input State ---
const input = {
  leftFlipper: false,
  rightFlipper: false,
  fastForward: false,
};

// Slingshot & Keyboard Aim State
const aim = {
  active: false,
  dragging: false,
  pointerId: null,
  vx: 0,
  vy: 0,
  power: 0,
  kbAngle: 0,
  kbCharging: false,
  kbChargeDir: 1,
};

function updateSpinUI() {
  const px = 50 + state.aimSpinX * 38;
  const py = 50 - state.aimSpinY * 38;
  elSpinDot.style.left = `${px}%`;
  elSpinDot.style.top = `${py}%`;
}

function setSpinFromPointer(e) {
  const rect = elSpinPad.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  let nx = (e.clientX - cx) / (rect.width * 0.45);
  let ny = -(e.clientY - cy) / (rect.height * 0.45);
  const mag = Math.hypot(nx, ny);
  if (mag > 1) {
    nx /= mag;
    ny /= mag;
  }
  state.aimSpinX = Math.round(nx * 20) / 20;
  state.aimSpinY = Math.round(ny * 20) / 20;
  updateSpinUI();
}

let spinDragging = false;
elSpinPad.addEventListener('pointerdown', (e) => {
  audio.unlock();
  spinDragging = true;
  elSpinPad.setPointerCapture(e.pointerId);
  setSpinFromPointer(e);
});
elSpinPad.addEventListener('pointermove', (e) => {
  if (spinDragging) setSpinFromPointer(e);
});
elSpinPad.addEventListener('pointerup', () => {
  spinDragging = false;
});
btnSpinReset.addEventListener('click', () => {
  state.aimSpinX = 0;
  state.aimSpinY = 0;
  updateSpinUI();
});

// --- Canvas Pointer Slingshot & Flipper Tap ---
canvas.addEventListener('pointerdown', (e) => {
  if (overlayVisible) return;
  audio.unlock();

  if (e.button === 2) {
    if (aim.dragging) {
      aim.dragging = false;
      aim.active = false;
    } else if (state.phase === 'rally') {
      input.rightFlipper = true;
      audio.sfx.playFlipper();
    }
    return;
  }

  const worldPt = renderer.clientToWorld(e.clientX, e.clientY);

  if (state.phase === 'rally') {
    if (worldPt.x < 500) {
      input.leftFlipper = true;
    } else {
      input.rightFlipper = true;
    }
    audio.sfx.playFlipper();
    return;
  }

  if (state.phase !== 'aim') return;

  aim.dragging = true;
  aim.active = true;
  aim.pointerId = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  updateAimFromWorldPoint(worldPt);
});

canvas.addEventListener('pointermove', (e) => {
  if (!aim.dragging || e.pointerId !== aim.pointerId) return;
  const worldPt = renderer.clientToWorld(e.clientX, e.clientY);
  updateAimFromWorldPoint(worldPt);
});

canvas.addEventListener('pointerup', (e) => {
  input.leftFlipper = false;
  input.rightFlipper = false;
  if (!aim.dragging || e.pointerId !== aim.pointerId) return;
  aim.dragging = false;
  aim.pointerId = null;

  const spd = Math.hypot(aim.vx, aim.vy);
  if (spd >= 28) {
    state.shoot(aim.vx, aim.vy, state.aimSpinX, state.aimSpinY);
  }
  aim.active = false;
  aim.vx = 0;
  aim.vy = 0;
  aim.power = 0;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function updateAimFromWorldPoint(pt) {
  const cue = state.world.cueBall;
  const dx = cue.x - pt.x;
  const dy = cue.y - pt.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 14) {
    aim.vx = 0;
    aim.vy = 0;
    aim.power = 0;
    return;
  }
  const maxPull = 195;
  const power = Math.min(1, (dist - 12) / maxPull);
  const spd = power * MAX_SHOT_SPEED;
  aim.vx = (dx / dist) * spd;
  aim.vy = (dy / dist) * spd;
  aim.power = power;
  aim.kbAngle = Math.atan2(dy, dx);
}

// --- Flipper & Fast-Forward Buttons ---
function bindHoldBtn(btn, key, playSfx = false) {
  const down = (e) => {
    e.preventDefault();
    audio.unlock();
    if (!input[key] && playSfx) audio.sfx.playFlipper();
    input[key] = true;
    btn.classList.add('pressed');
  };
  const up = () => {
    input[key] = false;
    btn.classList.remove('pressed');
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointerleave', up);
  btn.addEventListener('pointercancel', up);
}

bindHoldBtn(btnFlipLeft, 'leftFlipper', true);
bindHoldBtn(btnFlipRight, 'rightFlipper', true);
bindHoldBtn(btnFastFwd, 'fastForward', false);

// --- Keyboard Controls ---
const keysHeld = new Set();

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
  audio.unlock();
  keysHeld.add(e.code);

  if (e.key === '?') {
    elHelpModal.hidden = !elHelpModal.hidden;
    return;
  }
  if (e.code === 'Escape') {
    if (!elHelpModal.hidden) {
      elHelpModal.hidden = true;
      return;
    }
    if (aim.dragging || aim.kbCharging) {
      aim.dragging = false;
      aim.kbCharging = false;
      aim.active = false;
      return;
    }
    if (!overlayVisible) showPauseOverlay();
    else if (overlayMode === 'pause') hideOverlay();
    return;
  }
  if (e.code === 'KeyP') {
    if (!overlayVisible) showPauseOverlay();
    else if (overlayMode === 'pause') hideOverlay();
    return;
  }
  if (e.code === 'KeyM') {
    toggleMute();
    return;
  }
  if (e.code === 'KeyV') {
    cycleCamera();
    return;
  }
  if (e.code === 'KeyR' && !overlayVisible) {
    state.restartHole();
    effects.clear();
    syncHud();
    return;
  }
  if (e.code === 'KeyF') {
    input.fastForward = true;
  }

  // Flippers
  if (
    e.code === 'KeyA' ||
    e.code === 'KeyZ' ||
    (state.phase === 'rally' && e.code === 'ArrowLeft')
  ) {
    if (!input.leftFlipper) audio.sfx.playFlipper();
    input.leftFlipper = true;
    btnFlipLeft.classList.add('pressed');
  }
  if (
    e.code === 'KeyD' ||
    e.code === 'Slash' ||
    (state.phase === 'rally' && e.code === 'ArrowRight')
  ) {
    if (!input.rightFlipper) audio.sfx.playFlipper();
    input.rightFlipper = true;
    btnFlipRight.classList.add('pressed');
  }

  // Spin nudges
  if (e.code === 'KeyW') {
    state.aimSpinY = Math.min(1, state.aimSpinY + 0.2);
    updateSpinUI();
  } else if (e.code === 'KeyS') {
    state.aimSpinY = Math.max(-1, state.aimSpinY - 0.2);
    updateSpinUI();
  } else if (e.code === 'KeyQ') {
    state.aimSpinX = Math.max(-1, state.aimSpinX - 0.2);
    updateSpinUI();
  } else if (e.code === 'KeyE') {
    state.aimSpinX = Math.min(1, state.aimSpinX + 0.2);
    updateSpinUI();
  }

  // Keyboard charge shot
  if (e.code === 'Space' && !overlayVisible && state.phase === 'aim' && !aim.kbCharging) {
    e.preventDefault();
    aim.kbCharging = true;
    aim.active = true;
    aim.power = 0.15;
    aim.kbChargeDir = 1;
  }
});

window.addEventListener('keyup', (e) => {
  keysHeld.delete(e.code);
  if (e.code === 'KeyF') input.fastForward = false;

  if (e.code === 'KeyA' || e.code === 'KeyZ' || e.code === 'ArrowLeft') {
    input.leftFlipper = false;
    btnFlipLeft.classList.remove('pressed');
  }
  if (e.code === 'KeyD' || e.code === 'Slash' || e.code === 'ArrowRight') {
    input.rightFlipper = false;
    btnFlipRight.classList.remove('pressed');
  }

  if (e.code === 'Space' && aim.kbCharging) {
    aim.kbCharging = false;
    if (state.phase === 'aim' && aim.power > 0.05) {
      const spd = aim.power * MAX_SHOT_SPEED;
      state.shoot(Math.cos(aim.kbAngle) * spd, Math.sin(aim.kbAngle) * spd);
    }
    aim.active = false;
  }
});

// --- UI & Overlays ---
function showOverlay({ kicker, title, body, primaryText, secondaryText, showSelects, mode }) {
  overlayMode = mode;
  overlayVisible = true;
  state.paused = true;
  elOverlayKicker.textContent = kicker;
  elOverlayTitle.textContent = title;
  elOverlayBody.textContent = body;
  btnPrimary.textContent = primaryText;
  if (secondaryText) {
    btnSecondary.textContent = secondaryText;
    btnSecondary.hidden = false;
  } else {
    btnSecondary.hidden = true;
  }
  elOverlayControlsRow.hidden = !showSelects;
  elOverlay.hidden = false;
}

function hideOverlay() {
  overlayVisible = false;
  state.paused = false;
  elOverlay.hidden = true;
}

function showPauseOverlay() {
  showOverlay({
    kicker: 'PAUSED',
    title: `${state.tableNumber} · ${state.world.name}`,
    body: state.world.tip,
    primaryText: 'Resume',
    secondaryText: 'Restart Hole',
    showSelects: false,
    mode: 'pause',
  });
}

function showHoleCompleteOverlay(summary) {
  const diffStr =
    summary.parDiff === 0
      ? 'EVEN PAR'
      : summary.parDiff < 0
        ? `${summary.parDiff} UNDER PAR`
        : `+${summary.parDiff} OVER PAR`;
  const shufLine =
    summary.shuffleboardPoints > 0
      ? ` Shuffleboard Bonus: +${summary.shuffleboardPoints} pts${summary.hangers > 0 ? ` (${summary.hangers} Hanger!)` : ''}.`
      : '';
  showOverlay({
    kicker: `${summary.parLabel} · ${diffStr} (${summary.parMultiplier}×)`,
    title: `Table ${summary.tableNumber} Cleared!`,
    body: `Finished in ${summary.strokes} strokes (Par ${summary.par}) for +${summary.holeScore.toLocaleString()} pts.${shufLine}`,
    primaryText: `Next Table (${summary.tableNumber + 1})`,
    secondaryText: 'Replay Hole',
    showSelects: false,
    mode: 'holeComplete',
  });
}

function showGameOverOverlay() {
  showOverlay({
    kicker: 'TIME UP · PINBALL RUSH',
    title: `Final Score: ${state.totalScore.toLocaleString()}`,
    body: `Best Score: ${state.bestScore.toLocaleString()}. Ready for another run?`,
    primaryText: 'Play Again',
    secondaryText: null,
    showSelects: true,
    mode: 'gameOver',
  });
}

btnPrimary.addEventListener('click', () => {
  audio.unlock();
  if (overlayMode === 'title' || overlayMode === 'gameOver') {
    const mode = elSelectMode.value;
    const tbl = Number(elSelectTable.value) || 1;
    state.mode = mode;
    state.startTable = tbl;
    urlSettings.write({ mode, table: tbl });
    state.resetRun(tbl);
    chromatic.setBiome(state.world.biomes);
    effects.clear();
    hideOverlay();
    syncHud();
  } else if (overlayMode === 'pause') {
    hideOverlay();
  } else if (overlayMode === 'holeComplete') {
    state.nextHole();
    chromatic.setBiome(state.world.biomes);
    effects.clear();
    hideOverlay();
    syncHud();
  }
});

btnSecondary.addEventListener('click', () => {
  audio.unlock();
  state.restartHole();
  effects.clear();
  hideOverlay();
  syncHud();
});

const CAMERA_LABELS = {
  table: 'Cam: 3D Table',
  follow: 'Cam: Follow Cue',
  overhead: 'Cam: Overhead',
};

function updateCameraButton() {
  if (!btnCamera) return;
  if (renderer.is3D) {
    btnCamera.hidden = false;
    btnCamera.textContent = CAMERA_LABELS[renderer.cameraMode] || 'Cam: 3D Table';
  } else {
    btnCamera.hidden = true;
  }
}

function cycleCamera() {
  if (!renderer.is3D) return;
  const next = renderer.cycleCameraMode();
  urlSettings.write({ camera: next });
  updateCameraButton();
}

btnCamera?.addEventListener('click', () => {
  audio.unlock();
  cycleCamera();
});
updateCameraButton();

btnRestart.addEventListener('click', () => {
  audio.unlock();
  state.restartHole();
  effects.clear();
  if (overlayVisible && overlayMode !== 'title') hideOverlay();
  syncHud();
});

btnPause.addEventListener('click', () => {
  if (overlayVisible && overlayMode === 'pause') hideOverlay();
  else if (!overlayVisible) showPauseOverlay();
});

function updateMuteButton() {
  btnMute.textContent = audio.muted ? 'Sound: Off' : 'Sound: On';
  btnMute.setAttribute('aria-pressed', String(audio.muted));
}

function toggleMute() {
  audio.setMuted(!audio.muted);
  updateMuteButton();
  audioSync?.save?.({ muted: audio.muted });
}

btnMute.addEventListener('click', () => {
  audio.unlock();
  toggleMute();
});

btnAudioDrawer.addEventListener('click', () => {
  audio.unlock();
  const nextHidden = !elAudioDrawer.hidden;
  elAudioDrawer.hidden = nextHidden;
  btnAudioDrawer.setAttribute('aria-expanded', String(!nextHidden));
});
btnCloseAudio.addEventListener('click', () => {
  elAudioDrawer.hidden = true;
  btnAudioDrawer.setAttribute('aria-expanded', 'false');
});

btnHelp.addEventListener('click', () => {
  elHelpModal.hidden = false;
});
btnCloseHelp.addEventListener('click', () => {
  elHelpModal.hidden = true;
});
elHelpModal.addEventListener('click', (e) => {
  if (e.target === elHelpModal) elHelpModal.hidden = true;
});

toggleLockTheme.addEventListener('change', () => {
  chromatic.setLocked(toggleLockTheme.checked);
  urlSettings.write({ lockTheme: toggleLockTheme.checked });
});

function renderThemeList() {
  elThemeList.innerHTML = '';
  for (const t of themes) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `theme-item${chromatic.activeVertex === t.id ? ' active' : ''}`;
    btn.innerHTML = `<span>${t.label}</span><span class="theme-swatch" style="background:${t.tokens['--color-brand']}"></span>`;
    btn.addEventListener('click', () => {
      chromatic.selectTheme(t.id);
      themeSync?.save?.(t.id);
      renderThemeList();
    });
    elThemeList.appendChild(btn);
  }
}
renderThemeList();

function syncHud() {
  const w = state.world;
  elTable.textContent = `${state.tableNumber} · ${w.name}`;
  elModeBadge.textContent =
    state.mode === 'circuit' ? 'CIRCUIT' : state.mode === 'par' ? 'PAR ATTACK' : 'PINBALL RUSH';
  elPar.textContent = `${state.strokes} / ${w.par}`;
  elScore.textContent = state.totalScore.toLocaleString();
  elHigh.textContent = state.bestScore.toLocaleString();
  elCombo.textContent = `${state.combo}×`;

  elTimerWrap.hidden = state.mode !== 'arcade';
  if (state.mode === 'arcade') {
    const mins = Math.floor(state.arcadeTimeLeft / 60);
    const secs = Math.floor(state.arcadeTimeLeft % 60);
    elTimer.textContent = `${mins}:${String(secs).padStart(2, '0')}`;
  }

  elPillSports.textContent = w.sports.join(' · ').toUpperCase();
  elPillPhase.textContent =
    state.phase === 'aim'
      ? 'AIM & SHOOT'
      : state.phase === 'rally'
        ? w.flippers.length > 0
          ? 'LIVE RALLY · FLIPPERS ACTIVE'
          : 'LIVE RALLY'
        : 'HOLE COMPLETE';
  elPillTip.textContent = w.tip;
  elPillSpectrum.textContent = chromatic.getStatusLabel();

  // Show flipper/fast-forward bar when flippers exist or during rally
  elFlipperControls.hidden = !(w.flippers.length > 0 || state.phase === 'rally');
}

// --- Resize Handling ---
function handleResize() {
  const wrap = canvas.parentElement;
  if (!wrap) return;
  renderer.resize(wrap.clientWidth, wrap.clientHeight);
}
window.addEventListener('resize', handleResize);
handleResize();

// --- Main Game Loop ---
let hudAccum = 0;

const loop = new GameLoop({
  fixedDt: 1 / 120,
  onUpdate(dt) {
    // Keyboard aim adjustments
    if (!overlayVisible && state.phase === 'aim') {
      const turnRate = keysHeld.has('ShiftLeft') || keysHeld.has('ShiftRight') ? 0.65 : 2.1;
      if (keysHeld.has('ArrowLeft')) {
        aim.kbAngle -= turnRate * dt;
        aim.active = true;
      }
      if (keysHeld.has('ArrowRight')) {
        aim.kbAngle += turnRate * dt;
        aim.active = true;
      }
      if (aim.kbCharging) {
        aim.power += aim.kbChargeDir * 0.95 * dt;
        if (aim.power >= 1) {
          aim.power = 1;
          aim.kbChargeDir = -1;
        } else if (aim.power <= 0.12) {
          aim.power = 0.12;
          aim.kbChargeDir = 1;
        }
      }
      if (aim.active && !aim.dragging) {
        const spd = Math.max(0.25, aim.power) * MAX_SHOT_SPEED;
        aim.vx = Math.cos(aim.kbAngle) * spd;
        aim.vy = Math.sin(aim.kbAngle) * spd;
      }
    }

    const simSteps = input.fastForward && state.phase === 'rally' ? 2 : 1;
    for (let s = 0; s < simSteps; s++) {
      state.update(dt, input);
    }

    const events = state.consumeEvents();
    if (events.length > 0) {
      effects.ingestEvents(events);
      audio.sfx.ingestEvents(events);

      for (const ev of events) {
        if (ev.type === 'prismWave') {
          chromatic.triggerPrismShift();
        } else if (ev.type === 'holeComplete') {
          try {
            localStorage.setItem(STORAGE_BEST_KEY, String(state.bestScore));
          } catch {
            // ignore
          }
          showHoleCompleteOverlay(ev.summary);
        } else if (ev.type === 'gameOver') {
          showGameOverOverlay();
        }
      }
      syncHud();
    }

    effects.update(dt);
    chromatic.update(dt, {
      combo: state.combo,
      danger: Math.min(1, Math.max(0, (state.strokes - state.world.par) * 0.35)),
    });
    audio.update(dt, state);

    hudAccum += dt;
    if (hudAccum >= 0.2) {
      hudAccum = 0;
      syncHud();
    }
  },
  onRender(frameDt) {
    const paletteCss = sampleCssPalette(chromatic);
    renderer.render(frameDt, state, aim, paletteCss, { forceAimGuide });
  },
});

chromatic.setBiome(state.world.biomes);
syncHud();
updateSpinUI();
loop.start();

// --- Deterministic E2E / Demo Debug Hook ---
window.__CHROMATIC_BALLS__ = {
  getState: () => ({
    mode: state.mode,
    phase: state.phase,
    tableNumber: state.tableNumber,
    tableName: state.world.name,
    par: state.world.par,
    strokes: state.strokes,
    score: state.totalScore,
    holeScore: state.holeScore,
    combo: state.combo,
    difficulty: state.difficultyId,
    cueBall: {
      x: state.world.cueBall.x,
      y: state.world.cueBall.y,
      vx: state.world.cueBall.vx,
      vy: state.world.cueBall.vy,
      active: state.world.cueBall.active,
    },
    cup: state.world.cup,
    pinsStanding: state.world.pins.filter((p) => p.state === 'standing').length,
    ballsActive: state.world.balls.filter((b) => b.active).length,
    rendererMode: renderer.is3D ? '3d' : '2d',
    cameraMode: renderer.is3D ? renderer.cameraMode : '2d',
    overlayVisible,
  }),
  setCameraMode: (mode) => {
    if (renderer.is3D) {
      renderer.setCameraMode(mode);
      updateCameraButton();
    }
  },
  startGame: (mode = 'circuit', table = 1) => {
    state.mode = mode;
    state.startTable = table;
    state.resetRun(table);
    chromatic.setBiome(state.world.biomes);
    effects.clear();
    hideOverlay();
    syncHud();
  },
  shoot: (vx, vy, spinX = 0, spinY = 0) => state.shoot(vx, vy, spinX, spinY),
  setFlippers: (left, right) => {
    input.leftFlipper = Boolean(left);
    input.rightFlipper = Boolean(right);
  },
  setTheme: (id) => chromatic.selectTheme(id),
  setAimGuide: (val) => {
    forceAimGuide = Boolean(val);
  },
};
