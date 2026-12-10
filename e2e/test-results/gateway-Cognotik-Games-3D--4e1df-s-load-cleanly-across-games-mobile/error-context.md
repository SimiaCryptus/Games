# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: gateway.spec.js >> Cognotik Games 3D Gateway E2E Suite >> explicit screenshots and custom catalog-display.js backdrops load cleanly across games
- Location: e2e/tests/gateway.spec.js:382:3

# Error details

```
Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:8765/?game=wordsearch
Call log:
  - navigating to "http://127.0.0.1:8765/?game=wordsearch", waiting until "load"

```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | 
  3   | function attachErrorTrackers(page) {
  4   |   const pageErrors = [];
  5   |   const consoleErrors = [];
  6   |   const failedResponses = [];
  7   | 
  8   |   // Stub external Google Fonts so offline test runs don't log 503/ERR_INTERNET_DISCONNECTED
  9   |   page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) =>
  10  |     route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  11  |   );
  12  | 
  13  |   page.on('pageerror', (err) => pageErrors.push(err.message));
  14  |   page.on('console', (msg) => {
  15  |     if (msg.type() === 'error') {
  16  |       const text = msg.text();
  17  |       if (!text.includes('fonts.googleapis.com') && !text.includes('fonts.gstatic.com')) {
  18  |         consoleErrors.push(text);
  19  |       }
  20  |     }
  21  |   });
  22  |   page.on('response', (res) => {
  23  |     if (res.status() >= 400 && res.url().startsWith('http://127.0.0.1')) {
  24  |       failedResponses.push(`${res.status()} ${res.url()}`);
  25  |     }
  26  |   });
  27  | 
  28  |   return { pageErrors, consoleErrors, failedResponses };
  29  | }
  30  | 
  31  | async function gotoArcade(page, url = '/') {
> 32  |   await page.goto(url);
      |              ^ Error: page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:8765/?game=wordsearch
  33  |   await expect(page.locator('body')).toHaveAttribute('data-arcade-ready', '1');
  34  | }
  35  | 
  36  | test.describe('Cognotik Games 3D Gateway E2E Suite', () => {
  37  |   test('boots cleanly with zero errors, renders 3D canvas, Play Deck, and 20-game filmstrip', async ({
  38  |     page,
  39  |   }) => {
  40  |     const { pageErrors, consoleErrors, failedResponses } = attachErrorTrackers(page);
  41  |     await gotoArcade(page, '/');
  42  | 
  43  |     await expect(page.locator('#arcadeCanvas')).toBeVisible();
  44  |     await expect(page.locator('#deckTitle')).not.toHaveText('Loading Arcade…');
  45  |     await expect(page.locator('#deckCounter')).toHaveText('1 / 20');
  46  |     await expect(page.locator('#filmstrip .film-item')).toHaveCount(20);
  47  |     await expect(page.locator('#deckPlay')).toBeVisible();
  48  | 
  49  |     const href = await page.locator('#deckPlay').getAttribute('href');
  50  |     expect(href && href !== '#').toBe(true);
  51  | 
  52  |     expect(pageErrors).toEqual([]);
  53  |     expect(consoleErrors).toEqual([]);
  54  |     expect(failedResponses).toEqual([]);
  55  |   });
  56  | 
  57  |   test('Next and Previous chevron buttons cycle games and update HUD', async ({ page }) => {
  58  |     const { pageErrors } = attachErrorTrackers(page);
  59  |     await page.goto('/');
  60  |     await expect(page.locator('#deckCounter')).toHaveText('1 / 20');
  61  | 
  62  |     const firstTitle = await page.locator('#deckTitle').textContent();
  63  | 
  64  |     await page.locator('#btnNextGame').click();
  65  |     await expect(page.locator('#deckCounter')).toHaveText('2 / 20');
  66  |     const secondTitle = await page.locator('#deckTitle').textContent();
  67  |     expect(secondTitle).not.toBe(firstTitle);
  68  | 
  69  |     await page.locator('#btnPrevGame').click();
  70  |     await expect(page.locator('#deckCounter')).toHaveText('1 / 20');
  71  |     await expect(page.locator('#deckTitle')).toHaveText(firstTitle);
  72  | 
  73  |     expect(pageErrors).toEqual([]);
  74  |   });
  75  | 
  76  |   test('Filmstrip dock items jump directly to the clicked game', async ({ page }) => {
  77  |     const { pageErrors } = attachErrorTrackers(page);
  78  |     await page.goto('/');
  79  |     await expect(page.locator('#filmstrip .film-item')).toHaveCount(20);
  80  | 
  81  |     const target = page.locator('#filmstrip .film-item[data-game-id="angry-cannons"]');
  82  |     await target.click();
  83  | 
  84  |     await expect(page.locator('#deckTitle')).toHaveText('Angry Cannons');
  85  |     await expect(target).toHaveClass(/is-active/);
  86  | 
  87  |     expect(pageErrors).toEqual([]);
  88  |   });
  89  | 
  90  |   test('Genre filter pills filter the 3D carousel and restore All Games', async ({ page }) => {
  91  |     const { pageErrors } = attachErrorTrackers(page);
  92  |     await page.goto('/');
  93  |     await expect(page.locator('#deckCounter')).toHaveText('1 / 20');
  94  | 
  95  |     await page.locator('#genreStrip [data-genre-filter="3d"]').click();
  96  |     await expect(page.locator('#genreStrip [data-genre-filter="3d"]')).toHaveClass(/is-active/);
  97  |     const filteredCount = await page.locator('#filmstrip .film-item').count();
  98  |     expect(filteredCount).toBeGreaterThan(0);
  99  |     expect(filteredCount).toBeLessThan(20);
  100 | 
  101 |     await page.locator('#genreStrip [data-genre-filter="all"]').click();
  102 |     await expect(page.locator('#filmstrip .film-item')).toHaveCount(20);
  103 | 
  104 |     expect(pageErrors).toEqual([]);
  105 |   });
  106 | 
  107 |   test('All Games drawer opens, searches, focuses a game in 3D, and closes', async ({ page }) => {
  108 |     const { pageErrors } = attachErrorTrackers(page);
  109 |     await gotoArcade(page, '/');
  110 | 
  111 |     await page.locator('#openLibraryBtn').click();
  112 |     await expect(page.locator('#libraryDrawer')).toBeVisible();
  113 |     await expect(page.locator('#libraryGrid .lib-card')).toHaveCount(20);
  114 | 
  115 |     await page.locator('#librarySearch').fill('Breakout');
  116 |     await expect(page.locator('#libraryGrid .lib-card')).toHaveCount(1);
  117 |     await expect(page.locator('#libraryGrid .lib-card-title')).toHaveText('Chromatic Breakout');
  118 | 
  119 |     // Click "3D View" to jump to Chromatic Breakout and close drawer
  120 |     await page.locator('#libraryGrid .lib-card [data-action="focus"]').click();
  121 |     await expect(page.locator('#libraryDrawer')).toBeHidden();
  122 |     await expect(page.locator('#deckTitle')).toHaveText('Chromatic Breakout');
  123 | 
  124 |     // Re-open and test close button
  125 |     await page.locator('#openLibraryBtn').click();
  126 |     await expect(page.locator('#libraryDrawer')).toBeVisible();
  127 |     await page.locator('#libraryClose').click();
  128 |     await expect(page.locator('#libraryDrawer')).toBeHidden();
  129 | 
  130 |     expect(pageErrors).toEqual([]);
  131 |   });
  132 | 
```