import { expect, test } from "@playwright/test";
import {
  defineEpisode,
  demoClick,
  orbit3DCanvas,
  playUciMove,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
  waitForHistoryLength,
} from "../fixtures/demoHarness.ts";

const NARRATION = {
  intro:
    "Welcome to Chromatic Chess, a colorful, customizable chess platform with both a razor-sharp 2D tactical board and a sculpted 3D WebGL board.",
  firstMove:
    "In 2D mode, custom vector Staunton pieces sit on high-contrast chromatic squares. Let's open with e4 and watch the engine calculate its reply in the background.",
  hintAndUndo:
    "Press Hint to highlight the engine's top recommendation with a green tactical arrow, or click Undo to step cleanly back to your previous turn.",
  switch3D:
    "Press V or click the View toggle at any point mid-game to hot-swap into sculpted 3D mode with clearcoat ivory and obsidian chessmen.",
  cameras:
    "Use the camera presets in the bottom-right corner — Player, Low cinematic, and Top overhead — or drag freely to orbit around the board.",
  closing:
    "That is the core 2D and 3D rhythm of Chromatic Chess. Next, we unlock custom board sizes and seven exotic fairy pieces.",
} as const;

defineEpisode(
  test,
  {
    slug: "01-classic-2d-and-3d",
    title: "Episode 1 — Classic Chess in 2D & 3D",
    testTitle: "Classic 2D vector board, AI reply, Hint & Undo, and live 3D sculpted view",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Episode 1",
      title: "Classic Chess in 2D & 3D",
      subtitle:
        "Crisp vector 2D tactics, instant AI replies, tactical hints, and live hot-swapping to sculpted 3D chessmen.",
      commands: ["2D Vector Board", "AI Reply", "Hint & Undo", "Sculpted 3D View"],
    });

    await page.goto(`${appUrl}?view=2d&theme=mainMenu&difficulty=grade-6`);
    await waitForGameReady(page);
    await expect(page.locator(".board-canvas-2d")).toBeVisible();

    await narrator.say(page, NARRATION.intro);
    await demo.capture(
      page,
      "01-classic-2d-start",
      "Chromatic Chess boots cleanly into a high-contrast 2D vector board with evaluation bar and move log.",
    );

    await narrator.speakDuring(page, NARRATION.firstMove, async () => {
      await playUciMove(page, "e2e4", paced);
      await waitForHistoryLength(page, 2);
      await playUciMove(page, "g1f3", paced);
      await waitForHistoryLength(page, 4);
    });
    await demo.capture(
      page,
      "02-opening-tactics-2d",
      "Opening moves and AI replies appear live in the move history alongside the shifting evaluation bar.",
    );

    await narrator.speakDuring(page, NARRATION.hintAndUndo, async () => {
      await demoClick(page, page.locator("#btn-hint"), paced, 300);
      await page.waitForTimeout(paced ? 600 : 250);
    });
    await demo.capture(
      page,
      "03-hint-arrow-2d",
      "Requesting a Hint draws the engine's recommended move directly onto the board.",
    );

    await demoClick(page, page.locator("#btn-undo"), paced, 250);
    await page.waitForFunction(() => {
      const api = (window as unknown as Record<string, any>).__CHROMATIC_CHESS__;
      return api.getState().history.length === 2;
    });

    await narrator.speakDuring(page, NARRATION.switch3D, async () => {
      await demoClick(page, page.locator("#btn-view-toggle"), paced, 350);
      await expect(page.locator(".board-canvas-3d")).toBeVisible();
      await page.waitForTimeout(paced ? 450 : 180);
    });
    await demo.capture(
      page,
      "04-sculpted-3d-player",
      "Switching mid-game to 3D View reveals procedural clearcoat ivory and obsidian Staunton chessmen.",
    );

    await narrator.speakDuring(page, NARRATION.cameras, async () => {
      await demoClick(page, page.locator('[data-cam="cinematic"]'), paced, 300);
      await orbit3DCanvas(page, 0.12, -0.04, paced);
      await page.waitForTimeout(paced ? 350 : 120);
    });
    await demo.capture(
      page,
      "05-3d-cinematic-orbit",
      "Low cinematic camera preset and smooth orbit controls showcase the sculpted crowns, battlements, and warhorse knights.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
