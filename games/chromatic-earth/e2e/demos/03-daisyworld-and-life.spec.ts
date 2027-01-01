import { expect, test } from "@playwright/test";
import {
  advancePlanet,
  applyToolAt,
  defineEpisode,
  demoClick,
  loadScenario,
  orbitGlobe,
  showIntroSplash,
  showOutroSplash,
  waitForPlanetReady,
} from "../fixtures/demoHarness.ts";

const NARRATION = {
  intro:
    "Lesson Three explores how life actively regulates a planet. We start in Daisyworld — James Lovelock's famous two-species experiment orbiting a steadily brightening star.",
  daisyFeedback:
    "Dark daisies absorb sunlight and warm a cool world. As the star grows brighter, bright white daisies naturally expand to reflect heat — holding global temperature steady with zero player intervention.",
  cambrian:
    "Now let's switch to Cambrian Bloom, where warm oxygenated seas are ready for evolutionary radiation. Filter the dock to Biosphere tools.",
  seedAndMutate:
    "Use Seed Life to plant thriving marine algae and coastal forests, and apply Mutagen to accelerate animal speciation across the continents.",
  lifeOverlay:
    "Switch to the Life overlay — key five — to inspect dominant clades from cyanobacteria and forests to reptiles and mammals, while oxygen stabilizes in the Observatory.",
  closing:
    "Once complex terrestrial fauna thrive across lush continents, your world is ready for the dramatic pivot of Lesson Four: the rise and reckoning of intelligent life.",
} as const;

defineEpisode(
  test,
  {
    slug: "03-daisyworld-and-life",
    title: "Episode 3 — Daisyworld & Nurturing a Biosphere",
    testTitle: "Explore Daisyworld albedo homeostasis, then seed and evolve life in Cambrian Bloom",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Lesson 3 of 5",
      title: "Daisyworld & Living Ecosystems",
      subtitle:
        "See Gaian albedo self-regulation in Daisyworld, then seed flora and evolve complex clades in Cambrian Bloom.",
      commands: ["Daisyworld Feedback", "Seed Life & Mutagen", "5 · Life Overlay", "Great Oxidation"],
    });

    await page.goto(`${appUrl}?scenario=daisyworld&seed=42&theme=mainMenu`);
    await waitForPlanetReady(page);
    await advancePlanet(page, 35, paced);

    await narrator.say(page, NARRATION.intro);
    await demo.capture(
      page,
      "01-daisyworld-early",
      "Daisyworld begins under a dim young sun where dark heat-absorbing daisies warm the surface.",
    );

    await narrator.speakDuring(page, NARRATION.daisyFeedback, async () => {
      await demoClick(page, page.locator("#btn-observatory"), paced, 260);
      await advancePlanet(page, 180, paced);
      await orbitGlobe(page, 0.14, 0.02, paced);
    });
    await demo.capture(
      page,
      "02-daisyworld-homeostasis",
      "As the star brightens, white daisies expand to reflect heat, keeping planetary temperature remarkably flat.",
    );

    await narrator.speakDuring(page, NARRATION.cambrian, async () => {
      await loadScenario(page, "cambrian-bloom", 42, paced);
      await demoClick(page, page.locator('[data-cat="bio"]'), paced, 240);
    });

    await narrator.speakDuring(page, NARRATION.seedAndMutate, async () => {
      await demoClick(page, page.locator('[data-tool="seed-life"]'), paced, 220);
      await applyToolAt(page, 180, 125, "seed-life", 5, paced);
      await applyToolAt(page, 340, 130, "seed-life", 5, paced);
      await demoClick(page, page.locator('[data-tool="mutate"]'), paced, 220);
      await applyToolAt(page, 220, 120, "mutate", 4, paced);
      await advancePlanet(page, 90, paced);
    });
    await demo.capture(
      page,
      "03-cambrian-greening",
      "Seeding life and applying Mutagen accelerates terrestrial forests and vertebrate evolution.",
    );

    await narrator.speakDuring(page, NARRATION.lifeOverlay, async () => {
      await demoClick(page, page.locator('[data-overlay="biosphere"]'), paced, 260);
      await advancePlanet(page, 40, paced);
    });
    await demo.capture(
      page,
      "04-biosphere-clade-map",
      "The Life overlay highlights dominant evolutionary clades while Observatory graphs track rising biodiversity.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
