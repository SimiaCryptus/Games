# Grade-Level Calibration Guide (Grades 3–10 & Challenge Tiers)

Use these concrete domain templates when mapping a Cognotik game's mechanics onto the canonical 11-level difficulty scale (`grade-3`..`grade-10` [Normal], `hard`, `very-hard`, `insane`).

Always treat **`grade-10` (Normal)** as the anchor that preserves the game's existing default balance, then calibrate downward to `grade-3` (US ages 8–9) and upward to `insane`.

---

## 1. Arithmetic & Math Games (e.g., `arithmatic-dynamics`, `number-crush`, `0x800`)

| Level       | Operations & Concepts                                     | Operand Range / Target                     | Pacing & Aids                                      |
| :---------- | :-------------------------------------------------------- | :----------------------------------------- | :------------------------------------------------- |
| `grade-3`   | `+`, `−` (no negatives), `×` facts `0–10`                 | Targets `5–30`, single-digit tiles `1–9`   | Untimed or `2.2×` Normal timer; operation hints on |
| `grade-4`   | `+`, `−`, `×` (`0–12`), exact `÷`                         | Targets `10–60`, 1–2 digit operands        | `1.9×` timer; gentle spawn rate                    |
| `grade-5`   | `+`, `−`, `×`, `÷`, simple 2-step order of ops            | Targets `15–100`, simple multiples/factors | `1.6×` timer; clear feedback on near-misses        |
| `grade-6`   | Integers (mild negatives), ratios, simple powers (`2ⁿ`)   | Targets `20–144`, basic negative results   | `1.4×` timer                                       |
| `grade-7`   | Signed arithmetic, 2-step expressions, fractions/decimals | Targets `25–200`, mixed signs              | `1.25×` timer                                      |
| `grade-8`   | Exponents, roots, multi-step chains, binary/hex intros    | Targets `30–300`, 3-step expressions       | `1.15×` timer                                      |
| `grade-9`   | Multi-operator chains, modular/base arithmetic            | Targets `40–500`, tighter move budgets     | `1.05×` timer                                      |
| `grade-10`  | **Normal baseline** (full ruleset & default scoring)      | Default game targets & operand pools       | `1.0×` Normal timer & speed                        |
| `hard`      | Larger targets, tighter move limits, fewer helpful tiles  | `1.25×` target complexity                  | `0.85×` timer / `1.25×` speed                      |
| `very-hard` | Compound operations, strict precision, scarce wildcards   | `1.5×` target complexity                   | `0.70×` timer / `1.45×` speed                      |
| `insane`    | Maximum chain depth, high-speed pressure, zero undo       | `2.0×` target complexity                   | `0.55×` timer / `1.75×` speed                      |

---

## 2. Word & Vocabulary Games (e.g., `wordsearch`, `troggle`, `wheres-wordy`)

| Level       | Lexicon / Word Length                                              | Board & Directions                                                | Decoys & Distractors                      |
| :---------- | :----------------------------------------------------------------- | :---------------------------------------------------------------- | :---------------------------------------- |
| `grade-3`   | 3–5 letter high-frequency concrete words (Dolch/Fry Tier 1)        | Compact grid (`6×6` or `3×3`), horizontal & vertical forward only | Low decoy similarity; plain random filler |
| `grade-4`   | 4–6 letter everyday words                                          | `7×7` / `3×3–4×4`, H + V forward                                  | Light filler decoys                       |
| `grade-5`   | 4–7 letter words, common prefixes/suffixes                         | `8×8`, H + V + forward diagonals                                  | Mild letter-pair decoys                   |
| `grade-6`   | 5–8 letter Tier-2 academic words                                   | `9×9`, all forward directions                                     | Moderate decoy similarity                 |
| `grade-7`   | 5–9 letter words, common roots                                     | `10×10`, allow backward horizontal                                | Moderate-high decoys                      |
| `grade-8`   | 6–10 letter abstract/domain words                                  | `11×11`, all 8 directions                                         | Realistic Markov decoys (medium)          |
| `grade-9`   | 6–11 letter upper-school vocabulary                                | `12×12`, all 8 directions                                         | Realistic Markov decoys (high)            |
| `grade-10`  | **Normal baseline** (default dictionary, grid, & Markov decoy mix) | Default board & rules                                             | `1.0×` Normal decoy density & timer       |
| `hard`      | Longer min word length, uncommon words                             | Larger board or tighter timer (`0.8×`)                            | High Markov decoy density                 |
| `very-hard` | Rare vocabulary, strict min length / score threshold               | Large board, `0.65×` timer, no hints                              | Very high decoy density                   |
| `insane`    | Obscure/long targets, strict speedrun scoring                      | Max board / tightest timer (`0.5×`)                               | Maximum decoy density, zero hints         |

---

## 3. Logic, Spatial & Strategy Games (e.g., `bridges`, `3d-checkers`, `mineminer`, `marching-orders`, `tic-tac-mole`)

| Level               | Board / Puzzle Complexity                          | AI / Opponent Strength                               | Aids & Forgiveness                             |
| :------------------ | :------------------------------------------------- | :--------------------------------------------------- | :--------------------------------------------- |
| `grade-3`           | Smallest playable board; low mine/hazard density   | Random-biased or depth-1 AI with deliberate openings | Hints enabled, generous undo, safe first-click |
| `grade-4`–`grade-5` | Small–medium board; gentle density ramp            | Depth-1 AI with occasional heuristic moves           | Hints & undo available                         |
| `grade-6`–`grade-7` | Medium board; introduces 2-step tactics            | Depth-2 AI with light randomness                     | Optional hints                                 |
| `grade-8`–`grade-9` | Near-standard board; 3-step deductions             | Depth-2–3 AI, low randomness                         | Standard undo/hints                            |
| `grade-10`          | **Normal baseline** (default board, density, & AI) | Default balanced AI                                  | Standard rules                                 |
| `hard`              | Larger board / higher density                      | Strong AI (depth +1, near-zero mistakes)             | Reduced hints/undos                            |
| `very-hard`         | Expert board / tight par or move budget            | Expert AI (depth +2, tactical pruning)               | No hints                                       |
| `insane`            | Maximum board / density                            | Optimal / max-depth AI                               | No hints, no undo, strict par/timer            |

---

## 4. Arcade, Physics & Reflex Games (e.g., `chromatic-tetris`, `chromatic-breakout`, `chromatic-dash`, `squirrely`, `angry-cannons`, `tomb-crawler`, `vocal_parkour`)

Even non-educational arcade games benefit from honoring `cognotik:difficulty` so younger players who set Grade 4 on the hub can enjoy every game without hitting an immediate wall:

- **Speed / Gravity / Scroll Rate:** `interpolateDifficulty(0.55, 1.0, 1.65, level)`
- **Reaction Window / Grace Frames / Coyote Time:** `interpolateDifficulty(1.8, 1.0, 0.65, level)`
- **Lives / HP / Shield Tolerance:** `interpolateDifficulty(2.0, 1.0, 0.5, level)` (rounded, min 1)
- **Aim / Trajectory Preview Aids:** Full preview for `grade-3`..`grade-6`, partial for `grade-7`..`grade-10`, minimal/off for `hard`..`insane`.
- **Score Multiplier (optional):** Keep fair leaderboards by tagging or scaling score multipliers cleanly if the game tracks high scores per difficulty.
