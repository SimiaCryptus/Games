import { test, expect } from '@playwright/test';
import {
  defineEpisode,
  demoClick,
  demoSelect,
  demoType,
  getGemdokuState,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from '../fixtures/demoHarness';

const NARRATION = {
  intro:
    'Gemdoku scales smoothly from breezy coffee-break warm-ups to expert deduction across eleven calibrated difficulty tiers.',
  settingsFour:
    'Open Puzzle Settings to pick any mode, difficulty, board size, or custom seed code. Choosing Grade Three sets up a friendly four by four jewel box with four distinct gems.',
  sixBySix:
    'Step up to Grade Six for a six by six board with two-by-three sub-boxes — and notice how your custom seed and settings stay right in the page URL for easy sharing.',
  daily:
    'Want to race a friend on the exact same jewel box? Tap Daily to load today’s shared puzzle, and click the question mark anytime for a quick rules and shortcut reference.',
  closing:
    'Whether you have two minutes or an entire evening, Gemdoku always has the right-sized jewel box ready to play.',
} as const;

defineEpisode(
  test,
  {
    slug: '03-sizes-difficulty-daily',
    title: 'Episode 3 — Board Sizes, Difficulty & Daily Puzzles',
    testTitle: 'Episode 3: Settings modal, 4×4 and 6×6 tiers, custom seeds, Daily puzzle & Help',
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: 'Episode 3',
      title: 'Sizes, Difficulty & Daily Puzzles',
      subtitle: 'Scale across 4×4, 6×6, and 9×9 boards with shareable seeds and Daily challenges.',
      commands: ['Settings (⚙)', '4×4 / 6×6 / 9×9', 'Custom Seed', 'Daily'],
    });

    await page.goto(`${appUrl}?seed=GEMS99&difficulty=grade-10`);
    await waitForGameReady(page);
    await narrator.say(page, NARRATION.intro);

    // Open Settings and configure Grade 3 (4x4) with a custom seed
    await narrator.speakDuring(page, NARRATION.settingsFour, async () => {
      await demoClick(page, page.locator('#btn-settings'), paced);
      await expect(page.locator('#modal-settings')).toBeVisible();
      await demoSelect(page, page.locator('#cfg-difficulty'), 'grade-3', paced);
      await demoSelect(page, page.locator('#cfg-size'), 'auto', paced);
      await demoType(page, page.locator('#cfg-seed'), 'TOPAZ4', paced);
      if (paced) await page.waitForTimeout(400);
    });
    await demo.capture(page, 'settings-modal', 'Puzzle Settings modal configured for Grade 3 with custom seed TOPAZ4.');

    await demoClick(page, page.locator('#btn-apply-settings'), paced);
    await page.waitForFunction(
      () =>
        (window as unknown as { __gemdoku: { getState: () => { size: number } } }).__gemdoku.getState()
          .size === 4
    );
    const st4 = await getGemdokuState(page);
    expect(st4.size).toBe(4);
    expect(st4.difficulty).toBe('grade-3');
    await demo.capture(page, 'four-by-four', 'Breezy 4×4 jewel box for quick warm-ups.');

    // Switch to Grade 6 (6x6)
    await narrator.speakDuring(page, NARRATION.sixBySix, async () => {
      await demoClick(page, page.locator('#btn-settings'), paced);
      await expect(page.locator('#modal-settings')).toBeVisible();
      await demoSelect(page, page.locator('#cfg-difficulty'), 'grade-6', paced);
      await demoSelect(page, page.locator('#cfg-size'), '6', paced);
      await demoType(page, page.locator('#cfg-seed'), 'EMRLD6', paced);
      await demoClick(page, page.locator('#btn-apply-settings'), paced);
      await page.waitForFunction(
        () =>
          (window as unknown as { __gemdoku: { getState: () => { size: number } } }).__gemdoku.getState()
            .size === 6
      );
      if (paced) await page.waitForTimeout(450);
    });

    const st6 = await getGemdokuState(page);
    expect(st6.size).toBe(6);
    expect(page.url()).toContain('size=6');
    await demo.capture(page, 'six-by-six', '6×6 jewel box with 2×3 sub-boxes and URL-synced settings.');

    // Load Daily Puzzle and open Help modal briefly
    await narrator.speakDuring(page, NARRATION.daily, async () => {
      await demoClick(page, page.locator('#btn-daily'), paced);
      await page.waitForFunction(
        () =>
          (window as unknown as { __gemdoku: { getState: () => { daily: boolean } } }).__gemdoku.getState()
            .daily === true
      );
      if (paced) await page.waitForTimeout(450);
    });
    expect(page.url()).toContain('daily=1');
    await demo.capture(page, 'daily-puzzle', 'Today’s deterministic Daily Puzzle ready to solve and compare.');

    await demoClick(page, page.locator('#btn-help'), paced);
    await expect(page.locator('#modal-help')).toBeVisible();
    if (paced) await page.waitForTimeout(500);
    await demoClick(page, page.locator('#modal-help .primary-btn'), paced);
    await expect(page.locator('#modal-help')).toBeHidden();

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  }
);
