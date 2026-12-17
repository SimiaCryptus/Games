import path from 'node:path';
import type { Page } from '@playwright/test';
import {
  createDemoHarness,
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
} from '@cognotik/e2e-demo-kit';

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

const E2E_ROOT = path.resolve(import.meta.dirname, '..');
const REPO_ROOT = path.resolve(E2E_ROOT, '..');

export const harness = createDemoHarness({
  projectName: 'Chromatic Balls',
  brandLabel: 'Chromatic Balls',
  repoRoot: REPO_ROOT,
  repoUrl: 'https://games.cognotik.com/games/chromatic-balls/',
  installCmd: 'python3 -m http.server 8766',
  tokensCssPath: path.join(REPO_ROOT, 'tokens.css'),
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

export interface ChromaticBallsSnapshot {
  mode: string;
  phase: string;
  tableNumber: number;
  tableName: string;
  par: number;
  strokes: number;
  score: number;
  holeScore: number;
  combo: number;
  difficulty: string;
  cueBall: { x: number; y: number; vx: number; vy: number; active: boolean };
  cup: { x: number; y: number; radius: number } | null;
  pinsStanding: number;
  ballsActive: number;
  rendererMode: '3d' | '2d';
  cameraMode: string;
  overlayVisible: boolean;
}

/** Wait until the canvas, WebGL/2D renderer, and debug hook are initialized and rendered. */
export async function waitForGameReady(page: Page): Promise<ChromaticBallsSnapshot> {
  await page.waitForFunction(() => {
    const api = (window as unknown as { __CHROMATIC_BALLS__?: { getState: () => unknown } })
      .__CHROMATIC_BALLS__;
    const canvas = document.getElementById('game-canvas');
    return Boolean(api && canvas && canvas.clientWidth > 0 && canvas.clientHeight > 0);
  });
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
  return getGameState(page);
}

/** Read the live game state snapshot from window.__CHROMATIC_BALLS__. */
export async function getGameState(page: Page): Promise<ChromaticBallsSnapshot> {
  return page.evaluate(() => {
    const api = (
      window as unknown as { __CHROMATIC_BALLS__: { getState: () => ChromaticBallsSnapshot } }
    ).__CHROMATIC_BALLS__;
    return api.getState();
  });
}

/** Jump cleanly to a specific mode and table number, hiding any overlay. */
export async function startTable(
  page: Page,
  mode: 'circuit' | 'par' | 'arcade',
  table: number
): Promise<ChromaticBallsSnapshot> {
  await page.evaluate(
    ([m, t]) => {
      const api = (
        window as unknown as {
          __CHROMATIC_BALLS__: { startGame: (mode: string, table: number) => void };
        }
      ).__CHROMATIC_BALLS__;
      api.startGame(m, t);
    },
    [mode, table] as const
  );
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
  return getGameState(page);
}

/** Fire a deterministic cue-ball shot with optional English spin. */
export async function shootCue(
  page: Page,
  vx: number,
  vy: number,
  spinX = 0,
  spinY = 0
): Promise<void> {
  await page.evaluate(
    ([x, y, sx, sy]) => {
      const api = (
        window as unknown as {
          __CHROMATIC_BALLS__: {
            shoot: (vx: number, vy: number, spinX?: number, spinY?: number) => void;
          };
        }
      ).__CHROMATIC_BALLS__;
      api.shoot(x, y, sx, sy);
    },
    [vx, vy, spinX, spinY] as const
  );
}

/** Aim from the current cue ball position toward (targetX, targetY) at a given speed. */
export async function aimAndShootTo(
  page: Page,
  targetX: number,
  targetY: number,
  speed: number,
  spinX = 0,
  spinY = 0
): Promise<void> {
  const st = await getGameState(page);
  const dx = targetX - st.cueBall.x;
  const dy = targetY - st.cueBall.y;
  const dist = Math.hypot(dx, dy) || 1;
  await shootCue(page, (dx / dist) * speed, (dy / dist) * speed, spinX, spinY);
}

/**
 * Wait for a live rally to settle back to aim phase (or holeComplete overlay).
 * Holds fast-forward ('KeyF') in fast mode so CI runs stay snappy.
 */
export async function waitForRallyEnd(
  page: Page,
  paced: boolean,
  timeoutMs = 8000
): Promise<ChromaticBallsSnapshot> {
  if (!paced) {
    await page.keyboard.down('KeyF');
  }
  try {
    await page.waitForFunction(
      () => {
        const api = (
          window as unknown as { __CHROMATIC_BALLS__: { getState: () => ChromaticBallsSnapshot } }
        ).__CHROMATIC_BALLS__;
        const s = api.getState();
        return s.phase === 'aim' || s.overlayVisible;
      },
      null,
      { timeout: timeoutMs }
    );
  } catch {
    // Rally still gently rolling at timeout; continue cleanly
  } finally {
    if (!paced) {
      await page.keyboard.up('KeyF');
    }
  }
  return getGameState(page);
}

/** Pulse the pinball flippers during an active rally so viewers see live pinball saves. */
export async function pulseFlippers(page: Page, paced: boolean, pulses = 3): Promise<void> {
  const holdMs = paced ? 220 : 60;
  const gapMs = paced ? 420 : 90;
  for (let i = 0; i < pulses; i++) {
    await page.keyboard.down('KeyA');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(holdMs);
    await page.keyboard.up('KeyA');
    await page.keyboard.up('KeyD');
    await page.waitForTimeout(gapMs);
  }
}

/** Open the Spectrum dropdown if closed and click a theme button by its visible label. */
export async function selectSpectrumTheme(
  page: Page,
  label: string,
  paced: boolean
): Promise<void> {
  const details = page.locator('details.theme-dropdown');
  const isOpen = await details.evaluate((el) => (el as HTMLDetailsElement).open);
  if (!isOpen) {
    await demoClick(page, page.locator('details.theme-dropdown > summary'), paced);
  }
  const btn = page.locator('#theme-list button.theme-item', { hasText: label }).first();
  await demoClick(page, btn, paced);
}
