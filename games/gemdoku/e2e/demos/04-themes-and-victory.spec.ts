import { test, expect } from '@playwright/test';
import {
  applyTheme,
  defineEpisode,
  demoClick,
  findEmptyCells,
  getGemdokuState,
  showIntroSplash,
  showOutroSplash,
  solveCellViaTray,
  waitForGameReady,
} from '../fixtures/demoHarness';

const NARRATION = {
  intro:
    'Gemdoku connects seamlessly with Cognotik site themes and procedural Web Audio, keeping every jewel sharp against dark velvet or bright daylight.',
  themes:
    'Switch effortlessly between glowing Synthwave neon, crisp Daylight paper, and deep Jungle Biome palettes — all synced live through the shared theme bus.',
  audio:
    'Each gem you socket chimes on a pentatonic crystal bell scale, and you can mute or unmute sound effects anytime right from the top bar.',
  solve:
    'Watch what happens as we finish this four by four jewel box. Completing any row, column, or box sends a golden shimmer wave across its gems, leading right into the victory celebration.',
  closing:
    'Every row, column, and box gleams in harmony. Thanks for watching Gemdoku — pick a puzzle and start socketing!',
} as const;

defineEpisode(
  test,
  {
    slug: '04-themes-and-victory',
    title: 'Episode 4 — Themes, Audio & Completing the Jewel Box',
    testTitle: 'Episode 4: Cognotik themes, audio toggle, unit shimmer wave & full victory flow',
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: 'Episode 4',
      title: 'Themes, Audio & Victory',
      subtitle: 'Live Cognotik themes, crystalline chimes, and completing a jewel box.',
      commands: ['Themes', 'Audio (🔊)', 'Shimmer Wave', 'Victory'],
    });

    await page.goto(`${appUrl}?size=4&seed=CROWN4&difficulty=grade-3`);
    const initial = await waitForGameReady(page);
    expect(initial.size).toBe(4);

    await narrator.say(page, NARRATION.intro);

    // Cycle contrasting Cognotik themes
    await narrator.speakDuring(page, NARRATION.themes, async () => {
      await applyTheme(page, 'synthwave');
      if (paced) await page.waitForTimeout(750);
    });
    await demo.capture(page, 'theme-synthwave', 'Gemdoku styled with the vibrant Synthwave theme.');

    await applyTheme(page, 'newGame');
    if (paced) await page.waitForTimeout(500);
    await demo.capture(page, 'theme-daylight', 'Gemdoku in crisp Daylight (newGame) light theme.');

    await applyTheme(page, 'jungleBiome');
    if (paced) await page.waitForTimeout(400);
    await applyTheme(page, 'mainMenu');

    // Toggle audio mute on and back off
    await narrator.speakDuring(page, NARRATION.audio, async () => {
      await demoClick(page, page.locator('#btn-sound'), paced);
      await expect(page.locator('#btn-sound')).toHaveAttribute('aria-pressed', 'false');
      if (paced) await page.waitForTimeout(400);
      await demoClick(page, page.locator('#btn-sound'), paced);
      await expect(page.locator('#btn-sound')).toHaveAttribute('aria-pressed', 'true');
    });

    // Solve all remaining empty sockets on the 4x4 board to trigger unit waves & victory
    const remaining = findEmptyCells(initial);
    expect(remaining.length).toBeGreaterThan(0);

    await narrator.speakDuring(page, NARRATION.solve, async () => {
      for (let i = 0; i < remaining.length; i++) {
        const idx = remaining[i];
        await solveCellViaTray(page, idx, initial.solution[idx], paced);
      }
      await expect(page.locator('#modal-victory')).toBeVisible({ timeout: 5000 });
      if (paced) await page.waitForTimeout(600);
    });

    const finalState = await getGemdokuState(page);
    expect(finalState.solved).toBe(true);
    await demo.capture(page, 'victory-modal', 'Jewel Box Complete victory celebration modal with solve stats.');

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  }
);
