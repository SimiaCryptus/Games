---
name: cognotik-game-svg-icon
description: >-
  Use this skill to design, render, and iteratively refine a representative SVG
  emblem/logo for a Cognotik game subproject under games/<game>/, derive a
  high-legibility site favicon (SVG + PNG fallbacks) from it, integrate the
  representative SVG into the game's entry.json ("thumbnail"), and wire the
  favicon assets into the game's site HTML.
---

# Cognotik Game SVG & Favicon Designer

Design a **representative SVG** for a Cognotik game subproject, visually verify
and iteratively refine it across dark and light surfaces, distill it into a
**site favicon** (+ raster fallbacks), and integrate both into `entry.json` and
the game's site HTML.

Consult [`references/design-checklist.md`](./references/design-checklist.md) for
the visual critique rubric, palette guidance, favicon simplification rules, and
HTML/build integration patterns.

---

## Deliverables

For a target game under `games/<game>/`:

1. **Representative SVG**: `games/<game>/logo.svg` (or the game's existing
   public/assets path if it already has an asset convention, referenced via a
   relative path in `entry.json`).
2. **Site Favicon & Fallbacks** (placed where the game's site HTML serves static
   assets, e.g. the game root `games/<game>/`, `web/`, or `public/`):
   - `favicon.svg` (distilled from `logo.svg` for 16×16 and 32×32 clarity)
   - `favicon-32.png` (32×32 transparent PNG fallback)
   - `apple-touch-icon.png` (180×180 opaque PNG)
   - *(If `manifest.webmanifest` or a PWA `manifest.json` exists)* `icon-192.png`,
     `icon-512.png`, `maskable-512.png`
3. **`games/<game>/entry.json`**: Updated with `"thumbnail": "<relative-path-to-logo.svg>"`
   while preserving the existing 2–3 character `"icon"` text fallback.
4. **Game Site HTML**: `<head>` updated with SVG favicon, 32×32 PNG fallback,
   and 180×180 `apple-touch-icon` links (and `manifest.webmanifest` icons if
   present).

---

## Step 1: Understand the Game Subproject

Before drawing anything, inspect the target game to ground the visual metaphor
and locate its site HTML and build pipeline:

1. Read `games/<game>/entry.json` and `games/<game>/README.md` (or `INTRO.md` /
   `idea.md`) to understand the game's core mechanic, key visual nouns, and
   distinctive aesthetic (e.g. cellular automaton glider & defense grid for
   Arcade of Life, isometric voxel mine-cube for MineMiner, 3D stacked checker
   planes for 3D Checkers, gravitational equipotential rings & portal pair for
   Gravitic Portals, RGB prism paddle & brick shatter for Chromatic Breakout).
2. Inspect the game's `theme.themecad.js` / CSS files (or root `css/themes.css`)
   to extract its accent colors and canvas background (default Cognotik Games
   dark canvas is `#0a0d14`, brand blue `#58a6ff`, secondary accent `#bc8cff`).
3. Locate the game's site HTML entry point(s) and build/static layout
   (`index.html`, `web/index.html`, `package.json`, `manifest.webmanifest`,
   etc.) so you know where static assets must live to be served at runtime.

---

## Step 2: Design the Representative SVG (`logo.svg`)

Author a clean, self-contained SVG (`viewBox="0 0 512 512"`, explicit
`xmlns="http://www.w3.org/2000/svg"`, no external URLs or `<script>` tags):

1. **Choose one unmistakable gameplay metaphor** — depict the game's iconic
   mechanic, board, piece, or visual signature rather than generic gamepads or
   plain text monograms.
2. **Compose for both dark and light surfaces** — either give the emblem a
   self-contained rounded-square badge backdrop (e.g. `rx="112"` with subtle
   border/highlight) or ensure strokes/fills have strong contrast on both
   `#0a0d14` and `#f6f8fa`.
3. **Use clean geometry** — integer or 1-decimal coordinates, intentional
   symmetry/grid alignment, subtle depth via 1–2 gradients or layered opacity
   rather than heavy SVG filters.
4. Write the initial draft to `games/<game>/logo.svg`.

---

## Step 3: Render & Iteratively Refine the Representative SVG

Never ship an SVG without visually inspecting its rasterized output. Run at
least **2 refinement passes** (or until all checklist items pass):

1. Render a multi-size dark + light contact sheet using
   [`scripts/render-preview.mjs`](./scripts/render-preview.mjs):
   ```bash
   node .agents/skills/cognotik-game-svg-icon/scripts/render-preview.mjs \
     --svg games/<game>/logo.svg \
     --out /tmp/<game>-logo-v1.png \
     --mode hero
   ```
2. Inspect `/tmp/<game>-logo-v1.png` directly with `read_file`.
3. Critique the rendered image against the **Representative SVG** checklist in
   [`references/design-checklist.md`](./references/design-checklist.md):
   - Silhouette & instant recognizability at 128px, 256px, and 512px
   - Optical centering and margin balance (no edge clipping)
   - Contrast and edge separation on **both** dark (`#0a0d14`) and light
     (`#f6f8fa`) cards
   - Visual hierarchy, stroke weight harmony, and alignment precision
4. Edit `games/<game>/logo.svg` to fix every concrete flaw you spotted, re-render
   to `/tmp/<game>-logo-v2.png`, and inspect again with `read_file`. Repeat
   until clean.

---

## Step 4: Derive & Refine the Site Favicon (`favicon.svg` + PNG Fallbacks)

Do **not** simply copy a detailed 512×512 illustration as the favicon — fine
lines and secondary details turn to mush at 16×16.

1. Create `favicon.svg` in the game's static site directory using
   `viewBox="0 0 64 64"`, distilling the core motif from `logo.svg`:
   - Keep only the primary recognizable silhouette (aim for ≤ 7 geometric
     primitives, < 4 KB).
   - Thicken strokes to ≥ 4–6 units (6–9% of the 64px viewBox).
   - Remove fine hairlines, small labels, `<text>` nodes, and low-contrast
     ornaments.
   - Ensure strong contrast on both dark and light browser tab bars (a crisp
     rounded badge backdrop `rx="14"` or `prefers-color-scheme` CSS inside
     `<style>`).
2. Render the favicon contact sheet (includes 64px, 32px, 16px actual size plus
   pixel-accurate 3×/4× zoom previews on dark & light tab surfaces):
   ```bash
   node .agents/skills/cognotik-game-svg-icon/scripts/render-preview.mjs \
     --svg <game-site-dir>/favicon.svg \
     --out /tmp/<game>-favicon-v1.png \
     --mode favicon
   ```
3. Inspect `/tmp/<game>-favicon-v1.png` with `read_file`, focusing especially on
   the **16×16** and **32×32** cells. Refine stroke weights, spacing, and
   contrast, and re-render until the 16×16 icon reads cleanly as a browser tab
   icon.
4. Export raster PNG fallbacks using
   [`scripts/export-favicons.mjs`](./scripts/export-favicons.mjs) (pass `--pwa`
   if the game has a `manifest.webmanifest` or PWA manifest):
   ```bash
   node .agents/skills/cognotik-game-svg-icon/scripts/export-favicons.mjs \
     --svg <game-site-dir>/favicon.svg \
     --out-dir <game-site-dir> \
     --bg "#0a0d14" \
     [--pwa]
   ```

---

## Step 5: Integrate the Representative SVG into `entry.json`

1. Edit `games/<game>/entry.json`:
   - Add (or update) `"thumbnail"` with the path to the representative SVG
     **relative to `games/<game>/`** (e.g. `"thumbnail": "logo.svg"`).
   - Keep the existing `"icon"` 2–3 character text fallback untouched so
     existing text-based renderers continue working seamlessly.
2. Rebuild and validate the root manifest from the repository root:
   ```bash
   npm run manifest:build
   ```
   Verify `manifest.json` now includes `"thumbnail": "logo.svg"` on the game's
   entry and `build-manifest.ts` reports zero errors.

---

## Step 6: Integrate the Site Icon into the Game's Site HTML

1. In the game's site HTML `<head>` (update all relevant HTML entry points if
   the game has more than one), add or update the favicon links (adjusting
   relative paths to match how the game serves static assets):
   ```html
   <link rel="icon" type="image/svg+xml" href="./favicon.svg" />
   <link rel="icon" type="image/png" sizes="32x32" href="./favicon-32.png" />
   <link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png" />
   ```
2. If the game has a `manifest.webmanifest`, verify its `icons` array references
   the exported `icon-192.png`, `icon-512.png`, and `maskable-512.png` (and/or
   `favicon.svg`).
3. If the game uses a bundler (Vite, esbuild, custom build script), run its build
   command and confirm `favicon.svg`, `favicon-32.png`, and
   `apple-touch-icon.png` are present in the built output directory and match
   the `href` paths in the built HTML.
4. Clean up temporary `/tmp/<game>-*.png` preview files once verification is
   complete.
