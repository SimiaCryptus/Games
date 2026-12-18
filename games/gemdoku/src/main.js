/**
 * Gemdoku — Main Game Controller, 3D Jewel-Box Board Integration,
 * Cell Popout (Place & Cross-Off Possibles), Zoom & Resize Controls.
 */

import {
  BOARD_CONFIGS,
  DIFFICULTY_PRESETS,
  findConflicts,
  findSmartHint,
  generatePuzzle,
  getCandidateMask,
  getCompletedUnits,
  getDailySeed,
  isBoardSolved,
  randomSeedCode,
} from './sudoku.js';
import {
  getGemDataUrl,
  getGemDef,
  getGemShortLabel,
  PRISM_COLORS,
  PRISM_SHAPES,
} from './gems.js';
import { Board3D } from './board3d.js';
import { GemAudio } from './audio.js';
import { createUrlSettings, parsers } from './urlSettings.js';
import { createDifficultySync, DIFFICULTY_LEVELS } from './difficultySync.js';
import { initThemeSync } from './themeSync.js';

// ---- URL Settings Schema ----
function parseSizeParam(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'easy' || s === '2x2x2x2' || s === '4') return '4';
  if (s === 'medium' || s === '6') return '6';
  if (s === 'normal' || s === '3x3x3x3' || s === '9') return '9';
  if (s === 'hard' || s === '4x4x4x4' || s === '16') return '16';
  return 'auto';
}

const urlSettings = createUrlSettings({
  schema: {
    mode: { default: 'classic', parse: parsers.enumOf(['classic', 'prism'], 'classic') },
    size: { default: 'auto', parse: parseSizeParam },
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
const playAreaEl = document.getElementById('play-area');
const jewelFrameEl = document.getElementById('jewel-frame');
const dockSplitterEl = document.getElementById('dock-splitter');
const boardResizeGripEl = document.getElementById('board-resize-grip');
const gemTrayEl = document.getElementById('gem-tray');
const modeLegendEl = document.getElementById('mode-legend');
const hintBannerEl = document.getElementById('hint-banner');

const sizeSegBtns = Array.from(document.querySelectorAll('.size-seg-btn'));
const diffBadgeEl = document.getElementById('diff-badge');
const btnClassicEl = document.getElementById('btn-classic');
const statProgressEl = document.getElementById('stat-progress');
const statTimerEl = document.getElementById('stat-timer');

const btnDaily = document.getElementById('btn-daily');
const btnNew = document.getElementById('btn-new');
const btnSettings = document.getElementById('btn-settings');
const btnSound = document.getElementById('btn-sound');
const btnHelp = document.getElementById('btn-help');

// Viewport 3D / Zoom HUD
const btnZoomOut = document.getElementById('btn-zoom-out');
const btnZoomIn = document.getElementById('btn-zoom-in');
const zoomReadoutEl = document.getElementById('zoom-readout');
const btnViewAngle = document.getElementById('btn-view-angle');
const btnResetView = document.getElementById('btn-reset-view');
const btnExpandBoard = document.getElementById('btn-expand-board');

// Cell Popout
const cellPopoutEl = document.getElementById('cell-popout');
const popoutCoordEl = document.getElementById('popout-coord');
const popoutClueEl = document.getElementById('popout-clue');
const popoutTabPlace = document.getElementById('popout-tab-place');
const popoutTabCross = document.getElementById('popout-tab-cross');
const popoutCloseBtn = document.getElementById('popout-close');
const popoutGridEl = document.getElementById('popout-grid');
const popoutEraseBtn = document.getElementById('popout-erase');
const popoutResetCrossBtn = document.getElementById('popout-reset-cross');
const popoutPossiblesCountEl = document.getElementById('popout-possibles-count');

// Tool bar
const btnUndo = document.getElementById('btn-undo');
const btnRedo = document.getElementById('btn-redo');
const btnNotes = document.getElementById('btn-notes');
const btnErase = document.getElementById('btn-erase');
const btnHint = document.getElementById('btn-hint');
const btnNumbers = document.getElementById('btn-numbers');

// Modals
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
const state = {
  difficulty: 'grade-10',
  difficultyMeta: DIFFICULTY_LEVELS[7],
  mode: 'classic', // 'classic' | 'prism'
  sizeChoice: 'auto', // 'auto' | '4' | '6' | '9' | '16'
  classicMode: false,
  daily: false,
  seed: '',
  showNumbers: false,
  highlightErrors: true,

  // Active puzzle
  puzzle: null,
  size: 9,
  grid: [],
  notes: [], // array of Set<number>
  eliminated: [], // array of Set<number> (crossed-off possibles per cell)
  conflicts: new Set(),
  selectedCell: -1,
  paintGem: -1,
  notesMode: false,
  hintCell: -1,
  hintsUsed: 0,
  solved: false,

  // Popout UI state
  popoutCell: -1,
  popoutMode: 'place', // 'place' | 'cross'
  boardExpanded: false,

  // Undo/Redo stacks
  undoStack: [],
  redoStack: [],

  // Timer
  elapsedSec: 0,
  lastTickMs: 0,
};

// ---- 3D Board Controller ----
let board3d = null;
let rafId = 0;
let lastFrameMs = performance.now();

function initBoard3D() {
  board3d = new Board3D(canvas, {
    onCellClick: (idx) => {
      handleBoardCellClick(idx);
    },
    onCameraMove: () => {
      updateZoomHud();
      if (state.popoutCell >= 0 && !cellPopoutEl.hidden) {
        positionCellPopout(state.popoutCell);
      }
    },
  });
  board3d.setReducedMotion(reducedMotion);
}

// ---- Subsystems: Audio, Theme, Difficulty ----
const audio = new GemAudio((prefs) => {
  const muted = prefs.muted || prefs.sfxMuted;
  btnSound.textContent = muted ? '🔇' : '🔊';
  btnSound.setAttribute('aria-pressed', String(!muted));
});

initThemeSync({
  gameId: 'gemdoku',
  onApply: () => {
    syncBoard3D();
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

function updateZoomHud() {
  if (!board3d) return;
  const pct = Math.round(board3d.getZoom() * 100);
  zoomReadoutEl.textContent = `${pct}%`;
  const is3d = board3d.viewMode === '3d';
  btnViewAngle.textContent = is3d ? '3D' : 'Top';
  btnViewAngle.setAttribute('aria-pressed', String(is3d));
}

function updateTopbarUi() {
  const effMode = resolveEffectiveMode();
  const isClassic = effMode === 'classic';
  btnClassicEl.textContent = state.classicMode ? 'Classic 9×9' : isClassic ? 'Classic' : 'Prism';
  btnClassicEl.dataset.classic = String(isClassic);
  btnClassicEl.setAttribute('aria-pressed', String(isClassic));

  for (const btn of sizeSegBtns) {
    const modeSize = Number(btn.dataset.sizeMode);
    const active = state.size === modeSize;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }

  modeLegendEl.hidden = effMode !== 'prism';

  const filled = state.grid.filter((v) => v >= 0).length;
  statProgressEl.textContent = `${filled}/${state.size * state.size}`;
  statTimerEl.textContent = formatTime(state.elapsedSec);

  btnUndo.disabled = state.undoStack.length === 0 || state.solved;
  btnRedo.disabled = state.redoStack.length === 0 || state.solved;
  btnNotes.setAttribute('aria-pressed', String(state.notesMode));
  btnNumbers.setAttribute('aria-pressed', String(state.showNumbers));
  btnExpandBoard.setAttribute('aria-pressed', String(state.boardExpanded));
  updateZoomHud();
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

function syncBoard3D() {
  if (!board3d || !state.puzzle) return;
  const effMode = resolveEffectiveMode();
  board3d.syncState({
    size: state.size,
    grid: state.grid,
    givens: state.puzzle.givens,
    notes: state.notes,
    eliminated: state.eliminated,
    conflicts: state.conflicts,
    selectedCell: state.selectedCell,
    paintGem: state.paintGem,
    hintCell: state.hintCell,
    effMode,
    partialClues: effMode === 'prism' ? state.puzzle.partialClues : null,
    showNumbers: state.showNumbers,
    highlightErrors: state.highlightErrors,
  });
}

// ---- Cell Popout (Place Gems + Cross Off Possibles) ----
function openCellPopout(idx) {
  if (idx < 0 || !state.puzzle || state.puzzle.givens[idx] >= 0 || state.solved) {
    closeCellPopout();
    return;
  }
  state.popoutCell = idx;
  cellPopoutEl.dataset.size = String(state.size);
  renderCellPopout();
  cellPopoutEl.hidden = false;
  positionCellPopout(idx);
}

function closeCellPopout() {
  state.popoutCell = -1;
  cellPopoutEl.hidden = true;
}

function setPopoutMode(mode) {
  state.popoutMode = mode === 'cross' ? 'cross' : 'place';
  popoutTabPlace.classList.toggle('is-active', state.popoutMode === 'place');
  popoutTabPlace.setAttribute('aria-selected', String(state.popoutMode === 'place'));
  popoutTabCross.classList.toggle('is-active', state.popoutMode === 'cross');
  popoutTabCross.setAttribute('aria-selected', String(state.popoutMode === 'cross'));
  if (state.popoutCell >= 0 && !cellPopoutEl.hidden) {
    renderCellPopout();
  }
}

function positionCellPopout(idx) {
  if (!board3d || cellPopoutEl.hidden) return;
  const pt = board3d.getCellScreenPos(idx);
  const popRect = cellPopoutEl.getBoundingClientRect();
  const pw = popRect.width || (state.size === 16 ? 332 : state.size === 4 ? 244 : 296);
  const ph = popRect.height || 310;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 12;
  const offset = 28;

  // Prefer placing to the right of the cell, then left, then clamped inside viewport
  let left = pt.x + offset;
  if (left + pw > vw - margin) {
    left = pt.x - pw - offset;
  }
  left = Math.max(margin, Math.min(vw - pw - margin, left));

  let top = pt.y - ph * 0.48;
  top = Math.max(margin + 46, Math.min(vh - ph - margin, top));

  cellPopoutEl.style.left = `${Math.round(left)}px`;
  cellPopoutEl.style.top = `${Math.round(top)}px`;
}

function renderCellPopout() {
  const idx = state.popoutCell;
  if (idx < 0 || !state.puzzle) return;

  const size = state.size;
  const effMode = resolveEffectiveMode();
  const partialClues = effMode === 'prism' ? state.puzzle.partialClues : null;
  const r = Math.floor(idx / size);
  const c = idx % size;

  popoutCoordEl.textContent = `R${r + 1} · C${c + 1}`;

  const clue = partialClues ? partialClues[idx] : null;
  if (clue) {
    if (clue.type === 'color') {
      const col = PRISM_COLORS[clue.value % PRISM_COLORS.length];
      popoutClueEl.textContent = `● ${col.name}`;
    } else {
      const shp = PRISM_SHAPES[clue.value % PRISM_SHAPES.length];
      popoutClueEl.textContent = `◇ ${shp.name}`;
    }
    popoutClueEl.hidden = false;
  } else {
    popoutClueEl.hidden = true;
  }

  // Compute legal candidates excluding the current cell's own placed value
  const tempGrid = state.grid.slice();
  tempGrid[idx] = -1;
  const legalMask = getCandidateMask(tempGrid, size, r, c, partialClues);
  const elimSet = state.eliminated[idx];
  const currentVal = state.grid[idx];

  popoutGridEl.innerHTML = '';
  let remainingPossibles = 0;

  for (let g = 0; g < size; g++) {
    const def = getGemDef(g, effMode, size);
    const isCrossed = elimSet.has(g);
    const isPeerUsed = (legalMask & (1 << g)) === 0;
    const isPlaced = currentVal === g;
    if (!isCrossed) remainingPossibles++;

    const tile = document.createElement('div');
    tile.className = 'popout-gem-tile';
    tile.setAttribute('role', 'button');
    tile.setAttribute('tabindex', '0');
    tile.dataset.gem = String(g);
    if (isPlaced) tile.classList.add('is-placed');
    if (isCrossed) tile.classList.add('is-crossed');
    if (isPeerUsed && !isPlaced) tile.classList.add('is-peer-used');

    const actionHint =
      state.popoutMode === 'cross'
        ? isCrossed
          ? 'Click to restore as possible'
          : 'Click to cross off'
        : 'Click to place (right-click or ✕ to cross off)';
    tile.title = `${def.name} (${def.short}) — ${actionHint}`;
    tile.setAttribute('aria-label', `${def.name}${isCrossed ? ' (crossed off)' : ''}`);

    const img = document.createElement('img');
    img.src = getGemDataUrl(def, 72, state.showNumbers);
    img.alt = def.name;
    tile.appendChild(img);

    const keySpan = document.createElement('span');
    keySpan.className = 'popout-gem-key';
    keySpan.textContent = def.short;
    tile.appendChild(keySpan);

    // Quick corner cross-off toggle button on every gem tile
    const quickCross = document.createElement('button');
    quickCross.type = 'button';
    quickCross.className = 'popout-quick-cross';
    quickCross.textContent = isCrossed ? '↺' : '✕';
    quickCross.title = isCrossed ? `Restore ${def.name}` : `Cross off ${def.name}`;
    quickCross.setAttribute('aria-label', isCrossed ? `Restore ${def.name}` : `Cross off ${def.name}`);
    quickCross.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleCrossOff(idx, g);
    });
    tile.appendChild(quickCross);

    const activateTile = () => {
      if (state.popoutMode === 'cross') {
        toggleCrossOff(idx, g);
      } else {
        const prevNotes = state.notesMode;
        state.notesMode = false;
        applyGemToCell(idx, g);
        state.notesMode = prevNotes;
        closeCellPopout();
      }
    };

    tile.addEventListener('click', activateTile);
    tile.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      toggleCrossOff(idx, g);
    });
    tile.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateTile();
      }
    });

    popoutGridEl.appendChild(tile);
  }

  popoutEraseBtn.disabled = currentVal < 0 && state.notes[idx].size === 0;
  popoutResetCrossBtn.disabled = elimSet.size === 0;
  popoutPossiblesCountEl.textContent = `${remainingPossibles} possible`;
}

function toggleCrossOff(idx, gemId) {
  if (idx < 0 || !state.puzzle || state.puzzle.givens[idx] >= 0 || state.solved) return;
  const before = snapshotCell(idx);
  const elimSet = state.eliminated[idx];
  if (elimSet.has(gemId)) {
    elimSet.delete(gemId);
  } else {
    elimSet.add(gemId);
    // If this gem was in explicit notes, also remove it from notes
    state.notes[idx].delete(gemId);
  }
  recordUndo([{ before, after: snapshotCell(idx) }]);
  audio.playSelect(elimSet.has(gemId));
  syncBoard3D();
  updateTopbarUi();
  if (state.popoutCell === idx && !cellPopoutEl.hidden) {
    renderCellPopout();
  }
}

function resetCrossedOff(idx) {
  if (idx < 0 || !state.puzzle || state.puzzle.givens[idx] >= 0 || state.solved) return;
  if (state.eliminated[idx].size === 0) return;
  const before = snapshotCell(idx);
  state.eliminated[idx].clear();
  recordUndo([{ before, after: snapshotCell(idx) }]);
  audio.playSelect(false);
  syncBoard3D();
  updateTopbarUi();
  if (state.popoutCell === idx && !cellPopoutEl.hidden) {
    renderCellPopout();
  }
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
    btn.title = `${def.name} (Key ${def.short}) — ${remaining} left`;
    btn.setAttribute('aria-label', `${def.name}, ${remaining} remaining`);
    if (state.paintGem === g) btn.classList.add('is-active');
    if (remaining === 0) btn.classList.add('is-complete');

    const img = document.createElement('img');
    img.src = getGemDataUrl(def, 84, state.showNumbers);
    img.alt = def.name;
    btn.appendChild(img);

    const keySpan = document.createElement('span');
    keySpan.className = 'gem-key';
    keySpan.textContent = getGemShortLabel(g);
    btn.appendChild(keySpan);

    const cntSpan = document.createElement('span');
    cntSpan.className = 'gem-count';
    cntSpan.textContent = remaining === 0 ? '✓' : String(remaining);
    btn.appendChild(cntSpan);

    btn.addEventListener('click', () => {
      if (state.solved) return;
      if (state.selectedCell >= 0 && state.puzzle.givens[state.selectedCell] < 0) {
        applyGemToCell(state.selectedCell, g);
        if (!state.notesMode) closeCellPopout();
      } else {
        state.paintGem = state.paintGem === g ? -1 : g;
        audio.playSelect(true);
        renderGemTray();
        syncBoard3D();
      }
    });

    btn.addEventListener('dblclick', (e) => {
      e.preventDefault();
      if (state.solved) return;
      state.paintGem = state.paintGem === g ? -1 : g;
      state.selectedCell = -1;
      closeCellPopout();
      audio.playSelect(true);
      renderGemTray();
      syncBoard3D();
    });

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
  state.eliminated = Array.from({ length: size * size }, () => new Set());
  state.conflicts = new Set();
  state.selectedCell = -1;
  state.paintGem = -1;
  state.hintCell = -1;
  state.hintsUsed = 0;
  state.solved = false;
  state.undoStack = [];
  state.redoStack = [];
  state.elapsedSec = 0;
  state.lastTickMs = performance.now();

  closeCellPopout();
  showHintMessage('');
  closeAllModals();
  syncUrl();

  if (board3d) {
    board3d.buildBoard(size, puzzle.givens);
    resizeBoard();
    syncBoard3D();
  }
  renderGemTray();
  updateTopbarUi();
}

// ---- Moves, Undo, Redo, Notes, Hints ----
function snapshotCell(idx) {
  return {
    idx,
    val: state.grid[idx],
    notes: Array.from(state.notes[idx]),
    eliminated: Array.from(state.eliminated[idx]),
  };
}

function recordUndo(changes) {
  state.undoStack.push(changes);
  if (state.undoStack.length > 250) state.undoStack.shift();
  state.redoStack.length = 0;
}

function applyGemToCell(idx, gemId) {
  if (idx < 0 || idx >= state.grid.length) return;
  if (state.puzzle.givens[idx] >= 0 || state.solved) return;

  const effMode = resolveEffectiveMode();
  const partialClues = effMode === 'prism' ? state.puzzle.partialClues : null;

  if (state.notesMode) {
    const before = snapshotCell(idx);
    if (state.grid[idx] >= 0) {
      state.grid[idx] = -1;
    }
    if (state.notes[idx].has(gemId)) {
      state.notes[idx].delete(gemId);
    } else {
      state.notes[idx].add(gemId);
      state.eliminated[idx].delete(gemId);
    }
    const after = snapshotCell(idx);
    recordUndo([{ before, after }]);
    state.conflicts = findConflicts(state.grid, state.size, partialClues);
    audio.playSelect(true);
    syncBoard3D();
    updateTopbarUi();
    updateGemTrayCounts();
    return;
  }

  const prevVal = state.grid[idx];
  const nextVal = prevVal === gemId ? -1 : gemId;
  const changes = [];
  const mainBefore = snapshotCell(idx);

  state.grid[idx] = nextVal;
  if (nextVal >= 0) {
    state.notes[idx].clear();
    state.eliminated[idx].delete(nextVal);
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
    if (board3d) board3d.triggerPop(idx);
    const def = getGemDef(nextVal, effMode, state.size);

    if (state.conflicts.has(idx)) {
      audio.playConflict();
    } else {
      if (board3d) board3d.burst(idx, def.light, 14);
      const r = Math.floor(idx / state.size);
      const c = idx % state.size;
      const completed = getCompletedUnits(state.grid, state.size, r, c, partialClues);
      if (isBoardSolved(state.grid, state.size, partialClues)) {
        handleVictory();
      } else if (completed.length > 0) {
        if (board3d) {
          for (const u of completed) board3d.addUnitWave(u.cells);
        }
        audio.playUnitComplete();
      } else {
        audio.playPlace(nextVal);
      }
    }
  } else {
    audio.playErase();
  }

  syncBoard3D();
  updateTopbarUi();
  updateGemTrayCounts();
  if (state.popoutCell === idx && !cellPopoutEl.hidden) {
    renderCellPopout();
  }
}

function eraseCell(idx) {
  if (idx < 0 || !state.puzzle || state.puzzle.givens[idx] >= 0 || state.solved) return;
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
  syncBoard3D();
  updateTopbarUi();
  updateGemTrayCounts();
  if (state.popoutCell === idx && !cellPopoutEl.hidden) {
    renderCellPopout();
  }
}

function undo() {
  if (state.undoStack.length === 0 || state.solved) return;
  const changes = state.undoStack.pop();
  for (let i = changes.length - 1; i >= 0; i--) {
    const { before } = changes[i];
    state.grid[before.idx] = before.val;
    state.notes[before.idx] = new Set(before.notes);
    state.eliminated[before.idx] = new Set(before.eliminated || []);
  }
  state.redoStack.push(changes);
  const effMode = resolveEffectiveMode();
  state.conflicts = findConflicts(
    state.grid,
    state.size,
    effMode === 'prism' ? state.puzzle.partialClues : null
  );
  audio.playSelect(false);
  syncBoard3D();
  updateTopbarUi();
  updateGemTrayCounts();
  if (state.popoutCell >= 0 && !cellPopoutEl.hidden) renderCellPopout();
}

function redo() {
  if (state.redoStack.length === 0 || state.solved) return;
  const changes = state.redoStack.pop();
  for (const { after } of changes) {
    state.grid[after.idx] = after.val;
    state.notes[after.idx] = new Set(after.notes);
    state.eliminated[after.idx] = new Set(after.eliminated || []);
  }
  state.undoStack.push(changes);
  const effMode = resolveEffectiveMode();
  state.conflicts = findConflicts(
    state.grid,
    state.size,
    effMode === 'prism' ? state.puzzle.partialClues : null
  );
  audio.playSelect(true);
  syncBoard3D();
  updateTopbarUi();
  updateGemTrayCounts();
  if (state.popoutCell >= 0 && !cellPopoutEl.hidden) renderCellPopout();
}

function triggerHint() {
  if (state.solved) return;
  closeCellPopout();
  const effMode = resolveEffectiveMode();
  const partialClues = effMode === 'prism' ? state.puzzle.partialClues : null;
  const hint = findSmartHint(state.grid, state.puzzle.solution, state.size, partialClues);
  if (!hint) return;

  state.hintsUsed++;
  state.selectedCell = hint.index;
  state.hintCell = hint.index;
  const def = getGemDef(hint.gem, effMode, state.size);

  const prevNotes = state.notesMode;
  state.notesMode = false;
  if (state.grid[hint.index] === hint.gem) {
    state.grid[hint.index] = -1;
  }
  applyGemToCell(hint.index, hint.gem);
  state.notesMode = prevNotes;
  state.hintCell = hint.index;
  syncBoard3D();
  showHintMessage(`✦ ${def.name}: ${hint.reason}`);
  updateTopbarUi();
}

function handleVictory() {
  state.solved = true;
  state.selectedCell = -1;
  state.paintGem = -1;
  closeCellPopout();
  audio.playVictory();

  const effMode = resolveEffectiveMode();
  const colors = Array.from({ length: state.size }, (_, g) => getGemDef(g, effMode, state.size).light);
  if (board3d) board3d.celebrate(colors);

  vTime.textContent = formatTime(state.elapsedSec);
  vHints.textContent = String(state.hintsUsed);
  const cfg = BOARD_CONFIGS[state.size];
  const sizeTag = cfg ? cfg.label : `${state.size}×${state.size}`;
  vMode.textContent = state.classicMode
    ? 'Classic 9×9'
    : effMode === 'prism'
      ? `Prism ${sizeTag}`
      : `Classic ${sizeTag}`;
  victorySub.textContent = state.daily
    ? `Daily Puzzle (${state.seed}) gleaming in full harmony!`
    : `Seed ${state.seed} solved — every row, column, and box sparkles.`;

  setTimeout(() => {
    if (state.solved) openModal(modalVictory);
  }, reducedMotion ? 80 : 650);
}

// ---- Board Cell Interaction ----
function handleBoardCellClick(idx) {
  if (idx < 0 || !state.puzzle) return;
  canvas.focus({ preventScroll: true });

  if (state.paintGem >= 0 && state.puzzle.givens[idx] < 0 && !state.solved) {
    state.selectedCell = idx;
    applyGemToCell(idx, state.paintGem);
    return;
  }

  state.selectedCell = idx;
  audio.playSelect(false);
  syncBoard3D();

  // Open cell popout for any editable (non-given) cell
  if (state.puzzle.givens[idx] < 0 && !state.solved) {
    openCellPopout(idx);
  } else {
    closeCellPopout();
  }
}

// ---- Canvas Sizing & Resizable Stage ----
function resizeBoard() {
  if (!board3d) return;
  const rect = jewelFrameEl.getBoundingClientRect();
  const w = Math.max(220, rect.width - 8);
  const h = Math.max(220, rect.height - 8);
  board3d.resize(w, h);
  if (state.popoutCell >= 0 && !cellPopoutEl.hidden) {
    positionCellPopout(state.popoutCell);
  }
}

const resizeObserver = new ResizeObserver(() => {
  resizeBoard();
});
resizeObserver.observe(jewelFrameEl);

// Draggable splitter between board and controls dock (desktop)
let splitterDrag = null;
dockSplitterEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  dockSplitterEl.setPointerCapture(e.pointerId);
  dockSplitterEl.classList.add('is-dragging');
  splitterDrag = { pointerId: e.pointerId };
});

dockSplitterEl.addEventListener('pointermove', (e) => {
  if (!splitterDrag) return;
  const playRect = playAreaEl.getBoundingClientRect();
  const desiredDockW = Math.max(196, Math.min(420, playRect.right - e.clientX - 18));
  playAreaEl.style.setProperty('--dock-width', `${Math.round(desiredDockW)}px`);
});

const endSplitterDrag = () => {
  if (!splitterDrag) return;
  splitterDrag = null;
  dockSplitterEl.classList.remove('is-dragging');
  resizeBoard();
};
dockSplitterEl.addEventListener('pointerup', endSplitterDrag);
dockSplitterEl.addEventListener('pointercancel', endSplitterDrag);

// Corner drag-to-resize grip on jewel-frame
let frameResizeDrag = null;
boardResizeGripEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  boardResizeGripEl.setPointerCapture(e.pointerId);
  const rect = jewelFrameEl.getBoundingClientRect();
  frameResizeDrag = {
    startX: e.clientX,
    startY: e.clientY,
    startW: rect.width,
    startH: rect.height,
  };
});

boardResizeGripEl.addEventListener('pointermove', (e) => {
  if (!frameResizeDrag) return;
  const dx = e.clientX - frameResizeDrag.startX;
  const dy = e.clientY - frameResizeDrag.startY;
  const parentRect = jewelFrameEl.parentElement.getBoundingClientRect();
  const nextW = Math.max(260, Math.min(parentRect.width, frameResizeDrag.startW + dx));
  const nextH = Math.max(260, Math.min(parentRect.height, frameResizeDrag.startH + dy));
  jewelFrameEl.style.width = `${Math.round(nextW)}px`;
  jewelFrameEl.style.height = `${Math.round(nextH)}px`;
});

const endFrameResize = () => {
  if (!frameResizeDrag) return;
  frameResizeDrag = null;
  resizeBoard();
};
boardResizeGripEl.addEventListener('pointerup', endFrameResize);
boardResizeGripEl.addEventListener('pointercancel', endFrameResize);

// Double-click corner grip to restore full auto-fill size
boardResizeGripEl.addEventListener('dblclick', () => {
  jewelFrameEl.style.width = '';
  jewelFrameEl.style.height = '';
  resizeBoard();
});

// ---- Main Animation Loop ----
function renderLoop(now) {
  rafId = requestAnimationFrame(renderLoop);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
  lastFrameMs = now;

  if (!state.solved && state.puzzle && isNoModalOpen()) {
    state.elapsedSec += (now - state.lastTickMs) / 1000;
    const formatted = formatTime(state.elapsedSec);
    if (statTimerEl.textContent !== formatted) {
      statTimerEl.textContent = formatted;
    }
  }
  state.lastTickMs = now;

  if (board3d) {
    board3d.render(now, dt);
  }
}

// ---- Modals ----
function isNoModalOpen() {
  return modalSettings.hidden && modalHelp.hidden && modalVictory.hidden;
}

function openModal(el) {
  closeCellPopout();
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
canvas.addEventListener('dragover', (e) => {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
});

canvas.addEventListener('drop', (e) => {
  e.preventDefault();
  if (!board3d) return;
  const gemId = Number(e.dataTransfer.getData('text/plain'));
  const idx = board3d.hitTestClient(e.clientX, e.clientY);
  if (Number.isInteger(gemId) && gemId >= 0 && gemId < state.size && idx >= 0) {
    state.selectedCell = idx;
    applyGemToCell(idx, gemId);
    closeCellPopout();
  }
});

// Close cell popout when clicking outside of it and outside the canvas
document.addEventListener('pointerdown', (e) => {
  if (cellPopoutEl.hidden) return;
  if (cellPopoutEl.contains(e.target) || e.target === canvas) return;
  closeCellPopout();
});

// Cell Popout Controls
popoutTabPlace.addEventListener('click', () => setPopoutMode('place'));
popoutTabCross.addEventListener('click', () => setPopoutMode('cross'));
popoutCloseBtn.addEventListener('click', closeCellPopout);
popoutEraseBtn.addEventListener('click', () => {
  if (state.popoutCell >= 0) eraseCell(state.popoutCell);
});
popoutResetCrossBtn.addEventListener('click', () => {
  if (state.popoutCell >= 0) resetCrossedOff(state.popoutCell);
});

// Viewport 3D & Zoom HUD
btnZoomIn.addEventListener('click', () => {
  if (board3d) board3d.zoomBy(1.22);
});
btnZoomOut.addEventListener('click', () => {
  if (board3d) board3d.zoomBy(1 / 1.22);
});
btnViewAngle.addEventListener('click', () => {
  if (!board3d) return;
  board3d.setViewMode(board3d.viewMode === '3d' ? 'top' : '3d');
  updateZoomHud();
});
btnResetView.addEventListener('click', () => {
  jewelFrameEl.style.width = '';
  jewelFrameEl.style.height = '';
  if (board3d) board3d.resetView();
  updateZoomHud();
});
btnExpandBoard.addEventListener('click', () => {
  state.boardExpanded = !state.boardExpanded;
  playAreaEl.classList.toggle('is-board-expanded', state.boardExpanded);
  jewelFrameEl.style.width = '';
  jewelFrameEl.style.height = '';
  updateTopbarUi();
  resizeBoard();
});

// Topbar Easy / Normal / Hard Board Mode Selector
for (const btn of sizeSegBtns) {
  btn.addEventListener('click', () => {
    const chosen = btn.dataset.sizeMode;
    state.classicMode = false;
    state.sizeChoice = chosen;
    startNewPuzzle({ keepSeed: false, daily: false });
  });
}

// Keyboard Controls
function keyToGemId(key, size) {
  if (key >= '1' && key <= '9') {
    const id = Number(key) - 1;
    return id < size ? id : -1;
  }
  const upper = key.toUpperCase();
  if (size > 9 && upper >= 'A' && upper <= 'G') {
    const id = 9 + (upper.charCodeAt(0) - 65);
    return id < size ? id : -1;
  }
  return -1;
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!isNoModalOpen()) {
      closeAllModals();
      e.preventDefault();
      return;
    }
    if (!cellPopoutEl.hidden) {
      closeCellPopout();
      e.preventDefault();
      return;
    }
    state.selectedCell = -1;
    state.paintGem = -1;
    showHintMessage('');
    updateGemTrayCounts();
    syncBoard3D();
    return;
  }

  if (!isNoModalOpen()) return;
  if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

  const key = e.key;

  // Zoom & 3D view shortcuts
  if (key === '+' || key === '=') {
    if (board3d) board3d.zoomBy(1.18);
    e.preventDefault();
    return;
  }
  if (key === '-' || key === '_') {
    if (board3d) board3d.zoomBy(1 / 1.18);
    e.preventDefault();
    return;
  }
  if (key === 'v' || key === 'V') {
    if (board3d) {
      board3d.setViewMode(board3d.viewMode === '3d' ? 'top' : '3d');
      updateZoomHud();
    }
    return;
  }
  if (key === 'r' || key === 'R') {
    if (board3d) board3d.resetView();
    return;
  }

  const gemId = keyToGemId(key, state.size);
  if (gemId >= 0) {
    if (state.selectedCell >= 0) {
      if (e.shiftKey) {
        toggleCrossOff(state.selectedCell, gemId);
      } else {
        applyGemToCell(state.selectedCell, gemId);
      }
    } else {
      state.paintGem = state.paintGem === gemId ? -1 : gemId;
      updateGemTrayCounts();
      syncBoard3D();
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
    if (state.popoutCell >= 0 && !cellPopoutEl.hidden) renderCellPopout();
    updateTopbarUi();
    syncBoard3D();
    return;
  }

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
    syncBoard3D();
    if (state.puzzle && state.puzzle.givens[state.selectedCell] < 0 && !cellPopoutEl.hidden) {
      openCellPopout(state.selectedCell);
    } else {
      closeCellPopout();
    }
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
  if (state.popoutCell >= 0 && !cellPopoutEl.hidden) renderCellPopout();
  updateTopbarUi();
  syncBoard3D();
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
    if (board3d) board3d.setReducedMotion(reducedMotion);
  });
}

// ---- Boot ----
function boot() {
  initBoard3D();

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
  if (!rafId) {
    lastFrameMs = performance.now();
    rafId = requestAnimationFrame(renderLoop);
  }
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
    popoutCell: state.popoutCell,
    popoutOpen: !cellPopoutEl.hidden,
    popoutMode: state.popoutMode,
    paintGem: state.paintGem,
    hintCell: state.hintCell,
    hintsUsed: state.hintsUsed,
    solved: state.solved,
    zoom: board3d ? board3d.getZoom() : 1,
    viewMode: board3d ? board3d.viewMode : '3d',
    grid: state.grid.slice(),
    givens: state.puzzle ? state.puzzle.givens.slice() : [],
    solution: state.puzzle ? state.puzzle.solution.slice() : [],
    partialClues:
      state.puzzle && state.puzzle.partialClues ? state.puzzle.partialClues.slice() : null,
    conflicts: Array.from(state.conflicts),
    notes: state.notes.map((s) => Array.from(s)),
    eliminated: state.eliminated.map((s) => Array.from(s)),
  }),
  getCellScreenPos: (idx) => {
    return board3d ? board3d.getCellScreenPos(idx) : { x: 0, y: 0 };
  },
});

boot();
