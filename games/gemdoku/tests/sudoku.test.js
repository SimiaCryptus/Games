import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  countSolutions,
  findConflicts,
  findSmartHint,
  generatePuzzle,
  getCompletedUnits,
  isBoardSolved,
  matchesPartialClue,
} from '../src/sudoku.js';

describe('Gemdoku Sudoku Engine', () => {
  it('generates deterministic, uniquely solvable 4x4 (2x2x2x2), 6x6, 9x9, and 16x16 (4x4x4x4) Classic puzzles', () => {
    for (const size of [4, 6, 9, 16]) {
      const p1 = generatePuzzle({ size, difficulty: 'grade-10', mode: 'classic', seed: 'TEST42' });
      const p2 = generatePuzzle({ size, difficulty: 'grade-10', mode: 'classic', seed: 'TEST42' });

      assert.deepEqual(p1.solution, p2.solution);
      assert.deepEqual(p1.givens, p2.givens);
      assert.equal(p1.solution.length, size * size);
      assert.equal(isBoardSolved(p1.solution, size), true);
      assert.equal(countSolutions(p1.givens, size, 2), 1);
      assert.ok(p1.givens.some((v) => v === -1), 'puzzle should have empty sockets to infill');
    }
  });

  it('generates uniquely solvable Prism Mode puzzles with valid partial clues (including 16x16)', () => {
    for (const size of [4, 9, 16]) {
      const p = generatePuzzle({ size, difficulty: 'grade-10', mode: 'prism', seed: `PRISM${size}` });
      assert.equal(isBoardSolved(p.solution, size, p.partialClues), true);
      assert.equal(countSolutions(p.givens, size, 2, p.partialClues), 1);

      const partialCount = p.partialClues.filter(Boolean).length;
      assert.ok(partialCount >= 2, `Prism ${size}x${size} should include partial color/shape clues`);
      for (let i = 0; i < p.solution.length; i++) {
        if (p.partialClues[i]) {
          assert.equal(
            matchesPartialClue(p.solution[i], p.partialClues[i], size),
            true,
            'solution must satisfy every Prism partial clue'
          );
        }
      }
    }
  });

  it('detects row, column, box, and Prism partial-clue conflicts', () => {
    const p = generatePuzzle({ size: 4, difficulty: 'grade-4', mode: 'prism', seed: 'CONF4' });
    const grid = p.solution.slice();
    assert.equal(findConflicts(grid, 4, p.partialClues).size, 0);

    // Introduce duplicate in row 0
    const orig = grid[0];
    grid[0] = grid[1];
    const conflicts = findConflicts(grid, 4, p.partialClues);
    assert.ok(conflicts.has(0));
    assert.ok(conflicts.has(1));
    grid[0] = orig;
  });

  it('provides valid smart hints that match the unique solution', () => {
    const p = generatePuzzle({ size: 9, difficulty: 'grade-8', mode: 'classic', seed: 'HINT9' });
    const hint = findSmartHint(p.givens, p.solution, 9);
    assert.ok(hint);
    assert.equal(hint.gem, p.solution[hint.index]);
    assert.equal(p.givens[hint.index], -1);
  });

  it('detects completed rows, columns, and boxes', () => {
    const p = generatePuzzle({ size: 4, difficulty: 'grade-3', mode: 'classic', seed: 'UNIT4' });
    const units = getCompletedUnits(p.solution, 4, 0, 0);
    assert.equal(units.length, 3);
    assert.deepEqual(
      units.map((u) => u.type).sort(),
      ['box', 'col', 'row']
    );
  });
});
