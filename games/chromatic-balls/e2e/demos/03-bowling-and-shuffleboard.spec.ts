import { test, expect } from '@playwright/test';
import {
  aimAndShootTo,
  defineEpisode,
  getGameState,
  shootCue,
  showIntroSplash,
  showOutroSplash,
  startTable,
  waitForGameReady,
  waitForRallyEnd,
} from '../fixtures/demoHarness';

const NARRATION = {
  alleyIntro:
    'Now we roll onto Table Three, Alley Approach — a fusion of Golf and Bowling with a waxed central lane, flanking gutters, and a six-pin rack.',
  bowlingStrike:
    'Driving straight through the heavy puck sends a cascade into the head pin. Clearing the rack on the first hit awards a Strike and a one point five times multiplier.',
  shuffleIntro:
    'Table Four, Wax and Hanger, brings Shuffleboard onto the felt. Push heavy pucks and prism balls onto the scoring bands worth ten to fifty points.',
  shuffleShot:
    'Feather the shot onto the waxed deck. Perch a puck right on the far edge without tumbling into the gutter pit for a thrilling double-point Hanger.',
  closing:
    'Bowling Strikes and Shuffleboard Hangers supercharge every scorecard. Next, the table comes alive with Pinball flippers and Chromatic Multiball.',
} as const;

defineEpisode(
  test,
  {
    slug: '03-bowling-and-shuffleboard',
    title: 'Episode 3 — Bowling & Shuffleboard',
    testTitle: 'Episode 3: Alley Approach pin strikes and Wax & Hanger shuffleboard deck',
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: 'Episode 3',
      title: 'Bowling & Shuffleboard',
      subtitle: 'Smash waxed-lane bowling Strikes and park pucks on the Shuffleboard Hanger edge.',
      commands: ['Alley Approach', 'STRIKE (1.5×)', 'Wax & Hanger', '2× HANGER'],
    });

    await page.goto(appUrl);
    await waitForGameReady(page);

    const t3 = await startTable(page, 'circuit', 3);
    expect(t3.tableNumber).toBe(3);
    expect(t3.pinsStanding).toBe(6);
    await expect(page.locator('#pill-sports')).toContainText('BOWLING');

    await narrator.say(page, NARRATION.alleyIntro);
    await demo.capture(
      page,
      'alley-approach',
      'Table 3 (Alley Approach): Waxed bowling lane with flanking gutters, heavy puck, and a 6-pin rack.'
    );

    await narrator.speakDuring(page, NARRATION.bowlingStrike, async () => {
      // Drive straight down the center lane through the heavy puck into the 6-pin rack
      await shootCue(page, 760, 0, 0, 0.3);
      if (paced) await page.waitForTimeout(1800);
      await waitForRallyEnd(page, paced, 6500);
    });

    const afterStrike = await getGameState(page);
    expect(afterStrike.pinsStanding).toBeLessThan(6);
    await demo.capture(
      page,
      'bowling-strike',
      'After driving down Alley Approach — pins scattered across the green and score boosted.'
    );

    const t4 = await startTable(page, 'circuit', 4);
    expect(t4.tableNumber).toBe(4);
    await expect(page.locator('#pill-sports')).toContainText('SHUFFLEBOARD');

    await narrator.say(page, NARRATION.shuffleIntro);
    await demo.capture(
      page,
      'wax-and-hanger',
      'Table 4 (Wax & Hanger): Waxed shuffleboard scoring zones (10, 20, 30, 50) guarding a far-edge drop-off.'
    );

    await narrator.speakDuring(page, NARRATION.shuffleShot, async () => {
      // Nudge the upper heavy puck cleanly onto the waxed Shuffleboard scoring deck
      await aimAndShootTo(page, 310, 275, 420, 0, 0.1);
      if (paced) await page.waitForTimeout(1800);
      await waitForRallyEnd(page, paced, 6500);
    });

    const afterShuffle = await getGameState(page);
    expect(afterShuffle.strokes).toBeGreaterThanOrEqual(1);
    await demo.capture(
      page,
      'shuffleboard-deck',
      'Heavy pucks gliding onto the waxed Shuffleboard scoring zones on Table 4.'
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  }
);
