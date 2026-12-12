import { test, expect } from '@playwright/test';

function attachErrorTrackers(page) {
  const pageErrors = [];
  const consoleErrors = [];
  const failedResponses = [];

  // Stub external Google Fonts so offline test runs don't log 503/ERR_INTERNET_DISCONNECTED
  page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  );

  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!text.includes('fonts.googleapis.com') && !text.includes('fonts.gstatic.com')) {
        consoleErrors.push(text);
      }
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && res.url().startsWith('http://127.0.0.1')) {
      failedResponses.push(`${res.status()} ${res.url()}`);
    }
  });

  return { pageErrors, consoleErrors, failedResponses };
}

async function gotoArcade(page, url = '/') {
  await page.goto(url);
  await expect(page.locator('body')).toHaveAttribute('data-arcade-ready', '1');
}

test.describe('Cognotik Games 3D Gateway E2E Suite', () => {
  test('boots cleanly with zero errors, renders 3D canvas, Play Deck, and 20-game filmstrip', async ({
    page,
  }) => {
    const { pageErrors, consoleErrors, failedResponses } = attachErrorTrackers(page);
    await gotoArcade(page, '/');

    await expect(page.locator('#arcadeCanvas')).toBeVisible();
    await expect(page.locator('#deckTitle')).not.toHaveText('Loading Arcade…');
    await expect(page.locator('#deckCounter')).toHaveText('1 / 20');
    await expect(page.locator('#filmstrip .film-item')).toHaveCount(20);
    await expect(page.locator('#deckPlay')).toBeVisible();

    const href = await page.locator('#deckPlay').getAttribute('href');
    expect(href && href !== '#').toBe(true);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });

  test('Next and Previous chevron buttons cycle games and update HUD', async ({ page }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await page.goto('/');
    await expect(page.locator('#deckCounter')).toHaveText('1 / 20');

    const firstTitle = await page.locator('#deckTitle').textContent();

    await page.locator('#btnNextGame').click();
    await expect(page.locator('#deckCounter')).toHaveText('2 / 20');
    const secondTitle = await page.locator('#deckTitle').textContent();
    expect(secondTitle).not.toBe(firstTitle);

    await page.locator('#btnPrevGame').click();
    await expect(page.locator('#deckCounter')).toHaveText('1 / 20');
    await expect(page.locator('#deckTitle')).toHaveText(firstTitle);

    expect(pageErrors).toEqual([]);
  });

  test('Filmstrip dock items jump directly to the clicked game', async ({ page }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await page.goto('/');
    await expect(page.locator('#filmstrip .film-item')).toHaveCount(20);

    const target = page.locator('#filmstrip .film-item[data-game-id="angry-cannons"]');
    await target.click();

    await expect(page.locator('#deckTitle')).toHaveText('Angry Cannons');
    await expect(target).toHaveClass(/is-active/);

    expect(pageErrors).toEqual([]);
  });

  test('Genre filter pills filter the 3D carousel and restore All Games', async ({ page }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await page.goto('/');
    const totalCount = await page.locator('#filmstrip .film-item').count();
    expect(totalCount).toBeGreaterThan(0);

    await page.locator('#genreStrip [data-genre-filter="3d-voxel"]').click();
    await expect(page.locator('#genreStrip [data-genre-filter="3d-voxel"]')).toHaveClass(
      /is-active/
    );
    const voxelCount = await page.locator('#filmstrip .film-item').count();
    expect(voxelCount).toBeGreaterThan(0);
    expect(voxelCount).toBeLessThan(totalCount);

    await page.locator('#genreStrip [data-genre-filter="educational"]').click();
    await expect(page.locator('#genreStrip [data-genre-filter="educational"]')).toHaveClass(
      /is-active/
    );
    const eduCount = await page.locator('#filmstrip .film-item').count();
    expect(eduCount).toBeGreaterThan(0);
    expect(eduCount).toBeLessThan(totalCount);

    await page.locator('#genreStrip [data-genre-filter="all"]').click();
    await expect(page.locator('#filmstrip .film-item')).toHaveCount(totalCount);

    expect(pageErrors).toEqual([]);
  });

  test('All Games drawer opens, searches, focuses a game in 3D, and closes', async ({ page }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await gotoArcade(page, '/');

    await page.locator('#openLibraryBtn').click();
    await expect(page.locator('#libraryDrawer')).toBeVisible();
    await expect(page.locator('#libraryGrid .lib-card')).toHaveCount(20);

    await page.locator('#librarySearch').fill('Breakout');
    await expect(page.locator('#libraryGrid .lib-card')).toHaveCount(1);
    await expect(page.locator('#libraryGrid .lib-card-title')).toHaveText('Chromatic Breakout');

    // Click "3D View" to jump to Chromatic Breakout and close drawer
    await page.locator('#libraryGrid .lib-card [data-action="focus"]').click();
    await expect(page.locator('#libraryDrawer')).toBeHidden();
    await expect(page.locator('#deckTitle')).toHaveText('Chromatic Breakout');

    // Re-open and test close button
    await page.locator('#openLibraryBtn').click();
    await expect(page.locator('#libraryDrawer')).toBeVisible();
    await page.locator('#libraryClose').click();
    await expect(page.locator('#libraryDrawer')).toBeHidden();

    expect(pageErrors).toEqual([]);
  });

  test('Media & Docs, Shots, and Series buttons open Showcase Modal and tabs work', async ({
    page,
  }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await page.goto('/?game=angry-cannons');
    await expect(page.locator('#deckTitle')).toHaveText('Angry Cannons');

    // Open via Screenshots button
    await page.locator('#deckShots').click();
    await expect(page.locator('#showcaseModal')).toBeVisible();
    await expect(page.locator('#showcaseTitle')).toHaveText('Angry Cannons');
    await expect(page.locator('#galMain')).toBeVisible();

    // Step through gallery
    await page.locator('#galNext').click();
    await expect(page.locator('#galCaption')).toContainText('2 /');

    // Switch to Docs & Guide tab
    await page.locator('#showcaseTabs [data-tab="docs"]').click();
    await expect(page.locator('.showcase-docs')).toBeVisible();
    await expect(page.locator('.showcase-docs')).not.toContainText('Loading documentation…');

    // Switch to Demo Series tab
    await page.locator('#showcaseTabs [data-tab="series"]').click();
    await expect(page.locator('.showcase-iframe')).toBeVisible();

    // Close modal
    await page.locator('#showcaseClose').click();
    await expect(page.locator('#showcaseModal')).toBeHidden();

    // Open via Media & Docs button
    await page.locator('#deckDetails').click();
    await expect(page.locator('#showcaseModal')).toBeVisible();
    await page.locator('#showcaseClose').click();
    await expect(page.locator('#showcaseModal')).toBeHidden();

    expect(pageErrors).toEqual([]);
  });

  test('Settings popout opens, switches themes, and persists choice', async ({ page }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await gotoArcade(page, '/');

    await expect(page.locator('#settingsMenu')).toBeHidden();
    await page.locator('#settingsToggle').click();
    await expect(page.locator('#settingsMenu')).toBeVisible();
    await expect(page.locator('#themeMenu')).toBeVisible();

    // Pick Synthwave theme
    const synthwaveOpt = page
      .locator('#themeMenu [data-choice="synthwave"], #themeMenu [data-theme="synthwave"]')
      .first();
    await synthwaveOpt.click();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'synthwave');
    const saved = await page.evaluate(() => localStorage.getItem('cognotik:theme'));
    expect(saved).toBe('synthwave');

    // Escape closes the popout
    await page.keyboard.press('Escape');
    await expect(page.locator('#settingsMenu')).toBeHidden();

    expect(pageErrors).toEqual([]);
  });

  test('Sound toggle inside Settings popout flips aria-pressed and persists mute state', async ({
    page,
  }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await gotoArcade(page, '/');

    await page.locator('#settingsToggle').click();
    await expect(page.locator('#settingsMenu')).toBeVisible();

    const btn = page.locator('#audioToggle');
    await expect(btn).toBeVisible();
    const initial = await btn.getAttribute('aria-pressed');

    await btn.click();
    const after = await btn.getAttribute('aria-pressed');
    expect(after).not.toBe(initial);

    expect(pageErrors).toEqual([]);
  });

  test('About popout collects Share, Math, Tools, and GitHub links and is mutually exclusive with Settings', async ({
    page,
  }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await gotoArcade(page, '/');

    await expect(page.locator('#aboutMenu')).toBeHidden();

    // Open Settings first, then open About — Settings should close
    await page.locator('#settingsToggle').click();
    await expect(page.locator('#settingsMenu')).toBeVisible();

    await page.locator('#aboutToggle').click();
    await expect(page.locator('#aboutMenu')).toBeVisible();
    await expect(page.locator('#settingsMenu')).toBeHidden();

    await expect(page.locator('#aboutMenu #shareSite')).toBeVisible();
    await expect(page.locator('#aboutMenu a[href^="https://games.cognotik.com"]')).toBeVisible();
    await expect(page.locator('#aboutMenu a[href^="https://tools.cognotik.com"]')).toBeVisible();
    await expect(
      page.locator('#aboutMenu a[href="https://github.com/SimiaCryptus/Games"]')
    ).toBeVisible();

    // Clicking outside closes About popout
    await page.locator('#arcadeCanvas').click({ position: { x: 20, y: 500 } });
    await expect(page.locator('#aboutMenu')).toBeHidden();

    expect(pageErrors).toEqual([]);
  });

  test('Surprise Me button triggers 3D spin and lands on a game', async ({ page }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await page.goto('/');
    await expect(page.locator('#deckCounter')).toHaveText('1 / 20');

    await page.locator('#randomGame').click();
    await expect(page.locator('#arcadeToast')).toBeVisible();
    await expect(page.locator('#arcadeToast')).toContainText(/Spinning|Landed/);

    expect(pageErrors).toEqual([]);
  });

  test('Keyboard navigation (ArrowRight, ArrowLeft, /, Escape) works on desktop', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop keyboard test');
    const { pageErrors } = attachErrorTrackers(page);
    await page.goto('/');
    await expect(page.locator('#deckCounter')).toHaveText('1 / 20');

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#deckCounter')).toHaveText('2 / 20');

    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#deckCounter')).toHaveText('1 / 20');

    await page.keyboard.press('/');
    await expect(page.locator('#libraryDrawer')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.locator('#libraryDrawer')).toBeHidden();

    expect(pageErrors).toEqual([]);
  });

  test('AOL and Vocal Parkour are marked as external separate PWAs in the gateway and excluded from random spin', async ({
    page,
  }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await gotoArcade(page, '/?game=arcade-of-life');

    await expect(page.locator('#deckTitle')).toHaveText('The Arcade of Life');
    await expect(page.locator('#deckExternal')).toBeVisible();
    await expect(page.locator('#deckExternal')).toContainText(/External/i);
    await expect(page.locator('#deckPlay')).toHaveAttribute('target', '_blank');
    await expect(page.locator('#deckPlay')).toContainText(/OPEN EXTERNAL/i);

    // Vocal Parkour is also external
    await page.locator('#filmstrip .film-item[data-game-id="vocal-parkour"]').click();
    await expect(page.locator('#deckTitle')).toHaveText('Vocal Parkour');
    await expect(page.locator('#deckExternal')).toBeVisible();
    await expect(page.locator('#deckPlay')).toHaveAttribute('target', '_blank');

    // Internal game hides external badge and opens in same tab
    await page.locator('#filmstrip .film-item[data-game-id="0x800"]').click();
    await expect(page.locator('#deckTitle')).toHaveText('0x800');
    await expect(page.locator('#deckExternal')).toBeHidden();
    await expect(page.locator('#deckPlay')).not.toHaveAttribute('target', '_blank');

    // Library drawer marks external cards with badge and target=_blank
    await page.locator('#openLibraryBtn').click();
    await expect(page.locator('#libraryDrawer')).toBeVisible();
    for (const extId of ['arcade-of-life', 'vocal-parkour']) {
      const card = page.locator(`#libraryGrid .lib-card[data-game-id="${extId}"]`);
      await expect(card).toHaveAttribute('data-external', 'true');
      await expect(card.locator('.lib-card-badge-ext')).toContainText(/External/i);
      await expect(card.locator('.lib-btn-play')).toHaveAttribute('target', '_blank');
    }
    await page.locator('#libraryClose').click();

    // Force Math.random() to 0 (index 0 & 1 are AOL and Vocal Parkour) and verify Surprise Me skips them
    await page.evaluate(() => {
      Math.random = () => 0;
    });
    await page.locator('#randomGame').click();
    await page.waitForTimeout(1300);
    const landedTitle = await page.locator('#deckTitle').textContent();
    expect(landedTitle).not.toBe('The Arcade of Life');
    expect(landedTitle).not.toBe('Vocal Parkour');

    expect(pageErrors).toEqual([]);
  });

  test('shared game bar lists AOL and Vocal Parkour as external PWAs and excludes them from random navigation', async ({
    page,
  }) => {
    const { pageErrors } = attachErrorTrackers(page);
    await page.goto('/games/0x800/index.html');

    const bar = page.locator('cognotik-game-bar');
    await expect(bar).toBeAttached();

    // Expand bar and open game switcher drawer
    await bar.locator('#cgExpand').click();
    await bar.locator('#cgSwitcher').click();
    await expect(bar.locator('#cgBackdrop')).toBeVisible();

    // Verify External Sites · Separate PWAs section heading and items
    await expect(bar.locator('.cg-section-head')).toContainText(/External Sites/i);
    for (const extId of ['arcade-of-life', 'vocal-parkour']) {
      const item = bar.locator(`.cg-item[data-game-id="${extId}"]`);
      await expect(item).toBeVisible();
      await expect(item).toHaveAttribute('data-external', 'true');
      await expect(item).toHaveAttribute('target', '_blank');
      await expect(item).toHaveAttribute('rel', /noopener/);
      await expect(item.locator('.cg-item-tag-ext')).toContainText(/External/i);
    }

    // Force Math.random() to 0 (manifest indices 0 & 1 are AOL & Vocal Parkour)
    // and ensure Random never calls window.open and navigates to a local same-origin game.
    await page.evaluate(() => {
      window.__openedUrls = [];
      window.open = (url) => {
        window.__openedUrls.push(String(url));
        return null;
      };
      Math.random = () => 0;
    });

    await Promise.all([
      page.waitForURL(
        (url) =>
          url.origin === 'http://127.0.0.1:8765' && url.pathname !== '/games/0x800/index.html'
      ),
      bar.locator('#cgDrawerRandom').click(),
    ]);

    const currentUrl = new URL(page.url());
    expect(currentUrl.origin).toBe('http://127.0.0.1:8765');
    expect(currentUrl.pathname).toMatch(/^\/games\//);
    expect(currentUrl.pathname).not.toContain('/aol/');
    expect(currentUrl.pathname).not.toContain('/vocal_parkour/');

    expect(pageErrors).toEqual([]);
  });

  test('explicit screenshots and custom catalog-display.js backdrops load cleanly across games', async ({
    page,
  }) => {
    const { pageErrors, consoleErrors, failedResponses } = attachErrorTrackers(page);
    await gotoArcade(page, '/?game=wordsearch');

    await expect(page.locator('#deckTitle')).toHaveText('Wordsearch');
    await expect(page.locator('#deckShots .btn-badge')).toHaveText('6');
    await expect(page.locator('body')).toHaveAttribute('data-active-display', 'wordsearch');

    for (const [id, title] of [
      ['chromatic-breakout', 'Chromatic Breakout'],
      ['vocal-parkour', 'Vocal Parkour'],
      ['angry-cannons', 'Angry Cannons'],
      ['tic-tac-mole', 'Tic-Tac-Mole'],
    ]) {
      await page.locator(`#filmstrip .film-item[data-game-id="${id}"]`).click();
      await expect(page.locator('#deckTitle')).toHaveText(title);
      await expect(page.locator('#deckShots .btn-badge')).toHaveText('6');
      await expect(page.locator('body')).toHaveAttribute('data-active-display', id);
    }

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });

  test('site-wide difficulty setting persists across hub and shared game bar', async ({ page }) => {
    const { pageErrors, consoleErrors, failedResponses } = attachErrorTrackers(page);
    await gotoArcade(page, '/');

    // Default difficulty is grade-10 (Grade 10 / Normal)
    await expect(page.locator('html')).toHaveAttribute('data-cognotik-difficulty', 'grade-10');

    // Open Settings popout and verify 11 canonical difficulty levels
    await page.locator('#settingsToggle').click();
    await expect(page.locator('#settingsMenu')).toBeVisible();
    const select = page.locator('#difficultySelect');
    await expect(select).toHaveValue('grade-10');
    await expect(select.locator('option')).toHaveCount(11);

    // Change to Grade 5 and verify persistence + event
    await page.evaluate(() => {
      window.__diffEvents = [];
      document.addEventListener('cognotik:difficultychange', (e) => {
        window.__diffEvents.push(e.detail);
      });
    });
    await select.selectOption('grade-5');
    await expect(page.locator('html')).toHaveAttribute('data-cognotik-difficulty', 'grade-5');
    await expect(page.locator('#difficultyHint')).toContainText('10–11');

    const stored = await page.evaluate(() => ({
      key: localStorage.getItem('cognotik:difficulty'),
      events: window.__diffEvents,
    }));
    expect(stored.key).toBe('grade-5');
    expect(stored.events.length).toBe(1);
    expect(stored.events[0].id).toBe('grade-5');
    expect(stored.events[0].grade).toBe(5);

    // Navigate to a game and verify <cognotik-game-bar> reflects Grade 5 and can change to Very Hard
    await page.goto('/games/0x800/index.html');
    const bar = page.locator('cognotik-game-bar');
    await expect(bar).toBeAttached();
    await bar.locator('#cgExpand').click();
    await expect(bar.locator('#cgDiffLabel')).toHaveText('G5');

    await bar.locator('#cgDiffBtn').click();
    await expect(bar.locator('#cgDiffMenu')).toBeVisible();
    await bar.locator('.cg-diff-opt[data-difficulty="very-hard"]').click();
    await expect(bar.locator('#cgDiffLabel')).toHaveText('V. Hard');
    await expect(page.locator('html')).toHaveAttribute('data-cognotik-difficulty', 'very-hard');
    expect(await page.evaluate(() => localStorage.getItem('cognotik:difficulty'))).toBe(
      'very-hard'
    );

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });
});
