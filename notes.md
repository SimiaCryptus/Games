# Plan: Automated Fair-Playwright Playtesting, Empirical Difficulty Calibration, and Narrated Analysis Reports for `Games/games/`

> **Goal:** Build an end-to-end **simulate → measure → analyze → tune → report** pipeline for every game under `Games/games/` where Playwright-driven bots play each game with realistic human skill (and no cheating), collect playtest statistics (win rate, score, clear/survival time, mistake rate) across difficulty levels and level settings, diagnose poorly tuned difficulty curves, and produce both a **narrated video** and a **readable HTML analysis report** with screenshots and clickable links directly to every game configuration discussed.

---

## 1. Current State Audit (28 Games)

An audit of `Games/` shows that standardized difficulty plumbing and narrated E2E demo infrastructure are already widely deployed, but **empirical playtesting, fair game-playing bots, and stats-backed HTML reports** are completely missing:

| Capability                          |           Current Coverage           | Existing Foundation                                                                                                                                                                           | Key Gaps                                                                                                                                                                                                           |
| :---------------------------------- | :----------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **11-Level Difficulty Standard**    |             **26 / 28**              | `difficultySync.js` + `difficultyConfig.js` (`grade-3`..`grade-10` [Normal], `hard`, `very-hard`, `insane`) wired to `?difficulty=` and `cognotik:difficulty` (`docs/difficulty-standard.md`) | `spacelike-knots` and `vocal_parkour` lack standardization. Existing curves are hand-estimated (`interpolateDifficulty` / static tables) with **zero empirical playtest verification**.                            |
| **Narrated E2E Demo Suite**         |             **25 / 28**              | Shared `Games/packages/e2e-demo-kit` (`DemoReport`, `DemoNarrator`, `DemoTimeline`, `createDemoHarness`, `run-demo-series.sh`)                                                                | `chromatic-fishes` (stub `e2e/`), `pent-crawler`, and `vocal_parkour` have no demo series. Existing demos are scripted UI tours, not full fair-play matches.                                                       |
| **State Sensing & Determinism**     | **14 / 28** hooks, **3 / 28** seeded | Ad-hoc globals (`window.__game`, `window.__chromatic`, `window.__checkers3d`, etc.) in 14 games; `?seed=` in `aol`, `mineminer`, `wordsearch`                                                 | No uniform read-only observation interface for bots; 14 games have no state hook; 25 games lack `?seed=` for repeatable A/B tuning comparisons.                                                                    |
| **Fair Playtest Bots & Telemetry**  |              **0 / 28**              | Some games have internal opponent AI or solver helpers (`3d-checkers`, `bridges`, `wordsearch`)                                                                                               | No Playwright-driven fair player bots, no human-skill profiles (reaction delay, bounded lookahead, error rate), and no multi-trial statistical harness.                                                            |
| **Playtest Reports & Config Links** |              **0 / 28**              | `DemoReport` renders video, `.srt`/`.vtt`, notes, commands, and WebP screenshots                                                                                                              | Reports have no playtest metric tables, no difficulty-curve charts, no anomaly diagnostics, and no clickable **Play This Config** links (`?difficulty=...&seed=...&level=...`) tied to each screenshot/experiment. |

### Per-Archetype Game Inventory

| Archetype                                  | Games                                                                                                                                                          |                Difficulty Standard                 |                    E2E Demo Kit                     | Existing Hook / `?seed=`                                                                                                          | Fair Bot & Sensing Strategy                                                                                                                                |
| :----------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------: | :-------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Turn-Based Strategy & Board (5)**        | `3d-checkers`, `bridges`, `marching-orders`, `tic-tac-mole`, `aol`                                                                                             |                       5 / 5                        |                        5 / 5                        | `__checkers3d`, `__ticTacMole`; `?seed=` in `aol`                                                                                 | Read visible board & legal moves; play via depth-limited heuristic / minimax with skill-scaled blunder rate & thinking cadence.                            |
| **Grid, Logic & Math Puzzles (7)**         | `0x800`, `arithmatic-dynamics`, `chromatic-tetris`, `gemdoku`, `iso-match`, `mineminer`, `number-crush`                                                        |                       7 / 7                        |                        7 / 7                        | `__chromatic`, `__gemdoku`, `__isoMatch`, `__numberCrush`; `?seed=` in `mineminer`                                                | Read visible cells/targets only (never hidden mines or unrevealed queue); use human-like heuristic evaluation + bounded lookahead.                         |
| **Word & Vocabulary (3)**                  | `wordsearch`, `troggle`, `wheres-wordy`                                                                                                                        |                       3 / 3                        |                        3 / 3                        | `__game`, `__WHERES_WORDO__`; `?seed=` in `wordsearch`                                                                            | Read visible letter grid & prompt; scan using grade-appropriate vocabulary frequency ceiling + realistic scan speed.                                       |
| **Real-Time Arcade, Physics & Action (9)** | `angry-cannons`, `chromatic-balls`, `chromatic-breakout`, `chromatic-dash`, `chromatic-invaders`, `pent-crawler`, `squirrely`, `stereo-arcade`, `tomb-crawler` |                       9 / 9                        |           8 / 9 (`pent-crawler` missing)            | `__angryCannons`, `__CHROMATIC_BALLS__`, `__chromatic`, `__chromaticDash`, `__CHROMATIC_INVADERS__`, `__PENT_CRAWLER__`, `__game` | Poll visible entity positions/velocities at 15–30 Hz; apply human reaction latency (180–350 ms) + motor/aim jitter; drive real keyboard/mouse/drag inputs. |
| **Creative, Sandbox & Special Input (4)**  | `chromatic-fishes`, `spacelike-knots`, `xmas-cookies`, `vocal_parkour`                                                                                         | 2 / 4 (`spacelike-knots`, `vocal_parkour` missing) | 2 / 4 (`chromatic-fishes`, `vocal_parkour` missing) | `__CHROMATIC_FISHES__`                                                                                                            | Objective-driven interaction bots; for `vocal_parkour`, add an opt-in simulated pitch/frequency input adapter (no mic hardware needed in CI).              |

---

## 2. End-to-End Architecture

Treat each **(game, difficulty, level/mode, seed)** tuple as a reproducible, linkable **experiment configuration** that flows from headless statistical benchmarking into tuning analysis and narrated HTML reports:

```mermaid
flowchart LR
    A["Game + difficultyConfig.js<br/>(?difficulty= & ?seed= & ?level=)"] --> B["Read-Only Sensor Bridge<br/>(window.__cognotikPlaytest)"]
    B --> C["Fair Simulated Player Bot<br/>(Playwright Real Inputs + Human Skill Profile)"]
    C --> D["Batch Statistical Runner<br/>(DEMO_VIDEO=0, N seeded trials / tier)"]
    D --> E["Telemetry & Diagnostics<br/>(results.jsonl, summary.json, anomaly flags)"]
    E --> F["Difficulty Tuning Loop<br/>(Adjust difficultyConfig.js & Re-verify)"]
    E --> G["Narrated Playtest Episode<br/>(DEMO_VIDEO=1 + @cognotik/e2e-demo-kit)"]
    G --> H["Outputs:<br/>video.mp4 + .srt/.vtt + HTML Report<br/>(Charts, Screenshots & Live Config Links)"]
    H -. "One-click launch<br/>(?difficulty=...&seed=...&level=...)" .-> A
```

---

## 3. Detailed Technical Plan

### Phase 1 — Read-Only Observation Contract & Fairness Rules

**Objective:** Give Playwright bots reliable, low-maintenance perception of visible game state without fragile pixel scraping—while strictly enforcing **no cheating**.

1. **Fairness / No-Cheating Boundary (Hard Rules):**
   - **Allowed (Sensory & Reproducibility Conveniences):**
     - Exposing a **read-only** snapshot of what a human player can see on screen (visible board/grid cells, active entity positions/velocities, score, lives, timer, current level/mode, active difficulty parameters, game phase: `title | playing | paused | won | lost`).
     - Supporting `?seed=<string|int>` for deterministic RNG so before/after tuning runs can be compared on identical boards/waves.
     - Supporting `?difficulty=<id>` and game-specific level/mode URL params (e.g., `?level=`, `?mode=`) so every tested configuration is directly linkable.
     - Providing a clean simulated-input shim only where hardware is unavailable in headless Chromium (specifically simulated audio pitch/volume for `vocal_parkour`).
   - **Strictly Forbidden (Cheating):**
     - Exposing hidden information (unrevealed mine positions in `mineminer`, hidden word coordinates in `wordsearch`, future unshown RNG piece queues, opponent hidden state).
     - Calling internal win/score/damage/teleport methods or mutating game state directly.
     - Bypassing input rate limits, animation locks, or physics constraints—all gameplay actions must go through genuine Playwright `keyboard`, `mouse`, pointer-drag, or UI button interactions.

2. **Standardized Read-Only Bridge (`window.__cognotikPlaytest`):**
   - Each game exposes a lightweight, standalone-safe read-only adapter (preserving git submodule hygiene—no runtime imports from `/js/`):

     ```ts
     interface CognotikPlaytestAdapter {
       version: 1;
       gameId: string;
       getConfig(): {
         difficultyId: string; // e.g. 'grade-5', 'grade-10', 'insane'
         levelOrMode?: string; // e.g. 'level-3', 'classic'
         seed?: string;
         params: Record<string, unknown>; // snapshot of getDifficultyConfig()
         shareUrl: string; // relative URL with ?difficulty=&seed=&level=
       };
       getPhase(): 'title' | 'playing' | 'paused' | 'won' | 'lost';
       getMetrics(): {
         score: number;
         elapsedMs: number;
         lives?: number;
         moves?: number;
         progress?: number; // 0..1 completion fraction
         mistakes?: number;
         custom?: Record<string, number | string | boolean>;
       };
       getVisibleState(): unknown; // archetype-specific visible board/entities
     }
     ```

   - Existing hooks (`window.__chromatic`, `window.__checkers3d`, `window.__game`, etc.) remain untouched for backward compatibility and can back `window.__cognotikPlaytest`.

---

### Phase 2 — Fair, Skill-Calibrated Simulated Player Bots

**Objective:** Build Playwright player agents that represent **reasonable human skill** rather than superhuman optimal solvers, so win rates and clear times meaningfully distinguish difficulty levels.

1. **Standardized Human Skill Profiles:**
   Every game's bot accepts a `skillProfile` parameter (defaulting to `average` for primary calibration):

   | Profile       | Purpose                                                 | Behavioral Constraints                                                                                                                                                                                                    |
   | :------------ | :------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
   | **`novice`**  | Validates `grade-3`..`grade-5` accessibility            | Higher reaction latency (320–450 ms), shallow lookahead (1-ply / greedy), higher aim/timing jitter, elementary vocabulary/math ceiling, occasional suboptimal choices (15–20% noise).                                     |
   | **`average`** | **Primary calibration benchmark** (`grade-6`..`hard`)   | Realistic reaction latency (200–280 ms), 2-ply tactical lookahead, moderate aim/timing precision, standard vocabulary/math fluency, 5–10% slip rate.                                                                      |
   | **`skilled`** | Validates `very-hard` and `insane` fairness/solvability | Fast human reaction (140–180 ms), deeper heuristic search (3–4 ply), tight aim precision, full vocabulary/math fluency, minimal slips (1–3%) — must confirm `insane` is hard yet **empirically winnable** (>0% win rate). |

2. **Archetype Bot Patterns (Reusable Primitives in `e2e-demo-kit`):**
   - **Real-Time Arcade / Reflex Loop (`runRealtimeBot`):** Polls `getVisibleState()` on a fixed human-perception tick (e.g., 50–100 ms), adds reaction-delay buffering (acts on state from `t - reactionMs`), computes target paddle/player position or firing vector with Gaussian motor jitter, and holds/releases real Playwright keys or moves the pointer smoothly.
   - **Turn-Based / Grid Puzzle Loop (`runTurnBot`):** Reads visible board, generates legal moves from visible state only, scores candidate moves with a domain heuristic + skill-scaled temperature/noise, pauses briefly (`thinkMs` when paced, minimal when fast-benchmarking), and clicks/presses the chosen move.
   - **Word / Math Educational Bot:** Filters candidate words by word-frequency tier or solves arithmetic expressions with a time-per-operation model proportional to operand complexity, so `grade-3` vs. `grade-10` cognitive load is reflected in realistic clear times and timeout rates.
   - **Safety Watchdogs:** Every bot run enforces a hard max-duration / max-moves cap and detects **stagnation/softlocks** (no score or board-state change for $T$ seconds) so broken levels fail cleanly with a `softlock` termination reason instead of hanging CI.

---

### Phase 3 — Two-Mode Execution: Statistical Sweeps & Narrated Playtest Demos

**Objective:** Separate high-throughput statistical data collection from paced video recording while keeping both driven by the exact same bot code and configuration URLs.

1. **Mode A — Fast Statistical Playtest Suite (`npm run playtest:bench` / `DEMO_VIDEO=0`):**
   - Runs headless Playwright across a **calibration matrix**:
     - Default ladder sample: `['grade-3', 'grade-5', 'grade-7', 'grade-10', 'hard', 'very-hard', 'insane']` (or all 11 levels on demand via `--all-levels`), plus game-specific modes/stages where applicable.
     - $N$ deterministic seeds per configuration (e.g., `N = 10` for quick iteration, `N = 30` for publication-grade confidence intervals) across parallel Playwright workers.
   - Emits per-game artifacts under `games/<game>/demo/playtest/`:
     - `results.jsonl` — one record per trial (`gameId`, `difficultyId`, `levelOrMode`, `seed`, `skillProfile`, `outcome`: `won | lost | timeout | softlock`, `score`, `elapsedMs`, `moves`, `progress`, `mistakes`, `configUrl`, `params`, `timestamp`).
     - `summary.json` — aggregated statistics per `(difficultyId, levelOrMode, skillProfile)`: win rate (with Wilson 95% CI), median/IQR score, median/p90 time, average progress on loss, softlock count, and automated **calibration diagnostics**.
     - `screenshots/` — key mid-game and end-of-game WebP snapshots for representative trials.

2. **Mode B — Narrated Playtest Analysis Episode (`npm run playtest:report` / `DEMO_VIDEO=1`):**
   - Built on `@cognotik/e2e-demo-kit` (`defineEpisode`, `DemoNarrator`, `DemoReport`, `DemoTimeline`), following the same standards as `e2e/demos/*.spec.ts`.
   - Reads `summary.json` and runs **live, paced, cursor-visible showcase clips** of the bot playing 3–4 contrasting configurations (e.g., `grade-3`, `grade-10` [Normal], `hard`/`insane`, plus any flagged anomaly level).
   - Narration script explains:
     1. What the bot is doing and how it perceives the game fairly.
     2. Live comparison of how gameplay pacing/mechanics shift across difficulties.
     3. Summary of the statistical findings (win rate curve, score/time trends, and any tuning anomalies or verified fixes).
   - Produces under `games/<game>/demo/playtest/`:
     - `video.mp4` (H.264/AAC + embedded subtitles), `video.srt`, `video.vtt`.
     - `index.html` — self-contained, themed, readable HTML analysis report.

---

### Phase 4 — Difficulty Curve Analysis & Empirical Tuning Loop

**Objective:** Turn raw playtest numbers into concrete, actionable `difficultyConfig.js` improvements and verify every tuning change empirically.

1. **Target Empirical Calibration Envelopes:**
   Use consistent cross-game targets (adjustable per archetype, e.g., endless high-score arcade games use survival time / wave reached instead of binary win rate):

   | Tier                      | `novice` Bot Target | `average` Bot Target | `skilled` Bot Target | Expected Experience                                              |
   | :------------------------ | :-----------------: | :------------------: | :------------------: | :--------------------------------------------------------------- |
   | **`grade-3` – `grade-5`** |     80–95% win      |     95–100% win      |       100% win       | Approachable, forgiving, clear margin on timers/lives            |
   | **`grade-6` – `grade-8`** |     55–75% win      |      80–95% win      |     95–100% win      | Steady ramp; mistakes cost progress but rarely end runs abruptly |
   | **`grade-10` (Normal)**   |     25–45% win      |    **60–75% win**    |      85–95% win      | Balanced default arcade challenge                                |
   | **`hard`**                |      5–20% win      |    **35–50% win**    |      65–80% win      | Requires focused play; noticeably tighter than Normal            |
   | **`very-hard`**           |      < 5% win       |    **15–30% win**    |      40–60% win      | Expert challenge with narrow margins                             |
   | **`insane`**              |       0% win        |    **0–10% win**     |    **10–30% win**    | Extreme but **empirically fair and winnable**                    |

2. **Automated Anomaly Detection (Computed in `summary.json`):**
   - **Monotonicity Inversion (`INVERSION`):** Higher difficulty rank shows a significantly higher win rate or lower clear time than a lower rank (e.g., `hard` easier than `grade-10`).
   - **Flat Plateau (`PLATEAU`):** Adjacent tiers show statistically indistinguishable win rate, score, and duration (knobs aren't moving the needle).
   - **Unwinnable Cliff (`UNWINNABLE`):** `skilled` bot records 0% wins across all seeds (broken timer, impossible spawn rate, or unsolvable puzzle generator).
   - **Runaway / Softlock (`SOFTLOCK` / `TIMEOUT`):** Any trial hits the stagnation watchdog or exceeds reasonable session length.
   - **Baseline Drift (`BASELINE_MISCALIBRATED`):** `grade-10` (Normal) sits far outside the 60–75% `average`-bot envelope (e.g., >95% trivial or <25% brutal).

3. **Closed-Loop Tuning Workflow:**
   1. Run baseline benchmark (`playtest:bench`) → inspect flagged anomalies in `demo/playtest/index.html`.
   2. Adjust `games/<game>/src/difficultyConfig.js` (e.g., recalibrate `interpolateDifficulty` endpoints, timer curves, AI depth, or spawn rates).
   3. Re-run `playtest:bench` on the **exact same seeds** and save a `before` vs. `after` delta in `summary.json`.
   4. Re-render the narrated video & HTML report (`playtest:report`) showing the verified calibrated curve.

---

### Phase 5 — Extending `@cognotik/e2e-demo-kit` for Playtest Reports & Config Links

**Objective:** Reuse and extend `Games/packages/e2e-demo-kit` so every game's playtest report shares the exact same polish, ThemeCAD theming, and zero duplicated report code.

1. **Extend `DemoReport` (`packages/e2e-demo-kit/src/report.ts`):**
   - **Playtest Telemetry Primitives:**
     - `demo.attachPlaytestSummary(summary)` — embeds the structured `summary.json` into the report manifest and renders:
       - **Executive Calibration Verdict Banner** (Pass / Needs Tuning + count of detected anomalies).
       - **Difficulty Ladder Table** (Tier, Skill Profile, Trials, Win Rate ± CI, Median Score, Median Time, Avg Progress, Anomalies, and a direct **Play Config** link).
       - **Inline Zero-Dependency SVG Charts** (Win Rate vs. Difficulty, Median Score/Time vs. Difficulty, plus optional Before/After tuning overlay) styled with ThemeCAD CSS variables (`--tt-*` / `themes.css`).
   - **First-Class Configuration Action Bar on Every Screenshot & Experiment Row:**
     - Auto-capture `window.__cognotikPlaytest.getConfig()` inside `demo.capture(page, slug, caption, opts)`.
     - Render under each screenshot:
       - **Play This Config** (`<a href="../../index.html?difficulty=...&seed=...&level=...">`) — opens the exact difficulty, level, and seed in a fresh tab.
       - **Parameter Pills** — concise badges showing the active difficulty knobs (e.g., `difficulty: hard`, `ballSpeed: 1.18x`, `paddle: 112px`, `lives: 2`, `seed: cal-07`).
       - **Copy Config JSON / URL** button.
   - **Standalone Readability:**
     - Embed spoken narration lines alongside each video chapter/screenshot section as clean readable prose so the HTML report works equally well as a written engineering/design document or a narrated video walkthrough.
     - Automatically close any open section on `startSection()` so section status badges accurately report `N/N passed`.

2. **Site-Wide Integration:**
   - Add a **Playtest & Difficulty Report** link to `Games/scripts/generate-seo-pages.cjs` (`companion/<game>/index.html`) and `demo/series/index.html` whenever `games/<game>/demo/playtest/index.html` exists.
   - Add a repo-level aggregator script (`scripts/build-playtest-dashboard.ts`) that reads every `games/*/demo/playtest/summary.json` and generates a unified `Games/demo/playtest-dashboard.html` comparing calibration health across all 28 games.
   - Extend `Games/run-demo-series.sh` (or add `Games/run-playtest-suite.sh`) with `--bench-only` and `--report` flags.

---

## 4. Phased Implementation Roadmap

### Milestone 1 — Shared Infrastructure & 3-Archetype Pilot

1. Extend `Games/packages/e2e-demo-kit` with:
   - `playtest.ts` (shared `CognotikPlaytestAdapter` types, human-skill profile helpers, reaction-delay/jitter utilities, stagnation watchdog, Wilson CI & anomaly detector).
   - Upgraded `report.ts` (playtest summary tables, inline SVG difficulty-curve charts, auto-captured **Play This Config** action bar + parameter pills, inline narration transcript).
2. Implement `window.__cognotikPlaytest`, `?seed=`, fair bots, statistical sweeps, and narrated playtest reports on **3 pilot games** covering distinct archetypes:
   - `chromatic-breakout` (Real-Time Arcade / Physics)
   - `mineminer` (Grid Logic Puzzle — already has `?seed=`)
   - `3d-checkers` (Turn-Based 3D Strategy — already has `window.__checkers3d`)
3. Perform one full **measure → diagnose → tune `difficultyConfig.js` → re-verify** cycle on the 3 pilots to validate the entire pipeline end-to-end.

### Milestone 2 — Puzzle, Math & Word Games (10 Games)

- `0x800`, `arithmatic-dynamics`, `chromatic-tetris`, `gemdoku`, `iso-match`, `number-crush`, `wordsearch`, `troggle`, `wheres-wordy`, `bridges`
- Add `window.__cognotikPlaytest` + `?seed=` + fair heuristic/vocabulary bots → run sweeps → tune `difficultyConfig.js` → generate narrated playtest videos & HTML reports.

### Milestone 3 — Real-Time Arcade, Physics & 3D Action Games (8 Games)

- `angry-cannons`, `chromatic-balls`, `chromatic-dash`, `chromatic-invaders`, `squirrely`, `stereo-arcade`, `tomb-crawler`, `pent-crawler` (also add standard `e2e/` demo series for `pent-crawler`)
- Implement reaction-bounded real-time bots → run sweeps → tune speed/spawn/timer curves → generate narrated playtest videos & HTML reports.

### Milestone 4 — Strategy, Sandbox & Parity Gaps (7 Games)

- `marching-orders`, `tic-tac-mole`, `aol`, `xmas-cookies`, `chromatic-fishes` (finish `e2e/`), `spacelike-knots` (add 11-level difficulty standardization), `vocal_parkour` (add 11-level difficulty standardization, simulated pitch input shim, and `e2e/`).
- Run sweeps → tune → generate narrated playtest videos & HTML reports.

### Milestone 5 — Site-Wide Calibration Dashboard & CI Regression Checks

1. Build `scripts/build-playtest-dashboard.ts` to aggregate all 28 `summary.json` files into a single cross-arcade calibration overview with direct links to every game's HTML report and live configurations.
2. Surface playtest reports in `companion/<game>/index.html` via `scripts/generate-seo-pages.cjs`.
3. Add a fast CI smoke target (`npm run playtest:smoke`, 2–3 seeds on `grade-3`, `grade-10`, `insane` with `DEMO_VIDEO=0`) to catch future difficulty regressions, softlocks, or unwinnable changes automatically.

---

## 5. Definition of Done (Per Game)

- [ ] **Fair State Sensing & Reproducibility:** Game exposes read-only `window.__cognotikPlaytest` (zero hidden-info leaks, zero state mutation) and honors `?difficulty=`, `?seed=`, and relevant level/mode query params.
- [ ] **No-Cheat Simulated Player:** Playwright bot plays exclusively through real browser inputs with realistic human reaction delay, bounded lookahead, and skill profiles (`novice`, `average`, `skilled`).
- [ ] **Empirical Telemetry:** `demo/playtest/results.jsonl` and `summary.json` record multi-seed win rate, score, duration, progress, and softlock counts across the difficulty ladder.
- [ ] **Verified Difficulty Curve:** Any `INVERSION`, `PLATEAU`, `UNWINNABLE`, or `SOFTLOCK` anomalies are resolved in `src/difficultyConfig.js` and confirmed via re-run on matching seeds.
- [ ] **Narrated Playtest Video:** `demo/playtest/video.mp4` (+ `.srt`, `.vtt`) demonstrates the fair bot across contrasting difficulties and explains the empirical findings, probing valid with `ffprobe`.
- [ ] **Readable, Config-Linked HTML Report:** `demo/playtest/index.html` presents the video, readable transcript, difficulty-curve charts, statistical tables, clean WebP screenshots, parameter pills, and working **Play This Config** links that open the exact tested configuration in a fresh tab.
