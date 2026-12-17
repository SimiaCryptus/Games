import { test, expect } from '@playwright/test';
import {
  defineEpisode,
  demoClick,
  demoSelect,
  getGameState,
  selectSpectrumTheme,
  shootCue,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from '../fixtures/demoHarness';

const NARRATION = {
  modesIntro:
    'Beyond the Grand Circuit, Chromatic Balls offers Par Attack for pure Golf scorecards and Pinball Rush — a frantic three-minute arcade sprint.',
  pinballRush:
    'Selecting Pinball Rush activates the live countdown timer in the header, rewarding rapid combos and non-stop bumper chains before the clock runs out.',
  spectrumIntro:
    'Every felt, rail, and ball is powered by ThemeCAD perceptual color palettes. Open the Spectrum menu to lock theme drift or switch looks on the fly.',
  lightTheme:
    'From neon Synthwave to crisp Daylight palettes like New Game, every theme preserves high-contrast readability across both the interface and the three-D arena.',
  synthDrawer:
    'Finally, tap Synth to open the live Tartlet procedural audio engine — generating an adaptive multi-track soundtrack and six-sport sound effects with zero audio files.',
  closing:
    'Six sports, ten handcrafted tables plus Endless Tour, perceptual palettes, and live procedural synth. Thanks for watching Chromatic Balls!',
} as const;

defineEpisode(
  test,
  {
    slug: '05-modes-spectrum-and-synth',
    title: 'Episode 5 — Modes, Spectrum & Synth',
    testTitle: 'Episode 5: Arcade modes, ThemeCAD Spectrum themes, and live Tartlet Synth',
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: 'Episode 5',
      title: 'Modes, Spectrum & Synth',
      subtitle: 'Pinball Rush arcade mode, ThemeCAD OKLab palettes, and live Tartlet procedural audio.',
      commands: ['Pinball Rush', 'Spectrum Themes', 'Lock Drift', 'Live Synth'],
    });

    await page.goto(`${appUrl}?difficulty=hard`);
    await waitForGameReady(page);
    await expect(page.locator('#overlay')).toBeVisible();
    await expect(page.locator('#hud-difficulty-badge')).toBeVisible();

    await narrator.speakDuring(page, NARRATION.modesIntro, async () => {
      await demoSelect(page, page.locator('#select-mode'), 'arcade', paced);
      await demoSelect(page, page.locator('#select-table'), '5', paced);
      if (paced) await page.waitForTimeout(500);
    });

    await narrator.speakDuring(page, NARRATION.pinballRush, async () => {
      await demoClick(page, page.locator('#btn-primary'), paced);
      await expect(page.locator('#overlay')).toBeHidden();
      await expect(page.locator('#hud-mode-badge')).toHaveText('PINBALL RUSH');
      await expect(page.locator('#stat-timer-wrap')).toBeVisible();
      await shootCue(page, 580, -250, 0, 0.2);
      if (paced) await page.waitForTimeout(900);
    });

    const arcadeState = await getGameState(page);
    expect(arcadeState.mode).toBe('arcade');
    await demo.capture(
      page,
      'pinball-rush-mode',
      'Pinball Rush 3-minute arcade mode on Hard difficulty with the live countdown timer in the header.'
    );

    await narrator.speakDuring(page, NARRATION.spectrumIntro, async () => {
      await demoClick(page, page.locator('details.theme-dropdown > summary'), paced);
      await demoClick(page, page.locator('#toggle-lock-theme'), paced);
      await selectSpectrumTheme(page, 'Synthwave', paced);
      if (paced) await page.waitForTimeout(700);
    });
    await demo.capture(
      page,
      'spectrum-picker',
      'ThemeCAD Spectrum picker open with theme drift locked and Synthwave palette active.'
    );

    await narrator.speakDuring(page, NARRATION.lightTheme, async () => {
      await selectSpectrumTheme(page, 'New Game', paced);
      if (paced) await page.waitForTimeout(800);
      await selectSpectrumTheme(page, 'Solstice', paced);
      if (paced) await page.waitForTimeout(600);
      // Close the Spectrum dropdown cleanly
      await demoClick(page, page.locator('details.theme-dropdown > summary'), paced);
    });
    await demo.capture(
      page,
      'theme-solstice',
      'Solstice ThemeCAD palette applied live to both HUD tokens and the 3D tabletop arena.'
    );

    await narrator.speakDuring(page, NARRATION.synthDrawer, async () => {
      await demoClick(page, page.locator('#btn-audio-drawer'), paced);
      await expect(page.locator('#audio-drawer')).toBeVisible();
      if (paced) await page.waitForTimeout(1200);
    });
    await demo.capture(
      page,
      'tartlet-synth-drawer',
      'Live Tartlet Synth drawer displaying the zero-asset procedural soundtrack controls alongside the arena.'
    );

    await demoClick(page, page.locator('#btn-close-audio'), paced);
    await expect(page.locator('#audio-drawer')).toBeHidden();

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  }
);
