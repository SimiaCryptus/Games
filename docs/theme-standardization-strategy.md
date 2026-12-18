# Site-Wide Theme Standardization Strategy

**Status:** Proposed Architecture & Rollout Plan  
**Scope:** Cognotik Games hub (`index.html`), companion pages (`companion/`), PWA shell (`offline.html`, `sw.js`), shared game navigation bar (`<cognotik-game-bar>`), and all hosted games (`games/*`).

---

## 1. Executive Summary

Cognotik Games currently suffers from a three-way theming split:

1. **The main site** uses a 13-theme Point-CAD/OKLCH palette (`css/themes.css`, `js/themes.js`) persisted under `localStorage['cognotik:theme']` with 16 semantic CSS tokens.
1. **Themed games** (11 of 20 under `games/`) each define their own ThemeCAD or custom palettes with incompatible theme IDs, isolated `localStorage` keys, and divergent CSS token names. Another 9 games have no theme system at all.
1. **The shared game bar** (`<cognotik-game-bar>` in `js/game-bar.js` / `css/game-bar.css`) renders inside Shadow DOM, loads `/css/themes.css` independently, reads only `cognotik:theme`, exposes no theme switcher, and clobbers host `--color-*` tokens — leaving it visually misaligned with both the active game and (in light themes or offline states) the site itself.

This document defines a **protocol-first, standalone-safe standardization strategy** that aligns the hub, every game, and the shared navigation bar into a single seamless visual experience without breaking standalone hosting of individual game submodules.

---

## 2. Current State Audit

### 2.1 Site Shell & Companion Pages

| Component                                                   | Theme Mechanism                                                                                                                                                                                     | Storage Key      | Issues                                                                                                                                                                                  |
| :---------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html` + `css/themes.css` + `js/themes.js`            | 13 OKLCH themes (`mainMenu`, `newGame`, `saveRoom`, `voidRunner`, `hardcoreMode`, `questLog`, `finalBoss`, `hydroZone`, `synthwave`, `jungleBiome`, `rainbowRoad`, `lavaLevel`, `powerUp`) + `auto` | `cognotik:theme` | Source of truth is buried inside `css/theme_design.html`; `VALID_THEMES` duplicated in `js/themes.js` and `js/game-bar.js`; `color-scheme: light` lives only in `css/theme-bridge.css`. |
| `companion/*/index.html` (`scripts/generate-seo-pages.cjs`) | Inline boot script reading `cognotik:theme` + `css/themes.css`                                                                                                                                      | `cognotik:theme` | Aligned with site, but disconnected from the target games they launch.                                                                                                                  |
| `offline.html`                                              | Hardcoded `#0a0a14` dark CSS literals                                                                                                                                                               | None             | Ignores `cognotik:theme` and `prefers-color-scheme`.                                                                                                                                    |
| `manifest-editor.html`                                      | Un-themed tool stylesheet (`scripts/manifest_editor.css`)                                                                                                                                           | None             | Ignores site theme.                                                                                                                                                                     |
| `sw.js`                                                     | Precaches `/css/themes.css` & `/css/game-bar.css`                                                                                                                                                   | —                | Does not precache `/css/theme-bridge.css`, `/css/theme-picker.css`, or `/js/themes.js`.                                                                                                 |

### 2.2 Shared Navigation Bar (`<cognotik-game-bar>`)

Root causes of the bar's visual misalignment:

1. **Isolated from the active game:** `js/game-bar.js` reads only `localStorage['cognotik:theme']`. Changing a game's theme (stored in `chromatic-theme`, `wordsearch-theme`, etc.) leaves the bar frozen on the site theme (usually dark `mainMenu`) even when the game is in a light theme (`terracotta`, `matcha`, `sakura`, `ochrePaper`).
1. **Shadow DOM token clobbering:** `_render()` injects `<link rel="stylesheet" href="/css/themes.css">` inside the Shadow DOM and sets `data-theme="<siteTheme>"` on `.cg-root`. This overrides any `--color-*` custom properties that would otherwise inherit from the host game's `<html>` element (including Tier 2 reactive color graphs like `chromatic-breakout`).
1. **Broken light-mode chrome:** `css/themes.css` does not declare `color-scheme: light` on light themes (that rule lives in `css/theme-bridge.css`, which the bar does not load). Shadows and drawer backdrops in `css/game-bar.css` also use dark-only `rgba(0, 0, 0, 0.48)` / `rgba(0, 0, 0, 0.52)` literals.
1. **Token schema mismatch:** `css/game-bar.css` expects site-specific names (`--color-accent-2`, `--color-brand-hover`, `--color-on-accent`), whereas ThemeCAD games emit `--color-accent` and often omit `--color-brand-hover` and `--color-on-accent`.
1. **No theme control in the bar:** Users cannot change the theme from `<cognotik-game-bar>`, and switching themes inside a game never notifies the bar or updates `cognotik:theme`.
1. **Async FOUC and dark fallbacks:** Because `/css/themes.css` loads asynchronously inside Shadow DOM, `.cg-root` flashes hardcoded dark hex fallbacks (`#131622`, `#1c2033`, `#eef1fa`) before load or when offline.

### 2.3 Games Inventory (`games/`)

| Group                               | Games                                                                                                                             | Current State                                                                                                                                                                                                                                                            |
| :---------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ThemeCAD (Standard Starter)** (6) | `chromatic-breakout`, `chromatic-dash`, `chromatic-tetris`, `number-crush`, `tic-tac-mole`, `wordsearch`                          | 7–9 themes (`synthwave`, `blueprint`, `forest`, `rosewood`, `amberCrt`, `solstice`, `terracotta`, `matcha`, `highContrast`); each uses a private `localStorage` key (`chromatic-theme`, `wordsearch-theme`, etc.); uses `--color-accent` instead of `--color-accent-2`.  |
| **ThemeCAD (Custom Schema)** (4)    | `0x800`, `3d-checkers`, `bridges`, `mineminer`                                                                                    | Custom theme IDs (`slate`, `paper`, `sakura`, `marble`, `ivory`, `emeraldCavern`, `ochrePaper`, etc.); `0x800` and `bridges` lack `localStorage` persistence; `3d-checkers`, `bridges`, and `0x800` omit standard `--color-surface-*` / `--color-text` names on `:root`. |
| **Custom CSS Themes** (1)           | `troggle`                                                                                                                         | `css/themes.css` + `css/themes.js` with 5 themes (`dark`, `light`, `midnight`, `synthwave`, `forest`), `demo-site-theme` key.                                                                                                                                            |
| **Unthemed Local Games** (7)        | `arithmatic-dynamics`, `gravitic-portals`, `labrek-space-mining`, `marching-orders`, `squirrely`, `stereo-arcade`, `tomb-crawler` | No `tokens.css`, no `data-theme`, hardcoded colors.                                                                                                                                                                                                                      |
| **External Subdomain Games** (2)    | `aol` (`https://aol.cognotik.com`), `vocal_parkour` (`https://vp.cognotik.com`)                                                   | Hosted on separate origins; cannot share `localStorage` directly with `games.cognotik.com`.                                                                                                                                                                              |

> **Key Finding:** Only **1 theme ID** (`synthwave`) shares a name between the site and the games — and even `synthwave` has different OKLCH values between `css/themes.css` (`oklch(12% 0.045 310)`) and `games/chromatic-breakout/tokens.css` (`oklch(27% 0.13 305)`). **Zero games** read or write `cognotik:theme`.

---

## 3. Architectural Principles

1. **One User Choice, Everywhere:** Picking a theme on the hub, in the shared game bar, or inside any game immediately updates the active surface and persists across navigation between the hub and all games.
1. **Standalone Portability First:** Most entries in `games/` are independent git submodules (`.gitmodules`) that must still run cleanly when hosted standalone or opened offline without `/css/themes.css` or `/js/game-bar.js`. Alignment is achieved through a **shared contract** (canonical IDs, CSS token names, storage key, and DOM events), not a hard runtime coupling.
1. **Never Flip Polarity Unexpectedly:** If a game does not implement a specific extended theme, it must resolve via an explicit alias table and then fall back to the **same polarity** (`dark` or `light`), never blasting a light-theme user with a dark flash or vice versa.
1. **Games Keep Their Creative Identity:** Every game implements the **Canonical Core** themes so navigation is seamless, while remaining free to add **Game Signature** themes (e.g., `marble` in `3d-checkers`) and **Tier 2 reactive color graphs** (e.g., `chromatic-breakout`).
1. **Single Source of Truth per Layer:** No hand-maintained theme ID lists duplicated across JS files. ThemeCAD `.themecad.js` files generate both CSS tokens and JS manifests.

---

## 4. Target Architecture (5 Pillars)

### Pillar 1: Canonical Theme Taxonomy & Alias Resolution

Standardize on the Cognotik Games canonical theme IDs so existing `cognotik:theme` preferences remain valid while absorbing the ThemeCAD game starter families.

#### Tier A — Canonical Core (8 Themes — Required in Site & Every Standardized Game)

Every standardized game **must** ship solved palettes for these 8 canonical IDs (plus `'auto'` resolution):

| Canonical ID   | Label         | Polarity | Visual Identity                                    | Legacy Game Equivalent(s)             |
| :------------- | :------------ | :------- | :------------------------------------------------- | :------------------------------------ |
| `mainMenu`     | Main Menu     | `dark`   | Deep indigo-slate & electric blue (default dark)   | `dark`, `slate`, `midnight`, `cosmic` |
| `newGame`      | New Game      | `light`  | Crisp daylight paper & cobalt blue (default light) | `light`, `paper`, `ivory`, `classic`  |
| `hardcoreMode` | Hardcore Mode | `dark`   | High-contrast obsidian & vivid gold (WCAG AAA)     | `highContrast`, `contrast`            |
| `synthwave`    | Synthwave     | `dark`   | Deep violet & neon magenta/cyan                    | `synthwave`, `neon`, `vaporwave`      |
| `hydroZone`    | Hydro Zone    | `dark`   | Abyssal ocean blue & cyan/amber                    | `blueprint`, `aegean`, `nile`         |
| `jungleBiome`  | Jungle Biome  | `dark`   | Deep emerald canopy & leaf green                   | `forest`, `emeraldCavern`, `amazonia` |
| `questLog`     | Quest Log     | `light`  | Warm parchment/terracotta & ink blue               | `terracotta`, `ochrePaper`            |
| `powerUp`      | Power Up      | `light`  | Fresh mint/matcha & raspberry                      | `matcha`, `solarpunk`                 |

#### Tier B — Extended Site Themes (5 Themes — Site Hub + Optional in Games)

`saveRoom` (dark teal), `voidRunner` (OLED near-black), `finalBoss` (dark royal plum), `lavaLevel` (dark molten plum/tangerine — maps `amberCrt`, `rosewood`, `crimsonForge`, `solstice`), `rainbowRoad` (light lavender-pink — maps `sakura`).

#### Tier C — Game Signature Themes (Optional per Game)

Games may define additional domain-specific themes (e.g., `marble`, `glass`, `amberCrt`, `rosewood`, `sakura`). When a user selects a Tier C theme:

- The game applies it locally and sets `data-theme` + `data-theme-scheme` on `<html>`.
- `<cognotik-game-bar>` automatically matches it via **Host-First Token Inheritance** (Pillar 4).
- The game records its optional per-game override (`cognotik:theme:game:<gameId>`) without corrupting the user's site-wide `cognotik:theme` preference (or updates `cognotik:theme` whenever a Tier A/B canonical theme is selected).

#### Deterministic Resolution Order

When any page or game boots with `choice = localStorage.getItem('cognotik:theme') || 'auto'`:

1. **Resolve `'auto'`:** `prefers-color-scheme: light` → `newGame`; otherwise → `mainMenu`.
1. **Exact match:** If the game defines `resolvedId`, use it.
1. **Alias lookup:** Map legacy or extended IDs to a supported canonical ID (e.g., `lavaLevel` → `finalBoss` → `mainMenu`; `rainbowRoad` → `questLog` → `newGame`; `blueprint` → `hydroZone`; `forest` → `jungleBiome`).
1. **Same-polarity fallback:** If still unmatched, fall back to the game's default theme of the **same polarity** (`newGame` for light, `mainMenu` for dark).

---

### Pillar 2: Unified Core CSS Token Contract

Every themed surface — `css/themes.css` on the site and `tokens.css` in every game — **must** export the following **14 Core UI Tokens** on `:root` and every `[data-theme="<id>"]` block, plus `color-scheme`:

| Token                 | Role                                                                    | Contrast Floor                                  |
| :-------------------- | :---------------------------------------------------------------------- | :---------------------------------------------- |
| `--color-canvas`      | Page / arena background                                                 | Base                                            |
| `--color-surface-1`   | Elevated panel / nav bar background                                     | `ΔL` stepped from `canvas`                      |
| `--color-surface-2`   | Secondary panel / input / card background                               | `ΔL` stepped from `surface-1`                   |
| `--color-text`        | Primary body text                                                       | `>= 7:1` vs `canvas`, `>= 4.5:1` vs `surface-2` |
| `--color-text-muted`  | Secondary labels / hints                                                | `>= 4.5:1` vs `canvas`                          |
| `--color-border`      | Panel & control borders                                                 | `>= 3:1` vs `canvas`                            |
| `--color-brand`       | Primary brand / active interactive accent                               | `>= 4.5:1` vs `canvas`                          |
| `--color-brand-hover` | Hover state of brand                                                    | Derived from `brand`                            |
| `--color-accent`      | Secondary accent (site aliases `--color-accent-2: var(--color-accent)`) | `>= 4.5:1` vs `canvas`                          |
| `--color-on-accent`   | Text/icon color rendered on top of `brand`/`accent` fills               | `>= 4.5:1` vs `brand`                           |
| `--color-link`        | Hyperlink foreground                                                    | `>= 4.5:1` vs `canvas`                          |
| `--color-success`     | Positive status / confirmation                                          | `>= 4.5:1` vs `canvas`                          |
| `--color-warning`     | Caution / offline indicator                                             | `>= 4.5:1` vs `canvas`                          |
| `--color-danger`      | Destructive / hazard / error cue                                        | `>= 4.5:1` vs `canvas`                          |
| `color-scheme`        | Native scrollbars, form controls, selection (`dark` or `light`)         | Must match theme polarity                       |

**Domain tokens** (e.g., `--color-paddle`, `--color-brick-1..6`, `--color-tile-0..5`, `--color-scene-*`) are freely layered on top of this 14-token core.

---

### Pillar 3: Unified Persistence, Zero-FOUC Boot & Event Bus

#### Storage Keys

| Key                            | Value                                                                            | Owner                                          |
| :----------------------------- | :------------------------------------------------------------------------------- | :--------------------------------------------- |
| `cognotik:theme`               | `'auto'` or Canonical Theme ID (`mainMenu`, `synthwave`, …)                      | Site hub, `<cognotik-game-bar>`, and all games |
| `cognotik:theme:game:<gameId>` | Optional Tier C game-only theme ID (cleared when user picks any canonical theme) | Individual game (optional)                     |

#### Legacy Key Migration

When migrating a game off a legacy key (e.g. `chromatic-theme`, `wordsearch-theme`, `number-crush-theme`):

- If `cognotik:theme` is already set, **it wins** (respecting the user's site-wide choice).
- If `cognotik:theme` is unset and the legacy key has a value, map it through the alias table into `cognotik:theme` (or `cognotik:theme:game:<gameId>` if Tier C) and remove the legacy key.

#### DOM Attributes on `document.documentElement`

Every page and game sets:

- `data-theme="<resolvedThemeId>"`
- `data-theme-choice="<storedChoice>"` (`'auto'` or theme ID)
- `data-theme-scheme="dark" | "light"`

#### Cross-Component Event Contract

All theme changes dispatch a `CustomEvent` on `document`:

```js
document.dispatchEvent(
  new CustomEvent('cognotik:themechange', {
    detail: { choice, theme, scheme, source }, // source: 'site' | 'bar' | 'game' | 'storage'
  })
);
```

For backwards compatibility with existing site scripts, `js/themes.js` also continues dispatching `themechange` with `{ choice, theme }`. All listeners also subscribe to `window.addEventListener('storage', ...)` on `cognotik:theme` so open tabs stay synchronized.

#### Zero-FOUC Inline Boot Snippet

Every HTML entry point (`index.html`, `offline.html`, `companion/*/index.html`, and `games/*/index.html`) includes a tiny synchronous `<script>` in `<head>` **before** stylesheets (compatible with CSP via hash or external tiny `theme-boot.js` for strict `script-src 'self'` games):

- Reads `cognotik:theme` (and optional `cognotik:theme:game:<gameId>`).
- Resolves `'auto'` via `matchMedia('(prefers-color-scheme: dark)')`.
- Sets `data-theme` and `data-theme-scheme` on `<html>` before first paint.

---

### Pillar 4: Theme-Aligned `<cognotik-game-bar>`

Refactoring `js/game-bar.js` and `css/game-bar.css` eliminates the jarring bar mismatch for **both** themed and unthemed games:

1. **Host-First Token Inheritance (No More Clobbering):**
   - CSS custom properties (`--color-*`) inherit across Shadow DOM boundaries automatically.
   - On mount and whenever `<html>` changes, `<cognotik-game-bar>` checks whether the host document provides `--color-canvas` (via `getComputedStyle(document.documentElement).getPropertyValue('--color-canvas').trim()`).
   - **Host is themed (has `--color-canvas`):** Do **not** set `data-theme` on `.cg-root` inside Shadow DOM. Let `.cg-root` inherit the host game's live `--color-*` tokens directly — including Tier 2 reactive color graphs (`chromatic-breakout`)!
   - **Host is unthemed (no `--color-canvas`):** Apply `data-theme="<resolvedSiteTheme>"` on `.cg-root` so `/css/themes.css` styles the bar with the user's chosen site theme.
1. **Token Compatibility Adapter in `css/game-bar.css`:**
   - Map `.cg-root` internal variables with safe fallback chains covering both site and game token names:
     - `--cg-accent: var(--color-accent, var(--color-accent-2, #b78aff));`
     - `--cg-brand-hover: var(--color-brand-hover, color-mix(in oklab, var(--cg-brand) 85%, var(--cg-text)));`
     - `--cg-on-accent: var(--color-on-accent, var(--color-canvas, #0a0a14));`
1. **Polarity-Aware Light/Dark Chrome:**
   - Mirror `data-theme-scheme="light" | "dark"` onto `.cg-root` so `color-scheme` updates native inputs and scrollbars.
   - Replace hardcoded dark drop shadows and drawer scrims with polarity-aware `color-mix()` values (so light themes get soft neutral scrims instead of harsh black overlays).
1. **Live Observation & Sync:**
   - Attach a `MutationObserver` on `document.documentElement` watching `data-theme`, `data-theme-scheme`, and `style` (debounced via `requestAnimationFrame`), and listen to `cognotik:themechange` and `storage`.
1. **Integrated Theme Switcher in `<cognotik-game-bar>`:**
   - Add a compact theme button (swatch dot + popover) to the right-hand controls of `.cg-bar` (and inside the drawer footer on narrow viewports).
   - Lists `'Auto'` + the Canonical Themes (sourced from a shared `/js/theme-registry.js` module, eliminating the duplicated `VALID_THEMES` list).
   - Selecting a theme writes `cognotik:theme`, clears any Tier C override for the current game, updates `<html>`, and dispatches `cognotik:themechange` (`source: 'bar'`) so the host game updates live without a reload.

---

### Pillar 5: External Subdomain Games (`aol`, `vocal_parkour`)

Because `https://aol.cognotik.com` and `https://vp.cognotik.com` are cross-origin, they cannot read `games.cognotik.com`'s `localStorage`.

- **Outbound handoff:** `js/home-browse.js` and `js/game-bar.js` append `?theme=<resolvedTheme>` to outbound `*.cognotik.com` game links at click time.
- **Inbound adoption:** External games read `new URLSearchParams(location.search).get('theme')` on boot, apply it via the canonical alias/fallback resolver, and persist it locally.

---

## 5. Phased Rollout Plan

| Phase                                           | Target                                                                                                                                                                                               | Key Deliverables                                                                                                                                                                                                                                                                  |
| :---------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Phase 0: Site Foundation**                    | Repo root (`theme.themecad.js`, `css/themes.css`, `js/theme-registry.js`, `js/themes.js`, `css/theme-bridge.css`, `offline.html`, `manifest-editor.html`, `sw.js`, `scripts/generate-seo-pages.cjs`) | Extract `css/theme_design.html` into a CLI-solvable `theme.themecad.js`; add `--color-accent` & `--color-danger` & `color-scheme` to `css/themes.css`; create shared `js/theme-registry.js`; theme `offline.html` & `manifest-editor.html`; precache all theme assets in `sw.js`. |
| **Phase 1: Shared Game Bar**                    | `js/game-bar.js`, `css/game-bar.css`                                                                                                                                                                 | Implement host-first token inheritance, polarity-aware light chrome, `MutationObserver` + `cognotik:themechange` sync, and the integrated theme picker.                                                                                                                           |
| **Phase 2: Align Existing ThemeCAD Games (11)** | `chromatic-breakout`, `chromatic-dash`, `chromatic-tetris`, `number-crush`, `tic-tac-mole`, `wordsearch`, `0x800`, `3d-checkers`, `bridges`, `mineminer`, `troggle`                                  | Add the 8 Canonical Core themes & 14 core tokens to each game's `theme.themecad.js`; wire `cognotik:theme` + `cognotik:themechange` + legacy key migration; verify zero-FOUC boot.                                                                                                |
| **Phase 3: Theme Unthemed Local Games (7)**     | `arithmatic-dynamics`, `gravitic-portals`, `labrek-space-mining`, `marching-orders`, `squirrely`, `stereo-arcade`, `tomb-crawler`                                                                    | Onboard each game with `cognotik-game-themecad-game-themes` + `cognotik-theme-alignment` skill.                                                                                                                                                                                                 |
| **Phase 4: External Subdomains (2)**            | `aol`, `vocal_parkour` + outbound link builder in `js/home-browse.js` & `js/game-bar.js`                                                                                                             | Pass `?theme=<id>` on cross-origin launches and read it on boot.                                                                                                                                                                                                                  |
| **Phase 5: Automated CI Guardrails**            | `scripts/check-theme-alignment.mjs` + `package.json`                                                                                                                                                 | Automated check verifying all 14 core tokens, Canonical Core IDs, `cognotik:theme` usage, and `unmetCount === 0` across games.                                                                                                                                                    |

---

## 6. Verification Criteria

A component or game is considered **theme-aligned** when all of the following hold:

1. **Palette & Contrast:** `npm run solve:theme` (if ThemeCAD) exits `0` with `unmetCount === 0`, and all 8 Canonical Core themes + 14 Core UI Tokens + `color-scheme` are emitted.
1. **Seamless Hub ↔ Game Navigation:** Switching to any Canonical Core theme (dark, light, or high-contrast) on `/` and navigating to the game renders the game in that exact theme with **no flash of the wrong polarity**.
1. **Bar Alignment:** `<cognotik-game-bar>` visually matches the game in every theme (including light themes, Tier C signature themes, and Tier 2 reactive color graphs), and changing the theme from the bar updates the game immediately.
1. **Bidirectional Persistence:** Changing the theme inside the game (for any Canonical Core theme) updates `cognotik:theme`, updates `<cognotik-game-bar>` immediately, and persists when returning to `/` or navigating to another game.
1. **Standalone Safety:** Opening the game directly without `/js/game-bar.js` or `/css/themes.css` produces zero console errors and retains full theme switching.

---

## 7. Applying This Strategy

Use the workspace skill [`.agents/skills/cognotik-theme-alignment/SKILL.md`](../.agents/skills/cognotik-theme-alignment/SKILL.md) to apply this strategy step by step to the site shell, `<cognotik-game-bar>`, or any individual game.
