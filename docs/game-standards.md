# Cognotik Games — Site-Wide Game Standards

This document defines the canonical UX, architecture, documentation, and site-integration standards for every game under `games/`. It complements the [Site-Wide Theme Standardization Strategy](./theme-standardization-strategy.md), the [Site-Wide Difficulty Standardization](./difficulty-standard.md), and the [E2E Narrated Demo Standard](./e2e-demo-standard.md).

**Enforcement & Automation:**

- Static compliance check: `npm run standards:check` (`scripts/check-game-standards.ts`)
- Agent update action: [`.agents/skills/cognotik-game-standards/SKILL.md`](../.agents/skills/cognotik-game-standards/SKILL.md)
- Shared runtime: [`js/site-settings.js`](../js/site-settings.js), [`js/game-bar.js`](../js/game-bar.js), [`css/game-bar-host.css`](../css/game-bar-host.css)

---

## 1. Baseline Audit Summary (21 Games)

An audit of all 21 game directories under `games/` (`0x800`, `3d-checkers`, `angry-cannons`, `aol`, `arithmatic-dynamics`, `bridges`, `chromatic-breakout`, `chromatic-dash`, `chromatic-tetris`, `gravitic-portals`, `labrek-space-mining`, `marching-orders`, `mineminer`, `number-crush`, `squirrely`, `stereo-arcade`, `tic-tac-mole`, `tomb-crawler`, `troggle`, `vocal_parkour`, `wordsearch`) found:

| Standard Area                           | Current Coverage              | Key Gaps                                                                                                                                    |
| :-------------------------------------- | :---------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------ |
| **Linkable URL settings**               | 8 / 21 games                  | 13 games only read `?theme=`; no shareable difficulty, mode, board, or seed state                                                           |
| **Accurate `entry.json` & `README.md`** | 11 / 21 strong                | 1 missing `README.md` (`gravitic-portals`), 2 missing `entry.json`, 5 stub READMEs (21–39L), 1 title mismatch (`Stereo-Tac-Toe`)            |
| **Menubar top-left clearance**          | 0 / 21 aware                  | 7 games have fixed top-left HUDs that directly collide with the collapsed pill; 0 games read `--cognotik-safe-*` or `--cognotik-bar-height` |
| **Site-wide UI consistency**            | 19 / 21 themed                | 2 unthemed (`aol`, `vocal_parkour`); 12 games use `100vh` without `100dvh`                                                                  |
| **No gameplay title emphasis**          | 9 / 21 clean                  | 12 games render a persistent `<h1>` / brand banner inside the active gameplay HUD                                                           |
| **No legacy hub nav links**             | 8 / 21 clean                  | 4 games have visibly duplicated Home links bypassing host CSS; 9 more carry dead hidden `home-link` markup                                  |
| **Site-wide shared settings**           | Theme: 19 / 21, Audio: 0 / 21 | 0 / 9 Tartlet games persist mute/volume; `aol` uses a private key (`gol_audio_prefs_v1`)                                                    |

---

## 2. Standard 1 — Linkable URL Game Settings

Every game with configurable settings (difficulty, mode, board dimensions, ruleset, seed, custom level, camera/view mode, etc.) **must** serialize its active configuration into the page URL so any setup can be bookmarked, reloaded, or shared directly through `<cognotik-game-bar>`'s **Share** button (which copies `window.location.href`).

### Contract

1. **Encoding:**
   - **Preferred (query parameters):** Use `URLSearchParams(window.location.search)` for discrete settings (`?mode=daily&size=8&diff=hard&seed=42`).
   - **Permitted (hash parameters):** Use `URLSearchParams` in `window.location.hash` (`#w=8&h=8&m=30&seed=abc`) when payloads are large (e.g., move histories, encoded custom levels) and must not be sent to servers.
2. **History updates:**
   - Use `history.replaceState(null, '', nextUrl)` for incremental setting changes and live gameplay state (so the browser Back button is not polluted).
   - Use `history.pushState(null, '', nextUrl)` only for major navigable transitions (e.g., launching a new preset or switching primary modes), and listen to `popstate` when `pushState` is used.
3. **Preserve unrelated parameters:** Never overwrite or strip query parameters owned by the site shell or analytics (especially `?theme=`, `?mute=`, `?sound=`). Read the existing `URLSearchParams`, mutate only the game's own keys, and preserve `window.location.hash` (or `window.location.search` if using hash state).
4. **Omit defaults:** Delete a parameter from the URL when its value equals the game's default, keeping default URLs clean.
5. **Validate & clamp:** Treat every URL parameter as untrusted input — clamp numbers to legal ranges, validate enums against an allowlist, and fall back to defaults silently on invalid values.
6. **Helper:** Copy [`.agents/skills/cognotik-game-standards/resources/url-settings.js`](../.agents/skills/cognotik-game-standards/resources/url-settings.js) into `games/<game>/src/` for a zero-dependency declarative implementation.

---

## 3. Standard 2 — Game Names, Accurate Descriptions & Player-Facing `COGNOTIK.md`

Game titles, descriptions, and `COGNOTIK.md` files (referenced via `"readme": "COGNOTIK.md"` in `entry.json`) are **arcade-first and player-facing** (not academic abstracts or developer setup guides). They are rendered directly on the hub browse cards (`index.html`), in the `<cognotik-game-bar>` game switcher drawer, and on generated SEO companion pages (`scripts/generate-seo-pages.cjs`). Developer setup, local build scripts, and fork instructions live in the repository's GitHub-facing `README.md` (see [`dev-experience.md`](../dev-experience.md)).

### Game Naming Rules (`title` in `entry.json`, `COGNOTIK.md` H1, `<title>`)

- **Short, inviting, and plain:** Pick a name that sounds like a game on an arcade shelf — typically 1–3 words, memorable, and easy to say aloud.
- **Drop math/CS qualifiers:** Titles that made sense in a math lab often feel intimidating in an arcade. Rename technical titles to plain game names (e.g., `"Predictive Markov Wordsearch"` → **`"Wordsearch"`**).
- **Consistent everywhere:** `entry.json`'s `title`, the `COGNOTIK.md` top `# <Title>` heading, and `<title>` in `index.html` must agree.

### Zero Assumed Prior Knowledge (`pitch` & `COGNOTIK.md`)

Write for a curious everyday player who has never studied computer science, higher math, audio engineering, or obscure tabletop games.

- **Lead with what the player sees and does:** Describe the tactile experience first ("slide tiles", "dig through stone blocks", "hum to jump"), not the algorithm underneath.
- **Keep `pitch` completely jargon-free:** Never put internal libraries, rendering terms, math jargon, or developer facts in `entry.json`'s `pitch`. Replace technical terms with everyday language:
  - `Markov model` → _"letter patterns that form convincing fake word fragments"_
  - `OKLab color graphs` / `Tartlet synth` → _"colors and music that react live to your play"_
  - `Web Worker AI` / `minimax AI` → _"a sharp computer opponent"_ / _"an unbeatable computer opponent"_
  - `audio-DSP feature extraction` / `classifier` → _"turns your voice into game controls right in your browser"_
  - `autostereogram` → _"Magic Eye–style hidden-3D illusions"_
  - `tessellations` / `3D lattice` → _"tiled boards"_ / _"multi-layer 3D board"_
  - `cellular automaton` → _"living pixel patterns that follow simple rules"_
  - `voxel` → _"3D block"_ (or explain it naturally in context)
  - `no build step, no dependencies` → _"no installs, no accounts — just open and play"_
- **Never assume familiarity with classic or niche games:** Even when referencing well-known games (Minesweeper, Tetris, Checkers, 2048) or niche ones (Hex, Boggle, Lemmings), briefly state the core goal in plain words so a complete newcomer immediately understands.
- **Introduce deeper ideas gently:** If a game grows out of a cool math or design idea, explain it in `## The idea in brief` using everyday analogies _after_ the player already knows how the game feels to play.

### `entry.json` Metadata Contract

Every game under `games/<game>/` must have an `entry.json` sidecar conforming to `scripts/manifest_schema.ts`:

- Required fields: `id`, `title`, `tags` (non-empty array of catalog filter tags such as `"3D & Voxel"`, `"Puzzle & Math"`, `"Arcade & Rhythm"`, `"Strategy"`, `"Educational"`, `"Word"`, `"Creative & Sandbox"` — these directly determine the homepage catalog filters), `category` (`"game"`), `href` (`"index.html"` or external URL), `readme` (`"COGNOTIK.md"`), `icon` (2-character monogram or emoji), `launchLabel` (`"Open <Title>"`), and `pitch`.
- Optional catalog display fields:
  - `screenshots`: Array of relative image paths (or `{ "src", "caption"?, "episode"? }` objects) specifying the curated screenshots to showcase in the main catalog. When omitted, `build-media-index.cjs` falls back to autodiscovering screenshots from `demo/series/` and `screenshots/`.
  - `display`: Relative path to an ES module JS script (e.g. `"catalog-display.js"`) exporting `createCatalogDisplay(ctx)` that renders a custom 3D background decoration in the main arcade catalog when the game is focused.
- **`pitch` style:** 1–2 crisp, plain-English sentences (60–240 characters), plain text (avoid inline HTML unless linking a sister subdomain), zero jargon, accurately describing what the player actually does and what makes the game fun. No filler ("This is a fun game where..."), no stale features.

### `COGNOTIK.md` Structure, Tone & GitHub Community Invitation

Reference exemplars: [`games/mineminer/COGNOTIK.md`](../games/mineminer/COGNOTIK.md), [`games/bridges/COGNOTIK.md`](../games/bridges/COGNOTIK.md).

- **Tone:** Warm, curious, inviting, and plain-spoken. Write as if introducing a friend to a favorite table game — never assume background knowledge and never turn `COGNOTIK.md` into a developer build guide (developer setup and fork guides live in `README.md` per [`dev-experience.md`](../dev-experience.md)).
- **Length:** Target **60–180 lines**.
- **Heading consistency:** The top `# <Title>` heading **must match** `entry.json`'s `title` (plain text, no image tags or emoji prefixes in the H1).
- **Required sections (in order):**
  1. `# <Game Title>` followed by a single bold one-line hook (`**...**`).
  2. `## What is this?` — 1–3 short, jargon-free paragraphs explaining what you see, what you do, and how a round plays, assuming zero prior knowledge.
  3. `## The idea in brief` _(or `## A little background`)_ — the cool twist behind the game, explained in everyday language.
  4. `## Why it's interesting` — 3–5 bullet points (`- **Bold lead-in.** Explanation.`) highlighting genuine gameplay hooks.
  5. `## Who might enjoy this` — 3–4 bullet points describing the kinds of players who will click with it.
  6. `## Playing a game` _(or `## Controls`)_ — clear controls, modes, and a brief note that settings live in the URL so any setup can be shared.
  7. `## Have an idea? Make it real on GitHub` _(or `## Feedback & Ideas on GitHub`)_ — a warm closing invitation linking directly to the game's GitHub repository (`https://github.com/...`), welcoming players to report bugs, share feedback, pitch new twists or modes, or fork the code and build their own version. Make it clear that non-coders with ideas are just as welcome as contributors opening pull requests.

---

## 4. Standard 3 — Shared Menubar Compatibility & Exact Top-Left Clearance

Every local game under `games/` receives `<script src="/js/game-bar.js" defer></script>` via `npm run game-bar:apply` (`scripts/apply-game-bar.ts`).

### Measured `<cognotik-game-bar>` Geometry

From [`css/game-bar.css`](../css/game-bar.css) and [`css/game-bar-host.css`](../css/game-bar-host.css):

| Bar State                 | `html[data-cognotik-bar]` | Chrome Footprint                                                                                                                                                                                                           | Required Clearance                                                                                                                                          |
| :------------------------ | :------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Collapsed (default)**   | `'collapsed'`             | Floating pill `.cg-pill` at `top: 8px; left: 8px` (+ `env(safe-area-inset-*)`), `padding: 5px 10px`, `border: 1px`, `13px` bold label `"⚄ Games"` → **`~88–96px` wide × `30px` tall** (occupies `x: 8..104px, y: 8..38px`) | **`112px` left** (with `8px` breathing room) **OR** **`48px` top** (`38px + 10px` gap)                                                                      |
| **Expanded**              | `'expanded'`              | Full-width top header `.cg-bar`, height **`38px`** (+ `env(safe-area-inset-top)`)                                                                                                                                          | **`38px` top** across full width (`css/game-bar-host.css` adds `padding-top` to `body`, but `position: fixed` / `absolute` elements ignore `body` padding!) |
| **Hidden** (pointer lock) | `'hidden'`                | None (`0px`)                                                                                                                                                                                                               | `0px`                                                                                                                                                       |
| **Standalone** (no bar)   | _(attribute absent)_      | None (`0px`)                                                                                                                                                                                                               | `0px`                                                                                                                                                       |

### Host CSS Custom Properties (Standalone-Safe)

`css/game-bar-host.css` + `js/game-bar.js` (which measures the live rendered pill via `getBoundingClientRect()`) expose four CSS custom properties on `<html>`:

```css
/* Available whenever <cognotik-game-bar> is mounted; gracefully fall back to 0px standalone */
--cognotik-bar-height  /* 38px when expanded, 0px when collapsed/hidden */
--cognotik-pill-width  /* measured pill width (default 96px) */
--cognotik-pill-height /* measured pill height (default 30px) */
--cognotik-safe-top    /* ~46px when collapsed, 38px when expanded, 0px hidden */
--cognotik-safe-left   /* ~112px when collapsed, 0px when expanded/hidden */
```

### Layout Rules for Games

1. **Flow-based topbars (`<header class="topbar">`):** Reserve horizontal space on the left when collapsed:

   ```css
   .topbar {
     padding-left: max(12px, var(--cognotik-safe-left, 0px));
   }
   ```

   When the bar is collapsed, topbar items start cleanly to the right of the `"⚄ Games"` pill (`112px`). When the user expands the bar, `body` shifts down by `38px` and `--cognotik-safe-left` drops back to `0px`, reclaiming the full row!

2. **Fixed / absolute top-left HUDs (`#hud`, `.hud-tl`, `#side-panel`):** Never hardcode `top: 8px; left: 8px;` without clearance variables. Choose either:
   - **Shift right of the pill (preferred for compact horizontal HUDs):**

     ```css
     .hud-tl {
       top: calc(var(--cognotik-bar-height, 0px) + 12px + env(safe-area-inset-top, 0px));
       left: max(12px, var(--cognotik-safe-left, 0px));
     }
     ```

   - **Drop below the pill (preferred for tall side panels or stacked HUDs):**

     ```css
     .side-panel {
       top: max(12px, var(--cognotik-safe-top, 0px));
       left: calc(12px + env(safe-area-inset-left, 0px));
     }
     ```

3. **Full-viewport containers:** Account for `--cognotik-bar-height` so expanding the bar never clips the bottom `38px` of a game board:

   ```css
   .app-shell {
     height: calc(100vh - var(--cognotik-bar-height, 0px));
     height: calc(100dvh - var(--cognotik-bar-height, 0px));
   }
   ```

4. **Never set `z-index` above `2147483000`** (`<cognotik-game-bar>`'s host z-index).

---

## 5. Standard 4 — Site-Wide UI Consistency

Every game should feel like a cohesive citizen of Cognotik Games while keeping its own mechanical personality and remaining 100% standalone-hostable (git submodule hygiene: zero hard runtime imports from `/js/` or `/css/`):

1. **Theming:** Implement all **8 Canonical Core** themes and **14 Core UI Tokens** (`--color-canvas`, `--color-surface-1`, `--color-surface-2`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-brand`, `--color-brand-hover`, `--color-accent`, `--color-on-accent`, `--color-link`, `--color-success`, `--color-warning`, `--color-danger`) with matching `color-scheme: dark | light` and zero-FOUC boot. See [`cognotik-theme-alignment`](../.agents/skills/cognotik-theme-alignment/SKILL.md).
2. **Dynamic viewport units:** Always pair `100vh` with `100dvh` (`height: 100vh; height: 100dvh;`) so mobile browser address bars never clip controls or canvases.
3. **Safe-area insets:** Use `env(safe-area-inset-*)` on edge-pinned controls for notched phones and standalone PWA mode.
4. **Accessibility & motion:**
   - Visible `:focus-visible` outlines using `var(--color-brand)`.
   - Respect `@media (prefers-reduced-motion: reduce)` for non-essential UI animations.
   - Maintain WCAG AA contrast (guaranteed when using solved ThemeCAD tokens).
5. **Standalone safety:** Every game directory is a standalone git submodule. Never require `/js/*` or `/css/*` at runtime — always use CSS variable fallbacks (`var(--cognotik-safe-left, 0px)`) and local copyable sync helpers (`themeSync.js`, `audioSync.js`, `urlSettings.js`).

---

## 6. Standard 5 — No Game Name Emphasis Inside the Main Gameplay Screen

The `<cognotik-game-bar>` and browser `<title>` already identify the current game. Repeating a large game title or logo banner inside the active gameplay screen wastes viewport space (especially on mobile and split-screen) and creates visual clutter next to the `"⚄ Games"` pill.

### Rules

- **Do NOT** render a persistent `<h1>`, logo lockup, or brand title banner in the active gameplay HUD or topbar.
- **DO** keep the game title in:
  - `<title>` in `index.html`
  - An optional **title / start overlay** that hides completely once gameplay starts (as in `squirrely` and `tomb-crawler`)
  - An optional **Help / About modal** (dismissed during play)
- If a game has a topbar during gameplay, use that horizontal space exclusively for **live gameplay telemetry** (score, timer, level, moves) and **compact utility controls** (restart, settings, audio, help).

---

## 7. Standard 6 — No Duplicate / Legacy Site Navigation Links

Site-level navigation (returning to `/` "All Games", switching games via `Alt+G`, launching a random game, sharing, fullscreen, PWA install) is owned exclusively by `<cognotik-game-bar>`.

### Rules

- **Remove** all legacy navigation links from game HTML and CSS:
  - `a#home-link`, `a.home-link`, `a[href="/"]`, `a[href="../"]`, `a[href="../../index.html"]`
  - Any "🏠 Home", "← Home", "All Games", or "Back to Cognotik" button/menu item (including inside dropdown menus like `gm-home`)
- **Keep** in-game navigation strictly scoped to the game itself (e.g., "Main Menu", "Level Select", "Restart").
- **Exception:** External documentation links (e.g., Tartlet or ThemeCAD attribution inside a dedicated Help/About dialog) are permitted if clearly secondary and non-navigational.

---

## 8. Standard 7 — Site-Wide Shared Settings Integration (Audio + Theme + Difficulty)

Users expect their **theme**, **audio**, and **difficulty** choices to follow them seamlessly across the hub and every game.

### Storage & Event Contract

| Setting        | `localStorage` Key    | Schema                                                                                                               | Custom Event (on `document`)                                                                                  |
| :------------- | :-------------------- | :------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------ |
| **Theme**      | `cognotik:theme`      | `'auto'` \| canonical theme ID (e.g. `'mainMenu'`, `'questLog'`)                                                     | `cognotik:themechange` (`{ detail: { choice, theme, scheme, source } }`)                                      |
| **Audio**      | `cognotik:audio`      | JSON: `{ muted: boolean, musicMuted: boolean, sfxMuted: boolean, volume: number }` (`volume` in `0..1`, default `1`) | `cognotik:audiochange` (`{ detail: { muted, musicMuted, sfxMuted, volume, source } }`)                        |
| **Difficulty** | `cognotik:difficulty` | Canonical ID: `'grade-3'`..`'grade-10'` (Normal, default), `'hard'`, `'very-hard'`, `'insane'`                       | `cognotik:difficultychange` (`{ detail: { id, label, shortLabel, rank, index, grade, tier, norm, source } }`) |
| **Unified**    | _(all)_               | —                                                                                                                    | `cognotik:settingschange` (`{ detail: { section: 'theme' \| 'audio' \| 'difficulty', value, source } }`)      |

### Difficulty Preferences Rules (especially for educational & puzzle games)

1. **Canonical 11-level scale:** Align difficulty with US Grades 3–10 (`grade-3`..`grade-10`, where `grade-10` is Normal/default), continuing to `hard`, `very-hard`, and `insane`. See [Site-Wide Difficulty Standardization](./difficulty-standard.md).
2. **Read on boot & honor URL share links:** Read `cognotik:difficulty` (with `?difficulty=` / `?diff=` URL override for classroom/shared links) before generating the initial puzzle or level.
3. **Bidirectional live sync:** Listen to `cognotik:difficultychange` and `window` `storage` (`cognotik:difficulty`) so changes in `<cognotik-game-bar>` or the hub sync immediately; when changed inside the game, persist to `cognotik:difficulty` and dispatch `cognotik:difficultychange` (`source: 'game'`).
4. **Helper & calibration skill:** Copy [`.agents/skills/cognotik-game-difficulty-calibration/resources/difficulty-sync.js`](../.agents/skills/cognotik-game-difficulty-calibration/resources/difficulty-sync.js) into `games/<game>/src/difficultySync.js` and follow [`.agents/skills/cognotik-game-difficulty-calibration/SKILL.md`](../.agents/skills/cognotik-game-difficulty-calibration/SKILL.md).

### Audio Preferences Rules (for every game with sound)

1. **Respect `muted` before first sound:** On boot (and on first user-gesture audio unlock), read `cognotik:audio`. If `muted === true` (or `?mute=1` / `?sound=0` is in the URL), **do not** start soundtrack playback or emit SFX until the user explicitly unmutes.
2. **Bidirectional live sync:**
   - When the user toggles the **Sound/Muted** button in `<cognotik-game-bar>` (or on another tab), the game listens to `cognotik:audiochange` and `window` `storage` (`cognotik:audio`) and mutes/unmutes immediately without reload.
   - When the user toggles the game's own mute button (or music/SFX/volume control), the game persists to `cognotik:audio` and dispatches `cognotik:audiochange` (`source: 'game'`) so `<cognotik-game-bar>` updates immediately.
3. **Granular controls:** Games with separate music and SFX (e.g., Tartlet games) honor `muted || musicMuted` for music, `muted || sfxMuted` for SFX, and scale gain by `volume`.
4. **Legacy migration:** If a game previously stored audio state under a private key (e.g., `gol_audio_prefs_v1`), migrate it once into `cognotik:audio` when `cognotik:audio` is unset, then remove the legacy key.
5. **Cross-origin handoff:** Outbound `*.cognotik.com` links automatically append `?theme=<active>` and `&mute=1` (when muted) via `js/site-settings.js` / `js/game-bar.js`.
6. **Helper:** Copy [`.agents/skills/cognotik-game-standards/resources/audio-sync.js`](../.agents/skills/cognotik-game-standards/resources/audio-sync.js) into `games/<game>/src/audio/audioSync.js` for a zero-dependency, standalone-safe implementation.
