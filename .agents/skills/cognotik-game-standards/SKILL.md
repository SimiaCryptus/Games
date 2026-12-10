---
name: cognotik-game-standards
description: >-
  Use this skill to audit and update any Cognotik game under games/<game>/ to
  comply with docs/game-standards.md: linkable URL settings, accurate entry.json
  and player-facing README.md, <cognotik-game-bar> top-left clearance and
  compatibility, site-wide UI consistency, removing persistent gameplay title
  banners and legacy hub navigation links, and syncing site-wide audio
  (cognotik:audio) and theme (cognotik:theme) preferences.
---

# Cognotik Game Standards Update Action

Apply the [Site-Wide Game Standards](../../../docs/game-standards.md) to one or more games under `games/<game>/` and verify compliance with `npm run standards:check`.

## Reusable Resources

| Resource                                                                       | Destination in Game                   | Purpose                                                                       |
| :----------------------------------------------------------------------------- | :------------------------------------ | :---------------------------------------------------------------------------- |
| [`resources/audio-sync.js`](./resources/audio-sync.js)                         | `games/<game>/src/audio/audioSync.js` | Standalone-safe `cognotik:audio` + `cognotik:audiochange` sync                |
| [`resources/url-settings.js`](./resources/url-settings.js)                     | `games/<game>/src/urlSettings.js`     | Standalone-safe declarative `URLSearchParams` + `history.replaceState` helper |
| [`references/readme-template.md`](./references/readme-template.md)             | `games/<game>/README.md`              | Player-facing README structure & `entry.json` pitch template                  |
| [`../cognotik-theme-alignment/SKILL.md`](../cognotik-theme-alignment/SKILL.md) | `games/<game>/src/color/themeSync.js` | Canonical 8-theme / 14-token ThemeCAD & `cognotik:theme` sync                 |

> **Submodule hygiene:** Most `games/<game>/` directories are git submodules. Keep every file self-contained inside `games/<game>/` with **zero hard runtime imports** from `/js/` or `/css/`. Always use CSS variable fallbacks (e.g., `var(--cognotik-safe-left, 0px)`) and copy helper modules directly into `games/<game>/src/`.

---

## Step 1: Run the Baseline Audit

Run the automated checker on the target game(s) first:

```bash
npm run standards:check -- --only=<game>
```

Inspect every failing rule reported, and read the game's `entry.json`, `README.md`, `index.html`, primary stylesheet(s), and main/audio/config JS files.

---

## Step 2: Apply Each Standard

Work through every failing rule in order:

### 1. Linkable URL Game Settings (`url-settings`)

1. Inventory all player-configurable settings (difficulty, mode, board size/shape, ruleset, seed, custom level, view/camera mode).
2. Copy [`resources/url-settings.js`](./resources/url-settings.js) into `games/<game>/src/urlSettings.js` (or update existing URL state logic).
3. Define a schema with `key`, `default`, `parse`, and `serialize` for each setting.
4. On boot: read & validate settings from `window.location.search` (or `window.location.hash` for large encoded payloads) before initializing the board/game state, and reflect them in UI controls.
5. On setting change: write back via `history.replaceState` (or `pushState` for major mode/preset switches + `popstate` listener), **omitting default values** and **preserving unrelated params** (especially `?theme=`, `?mute=`, `?sound=`).
6. Verify: change two settings, reload the page (or copy the URL via `<cognotik-game-bar>`'s Share button), and confirm the exact configuration restores.

### 2. Game Names, Accurate `entry.json` & Player-Facing `README.md` (`entry-json`, `readme-standard`)

1. **Plain, arcade-first game name:** Use a short, inviting name without math/CS qualifiers (e.g., `"Wordsearch"` instead of `"Predictive Markov Wordsearch"`). Keep `entry.json` `title`, `README.md` `# <Title>`, and `index.html` `<title>` identical.
2. **Jargon-free `entry.json`:** Ensure `games/<game>/entry.json` exists with valid `id`, `title`, `category: "game"`, `href`, `readme: "README.md"`, `icon`, `launchLabel`, and a crisp 1–2 sentence `pitch` (60–240 chars, plain text). Assume zero prior math, CS, or niche-game knowledge — no terms like `Markov`, `OKLab`, `Tartlet`, `Web Worker`, `minimax`, `DSP`, `classifier`, `client-side`, `no build step`, `cellular automaton`, `tessellation`, `autostereogram`, `procedural`, `voxel`, `lattice`, or `base 16` in `title` or `pitch`.
3. **Player-facing `README.md` + GitHub invitation:** Rewrite or update `games/<game>/README.md` following [`references/readme-template.md`](./references/readme-template.md):
   - Plain `# <Title>` matching `entry.json`'s `title` (no images or emoji in the H1).
   - Warm, plain-spoken tone assuming zero prior background (move developer/build notes to `docs/`).
   - 60–180 lines with `## What is this?`, `## The idea in brief` (or `## A little background`), `## Why it's interesting`, `## Who might enjoy this`, `## Playing a game` (or `## Controls`), and a closing `## Have an idea? Make it real on GitHub` section linking directly to the game's `https://github.com/...` repository inviting feedback, ideas, and contributions.
4. If `entry.json` was added or changed, rebuild `manifest.json` from repo root with `npm run manifest:build`.

### 3. Shared Menubar Injection & Top-Left Clearance (`game-bar`, `menubar-clearance`)

1. Run `npm run game-bar:apply -- --only=<game>` to ensure `<cognotik-game-bar>` is injected cleanly.
2. Update top-left UI clearance in the game's CSS using the standalone-safe host variables (`--cognotik-safe-left` ≈ `112px` when collapsed / `0px` expanded; `--cognotik-safe-top` ≈ `46px` when collapsed / `38px` expanded; `--cognotik-bar-height` = `38px` expanded / `0px` collapsed):
   - **Flow topbar (`<header class="topbar">`):**
     ```css
     .topbar {
       padding-left: max(12px, var(--cognotik-safe-left, 0px));
     }
     ```
   - **Fixed/absolute top-left HUD (compact horizontal):**
     ```css
     .hud-tl {
       top: calc(var(--cognotik-bar-height, 0px) + 12px + env(safe-area-inset-top, 0px));
       left: max(12px, var(--cognotik-safe-left, 0px));
     }
     ```
   - **Fixed/absolute top-left side panel (tall/stacked):**
     ```css
     .side-panel {
       top: max(12px, var(--cognotik-safe-top, 0px));
       left: calc(12px + env(safe-area-inset-left, 0px));
     }
     ```
   - **Full-viewport container:**
     ```css
     .app-shell {
       height: calc(100vh - var(--cognotik-bar-height, 0px));
       height: calc(100dvh - var(--cognotik-bar-height, 0px));
     }
     ```

### 4. Site-Wide UI Consistency (`site-theme-sync`, `viewport-dvh`)

1. If `site-theme-sync` fails, follow [`cognotik-theme-alignment`](../cognotik-theme-alignment/SKILL.md) to align ThemeCAD tokens, `cognotik:theme`, `cognotik:themechange`, and zero-FOUC boot.
2. Replace bare `100vh` rules with paired `100vh` + `100dvh` declarations.
3. Verify `:focus-visible` outlines, `env(safe-area-inset-*)` on edge controls, and `@media (prefers-reduced-motion: reduce)`.

### 5. Remove Persistent Game Title Emphasis in Main Gameplay Screen (`no-gameplay-title`)

1. Remove persistent `<h1>` / `.brand-title` / logo lockups from the active gameplay topbar or HUD.
2. Keep the title in `<title>` and (optionally) on a dismissible start/title overlay (`#screen-title` / `.start-screen`) or Help/About modal that is hidden during active play.
3. Reclaim the freed HUD space for live telemetry or cleaner breathing room next to the `"⚄ Games"` pill.

### 6. Remove Duplicate / Legacy Site Navigation Links (`no-legacy-nav`)

1. Delete all legacy hub links from `index.html` and their unused CSS rules:
   - `a#home-link`, `a.home-link`, `a#gm-home`, `a[href="/"]`, `a[href="../"]`, `a[href="../../index.html"]`
   - Any "🏠 Home", "← Home", "All Games", or "Back to Cognotik" controls.
2. Confirm `<cognotik-game-bar>` handles all navigation back to `/` and between games.

### 7. Site-Wide Audio Preferences Sync (`site-audio-sync`)

Skip if the game has no audio (`N/A`). Otherwise:

1. Copy [`resources/audio-sync.js`](./resources/audio-sync.js) into `games/<game>/src/audio/audioSync.js`.
2. Initialize `createAudioSync({ onApply, legacyStorageKeys })` during audio setup:
   - In `onApply(prefs)`:
     - Mute/unmute master output (and pause/resume Tartlet `<tartlet-player>` or zero master `GainNode`) based on `prefs.muted`.
     - Apply `prefs.muted || prefs.musicMuted` to music, `prefs.muted || prefs.sfxMuted` to SFX, and scale gain by `prefs.volume`.
     - Update the game's own mute button state (`aria-pressed`, icon/label).
   - On first user-gesture unlock: check `audioSync.isMuted()` before starting soundtrack playback so muted users never hear an accidental audio burst.
3. Wire the game's mute/music/SFX/volume buttons to call `audioSync.toggleMute()` / `audioSync.set(...)` instead of mutating local state only.
4. Pass any legacy audio storage key (e.g. `['gol_audio_prefs_v1']`) via `legacyStorageKeys` for one-time migration.

---

## Step 3: Verify

1. Run the strict automated check for the updated game(s):
   ```bash
   npm run standards:check -- --only=<game> --strict
   ```
2. Verify in a browser (or Playwright) at both desktop (`1280×800`) and mobile (`390×844`):
   - Collapsed `"⚄ Games"` pill does not overlap any top-left HUD control or text.
   - Expanding `<cognotik-game-bar>` (`38px`) pushes layout down cleanly with no clipped bottom controls.
   - Toggling **Sound/Muted** or **Theme** in `<cognotik-game-bar>` updates the game live, and reloading preserves both preferences.
   - Changing game settings updates the URL cleanly, and opening that URL in a new tab restores the exact settings.
   - Serving the game directory standalone (without `/js/game-bar.js`) produces zero console errors.
3. If root files (`manifest.json`, etc.) changed, run `npm run lint:all && npm run format:check`.
