import { test, expect } from '@playwright/test';
import {
  clickCell,
  clickTrayGem,
  defineEpisode,
  demoClick,
  demoPressKey,
  findConflictMove,
  findEmptyCells,
  getGemdokuState,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from '../fixtures/demoHarness';

const NARRATION = {
  intro:
    'Welcome to Gemdoku — a faceted gem-infill logic puzzle where every row, column, and gold-outlined box holds each jewel exactly once.',
  selectAndPlace:
    'Click any empty socket to highlight its row, column, and box peers, then pick a matching gem from the tray — or press keys one through nine — to seat it with a sparkle.',
  numbers:
    'Every gem has both a unique color and a unique silhouette cut. If you prefer classic digits, tap Nums to toggle crisp one-through-nine overlays right onto the jewels.',
  conflictUndo:
    'Place a duplicate gem in the same row and Gemdoku highlights the conflict in crimson. Tap Undo to step back cleanly, or Redo to replay your move.',
  closing:
    'With tactile sockets, instant conflict feedback, and clean undo history, Classic Gemdoku makes every deduction effortless to scan.',
} as const;

defineEpisode(
  test,
  {
    slug: '01-jewel-box-basics',
    title: 'Episode 1 — The Jewel Box & Classic Play',
    testTitle: 'Episode 1: Jewel box basics, socketing gems, number overlays, conflicts & undo',
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: 'Episode 1',
      title: 'The Jewel Box & Classic Play',
      subtitle: 'Socket faceted gems into every row, column, and box — nothing collapses.',
      commands: ['Click Socket', 'Keys 1–9', 'Nums (#)', 'Undo / Redo'],
    });

    await page.goto(`${appUrl}?seed=RUBY42&difficulty=grade-10`);
    const initial = await waitForGameReady(page);
    expect(initial.size).toBe(9);
    expect(initial.mode).toBe('classic');

    await narrator.say(page, NARRATION.intro);
    await demo.capture(page, 'opening-board', 'Classic 9×9 jewel box with pre-set golden bezel gems.');

    const emptyCells = findEmptyCells(initial);
    expect(emptyCells.length).toBeGreaterThanOrEqual(3);
    const firstCell = emptyCells[0];
    const secondCell = emptyCells[1];

    await narrator.speakDuring(page, NARRATION.selectAndPlace, async () => {
      // Place first gem via tray click
      await clickCell(page, firstCell, paced);
      if (paced) await page.waitForTimeout(350);
      await clickTrayGem(page, initial.solution[firstCell], paced);
      if (paced) await page.waitForTimeout(400);

      // Place second gem via keyboard shortcut (1..9)
      await clickCell(page, secondCell, paced);
      if (paced) await page.waitForTimeout(250);
      await demoPressKey(page, String(initial.solution[secondCell] + 1), paced);
      if (paced) await page.waitForTimeout(350);
    });

    const afterPlace = await getGemdokuState(page);
    expect(afterPlace.grid[firstCell]).toBe(initial.solution[firstCell]);
    expect(afterPlace.grid[secondCell]).toBe(initial.solution[secondCell]);
    await demo.capture(page, 'gem-placed', 'Faceted gems socketed into the board via tray click and keyboard.');

    await narrator.speakDuring(page, NARRATION.numbers, async () => {
      await demoClick(page, page.locator('#btn-numbers'), paced);
      if (paced) await page.waitForTimeout(600);
    });
    await expect(page.locator('#btn-numbers')).toHaveAttribute('aria-pressed', 'true');
    await demo.capture(page, 'number-overlays', 'Optional 1–9 number overlays enabled on both board and tray gems.');

    // Turn overlays back off before conflict/undo demo
    await demoClick(page, page.locator('#btn-numbers'), paced);

    const conflict = findConflictMove(afterPlace);
    expect(conflict).not.toBeNull();

    await narrator.speakDuring(page, NARRATION.conflictUndo, async () => {
      await clickCell(page, conflict!.idx, paced);
      await clickTrayGem(page, conflict!.wrongGem, paced);
      if (paced) await page.waitForTimeout(700);
    });

    const withConflict = await getGemdokuState(page);
    expect(withConflict.conflicts.length).toBeGreaterThan(0);
    await demo.capture(page, 'conflict-highlight', 'Crimson conflict highlight when a duplicate gem enters a row.');

    await demoClick(page, page.locator('#btn-undo'), paced);
    const afterUndo = await getGemdokuState(page);
    expect(afterUndo.conflicts.length).toBe(0);
    expect(afterUndo.grid[conflict!.idx]).toBe(-1);

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  }
);
