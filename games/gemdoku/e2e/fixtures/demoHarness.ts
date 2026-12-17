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
  projectName: 'Gemdoku',
  brandLabel: 'Gemdoku',
  repoRoot: REPO_ROOT,
  repoUrl: 'https://games.cognotik.com/games/gemdoku/',
  installCmd: 'python3 -m http.server 8766',
  tokensCssPath: path.join(REPO_ROOT, 'tokens.css'),
  defaultTheme: 'mainMenu',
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

// --- Gemdoku-specific deterministic helpers ---

export interface GemdokuState {
  size: number;
  mode: 'classic' | 'prism';
  classicMode: boolean;
  difficulty: string;
  seed: string;
  daily: boolean;
  showNumbers: boolean;
  highlightErrors: boolean;
  notesMode: boolean;
  selectedCell: number;
  paintGem: number;
  hintCell: number;
  hintsUsed: number;
  solved: boolean;
  grid: number[];
  givens: number[];
  solution: number[];
  partialClues: Array<{ type: 'color' | 'shape'; value: number } | null> | null;
  conflicts: number[];
  notes: number[][];
  boardPx: number;
  cellPx: number;
  padPx: number;
}

/** Wait until #board canvas is sized and window.__gemdoku reports a loaded puzzle. */
export async function waitForGameReady(page: Page): Promise<GemdokuState> {
  await page.waitForFunction(() => {
    const api = (window as unknown as { __gemdoku?: { getState: () => GemdokuState } }).__gemdoku;
    const canvas = document.getElementById('board') as HTMLCanvasElement | null;
    if (!api || !canvas) return false;
    const st = api.getState();
    return canvas.width > 0 && canvas.height > 0 && st.grid.length === st.size * st.size;
  });
  await page.evaluate(
    () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
  );
  return getGemdokuState(page);
}

/** Read current read-only puzzle state from window.__gemdoku. */
export async function getGemdokuState(page: Page): Promise<GemdokuState> {
  return page.evaluate(() => {
    const api = (window as unknown as { __gemdoku: { getState: () => GemdokuState } }).__gemdoku;
    return api.getState();
  });
}

/** Compute exact viewport coordinates for cell index `idx` on `#board`. */
export async function getCellPoint(page: Page, idx: number): Promise<{ x: number; y: number }> {
  return page.evaluate((cellIdx) => {
    const api = (
      window as unknown as {
        __gemdoku: { getCellScreenPos: (i: number) => { x: number; y: number } };
      }
    ).__gemdoku;
    return api.getCellScreenPos(cellIdx);
  }, idx);
}

/** Click a specific board socket using the animated demo cursor. */
export async function clickCell(page: Page, idx: number, paced: boolean): Promise<void> {
  const pt = await getCellPoint(page, idx);
  await demoClickPoint(page, pt.x, pt.y, paced);
}

/** Click a gem button in the tray by 0-based gem ID. */
export async function clickTrayGem(page: Page, gemId: number, paced: boolean): Promise<void> {
  await demoClick(page, page.locator(`#gem-tray .gem-btn[data-gem="${gemId}"]`), paced);
}

/** Find empty sockets, optionally filtering to Prism partial-clue sockets or a specific gem. */
export function findEmptyCells(
  st: GemdokuState,
  opts: { withPartialClue?: boolean; gemId?: number } = {}
): number[] {
  const out: number[] = [];
  for (let i = 0; i < st.grid.length; i++) {
    if (st.grid[i] >= 0 || st.givens[i] >= 0) continue;
    if (opts.withPartialClue && (!st.partialClues || !st.partialClues[i])) continue;
    if (opts.gemId !== undefined && st.solution[i] !== opts.gemId) continue;
    out.push(i);
  }
  return out;
}

/** Find an empty socket and a wrong gem value that triggers a visible row/column conflict. */
export function findConflictMove(st: GemdokuState): { idx: number; wrongGem: number } | null {
  for (let i = 0; i < st.grid.length; i++) {
    if (st.grid[i] >= 0 || st.givens[i] >= 0) continue;
    const r = Math.floor(i / st.size);
    for (let c = 0; c < st.size; c++) {
      const peerVal = st.grid[r * st.size + c];
      if (peerVal >= 0 && peerVal !== st.solution[i]) {
        return { idx: i, wrongGem: peerVal };
      }
    }
  }
  return null;
}

/** Place the correct solution gem into `idx` by clicking the socket then clicking the tray gem. */
export async function solveCellViaTray(
  page: Page,
  idx: number,
  gemId: number,
  paced: boolean
): Promise<void> {
  await clickCell(page, idx, paced);
  await clickTrayGem(page, gemId, paced);
  if (paced) await page.waitForTimeout(220);
}

/** Switch the active Cognotik theme via the standard `cognotik:themechange` event bus. */
export async function applyTheme(page: Page, themeId: string): Promise<void> {
  await page.evaluate((id) => {
    try {
      localStorage.setItem('cognotik:theme', id);
    } catch {
      /* ignore */
    }
    document.dispatchEvent(
      new CustomEvent('cognotik:themechange', {
        detail: { choice: id, theme: id, source: 'site' },
      })
    );
  }, themeId);
  await page.waitForFunction(
    (expected) => document.documentElement.getAttribute('data-theme') === expected,
    themeId
  );
  await page.evaluate(
    () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
  );
}
