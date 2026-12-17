/**
 * Gemdoku — Main Game Controller, Canvas Jewel-Box Board Renderer & Interaction Loop.
 */

import {
  BOARD_CONFIGS,
  DIFFICULTY_PRESETS,
  findConflicts,
  findSmartHint,
  generatePuzzle,
  getCompletedUnits,
  getDailySeed,
  isBoardSolved,
  randomSeedCode,
} from './sudoku.js';
import { drawGem, drawPartialClue, getGemDataUrl, getGemDef } from './gems.js';
import { ParticleSystem } from './particles.js';
import { GemAudio } from './audio.js';
import { createUrlSettings, parsers } from './urlSettings.js';
import { createDifficultySync, DIFFICULTY_LEVELS } from './difficultySync.js';
import { initThemeSync } from './themeSync.js';

// ---- URL Settings Schema ----
const urlSettings = createUrlSettings({
  schema: {
    mode: { default: 'classic', parse: parsers.enumOf(['classic', 'prism'], 'classic') },
    size: { default: 'auto', parse: parsers.enumOf(['auto', '4', '6', '9'], 'auto') },
    classic: { default: false, parse: parsers.bool, serialize: (v) => (v ? '1' : null) },
    seed: {
      default: '',
      parse: (raw) => String(raw || '').slice(0, 24).trim(),
      serialize: (v) => (v ? String(v) : null),
    },
    daily: { default: false, parse: parsers.bool, serialize: (v) => (v ? '1' : null) },
    nums: { default: false, parse: parsers.bool, serialize: (v) => (v ? '1' : null) },
    errors: { default: true, parse: parsers.bool, serialize: (v) => (v ? null : '0') },
  },
});

// ---- DOM References ----
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const boardStage = document.querySelector('.board-stage');
const gemTrayEl = document.getElementById('gem-tray');
const modeLegendEl = document.getElementById('mode-legend');
const hintBannerEl = document.getElementById('hint-banner');

const diffBadgeEl = document.getElementById('diff-badge');
const btnClassicEl = document.getElementById('btn-classic');
const statProgressEl = document.getElementById('stat-progress');
const statTimerEl = document.getElementById('stat-timer');

const btnDaily = document.getElementById('btn-daily');
const btnNew = document.getElementById('btn-new');
const btnSettings = document.getElementById('btn-settings');
const btnSound = document.getElementById('btn-sound');
const btnHelp = document.getElementById('btn-help');

const btnUndo = document.getElementById('btn-undo');
const btnRedo = document.getElementById('btn-redo');
const btnNotes = document.getElementById('btn-notes');
const btnErase = document.getElementById('btn-erase');
const btnHint = document.getElementById('btn-hint');
const btnNumbers = document.getElementById('btn-numbers');

const modalSettings = document.getElementById('modal-settings');
const modalHelp = document.getElementById('modal-help');
const modalVictory = document.getElementById('modal-victory');

const cfgMode = document.getElementById('cfg-mode');
const cfgDifficulty = document.getElementById('cfg-difficulty');
const cfgSize = document.getElementById('cfg-size');
const cfgSeed = document.getElementById('cfg-seed');
const cfgClassic = document.getElementById('cfg-classic');
const cfgErrors = document.getElementById('cfg-errors');
const cfgNumbers = document.getElementById('cfg-numbers');
const btnRandSeed = document.getElementById('btn-rand-seed');
const btnApplySettings = document.getElementById('btn-apply-settings');

const victorySub = document.getElementById('victory-sub');
const vTime = document.getElementById('v-time');
const vHints = document.getElementById('v-hints');
const vMode = document.getElementById('v-mode');
const btnVicDaily = document.getElementById('btn-vic-daily');
const btnVicNext = document.getElementById('btn-vic-next');

// ---- Populate Difficulty Select ----
for (const lvl of DIFFICULTY_LEVELS) {
  const opt = document.createElement('option');
  opt.value = lvl.id;
  opt.textContent = lvl.label;
  cfgDifficulty.appendChild(opt);
}

// ---- Reduced Motion Detection ----
const reducedMotionQuery = window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;
let reducedMotion = reducedMotionQuery ? reducedMotionQuery.matches : false;

// ---- Game State ----
const particles = new ParticleSystem();
particles.setReducedMotion(reducedMotion);

const state = {
  difficulty: 'grade-10',
  difficultyMeta: DIFFICULTY_LEVELS[7],
  mode: 'classic', // 'classic' | 'prism'
  sizeChoice: 'auto', // 'auto' | '4' | '6' | '9'
  classicMode: false, // ?classic=1 pure 9x9 Classic Gemdoku
  daily: false,
  seed: '',
  showNumbers: false,
  highlightErrors: true,

  // Active puzzle
  puzzle: null,
  size: 9,
  grid: [],
  notes: [], // array of Set<number>
  conflicts: new Set(),
  selectedCell: -1,
  paintGem: -1, // active gem for quick-stamp mode
  notesMode: false,
  hintCell: -1,
  hintsUsed: 0,
  solved: false,

  // Undo/Redo stacks
  undoStack: [],
  redoStack: [],

  // Animation states
  popAnims: new Map(), // cellIdx -> { start, duration }
  glintCell: -1,
  glintStart: 0,
  nextGlintAt: 1.8,

  // Timer
  elapsedSec: 0,
  lastTickMs: 0,

  // Layout geometry
  boardPx: 480,
  cellPx: 50,
  padPx: 8,
};

// ---- Subsystems: Audio, Theme, Difficulty ----
let rafId = 0;
let lastFrameMs = performance.now();

const audio = new GemAudio((prefs) => {
  const muted = prefs.muted || prefs.sfxMuted;
  btnSound.textContent = muted ? '🔇' : '🔊';
  btnSound.setAttribute('aria-pressed', String(!muted));
});

initThemeSync({
  gameId: 'gemdoku',
  onApply: () => {
    requestRender();
  },
});

const difficultySync = createDifficultySync({
  onApply: (level, meta) => {
    state.difficulty = level.id;
    state.difficultyMeta = level;
    diffBadgeEl.textContent = level.shortLabel || level.label;
    diffBadgeEl.title = `Difficulty: ${level.label}`;
    if (meta.source !== 'boot' && meta.source !== 'url' && state.puzzle) {
      startNewPuzzle({ keepSeed: false });
    }
  },
});

// ---- Helpers ----
function resolveEffectiveSize() {
  if (state.classicMode) return 9;
  if (state.sizeChoice !== 'auto') return Number(state.sizeChoice);
  const preset = DIFFICULTY_PRESETS[state.difficulty] || DIFFICULTY_PRESETS['grade-10'];
  return preset.defaultSize || 9;
}

function resolveEffectiveMode() {
  return state.classicMode ? 'classic' : state.mode;
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function syncUrl() {
  urlSettings.write({
    mode: state.classicMode ? 'classic' : state.mode,
    size: state.classicMode ? 'auto' : state.sizeChoice,
    classic: state.classicMode,
    seed: state.daily ? '' : state.seed,
    daily: state.daily,
    nums: state.showNumbers,
    errors: state.highlightErrors,
  });
}

function updateTopbarUi() {
  const effMode = resolveEffectiveMode();
  const isClassic = effMode === 'classic';
  btnClassicEl.textContent = state.classicMode ? 'Classic 9×9' : isClassic ? 'Classic' : 'Prism';
  btnClassicEl.dataset.classic = String(isClassic);
  btnClassicEl.setAttribute('aria-pressed', String(isClassic));

  modeLegendEl.hidden = effMode !== 'prism';

  const filled = state.grid.filter((v) => v >= 0).length;
  statProgressEl.textContent = `${filled}/${state.size * state.size}`;
  statTimerEl.textContent = formatTime(state.elapsedSec);

  btnUndo.disabled = state.undoStack.length === 0 || state.solved;
  btnRedo.disabled = state.redoStack.length === 0 || state.solved;
  btnNotes.setAttribute('aria-pressed', String(state.notesMode));
  btnNumbers.setAttribute('aria-pressed', String(state.showNumbers));
}

function showHintMessage(msg) {
  if (!msg) {
    hintBannerEl.hidden = true;
    hintBannerEl.textContent = '';
    return;
  }
  hintBannerEl.textContent = msg;
  hintBannerEl.hidden = false;
}

// ---- Gem Tray Rendering ----
function renderGemTray() {
  const size = state.size;
  const effMode = resolveEffectiveMode();
  gemTrayEl.dataset.size = String(size);
  gemTrayEl.innerHTML = '';

  const counts = new Array(size).fill(0);
  for (const v of state.grid) {
    if (v >= 0 && v < size) counts[v]++;
  }

  for (let g = 0; g < size; g++) {
    const def = getGemDef(g, effMode, size);
    const remaining = Math.max(0, size - counts[g]);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gem-btn';
    btn.dataset.gem = String(g);
    btn.title = `${def.name} (Key ${g + 1}) — ${remaining} left`;
    btn.setAttribute('aria-label', `${def.name}, ${remaining} remaining`);
    if (state.paintGem === g) btn.classList.add('is-active');
    if (remaining === 0) btn.classList.add('is-complete');

    const img = document.createElement('img');
    img.src = getGemDataUrl(def, 84, state.showNumbers);
    img.alt = def.name;
    btn.appendChild(img);

    const keySpan = document.createElement('span');
    keySpan.className = 'gem-key';
    keySpan.textContent = String(g + 1);
    btn.appendChild(keySpan);

    const cntSpan = document.createElement('span');
    cntSpan.className = 'gem-count';
    cntSpan.textContent = remaining === 0 ? '✓' : String(remaining);
    btn.appendChild(cntSpan);

    // Click to place into selected cell or toggle paint mode
    btn.addEventListener('click', () => {
      if (state.solved) return;
      if (state.selectedCell >= 0 && state.puzzle.givens[state.selectedCell] < 0) {
        applyGemToCell(state.selectedCell, g);
      } else {
        state.paintGem = state.paintGem === g ? -1 : g;
        audio.playSelect(true);
        renderGemTray();
        requestRender();
      }
    });

    // Double-click locks Gem Paint mode for rapid stamping
    btn.addEventListener('dblclick', (e) => {
      e.preventDefault();
      if (state.solved) return;
      state.paintGem = state.paintGem === g ? -1 : g;
      state.selectedCell = -1;
      audio.playSelect(true);
      renderGemTray();
      requestRender();
    });

    // Drag-and-drop support from tray to canvas
    btn.draggable = true;
    btn.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', String(g));
      e.dataTransfer.effectAllowed = 'copy';
    });

    gemTrayEl.appendChild(btn);
  }
}

function updateGemTrayCounts() {
  const size = state.size;
  const counts = new Array(size).fill(0);
  for (const v of state.grid) {
    if (v >= 0 && v < size) counts[v]++;
  }
  const btns = gemTrayEl.querySelectorAll('.gem-btn');
  btns.forEach((btn) => {
    const g = Number(btn.dataset.gem);
    const remaining = Math.max(0, size - counts[g]);
    btn.classList.toggle('is-active', state.paintGem === g);
    btn.classList.toggle('is-complete', remaining === 0);
    const cntSpan = btn.querySelector('.gem-count');
    if (cntSpan) cntSpan.textContent = remaining === 0 ? '✓' : String(remaining);
  });
}

// ---- Puzzle Lifecycle ----
function startNewPuzzle({ keepSeed = false, daily = false } = {}) {
  state.daily = Boolean(daily);
  if (state.daily) {
    state.seed = getDailySeed();
  } else if (!keepSeed || !state.seed) {
    state.seed = randomSeedCode();
  }

  const size = resolveEffectiveSize();
  const effMode = resolveEffectiveMode();
  const puzzle = generatePuzzle({
    size,
    difficulty: state.difficulty,
    mode: effMode,
    seed: state.seed,
  });

  state.puzzle = puzzle;
  state.size = size;
  state.grid = puzzle.givens.slice();
  state.notes = Array.from({ length: size * size }, () => new Set());
  state.conflicts = new Set();
  state.selectedCell = -1;
  state.paintGem = -1;
  state.hintCell = -1;
  state.hintsUsed = 0;
  state.solved = false;
  state.undoStack = [];
  state.redoStack = [];
  state.popAnims.clear();
  state.elapsedSec = 0;
  state.lastTickMs = performance.now();

  showHintMessage('');
  closeAllModals();
  syncUrl();
  resizeBoard();
  renderGemTray();
  updateTopbarUi();
  requestRender();
}

// ---- Moves, Undo, Redo, Notes, Hints ----
function snapshotCell(idx) {
  return {
    idx,
    val: state.grid[idx],
    notes: Array.from(state.notes[idx]),
  };
}

function recordUndo(changes) {
  state.undoStack.push(changes);
  if (state.undoStack.length > 200) state.undoStack.shift();
  state.redoStack.length = 0;
}

function applyGemToCell(idx, gemId) {
  if (idx < 0 || idx >= state.grid.length) return;
  if (state.puzzle.givens[idx] >= 0 || state.solved) return;

  const effMode = resolveEffectiveMode();
  const partialClues = effMode === 'prism' ? state.puzzle.partialClues : null;

  if (state.notesMode) {
    // Toggle candidate pencil mark
    const before = snapshotCell(idx);
    if (state.grid[idx] >= 0) {
      state.grid[idx] = -1;
    }
    if (state.notes[idx].has(gemId)) {
      state.notes[idx].delete(gemId);
    } else {
      state.notes[idx].add(gemId);
    }
    const after = snapshotCell(idx);
    recordUndo([{ before, after }]);
    state.conflicts = findConflicts(state.grid, state.size, partialClues);
    audio.playSelect(true);
    updateTopbarUi();
    updateGemTrayCounts();
    requestRender();
    return;
  }

  // Standard gem placement (clicking same gem removes it)
  const prevVal = state.grid[idx];
  const nextVal = prevVal === gemId ? -1 : gemId;
  const changes = [];
  const mainBefore = snapshotCell(idx);

  state.grid[idx] = nextVal;
  if (nextVal >= 0) {
    state.notes[idx].clear();
  }
  changes.push({ before: mainBefore, after: snapshotCell(idx) });

  // Auto-prune conflicting pencil marks in same row, col, and box
  if (nextVal >= 0) {
    const r = Math.floor(idx / state.size);
    const c = idx % state.size;
    const cfg = BOARD_CONFIGS[state.size];
    const br = Math.floor(r / cfg.boxRows) * cfg.boxRows;
    const bc = Math.floor(c / cfg.boxCols) * cfg.boxCols;
    const peers = new Set();
    for (let i = 0; i < state.size; i++) {
      peers.add(r * state.size + i);
      peers.add(i * state.size + c);
    }
    for (let dr = 0; dr < cfg.boxRows; dr++) {
      for (let dc = 0; dc < cfg.boxCols; dc++) {
        peers.add((br + dr) * state.size + (bc + dc));
      }
    }
    peers.delete(idx);
    for (const p of peers) {
      if (state.notes[p].has(nextVal)) {
        const pb = snapshotCell(p);
        state.notes[p].delete(nextVal);
        changes.push({ before: pb, after: snapshotCell(p) });
      }
    }
  }

  recordUndo(changes);
  state.hintCell = -1;
  showHintMessage('');
  state.conflicts = findConflicts(state.grid, state.size, partialClues);

  if (nextVal >= 0) {
    state.popAnims.set(idx, { start: performance.now(), duration: 240 });
    const { cx, cy } = getCellCenter(idx);
    const def = getGemDef(nextVal, effMode, state.size);

    if (state.conflicts.has(idx)) {
      audio.playConflict();
    } else {
      particles.burst(cx, cy, def.light, 14);
      const r = Math.floor(idx / state.size);
      const c = idx % state.size;
      const completed = getCompletedUnits(state.grid, state.size, r, c, partialClues);
      if (isBoardSolved(state.grid, state.size, partialClues)) {
        handleVictory();
      } else if (completed.length > 0) {
        for (const u of completed) particles.addUnitWave(u.cells);
        audio.playUnitComplete();
      } else {
        audio.playPlace(nextVal);
      }
    }
  } else {
    audio.playErase();
  }

  updateTopbarUi();
  updateGemTrayCounts();
  requestRender();
}

function eraseCell(idx) {
  if (idx < 0 || state.puzzle.givens[idx] >= 0 || state.solved) return;
  if (state.grid[idx] < 0 && state.notes[idx].size === 0) return;

  const before = snapshotCell(idx);
  state.grid[idx] = -1;
  state.notes[idx].clear();
  recordUndo([{ before, after: snapshotCell(idx) }]);

  const effMode = resolveEffectiveMode();
  state.conflicts = findConflicts(
    state.grid,
    state.size,
    effMode === 'prism' ? state.puzzle.partialClues : null
  );
  audio.playErase();
  updateTopbarUi();
  updateGemTrayCounts();
  requestRender();
}

function undo() {
  if (state.undoStack.length === 0 || state.solved) return;
  const changes = state.undoStack.pop();
  for (let i = changes.length - 1; i >= 0; i--) {
    const { before } = changes[i];
    state.grid[before.idx] = before.val;
    state.notes[before.idx] = new Set(before.notes);
  }
  state.redoStack.push(changes);
  const effMode = resolveEffectiveMode();
  state.conflicts = findConflicts(
    state.grid,
    state.size,
    effMode === 'prism' ? state.puzzle.partialClues : null
  );
  audio.playSelect(false);
  updateTopbarUi();
  updateGemTrayCounts();
  requestRender();
}

function redo() {
  if (state.redoStack.length === 0 || state.solved) return;
  const changes = state.redoStack.pop();
  for (const { after } of changes) {
    state.grid[after.idx] = after.val;
    state.notes[after.idx] = new Set(after.notes);
  }
  state.undoStack.push(changes);
  const effMode = resolveEffectiveMode();
  state.conflicts = findConflicts(
    state.grid,
    state.size,
    effMode === 'prism' ? state.puzzle.partialClues : null
  );
  audio.playSelect(true);
  updateTopbarUi();
  updateGemTrayCounts();
  requestRender();
}

function triggerHint() {
  if (state.solved) return;
  const effMode = resolveEffectiveMode();
  const partialClues = effMode === 'prism' ? state.puzzle.partialClues : null;
  const hint = findSmartHint(state.grid, state.puzzle.solution, state.size, partialClues);
  if (!hint) return;

  state.hintsUsed++;
  state.selectedCell = hint.index;
  state.hintCell = hint.index;
  const def = getGemDef(hint.gem, effMode, state.size);

  // Place the hinted gem automatically so the player keeps momentum
  const prevNotes = state.notesMode;
  state.notesMode = false;
  if (state.grid[hint.index] === hint.gem) {
    state.grid[hint.index] = -1; // force re-place if somehow identical
  }
  applyGemToCell(hint.index, hint.gem);
  state.notesMode = prevNotes;
  state.hintCell = hint.index;
  showHintMessage(`✦ ${def.name}: ${hint.reason}`);
  updateTopbarUi();
}

function handleVictory() {
  state.solved = true;
  state.selectedCell = -1;
  state.paintGem = -1;
  audio.playVictory();

  const effMode = resolveEffectiveMode();
  const colors = Array.from({ length: state.size }, (_, g) => getGemDef(g, effMode, state.size).light);
  particles.celebrate(state.boardPx, state.boardPx, colors);

  vTime.textContent = formatTime(state.elapsedSec);
  vHints.textContent = String(state.hintsUsed);
  vMode.textContent = state.classicMode
    ? 'Classic 9×9'
    : effMode === 'prism'
      ? `Prism ${state.size}×${state.size}`
      : `Classic ${state.size}×${state.size}`;
  victorySub.textContent = state.daily
    ? `Daily Puzzle (${state.seed}) gleaming in full harmony!`
    : `Seed ${state.seed} solved — every row, column, and box sparkles.`;

  setTimeout(() => {
    if (state.solved) openModal(modalVictory);
  }, reducedMotion ? 80 : 650);
}

// ---- Canvas Sizing & Coordinate Mapping ----
function resizeBoard() {
  const rect = boardStage.getBoundingClientRect();
  const availW = Math.max(240, rect.width - 24);
  const availH = Math.max(240, rect.height - 44);
  const target = Math.floor(Math.min(availW, availH, 600));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  state.boardPx = target;
  state.padPx = Math.max(6, Math.round(target * 0.018));
  state.cellPx = (target - state.padPx * 2) / state.size;

  canvas.style.width = `${target}px`;
  canvas.style.height = `${target}px`;
  canvas.width = Math.round(target * dpr);
  canvas.height = Math.round(target * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  requestRender();
}

function getCellCenter(idx) {
  const r = Math.floor(idx / state.size);
  const c = idx % state.size;
  return {
    cx: state.padPx + (c + 0.5) * state.cellPx,
    cy: state.padPx + (r + 0.5) * state.cellPx,
  };
}

function hitTestCell(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left - state.padPx;
  const y = clientY - rect.top - state.padPx;
  const c = Math.floor(x / state.cellPx);
  const r = Math.floor(y / state.cellPx);
  if (r < 0 || r >= state.size || c < 0 || c >= state.size) return -1;
  return r * state.size + c;
}

// ---- Canvas Board Rendering ----
function requestRender() {
  if (!rafId) {
    rafId = requestAnimationFrame(renderLoop);
  }
}

function renderLoop(now) {
  rafId = 0;
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
  lastFrameMs = now;

  // Update timer
  if (!state.solved && state.puzzle && isNoModalOpen()) {
    state.elapsedSec += (now - state.lastTickMs) / 1000;
    const formatted = formatTime(state.elapsedSec);
    if (statTimerEl.textContent !== formatted) {
      statTimerEl.textContent = formatted;
    }
  }
  state.lastTickMs = now;

  // Update particles & occasional ambient gem glint
  particles.update(dt);

  if (!reducedMotion && state.puzzle) {
    state.nextGlintAt -= dt;
    if (state.nextGlintAt <= 0) {
      const filled = [];
      for (let i = 0; i < state.grid.length; i++) {
        if (state.grid[i] >= 0) filled.push(i);
      }
      if (filled.length > 0) {
        state.glintCell = filled[Math.floor(Math.random() * filled.length)];
        state.glintStart = now;
      }
      state.nextGlintAt = 1.6 + Math.random() * 2.2;
    }
  }

  drawBoard(now);

  // Continue animation loop while active effects or timer are running
  const needsAnim =
    particles.hasActive() ||
    state.popAnims.size > 0 ||
    (!reducedMotion && state.glintCell >= 0 && now - state.glintStart < 650) ||
    !state.solved;
  if (needsAnim) {
    rafId = requestAnimationFrame(renderLoop);
  }
}

function drawBoard(now) {
  if (!state.puzzle) return;
  const { size, boardPx, padPx, cellPx } = state;
  const cfg = BOARD_CONFIGS[size];
  const effMode = resolveEffectiveMode();
  const partialClues = effMode === 'prism' ? state.puzzle.partialClues : null;

  // Deep obsidian jewel-box velvet backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, boardPx, boardPx);
  bgGrad.addColorStop(0, '#141a2e');
  bgGrad.addColorStop(0.5, '#0e1324');
  bgGrad.addColorStop(1, '#171c32');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, boardPx, boardPx);

  const selR = state.selectedCell >= 0 ? Math.floor(state.selectedCell / size) : -1;
  const selC = state.selectedCell >= 0 ? state.selectedCell % size : -1;
  const selBoxR = selR >= 0 ? Math.floor(selR / cfg.boxRows) : -1;
  const selBoxC = selC >= 0 ? Math.floor(selC / cfg.boxCols) : -1;
  const highlightGem =
    state.paintGem >= 0
      ? state.paintGem
      : state.selectedCell >= 0
        ? state.grid[state.selectedCell]
        : -1;

  // Draw sockets
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      const x = padPx + c * cellPx;
      const y = padPx + r * cellPx;
      const isGiven = state.puzzle.givens[idx] >= 0;
      const isSel = idx === state.selectedCell;
      const isPeer =
        selR >= 0 &&
        (r === selR ||
          c === selC ||
          (Math.floor(r / cfg.boxRows) === selBoxR && Math.floor(c / cfg.boxCols) === selBoxC));
      const isSameGem = highlightGem >= 0 && state.grid[idx] === highlightGem;
      const isConflict = state.highlightErrors && state.conflicts.has(idx);
      const isHint = idx === state.hintCell;
      const waveGlow = particles.getCellWaveGlow(idx);

      // Subtle checkerboard box tint
      const boxParity = (Math.floor(r / cfg.boxRows) + Math.floor(c / cfg.boxCols)) % 2;
      let fill = boxParity === 0 ? 'rgba(255, 255, 255, 0.03)' : 'rgba(130, 160, 255, 0.055)';
      if (isPeer) fill = 'rgba(120, 170, 255, 0.13)';
      if (isSameGem) fill = 'rgba(245, 200, 91, 0.22)';
      if (isSel) fill = 'rgba(245, 200, 91, 0.30)';
      if (isHint) fill = 'rgba(80, 240, 180, 0.24)';
      if (isConflict) fill = 'rgba(255, 52, 82, 0.30)';

      // Recessed socket cavity
      const inset = Math.max(1.5, cellPx * 0.055);
      const rx = x + inset;
      const ry = y + inset;
      const rw = cellPx - inset * 2;
      const rh = cellPx - inset * 2;
      const rad = Math.max(4, cellPx * 0.13);

      roundRect(ctx, rx, ry, rw, rh, rad);
      ctx.fillStyle = fill;
      ctx.fill();

      // Ornate gold bezel for pre-filled given gems vs sleek recessed socket for empty/player cells
      if (isGiven) {
        ctx.strokeStyle = 'rgba(245, 200, 91, 0.32)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        // Tiny corner bezel prongs
        const pOff = Math.max(3, cellPx * 0.11);
        ctx.fillStyle = 'rgba(245, 200, 91, 0.55)';
        ctx.fillRect(rx + 2, ry + 2, pOff * 0.5, 1.5);
        ctx.fillRect(rx + rw - 2 - pOff * 0.5, ry + 2, pOff * 0.5, 1.5);
        ctx.fillRect(rx + 2, ry + rh - 3.5, pOff * 0.5, 1.5);
        ctx.fillRect(rx + rw - 2 - pOff * 0.5, ry + rh - 3.5, pOff * 0.5, 1.5);
      } else {
        ctx.strokeStyle = isSel
          ? '#f5c85b'
          : isConflict
            ? '#ff4d6d'
            : 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = isSel || isConflict ? 2 : 1;
        ctx.stroke();
      }

      // Completion shimmer wave glow
      if (waveGlow > 0.01) {
        roundRect(ctx, rx, ry, rw, rh, rad);
        ctx.fillStyle = `rgba(255, 232, 145, ${(waveGlow * 0.45).toFixed(3)})`;
        ctx.fill();
      }

      const cx = x + cellPx / 2;
      const cy = y + cellPx / 2;
      const val = state.grid[idx];

      if (val >= 0) {
        // Compute seat-in pop scale animation
        let scale = 1;
        const anim = state.popAnims.get(idx);
        if (anim) {
          const t = (now - anim.start) / anim.duration;
          if (t >= 1 || reducedMotion) {
            state.popAnims.delete(idx);
          } else {
            // Elastic spring overshoot
            scale = 0.65 + 0.35 * (1 + Math.sin(t * Math.PI) * 0.32);
          }
        }

        // Occasional ambient sparkle glint
        let shimmer = waveGlow;
        if (!reducedMotion && idx === state.glintCell) {
          const gt = (now - state.glintStart) / 600;
          if (gt >= 0 && gt <= 1) {
            shimmer = Math.max(shimmer, Math.sin(gt * Math.PI));
          }
        }

        const def = getGemDef(val, effMode, size);
        drawGem(ctx, def, cx, cy, cellPx * 0.37 * scale, {
          locked: isGiven,
          shimmer,
          showNumber: state.showNumbers,
        });
      } else {
        // Draw Prism partial clue if present
        if (partialClues && partialClues[idx]) {
          drawPartialClue(ctx, partialClues[idx], cx, cy, cellPx * 0.36);
        }

        // Draw miniature pencil-mark candidate gems
        const noteSet = state.notes[idx];
        if (noteSet && noteSet.size > 0) {
          const cols = size === 4 ? 2 : 3;
          const rows = size === 4 ? 2 : size === 6 ? 2 : 3;
          const subW = (cellPx - inset * 2.5) / cols;
          const subH = (cellPx - inset * 2.5) / rows;
          const miniR = Math.min(subW, subH) * 0.38;

          for (const g of noteSet) {
            const nr = Math.floor(g / cols);
            const nc = g % cols;
            const ncx = x + inset * 1.25 + (nc + 0.5) * subW;
            const ncy = y + inset * 1.25 + (nr + 0.5) * subH;
            const def = getGemDef(g, effMode, size);
            drawGem(ctx, def, ncx, ncy, miniR, { mini: true, alpha: 0.92 });
          }
        }
      }
    }
  }

  // Draw crisp golden sub-box dividers
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 200, 91, 0.52)';
  ctx.lineWidth = 2.2;
  for (let r = cfg.boxRows; r < size; r += cfg.boxRows) {
    const y = padPx + r * cellPx;
    ctx.beginPath();
    ctx.moveTo(padPx, y);
    ctx.lineTo(boardPx - padPx, y);
    ctx.stroke();
  }
  for (let c = cfg.boxCols; c < size; c += cfg.boxCols) {
    const x = padPx + c * cellPx;
    ctx.beginPath();
    ctx.moveTo(x, padPx);
    ctx.lineTo(x, boardPx - padPx);
    ctx.stroke();
  }
  ctx.restore();

  // Draw sparkle particles on top
  particles.draw(ctx);
}

function roundRect(ctx2d, x, y, w, h, r) {
  ctx2d.beginPath();
  ctx2d.moveTo(x + r, y);
  ctx2d.arcTo(x + w, y, x + w, y + h, r);
  ctx2d.arcTo(x + w, y + h, x, y + h, r);
  ctx2d.arcTo(x, y + h, x, y, r);
  ctx2d.arcTo(x, y, x + w, y, r);
  ctx2d.closePath();
}

// ---- Modals ----
function isNoModalOpen() {
  return modalSettings.hidden && modalHelp.hidden && modalVictory.hidden;
}

function openModal(el) {
  closeAllModals();
  el.hidden = false;
  const focusable = el.querySelector('button, select, input');
  if (focusable) focusable.focus();
}

function closeAllModals() {
  modalSettings.hidden = true;
  modalHelp.hidden = true;
  modalVictory.hidden = true;
}

function openSettingsModal() {
  cfgMode.value = state.mode;
  cfgDifficulty.value = state.difficulty;
  cfgSize.value = state.sizeChoice;
  cfgSeed.value = state.seed;
  cfgClassic.checked = state.classicMode;
  cfgErrors.checked = state.highlightErrors;
  cfgNumbers.checked = state.showNumbers;
  openModal(modalSettings);
}

// ---- Event Listeners ----
canvas.addEventListener('pointerdown', (e) => {
  const idx = hitTestCell(e.clientX, e.clientY);
  if (idx < 0) return;
  canvas.focus({ preventScroll: true });

  if (state.paintGem >= 0 && state.puzzle.givens[idx] < 0 && !state.solved) {
    state.selectedCell = idx;
    applyGemToCell(idx, state.paintGem);
    return;
  }

  state.selectedCell = idx;
  audio.playSelect(false);
  requestRender();
});

canvas.addEventListener('dragover', (e) => {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
});

canvas.addEventListener('drop', (e) => {
  e.preventDefault();
  const gemId = Number(e.dataTransfer.getData('text/plain'));
  const idx = hitTestCell(e.clientX, e.clientY);
  if (Number.isInteger(gemId) && gemId >= 0 && gemId < state.size && idx >= 0) {
    state.selectedCell = idx;
    applyGemToCell(idx, gemId);
  }
});

// Keyboard Controls (including Escape for modal dismiss / deselect)
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!isNoModalOpen()) {
      closeAllModals();
      e.preventDefault();
      return;
    }
    state.selectedCell = -1;
    state.paintGem = -1;
    showHintMessage('');
    updateGemTrayCounts();
    requestRender();
    return;
  }

  if (!isNoModalOpen()) return;
  if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

  const key = e.key;
  if (key >= '1' && key <= String(state.size)) {
    const gemId = Number(key) - 1;
    if (state.selectedCell >= 0) {
      if (e.shiftKey) {
        const prev = state.notesMode;
        state.notesMode = true;
        applyGemToCell(state.selectedCell, gemId);
        state.notesMode = prev;
      } else {
        applyGemToCell(state.selectedCell, gemId);
      }
    } else {
      state.paintGem = state.paintGem === gemId ? -1 : gemId;
      updateGemTrayCounts();
      requestRender();
    }
    e.preventDefault();
    return;
  }

  if (key === 'Backspace' || key === 'Delete' || key === '0') {
    if (state.selectedCell >= 0) eraseCell(state.selectedCell);
    e.preventDefault();
    return;
  }

  if (key === 'n' || key === 'N') {
    state.notesMode = !state.notesMode;
    audio.playSelect(state.notesMode);
    updateTopbarUi();
    return;
  }

  if (key === 'h' || key === 'H') {
    triggerHint();
    return;
  }

  if ((key === 'z' || key === 'Z') && !e.shiftKey) {
    undo();
    return;
  }

  if (key === 'y' || key === 'Y' || ((key === 'z' || key === 'Z') && e.shiftKey)) {
    redo();
    return;
  }

  if (key === '#') {
    state.showNumbers = !state.showNumbers;
    syncUrl();
    renderGemTray();
    updateTopbarUi();
    requestRender();
    return;
  }

  // Arrow key navigation on the board
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
    e.preventDefault();
    if (state.selectedCell < 0) {
      state.selectedCell = 0;
    } else {
      let r = Math.floor(state.selectedCell / state.size);
      let c = state.selectedCell % state.size;
      if (key === 'ArrowUp') r = (r - 1 + state.size) % state.size;
      if (key === 'ArrowDown') r = (r + 1) % state.size;
      if (key === 'ArrowLeft') c = (c - 1 + state.size) % state.size;
      if (key === 'ArrowRight') c = (c + 1) % state.size;
      state.selectedCell = r * state.size + c;
    }
    audio.playSelect(false);
    requestRender();
  }
});

// Topbar & Tool Buttons
btnClassicEl.addEventListener('click', () => {
  if (state.classicMode) {
    state.classicMode = false;
    state.mode = 'prism';
  } else {
    state.mode = state.mode === 'classic' ? 'prism' : 'classic';
  }
  startNewPuzzle({ keepSeed: true, daily: state.daily });
});

btnDaily.addEventListener('click', () => startNewPuzzle({ daily: true }));
btnNew.addEventListener('click', () => startNewPuzzle({ keepSeed: false, daily: false }));
btnSettings.addEventListener('click', openSettingsModal);
btnSound.addEventListener('click', () => audio.toggleMute());
btnHelp.addEventListener('click', () => openModal(modalHelp));

btnUndo.addEventListener('click', undo);
btnRedo.addEventListener('click', redo);
btnNotes.addEventListener('click', () => {
  state.notesMode = !state.notesMode;
  audio.playSelect(state.notesMode);
  updateTopbarUi();
});
btnErase.addEventListener('click', () => eraseCell(state.selectedCell));
btnHint.addEventListener('click', triggerHint);
btnNumbers.addEventListener('click', () => {
  state.showNumbers = !state.showNumbers;
  syncUrl();
  renderGemTray();
  updateTopbarUi();
  requestRender();
});

btnRandSeed.addEventListener('click', () => {
  cfgSeed.value = randomSeedCode();
});

btnApplySettings.addEventListener('click', () => {
  const newDiff = cfgDifficulty.value;
  state.mode = cfgMode.value;
  state.sizeChoice = cfgSize.value;
  state.classicMode = cfgClassic.checked;
  state.highlightErrors = cfgErrors.checked;
  state.showNumbers = cfgNumbers.checked;
  const typedSeed = cfgSeed.value.trim();
  const seedChanged = typedSeed && typedSeed !== state.seed;
  if (typedSeed) state.seed = typedSeed;

  if (newDiff !== state.difficulty) {
    difficultySync.set(newDiff);
  } else {
    startNewPuzzle({ keepSeed: Boolean(seedChanged || typedSeed), daily: false });
  }
});

btnVicDaily.addEventListener('click', () => startNewPuzzle({ daily: true }));
btnVicNext.addEventListener('click', () => startNewPuzzle({ keepSeed: false, daily: false }));

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', closeAllModals);
});

[modalSettings, modalHelp, modalVictory].forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeAllModals();
  });
});

window.addEventListener('resize', resizeBoard);
if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
  reducedMotionQuery.addEventListener('change', (e) => {
    reducedMotion = e.matches;
    particles.setReducedMotion(reducedMotion);
  });
}

// ---- Boot ----
function boot() {
  const initialDiff = difficultySync.getInfo();
  state.difficulty = initialDiff.id;
  state.difficultyMeta = initialDiff;

  const fromUrl = urlSettings.read();
  state.mode = fromUrl.mode;
  state.sizeChoice = fromUrl.size;
  state.classicMode = fromUrl.classic;
  state.daily = fromUrl.daily;
  state.seed = fromUrl.seed || (fromUrl.daily ? getDailySeed() : randomSeedCode());
  state.showNumbers = fromUrl.nums;
  state.highlightErrors = fromUrl.errors;

  startNewPuzzle({ keepSeed: true, daily: state.daily });
}

// Read-only inspection hook for automated E2E demos & tests
window.__gemdoku = Object.freeze({
  getState: () => ({
    size: state.size,
    mode: resolveEffectiveMode(),
    classicMode: state.classicMode,
    difficulty: state.difficulty,
    seed: state.seed,
    daily: state.daily,
    showNumbers: state.showNumbers,
    highlightErrors: state.highlightErrors,
    notesMode: state.notesMode,
    selectedCell: state.selectedCell,
    paintGem: state.paintGem,
    hintCell: state.hintCell,
    hintsUsed: state.hintsUsed,
    solved: state.solved,
    grid: state.grid.slice(),
    givens: state.puzzle ? state.puzzle.givens.slice() : [],
    solution: state.puzzle ? state.puzzle.solution.slice() : [],
    partialClues:
      state.puzzle && state.puzzle.partialClues ? state.puzzle.partialClues.slice() : null,
    conflicts: Array.from(state.conflicts),
    notes: state.notes.map((s) => Array.from(s)),
    boardPx: state.boardPx,
    cellPx: state.cellPx,
    padPx: state.padPx,
  }),
  getCellScreenPos: (idx) => {
    const rect = canvas.getBoundingClientRect();
    const { cx, cy } = getCellCenter(idx);
    return { x: rect.left + cx, y: rect.top + cy };
  },
});

boot();
