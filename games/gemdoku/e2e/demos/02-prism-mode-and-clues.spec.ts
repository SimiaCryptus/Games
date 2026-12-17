import { test, expect } from '@playwright/test';
import {
  clickCell,
  clickTrayGem,
  defineEpisode,
  demoClick,
  findEmptyCells,
  getGemdokuState,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from '../fixtures/demoHarness';

const NARRATION = {
  intro:
    'Ready for a fresh twist? Tap the mode toggle to enter Prism Mode, where gems combine three jewel colors across three distinct cuts.',
  partialClues:
    'In Prism Mode, selected empty sockets reveal a glowing Color Aura or an etched Shape Mold — giving you half the answer so you can deduce the exact gem.',
  notes:
    'Switch on Notes to jot miniature candidate gems inside an empty socket. Whenever you place a matching gem in the same row, column, or box, conflicting notes clear automatically.',
  hint:
    'Need a nudge? Press Hint and Gemdoku places the next logical gem while explaining the exact deduction in the banner below the board.',
  gemPaint:
    'For rapid stamping, double-click any gem in the tray to lock Gem Paint mode, then tap matching empty sockets one after another.',
  closing:
    'Prism Mode, miniature gem notes, smart hints, and Gem Paint give you a complete toolkit for deep deduction.',
} as const;

defineEpisode(
  test,
  {
    slug: '02-prism-mode-and-clues',
    title: 'Episode 2 — Prism Mode, Notes & Smart Hints',
    testTitle: 'Episode 2: Prism Color×Shape clues, pencil notes, smart hints & Gem Paint',
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: 'Episode 2',
      title: 'Prism Mode, Notes & Smart Hints',
      subtitle: 'Color Auras, Shape Molds, miniature candidate gems, and logical hints.',
      commands: ['Prism Mode', 'Notes (N)', 'Hint (H)', 'Gem Paint'],
    });

    await page.goto(`${appUrl}?seed=PRISM9&difficulty=grade-10`);
    await waitForGameReady(page);

    await narrator.speakDuring(page, NARRATION.intro, async () => {
      await demoClick(page, page.locator('#btn-classic'), paced);
      await page.waitForFunction(
        () =>
          (window as unknown as { __gemdoku: { getState: () => { mode: string } } }).__gemdoku.getState()
            .mode === 'prism'
      );
      if (paced) await page.waitForTimeout(450);
    });

    const prism = await getGemdokuState(page);
    expect(prism.mode).toBe('prism');
    await expect(page.locator('#mode-legend')).toBeVisible();
    await demo.capture(page, 'prism-board', 'Prism 9×9 board with Color Aura and Shape Mold partial clues.');

    const clueCells = findEmptyCells(prism, { withPartialClue: true });
    expect(clueCells.length).toBeGreaterThanOrEqual(2);
    const noteCell = clueCells[0];
    const correctGem = prism.solution[noteCell];
    const altGem = (correctGem + 1) % prism.size;

    await narrator.speakDuring(page, NARRATION.partialClues, async () => {
      await clickCell(page, noteCell, paced);
      if (paced) await page.waitForTimeout(600);
    });

    await narrator.speakDuring(page, NARRATION.notes, async () => {
      await demoClick(page, page.locator('#btn-notes'), paced);
      await clickTrayGem(page, correctGem, paced);
      await clickTrayGem(page, altGem, paced);
      if (paced) await page.waitForTimeout(500);
    });

    const withNotes = await getGemdokuState(page);
    expect(withNotes.notesMode).toBe(true);
    expect(withNotes.notes[noteCell]).toContain(correctGem);
    expect(withNotes.notes[noteCell]).toContain(altGem);
    await demo.capture(page, 'pencil-notes', 'Miniature candidate gems jotted inside an empty Prism socket.');

    // Turn notes off before Hint
    await demoClick(page, page.locator('#btn-notes'), paced);

    await narrator.speakDuring(page, NARRATION.hint, async () => {
      await demoClick(page, page.locator('#btn-hint'), paced);
      await expect(page.locator('#hint-banner')).toBeVisible();
      if (paced) await page.waitForTimeout(700);
    });

    const afterHint = await getGemdokuState(page);
    expect(afterHint.hintsUsed).toBeGreaterThanOrEqual(1);
    await demo.capture(page, 'smart-hint', 'Smart Hint places a logical move and explains the reasoning.');

    // Find a gem that still has at least 2 empty target cells for Gem Paint
    let paintGem = -1;
    let paintTargets: number[] = [];
    for (let g = 0; g < afterHint.size; g++) {
      const cells = findEmptyCells(afterHint, { gemId: g });
      if (cells.length >= 2) {
        paintGem = g;
        paintTargets = cells.slice(0, 2);
        break;
      }
    }
    expect(paintGem).toBeGreaterThanOrEqual(0);

    await narrator.speakDuring(page, NARRATION.gemPaint, async () => {
      // Double-click the tray gem to enter Gem Paint mode
      const gemBtn = page.locator(`#gem-tray .gem-btn[data-gem="${paintGem}"]`);
      await demoClick(page, gemBtn, paced);
      await gemBtn.dblclick();
      // Ensure paintGem is active (dblclick toggles if first click activated it)
      const stCheck = await getGemdokuState(page);
      if (stCheck.paintGem !== paintGem) {
        await gemBtn.dblclick();
      }
      for (const idx of paintTargets) {
        await clickCell(page, idx, paced);
        if (paced) await page.waitForTimeout(300);
      }
    });

    const afterPaint = await getGemdokuState(page);
    for (const idx of paintTargets) {
      expect(afterPaint.grid[idx]).toBe(paintGem);
    }
    await demo.capture(page, 'gem-paint', 'Gem Paint mode active in the tray while stamping matching sockets.');

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  }
);
