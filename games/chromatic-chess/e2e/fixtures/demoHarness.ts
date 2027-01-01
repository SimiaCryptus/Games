import path from "node:path";
import type { Page } from "@playwright/test";
import {
  createDemoHarness,
  demoClick,
  demoClickPoint,
  demoDragCanvas,
  demoHoverPoint,
  demoPressKey,
  demoSelect,
  demoSetRange,
  demoType,
  installDemoCursor,
  type EpisodeContext,
} from "@cognotik/e2e-demo-kit";

export {
  demoClick,
  demoClickPoint,
  demoDragCanvas,
  demoHoverPoint,
  demoPressKey,
  demoSelect,
  demoSetRange,
  demoType,
  installDemoCursor,
  type EpisodeContext,
};

const E2E_ROOT = path.resolve(import.meta.dirname, "..");
const REPO_ROOT = path.resolve(E2E_ROOT, "..");
const GAMES_ROOT = path.resolve(REPO_ROOT, "..", "..");

export const harness = createDemoHarness({
  projectName: "Chromatic Chess",
  brandLabel: "Chromatic Chess · 2D & 3D Customizable Chess",
  repoRoot: REPO_ROOT,
  repoUrl: "https://games.cognotik.com/games/chromatic-chess/index.html",
  installCmd: "npm run serve",
  tokensCssPath: path.join(REPO_ROOT, "tokens.css"),
  defaultTheme: "mainMenu",
  server: {
    vendorMounts: [
      {
        urlPrefix: "/__vendor/three/",
        dir: path.join(GAMES_ROOT, "lib", "xr", "vendor", "three"),
      },
      {
        urlPrefix: "/js/",
        dir: path.join(GAMES_ROOT, "js"),
      },
    ],
    htmlRewrites: [
      {
        from: "https://cdn.jsdelivr.net/npm/three@0.170.0/build/",
        to: "/__vendor/three/",
      },
    ],
  },
});

export const {
  DEMO_ROOT,
  SERIES_DIR,
  setupEpisode,
  defineEpisode,
  showIntroSplash,
  showOutroSplash,
  buildSeriesIndex,
} = harness;

// --- Chromatic Chess deterministic helpers ---

/** Wait until the WASM engine worker has initialized the board and rendered frames. */
export async function waitForGameReady(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const api = (window as unknown as Record<string, any>).__CHROMATIC_CHESS__;
    const st = api?.getState?.();
    return Boolean(st && Array.isArray(st.pieces) && st.pieces.length > 0);
  });
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

/** Play a specific UCI move (e.g. "e2e4") or the first legal move deterministically. */
export async function playUciMove(
  page: Page,
  uci?: string,
  paced = false,
): Promise<string> {
  const chosen = await page.evaluate(async (targetUci) => {
    const api = (window as unknown as Record<string, any>).__CHROMATIC_CHESS__;
    const st = api.getState();
    const mv = targetUci
      ? st.legalMoves.find((m: any) => m.uci === targetUci) || st.legalMoves[0]
      : st.legalMoves[0];
    if (!mv) return "";
    await api.makeMove(mv.uci);
    return mv.uci as string;
  }, uci ?? "");
  if (paced) await page.waitForTimeout(380);
  return chosen;
}

/** Wait until history reaches at least `targetPlies` (e.g. after AI replies). */
export async function waitForHistoryLength(
  page: Page,
  targetPlies: number,
  timeout = 12_000,
): Promise<void> {
  await page.waitForFunction(
    (n) => {
      const api = (window as unknown as Record<string, any>).__CHROMATIC_CHESS__;
      return (api?.getState?.()?.history?.length ?? 0) >= n;
    },
    targetPlies,
    { timeout },
  );
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

/** Open the Settings popup and switch to a specific tab (`tab-board` | `tab-clock` | `tab-prefs`). */
export async function openSettingsTab(
  page: Page,
  tabId: "tab-board" | "tab-clock" | "tab-prefs",
  paced: boolean,
): Promise<void> {
  const modal = page.locator("#modal-settings");
  const isHidden = await modal.evaluate((el) => el.classList.contains("hidden"));
  if (isHidden) {
    await demoClick(page, page.locator("#btn-settings"), paced, 250);
  }
  await demoClick(page, page.locator(`.tab-btn[data-tab="${tabId}"]`), paced, 220);
}

/** Smoothly orbit the 3D canvas to showcase sculpted chessmen. */
export async function orbit3DCanvas(
  page: Page,
  dxNorm: number,
  dyNorm: number,
  paced: boolean,
): Promise<void> {
  const fromNorm: [number, number] = [0.5, 0.5];
  const toNorm: [number, number] = [
    Math.max(0.15, Math.min(0.85, 0.5 + dxNorm)),
    Math.max(0.15, Math.min(0.85, 0.5 + dyNorm)),
  ];
  await demoDragCanvas(page, ".board-canvas-3d", fromNorm, toNorm, paced);
}
