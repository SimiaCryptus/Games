# Cognotik E2E Narrated Demo Standard

This document defines the site-wide standard for Playwright narrated end-to-end (E2E) demos across `Games/` and introduces the shared library **`@cognotik/e2e-demo-kit`** (`packages/e2e-demo-kit/`).

---

## 1. Motivation & Audit Summary

An audit of the 9 existing E2E demo suites (`3d-checkers`, `aol`, `chromatic-breakout`, `marching-orders`, `mineminer`, `number-crush`, `stereo-arcade`, `troggle`, `wordsearch`) revealed **~19,500 lines of duplicated infrastructure**:

| File                          | Lines / Game | Duplication Across 9 Games                | Notes                                                                      |
| :---------------------------- | -----------: | :---------------------------------------- | :------------------------------------------------------------------------- |
| `e2e/narrator.ts`             |          898 | **100% byte-identical** (8,082 lines)     | TTS synthesis, `.tts-cache`, SRT/VTT, FFmpeg muxing                        |
| `e2e/demoReport.ts`           |          370 | **100% byte-identical** (3,330 lines)     | HTML walkthrough report & screenshot capture                               |
| `e2e/fixtures/splash.ts`      |          364 | **100% byte-identical** (3,276 lines)     | Intro/outro cards & QR SVG generation                                      |
| `e2e/fixtures/uiMotion.ts`    |          201 | **100% byte-identical** (1,809 lines)     | Visible cursor, click ripples, typed input                                 |
| `demo/demo.css`               |          330 | **100% byte-identical** (2,970 lines)     | Report & series index styling                                              |
| `e2e/buildSeriesIndex.ts`     |         ~250 | ~98% identical (~2,250 lines)             | Differs only in project name, tokens path, default theme                   |
| `e2e/fixtures/demoHarness.ts` |      234–617 | ~100–160 lines of shared boilerplate each | Local HTTP server, Three.js vendor rewrite, `setupEpisode`, canvas helpers |
| `e2e/playwright.config.ts`    |        23–31 | ~95% identical                            | Differs only in SwiftShader WebGL flags                                    |
| `e2e/demos/*.spec.ts`         |     ~25/spec | Repeated lifecycle hooks across 37+ specs | `beforeAll`/`beforeEach`/`afterEach`/`afterAll`                            |

Maintaining separate copies causes voice/TTS fixes, report improvements, and styling updates to drift across submodules.

---

## 2. Shared Module Architecture (`@cognotik/e2e-demo-kit`)

Location: `packages/e2e-demo-kit/`

### Design Principles

1. **Compiled ESM + `.d.ts` (`dist/`)**: Node.js 22+ refuses to strip TypeScript types inside `node_modules/` (`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`). Shipping compiled `dist/*.js` and `dist/*.d.ts` guarantees seamless execution under both Playwright and `node --experimental-strip-types buildSeriesIndex.ts`.
2. **Version-agnostic structural Playwright types**: `src/playwrightTypes.ts` defines structural interfaces (`DemoPage`, `DemoLocator`, `DemoTestRunner`, `DemoPlaywrightConfig`) compatible with `@playwright/test`. This avoids installing duplicate Playwright binaries inside `packages/e2e-demo-kit/` and prevents TypeScript private-field conflicts when game submodules pin different Playwright versions.
3. **Submodule-friendly dependency**: Each game's `e2e/package.json` declares:

   ```json
   "devDependencies": {
     "@cognotik/e2e-demo-kit": "file:../../../packages/e2e-demo-kit",
     "@playwright/test": "^1.50.0",
     "@types/node": "^22.10.2"
   }
   ```

   All imports use the package name (`@cognotik/e2e-demo-kit`), so if the package is later published to npm or a git repository, zero game source files need to change.

4. **Auto-build in `run-demo-series.sh`**: Running `./run-demo-series.sh` compiles `packages/e2e-demo-kit` via `npm run demo-kit:build` before running game suites.

### Exported Submodules

| Entry / Export                                                                                                                                                      | Responsibility                                                                          |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------- |
| `DemoNarrator`, `synthesizeClip`, `detectTtsProvider`, `computeTtsCacheKey`, `buildSrt`, `buildVtt`                                                                 | Standardized TTS voice handling, on-disk caching, subtitle generation, FFmpeg muxing    |
| `DemoReport`, `syncDemoCss`, `syncDemoThemesCss`                                                                                                                    | Standardized HTML walkthrough report, `episode.json` manifest, cursor-clean screenshots |
| `buildSeriesIndex`                                                                                                                                                  | Standardized `demo/series/index.html` and `demo/series/series.json` generator           |
| `createSplashHelpers`, `generateQrSvg`                                                                                                                              | Theme-aware intro/outro splash cards with QR code                                       |
| `installDemoCursor`, `demoClick`, `demoType`, `demoSelect`, `demoPressKey`, `demoSetRange`, `demoHoverPoint`, `demoClickPoint`, `demoClickCanvas`, `demoDragCanvas` | Visible pointer overlay + DOM & Canvas motion helpers                                   |
| `startStaticServer`, `createThreeVendorConfig`                                                                                                                      | Local static HTTP server with complete MIME table, vendor mounts, and HTML rewrites     |
| `createDemoHarness` (`setupEpisode`, `defineEpisode`, `buildSeriesIndex`, `showIntroSplash`, `showOutroSplash`)                                                     | Declarative per-game harness factory eliminating lifecycle boilerplate                  |
| `createPlaywrightConfig`                                                                                                                                            | Standard Playwright config factory with optional `{ webgl: true }` SwiftShader flags    |
| `./assets/demo.css`                                                                                                                                                 | Canonical report stylesheet synced automatically into `<demoRoot>/demo.css`             |

---

## 3. Voice & TTS Standardization

### Provider Auto-Detection Priority

When `DEMO_TTS_PROVIDER` is `"auto"` (default):

1. `elevenlabs` (when `ELEVENLABS_API_KEY` + `ELEVENLABS_VOICE_ID` or `DEMO_TTS_VOICE` are set)
2. `edge-tts` (CLI on `PATH`)
3. `piper` (CLI on `PATH` + `DEMO_PIPER_MODEL`)
4. `openai` (`OPENAI_API_KEY` without custom `OPENAI_BASE_URL`)
5. `say` (macOS)
6. `espeak-ng`
7. `espeak`
8. `ffmpeg-flite` (offline fallback)

### Environment Variable Contract

| Variable              | Default                           | Purpose                                                                                                               |
| :-------------------- | :-------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| `DEMO_VIDEO`          | `"1"`                             | Set to `"0"` for fast verification mode (skips TTS, pacing pauses, splash cards, video muxing)                        |
| `DEMO_TTS_PROVIDER`   | `"auto"`                          | Force a specific provider (`elevenlabs`, `openai`, `edge-tts`, `piper`, `say`, `espeak-ng`, `espeak`, `ffmpeg-flite`) |
| `DEMO_TTS_VOICE`      | provider default                  | Override voice ID/name                                                                                                |
| `DEMO_TTS_MODEL`      | provider default                  | Override TTS model (`eleven_multilingual_v2`, `tts-1`, etc.)                                                          |
| `DEMO_TTS_SPEED`      | `1.0`                             | Optional speech rate multiplier (OpenAI, `edge-tts`, `say`, `espeak*`)                                                |
| `DEMO_TTS_CACHE`      | `"1"`                             | Set to `"0"` to disable disk caching                                                                                  |
| `DEMO_TTS_CACHE_DIR`  | `<cwd>/.tts-cache`                | Override cache directory (can point to a shared repo-level cache)                                                     |
| `DEMO_BURN_SUBTITLES` | `"0"`                             | Set to `"1"` to hard-burn subtitles into MP4 frames in addition to soft `mov_text` + `.srt`/`.vtt`                    |
| `DEMO_THEME`          | game `defaultTheme` or `"system"` | Override report & splash card theme                                                                                   |
| `ELEVENLABS_API_KEY`  | —                                 | ElevenLabs API key                                                                                                    |
| `ELEVENLABS_VOICE_ID` | —                                 | ElevenLabs voice ID                                                                                                   |
| `ELEVENLABS_MODEL_ID` | `"eleven_multilingual_v2"`        | ElevenLabs model ID                                                                                                   |
| `ELEVENLABS_BASE_URL` | `"https://api.elevenlabs.io"`     | Custom ElevenLabs API endpoint                                                                                        |

### Cache Compatibility Guarantee

`computeTtsCacheKey()` preserves the exact legacy `v: 1` SHA-256 JSON payload (`{ v: 1, provider, voice, model, text }`) whenever `speed` and `elevenLabsSettings` are not overridden. Existing `.tts-cache/` clips in migrated games are **reused with zero re-synthesis or re-billing**.

---

## 4. Standardized Output Reports & Manifests

Every episode writes into `<game>/demo/series/<slug>/`:

```text
demo/
├── demo.css                  # Auto-synced from @cognotik/e2e-demo-kit/assets/demo.css
├── themes.css                # Auto-synced from game's tokensCssPath (if configured)
├── theme.js                  # Optional theme switcher
└── series/
    ├── index.html            # Series gallery with table + embedded video players
    ├── series.json           # Machine-readable SeriesManifest (schemaVersion: 1)
    └── 01-episode-slug/
        ├── index.html        # Episode walkthrough report (with <meta name="demo-*"> tags)
        ├── episode.json      # Machine-readable EpisodeManifest (schemaVersion: 1)
        ├── timeline.json     # Post-processing timing & element positioning metadata (schemaVersion: 1)
        ├── video.mp4         # H.264/AAC narrated MP4 with embedded mov_text subtitle track
        ├── video.srt         # SubRip subtitles
        ├── video.vtt         # WebVTT subtitles (linked via <track> in HTML)
        └── screenshots/
            ├── 01-intro.png
            └── ...
```

### Structured Manifests (`episode.json`, `timeline.json`, & `series.json`)

- `DemoReport.write()` emits `episode.json` (`schemaVersion: 1`) containing `slug`, `title`, `projectName`, `generatedAt`, `theme`, `timelineRelPath`, `stats` (`sectionsTotal`, `sectionsPassed`, `sectionsFailed`, `screenshots`), `video` (`durationSec`, `cueCount`, `ttsProvider`, `ttsVoice`, `ttsModel`, relative paths), and `sections`.
- `DemoTimeline.write()` emits `timeline.json` (`schemaVersion: 1`) automatically for every episode, capturing exact millisecond timing (aligned to `narrator.start()` `t = 0`) and both pixel and normalized (`0..1`) video coordinates for post-processing pipelines (trimming intro/outro posters, zooming/spotlighting clicks, adding transitions or VFX):
  - `viewport`: `{ width, height }` coordinate space of the recorded video
  - `video`: `{ videoRelPath, srtRelPath, vttRelPath, durationMs, rawVideoDurationMs }`
  - `segments`: pre-computed cut ranges `{ introSplash, gameplay, outroSplash, sections }` so trimming out title/exit posters is a direct lookup of `segments.gameplay.startMs` / `segments.gameplay.endMs`
  - `events`: chronological list of `splash_intro`, `splash_outro` (including `.card` and `.qr-box` rects), `narration`, `screenshot`, `click`, `hover`, `type`, `select`, `range`, `key`, `drag` (with `from` → `to` coordinates), `element`, and custom `marker` events (`ep.timeline.mark(...)`, `ep.timeline.span(...)`, `ep.timeline.trackElement(...)`), each with `startMs`, `endMs`, `durationMs`, `point` (`{ x, y, normX, normY }`), `box` (`{ x, y, width, height, normX, normY, normWidth, normHeight }`), and DOM `target` metadata (`tag`, `id`, `className`, `role`, `ariaLabel`, `text`).
- `buildSeriesIndex()` reads `episode.json` first and falls back to legacy `<meta name="demo-*">` HTML parsing if an episode hasn't been regenerated yet, then emits both `series/index.html` (linking `Timeline JSON`) and `series/series.json` (`hasTimeline`).

---

## 5. Standard Game `e2e/` Layout

After migration to `@cognotik/e2e-demo-kit`, a game's `e2e/` directory contains **only game-specific configuration, helpers, and episode specs**:

```text
games/<game>/e2e/
├── package.json              # Depends on @cognotik/e2e-demo-kit + @playwright/test
├── playwright.config.ts      # ~4 lines using createPlaywrightConfig({ webgl? })
├── buildSeriesIndex.ts       # ~5 lines calling harness.buildSeriesIndex()
├── fixtures/
│   └── demoHarness.ts        # Declarative createDemoHarness({...}) + game-specific helpers ONLY
└── demos/
    ├── 01-....spec.ts        # Uses harness.defineEpisode(test, {...}, async ({ page, demo, narrator, appUrl, paced }) => ...)
    └── ...
```

**Deleted files** (no longer duplicated per game):

- `e2e/narrator.ts`
- `e2e/demoReport.ts`
- `e2e/fixtures/splash.ts`
- `e2e/fixtures/uiMotion.ts`

### Required `e2e/package.json` Scripts

```json
{
  "scripts": {
    "demo:series": "DEMO_VIDEO=1 playwright test --config ./playwright.config.ts demos/ && node --experimental-strip-types buildSeriesIndex.ts",
    "demo:series:fast": "DEMO_VIDEO=0 playwright test --config ./playwright.config.ts demos/ && node --experimental-strip-types buildSeriesIndex.ts",
    "demo:ep": "DEMO_VIDEO=1 playwright test --config ./playwright.config.ts",
    "demo:index": "node --experimental-strip-types buildSeriesIndex.ts"
  }
}
```

---

## 6. Verification Checklist

1. Build & test the shared kit from the repo root:

   ```bash
   npm run demo-kit:test
   ```

2. Install & verify a migrated game in fast mode (no TTS / video overhead):

   ```bash
   cd games/<game>/e2e
   npm install
   npm run demo:series:fast
   ```

3. Confirm generated artifacts exist:
   - `games/<game>/demo/demo.css`
   - `games/<game>/demo/series/index.html` and `series.json`
   - `games/<game>/demo/series/<slug>/index.html` and `episode.json`
4. Spot-check one episode with video recording enabled (`npm run demo:ep -- demos/01-*.spec.ts`) to confirm `.tts-cache/` reuse and MP4/SRT/VTT generation.
