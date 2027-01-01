import { expect, test } from '@playwright/test';

test.describe('Chromatic Chess PWA', () => {
  test('boots cleanly, toggles 2D/3D, plays a legal move, and switches to Exotic Citadel', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/index.html');
    await page.waitForFunction(() => Boolean(window.__CHROMATIC_CHESS__?.getState()));

    const initial = await page.evaluate(() => window.__CHROMATIC_CHESS__.getState());
    expect(initial.width).toBe(8);
    expect(initial.height).toBe(8);
    expect(initial.legalMoves.length).toBe(20);

    // Toggle to 3D and back to 2D
    await page.click('#btn-view-toggle');
    await expect(page.locator('#btn-view-toggle')).toHaveText('3D View');
    await page.click('#btn-view-toggle');
    await expect(page.locator('#btn-view-toggle')).toHaveText('2D View');

    // Execute a legal move via test hook and verify state updates
    await page.evaluate(() => window.__CHROMATIC_CHESS__.makeMove('e2e4'));
    await page.waitForFunction(() => window.__CHROMATIC_CHESS__.getState().history.length >= 1);

    // Switch to Exotic Citadel (12x10)
    await page.evaluate(() =>
      window.__CHROMATIC_CHESS__.startVariant({ preset: 'exotic-citadel', width: 12, height: 10 }),
    );
    await page.waitForFunction(() => window.__CHROMATIC_CHESS__.getState().width === 12);
    const exotic = await page.evaluate(() => window.__CHROMATIC_CHESS__.getState());
    expect(exotic.height).toBe(10);
    expect(exotic.pieces.some((p) => p.k === 'H')).toBe(true);
    expect(exotic.pieces.some((p) => p.k === 'J')).toBe(true);

    expect(errors).toEqual([]);
  });
});
