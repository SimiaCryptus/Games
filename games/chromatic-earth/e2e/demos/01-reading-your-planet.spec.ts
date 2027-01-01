import { expect, test } from "@playwright/test";
import {
  advancePlanet,
  defineEpisode,
  demoClick,
  demoClickPoint,
  demoHoverPoint,
  orbitGlobe,
  showIntroSplash,
  showOutroSplash,
  waitForPlanetReady,
} from "../fixtures/demoHarness.ts";

const NARRATION = {
  intro:
    "Welcome to Chromatic Earth — a living planetary simulation built on thousands of sculpted hexagonal tiles with zero polar distortion. Let's learn how to read your world before making your first move.",
  vitals:
    "Across the top bar, every vital is live: planetary age, mean temperature, carbon dioxide, oxygen, biodiversity, civilization population, and your regenerating Omega energy budget.",
  inspect:
    "Hover anywhere on the globe to highlight a hex tile and preview its biome and temperature. Click with the Inspect tool to pin the full Cell Inspector for elevation, moisture, soil, and dominant life.",
  orbitAndMap:
    "Drag freely to orbit the three-dimensional globe, or press V to switch to the crisp two-dimensional World Map with latitude lines and animated wind streamlines.",
  overlays:
    "Press keys one through six — or click the overlay bar — to inspect tectonic plates, thermal heatmaps, rainfall and rivers, dominant life clades, and rival civilizations.",
  closing:
    "Now that you can read every layer of your planet, Episode Two shows how to sculpt continents, manage Omega energy, and thaw a frozen Snowball Earth.",
} as const;

defineEpisode(
  test,
  {
    slug: "01-reading-your-planet",
    title: "Episode 1 — Reading Your Living Planet",
    testTitle: "Hexagonal 3D globe, planetary vitals, Cell Inspector, 2D Map, and data overlays",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Lesson 1 of 5",
      title: "Reading Your Living Planet",
      subtitle:
        "Learn the hexagonal 3D globe, live planetary vitals, Cell Inspector, 2D World Map, and all six diagnostic overlays.",
      commands: ["V · 3D / 2D View", "1–6 · Data Overlays", "Click · Cell Inspector", "Drag · Orbit Globe"],
    });

    await page.goto(`${appUrl}?scenario=living-earth&seed=42&theme=mainMenu`);
    await waitForPlanetReady(page);
    await expect(page.locator(".stage-canvas-3d")).toBeVisible();
    await advancePlanet(page, 25, paced);

    await narrator.say(page, NARRATION.intro);
    await demo.capture(
      page,
      "01-globe-and-vitals",
      "Chromatic Earth boots onto a sculpted 3D Goldberg hexagonal globe with live planetary vitals and overlay legend.",
    );

    await narrator.speakDuring(page, NARRATION.vitals, async () => {
      await orbitGlobe(page, 0.14, -0.04, paced);
    });

    await narrator.speakDuring(page, NARRATION.inspect, async () => {
      const box = await page.locator(".stage-canvas-3d").boundingBox();
      if (box) {
        const cx = box.x + box.width * 0.5;
        const cy = box.y + box.height * 0.48;
        await demoHoverPoint(page, cx, cy, paced);
        await page.waitForTimeout(paced ? 400 : 120);
        await demoClickPoint(page, cx, cy, paced);
      }
      await expect(page.locator("#inspector-card")).toBeVisible();
    });
    await demo.capture(
      page,
      "02-cell-inspector-3d",
      "Clicking any hex tile pins the Cell Inspector with exact latitude, elevation, temperature, moisture, and life.",
    );
    await demoClick(page, page.locator("#btn-close-inspector"), paced, 150);

    await narrator.speakDuring(page, NARRATION.orbitAndMap, async () => {
      await demoClick(page, page.locator("#btn-view"), paced, 300);
      await expect(page.locator(".stage-canvas-2d")).toBeVisible();
    });
    await demo.capture(
      page,
      "03-world-map-2d",
      "Pressing V or clicking 2D Map switches to a crisp 512×256 hexagonal World Map with latitude ticks.",
    );

    await narrator.speakDuring(page, NARRATION.overlays, async () => {
      await demoClick(page, page.locator('[data-overlay="elevation"]'), paced, 280);
      await page.waitForTimeout(paced ? 450 : 120);
      await demoClick(page, page.locator('[data-overlay="temp"]'), paced, 280);
      await page.waitForTimeout(paced ? 500 : 140);
    });
    await demo.capture(
      page,
      "04-temp-wind-overlay",
      "The Temperature overlay pairs a live thermal color legend with animated three-cell atmospheric wind streamlines.",
    );

    await demoClick(page, page.locator('[data-overlay="biome"]'), paced, 200);
    await demoClick(page, page.locator("#btn-view"), paced, 240);
    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
