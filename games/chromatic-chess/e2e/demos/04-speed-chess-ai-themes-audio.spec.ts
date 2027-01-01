import { expect, test } from "@playwright/test";
import {
  defineEpisode,
  demoClick,
  demoSelect,
  openSettingsTab,
  playUciMove,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from "../fixtures/demoHarness.ts";

const NARRATION = {
  intro:
    "In this episode, we customize timed Speed Chess clocks, tune AI personality genomes, switch perceptual OKLab color themes, and open the adaptive Tartlet synth studio.",
  clockSetup:
    "Under Clock and Rules in Game Settings, choose Bullet, Blitz, or Rapid presets — or dial in asymmetric White and Black base times, Fischer increments, move delays, and your preferred Undo limit.",
  clockLive:
    "Let's launch a Blitz 3-plus-2 match with a 3-undo limit. Making a move starts the opponent's clock and adds the two-second Fischer increment immediately.",
  aiGenome:
    "Under AI, Theme, and Sound, pick any of the eleven Cognotik difficulty tiers and switch between distinct AI personalities like Berserker or Iron Fortress — or open the Genome Tuner to customize evaluation weights and import evolved champions.",
  themesAndSynth:
    "Eleven ThemeCAD OKLab palettes transform both the 2D and 3D boards instantaneously, while the Tartlet Adaptive Synth studio lets you control the live procedural chamber-synth soundtrack.",
  closing:
    "That completes our tour of Chromatic Chess. Jump in, customize your board and AI opponent, and play right in your browser or terminal!",
} as const;

defineEpisode(
  test,
  {
    slug: "04-speed-chess-ai-themes-audio",
    title: "Episode 4 — Speed Chess, AI Genomes, Themes & Synth",
    testTitle: "Blitz 3+2 clocks, configurable undos, AI Genome Tuner, ThemeCAD palettes, and Tartlet Synth",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Episode 4",
      title: "Speed Chess, AI Genomes & Synth",
      subtitle:
        "Customize Fischer-increment speed chess clocks, tune 32-gene AI personalities, switch 11 OKLab palettes, and drive the Tartlet synth.",
      commands: ["Blitz 3+2 Clock", "Undo Policy", "AI Genomes", "ThemeCAD & Tartlet"],
    });

    await page.goto(`${appUrl}?view=2d&theme=mainMenu&opponent=human`);
    await waitForGameReady(page);

    await narrator.say(page, NARRATION.intro);

    await narrator.speakDuring(page, NARRATION.clockSetup, async () => {
      await openSettingsTab(page, "tab-clock", paced);
      await demoSelect(page, page.locator("#sel-clock-preset"), "3+2", paced, 240);
      await demoSelect(page, page.locator("#sel-undo-policy"), "3", paced, 240);
    });
    await demo.capture(
      page,
      "01-clock-and-undo-settings",
      "Clock & Rules provides Bullet/Blitz/Rapid presets, custom base times, Fischer increments, move delays, and configurable Undo limits.",
    );

    await narrator.speakDuring(page, NARRATION.clockLive, async () => {
      await demoClick(page, page.locator("#btn-apply-clock"), paced, 280);
      await expect(page.locator("#clock-card")).toBeVisible();
      await playUciMove(page, "e2e4", paced);
      await page.waitForTimeout(paced ? 600 : 250);
    });
    await demo.capture(
      page,
      "02-blitz-clock-live",
      "Live dual digital clocks display active-turn highlight, Fischer increment, Pause/Resume, and remaining Undo count.",
    );

    await narrator.speakDuring(page, NARRATION.aiGenome, async () => {
      await openSettingsTab(page, "tab-prefs", paced);
      await demoSelect(page, page.locator("#sel-personality"), "berserker", paced, 240);
      await demoClick(page, page.locator("#btn-open-genome"), paced, 280);
      await expect(page.locator("#modal-genome")).toBeVisible();
    });
    await demo.capture(
      page,
      "03-ai-genome-tuner",
      "The AI Personality & Genome Tuner exposes live evaluation sliders and JSON import/export for genomes evolved in chromatic-cli.",
    );
    await demoClick(page, page.locator('[data-close="modal-genome"]').first(), paced, 200);

    await narrator.speakDuring(page, NARRATION.themesAndSynth, async () => {
      await openSettingsTab(page, "tab-prefs", paced);
      await demoSelect(page, page.locator("#sel-palette"), "synthwave", paced, 260);
      await demoClick(page, page.locator("#btn-open-synth"), paced, 280);
      await expect(page.locator("#synth-drawer")).toBeVisible();
      await page.waitForTimeout(paced ? 400 : 200);
    });
    await demo.capture(
      page,
      "04-synthwave-and-tartlet",
      "ThemeCAD Synthwave palette paired with the live Tartlet Adaptive Synth studio drawer.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
