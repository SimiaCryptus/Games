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
    "Chromatic Chess goes far beyond standard eight-by-eight chess. Open Game Settings to explore custom board sizes up to sixteen-by-sixteen and seven exotic fairy pieces.",
  exoticCitadel:
    "Let's launch Exotic Citadel, a sweeping twelve-by-ten battlefield featuring the Marshal, Archer, Empress, Jester, and promotions to the mighty Amazon.",
  heatmap:
    "Toggle the legal Threat Heatmap in 2D mode to visualize every square your army controls across expanded boards.",
  helpGuide:
    "Need a quick refresher on how an exotic piece moves? The built-in Guide displays custom vector icons and movement rules for all thirteen pieces.",
  exotic3D:
    "Every exotic piece also has its own distinct 3D sculpture: the Archer's recurve bow and arrow, the Empress's tiered pagoda cannon, the Jester's three-horned bell cap, and the Marshal's armored shield.",
  closing:
    "You can even type any custom symmetric officer layout to invent your own chess variants. Next, we step off the square grid entirely into Hexagonal Chess.",
} as const;

defineEpisode(
  test,
  {
    slug: "02-exotic-pieces-and-boards",
    title: "Episode 2 — Exotic Pieces & Custom Boards",
    testTitle: "Board & Variant Studio, Exotic Citadel 12x10, Threat Heatmap, and Exotic 3D Sculptures",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Episode 2",
      title: "Exotic Pieces & Custom Boards",
      subtitle:
        "Expand the board up to 16×16 and command the Amazon, Chancellor, Archbishop, Archer, Empress, Marshal, and Jester.",
      commands: ["12×10 Citadel", "7 Exotic Pieces", "Threat Heatmap", "3D Sculptures"],
    });

    await page.goto(`${appUrl}?view=2d&theme=mainMenu&opponent=human`);
    await waitForGameReady(page);

    await narrator.speakDuring(page, NARRATION.intro, async () => {
      await openSettingsTab(page, "tab-board", paced);
      await expect(page.locator("#tab-board")).toBeVisible();
    });
    await demo.capture(
      page,
      "01-board-variant-studio",
      "The Board & Variant tab inside Game Settings lets you pick curated presets, custom dimensions, or your own symmetric officer back rank.",
    );

    await narrator.speakDuring(page, NARRATION.exoticCitadel, async () => {
      await demoSelect(page, page.locator("#inp-variant"), "exotic-citadel", paced, 250);
      await demoClick(page, page.locator("#btn-apply-variant"), paced, 300);
      await page.waitForFunction(() => {
        const api = (window as unknown as Record<string, any>).__CHROMATIC_CHESS__;
        return api.getState().width === 12 && api.getState().height === 10;
      });
    });
    await demo.capture(
      page,
      "02-exotic-citadel-2d",
      "Exotic Citadel (12×10) puts the Marshal, Archer, Empress, and Jester into action with custom vector icons and exotic code badges.",
    );

    await narrator.speakDuring(page, NARRATION.heatmap, async () => {
      await playUciMove(page, "", paced);
      await demoClick(page, page.locator("#btn-threat-map"), paced, 250);
    });
    await demo.capture(
      page,
      "03-threat-heatmap",
      "The toggleable Threat Heatmap highlights tactical square pressure across large boards.",
    );

    await narrator.speakDuring(page, NARRATION.helpGuide, async () => {
      await demoClick(page, page.locator("#btn-help"), paced, 280);
      await expect(page.locator("#modal-help")).toBeVisible();
    });
    await demo.capture(
      page,
      "04-exotic-piece-guide",
      "The in-game Guide documents all 13 standard and exotic pieces with unified White and Black vector illustrations.",
    );
    await demoClick(page, page.locator('[data-close="modal-help"]'), paced, 200);

    await narrator.speakDuring(page, NARRATION.exotic3D, async () => {
      await demoClick(page, page.locator("#btn-view-toggle"), paced, 300);
      await expect(page.locator(".board-canvas-3d")).toBeVisible();
      await demoClick(page, page.locator('[data-cam="cinematic"]'), paced, 250);
      await page.waitForTimeout(paced ? 400 : 160);
    });
    await demo.capture(
      page,
      "05-exotic-citadel-3d",
      "All exotic pieces render as custom procedural 3D sculptures in Three.js.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
