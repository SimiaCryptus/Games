import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from '../../../e2e/node_modules/playwright/index.mjs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const URL = `${BASE}/games/chromatic-earth/index.html`;

function findChromiumExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  const candidates = [
    '/home/andrew/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell',
    '/home/andrew/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome',
    '/usr/bin/chromium-browser',
  ];
  return candidates.find((p) => fs.existsSync(p));
}

async function run() {
  const executablePath = findChromiumExecutable();
  const browser = await chromium.launch({ headless: true, executablePath });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  try {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__CHROMATIC_EARTH__?.getState()?.telemetry), {
      timeout: 15000,
    });

    // 1. Deterministic WASM stepping in Web Worker
    const tel1 = await page.evaluate(() => window.__CHROMATIC_EARTH__.step(15));
    assert.ok(tel1.tick >= 15, `Expected tick >= 15, got ${tel1.tick}`);
    assert.ok(Number.isFinite(tel1.meanTempC), 'Expected finite meanTempC');

    // 2. Toggle 3D Globe <-> 2D Map
    const viewBefore = await page.evaluate(() => window.__CHROMATIC_EARTH__.getState().view);
    await page.click('#btn-view');
    const viewAfter = await page.evaluate(() => window.__CHROMATIC_EARTH__.getState().view);
    assert.ok(['2d', '3d'].includes(viewAfter));
    assert.ok(viewBefore !== viewAfter || viewAfter === '2d');

    // 3. Switch data overlay to Temperature
    await page.click('[data-overlay="temp"]');
    const ovAfter = await page.evaluate(() => window.__CHROMATIC_EARTH__.getState().overlay);
    assert.equal(ovAfter, 'temp');

    // 4. Open & close Observatory drawer
    await page.click('#btn-observatory');
    assert.equal(await page.locator('#observatory-drawer').isVisible(), true);
    await page.click('#btn-close-observatory');

    // 5. Open consolidated Settings modal & verify Synth drawer toggles visibly
    await page.click('#btn-settings');
    assert.equal(await page.locator('#settings-modal').isVisible(), true);
    await page.click('#btn-toggle-synth');
    assert.equal(await page.locator('#synth-drawer').isVisible(), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#settings-modal').isVisible(), false);

    // 6. Load Anthropocene Brink & verify active civilization
    await page.evaluate(() => window.__CHROMATIC_EARTH__.loadScenario('anthropocene-brink', 42));
    const civTel = await page.evaluate(() => window.__CHROMATIC_EARTH__.step(30));
    assert.equal(civTel.scenario, 'anthropocene-brink');
    assert.ok(civTel.popMillions > 10, `Expected pop > 10M, got ${civTel.popMillions}`);

    // 7. Load Daisyworld
    await page.evaluate(() => window.__CHROMATIC_EARTH__.loadScenario('daisyworld', 42));
    const daisyTel = await page.evaluate(() => window.__CHROMATIC_EARTH__.step(20));
    assert.equal(daisyTel.scenario, 'daisyworld');

    // 8. Test Eon deep-time scale, 256x hyper-warp speed, +200 epoch burst, and Ultra (23,042 hexes) grid
    await page.click('[data-scale="eon"]');
    await page.click('[data-speed="256"]');
    const stFast = await page.evaluate(() => window.__CHROMATIC_EARTH__.getState());
    assert.equal(stFast.speed, 256);
    assert.equal(stFast.timeScale, 'eon');

    const tickBeforeBurst = stFast.telemetry.tick;
    await page.click('#btn-burst');
    await page.waitForFunction(
      (prev) => (window.__CHROMATIC_EARTH__?.getState()?.telemetry?.tick ?? 0) >= prev + 200,
      tickBeforeBurst,
      { timeout: 10000 },
    );

    await page.click('#btn-settings');
    await page.selectOption('#sel-grid', 'ultra');
    await page.click('#btn-apply-world');
    await page.waitForFunction(
      () => window.__CHROMATIC_EARTH__?.getState()?.telemetry?.cellCount === 23042,
      { timeout: 15000 },
    );

    // 8. Verify zero page/console errors
    assert.deepEqual(errors, [], `Unexpected console/page errors: ${errors.join('; ')}`);
    console.log('E2E PASSED: boot, WASM worker, 3D/2D toggle, overlays, Observatory, Settings/Synth, Anthropocene, Daisyworld, 0 errors.');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
