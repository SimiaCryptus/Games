/**
 * Gemdoku Puzzle Engine — Deterministic Sudoku & Prism-Clue Generator/Solver.
 * Supports 4x4 (2x2x2x2 Easy), 6x6 (2x3), 9x9 (3x3x3x3 Normal), and 16x16 (4x4x4x4 Hard)
 * boards, Classic and Prism (Color Aura + Shape Mold partial-clue) modes, uniqueness
 * verification, conflict detection, and logical hint explanations.
 */

export const BOARD_CONFIGS = {
  4: { size: 4, boxRows: 2, boxCols: 2, prismColors: 2, prismShapes: 2, label: 'Easy (2×2×2×2)' },
  6: { size: 6, boxRows: 2, boxCols: 3, prismColors: 3, prismShapes: 2, label: '6×6' },
  9: { size: 9, boxRows: 3, boxCols: 3, prismColors: 3, prismShapes: 3, label: 'Normal (3×3×3×3)' },
  16: { size: 16, boxRows: 4, boxCols: 4, prismColors: 4, prismShapes: 4, label: 'Hard (4×4×4×4)' },
};

/**
 * 11-level Cognotik difficulty calibration table.
 * Each level defines a default board size (when user hasn't locked a custom size)
 * and target clue ratios per board size.
 */
export const DIFFICULTY_PRESETS = {
  'grade-3': { defaultSize: 4, clues: { 4: 10, 6: 22, 9: 48, 16: 166 }, prismPartialRatio: 0.45 },
  'grade-4': { defaultSize: 4, clues: { 4: 8, 6: 20, 9: 45, 16: 160 }, prismPartialRatio: 0.42 },
  'grade-5': { defaultSize: 6, clues: { 4: 7, 6: 18, 9: 42, 16: 154 }, prismPartialRatio: 0.38 },
  'grade-6': { defaultSize: 6, clues: { 4: 6, 6: 16, 9: 40, 16: 148 }, prismPartialRatio: 0.35 },
  'grade-7': { defaultSize: 6, clues: { 4: 6, 6: 14, 9: 38, 16: 144 }, prismPartialRatio: 0.32 },
  'grade-8': { defaultSize: 9, clues: { 4: 5, 6: 13, 9: 36, 16: 140 }, prismPartialRatio: 0.3 },
  'grade-9': { defaultSize: 9, clues: { 4: 5, 6: 12, 9: 34, 16: 136 }, prismPartialRatio: 0.28 },
  'grade-10': { defaultSize: 9, clues: { 4: 5, 6: 12, 9: 32, 16: 132 }, prismPartialRatio: 0.26 },
  hard: { defaultSize: 9, clues: { 4: 4, 6: 11, 9: 28, 16: 124 }, prismPartialRatio: 0.24 },
  'very-hard': { defaultSize: 9, clues: { 4: 4, 6: 10, 9: 25, 16: 118 }, prismPartialRatio: 0.22 },
  insane: { defaultSize: 9, clues: { 4: 4, 6: 10, 9: 23, 16: 112 }, prismPartialRatio: 0.2 },
};

/** FNV-1a string hash -> 32-bit unsigned seed. */
export function hashSeed(input) {
  if (typeof input === 'number' && Number.isFinite(input)) {
    return input >>> 0;
  }
  const str = String(input ?? '');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

/** Mulberry32 deterministic PRNG. */
export function createRng(seed) {
  let a = hashSeed(seed);
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/** Returns today's deterministic daily seed string, e.g. "2026-12-16". */
export function getDailySeed(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Generate a short human-readable random seed code. */
export function randomSeedCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/** Map a gem value (0..size-1) to its Prism (colorIdx, shapeIdx). */
export function getPrismAttributes(gemId, size) {
  const cfg = BOARD_CONFIGS[size] || BOARD_CONFIGS[9];
  return {
    colorIdx: Math.floor(gemId / cfg.prismShapes),
    shapeIdx: gemId % cfg.prismShapes,
  };
}

/** Check whether a gem satisfies an optional Prism partial clue. */
export function matchesPartialClue(gemId, clue, size) {
  if (!clue) return true;
  const { colorIdx, shapeIdx } = getPrismAttributes(gemId, size);
  if (clue.type === 'color') return colorIdx === clue.value;
  if (clue.type === 'shape') return shapeIdx === clue.value;
  return true;
}

/** Bitmask of legal gems (bits 0..size-1) for cell (r, c). */
export function getCandidateMask(grid, size, r, c, partialClues = null) {
  const cfg = BOARD_CONFIGS[size];
  const fullMask = (1 << size) - 1;
  let used = 0;
  const rowStart = r * size;
  for (let i = 0; i < size; i++) {
    const rv = grid[rowStart + i];
    if (rv >= 0) used |= 1 << rv;
    const cv = grid[i * size + c];
    if (cv >= 0) used |= 1 << cv;
  }
  const br = Math.floor(r / cfg.boxRows) * cfg.boxRows;
  const bc = Math.floor(c / cfg.boxCols) * cfg.boxCols;
  for (let dr = 0; dr < cfg.boxRows; dr++) {
    const base = (br + dr) * size + bc;
    for (let dc = 0; dc < cfg.boxCols; dc++) {
      const bv = grid[base + dc];
      if (bv >= 0) used |= 1 << bv;
    }
  }
  let mask = fullMask & ~used;
  const clue = partialClues ? partialClues[r * size + c] : null;
  if (clue) {
    let clueMask = 0;
    for (let g = 0; g < size; g++) {
      if (matchesPartialClue(g, clue, size)) clueMask |= 1 << g;
    }
    mask &= clueMask;
  }
  return mask;
}

function popcount(n) {
  let c = 0;
  let x = n;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

/**
 * Count solutions up to `limit` using bitmask-tracked Minimum Remaining Values (MRV) backtracking.
 * Returns number of solutions found (capped at `limit`), or `limit` if `maxNodes` is exceeded.
 */
export function countSolutions(grid, size, limit = 2, partialClues = null, maxNodes = 60000) {
  const cfg = BOARD_CONFIGS[size];
  const total = size * size;
  const fullMask = (1 << size) - 1;
  const boxesPerRow = size / cfg.boxCols;

  const work = grid.slice();
  const rowMask = new Int32Array(size);
  const colMask = new Int32Array(size);
  const boxMask = new Int32Array(size);
  const clueMasks = new Int32Array(total);
  const cellBox = new Int32Array(total);

  for (let i = 0; i < total; i++) {
    const r = (i / size) | 0;
    const c = i % size;
    const b = ((r / cfg.boxRows) | 0) * boxesPerRow + ((c / cfg.boxCols) | 0);
    cellBox[i] = b;

    const clue = partialClues ? partialClues[i] : null;
    if (clue) {
      let cm = 0;
      for (let g = 0; g < size; g++) {
        if (matchesPartialClue(g, clue, size)) cm |= 1 << g;
      }
      clueMasks[i] = cm;
    } else {
      clueMasks[i] = fullMask;
    }

    const v = work[i];
    if (v >= 0) {
      const bit = 1 << v;
      if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit) || !(clueMasks[i] & bit)) {
        return 0;
      }
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
    }
  }

  let found = 0;
  let nodes = 0;
  let aborted = false;

  function search() {
    if (found >= limit || aborted) return;
    if (++nodes > maxNodes) {
      aborted = true;
      return;
    }

    let bestIdx = -1;
    let bestMask = 0;
    let bestCount = size + 1;

    for (let idx = 0; idx < total; idx++) {
      if (work[idx] >= 0) continue;
      const r = (idx / size) | 0;
      const c = idx % size;
      const b = cellBox[idx];
      const mask = fullMask & ~(rowMask[r] | colMask[c] | boxMask[b]) & clueMasks[idx];
      if (mask === 0) return;
      const cnt = popcount(mask);
      if (cnt < bestCount) {
        bestCount = cnt;
        bestIdx = idx;
        bestMask = mask;
        if (cnt === 1) break;
      }
    }

    if (bestIdx === -1) {
      found++;
      return;
    }

    const r = (bestIdx / size) | 0;
    const c = bestIdx % size;
    const b = cellBox[bestIdx];
    let m = bestMask;
    while (m) {
      const bit = m & -m;
      m ^= bit;
      const g = 31 - Math.clz32(bit);
      work[bestIdx] = g;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;
      search();
      rowMask[r] ^= bit;
      colMask[c] ^= bit;
      boxMask[b] ^= bit;
      if (found >= limit || aborted) break;
    }
    work[bestIdx] = -1;
  }

  search();
  return aborted ? limit : found;
}

/** Generate a complete valid Sudoku solution grid (length size*size, values 0..size-1). */
export function generateSolution(size, rng) {
  const cfg = BOARD_CONFIGS[size];
  const total = size * size;

  // For square-box grids (4x4, 9x9, 16x16), use fast validity-preserving permutations
  // of a canonical Latin-block base grid. Instantaneous even for 16x16!
  if (cfg && cfg.boxRows === cfg.boxCols) {
    const b = cfg.boxRows;
    const symPerm = shuffleInPlace(
      Array.from({ length: size }, (_, i) => i),
      rng
    );
    const bandOrder = shuffleInPlace(
      Array.from({ length: b }, (_, i) => i),
      rng
    );
    const stackOrder = shuffleInPlace(
      Array.from({ length: b }, (_, i) => i),
      rng
    );
    const rowOrder = [];
    for (const band of bandOrder) {
      const inner = shuffleInPlace(
        Array.from({ length: b }, (_, i) => band * b + i),
        rng
      );
      rowOrder.push(...inner);
    }
    const colOrder = [];
    for (const stack of stackOrder) {
      const inner = shuffleInPlace(
        Array.from({ length: b }, (_, i) => stack * b + i),
        rng
      );
      colOrder.push(...inner);
    }
    const transpose = rng() < 0.5;
    const grid = new Array(total);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const sr = rowOrder[transpose ? c : r];
        const sc = colOrder[transpose ? r : c];
        const baseVal = (((sr / b) | 0) + (sr % b) * b + sc) % size;
        grid[r * size + c] = symPerm[baseVal];
      }
    }
    return grid;
  }

  const grid = new Array(total).fill(-1);
  const digits = Array.from({ length: size }, (_, i) => i);

  function fill(idx) {
    if (idx === total) return true;
    const r = Math.floor(idx / size);
    const c = idx % size;
    const mask = getCandidateMask(grid, size, r, c);
    if (mask === 0) return false;
    const order = shuffleInPlace(digits.slice(), rng);
    for (let i = 0; i < order.length; i++) {
      const g = order[i];
      if (mask & (1 << g)) {
        grid[idx] = g;
        if (fill(idx + 1)) return true;
        grid[idx] = -1;
      }
    }
    return false;
  }

  fill(0);
  return grid;
}

/**
 * Generate a complete Gemdoku puzzle with verified unique solution.
 *
 * @param {object} options
 * @param {4|6|9} [options.size=9]
 * @param {string} [options.difficulty='grade-10']
 * @param {'classic'|'prism'} [options.mode='classic']
 * @param {string|number} [options.seed]
 */
export function generatePuzzle({
  size = 9,
  difficulty = 'grade-10',
  mode = 'classic',
  seed = 'GEMDOKU',
} = {}) {
  const validSize = BOARD_CONFIGS[size] ? size : 9;
  const preset = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS['grade-10'];
  const rng = createRng(`${seed}:${validSize}:${difficulty}:${mode}`);
  const solution = generateSolution(validSize, rng);
  const total = validSize * validSize;
  const givens = solution.slice();
  const partialClues = new Array(total).fill(null);

  // Target number of full given clues. In Prism mode we carve slightly deeper
  // because partial clues (color auras / shape molds) supply extra information.
  const baseTarget = preset.clues[validSize] ?? Math.round(total * 0.4);
  const targetClues =
    mode === 'prism' ? Math.max(validSize, Math.round(baseTarget * 0.68)) : baseTarget;

  // Build symmetric pairs for balanced aesthetics, then shuffle.
  const visited = new Set();
  const pairs = [];
  for (let i = 0; i < total; i++) {
    if (visited.has(i)) continue;
    const sym = total - 1 - i;
    visited.add(i);
    visited.add(sym);
    if (i === sym) pairs.push([i]);
    else pairs.push([i, sym]);
  }
  shuffleInPlace(pairs, rng);

  let clueCount = total;
  let attempts = 0;
  const maxAttempts = validSize === 16 ? 120 : validSize === 9 ? 65 : 40;
  const solverBudget = validSize === 16 ? 3000 : 60000;

  for (const pair of pairs) {
    if (clueCount <= targetClues || attempts >= maxAttempts) break;
    const saved = pair.map((idx) => givens[idx]);
    for (const idx of pair) givens[idx] = -1;

    // In Prism mode, optionally attach a partial clue to one or both carved cells
    const addedPartials = [];
    if (mode === 'prism') {
      for (const idx of pair) {
        if (rng() < preset.prismPartialRatio) {
          const attrs = getPrismAttributes(solution[idx], validSize);
          const type = rng() < 0.5 ? 'color' : 'shape';
          partialClues[idx] = {
            type,
            value: type === 'color' ? attrs.colorIdx : attrs.shapeIdx,
          };
          addedPartials.push(idx);
        }
      }
    }

    attempts++;
    if (
      countSolutions(givens, validSize, 2, mode === 'prism' ? partialClues : null, solverBudget) ===
      1
    ) {
      clueCount -= pair.length;
    } else {
      // Revert pair; try removing individually if pair failed
      for (let k = 0; k < pair.length; k++) {
        givens[pair[k]] = saved[k];
      }
      for (const idx of addedPartials) partialClues[idx] = null;

      if (pair.length === 2 && clueCount > targetClues && validSize < 16) {
        for (let k = 0; k < pair.length; k++) {
          if (clueCount <= targetClues) break;
          const idx = pair[k];
          const prev = givens[idx];
          givens[idx] = -1;
          let added = false;
          if (mode === 'prism' && rng() < preset.prismPartialRatio) {
            const attrs = getPrismAttributes(solution[idx], validSize);
            const type = rng() < 0.5 ? 'color' : 'shape';
            partialClues[idx] = {
              type,
              value: type === 'color' ? attrs.colorIdx : attrs.shapeIdx,
            };
            added = true;
          }
          if (
            countSolutions(
              givens,
              validSize,
              2,
              mode === 'prism' ? partialClues : null,
              solverBudget
            ) === 1
          ) {
            clueCount--;
          } else {
            givens[idx] = prev;
            if (added) partialClues[idx] = null;
          }
        }
      }
    }
  }

  // Ensure Prism mode always has at least a few partial clues for flavor
  if (mode === 'prism') {
    const existingPartials = partialClues.filter(Boolean).length;
    if (existingPartials < Math.max(2, Math.floor(validSize / 2))) {
      const emptyIndices = [];
      for (let i = 0; i < total; i++) {
        if (givens[i] === -1 && !partialClues[i]) emptyIndices.push(i);
      }
      shuffleInPlace(emptyIndices, rng);
      const needed = Math.min(emptyIndices.length, Math.max(3, Math.floor(validSize * 0.75)));
      for (let i = 0; i < needed; i++) {
        const idx = emptyIndices[i];
        const attrs = getPrismAttributes(solution[idx], validSize);
        const type = i % 2 === 0 ? 'color' : 'shape';
        partialClues[idx] = {
          type,
          value: type === 'color' ? attrs.colorIdx : attrs.shapeIdx,
        };
      }
    }
  }

  return {
    size: validSize,
    mode,
    difficulty,
    seed: String(seed),
    solution,
    givens,
    partialClues,
    clueCount,
  };
}

/**
 * Find all cells currently in conflict (duplicate in row, col, or box,
 * or mismatching a Prism partial clue).
 * Returns a Set of cell indices (0..size*size-1).
 */
export function findConflicts(grid, size, partialClues = null) {
  const cfg = BOARD_CONFIGS[size];
  const conflicts = new Set();

  // Check rows
  for (let r = 0; r < size; r++) {
    const seen = new Map();
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      const v = grid[idx];
      if (v < 0) continue;
      if (seen.has(v)) {
        conflicts.add(seen.get(v));
        conflicts.add(idx);
      } else {
        seen.set(v, idx);
      }
    }
  }

  // Check columns
  for (let c = 0; c < size; c++) {
    const seen = new Map();
    for (let r = 0; r < size; r++) {
      const idx = r * size + c;
      const v = grid[idx];
      if (v < 0) continue;
      if (seen.has(v)) {
        conflicts.add(seen.get(v));
        conflicts.add(idx);
      } else {
        seen.set(v, idx);
      }
    }
  }

  // Check boxes
  for (let br = 0; br < size; br += cfg.boxRows) {
    for (let bc = 0; bc < size; bc += cfg.boxCols) {
      const seen = new Map();
      for (let dr = 0; dr < cfg.boxRows; dr++) {
        for (let dc = 0; dc < cfg.boxCols; dc++) {
          const idx = (br + dr) * size + (bc + dc);
          const v = grid[idx];
          if (v < 0) continue;
          if (seen.has(v)) {
            conflicts.add(seen.get(v));
            conflicts.add(idx);
          } else {
            seen.set(v, idx);
          }
        }
      }
    }
  }

  // Check Prism partial clues
  if (partialClues) {
    for (let i = 0; i < grid.length; i++) {
      const v = grid[i];
      if (v >= 0 && partialClues[i] && !matchesPartialClue(v, partialClues[i], size)) {
        conflicts.add(i);
      }
    }
  }

  return conflicts;
}

/** Check if a specific row, column, or box is completely and validly filled. */
export function getCompletedUnits(grid, size, r, c, partialClues = null) {
  const cfg = BOARD_CONFIGS[size];
  const fullMask = (1 << size) - 1;
  const units = [];

  // Row
  let rowMask = 0;
  let rowOk = true;
  const rowCells = [];
  for (let i = 0; i < size; i++) {
    const idx = r * size + i;
    const v = grid[idx];
    if (v < 0 || (partialClues && partialClues[idx] && !matchesPartialClue(v, partialClues[idx], size))) {
      rowOk = false;
      break;
    }
    rowMask |= 1 << v;
    rowCells.push(idx);
  }
  if (rowOk && rowMask === fullMask) units.push({ type: 'row', index: r, cells: rowCells });

  // Column
  let colMask = 0;
  let colOk = true;
  const colCells = [];
  for (let i = 0; i < size; i++) {
    const idx = i * size + c;
    const v = grid[idx];
    if (v < 0 || (partialClues && partialClues[idx] && !matchesPartialClue(v, partialClues[idx], size))) {
      colOk = false;
      break;
    }
    colMask |= 1 << v;
    colCells.push(idx);
  }
  if (colOk && colMask === fullMask) units.push({ type: 'col', index: c, cells: colCells });

  // Box
  const br = Math.floor(r / cfg.boxRows) * cfg.boxRows;
  const bc = Math.floor(c / cfg.boxCols) * cfg.boxCols;
  let boxMask = 0;
  let boxOk = true;
  const boxCells = [];
  for (let dr = 0; dr < cfg.boxRows; dr++) {
    for (let dc = 0; dc < cfg.boxCols; dc++) {
      const idx = (br + dr) * size + (bc + dc);
      const v = grid[idx];
      if (v < 0 || (partialClues && partialClues[idx] && !matchesPartialClue(v, partialClues[idx], size))) {
        boxOk = false;
        break;
      }
      boxMask |= 1 << v;
      boxCells.push(idx);
    }
    if (!boxOk) break;
  }
  if (boxOk && boxMask === fullMask) {
    units.push({
      type: 'box',
      index: Math.floor(r / cfg.boxRows) * (size / cfg.boxCols) + Math.floor(c / cfg.boxCols),
      cells: boxCells,
    });
  }

  return units;
}

/** Check if the entire board is solved (all cells filled, zero conflicts). */
export function isBoardSolved(grid, size, partialClues = null) {
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] < 0) return false;
  }
  return findConflicts(grid, size, partialClues).size === 0;
}

/**
 * Find the best logical hint for the current board state.
 * Priority:
 *  1. Wrongly placed cell (correct it!)
 *  2. Naked Single (only one gem fits in this socket)
 *  3. Hidden Single in a row, column, or box
 *  4. Fallback to an empty cell from the solution
 */
export function findSmartHint(grid, solution, size, partialClues = null) {
  const cfg = BOARD_CONFIGS[size];
  const total = size * size;

  // 1. Check if player has an incorrect gem placed
  for (let i = 0; i < total; i++) {
    if (grid[i] >= 0 && grid[i] !== solution[i]) {
      return {
        index: i,
        row: Math.floor(i / size),
        col: i % size,
        gem: solution[i],
        kind: 'fix',
        reason: 'This gem clashes with the unique solution — swap it out.',
      };
    }
  }

  // 2. Naked Single
  for (let i = 0; i < total; i++) {
    if (grid[i] >= 0) continue;
    const r = Math.floor(i / size);
    const c = i % size;
    const mask = getCandidateMask(grid, size, r, c, partialClues);
    if (popcount(mask) === 1) {
      const gem = Math.log2(mask) | 0;
      const clue = partialClues ? partialClues[i] : null;
      return {
        index: i,
        row: r,
        col: c,
        gem,
        kind: 'naked-single',
        reason: clue
          ? 'Only this gem matches the socket clue and its row, column, and box.'
          : 'Only one gem type can legally fit in this socket.',
      };
    }
  }

  // 3. Hidden Single in rows, columns, and boxes
  const units = [];
  for (let r = 0; r < size; r++) {
    units.push({
      label: `row ${r + 1}`,
      cells: Array.from({ length: size }, (_, c) => r * size + c),
    });
  }
  for (let c = 0; c < size; c++) {
    units.push({
      label: `column ${c + 1}`,
      cells: Array.from({ length: size }, (_, r) => r * size + c),
    });
  }
  let boxNum = 1;
  for (let br = 0; br < size; br += cfg.boxRows) {
    for (let bc = 0; bc < size; bc += cfg.boxCols) {
      const cells = [];
      for (let dr = 0; dr < cfg.boxRows; dr++) {
        for (let dc = 0; dc < cfg.boxCols; dc++) {
          cells.push((br + dr) * size + (bc + dc));
        }
      }
      units.push({ label: `box ${boxNum++}`, cells });
    }
  }

  for (const unit of units) {
    for (let g = 0; g < size; g++) {
      let alreadyPlaced = false;
      const spots = [];
      for (const idx of unit.cells) {
        if (grid[idx] === g) {
          alreadyPlaced = true;
          break;
        }
        if (grid[idx] < 0) {
          const r = Math.floor(idx / size);
          const c = idx % size;
          const mask = getCandidateMask(grid, size, r, c, partialClues);
          if (mask & (1 << g)) spots.push(idx);
        }
      }
      if (!alreadyPlaced && spots.length === 1) {
        const idx = spots[0];
        return {
          index: idx,
          row: Math.floor(idx / size),
          col: idx % size,
          gem: g,
          kind: 'hidden-single',
          reason: `This is the only socket left for this gem in ${unit.label}.`,
        };
      }
    }
  }

  // 4. Fallback: pick empty cell with fewest candidates
  let bestIdx = -1;
  let bestCnt = size + 1;
  for (let i = 0; i < total; i++) {
    if (grid[i] >= 0) continue;
    const r = Math.floor(i / size);
    const c = i % size;
    const cnt = popcount(getCandidateMask(grid, size, r, c, partialClues));
    if (cnt < bestCnt) {
      bestCnt = cnt;
      bestIdx = i;
    }
  }
  if (bestIdx >= 0) {
    return {
      index: bestIdx,
      row: Math.floor(bestIdx / size),
      col: bestIdx % size,
      gem: solution[bestIdx],
      kind: 'reveal',
      reason: 'A jewel-crafter’s nudge for a tricky deduction.',
    };
  }
  return null;
}
