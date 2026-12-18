---
name: cognotik-game-difficulty-calibration
description: >-
  Use this skill to integrate and calibrate any Cognotik game under games/<game>/
  with the site-wide standardized 11-level difficulty system (US Grades 3–10 where
  Grade 10 is Normal, followed by Hard, Very Hard, and Insane). Covers auditing
  existing difficulty knobs, designing a pedagogical/mechanical calibration table,
  wiring standalone-safe cognotik:difficulty + cognotik:difficultychange + ?difficulty=
  sync, updating UI controls, and verifying across tiers.
---

# Cognotik Difficulty Standardization & Game Calibration

Integrate and calibrate a game under `games/<game>/` against the [Site-Wide Difficulty Standardization](../../../docs/difficulty-standard.md) so players, parents, and educators get a consistent 11-level difficulty ladder across the entire Cognotik Games arcade.

## Canonical Scale Summary

| Tier                       | Canonical IDs                                                                           | Anchor / Role                                |
| :------------------------- | :-------------------------------------------------------------------------------------- | :------------------------------------------- |
| **US Grade Levels (3–10)** | `grade-3`, `grade-4`, `grade-5`, `grade-6`, `grade-7`, `grade-8`, `grade-9`, `grade-10` | Ages 8–16; **`grade-10` = Normal (default)** |
| **Challenge Levels**       | `hard`, `very-hard`, `insane`                                                           | Experienced → Expert → Master                |

## Reusable Resources

| Resource                                                                           | Destination in Game                  | Purpose                                                                                                                                  |
| :--------------------------------------------------------------------------------- | :----------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| [`resources/difficulty-sync.js`](./resources/difficulty-sync.js)                   | `games/<game>/src/difficultySync.js` | Standalone-safe `cognotik:difficulty`, `cognotik:difficultychange`, `?difficulty=` sync + `interpolateDifficulty` & `pickDifficultyTier` |
| [`references/grade-calibration-guide.md`](./references/grade-calibration-guide.md) | _(read-only reference)_              | Domain-specific calibration tables (Math, Word, Logic/Strategy, Arcade)                                                                  |

> **Submodule hygiene:** Every `games/<game>/` directory is a standalone git submodule. Never import from `/js/` or `/css/` at runtime — copy `resources/difficulty-sync.js` directly into `games/<game>/src/difficultySync.js`.

---

## Step 1: Audit the Target Game's Mechanics & Existing Controls

1. Read `games/<game>/entry.json`, `games/<game>/index.html`, and the game's core config/state/generator files.
2. Identify:
   - **Game archetype:** Educational Math, Word/Vocabulary, Logic/Spatial, Strategy/AI, or Arcade/Reflex (may be a hybrid).
   - **Existing difficulty controls:** Selectors, preset buttons (`easy/medium/hard`), board sizes, AI depths, timers, word lists, operand ranges, or `localStorage` keys.
   - **Current "Normal" baseline:** Record the exact current default parameters. These **must** map to `grade-10` (`Grade 10 (Normal)`) so existing players experience zero unintended regression at default settings.
   - **URL state integration:** Check how the game reads/writes URL params (e.g., `urlSettings.js`) so `?difficulty=` (omitted when `'grade-10'`) integrates cleanly without clobbering `?theme=` or `?mute=`.

---

## Step 2: Design the Game's Calibration Table

Consult [`references/grade-calibration-guide.md`](./references/grade-calibration-guide.md) and [`docs/difficulty-standard.md`](../../../docs/difficulty-standard.md) to define how every difficulty-sensitive knob scales across all 11 levels:

1. **Choose the right mapping pattern:**
   - **Educational content knobs** (math operations, operand bounds, vocabulary/word-length tiers, board dimensions, rule subsets): define an explicit tier table (either all 11 levels or key milestones passed to `pickDifficultyTier`).
   - **Continuous tuning knobs** (speed, timer duration, decoy probability, spawn interval, score thresholds): use `interpolateDifficulty(grade3Val, normalVal, insaneVal, level)` anchored at `grade-10`.
   - **Hybrid (recommended):** Combine milestone curriculum tiers with continuous pacing interpolation so every single step from `grade-3` to `insane` is monotonic and meaningfully distinct.
2. **Verify pedagogical & playability sanity:**
   - `grade-3` (ages 8–9) must be genuinely approachable, frustration-free, and solvable with elementary skills (no negative numbers or obscure 10-letter words unless the game specifically teaches them).
   - `grade-10` must match the game's standard Normal experience.
   - `hard`, `very-hard`, and `insane` must remain **fair and solvable** (never generate unsolvable puzzles or mathematically impossible timers).
   - Check monotonic progression: no parameter should accidentally get easier as rank increases from `3` → `13`.

Put the calibration config in a dedicated, well-commented module (e.g., `games/<game>/src/difficultyConfig.js`) exporting `getDifficultyConfig(levelOrId)`.

---

## Step 3: Wire `difficultySync.js` & Bidirectional Sync

1. Copy [`resources/difficulty-sync.js`](./resources/difficulty-sync.js) to `games/<game>/src/difficultySync.js`.
2. Initialize `createDifficultySync(...)` during game boot **before** generating the first puzzle or level:

   ```js
   import { createDifficultySync } from './difficultySync.js';
   import { getDifficultyConfig } from './difficultyConfig.js';

   const difficultySync = createDifficultySync({
     legacyStorageKeys: ['<old-game-key-if-any>'],
     legacyValueMap: {
       // Optional: map old game-specific names if not already standard aliases
       // kids: 'grade-4',
     },
     onApply(info, { source }) {
       const cfg = getDifficultyConfig(info.id);
       applyGameDifficulty(cfg, info, source);
     },
   });
   ```

3. **Handle mid-game external changes gracefully:**
   - If `source === 'boot'` or `source === 'url'`, apply immediately before starting the initial round.
   - If `source === 'bar'` or `source === 'storage'` (the user changed difficulty in `<cognotik-game-bar>` or another tab):
     - Update the game's in-page difficulty selector immediately.
     - For pacing-only changes or idle/title screens, apply live; if mid-puzzle where board geometry/content changes, either start a fresh round or show an unobtrusive banner/toast noting the new difficulty applies on the next round.
4. **Wire the game's own difficulty UI:**
   - Populate the game's `<select>` using `difficultySync.populateSelect(selectEl)` (which creates the `US Grade Levels (3–10)` and `Challenge Levels` `<optgroup>`s) or render canonical labels (`Grade 3`..`Grade 10 (Normal)`, `Hard`, `Very Hard`, `Insane`).
   - On user change in the game UI: call `difficultySync.set(nextId)` so `cognotik:difficulty` persists and `<cognotik-game-bar>` updates immediately.
   - Sync `?difficulty=<id>` into the page URL via `history.replaceState` (omit when `id === 'grade-10'`, preserve `?theme=`, `?mute=`, and all other game params).
5. **Preserve positive framing:** Never display demeaning labels for lower grades. Show the canonical label (e.g., `Grade 4` or `G4` in compact HUD badges).

---

## Step 4: Verify Calibration & Integration

1. **Unit / Sanity Check (Node or browser console):**
   - Evaluate `getDifficultyConfig(lvl.id)` for all 11 levels in `DIFFICULTY_LEVELS`.
   - Confirm every level produces valid, non-NaN, monotonic parameters and that `grade-10` matches the original Normal baseline.
2. **Browser / Playwright Verification:**
   - Boot the game with clean `localStorage` → defaults to `grade-10` (`Normal`).
   - Open `<cognotik-game-bar>`, select `Grade 4` → verify `localStorage.getItem('cognotik:difficulty') === 'grade-4'`, the game's UI updates to `Grade 4`, and generated puzzles/mechanics reflect Grade 4 calibration.
   - Change difficulty inside the game to `Very Hard` → verify `<cognotik-game-bar>` updates to `V. Hard` and URL reflects `?difficulty=very-hard`.
   - Open `?difficulty=grade-3` directly → verify the game boots into `Grade 3` without errors.
   - Serve the game standalone (without `/js/game-bar.js`) → verify zero console errors and full difficulty functionality.
3. **Standards & Lint Checks:**
   - Run `npm run standards:check -- --only=<game>` from the repo root.
   - Run the game's own tests/linters if present.
