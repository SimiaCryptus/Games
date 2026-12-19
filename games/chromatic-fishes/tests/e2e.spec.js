import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

async function captureWebp(page, outPath, maxWidth = 1280, quality = 82) {
  mkdirSync(path.dirname(outPath), { recursive: true });
  const png = await page.screenshot();
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-vcodec',
      'png',
      '-i',
      'pipe:0',
      '-vf',
      `scale='min(${maxWidth},iw)':-1:flags=lanczos`,
      '-c:v',
      'libwebp',
      '-quality',
      String(quality),
      '-frames:v',
      '1',
      outPath,
    ],
    { input: png, stdio: ['pipe', 'ignore', 'pipe'] },
  );
}

test.describe('Chromatic Fishes — 3D Aquarium & Selective Breeding E2E', () => {
  test('boots WebGL aquarium, renders starter school, inspects karyotype/pedigree, breeds fry, catches wild fish, and toggles Zen mode', async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const txt = msg.text();
        if (!txt.includes('game-bar.js') && !txt.includes('404')) errors.push(txt);
      }
    });

    await page.goto('/');
    await page.waitForFunction(() => Boolean(window.__CHROMATIC_FISHES__), null, {
      timeout: 20_000,
    });

    // 1. Starter school booted into 3D WebGL canvas
    const canvas = page.locator('#viewport canvas');
    await expect(canvas).toBeVisible();
    const initial = await page.evaluate(() => window.__CHROMATIC_FISHES__.getState());
    expect(initial.fishCount).toBe(5);
    expect(initial.plantCount).toBeGreaterThanOrEqual(5);

    // Let aquarium render several frames and capture overview screenshot
    await page.waitForTimeout(800);
    await captureWebp(page, 'demo/aquarium-overview.webp');

    // 2. Macro Fish Inspector + Karyotype & Pedigree tabs
    await page.evaluate(() => window.__CHROMATIC_FISHES__.selectFish('S1'));
    await expect(page.locator('#fish-inspector')).toBeVisible();
    await expect(page.locator('#fish-inspector')).toContainText('Calypso Veil');
    await page.waitForTimeout(500);
    await captureWebp(page, 'demo/macro-inspector.webp');

    await page.locator('#fish-inspector button[data-tab="karyotype"]').click();
    await expect(page.locator('.chr-card')).toHaveCount(6);

    await page.locator('#fish-inspector button[data-tab="pedigree"]').click();
    await expect(page.locator('.pedigree-svg')).toBeVisible();

    // 3. Selective Breeding in Hatchery
    await page.locator('[data-station="hatchery"]').click();
    await expect(page.locator('#station-drawer')).toBeVisible();
    await page.locator('#btn-spawn-clutch').click();
    const afterBreed = await page.evaluate(() => window.__CHROMATIC_FISHES__.getState());
    expect(afterBreed.clutchCount).toBeGreaterThanOrEqual(4);
    await captureWebp(page, 'demo/hatchery-breeding.webp');

    // Keep first fry in Show Tank
    await page.locator('.fry-card button[data-action="keep-fry"]').first().click();
    const afterKeep = await page.evaluate(() => window.__CHROMATIC_FISHES__.getState());
    expect(afterKeep.fishCount).toBe(6);

    // 4. Wild Pond expedition catch
    await page.locator('[data-station="pond"]').click();
    await page.locator('#btn-cast-net').click();
    await expect(page.locator('.catch-card')).toBeVisible();
    await page.locator('button[data-action="keep-caught"]').click();
    const afterWild = await page.evaluate(() => window.__CHROMATIC_FISHES__.getState());
    expect(afterWild.fishCount).toBe(7);

    // 5. Zen Mode toggle
    await page.locator('#btn-zen').click();
    await expect(page.locator('#hud-top')).toBeHidden();
    await expect(page.locator('#zen-exit-btn')).toBeVisible();
    await page.locator('#zen-exit-btn').click();
    await expect(page.locator('#hud-top')).toBeVisible();

    // 6. ?roe= URL import
    const roeCode = initial.fishes[0].roe;
    await page.goto(`/?roe=${roeCode}`);
    await page.waitForFunction(() => Boolean(window.__CHROMATIC_FISHES__), null, {
      timeout: 20_000,
    });
    const afterRoe = await page.evaluate(() => window.__CHROMATIC_FISHES__.getState());
    expect(afterRoe.fishCount).toBe(6);

    expect(errors).toEqual([]);
  });
});
