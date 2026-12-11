# Design Checklist & Integration Reference

## 1. Cognotik Games Visual Language & Palette

Cognotik Games uses a ThemeCAD OKLab palette (`css/themes.css` and per-game
`theme.themecad.js`). Unless the target game defines its own distinct signature
palette (such as RGB chromatic games or warm retro themes), anchor your colors
to these defaults so the game feels cohesive with the Cognotik Games gateway:

| Role                         | Dark Default          | Notes                           |
| :--------------------------- | :-------------------- | :------------------------------ |
| Canvas / badge dark backdrop | `#0a0d14`             | Deep midnight navy              |
| Elevated surface             | `#141926`             | Subtle card/panel layer         |
| Primary brand accent         | `#58a6ff`             | Crisp arcade blue               |
| Secondary brand accent       | `#bc8cff`             | Complementary violet (+52° hue) |
| Positive / active accent     | `#56d364` / `#7ee787` | Semantic green                  |
| Warm highlight               | `#f0b429` / `#e3b341` | Semantic amber                  |
| Danger / energetic accent    | `#ff6b6b` / `#f85149` | Semantic coral-red              |
| Light ink / crisp highlight  | `#e6edf3`             | High-contrast foreground        |

---

## 2. Representative SVG (`logo.svg`) Critique Rubric

When inspecting `/tmp/<game>-logo-v*.png` via `read_file`, check every item:

- **Metaphor clarity**: Can someone who knows the game's one-line pitch
  immediately see why this mark represents it?
- **Silhouette at 128px**: Squint at the 128×128 cell. Does the primary shape
  hold together without looking busy or muddled?
- **Optical balance**: Is the visual center of mass aligned with `(256, 256)`?
  Asymmetric shapes (triangles, play icons, arrows, cubes) often need slight
  optical offsets beyond mathematical bounding-box centering.
- **Safe padding**: Keep all artwork inside at least an 8–10% margin from the
  `512×512` viewBox edge (or inside the rounded-square badge with clean inner
  padding) so nothing clips on circular/rounded crops.
- **Dark & light surface separation**:
  - On `#0a0d14` (dark): Dark badges need a subtle 1–2px rim highlight or inner
    stroke (`rgba(255,255,255,0.12)` / `#2a3650`) so the badge doesn't melt into
    the dark card.
  - On `#f6f8fa` (light): Bright highlights shouldn't disappear; dark badges
    or strong saturated fills maintain crisp edges.
- **Technical cleanliness**:
  - `viewBox="0 0 512 512"` with `xmlns="http://www.w3.org/2000/svg"`
  - No `<script>`, no external `href="http..."`, no system-font `<text>`
    dependencies (convert any essential glyph to `<path>`).
  - Compact markup (typically 1–10 KB).

---

## 3. Site Favicon (`favicon.svg`) Simplification Rules

A browser tab icon renders at **16×16 CSS pixels** (32×32 on 2× Retina). To
derive `favicon.svg` (`viewBox="0 0 64 64"`) from `logo.svg`:

1. **Strip secondary details**: Remove subtle gridlines, drop shadows, tiny
   dots, secondary annotations, and thin borders (< 3 units in a 64px viewBox).
2. **Boost stroke weights**: Minimum stroke width **4–6 units** in a `64×64`
   viewBox so strokes survive rasterization at 16px without fading to grey.
3. **Widen negative space**: Gaps between adjacent shapes should be at least
   **4–5 units** in a `64×64` viewBox so they don't fuse together at 16px.
4. **No `<text>` elements**: Never rely on `<text>` in a favicon; font metrics
   vary across OSes and 16px text is unreadable.
5. **High-contrast silhouette**: Use a self-contained rounded-square badge
   (`width="64" height="64" rx="14"`) with bright foreground strokes/fills, OR
   add an inline `<style>` with `@media (prefers-color-scheme: light)` if using
   a transparent background.

When inspecting `/tmp/<game>-favicon-v*.png`:

- Verify the **16×16 (4× zoom)** cell first: check for merged gaps, vanished
  strokes, or muddy anti-aliasing.
- Verify the **16×16 actual** cell on both dark and light rows: it should read
  as a crisp, intentional mark at glance distance.

---

## 4. Game HTML & Asset Placement Patterns

Different games under `games/` use different static-site layouts. Check the
game's `package.json` and directory structure before placing favicon files:

| Game Layout Pattern                                                                     | Where to Put `favicon.svg` & PNGs                                  | Notes                                                                               |
| :-------------------------------------------------------------------------------------- | :----------------------------------------------------------------- | :---------------------------------------------------------------------------------- |
| **Static root** (most games, e.g. `mineminer`, `3d-checkers`, `bridges`, `chromatic-*`) | Game root (`games/<game>/`)                                        | Reference with `./favicon.svg` in `index.html`.                                     |
| **Subdirectory web app** (e.g. `vocal_parkour/web/`)                                    | Inside `games/<game>/web/` (and optionally copy to root if needed) | Ensure the HTML `<head>` paths resolve both in dev server and in production deploy. |
| **PWA with `manifest.webmanifest`** (e.g. `wordsearch`, `aol`)                          | Game root (`games/<game>/`) or `icons/`                            | Run `export-favicons.mjs --pwa` and ensure manifest icons stay valid.               |

### Recommended `<head>` Snippet

```html
<link rel="icon" type="image/svg+xml" href="./favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="./favicon-32.png" />
<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png" />
```

If the game already has `<link rel="icon" ...>` pointing to an older `icon.png`,
`icon.svg`, or `favicon.svg`, replace or consolidate it cleanly rather than
leaving conflicting duplicate icon links.

---

## 5. `entry.json` Integration & Verification

In `games/<game>/entry.json`, `scripts/manifest_schema.ts` defines `"thumbnail"`
right after `"video"` in `ENTRY_KEY_ORDER`:

```json
{
  "id": "example-game",
  "title": "Example Game",
  "category": "game",
  "href": "index.html",
  "readme": "README.md",
  "video": "/videos/example.mp4",
  "thumbnail": "logo.svg",
  "icon": "EG",
  "pitch": "..."
}
```

- Always write `"thumbnail"` as a **relative path** from the game's directory
  (no leading `/`).
- Always keep `"icon"` as the 2–3 character text monogram fallback.
- Run `npm run manifest:build` from the repo root to regenerate `manifest.json`
  and verify the entry passes schema validation.
