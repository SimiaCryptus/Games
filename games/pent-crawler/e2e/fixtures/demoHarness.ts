import path from "node:path";
import type { Page } from "@playwright/test";
import {
  createDemoHarness,
  createThreeVendorConfig,
  demoClick,
  demoClickCanvas,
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
  demoClickCanvas,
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

export const harness = createDemoHarness({
  projectName: "Pent-Crawler",
  brandLabel: "Pent-Crawler · Pentagonal Action RPG",
  repoRoot: REPO_ROOT,
  repoUrl: "https://games.cognotik.com/games/pent-crawler/",
  installCmd: "npx serve games/pent-crawler",
  server: createThreeVendorConfig(
    E2E_ROOT,
    "https://cdn.jsdelivr.net/npm/three@0.170.0/",
  ),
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

export async function waitForGameReady(page: Page): Promise<void> {
  await page.locator("#game-canvas").waitFor({ state: "visible", timeout: 20_000 });
  await page.waitForFunction(() => Boolean((window as any).__cognotikPlaytest), {
    timeout: 20_000,
  });
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}
