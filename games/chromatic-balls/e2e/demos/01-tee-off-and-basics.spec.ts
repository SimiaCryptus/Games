import { test, expect } from '@playwright/test';
import {
  aimAndShootTo,
  defineEpisode,
  demoClick,
  demoDragCanvas,
  getGameState,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
  waitForRallyEnd,
} from '../fixtures/demoHarness';

const NARRATION = {
  title:
    'Welcome to Chromatic Balls — a three-D tabletop physics arena uniting Golf, Pool, Billiards, Bowling, Shuffleboard, and Pinball on one live felt.',
  teeOff:
    'Let us tee off on Table One, The Velvet Tee. The rule strip shows the active sports, while the top bar tracks Stroke, Par, Score, and Combo.',
  breakShot:
    'Drag back from the cue ball like a slingshot and release to fire. Potting colored object balls builds your combo multiplier across the table.',
  approachAndCup:
    'To close the hole, guide the cue ball gently into the glowing green Golf Cup — slow enough not to lip out — to earn your Par bonus.',
  helpAndReset:
    'Need a refresher mid-round? Tap the question mark button for all six-sport rules and keyboard shortcuts, or hit Reset anytime to replay the hole.',
  closing:
    'That is the core loop of Chromatic Balls. Up next, we add English spin, three-rail bank shots, and live three-D camera angles.',
} as const;

defineEpisode(
  test,
  {
    slug: '01-tee-off-and-basics',
    title: 'Episode 1 — Tee Off & Core Loop',
    testTitle: 'Episode 1: Title screen, slingshot shots, pockets, and controls',
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: 'Episode 1',
      title: 'Tee Off & Core Loop',
      subtitle: 'Six tabletop sports fused on one live 3D felt — aim, pot balls, and sink the Cup.',
      commands: ['Tee Off', 'Slingshot Aim', 'Golf Cup', 'Help (?)'],
    });

    await page.goto(appUrl);
    await waitForGameReady(page);
    await expect(page.locator('#overlay-title')).toHaveText('Chromatic Balls');

    await narrator.say(page, NARRATION.title);
    await demo.capture(
      page,
      'title-screen',
      'Chromatic Balls title overlay with Grand Circuit mode and Table 1 selected over the 3D tabletop.'
    );

    await narrator.speakDuring(page, NARRATION.teeOff, async () => {
      await demoClick(page, page.locator('#btn-primary'), paced);
      await expect(page.locator('#overlay')).toBeHidden();
      await expect(page.locator('#hud-table')).toContainText('The Velvet Tee');
      if (paced) await page.waitForTimeout(400);
    });
    await demo.capture(
      page,
      'table-one-tee',
      'Table 1 (The Velvet Tee): Cue ball on the tee, colored object balls, sand trap, and glowing Golf Cup.'
    );

    await narrator.speakDuring(page, NARRATION.breakShot, async () => {
      // Visual slingshot drag on canvas to demonstrate the aim line & break shot
      await demoDragCanvas(page, '#game-canvas', [0.24, 0.5], [0.14, 0.54], paced);
      const afterDrag = await getGameState(page);
      if (afterDrag.strokes === 0) {
        // Fallback deterministic shot directly into the upper-left object ball
        await aimAndShootTo(page, 350, 265, 560, 0.1, 0.25);
      }
      if (paced) await page.waitForTimeout(1400);
      await waitForRallyEnd(page, paced, 6000);
    });

    const afterBreak = await getGameState(page);
    expect(afterBreak.strokes).toBeGreaterThanOrEqual(1);
    await demo.capture(
      page,
      'opening-break',
      'After the opening break shot on The Velvet Tee — stroke counter and live score updated.'
    );

    await narrator.speakDuring(page, NARRATION.approachAndCup, async () => {
      const st = await getGameState(page);
      if (st.phase === 'aim' && st.cup) {
        await aimAndShootTo(page, st.cup.x, st.cup.y, 440, 0, 0.15);
      }
      if (paced) await page.waitForTimeout(1600);
      await waitForRallyEnd(page, paced, 6000);
    });
    await demo.capture(
      page,
      'approach-shot',
      'Cue ball advancing toward the glowing green Golf Cup on the far right of the tabletop.'
    );

    await narrator.speakDuring(page, NARRATION.helpAndReset, async () => {
      await demoClick(page, page.locator('#btn-help'), paced);
      await expect(page.locator('#help-modal')).toBeVisible();
      if (paced) await page.waitForTimeout(1200);
    });
    await demo.capture(
      page,
      'help-modal',
      'Controls & 6-Sport Rules modal detailing slingshot aiming, English spin, flippers, and shortcuts.'
    );

    await demoClick(page, page.locator('#btn-close-help'), paced);
    await expect(page.locator('#help-modal')).toBeHidden();

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  }
);
