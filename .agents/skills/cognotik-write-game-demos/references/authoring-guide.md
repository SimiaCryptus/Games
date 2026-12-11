# Authoring Guide for Narrated Game Demos

## 1. Writing TTS-Friendly Narration Scripts

All narration lines live in a top-level `const NARRATION = { ... } as const` object so `narrator.prerender(Object.values(NARRATION))` synthesizes and caches every clip **before** video recording starts.

- **Keep beats concise:** 1–2 sentences per beat (roughly 15–32 words, ~5–10 seconds spoken). Long paragraphs cause static frames and awkward pacing.
- **Write for the ear, not the eye:**
  - Spell out symbols and ratios naturally (`"three by three"` instead of `"3x3"`, `"zero G"` instead of `"0G"`, `"OKLab"` or `"perceptual color"` instead of raw CSS variable names).
  - Avoid backticks, file paths, or URLs inside spoken narration (use those in `demo.capture` captions and splash chips instead).
  - Use punctuation (em-dashes, commas, periods) to give TTS engines natural breathing pauses.
- **Pair speech with visuals:**
  - Use `narrator.say(page, line)` when holding on a clean establishing state (title screen, finished board, closing beat).
  - Use `narrator.speakDuring(page, line, async () => { ... })` when performing UI clicks, drags, theme switches, or live gameplay so viewers watch the action unfold while hearing why it matters.
- **Never duplicate narration text across cues in the same episode** unless intentional, and avoid dynamically interpolated timestamps/random numbers in narration strings (which bust `.tts-cache/` on every run!).

---

## 2. Deterministic Gameplay Helpers

Demos must pass 100% reliably in both `DEMO_VIDEO=0` (fast) and `DEMO_VIDEO=1` (recorded) modes. Put reusable game-specific helpers in `games/<game>/e2e/fixtures/demoHarness.ts`:

| Game Type                                                       | Recommended Helper Patterns                                                                                                                                                                                                                                                                                           |
| :-------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Canvas 2D / Physics** (e.g., Breakout, Angry Cannons)         | `waitForCanvasReady(page)` waiting for non-zero dimensions + 2 `requestAnimationFrame` ticks; deterministic seed query (`?seed=42`); helper to aim/launch with exact normalized canvas vectors (`demoDragCanvas`) or an in-page auto-tracker (`requestAnimationFrame` loop) for live rallies.                         |
| **Three.js / WebGL 3D** (e.g., 3D Checkers, MineMiner, Troggle) | `createThreeVendorConfig` for offline Three.js; `webgl: true` in `createPlaywrightConfig`; `waitForSceneReady(page)` checking app handle + camera; screen-projection helper (`project(camera)`) to find visible, raycast-pickable targets before calling `demoClickPoint`; `demoDragCanvas` for smooth camera orbits. |
| **Grid / Puzzle / DOM** (e.g., Wordsearch, Number Crush)        | Solver helper running inside `page.evaluate()` that reads board state and returns valid moves/paths so the demo always demonstrates real legal plays and combos without flaky hardcoded coordinates.                                                                                                                  |
| **ThemeCAD & Tartlet Audio**                                    | Helper to open the theme picker, cycle 2–3 contrasting canonical themes (`midnight`, `daylight`, `synthwave`, etc.) with `demoClick` / `demoSelect`, and open the Tartlet Synth drawer to show live adaptive tracks.                                                                                                  |

---

## 3. Fast Mode (`paced === false`) vs Recorded Mode (`paced === true`)

- `@cognotik/e2e-demo-kit` automatically skips `narrator.say`, `narrator.pause`, splash cards, and cursor animations when `DEMO_VIDEO=0` (`paced === false`).
- Inside `speakDuring` callbacks, gate purely visual delays with `if (paced)`:
  ```ts
  if (paced) {
    await page.waitForTimeout(2500);
  } else {
    // Advance physics/state deterministically or wait for the target state
    await page.waitForTimeout(150);
  }
  ```
- Always wait for **actual state transitions** (`expect(locator).toBeVisible()`, `page.waitForFunction(...)`) rather than blind sleeps so fast mode never races ahead of DOM/canvas updates.

---

## 4. Common Pitfalls & Fixes

| Symptom                                                  | Cause & Fix                                                                                                                      |
| :------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| Blank WebGL canvas in headless Chromium                  | Enable `createPlaywrightConfig({ webgl: true })` so SwiftShader software WebGL flags are passed.                                 |
| External CDN script stalls or fails offline              | Install the library (e.g. `three`) in `e2e/package.json` and pass `server: createThreeVendorConfig(E2E_ROOT, cdnPrefix)`.        |
| Intro modal / photosensitivity warning blocks episode 1+ | Pre-acknowledge via `page.addInitScript(() => localStorage.setItem(...))` in a helper when episodes jump straight into gameplay. |
| Cursor overlay appears in static screenshots             | Handled automatically by `DemoReport.capture()` (hides `#demo-cursor-layer` during capture).                                     |
| `.tts-cache/` misses on every run                        | Ensure narration strings are static constants (no timestamps or random values) and `DEMO_TTS_CACHE` is not `"0"`.                |
