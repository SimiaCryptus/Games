import { expect, test } from "@playwright/test";
import {
  advancePlanet,
  applyToolAt,
  defineEpisode,
  demoClick,
  orbitGlobe,
  showIntroSplash,
  showOutroSplash,
  waitForPlanetReady,
} from "../fixtures/demoHarness.ts";

const NARRATION = {
  intro:
    "Lesson Four tackles the hardest challenge in Chromatic Earth: intelligent life. Whether sparked naturally or dropped with a Monolith, civilizations begin as a triumph — then push their planet toward disaster.",
  acceleration:
    "In Anthropocene Brink, rival industrial nations tap ancient buried fossil carbon. Population surges into the hundreds of millions as cities light up the globe and carbon dioxide climbs.",
  civOverlay:
    "Switch to the Civs overlay — key six — to inspect rival faction borders, remaining fossil-carbon veins, pollution plumes, and flashing resource-war frontlines.",
  overshoot:
    "Open the Observatory to watch population race ahead of carrying capacity. As scarcity stress spikes, desperate atomic-era rivals escalate into nuclear winter — causing a dramatic population crash.",
  stewardship:
    "As planetary steward, you can fight overshoot with Scrub CO₂, Orbital Shade, reforestation, or Crisis tools — or fast-forward deep time to watch nature slowly reclaim the ruins.",
  closing:
    "Keeping an industrial civilization alive without breaking its biosphere is the ultimate test. In Episode Five, we tour all six scenarios, eleven difficulty tiers, themes, and adaptive audio.",
} as const;

defineEpisode(
  test,
  {
    slug: "04-civilization-and-collapse",
    title: "Episode 4 — Civilization, Overshoot & Collapse",
    testTitle: "Witness the Great Acceleration, Civs overlay, resource wars, and stewardship interventions",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Lesson 4 of 5",
      title: "Civilization & Ecological Reckoning",
      subtitle:
        "Experience the Great Acceleration, inspect rival factions and fossil reserves, and intervene against overshoot and collapse.",
      commands: ["6 · Civs Overlay", "Scrub CO₂ & Shade", "Fossil Reserves", "Overshoot & Collapse"],
    });

    await page.goto(`${appUrl}?scenario=anthropocene-brink&seed=42&theme=mainMenu`);
    await waitForPlanetReady(page);
    await advancePlanet(page, 40, paced);

    await narrator.say(page, NARRATION.intro);
    await demo.capture(
      page,
      "01-great-acceleration-3d",
      "Industrial civilizations spread across continents, triggering the Great Acceleration milestone.",
    );

    await narrator.speakDuring(page, NARRATION.acceleration, async () => {
      await advancePlanet(page, 60, paced);
      await orbitGlobe(page, 0.16, -0.04, paced);
    });

    await narrator.speakDuring(page, NARRATION.civOverlay, async () => {
      await demoClick(page, page.locator("#btn-view"), paced, 260);
      await demoClick(page, page.locator('[data-overlay="civ"]'), paced, 260);
      await advancePlanet(page, 45, paced);
    });
    await demo.capture(
      page,
      "02-civs-factions-and-wars",
      "The Civs overlay reveals rival faction territories, buried fossil basins, pollution, and active warzones.",
    );

    await narrator.speakDuring(page, NARRATION.overshoot, async () => {
      await demoClick(page, page.locator("#btn-observatory"), paced, 260);
      await expect(page.locator("#observatory-drawer")).toBeVisible();
      await advancePlanet(page, 180, paced);
    });
    await demo.capture(
      page,
      "03-overshoot-observatory",
      "Observatory charts capture the classic overshoot curve as CO₂ and scarcity stress surge while population peaks.",
    );

    await narrator.speakDuring(page, NARRATION.stewardship, async () => {
      await demoClick(page, page.locator('[data-cat="climate"]'), paced, 220);
      await demoClick(page, page.locator('[data-tool="co2-down"]'), paced, 200);
      await applyToolAt(page, 256, 128, "co2-down", 4, paced);
      await demoClick(page, page.locator('[data-tool="sunshade"]'), paced, 200);
      await applyToolAt(page, 256, 128, "sunshade", 4, paced);
      await advancePlanet(page, 40, paced);
    });
    await demo.capture(
      page,
      "04-stewardship-intervention",
      "Deploying Scrub CO₂ and Orbital Sunshades helps cool a planet pushed to the brink.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
