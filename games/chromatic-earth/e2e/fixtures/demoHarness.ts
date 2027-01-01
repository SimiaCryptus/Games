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
  projectName: "Chromatic Earth",
  brandLabel: "Chromatic Earth · Planetary Simulation & Steward's Guide",
  repoRoot: REPO_ROOT,
  repoUrl: "https://games.cognotik.com/games/chromatic-earth/index.html",
  installCmd: "npm run serve",
  tokensCssPath: path.join(REPO_ROOT, "tokens.css"),
  defaultTheme: "mainMenu",
  server: {
    vendorMounts: [
      {
        urlPrefix: "/lib/",
        dir: path.join(GAMES_ROOT, "lib"),
      },
      {
        urlPrefix: "/js/",
        dir: path.join(GAMES_ROOT, "js"),
      },
      {
        urlPrefix: "/css/",
        dir: path.join(GAMES_ROOT, "css"),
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

// --- Chromatic Earth deterministic tutorial helpers ---

/** Wait until the WASM hexagonal planet worker has booted and produced live telemetry. */
export async function waitForPlanetReady(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const api = (window as unknown as Record<string, any>).__CHROMATIC_EARTH__;
      const st = api?.getState?.();
      return Boolean(st && st.telemetry && Number.isFinite(st.telemetry.meanTempC));
    },
    { timeout: 15_000 },
  );
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

/** Deterministically advance the planetary simulation by `ticks` steps. */
export async function advancePlanet(
  page: Page,
  ticks: number,
  paced = false,
): Promise<Record<string, any>> {
  const tel = await page.evaluate(async (n) => {
    const api = (window as unknown as Record<string, any>).__CHROMATIC_EARTH__;
    return await api.step(n);
  }, ticks);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  if (paced) await page.waitForTimeout(350);
  return tel;
}

/** Load a curated scenario with a deterministic seed and wait for the initial frame. */
export async function loadScenario(
  page: Page,
  scenario: string,
  seed = 42,
  paced = false,
): Promise<void> {
  await page.evaluate(
    async ({ sc, sd }) => {
      const api = (window as unknown as Record<string, any>).__CHROMATIC_EARTH__;
      await api.loadScenario(sc, sd);
    },
    { sc: scenario, sd: seed },
  );
  await waitForPlanetReady(page);
  if (paced) await page.waitForTimeout(300);
}

/** Smoothly orbit the 3D Goldberg globe canvas. */
export async function orbitGlobe(
  page: Page,
  dxNorm: number,
  dyNorm: number,
  paced: boolean,
): Promise<void> {
  await demoDragCanvas(
    page,
    ".stage-canvas-3d",
    [0.5, 0.5],
    [0.5 + dxNorm, 0.5 + dyNorm],
    paced,
    16,
  );
  if (paced) await page.waitForTimeout(350);
}

/** Apply a terraforming tool deterministically at a 2D map coordinate and refresh the frame. */
export async function applyToolAt(
  page: Page,
  x: number,
  y: number,
  tool: string,
  radius = 4,
  paced = false,
): Promise<void> {
  await page.evaluate(
    async ({ cx, cy, t, r }) => {
      const api = (window as unknown as Record<string, any>).__CHROMATIC_EARTH__;
      await api.applyTool(cx, cy, t, r);
    },
    { cx: x, cy: y, t: tool, r: radius },
  );
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  if (paced) await page.waitForTimeout(260);
}

/** Open the Settings modal cleanly if it is currently hidden. */
export async function openSettingsModal(page: Page, paced: boolean): Promise<void> {
  const modal = page.locator("#settings-modal");
  if (await modal.isHidden()) {
    await demoClick(page, page.locator("#btn-settings"), paced, 260);
  }
}
