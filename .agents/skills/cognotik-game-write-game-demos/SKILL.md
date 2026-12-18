---
name: cognotik-game-write-game-demos
description: >-
  Use this skill to design, author, and verify a complete narrated Playwright
  E2E demo video series for an existing Cognotik game using
  @cognotik/e2e-demo-kit. Covers game discovery, episode storyboarding,
  narration script writing, deterministic gameplay helpers, scaffolding e2e/,
  and verifying both fast and recorded runs.
---

# Cognotik Write Game Demos

Author a polished, deterministic narrated E2E demo video series for an existing
game under `games/<game>/`, built directly on **`@cognotik/e2e-demo-kit`**
(`packages/e2e-demo-kit/`) and compliant with the
[Cognotik E2E Narrated Demo Standard](../../../docs/e2e-demo-standard.md).

Consult:

- [`references/authoring-guide.md`](./references/authoring-guide.md) for
  narration writing rules, deterministic gameplay helper patterns, and pacing
  guidelines.
- [`../cognotik-e2e-demo-alignment/references/templates.md`](../cognotik-e2e-demo-alignment/references/templates.md)
  for exact boilerplate templates (`package.json`, `playwright.config.ts`,
  `buildSeriesIndex.ts`, `fixtures/demoHarness.ts`, `demos/*.spec.ts`).

> **Note:** If the target game already has a legacy `e2e/` suite with copied
> `narrator.ts` / `demoReport.ts` files, run
> [`cognotik-e2e-demo-alignment`](../cognotik-e2e-demo-alignment/SKILL.md)
> first to migrate it onto `@cognotik/e2e-demo-kit`.

---

## Step 1: Ensure the Shared Demo Kit Is Ready

From the `Games/` repo root, build and verify `@cognotik/e2e-demo-kit`:

```bash
npm run demo-kit:test
```

---

## Step 2: Study the Target Game

Inspect `games/<game>/` before writing a single line of demo code:

1. **Read metadata & docs:** `README.md`, `entry.json`, `plan.md`, `idea.md`, `package.json`, and `index.html`.
2. **Identify how the game is served & built:**
   - Pure static HTML/ES modules (served directly by `startStaticServer` via `createDemoHarness`) vs. Vite/bundled build (`dist/` or custom `startServer`).
   - External CDN dependencies (e.g., Three.js) that should be mounted locally with `createThreeVendorConfig(e2eDir, cdnPrefix)` so demos run offline and deterministically.
   - WebGL / Three.js rendering? Set `webgl: true` in `createPlaywrightConfig({ webgl: true })`.
3. **Catalog core features & interactive surface:**
   - Title/overlay screens, primary CTA buttons, HUD counters, keyboard shortcuts, canvas interactions (click, drag, aim, orbit), game modes, level selectors, customizers, ThemeCAD theme picker (`tokens.css` / `themes.css`), and Tartlet synth/audio drawer.
4. **Check testability / debug hooks:**
   - Look for existing globals (e.g. `window.__game`, URL query params like `?seed=...`, `?level=...`).
   - If the game has non-deterministic physics/spawning or no clean way to inspect canvas state from Playwright, add a **minimal, read-only or opt-in** hook (e.g. exposing state on `window.__<game>` or honoring `?seed=`) without changing normal player UX.

---

## Step 3: Plan a 4–5 Episode Series Storyboard

Break the game into **4 to 5 focused episodes** (each 35–75 seconds, 4–7 narration beats, 3–6 screenshots). Standard arc:

| Episode                    | Slug Pattern                         | Focus                                                                                                 |
| :------------------------- | :----------------------------------- | :---------------------------------------------------------------------------------------------------- |
| **Episode 1**              | `01-<core-basics>.spec.ts`           | Title screen, core gameplay loop, primary controls, scoring, pause/reset                              |
| **Episode 2**              | `02-<signature-mechanics>.spec.ts`   | The game's standout mechanics (physics, combos, rulesets, camera views, special moves)                |
| **Episode 3**              | `03-<modes-or-levels>.spec.ts`       | Additional modes, levels, difficulty presets, constraints, or AI/autoplay                             |
| **Episode 4**              | `04-<tools-or-themes-audio>.spec.ts` | Level editor/customizer, ThemeCAD themes, Tartlet adaptive audio / Synth drawer, victory/endgame flow |
| _(Optional)_ **Episode 5** | `05-<deep-dive>.spec.ts`             | Extra showcase if the game has both a deep editor AND rich theme/audio systems                        |

For each episode, draft:

- `slug`, `title`, and intro splash `badge` / `subtitle` / `commands` chips.
- A `const NARRATION = { ... } as const` map of spoken beats (see `references/authoring-guide.md` for TTS-friendly prose rules).
- The exact UI/gameplay actions synchronized with each beat (`narrator.say` vs `narrator.speakDuring`) and screenshot slugs (`demo.capture`).

---

## Step 4: Scaffold `games/<game>/e2e/`

Create the minimal standardized `e2e/` directory using `@cognotik/e2e-demo-kit`:

1. **`games/<game>/e2e/package.json`**
   - Depend on `"@cognotik/e2e-demo-kit": "file:../../../packages/e2e-demo-kit"`, `"@playwright/test": "^1.50.0"`, `"@types/node": "^22.10.2"` (plus `"three"` if needed).
   - Include standard scripts: `demo:series`, `demo:series:fast`, `demo:ep`, `demo:index`.
2. **`games/<game>/e2e/playwright.config.ts`**
   - Wrap `createPlaywrightConfig({ webgl: <true|false> })` with `defineConfig`.
3. **`games/<game>/e2e/fixtures/demoHarness.ts`**
   - Instantiate `createDemoHarness({ projectName, brandLabel, repoRoot, repoUrl, installCmd, tokensCssPath, defaultTheme, server })`.
   - Re-export `DEMO_ROOT`, `SERIES_DIR`, `setupEpisode`, `defineEpisode`, `showIntroSplash`, `showOutroSplash`, `buildSeriesIndex`, and motion helpers from `@cognotik/e2e-demo-kit`.
   - Implement **game-specific deterministic helpers** below the harness (e.g., `waitForGameReady`, `aimAndFire`, `playWinningMove`, `selectTheme`, `openSynthDrawer`).
4. **`games/<game>/e2e/buildSeriesIndex.ts`**
   - 5-line entrypoint invoking `buildSeriesIndex()` from `./fixtures/demoHarness.ts`.

---

## Step 5: Author the Episode Specs (`e2e/demos/*.spec.ts`)

Write each episode using `defineEpisode(test, { slug, title, testTitle, narrationLines: Object.values(NARRATION) }, async ({ page, demo, narrator, appUrl, paced }) => { ... })`:

1. Start with `await showIntroSplash(page, narrator, { ... })`.
2. Navigate to `appUrl` and assert the game is visibly ready (`expect(...).toBeVisible()`, `waitForGameReady(page)`).
3. Pair **establishing shots** with `await narrator.say(page, NARRATION.intro)` and **live interactions** with `await narrator.speakDuring(page, NARRATION.action, async () => { ... })`.
4. Use `@cognotik/e2e-demo-kit` motion helpers (`demoClick`, `demoType`, `demoSelect`, `demoSetRange`, `demoPressKey`, `demoClickCanvas`, `demoDragCanvas`, `demoClickPoint`) so the visible cursor and click ripples guide viewers smoothly.
5. Respect `paced` (`narrator.enabled`):
   - When `paced === true`, let animations play out naturally for the camera.
   - When `paced === false` (`DEMO_VIDEO=0`), skip decorative waits or fast-forward simulation ticks so `demo:series:fast` completes quickly in CI.
6. Capture 3–6 crisp screenshots per episode with `await demo.capture(page, 'slug', 'Descriptive caption.')`.
7. End with a closing narration line and `await showOutroSplash(page, narrator)`.
8. Never leave failing assertions or console/page errors unaddressed.

---

## Step 6: Install, Run & Verify

From `games/<game>/e2e/`:

```bash
npm install
npm run demo:series:fast
```

Verify:

1. Every episode spec passes cleanly with `DEMO_VIDEO=0`.
2. `buildSeriesIndex.ts` succeeds and writes:
   - `games/<game>/demo/demo.css`
   - `games/<game>/demo/themes.css` (if themed)
   - `games/<game>/demo/series/index.html` and `games/<game>/demo/series/series.json`
   - `games/<game>/demo/series/<slug>/index.html`, `episode.json`, and `screenshots/*.png` for every episode
3. Inspect at least one generated screenshot per episode (or `episode.json` screenshot count & section statuses) to confirm no broken layouts, blank canvases, or stuck overlays.
4. _(When TTS credentials or a local TTS engine are available)_ Run `npm run demo:ep -- demos/01-*.spec.ts` (or `npm run demo:series`) and confirm `video.mp4`, `video.srt`, `video.vtt`, and `.tts-cache/` clips are generated cleanly.
