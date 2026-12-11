---
name: cognotik-e2e-demo-alignment
description: >-
  Use this skill to migrate an existing Cognotik game's e2e/ narrated demo suite
  onto the shared @cognotik/e2e-demo-kit library, or to scaffold a standardized
  e2e/ demo suite for a new game. Eliminates duplicated narrator, report,
  splash, cursor/motion, static server, and series-index boilerplate while
  preserving game-specific helpers and .tts-cache compatibility.
---

# Cognotik E2E Demo Alignment

Apply the [Cognotik E2E Narrated Demo Standard](../../../docs/e2e-demo-standard.md)
to a game under `games/<game>/` so its E2E demos consume `@cognotik/e2e-demo-kit`
(`packages/e2e-demo-kit/`) instead of maintaining duplicated local infrastructure.

Consult [`references/templates.md`](./references/templates.md) for drop-in file
templates.

---

## Step 1: Ensure Shared Kit Is Built

From the `Games/` repo root, build and verify `@cognotik/e2e-demo-kit`:

```bash
npm run demo-kit:test
```

Confirm `packages/e2e-demo-kit/dist/index.js` and `dist/index.d.ts` exist and
all unit tests pass.

---

## Step 2: Audit the Target Game

Inspect `games/<game>/e2e/` (if it exists) and record:

1. **Project metadata:**
   - `projectName` (e.g., `"3D Checkers"`)
   - `brandLabel` (eyebrow label on splash cards, if different from `projectName`)
   - `repoUrl` (e.g., `"https://games.cognotik.com/games/<game>/"`)
   - `installCmd` (e.g., `"npm run dev"` or `"python3 -m http.server 8766"`)
2. **Theming:**
   - Path to the game's ThemeCAD tokens stylesheet (`tokens.css`, `styles/tokens.css`, `styles/themes.css`, `css/themes.css`, or `undefined`)
   - `defaultTheme` (e.g., `"midnight"`, `"dark"`, `"synthwave"`, or `undefined`)
3. **Rendering & server needs:**
   - Does `playwright.config.ts` use SwiftShader WebGL flags? (`webgl: true` vs `false`)
   - Does `demoHarness.ts` rewrite a Three.js CDN URL to local `node_modules/three`? If so, note the exact CDN prefix string so you can replace the custom server with `createThreeVendorConfig(e2eDir, cdnPrefix)`.
4. **Game-specific helpers:**
   - List all game-specific exports in `e2e/fixtures/demoHarness.ts` (e.g. `waitForSceneReady`, `findPickableCell`, `setAutoPaddle`, `demoPlayLegalMove`). These stay in `games/<game>/e2e/fixtures/demoHarness.ts`.
   - Identify generic motion helpers (`demoClickCanvas`, `demoDragCanvas`, `demoClickPoint`, `demoHoverPoint`, `demoPressKey`, `demoSetRange`) that can be re-exported directly from `@cognotik/e2e-demo-kit` instead of maintained locally.
5. **Existing `.tts-cache/`:**
   - Do **not** delete `games/<game>/e2e/.tts-cache/`. `@cognotik/e2e-demo-kit` preserves `v: 1` cache keys and defaults `cacheDir` to `<cwd>/.tts-cache`, so existing synthesized clips are reused automatically.

---

## Step 3: Update `e2e/package.json`

Add `"@cognotik/e2e-demo-kit": "file:../../../packages/e2e-demo-kit"` to
`devDependencies` in `games/<game>/e2e/package.json`, keeping `"type": "module"`,
`@playwright/test`, `@types/node`, and any game-specific devDeps (such as `three`).

Ensure the standard scripts exist:

- `demo:series`
- `demo:series:fast`
- `demo:ep`
- `demo:index`

---

## Step 4: Replace Duplicated Infrastructure

1. **Delete** the duplicated local files (if present):
   - `games/<game>/e2e/narrator.ts`
   - `games/<game>/e2e/demoReport.ts`
   - `games/<game>/e2e/fixtures/splash.ts`
   - `games/<game>/e2e/fixtures/uiMotion.ts`
2. **Replace `games/<game>/e2e/playwright.config.ts`** with a thin wrapper around
   `createPlaywrightConfig({ webgl })` (see `references/templates.md`).
3. **Refactor `games/<game>/e2e/fixtures/demoHarness.ts`**:
   - Import `createDemoHarness`, motion helpers, and (if needed) `createThreeVendorConfig` from `@cognotik/e2e-demo-kit`.
   - Instantiate `export const harness = createDemoHarness({ ... })`.
   - Re-export `{ DEMO_ROOT, SERIES_DIR, setupEpisode, defineEpisode, showIntroSplash, showOutroSplash, buildSeriesIndex }` from `harness` plus motion helpers from `@cognotik/e2e-demo-kit` so existing specs continue to work without breaking imports.
   - Keep **only** the game-specific gameplay/DOM/canvas helpers in `demoHarness.ts`.
4. **Replace `games/<game>/e2e/buildSeriesIndex.ts`** with a 5-line entrypoint calling `harness.buildSeriesIndex()`.
5. **Update `games/<game>/e2e/demos/*.spec.ts` (optional but recommended):**
   - Replace the repeated `beforeAll` / `beforeEach` / `afterEach` / `afterAll` boilerplate with `defineEpisode(test, { slug, title, testTitle, narrationLines }, async ({ page, demo, narrator, appUrl, paced }) => { ... })`.
   - If keeping `setupEpisode` directly in existing specs, verify all imports still resolve through `../fixtures/demoHarness`.

---

## Step 5: Install & Verify

Run from `games/<game>/e2e/`:

```bash
npm install
npm run demo:series:fast
```

Verify:

1. All episode specs pass in fast mode (`DEMO_VIDEO=0`) with zero errors.
2. `buildSeriesIndex.ts` succeeds and prints `[series] Wrote .../demo/series/index.html (N episode(s))`.
3. Output artifacts exist:
   - `games/<game>/demo/demo.css` (auto-synced)
   - `games/<game>/demo/themes.css` (if `tokensCssPath` is set)
   - `games/<game>/demo/series/index.html` and `games/<game>/demo/series/series.json`
   - `games/<game>/demo/series/<slug>/index.html` and `episode.json` for every episode
4. _(Optional full check)_ Run a single episode with `npm run demo:ep -- demos/01-*.spec.ts` and confirm the narrator logs `cached` hits from `.tts-cache/` and outputs `video.mp4`, `video.srt`, and `video.vtt`.
