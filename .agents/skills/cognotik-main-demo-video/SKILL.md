---
name: cognotik-main-demo-video
description: >-
  Use this skill to create a dynamic, JSON-driven, re-renderable main demo /
  trailer video for a Cognotik game using HyperFrames (.agents/skills/hyperframes)
  and the episode videos + timeline.json metadata produced by
  @cognotik/e2e-demo-kit. Generates a self-contained build-and-render pipeline
  under games/<game>/demo/main-video/ that can be re-rendered headlessly without
  an agent whenever e2e demos are updated.
---

# Cognotik Main Demo Video (HyperFrames + `timeline.json`)

Build a **main showcase / trailer video** (`demo/demo.mp4` and/or
`videos/demo_<slug>.mp4`) for any Cognotik game by combining:

1. **Source footage & timing metadata** from `@cognotik/e2e-demo-kit`
   (`demo/series/series.json`, each episode's `video.mp4`, `video.vtt`,
   `episode.json`, and `timeline.json`).
2. **HyperFrames** ([`../hyperframes/SKILL.md`](../hyperframes/SKILL.md)) for
   deterministic HTML/GSAP motion graphics, branded intro/outro cards, chapter
   lower-thirds, and interaction-synced visual effects (click spotlights,
   callouts, punch-ins).
3. **A zero-agent build script (`build-composition.mjs` + `render.sh`)** that
   reads the latest JSON manifests at build time and emits HyperFrames-compliant
   static HTML so the entire main video can be re-rendered anytime without an
   agent.

> **Prerequisite:** Read [`../hyperframes/SKILL.md`](../hyperframes/SKILL.md)
> and [`../hyperframes/references/format.md`](../hyperframes/references/format.md)
> before authoring or editing HyperFrames compositions. All HyperFrames CLI
> commands use `node .agents/skills/hyperframes/scripts/plugin-cli.mjs <cmd>`
> (referred to below as `npx hyperframes <cmd>`).

Consult [`references/pipeline-templates.md`](./references/pipeline-templates.md)
for the complete `trailer.config.json`, `build-composition.mjs`,
`compositions/*.html`, and `render.sh` templates.

---

## Architecture: Why Build-Time Generation?

HyperFrames requires **static, deterministic HTML**:

- Timed elements (`class="clip"`, `data-start`, `data-duration`,
  `data-media-start`) must be written in the HTML, not created at runtime via
  `fetch()`.
- Asset paths must be relative under `assets/...` (no leading `/`).
- Root `data-duration` must equal the exact total duration of all scenes.

To stay **both 100% HyperFrames-compliant AND dynamically re-renderable** when
episode recordings change:

```text
games/<game>/demo/
├── series/
│   ├── series.json                 # Emitted by @cognotik/e2e-demo-kit
│   └── 01-<slug>/
│       ├── video.mp4               # Source episode video
│       ├── episode.json            # Episode metadata
│       └── timeline.json           # Exact segments (introSplash/gameplay/outroSplash) + events[]
└── main-video/                     # Self-contained re-renderable HyperFrames project
    ├── trailer.config.json         # Declarative editorial choices (brand, colors, clips, effects)
    ├── build-composition.mjs       # Reads series.json + timeline.json → syncs assets/ → writes index.html
    ├── render.sh                   # Zero-agent rebuild + check + render script
    ├── assets/
    │   └── clips/                  # Auto-synced symlinks/copies of ../../series/<slug>/video.mp4
    ├── compositions/
    │   ├── intro.html              # Kinetic title card (ThemeCAD palette)
    │   ├── chapter-banner.html     # Reusable lower-third chapter bumper
    │   ├── fx-overlay.html         # Interaction-synced callout / click spotlight overlay
    │   └── outro.html              # Branded CTA + URL/QR end card
    └── index.html                  # Generated root composition (1920×1080 @ 30fps)
```

---

## Step 1: Verify Prerequisites & Source Artifacts

1. Check HyperFrames environment once:
   ```bash
   node .agents/skills/hyperframes/scripts/plugin-cli.mjs doctor --json
   ```
   Confirm FFmpeg and FFprobe are `ok` before rendering.
2. Verify the target game has recorded episodes with `timeline.json`:
   - `games/<game>/demo/series/series.json`
   - For each episode: `video.mp4` and `timeline.json` (containing
     `segments.gameplay`, `viewport`, and `events`).
   - If the game has not yet been migrated onto `@cognotik/e2e-demo-kit`, run
     [`cognotik-e2e-demo-alignment`](../cognotik-e2e-demo-alignment/SKILL.md)
     first and re-run `npm run demo:series`.

---

## Step 2: Inspect `timeline.json` & Plan the Editorial Cut

Inspect each episode's `timeline.json` to design the main video's pacing
(target **45–90 seconds** for a main game trailer, or full stitched feature
reel if requested):

1. **Poster stripping (automatic):** Each episode's `segments.gameplay` gives
   `startMs` (right after `introSplash`) and `endMs` (right before
   `outroSplash`). Setting `trimMode: "gameplay"` in `trailer.config.json`
   automatically sets `data-media-start` and `data-duration` on `<video>` to
   skip per-episode title/exit posters.
2. **Highlight windows (optional):** For a tighter trailer, select specific
   highlights per episode in `trailer.config.json` using relative offsets or
   `timeline.json` anchors (e.g. `fromEvent: "live-rally"`, `maxDurationSec: 12`,
   `playbackRate: 1.0`).
3. **Audio strategy:**
   - **Narrated highlight reel:** keep episode narration (`data-has-audio="true"`
     on `<video>`) and optionally add a subtle background music `<audio id="bgm">`
     ducked underneath (`data-volume="0.18"`).
   - **Music-driven sizzle trailer:** mute source gameplay `<video muted>` and
     lay a single `<audio id="bgm">` soundtrack (e.g., rendered from the game's
     Tartlet soundtrack) across the full root duration.
4. **Visual effects from `timeline.json`:**
   - Use `events` (`kind: "click" | "drag" | "marker" | "element"`) whose
     timestamps fall inside the selected clip window `[mediaStartMs, mediaEndMs]`.
   - Map normalized source coordinates (`point.normX`, `point.normY`, `box`)
     into the 1920×1080 `object-fit: contain` video frame rect so callout rings,
     labels, or subtle punch-ins land on the exact UI element regardless of
     source viewport aspect ratio (e.g., `1440×1000` → centered `1555×1080`
     inside `1920×1080`).

---

## Step 3: Scaffold `games/<game>/demo/main-video/`

Using [`references/pipeline-templates.md`](./references/pipeline-templates.md):

1. Create `games/<game>/demo/main-video/trailer.config.json`:
   - `projectName`, `tagline`, `repoUrl`, `outputPath` (`../demo.mp4`),
     `width: 1920`, `height: 1080`, `fps: 30`.
   - `theme`: palette colors extracted from the game's ThemeCAD `tokens.css` /
     `themes.css` (`canvas`, `surface`, `brand`, `accent`, `text`, `textMuted`).
   - `intro`: `{ durationSec: 3.5, eyebrow, title, subtitle, badges }`.
   - `outro`: `{ durationSec: 4.0, heading, subtitle, url, cta }`.
   - `clips`: ordered array of episode entries (`slug`, `label`, `trimMode: "gameplay" | "full"`, `offsetSec`, `maxDurationSec`, `playbackRate`, `hasAudio`, `showCallouts`, `maxCallouts`).
   - If `clips` is omitted or `"auto"`, `build-composition.mjs` automatically
     includes every recorded episode in `series.json` in order!
2. Create `games/<game>/demo/main-video/compositions/`:
   - `intro.html` — Kinetic title card (strictly inside `<template>`, `#root`,
     `gsap.fromTo`, paused `window.__timelines["intro"]`).
   - `chapter-banner.html` — Reusable lower-third chapter bumper receiving
     `label` and `episodeNum` via `data-variable-values`.
   - `fx-overlay.html` — Optional interaction spotlight/callout layer driven by
     `data-variable-values` (coordinates mapped from `timeline.json` `events`).
   - `outro.html` — Branded end card with game URL and call to action.
3. Create `games/<game>/demo/main-video/build-composition.mjs`:
   - Reads `trailer.config.json`, `../series/series.json`, and each episode's
     `../series/<slug>/timeline.json` (gracefully falling back to `episode.json`
     if a clip lacks `timeline.json`).
   - Copies or symlinks each referenced `video.mp4` into
     `assets/clips/<slug>.mp4` (so HyperFrames asset paths are always
     `assets/clips/...` with no `..` traversal or leading `/`).
   - Computes exact `data-start`, `data-duration`, `data-media-start`,
     `data-playback-rate`, and root `data-duration`.
   - Emits a clean, lint-passing `index.html` with proper `data-track-index`
     lanes (one lane for full-frame scenes/clips, next lane for banners/FX,
     separate lane for BGM audio).
4. Create `games/<game>/demo/main-video/render.sh` (executable):
   - Runs `node build-composition.mjs`
   - Runs `hyperframes check --json` (fails fast on any lint error)
   - Runs `hyperframes render --output "<outputPath>"`
5. Add a convenience script in `games/<game>/e2e/package.json`:
   ```json
   "demo:main-video": "bash ../demo/main-video/render.sh"
   ```

---

## Step 4: Build, Lint, Snapshot & Render

From `games/<game>/demo/main-video/`:

```bash
node build-composition.mjs
node ../../../../.agents/skills/hyperframes/scripts/plugin-cli.mjs check --json
```

1. **Fix every lint error** reported by `check --json` (common checks:
   `video_missing_muted`, `clip_ends_past_root_duration`,
   `gsap_animates_clip_element`, `missing_data_no_timeline`).
2. **Visual verification:** Run `snapshot --review` (or targeted `--at` frames
   at intro, first chapter banner, an interaction callout, and outro) and
   inspect the frames to confirm safe margins (90% action-safe, 80% title-safe),
   legible contrast, and aligned callout positions.
3. **Render (or preview):**
   - Run `./render.sh` to generate `games/<game>/demo/demo.mp4` (and optionally
     copy to `videos/demo_<slug>.mp4` if updating the site gallery).
   - Verify re-renderability: confirm running `./render.sh` directly in a fresh
     shell rebuilds `index.html` from the JSON files and renders `demo.mp4`
     with exit code 0 and zero agent intervention.
