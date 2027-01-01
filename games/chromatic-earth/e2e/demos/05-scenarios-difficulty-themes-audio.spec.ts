import { expect, test } from "@playwright/test";
import {
  advancePlanet,
  defineEpisode,
  demoClick,
  demoSelect,
  openSettingsModal,
  showIntroSplash,
  showOutroSplash,
  waitForPlanetReady,
} from "../fixtures/demoHarness.ts";

const NARRATION = {
  intro:
    "In our final lesson, let's customize your experience — exploring all six scenarios, eleven calibrated difficulty levels, perceptual color themes, and adaptive procedural music.",
  guide:
    "Click the question mark button at any time to open the Planetary Steward's Guide for a quick reference of shortcuts and core ecological feedback loops.",
  settingsAndScenarios:
    "Press S or click Settings to open the consolidated Game Settings modal. Choose any of six worlds, set a custom planet seed, or pick Compact, Standard, or High Detail geodesic hex resolution.",
  difficultyAndThemes:
    "Difficulty spans eleven standardized tiers — from unlimited-Omega Grade Three for relaxed exploration to Grade Ten Normal and unforgiving Insane. Spectrum Themes switch instantly between dark and light palettes.",
  synthAndFrontier:
    "Expand the live Tartlet Synth panel to watch the adaptive soundtrack respond to biodiversity and ecological stress, then launch Red Frontier to terraform a dry desert world from scratch.",
  closing:
    "Your settings, scenario, and planet seed live right in the page URL so you can share any world with a single link. Enjoy shaping your living planet in Chromatic Earth!",
} as const;

defineEpisode(
  test,
  {
    slug: "05-scenarios-difficulty-themes-audio",
    title: "Episode 5 — Scenarios, Difficulty, Themes & Synth",
    testTitle: "Explore Steward's Guide, consolidated Settings, 11-level difficulty, themes, Synth, and Red Frontier",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Lesson 5 of 5",
      title: "Scenarios, Difficulty, Themes & Audio",
      subtitle:
        "Master the Steward's Guide, six curated worlds, eleven difficulty tiers, ThemeCAD palettes, and the live Tartlet Synth.",
      commands: ["? · Steward's Guide", "S · Game Settings", "11 Difficulty Tiers", "ThemeCAD & Tartlet"],
    });

    await page.goto(`${appUrl}?scenario=living-earth&seed=42&theme=mainMenu`);
    await waitForPlanetReady(page);
    await advancePlanet(page, 20, paced);

    await narrator.say(page, NARRATION.intro);

    await narrator.speakDuring(page, NARRATION.guide, async () => {
      await demoClick(page, page.locator("#btn-help"), paced, 280);
      await expect(page.locator("#help-modal")).toBeVisible();
      await page.waitForTimeout(paced ? 600 : 120);
    });
    await demo.capture(
      page,
      "01-stewards-guide",
      "The Planetary Steward's Guide summarizes controls and key climate/civilization feedback loops.",
    );
    await demoClick(page, page.locator("#btn-close-help"), paced, 180);

    await narrator.speakDuring(page, NARRATION.settingsAndScenarios, async () => {
      await openSettingsModal(page, paced);
      await expect(page.locator("#settings-modal")).toBeVisible();
      await demoSelect(page, page.locator("#sel-scenario"), "red-frontier", paced);
    });
    await demo.capture(
      page,
      "02-settings-scenarios",
      "Consolidated Game Settings collects Scenarios, Planet Seed, Hex Resolution, Difficulty, Themes, and Audio.",
    );

    await narrator.speakDuring(page, NARRATION.difficultyAndThemes, async () => {
      await demoSelect(page, page.locator("#sel-difficulty"), "grade-6", paced);
      await demoSelect(page, page.locator("#sel-theme"), "synthwave", paced);
      await page.waitForTimeout(paced ? 400 : 120);
    });
    await demo.capture(
      page,
      "03-synthwave-theme-and-difficulty",
      "Selecting Synthwave updates every glassmorphic surface and accent token instantaneously.",
    );

    await narrator.speakDuring(page, NARRATION.synthAndFrontier, async () => {
      await demoClick(page, page.locator("#btn-toggle-synth"), paced, 260);
      await expect(page.locator("#synth-drawer")).toBeVisible();
      await page.waitForTimeout(paced ? 500 : 140);
      await demo.capture(
        page,
        "04-tartlet-synth-drawer",
        "The live Tartlet Synth drawer exposes the adaptive procedural soundtrack inside Game Settings.",
      );
      await demoSelect(page, page.locator("#sel-theme"), "mainMenu", paced);
      await demoClick(page, page.locator("#btn-apply-world"), paced, 300);
      await waitForPlanetReady(page);
      await advancePlanet(page, 25, paced);
    });
    await demo.capture(
      page,
      "05-red-frontier-launched",
      "Launching Red Frontier opens a cold, arid world ready to be warmed, hydrated, and seeded with life.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
