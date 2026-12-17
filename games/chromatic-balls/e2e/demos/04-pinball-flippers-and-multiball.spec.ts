import { test, expect } from '@playwright/test';
import {
  defineEpisode,
  getGameState,
  pulseFlippers,
  shootCue,
  showIntroSplash,
  showOutroSplash,
  startTable,
  waitForGameReady,
  waitForRallyEnd,
} from '../fixtures/demoHarness';

const NARRATION = {
  bumperIntro:
    'Table Five, Bumper Parlor, turns the tabletop into a live Pinball machine. Pop bumpers, slingshots, a top spinner, and twin flippers stay active mid-roll.',
  liveFlippers:
    'Launch into the bumper cluster, then tap A and D — or the on-screen flipper buttons — to bat returning balls right back up the playfield.',
  multiballIntro:
    'Jump ahead to Table Eight, Prism Multiball. Three glowing Drop Targets guard the upper rail — sweep them all to unleash Chromatic Multiball into a ten-pin rack.',
  cathedralIntro:
    'Finally, Table Ten, Chromatic Cathedral, unites all six sports at once: boost chute, sand trap, shuffleboard deck, ten-pin rack, drop targets, pop bumpers, and flippers.',
  cathedralAction:
    'Fire into the Cathedral to trigger a full-table chain reaction, batting stray balls with the flippers while aiming for the ultimate Par-six finish.',
  closing:
    'Every Grand Circuit table escalates the six-sport mashup. In our final episode, we explore arcade modes, ThemeCAD palettes, and the live Tartlet Synth.',
} as const;

defineEpisode(
  test,
  {
    slug: '04-pinball-flippers-and-multiball',
    title: 'Episode 4 — Live Flippers & Cathedral',
    testTitle: 'Episode 4: Bumper Parlor flippers, Prism Multiball, and Chromatic Cathedral',
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: 'Episode 4',
      title: 'Live Flippers & Cathedral',
      subtitle: 'Bat balls mid-roll with Pinball flippers, trigger Multiball, and enter the 6-sport Cathedral.',
      commands: ['Flippers (A / D)', 'Pop Bumpers', 'Drop Targets', 'Table 10'],
    });

    await page.goto(appUrl);
    await waitForGameReady(page);

    const t5 = await startTable(page, 'circuit', 5);
    expect(t5.tableNumber).toBe(5);
    await expect(page.locator('#pill-sports')).toContainText('PINBALL');
    await expect(page.locator('#flipper-controls')).toBeVisible();

    await narrator.say(page, NARRATION.bumperIntro);
    await demo.capture(
      page,
      'bumper-parlor',
      'Table 5 (Bumper Parlor): Pop bumpers, pinball slingshots, spinner, and live bottom flipper apron.'
    );

    await narrator.speakDuring(page, NARRATION.liveFlippers, async () => {
      await shootCue(page, 620, -290, 0.2, 0.2);
      await page.waitForTimeout(paced ? 600 : 120);
      await pulseFlippers(page, paced, 3);
    });
    await demo.capture(
      page,
      'live-flippers',
      'Live rally in Bumper Parlor with the flipper control bar active at the bottom of the arena.'
    );
    await waitForRallyEnd(page, paced, 5000);

    const t8 = await startTable(page, 'circuit', 8);
    expect(t8.tableNumber).toBe(8);
    expect(t8.pinsStanding).toBe(10);

    await narrator.speakDuring(page, NARRATION.multiballIntro, async () => {
      // Bank toward the upper Drop Targets & bumper cluster
      await shootCue(page, 460, -490, 0.25, 0.3);
      await page.waitForTimeout(paced ? 900 : 180);
      await pulseFlippers(page, paced, 2);
    });
    await demo.capture(
      page,
      'prism-multiball',
      'Table 8 (Prism Multiball): Upper Drop Targets, Nova and Prism balls, pop bumpers, and 10-pin rack.'
    );
    await waitForRallyEnd(page, paced, 5000);

    const t10 = await startTable(page, 'circuit', 10);
    expect(t10.tableNumber).toBe(10);
    await expect(page.locator('#hud-table')).toContainText('Chromatic Cathedral');

    await narrator.say(page, NARRATION.cathedralIntro);
    await demo.capture(
      page,
      'chromatic-cathedral',
      'Table 10 (Chromatic Cathedral): All six sports unified on a single Par-6 grand finale tabletop.'
    );

    await narrator.speakDuring(page, NARRATION.cathedralAction, async () => {
      await shootCue(page, 660, -210, 0.15, 0.3);
      await page.waitForTimeout(paced ? 800 : 150);
      await pulseFlippers(page, paced, 3);
    });

    const t10After = await getGameState(page);
    expect(t10After.strokes).toBeGreaterThanOrEqual(1);
    await demo.capture(
      page,
      'cathedral-rally',
      'Chromatic Cathedral in live motion — bumpers, pins, flippers, and shuffleboard deck all in play.'
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  }
);
