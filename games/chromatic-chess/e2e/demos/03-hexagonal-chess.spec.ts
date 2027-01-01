import { expect, test } from "@playwright/test";
import {
  defineEpisode,
  demoClick,
  demoSelect,
  openSettingsTab,
  orbit3DCanvas,
  playUciMove,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from "../fixtures/demoHarness.ts";

const NARRATION = {
  intro:
    "Chromatic Chess also supports true Hexagonal Chess on a ninety-one-cell Gliński lattice, complete with three-color hex tiling and full AI support.",
  glinski2D:
    "Each side commands three Bishops — one for every hex color — alongside twelve-direction Queens and Kings, twelve-jump Knights, and the iconic nine-pawn chevron wall.",
  hexMoves:
    "Let's advance a pawn on the hex grid and see how cleanly the engine evaluates and tracks moves across axial coordinates.",
  hex3D:
    "Now toggle into 3D View to see all ninety-one beveled hexagonal tiles resting on an aligned hexagonal cabinet plinth.",
  hexExotic:
    "For the ultimate tactical sandbox, launch Hex Chromatic Exotic to combine Gliński's ninety-one-hex geometry with the Archbishop, Chancellor, Archer, Empress, Marshal, and Jester.",
  closing:
    "Both rectangular and hexagonal boards also support online two-player matches via Cognotik Multiplayer. In our final episode, we cover Speed Chess clocks, AI personality genomes, themes, and adaptive synth audio.",
} as const;

defineEpisode(
  test,
  {
    slug: "03-hexagonal-chess",
    title: "Episode 3 — Hexagonal Chess (Gliński & Exotic)",
    testTitle: "91-cell Gliński Hexagonal Chess in 2D and 3D plus Hex Chromatic Exotic",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Episode 3",
      title: "Hexagonal Chess",
      subtitle:
        "Master Gliński's 91-hex three-color board in 2D and sculpted 3D — or unleash all 7 exotic pieces on the hex lattice.",
      commands: ["91-Hex Lattice", "3 Bishops / Side", "3D Hex Plinth", "Hex Exotic"],
    });

    await page.goto(`${appUrl}?view=2d&variant=hex-glinski&theme=mainMenu&opponent=human`);
    await waitForGameReady(page);
    await page.waitForFunction(() => {
      const api = (window as unknown as Record<string, any>).__CHROMATIC_CHESS__;
      return api.getState().topology === "hex" && api.getState().hexCells.length === 91;
    });

    await narrator.say(page, NARRATION.intro);
    await narrator.say(page, NARRATION.glinski2D);
    await demo.capture(
      page,
      "01-hex-glinski-2d",
      "Gliński's 91-hex board renders with flat-topped three-color chromatic hexagons and crisp vector pieces.",
    );

    await narrator.speakDuring(page, NARRATION.hexMoves, async () => {
      await playUciMove(page, "", paced);
      await playUciMove(page, "", paced);
    });
    await demo.capture(
      page,
      "02-hex-opening-2d",
      "Opening moves on the hex grid update the evaluation bar and algebraic move log in real time.",
    );

    await narrator.speakDuring(page, NARRATION.hex3D, async () => {
      await demoClick(page, page.locator("#btn-view-toggle"), paced, 300);
      await expect(page.locator(".board-canvas-3d")).toBeVisible();
      await page.waitForTimeout(paced ? 400 : 180);
    });
    await demo.capture(
      page,
      "03-hex-glinski-3d",
      "In 3D View, 91 beveled hexagonal prism tiles sit on an aligned hexagonal cabinet frame.",
    );

    await narrator.speakDuring(page, NARRATION.hexExotic, async () => {
      await openSettingsTab(page, "tab-board", paced);
      await demoSelect(page, page.locator("#inp-variant"), "hex-chromatic", paced, 250);
      await demoClick(page, page.locator("#btn-apply-variant"), paced, 300);
      await page.waitForFunction(() => {
        const api = (window as unknown as Record<string, any>).__CHROMATIC_CHESS__;
        return api.getState().variant === "hex-chromatic";
      });
      await demoClick(page, page.locator('[data-cam="cinematic"]'), paced, 250);
      await orbit3DCanvas(page, -0.1, -0.03, paced);
    });
    await demo.capture(
      page,
      "04-hex-chromatic-exotic-3d",
      "Hex Chromatic Exotic combines Gliński's 91-hex board with sculpted exotic 3D chessmen.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
