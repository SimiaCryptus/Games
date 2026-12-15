import { test, expect } from '@playwright/test';

test.describe('Chromatic Balls E2E', () => {
  test('boots cleanly, plays a shot, toggles flippers, and persists URL settings', async ({
    page,
  }) => {
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore hub-only /js/game-bar.js 404 when served standalone in Playwright
        if (!text.includes('status of 404')) {
          errors.push(text);
        }
      }
    });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.goto('/');
    await expect(page.locator('#game-canvas')).toBeVisible();
    await expect(page.locator('#overlay-title')).toHaveText('Chromatic Balls');

    // Start Grand Circuit Table 1
    await page.click('#btn-primary');
    await expect(page.locator('#overlay')).toBeHidden();

    // Shoot Cue Ball via deterministic test hook
    const before = await page.evaluate(() => window.__CHROMATIC_BALLS__.getState());
    expect(before.phase).toBe('aim');
    expect(before.strokes).toBe(0);

    await page.evaluate(() => window.__CHROMATIC_BALLS__.shoot(520, -40, 0.4, 0.2));
    await page.waitForTimeout(350);

    const during = await page.evaluate(() => window.__CHROMATIC_BALLS__.getState());
    expect(during.strokes).toBe(1);
    expect(during.cueBall.x).not.toBe(before.cueBall.x);

    // Jump to Table 10 (Chromatic Cathedral - all 6 sports) and test live Flippers
    await page.evaluate(() => {
      window.__CHROMATIC_BALLS__.startGame('circuit', 10);
      window.__CHROMATIC_BALLS__.shoot(600, -180);
      window.__CHROMATIC_BALLS__.setFlippers(true, true);
    });
    await page.waitForTimeout(250);
    const t10 = await page.evaluate(() => window.__CHROMATIC_BALLS__.getState());
    expect(t10.tableNumber).toBe(10);
    expect(t10.tableName).toContain('Chromatic Cathedral');

    // Open Help modal & close
    await page.click('#btn-help');
    await expect(page.locator('#help-modal')).toBeVisible();
    await page.click('#btn-close-help');
    await expect(page.locator('#help-modal')).toBeHidden();

    // Test 3D Camera cycling if WebGL is active
    if (t10.rendererMode === '3d') {
      await page.click('#btn-camera');
      const camFollow = await page.evaluate(() => window.__CHROMATIC_BALLS__.getState());
      expect(camFollow.cameraMode).toBe('follow');
      await page.click('#btn-camera');
      const camOverhead = await page.evaluate(() => window.__CHROMATIC_BALLS__.getState());
      expect(camOverhead.cameraMode).toBe('overhead');
    }

    // URL settings persistence
    await page.goto('/?mode=arcade&table=5&camera=follow&lockTheme=1');
    const urlState = await page.evaluate(() => window.__CHROMATIC_BALLS__.getState());
    expect(urlState.mode).toBe('arcade');
    expect(urlState.tableNumber).toBe(5);
    if (urlState.rendererMode === '3d') {
      expect(urlState.cameraMode).toBe('follow');
    }

    expect(errors).toEqual([]);
  });
});
