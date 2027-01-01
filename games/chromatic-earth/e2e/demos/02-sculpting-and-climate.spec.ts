import { expect, test } from "@playwright/test";
import {
  advancePlanet,
  applyToolAt,
  defineEpisode,
  demoClick,
  demoSetRange,
  orbitGlobe,
  showIntroSplash,
  showOutroSplash,
  waitForPlanetReady,
} from "../fixtures/demoHarness.ts";

const NARRATION = {
  intro:
    "In Lesson Two, we take direct control of geology and climate. Here is Snowball Earth — a frozen, high-albedo ice world trapped in a runaway cooling loop.",
  timeAndSpeed:
    "Use the bottom command dock to choose your simulation speed and Time Scale — Geologic for continental drift and volcanoes, Evolutionary for life, or Civilized for empires.",
  terrainTools:
    "Filter the toolbelt by Terrain, widen your hexagonal brush radius, and trigger volcanic eruptions. Every intervention spends Omega energy, which regenerates steadily over time.",
  climateThaw:
    "Now switch to Climate tools and inject carbon dioxide. Notice how warming melts bright polar ice, exposing darker oceans that absorb even more sunlight — a positive feedback loop.",
  observatory:
    "Open the Planetary Observatory with G at any time to plot temperature, carbon dioxide, and oxygen over time alongside plain-English Gaia Advisor tips.",
  closing:
    "You have thawed a frozen planet using coupled geology and climate rules. Next, we explore Daisyworld and nurture a thriving biosphere.",
} as const;

defineEpisode(
  test,
  {
    slug: "02-sculpting-and-climate",
    title: "Episode 2 — Terraforming, Climate & Time Scales",
    testTitle: "Thaw Snowball Earth with Terrain & Climate tools, Time Scales, and Observatory graphs",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Lesson 2 of 5",
      title: "Terraforming & Climate Control",
      subtitle:
        "Master Omega energy, Time Scales, hex brush radius, volcanism, greenhouse warming, and live Observatory charts.",
      commands: ["Terrain & Climate Tools", "Geo · Evo · Civ Scales", "G · Observatory", "Snowball Earth"],
    });

    await page.goto(`${appUrl}?scenario=snowball-earth&seed=42&theme=mainMenu&difficulty=grade-6`);
    await waitForPlanetReady(page);
    await advancePlanet(page, 12, paced);

    await narrator.say(page, NARRATION.intro);
    await demo.capture(
      page,
      "01-snowball-earth-frozen",
      "Snowball Earth begins locked in reflective ice sheets at sub-zero global temperatures.",
    );

    await narrator.speakDuring(page, NARRATION.timeAndSpeed, async () => {
      await demoClick(page, page.locator('[data-scale="geologic"]'), paced, 220);
      await demoClick(page, page.locator('[data-speed="4"]'), paced, 220);
    });

    await narrator.speakDuring(page, NARRATION.terrainTools, async () => {
      await demoClick(page, page.locator('[data-cat="geo"]'), paced, 240);
      await demoSetRange(page, page.locator("#brush-radius"), 5, paced);
      await demoClick(page, page.locator('[data-tool="volcano"]'), paced, 240);
      await applyToolAt(page, 210, 128, "volcano", 5, paced);
      await applyToolAt(page, 310, 120, "volcano", 5, paced);
      await advancePlanet(page, 24, paced);
    });
    await demo.capture(
      page,
      "02-volcanoes-sculpted",
      "Triggering volcanoes uplifts 3D hex ridges, injects CO₂, and enriches surrounding soil.",
    );

    await narrator.speakDuring(page, NARRATION.climateThaw, async () => {
      await demoClick(page, page.locator('[data-cat="climate"]'), paced, 240);
      await demoClick(page, page.locator('[data-tool="co2-up"]'), paced, 240);
      for (let i = 0; i < 6; i++) {
        await applyToolAt(page, 256, 128, "co2-up", 4, false);
      }
      await advancePlanet(page, 65, paced);
      await orbitGlobe(page, 0.12, 0.04, paced);
    });
    await demo.capture(
      page,
      "03-oceans-thawing",
      "Greenhouse warming breaks the ice-albedo trap, thawing dark oceans that accelerate planetary recovery.",
    );

    await narrator.speakDuring(page, NARRATION.observatory, async () => {
      await demoClick(page, page.locator("#btn-observatory"), paced, 300);
      await expect(page.locator("#observatory-drawer")).toBeVisible();
      await advancePlanet(page, 35, paced);
    });
    await demo.capture(
      page,
      "04-observatory-warming-curve",
      "The Planetary Observatory plots temperature and CO₂ trends live alongside contextual Gaia Advisor tips.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
