---
name: cognotik-theme-alignment
description: >-
  Use this skill when aligning a Cognotik Games component or game (site shell,
  shared <cognotik-game-bar>, existing ThemeCAD game, unthemed game, or external
  subdomain game) with the site-wide theme standardization strategy. Covers
  canonical theme IDs, the 14-token CSS contract, cognotik:theme persistence,
  cognotik:themechange event sync, host-first game-bar inheritance, legacy key
  migration, zero-FOUC boot, and end-to-end verification.
---

# Cognotik Site-Wide Theme Alignment

Apply the [Site-Wide Theme Standardization Strategy](../../../docs/theme-standardization-strategy.md)
to any component or game in `Games/` so the hub, `<cognotik-game-bar>`, and every
game share one cohesive, standalone-safe theming experience.

Consult [`references/theme-contract.md`](./references/theme-contract.md) for the
canonical theme table, alias/polarity fallback map, 14-token CSS contract, and
zero-FOUC boot snippet.

> **Prerequisite for unthemed games:** If the target game does not yet have a
> ThemeCAD palette (`theme.themecad.js` / `tokens.css`), follow
> [`themecad-game-themes`](../themecad-game-themes/SKILL.md) alongside this
> skill, using the **8 Canonical Core** theme IDs and **14 Core UI Tokens**
> below instead of the legacy starter theme names.

---

## Step 1: Identify Target Type & Audit Current State

Determine which target you are updating and inspect its files:

| Target Type                    | Files to Inspect                                                                                                                                          |
| :----------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Site Shell & PWA**        | `css/themes.css`, `css/theme-bridge.css`, `js/themes.js`, `index.html`, `offline.html`, `manifest-editor.html`, `sw.js`, `scripts/generate-seo-pages.cjs` |
| **B. Shared Game Bar**         | `js/game-bar.js`, `css/game-bar.css`, `css/game-bar-host.css`, `scripts/apply-game-bar.ts`                                                                |
| **C. Existing ThemeCAD Game**  | `games/<game>/theme.themecad.js`, `tokens.css`, `themes.js`, `index.html`, theme picker & persistence JS                                                  |
| **D. Unthemed Local Game**     | `games/<game>/index.html`, stylesheets, and canvas/DOM renderers                                                                                          |
| **E. External Subdomain Game** | `manifest.json`, `js/home-browse.js`, `js/game-bar.js`, and the external game's boot code                                                                 |

Record:

1. Current theme IDs and whether the **8 Canonical Core** IDs exist.
1. Current CSS custom properties on `:root` / `[data-theme]` vs. the **14 Core UI Tokens**.
1. Current `localStorage` key(s) (legacy keys to migrate).
1. Whether the game uses **Tier 2** live reactive color graphs (`Lock Theme`) or **Tier C** game-specific signature themes.
1. Any strict CSP header (`script-src 'self'`) that forbids inline boot scripts.

---

## Step 2: Execute the Target-Specific Procedure

### Track A — Site Shell & PWA

1. **Single source of truth:** Ensure `css/themes.css` exports all **14 Core UI Tokens** (add `--color-accent` alongside `--color-accent-2`, add `--color-danger`, and emit `color-scheme: dark` / `color-scheme: light` directly inside every `[data-theme]` block).
1. **Shared registry:** Export canonical theme metadata (`THEMES`, `CANONICAL_CORE`, `ALIASES`, `resolveThemeChoice`) from a shared module (`/js/theme-registry.js`) consumed by both `js/themes.js` and `js/game-bar.js`.
1. **Standardize events:** In `js/themes.js`, set `data-theme`, `data-theme-choice`, and `data-theme-scheme` on `document.documentElement`, and dispatch `cognotik:themechange` (`{ detail: { choice, theme, scheme, source: 'site' } }`) in addition to legacy `themechange`.
1. **Theme remaining shell pages:**
   - Update `offline.html` and `manifest-editor.html` to load `/css/themes.css`, run the zero-FOUC boot script reading `cognotik:theme`, and replace hardcoded hex colors with `var(--color-*)`.
   - Update `sw.js` `PRECACHE_URLS` to include `/css/theme-bridge.css`, `/css/theme-picker.css`, `/js/theme-registry.js`, and `/js/themes.js`, and bump `CACHE_VERSION`.

### Track B — Shared Game Bar (`<cognotik-game-bar>`)

1. **Switch to Host-First Token Inheritance:**
   - Detect whether the host document defines `--color-canvas` (`getComputedStyle(document.documentElement).getPropertyValue('--color-canvas').trim()`).
   - **When host is themed:** Remove `data-theme` from `.cg-root` inside Shadow DOM so `.cg-root` inherits the host game's live `--color-*` tokens (including Tier 2 reactive color graphs and Tier C signature themes).
   - **When host is unthemed:** Set `data-theme="<resolvedSiteTheme>"` on `.cg-root` so `/css/themes.css` provides the user's chosen site palette.
1. **Add token compatibility fallbacks in `css/game-bar.css`:**
   - `--cg-accent: var(--color-accent, var(--color-accent-2, #b78aff));`
   - `--cg-brand-hover: var(--color-brand-hover, color-mix(in oklab, var(--cg-brand) 85%, var(--cg-text)));`
   - `--cg-on-accent: var(--color-on-accent, var(--color-canvas, #0a0a14));`
1. **Fix light-mode chrome:**
   - Mirror `data-theme-scheme="light" | "dark"` onto `.cg-root` and set `color-scheme` accordingly.
   - Replace hardcoded dark shadows/scrims (`rgba(0, 0, 0, 0.48)`, `rgba(0, 0, 0, 0.52)`) with polarity-aware tokens (`color-mix(in oklab, var(--color-canvas) 62%, transparent)` for scrims, lighter shadows for `[data-theme-scheme='light']`).
1. **Observe host theme changes:**
   - Attach a `MutationObserver` on `document.documentElement` watching `['data-theme', 'data-theme-scheme', 'style']` (coalesced via `requestAnimationFrame`) plus listeners for `cognotik:themechange`, `themechange`, and `storage` (`cognotik:theme`).
1. **Add integrated theme picker:**
   - Add a compact swatch button + popover menu in `.cg-bar` listing `Auto` + canonical themes from `/js/theme-registry.js`.
   - On selection: persist to `cognotik:theme`, clear any per-game override for the current game, update `<html>` attributes if host is unthemed, and dispatch `cognotik:themechange` (`source: 'bar'`) so themed games switch live.

### Track C — Existing ThemeCAD Game

1. **Align `theme.themecad.js`:**
   - Ensure all **8 Canonical Core** themes exist (`mainMenu`, `newGame`, `hardcoreMode`, `synthwave`, `hydroZone`, `jungleBiome`, `questLog`, `powerUp`). Rename or map legacy starter themes (`blueprint` → `hydroZone`, `forest` → `jungleBiome`, `terracotta` → `questLog`, `matcha` → `powerUp`, `highContrast` → `hardcoreMode`). Keep any extra game-specific signature themes as Tier C.
   - Ensure all **14 Core UI Tokens** are exported (`--color-canvas`, `--color-surface-1`, `--color-surface-2`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-brand`, `--color-brand-hover`, `--color-accent`, `--color-on-accent`, `--color-link`, `--color-success`, `--color-warning`, `--color-danger`).
   - Run `npm run solve:theme` until `"ok": true`, `"converged": true`, and `"unmetCount": 0`.
   - Ensure `color-scheme: dark` / `color-scheme: light` is applied for each theme (in `style.css` or generated `tokens.css`).
1. **Wire standalone-safe theme sync:**
   - Copy [`resources/theme-sync.js`](./resources/theme-sync.js) into `games/<game>/src/color/themeSync.js` (or equivalent module path).
   - Initialize it with the game's `themes` manifest, `gameId`, `legacyStorageKeys` (e.g., `['chromatic-theme']`), and the game's `onApply(themeId, info)` callback (which calls `applyTheme(themeId)` and refreshes Canvas/WebGL caches or Tier 2 color graphs).
   - Wire the game's in-game theme picker (if kept) to call `sync.select(id)` instead of writing to a private `localStorage` key directly.
   - Listen to `cognotik:themechange` (handled automatically by `themeSync.js`) so switching themes from `<cognotik-game-bar>` updates the game and Canvas live.
1. **Add Zero-FOUC boot:**
   - Add the zero-FOUC boot script from [`references/theme-contract.md`](./references/theme-contract.md) to `games/<game>/index.html` before `tokens.css` (use a tiny external `theme-boot.js` script if the game enforces strict CSP `script-src 'self'`).
1. **Verify submodule hygiene:**
   - Remember most `games/<game>/` directories are git submodules — keep every file self-contained inside `games/<game>/` with **zero hard runtime imports** from `/js/` or `/css/` so standalone hosting never breaks.

### Track D — Unthemed Local Game

1. Run the [`themecad-game-themes`](../themecad-game-themes/SKILL.md) workflow to vendor `.themecad/themecad.mjs`, author `theme.themecad.js` directly with the **8 Canonical Core** themes and **14 Core UI Tokens**, and replace all hardcoded CSS/Canvas color literals with tokens.
1. Complete **Track C Steps 2–4** (`themeSync.js`, zero-FOUC boot, standalone safety).

### Track E — External Subdomain Game (`aol`, `vocal_parkour`)

1. In `js/home-browse.js` and `js/game-bar.js`, append `?theme=<resolvedTheme>` when opening outbound `*.cognotik.com` links.
1. In the external game's boot sequence, read `new URLSearchParams(location.search).get('theme')`, resolve through the canonical alias table, apply it, and store it locally.

---

## Step 3: Verification Checklist

Before finishing any update, verify every applicable item:

- [ ] **Solver passes (ThemeCAD games):** `npm run solve:theme` exits `0` with `unmetCount === 0`.
- [ ] **Core contract complete:** All 8 Canonical Core themes and 14 Core UI Tokens exist on `:root` / `[data-theme]`, and `color-scheme` matches polarity.
- [ ] **Hub → Game continuity:** Select a dark theme (`jungleBiome`), a light theme (`questLog`), and `hardcoreMode` on `/`, then navigate to the game — verify zero wrong-polarity flash and immediate theme match.
- [ ] **Game ↔ Bar alignment:** Verify `<cognotik-game-bar>` matches the game's palette in dark, light, Tier C, and (if applicable) Tier 2 reactive modes; verify switching themes from the bar updates the game immediately without reload.
- [ ] **Game → Hub continuity:** Switch to a Canonical Core theme inside the game, navigate back to `/` (or another aligned game), and confirm `cognotik:theme` persisted the choice.
- [ ] **Legacy migration:** Seed the game's old `localStorage` key with `cognotik:theme` unset and confirm it migrates cleanly; confirm `cognotik:theme` takes precedence when already set.
- [ ] **Standalone safety:** Serve the game directory standalone (no `/js/game-bar.js` or `/css/themes.css`) and confirm zero console errors and working theme switching.
- [ ] **Repo lint/format:** Run `npm run lint:all` and `npm run format:check` in the root workspace if root files were modified.
