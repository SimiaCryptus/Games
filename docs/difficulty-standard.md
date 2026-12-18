# Cognotik Games — Site-Wide Difficulty Standardization

This document defines the canonical **11-level difficulty scale**, shared settings contract, pedagogical calibration targets, and UX guidelines for Cognotik Games under `games/`. It complements [Site-Wide Game Standards](./game-standards.md) and [Theme Standardization Strategy](./theme-standardization-strategy.md).

**Automation & Tooling:**

- Agent calibration skill: [`.agents/skills/cognotik-game-difficulty-calibration/SKILL.md`](../.agents/skills/cognotik-game-difficulty-calibration/SKILL.md)
- Standalone-safe game helper: [`.agents/skills/cognotik-game-difficulty-calibration/resources/difficulty-sync.js`](../.agents/skills/cognotik-game-difficulty-calibration/resources/difficulty-sync.js)
- Shared runtime: [`js/site-settings.js`](../js/site-settings.js), [`js/game-bar.js`](../js/game-bar.js), [`index.html`](../index.html)

---

## 1. Design Philosophy

Educational and puzzle-arcade games serve players spanning elementary students, middle- and high-schoolers, casual adult players, and competitive specialists. Historically, each game invented its own ad-hoc labels (`Easy / Medium / Hard`, `Kids / Standard`, `1–5`, board sizes, or no difficulty control at all), making it impossible for a student, parent, or teacher to set a single age-appropriate level across the arcade.

Cognotik Games standardizes on a **single monotonic 11-level difficulty scale**:

1. **Grades 3–10 (`grade-3` through `grade-10`)** align roughly with **US K–12 educational grade levels** (ages 8–16), providing an intuitive, familiar ladder for students, parents, and educators without stigmatizing labels like "Baby" or "Dummy".
2. **`grade-10` is implicitly `Normal` difficulty** — the default baseline for general arcade play and mature/high-school cognitive load.
3. **Named Challenge Levels (`hard`, `very-hard`, `insane`)** continue seamlessly above Grade 10 for experienced, expert, and speedrun/master players.

---

## 2. Canonical 11-Level Scale

| Rank | Index | Canonical ID | Display Label       | Short Label | Tier        | Norm (`0..1`) | Typical Ages | Role                                |
| ---: | ----: | :----------- | :------------------ | :---------- | :---------- | ------------: | :----------- | :---------------------------------- |
|    3 |     0 | `grade-3`    | `Grade 3`           | `G3`        | `grade`     |         `0.0` | 8–9          | Elementary foundations              |
|    4 |     1 | `grade-4`    | `Grade 4`           | `G4`        | `grade`     |         `0.1` | 9–10         | Upper elementary                    |
|    5 |     2 | `grade-5`    | `Grade 5`           | `G5`        | `grade`     |         `0.2` | 10–11        | Late elementary                     |
|    6 |     3 | `grade-6`    | `Grade 6`           | `G6`        | `grade`     |         `0.3` | 11–12        | Early middle school                 |
|    7 |     4 | `grade-7`    | `Grade 7`           | `G7`        | `grade`     |         `0.4` | 12–13        | Middle school                       |
|    8 |     5 | `grade-8`    | `Grade 8`           | `G8`        | `grade`     |         `0.5` | 13–14        | Pre-high school                     |
|    9 |     6 | `grade-9`    | `Grade 9`           | `G9`        | `grade`     |         `0.6` | 14–15        | Early high school                   |
|   10 |     7 | `grade-10`   | `Grade 10 (Normal)` | `Normal`    | `grade`     |         `0.7` | 15–16        | **Default / Standard arcade level** |
|   11 |     8 | `hard`       | `Hard`              | `Hard`      | `challenge` |         `0.8` | —            | Above-grade / experienced player    |
|   12 |     9 | `very-hard`  | `Very Hard`         | `V. Hard`   | `challenge` |         `0.9` | —            | Expert / competitive challenge      |
|   13 |    10 | `insane`     | `Insane`            | `Insane`    | `challenge` |         `1.0` | —            | Master / extreme intensity          |

### Default Value & Alias Resolution

- **Default:** `grade-10` (`Grade 10 (Normal)`).
- **Alias normalization:** URL parameters, legacy storage keys, and programmatic callers may supply friendly aliases that resolve deterministically to canonical IDs:
  - Numeric ranks `3`–`13` → `grade-3`..`insane` (out-of-range numbers clamp to `[3, 13]`).
  - Short forms `g3`..`g10`, `grade3`..`grade10`, `grade_3`..`grade_10` → `grade-3`..`grade-10`.
  - Classic names:
    - `beginner`, `novice`, `very-easy` → `grade-3`
    - `easy` → `grade-6`
    - `casual` → `grade-8`
    - `normal`, `medium`, `standard`, `default` → `grade-10`
    - `challenging`, `tough` → `hard`
    - `veryhard`, `very_hard`, `very hard`, `expert`, `brutal` → `very-hard`
    - `extreme`, `nightmare`, `master`, `impossible` → `insane`

---

## 3. Shared Settings Storage & Event Contract

| Aspect                     | Contract                                                                                                                                           |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`localStorage` key**     | `cognotik:difficulty` — stores the canonical ID string (e.g., `'grade-6'`, `'grade-10'`, `'hard'`).                                                |
| **HTML root attribute**    | `document.documentElement.dataset.cognotikDifficulty` (e.g., `data-cognotik-difficulty="grade-10"`).                                               |
| **Domain event**           | `cognotik:difficultychange` on `document` with `detail: { id, label, shortLabel, rank, index, grade, tier, norm, ageRange, description, source }`. |
| **Unified settings event** | `cognotik:settingschange` on `document` with `detail: { section: 'difficulty', value: info, source }`.                                             |
| **Cross-tab sync**         | `window` `storage` event watching `ev.key === 'cognotik:difficulty'`.                                                                              |
| **URL query override**     | `?difficulty=<id>` (also reads `?diff=<id>` as an alias). Omitted from generated URLs when equal to `'grade-10'`.                                  |
| **Cross-origin handoff**   | `CognotikSettings.decorateExternalHref()` appends `?difficulty=<id>` to outbound `*.cognotik.com` links when non-default.                          |

### Public Hub API (`window.CognotikSettings.difficulty`)

Loaded on the hub via [`js/site-settings.js`](../js/site-settings.js):

- `CognotikSettings.difficulty.LEVELS` — frozen array of all 11 canonical level descriptors.
- `CognotikSettings.difficulty.DEFAULT` — `'grade-10'`.
- `CognotikSettings.difficulty.get()` — returns the active canonical ID (`string`).
- `CognotikSettings.difficulty.getInfo()` — returns a copy of the active descriptor object.
- `CognotikSettings.difficulty.set(levelOrId, source)` — normalizes, persists to `cognotik:difficulty`, updates `data-cognotik-difficulty`, and emits `cognotik:difficultychange` + `cognotik:settingschange`.
- `CognotikSettings.difficulty.normalize(raw)` — resolves any alias/number/object to a canonical ID.
- `CognotikSettings.difficulty.describe(raw)` — returns the full descriptor object for any canonical ID or alias.
- `CognotikSettings.difficulty.interpolate(lowVal, normalVal, insaneVal, levelOrId?)` — piecewise-linear interpolation anchored at `grade-3` (`lowVal`), `grade-10` (`normalVal`), and `insane` (`insaneVal`).
- `CognotikSettings.difficulty.pickTier(tierMap, levelOrId?)` — selects the exact or nearest defined tier from a sparse map (e.g., `{ 'grade-3': ..., 'grade-6': ..., 'grade-10': ..., 'hard': ..., 'insane': ... }`).
- `CognotikSettings.difficulty.subscribe(fn)` — subscribes to changes; returns an unsubscribe function.

### Standalone Submodule Hygiene

Because every `games/<game>/` directory is a standalone git submodule, games **must not** hard-import `/js/site-settings.js`. Instead, copy [`.agents/skills/cognotik-game-difficulty-calibration/resources/difficulty-sync.js`](../.agents/skills/cognotik-game-difficulty-calibration/resources/difficulty-sync.js) into `games/<game>/src/difficultySync.js`. It speaks the exact same `cognotik:difficulty` + `cognotik:difficultychange` + `?difficulty=` protocol and works identically both inside the Cognotik hub and when hosted standalone.

---

## 4. US Grade-Level Calibration Benchmarks (Grades 3–10 & Challenge)

Use this matrix when calibrating an educational or puzzle game so that **Grade 5 in one Cognotik game feels comparable in cognitive demand to Grade 5 in another**.

| Level                 | Math & Numeracy (US Common Core Aligned)                                                          | Vocabulary & Word Games                                                                 | Logic, Spatial & Planning                                                                 | Pacing, Timers & Forgiveness                                     |
| :-------------------- | :------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------- | :--------------------------------------------------------------- |
| **Grade 3**           | Add/sub within 1,000; single-digit ×/÷ facts (0–10); unit fractions                               | 3–5 letter high-frequency concrete words; horizontal/vertical search                    | Small grids (4×4–6×6); 1-step lookahead; clear visual hints                               | Untimed or generous timers (2.0×–2.5× Normal); forgiving retries |
| **Grade 4**           | Multi-digit ×/÷ (1-digit divisor); factors/multiples; equivalent fractions                        | 4–6 letter everyday words; simple compound words                                        | 5×5–7×7 grids; 1–2 step planning; optional hints                                          | Generous timers (1.8× Normal); gentle speed ramp                 |
| **Grade 5**           | Multi-digit ×/÷; decimals to hundredths; fraction +/−; basic order of ops                         | 4–7 letter words; common prefixes/suffixes; forward diagonals allowed                   | 6×6–8×8 grids; 2-step planning; basic pattern recognition                                 | Relaxed timers (1.6× Normal); moderate error tolerance           |
| **Grade 6**           | Ratios, rates, percentages; dividing fractions; negative integers; 1-var expr                     | 5–8 letter words; academic Tier-2 vocabulary; multi-directional search                  | 7×7–9×9 grids; 2–3 step tactics; simple multi-constraint puzzles                          | Moderate timers (1.4× Normal); light time pressure               |
| **Grade 7**           | Proportional relationships; rational arithmetic; 2-step linear equations                          | 5–9 letter words; Greek/Latin roots; rarer inflections                                  | 8×8–10×10 grids; 3-step tactics; mild decoy/distractor density                            | Mildly brisk timers (1.25× Normal); standard mistake penalties   |
| **Grade 8**           | Exponents, roots, scientific notation; linear systems; Pythagorean geometry                       | 6–10 letter words; abstract & domain vocabulary; reversed words                         | 9×9–11×11 grids; 3–4 step lookahead; multi-step deductions                                | Near-standard timers (1.15× Normal)                              |
| **Grade 9**           | Algebra I: quadratics, polynomials, inequalities, functions, modular intuition                    | 6–11 letter words; advanced literature/science vocabulary                               | 10×10–12×12 grids; strategic resource trade-offs; full rule set                           | Near-standard timers (1.05× Normal)                              |
| **Grade 10 (Normal)** | **Standard baseline:** Algebra II / Geometry fluency, multi-step arithmetic, hex/base conversions | **Standard baseline:** Full dictionary, 3–12+ letters, all directions, realistic decoys | **Standard baseline:** Default arcade board size, balanced AI (depth 2–3), full mechanics | **1.0× Normal baseline** speed, timer, and penalty curve         |
| **Hard**              | Rapid multi-step mental math; tighter constraints; compound operations                            | Uncommon vocabulary; high decoy similarity; stricter min word length                    | Larger boards or tighter move budgets; strong AI (depth 3–4)                              | 0.8×–0.85× time / 1.25× speed; reduced hints/undos               |
| **Very Hard**         | High-precision numeric chains; negative/fractional traps; narrow margins                          | Obscure/long words; dense Markov decoys; strict scoring thresholds                      | Expert AI (depth 4–5+); tight optimization budgets; minimal hints                         | 0.65×–0.75× time / 1.45× speed; harsh mistake penalties          |
| **Insane**            | Extreme speed + multi-operation depth; zero margin for error                                      | Maximum decoy density; longest/rarest targets; aggressive time decay                    | Maximum AI search / board complexity; no hints; strict win checks                         | 0.5×–0.6× time / 1.75×+ speed; sudden-death or tightest limits   |

---

## 5. Choosing a Calibration Strategy for a Game

Not every game needs 11 hand-authored JSON blobs. Pick the cleanest strategy that faithfully scales the game's mechanics:

1. **Piecewise-Linear Interpolation (Continuous Parameters):**
   Use `interpolateDifficulty(lowVal, normalVal, insaneVal, level)` for numeric parameters (speed, spawn rate, timer seconds, score target, enemy HP, decoy probability). Because `grade-10` is the anchor (`normalVal`), the game's existing "Normal" balance stays **100% unchanged** while scaling smoothly down to `grade-3` and up to `insane`.
2. **Explicit 11-Level Table (Educational Content):**
   Use an explicit table keyed by canonical ID (`grade-3` .. `insane`) for curriculum-sensitive content: math operand ranges, allowed operators, word lists / reading-level lexicons, grid dimensions, or rule subsets.
3. **Hybrid (Recommended for Most Games):**
   Define explicit curriculum/rule tiers at key milestones (e.g., `grade-3`, `grade-5`, `grade-7`, `grade-10`, `hard`, `very-hard`, `insane`) via `pickDifficultyTier(...)` for discrete mechanics, and use `interpolateDifficulty(...)` for continuous pacing/timing values so every single step from `grade-3` to `insane` feels distinct and monotonic.

---

## 6. UX & Integration Rules

1. **Read on boot:** Initialize `createDifficultySync(...)` before generating the first puzzle/level so the player immediately lands in their chosen difficulty.
2. **Honor URL overrides without clobbering global preference:** If `?difficulty=grade-5` (or `?diff=grade-5`) is in the game URL, start the session at `grade-5` (great for teachers sharing classroom links). Persist to `cognotik:difficulty` only when the user explicitly changes difficulty via UI.
3. **Sync bidirectionally:**
   - When the user changes difficulty in `<cognotik-game-bar>` (or another tab), update the game's difficulty selector immediately and apply cleanly (either live for pacing-only params, or on next round / with an unobtrusive "Apply on new game" prompt if mid-puzzle).
   - When the user changes the game's own difficulty selector, call `difficultySync.set(levelId)` so `<cognotik-game-bar>` and the hub stay in sync, and update the game's URL parameter (`?difficulty=<id>`, omitted when `'grade-10'`).
4. **Preserve positive framing:** Always display the canonical label (`Grade 3` .. `Grade 10 (Normal)`, `Hard`, `Very Hard`, `Insane`). Never label lower grades as "Baby", "Kid Mode", or "Dumb".
5. **Respect game-specific custom overrides:** If a game also lets players customize individual knobs (e.g., custom board size or custom seed), selecting a difficulty preset updates those knobs to the preset's calibrated defaults while still allowing manual tweaks afterward.
