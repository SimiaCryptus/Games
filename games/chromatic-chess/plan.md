# Chromatic Chess — Detailed Design, Engine & Research Plan

> **Game ID:** `chromatic-chess`  
> **Title:** Chromatic Chess  
> **Category:** Strategy · Board Game · AI Research Lab  
> **Stack:** Rust Core Engine (`chromatic-core` / `chromatic-ai`) → Native CLI/TUI + WebAssembly (Web Worker) · Static-Site PWA (Vanilla ESM, Zero-Bundler) · Dual 2D (SVG/Canvas) & 3D (Three.js) Renderers · ThemeCAD (OKLab `ChromaticGraph`) · Tartlet Procedural Audio  
> **Sibling Architecture:** [`3d-checkers`](../3d-checkers/) · [`chromatic-tetris`](../chromatic-tetris/) · [`chromatic-breakout`](../chromatic-breakout/) · [`chromatic-balls`](../chromatic-balls/)  
> **Standards Alignment:** [`docs/game-standards.md`](../../docs/game-standards.md) · [`docs/difficulty-standard.md`](../../docs/difficulty-standard.md) · [`docs/ux-standards.md`](../../docs/ux-standards.md) · [`docs/dev-experience.md`](../../docs/dev-experience.md) · [`docs/theme-standardization-strategy.md`](../../docs/theme-standardization-strategy.md)

---

## 1. Vision & Design Pillars

**Chromatic Chess** is a colorful, deeply customizable chess and chess-variant platform in the Cognotik **Chromatic** series. It pairs a lush, perceptually balanced visual experience with a serious, high-performance Rust chess engine that runs identically in two worlds:

1. **Browser Static-Site PWA** (via WebAssembly in a Web Worker): instant, zero-install, offline-capable play with live switching between a high-clarity **2D tactical board** and a sculpted **3D chromatic board**.
2. **Native High-Performance CLI & TUI**: a multi-threaded Rust binary for playing strong opponents in the terminal, running large-scale automated self-play experiments to measure **variant balance, drama, and playability**, and **genetically evolving AI personality genomes**.

### Core Pillars

1. **Dual 2D & 3D Views — Usability Meets Spectacle:**
   - **2D Mode ("Usable"):** Crisp orthographic board with razor-sharp chromatic silhouettes, coordinate labels, threat/mobility overlays, move arrows, and instant drag-or-click ergonomics — ideal for speed chess, deep calculation, and large $10 \times 10$ / $12 \times 12$ boards.
   - **3D Mode ("Prettier"):** Procedural Three.js sculpted chessmen with OKLab chromatic sheen, beveled glowing tiles, parabolic piece-lift animations, capture particle bursts, and smooth orbit/preset cameras.
   - Both views bind to the exact same immutable engine state and hot-swap seamlessly mid-game (`V` key or toolbar toggle).
2. **Data-Driven Custom Boards & Exotic Pieces:**
   - Arbitrary rectangular boards from $5 \times 5$ up to $16 \times 16$ (256 squares) with symmetric officer layouts around a Royal center + Pawn ranks, plus seeded Chess960-style randomized variant generation.
   - Composable, Betza-inspired piece movement definitions supporting classic chess alongside exotic fairy pieces (**Amazon**, **Chancellor**, **Archbishop**, **Archer**, **Empress**, **Marshal**, **Jester**, and custom JSON definitions).
3. **One Rust Engine Everywhere:**
   - A single Cargo workspace compiles to native multi-threaded binaries (Rayon + `ratatui` TUI) and `wasm32-unknown-unknown` for the browser PWA, guaranteeing 100% rule parity between CLI experiments and web play.
4. **Tunable & Evolvable AI Personalities:**
   - Instead of a monolithic evaluation function, the AI is driven by a compact, human-readable **Personality Genome** (32 bounded genes controlling material biases, king-attack aggression, mobility, pawn structure, trade aversion, and contempt).
   - Opponents exhibit distinct styles (*Berserker*, *Fortress*, *Sniper*, *Trickster*, *Grandmaster*) — and the CLI can evolve new champions via Genetic Algorithms + SPSA and export them directly to the browser.
5. **Scientific Variant Lab:**
   - Built-in automated playtesting computes Cameron Browne–inspired game-quality metrics (**Balance**, **Decisiveness**, **Drama**, **Skill Gradient**, **Pacing**, **Branching Factor**, **Piece Dominance**) so designers and players can objectively evaluate custom board sizes, layouts, and exotic rosters.
6. **Future-Ready Topology Abstraction:**
   - Board geometry is decoupled behind a Rust `Topology` trait so future revisions can add **Hexagonal Chess** (axial `(q, r)` grids), **16×16 Hexadecimal Boards**, **Federation Chess** (multi-faction/asymmetric armies), and **Online Multiplayer** without rewriting the search core.

---

## 2. System Architecture Overview

```mermaid
flowchart TB
    subgraph RustWorkspace["Rust Cargo Workspace (engine/)"]
        Core["chromatic-core<br/>Board, Topology, Betza MoveGen,<br/>Rules, Zobrist, FEN-X / PGN-X"]
        AI["chromatic-ai<br/>PVS Alpha-Beta, TT, Quiescence,<br/>Personality Genome Evaluator"]
        Lab["chromatic-lab<br/>Self-Play Arena, Balance Metrics,<br/>GA / SPSA Genome Evolution"]
        WASM["chromatic-wasm<br/>wasm-bindgen API (single-threaded)"]
        CLI["chromatic-cli<br/>Native Binary: TUI (ratatui) +<br/>bench / analyze / evolve (Rayon)"]
    end

    Core --> AI
    AI --> Lab
    AI --> WASM
    Lab --> CLI
    AI --> CLI

    subgraph WebPWA["Browser Static-Site PWA (src/ + index.html)"]
        Worker["Web Worker (src/ai/worker.js)<br/>Loads chromatic_wasm.wasm"]
        Controller["GameController (src/game/controller.js)<br/>Authoritative State, History, Clock, URL Sync"]
        View2D["2D Renderer (src/render/view2d.js)<br/>Crisp SVG/Canvas + Threat Overlays"]
        View3D["3D Renderer (src/render/view3d.js)<br/>Three.js Sculpted Pieces + Orbit Camera"]
        Color["ThemeCAD + ChromaticGraph<br/>11 OKLab Palettes + Tension Drift"]
        Audio["Tartlet Soundtrack + Web Audio SFX"]
    end

    WASM -. "wasm-pack build --target web" .-> Worker
    Worker <--> Controller
    Controller --> View2D
    Controller --> View3D
    Controller --> Color
    Controller --> Audio
```

### Static-Site PWA Compatibility Note
- The browser WASM module runs inside a **standard Web Worker** with zero `SharedArrayBuffer` requirement, avoiding `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` header constraints on static hosts (GitHub Pages, S3/CloudFront, Cognotik Games hub).
- Prebuilt WASM artifacts (`wasm/chromatic_wasm.js` + `wasm/chromatic_wasm_bg.wasm`) are generated by `./build` and cached by the PWA Service Worker for instant offline play.
- A lightweight fallback flag allows unit testing the JS UI layer cleanly even when running pure Node tests.

---

## 3. Board Representation, Custom Layouts & Variant Rules

### 3.1 Arbitrary Board Geometry ($W \times H$ up to $16 \times 16$)

Standard 64-bit bitboards break as soon as a board exceeds $8 \times 8$. To support both compact blitz boards ($5 \times 5$, $6 \times 6$) and grand/hexadecimal boards ($10 \times 8$, $10 \times 10$, $12 \times 10$, up to $16 \times 16 = 256$ squares) without sacrificing search speed:

- **Fixed-Width 256-bit Bitboards (`Bitboard([u64; 4])`):**
  - Supports every board where $W \cdot H \le 256$ (and $W, H \le 16$) with zero heap allocation, `Copy` semantics, and SIMD-friendly bitwise ops (`&`, `|`, `^`, `trailing_zeros`).
  - Precomputed board-mask `valid_squares: Bitboard` clips all shifts/rays cleanly to the active $W \times H$ rectangle.
- **Hybrid Mailbox (`[Option<Piece>; 256]`):**
  - $O(1)$ piece lookup by square index `sq = rank * W + file` for fast capture detection, rendering, and Betza ray stepping.
- **Precomputed Attack Tables per `(W, H)` Configuration:**
  - When a variant initializes, the engine precomputes leaper attack bitboards and directional ray bitboards for every square `0..W*H`, making move generation and check detection near-instant for any custom board size.
- **Incremental Zobrist Hashing (`u64`):**
  - Deterministic PRNG table keyed by `(square, color, piece_type_id)` plus side-to-move, castling rights, en passant file, and Jester last-moved-piece state.

### 3.2 Symmetric Officer Layout System

As described in [`idea.md`](./idea.md), custom boards are defined cleanly by a **symmetric officer layout** paired with a standard Royal center and Pawn front line:

- **Layout Specification (JSON / Compact Notation):**
  - Specify width $W \in [5, 16]$, height $H \in [5, 16]$, and a **half-rank motif** or full back-rank string.
  - **Even Width ($W = 2k$):** Central pair is `Q K` (Queen + King on files $k-1, k$), flanked symmetrically on both wings by $k-1$ officers (e.g., for $W=10$: `[R, N, B, C, Q, K, A, B, N, R]` or mirrored `[R, N, C, B, Q, K, B, C, N, R]`).
  - **Odd Width ($W = 2k+1$):** King sits on the center file $k$, flanked by symmetric officer pairs (e.g., for $W=7$: `[R, N, B, K, B, N, R]` or with Queen on rank 2 / asymmetric royal offset).
  - **Pawn Ranks:** Full rank of Pawns on rank $2$ (White) and rank $H-1$ (Black). On tall boards ($H \ge 10$), Pawns optionally gain a configurable initial multi-step (`pawn_init_step = min(3, max(1, (H - 4) / 2))`, defaulting to 2 on $H=8$ and 3 on $H \ge 10$) with generalized en passant along every skipped square.
  - **Generalized Castling (Chess960 / FRC Rules):**
    - Castling works on any board width $W \ge 6$: the King slides toward a designated corner/wing Rook (typically 2 squares on $W=8$, or `castle_stride = max(2, W / 4)` on wider boards), and the Rook jumps to the inner adjacent square, provided all traversed squares are empty and unattacked.
  - **Promotion Rules:**
    - Reaching the opponent's back rank promotes a Pawn to any non-Royal piece present in the variant's active roster (or a curated promotion pool defined by the variant).

### 3.3 Curated Built-In Presets & Seeded Randomizer

| Preset ID | Size | Officer Layout (White Back Rank) | Signature Flavor |
| :--- | :---: | :--- | :--- |
| **`classic`** _(Default)_ | $8 \times 8$ | `R N B Q K B N R` | Standard FIDE chess (satisfies Cognotik `classic-mode` standard). |
| **`mini-blitz`** | $6 \times 6$ | `R N Q K N R` | Fast, sharp 3-minute tactical battles; low branching factor. |
| **`capablanca`** | $10 \times 8$ | `R N A B Q K B C N R` | Classic 10-file grand variant with **Archbishop** (`BN`) & **Chancellor** (`RN`). |
| **`grand-chromatic`** | $10 \times 10$ | `R N A B Q K B C N R` (+ rank-2 guard) | Expansive 100-square battlefield with 3-step opening pawns. |
| **`exotic-citadel`** | $12 \times 10$ | `R N M B A Q K C B J N R` | Full exotic showcase: Marshal, Archbishop, Chancellor, Jester, Amazon promotion. |
| **`amazon-duel`** | $8 \times 8$ | `R N B Z K B N R` | Replaces Queen with the fearsome **Amazon** (`QN`) for explosive tactics. |
| **`chess960`** | $8 \times 8$ | Seeded Fischer Random (960 positions) | Eliminates opening memorization while keeping standard pieces. |
| **`chromatic-random`** | Custom $W \times H$ | Seeded symmetric generator (`?seed=...`) | Samples exotic + standard pieces within a target material-density budget, guaranteeing bishop color-parity and non-trivial opening mobility. |

### 3.4 Extended Notation (FEN-X & PGN-X)

- **FEN-X:** Extends standard FEN with an optional header prefix `[W x H; roster=...]` when non-standard, multi-character or case-coded piece symbols (`A` Archbishop, `C` Chancellor, `Z` Amazon, `H` Archer, `E` Empress, `M` Marshal, `J` Jester), and Jester's `last_moved` state field. Standard $8 \times 8$ games serialize to 100% valid standard FEN.
- **PGN-X:** Standard algebraic notation with `[Variant "..."]`, `[Board "WxH"]`, `[FEN "..."]`, and `[GenomeWhite "..."]` / `[GenomeBlack "..."]` tags for reproducible game archives and CLI experiment logs.

---

## 4. Data-Driven Exotic & Fairy Piece System

### 4.1 Composable Movement Engine (Betza-Inspired Atoms)

Rather than hardcoding piece logic in giant `match` blocks, every piece type is defined as a declarative `PieceDef` struct compiled into fast bitboard/ray lookup tables at game setup:

```rust
pub struct PieceDef {
    pub id: PieceId,
    pub code: char,              // e.g., 'Z' (Amazon), 'C' (Chancellor), 'J' (Jester)
    pub name: String,
    pub base_value_cp: i32,      // Prior material value in centipawns (refined by AI/CLI lab)
    pub is_royal: bool,          // Must be protected from checkmate
    pub atoms: Vec<MoveAtom>,    // Union of movement capabilities
    pub traits: PieceTraits,     // Special flags (PawnRules, MimicEmpty, RangedShot, etc.)
}

pub enum MoveAtom {
    Leaper { dx: u8, dy: u8, mode: MoveMode },          // e.g., Knight (1,2), King (1,0)+(1,1), Camel (1,3)
    Rider  { dx: u8, dy: u8, max_dist: u8, mode: MoveMode }, // e.g., Rook (1,0,inf), Bishop (1,1,inf)
    Hopper { dx: u8, dy: u8, max_dist: u8, mode: MoveMode }, // e.g., Xiangqi Cannon (leaps 1 screen to capture)
    Rifle  { dx: u8, dy: u8, max_dist: u8 },            // Captures at range without moving (optional Archer trait)
}
```

### 4.2 Exotic Piece Roster & Disambiguation

In [`idea.md`](./idea.md), several brainstormed exotic pieces overlap with classical fairy chess synonyms (e.g., historically *Chancellor*, *Empress*, and *Marshal* all denote Rook+Knight, while "Queen + Bishop" or "Rook + Bishop" are equivalent to a Queen, and "Rook + Knight + Bishop" is equivalent to an Amazon). Below is a clean, **non-redundant** canonical roster that preserves every name and spirit from `idea.md` while ensuring every piece has a distinct tactical identity:

| Piece | Code | Canonical Movement (Betza) | Approx. Value | Tactical Identity & Design Note |
| :--- | :---: | :--- | :---: | :--- |
| **King** | `K` | 1-step any direction (`K`) | $\infty$ | Royal target; generalized castling. |
| **Queen** | `Q` | Orthogonal + diagonal rider (`RB`) | ~900 cp | Classical apex slider. |
| **Rook** | `R` | Orthogonal rider (`R`) | ~500 cp | Open-file powerhouse. |
| **Bishop** | `B` | Diagonal rider (`B`) | ~330 cp | Long-range color-bound sniper. |
| **Knight** | `N` | `(1,2)` leaper (`N`) | ~320 cp | Unblockable fork specialist. |
| **Pawn** | `P` | Forward step + diagonal capture (`fmWfcF`) | 100 cp | Scalable opening push & promotion. |
| **Amazon** | `Z` | **Queen + Knight (`QN`)** | ~1250 cp | Ultimate apex piece; can force mate with King alone. Best balanced on $10 \times 10$+ boards or 1-per-side symmetric duels. |
| **Chancellor** | `C` | **Rook + Knight (`RN`)** | ~880 cp | Classic Capablanca heavy piece; lethal orthogonal + fork mating nets. |
| **Archbishop** | `A` | **Bishop + Knight (`BN`)** | ~780 cp | Classic Capablanca compound; attacks both color complexes via Knight leaps. |
| **Archer** | `H` | **Diagonal slider (move) + Ranged Diagonal Shot (`mB` + `Rifle(1,1,3)`)** | ~650 cp | *Disambiguated from redundant Q+B:* moves silently along diagonals and can **shoot** an enemy up to 3 squares away diagonally without leaving its perch (giving a true ranged "archer" feel!). |
| **Empress** | `E` | **Rook + Short-Diagonal (`R` + `B2`) + Hopper-Rook capture** | ~720 cp | *Disambiguated from redundant R+B (=Q):* commands files/ranks like a Rook, steps 2 squares diagonally, and can leap over a single friendly/enemy screen orthogonally to capture (Xiangqi-Cannon hybrid). |
| **Marshal** | `M` | **Short-Queen (range 3) + Knight (`Q3` + `N`)** | ~760 cp | *Disambiguated from redundant R+N+B (=Amazon):* agile midfield commander with Knight leaps and 3-square omnidirectional reach — ferocious in skirmishes without breaking board-wide balance on $8 \times 8$. |
| **Jester** | `J` | **Void-Mimic (`MimicFriendlyEmpty`) + 1-step King capture (`cK`)** | ~540 cp | Faithful to *"any piece in empty space"*: may move to **any empty square** reachable by *any* friendly piece type currently on the board (fluidly teleporting/repositioning along friendly movement geometry), while capturing only by adjacent 1-step contact (or optional *Chameleon* mode: mimics the opponent's last moved piece). |

> **Custom Piece Builder:** Because all pieces are data-driven `PieceDef` entries, players and researchers can toggle any piece on/off, tweak max range or movement atoms, or load custom JSON piece definitions in both CLI and browser.

---

## 5. Rust AI Engine, Personality Genomes & Genetic Evolution

### 5.1 Search Architecture (`chromatic-ai`)

Built for high nodes-per-second across arbitrary board sizes and fairy pieces:

- **Iterative Deepening + Principal Variation Search (PVS)** with aspiration windows.
- **Transposition Table (TT):** Fixed-size lock-free/bucketed table (configurable MB in CLI; default 16 MB in WASM Worker) storing Zobrist key, depth, score, bound flag (`EXACT`, `LOWER`, `UPPER`), and best move.
- **Move Ordering:** TT move → MVV-LVA captures (using dynamic genome piece values) → Killer moves (2 slots/ply) → Countermove heuristic → History heuristic table.
- **Quiescence Search:** Resolves captures, promotions, and checks at leaf nodes with delta pruning and Static Exchange Evaluation (SEE) approximation so exotic long-range pieces don't suffer horizon-effect blunders.
- **Pruning & Extensions:** Null-Move Pruning (disabled in zugzwang-prone pawn endgames), Late Move Reductions (LMR), Futility Pruning, and Check Extensions.
- **Time Management:** Soft/hard millisecond budgets + node-count caps (essential for deterministic, hardware-independent CLI benchmarks and genetic tournaments).

### 5.2 Tunable Personality Genome ($\vec{g} \in \mathbb{R}^{32}$)

The evaluation function is a **Tapered Evaluation** (blending Middlegame and Endgame scores smoothly by remaining non-pawn material phase $\phi \in [0, 1]$) parameterized directly by a JSON-serializable `PersonalityGenome`:

| Gene Group | Genes (Bounded Floats / Centipawns) | Strategic Effect |
| :--- | :--- | :--- |
| **Material Multipliers** (7) | `w_pawn`, `w_knight`, `w_bishop`, `w_rook`, `w_queen`, `w_exotic_compound`, `w_exotic_special` | Governs piece preferences (e.g., Knight-lover vs. Bishop/Rider-lover, exotic hoarding vs. trading). |
| **Mobility & Space** (5) | `mobility_mg`, `mobility_eg`, `center_control`, `flank_expansion`, `piece_activity` | Rewards active squares, central dominance, and dynamic piece placement. |
| **King Safety & Aggression** (6) | `king_shelter`, `king_open_file_pen`, `king_attack_weight`, `queen_tropism`, `exotic_tropism`, `check_bonus` | Balances fortress defense against all-out king-hunt attacks. |
| **Pawn Structure** (5) | `passed_pawn_mg`, `passed_pawn_eg`, `doubled_pen`, `isolated_pen`, `pawn_storm_attack` | Controls structural discipline vs. reckless pawn-storm sacrifices. |
| **Tactical & Trade Style** (5) | `trade_bias` (positive = seek trades when ahead/even, negative = keep tension), `pair_bonus`, `open_file_rider`, `outpost_leaper`, `pin_skewer_weight` | Differentiates simplifying technicians from sharp tacticians. |
| **Search & Psychology** (4) | `contempt_cp` (draw aversion), `aggression_asymmetry` (weights own threats higher than opponent's), `risk_tolerance`, `tempo_bonus` | Shapes psychological feel: fearless gambiteer vs. clinical grinder. |

#### Dynamic Piece-Square Tables (Board-Size Agnostic)
Because board dimensions $W \times H$ vary dynamically, static $8 \times 8$ PSTs won't work. Instead, the engine synthesizes **normalized procedural PSTs** on startup for any $(W, H)$ using radial center-distance $r(f, rk)$, advancement fraction $y \in [0, 1]$, and edge/corner proximity — scaled directly by the genome's `center_control`, `pawn_storm_attack`, and `king_shelter` genes!

#### Built-In Playable Personalities

1. **Grandmaster** *(Balanced Baseline)* — Harmonious material, safety, and mobility weights; low contempt.
2. **Berserker** *(Gambit Aggressor)* — High `king_attack_weight`, `pawn_storm_attack`, `contempt_cp`, and `aggression_asymmetry`; happily sacrifices pawns for open lines against the King.
3. **Iron Fortress** *(Positional Wall)* — High `king_shelter`, `pawn_structure`, and positive `trade_bias`; grinds down overextended attacks into winning endgames.
4. **Chromatic Sniper** *(Hypermodern Rider)* — Elevates Bishops, Archers, Empresses, and `mobility_mg` / `open_file_rider`; dominates long diagonals and open lanes.
5. **Chaos Trickster** *(Tactical Skirmisher)* — Elevates Knights, Marshals, and Jesters, negative `trade_bias` (keeps maximum pieces on board), high `risk_tolerance`.
6. **Evolved Champion** *(CLI Export)* — Loaded from the top Pareto-optimal genome produced by `chromatic-cli evolve` for the active variant.

### 5.3 Genetic Evolution Pipeline (`chromatic-cli evolve`)

Running natively with Rayon across all CPU cores, the evolution lab discovers strong and stylistically distinct genomes for **any** custom board size or exotic piece set:

1. **Population Initialization:** Seed $N = 32\text{–}64$ genomes around sensible priors (or existing archetypes) with bounded Gaussian jitter.
2. **Parallel Tournament Evaluation:**
   - Swiss-system or round-robin mini-tournaments using **fixed node budgets** (e.g., 25,000 nodes/move) so results are fast, reproducible, and CPU-jitter-free.
   - Pairs play **color-swapped** games from a balanced set of opening plies (preventing first-mover bias).
   - Compute Elo ratings via **Bradley-Terry MLE** (with 95% confidence intervals).
3. **Multi-Objective Fitness:**
   $$\text{Fitness}(g) = w_{\text{elo}}\,\widehat{\text{Elo}}(g) + w_{\text{style}}\,\text{StyleMatch}(g, \tau) + w_{\text{div}}\,\text{Novelty}(g)$$
   - Supports **Pure Strength** mode ($w_{\text{elo}} = 1$) to find optimal piece values and weights for an exotic variant.
   - Supports **Personality Niche** mode (e.g., evolve the highest-Elo genome whose average game length is $< 45$ moves and sacrifice rate exceeds target $\tau$).
4. **Selection, Crossover & Mutation:**
   - Elitism (preserve top 15% unchanged) + Tournament selection ($k=3$).
   - **BLX-$\alpha$ Blend Crossover** ($\alpha = 0.3$) across continuous genes + adaptive Gaussian mutation with hard safety clamps (e.g., ensuring `w_queen > w_rook > w_pawn > 0` unless explicitly unlocked).
5. **Optional SPSA Fine-Tuning (`--method spsa`):**
   - After global exploration with GA, run Simultaneous Perturbation Stochastic Approximation around the winning genome to polish raw playing strength with only 2 matches per step.
6. **Artifacts:** Writes `generation_log.csv`, Elo progression summary, and `best_genome.json` (directly importable into the browser PWA).

---

## 6. Native CLI, TUI & Variant Balance Research Lab

### 6.1 Native CLI Subcommands (`chromatic-cli`)

```bash
# 1. Play interactively in the terminal (truecolor ANSI Chromatic TUI via ratatui)
chromatic-cli play --variant capablanca --personality berserker --difficulty hard

# 2. Watch AI vs. AI live in TUI with real-time eval bar & PV
chromatic-cli watch --variant exotic-citadel --white berserker --black fortress --nodes 40000

# 3. Run automated Variant Balance & Playability experiment across multiple boards/rosters
chromatic-cli analyze --variants classic,mini-blitz,capablanca,exotic-citadel \
                      --games 200 --nodes 30000 --threads 8 --out reports/balance.json

# 4. Genetically evolve AI personalities for a custom board/piece configuration
chromatic-cli evolve --variant exotic-citadel --population 40 --generations 25 \
                     --style aggressive --nodes 20000 --out genomes/citadel_aggro.json

# 5. Perft & engine verification
chromatic-cli perft --variant classic --depth 5
```

### 6.2 Variant Challenge, Playability & Balance Metrics

Inspired by Cameron Browne's evolutionary game-design metrics (*Ludii* / *Yavalath* evaluation framework), `chromatic-cli analyze` simulates $N$ self-play and mismatched-depth games per candidate variant and reports:

| Metric | Mathematical Definition | Ideal Target Band | What It Diagnoses |
| :--- | :--- | :---: | :--- |
| **First-Mover Balance ($B$)** | $\text{WhiteScore} = W_{\text{win}} + 0.5 D$ | $0.48 \text{–} 0.56$ | Detects excessive White first-move tempo or forced opening wins. |
| **Decisiveness ($D$)** | $1 - \text{DrawRate}$ | $0.65 \text{–} 0.92$ | Catches "draw death" (too few attacking tools or overly fortified boards). |
| **Drama / Lead Volatility ($\Delta$)** | Mean count & amplitude of win-probability swings $> 15\%$ during plies $10\text{–}60$ | Moderate–High | Separates tense knife-edge games from boring snowball blowouts. |
| **Skill Gradient ($S$)** | Win score of `depth=4` (or `40k nodes`) vs. `depth=2` (or `5k nodes`) | $0.75 \text{–} 0.95$ | Verifies the variant rewards deeper calculation rather than luck or instant traps. |
| **Pacing / Game Length ($L$)** | Median plies & IQR (interquartile range) | $40 \text{–} 110$ plies | Flags trivial $<16$-ply scholar's-mate traps or exhausting $200+$-ply grinds. |
| **Branching Factor ($\bar{b}$)** | Mean legal moves per non-terminal ply | $22 \text{–} 65$ | Measures cognitive load and search-tree explosion on large/exotic boards. |
| **Piece Dominance Entropy ($H_P$)** | Normalized Shannon entropy of captures & checks across piece types | $> 0.70$ | Detects broken exotic pieces (e.g., an unchecked Amazon doing 70% of all work). |
| **Composite Playability Index** | Weighted harmonic combination of $B, D, \Delta, S, L, H_P$ | $0 \text{–} 100$ | Ranks randomized or candidate layouts to automatically curate the best variants! |

---

## 7. Dual 2D & 3D Rendering & Chromatic Visuals

### 7.1 2D Tactical View (`src/render/view2d.js`)
- **Crisp Vector Board:** Responsive SVG/Canvas grid that scales cleanly for any $W \times H$ aspect ratio (rectangular $10 \times 8$ or square $8 \times 8$, $12 \times 12$) with file/rank coordinates (`a..p`, `1..16`).
- **Custom Chromatic Piece Glyphs:** Distinct, high-contrast SVG silhouettes for all standard and exotic pieces (Amazon crowned star-horse, Chancellor rook-knight crest, Archbishop mitre-knight, Archer bow-chevron, Empress spire-cannon, Marshal baton-shield, Jester tri-point bell) with dual-tone OKLab fill + stroke so White and Black armies remain unmistakable under every ThemeCAD palette.
- **Tactical Overlays (Toggleable):**
  - Last-move highlight, legal-move dots & capture rings, check halo.
  - Right-click drag **annotation arrows** & square highlights (Lichess-style).
  - Optional **Attack / Control Heatmap** (subtle chromatic tint showing White vs. Black square pressure) and live **Evaluation Bar**.

### 7.2 3D Chromatic View (`src/render/view3d.js`)
- Built with the repo's shared Three.js module (`../../lib/three/three.module.js`, zero external CDN fetches).
- **Procedural Sculpted Chessmen:** LatheGeometry bases + distinctive extruded/geometric tops for every standard and exotic piece (no heavy external `.glb` downloads, instant PWA load, crisp specular rim highlights).
- **Chromatic Board & Lighting:** Beveled light/dark tiles with subtle emissive borders, dynamic tile glow for legal moves/captures, soft shadows, and parabolic lift-and-land move animations (plus shatter/dissolve particle bursts on capture, honoring `prefers-reduced-motion`).
- **Camera Presets & Ergonomics:**
  - Smooth damped OrbitControls (right-drag or two-finger rotate, scroll zoom).
  - One-click camera presets: **Player Angle** (default $48^\circ$ elevation), **Cinematic Low**, **Overhead 3D** (near-top-down), and **Flip Board** (`F`).
  - Accurate raycast hover/click & drag-to-square picking with elevated ghost preview on target tile.

### 7.3 Chromatic Color System (ThemeCAD + OKLab)
Following [`chromatic-breakout`](../chromatic-breakout/theme.themecad.js) and [`docs/theme-standardization-strategy.md`](../../docs/theme-standardization-strategy.md):

- **11 ThemeCAD-Solved Palettes (`theme.themecad.js`):** `mainMenu`, `synthwave`, `hydroZone`, `jungleBiome`, `rosewood`, `amberCrt`, `solstice`, `newGame`, `questLog`, `powerUp`, and `hardcoreMode` — compiled via `npm run solve:theme` and `npm run solve:paths` into `tokens.css`, `themes.js`, and `theme-paths.js`.
- **Board & Army Semantic Tokens:**
  - `--color-square-light`, `--color-square-dark`, `--color-board-frame`
  - `--color-piece-white`, `--color-piece-white-stroke`, `--color-piece-black`, `--color-piece-black-stroke`
  - `--color-move-legal`, `--color-move-capture`, `--color-last-move`, `--color-check-alert`, `--color-exotic-aura`
  - Strict WCAG contrast constraints solved in OKLab so pieces always pop against both light and dark squares.
- **Live `ChromaticGraph` Modulation (`src/color/chromaticGraph.js`):**
  - Gently glides along same-polarity OKLab edges as game phase shifts from Opening → Middlegame → Endgame.
  - Tactical surges (Check, Queen/Exotic capture, Promotion) pulse `--color-accent` / `--color-check-alert` cleanly.
  - **Spectrum** dropdown + **Lock Theme** (`?lockTheme=1`) + `cognotik:theme` site sync.

---

## 8. Adaptive Procedural Audio (Tartlet + Web Audio SFX)

Following [`chromatic-breakout/src/audio/audioManager.js`](../chromatic-breakout/src/audio/audioManager.js):

- **Deferred Gesture Unlock:** Zero Web Audio initialization until first pointer/key interaction.
- **Adaptive Tartlet Soundtrack (`audio/soundtrack.tartlet` + `<tartlet-player>`):**
  - Contemplative, crystalline ambient-chamber synth groove that evolves with board tension.
  - Batched 5Hz parameter updates (`energy`, `tension`, `space`, `arpMix`) driven by evaluation swing, check state, piece count (endgame sparseness), and clock urgency.
- **Procedural `SfxEngine` (`src/audio/sfxEngine.js`):**
  - Tactile wooden/crystal click on move, deeper resonant thud + harmonic shimmer on capture, twin-step slide on castling, metallic alert chord on Check, ascending fanfare on Promotion and Checkmate, subtle tick on low clock.
- **Site-Wide Sync:** Integrates with `cognotik:audio` mute/volume events and exposes the **Synth** drawer.

---

## 9. 11-Level Difficulty Calibration (Orthogonal to Personality)

Fully compliant with [`docs/difficulty-standard.md`](../../docs/difficulty-standard.md) via `src/difficultySync.js` + `src/difficultyConfig.js`, anchored at **`grade-10` (Normal)**. Difficulty controls **calculation strength & mistake rate**, while Personality controls **playing style**:

| Parameter | `grade-3` (G3) | `grade-6` (G6) | `grade-10` (Normal) | `hard` | `very-hard` | `insane` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Search Depth Cap** | `1` | `2` | **`4`** | `6` | `8` | `12` |
| **Node Budget / Move** | `300` | `2,000` | **`15,000`** | `60,000` | `200,000` | `800,000` |
| **Think Time Cap (ms)** | `150` | `400` | **`1,000`** | `2,000` | `3,500` | `6,000` |
| **Root Eval Jitter (cp)** | `240` | `95` | **`25`** | `8` | `0` | `0` |
| **Blunder Probability** | `0.45` | `0.15` | **`0.00`** | `0.00` | `0.00` | `0.00` |
| **Tactical Hint / Threat Map** | Auto-shown | Optional | **Optional** | Off by default | Off | Disabled |
| **Undo / Takeback** | Unlimited | Unlimited | **Unlimited** | 3 / game | 1 / game | Disabled |

> **Pedagogical Clarity:** Younger players (`grade-3`..`grade-6`) see hanging-piece warnings and clear legal-move guides while facing a forgiving AI that still expresses its chosen Personality (e.g., an approachable *Berserker* that attacks boldly but misses deep tactics).

---

## 10. UX, Controls, URL Settings & Platform Standards

### 10.1 Controls & Ergonomics

- **Mouse / Touch:** Click-to-select + click-to-move **and** smooth drag-and-drop in both 2D and 3D views; right-click drag arrows in 2D; orbit/pinch-zoom in 3D.
- **Keyboard Shortcuts:**
  - `V` — Toggle 2D / 3D view
  - `F` — Flip board orientation
  - `Z` / `Ctrl+Z` — Undo move (when permitted by difficulty)
  - `H` — Request AI Hint (highlights best move arrow)
  - `N` — New Game / Variant Setup drawer
  - `M` — Mute audio · `Esc` — Close modal/drawer or deselect piece · `?` — Help & Exotic Piece Reference
- **Exotic Piece Inspector:** Hovering or tapping any exotic piece in the setup drawer or on the board opens a crisp mini-board preview showing its exact movement/capture pattern.

### 10.2 Linkable URL Settings (`src/urlSettings.js`)

All settings sync bidirectionally via `history.replaceState` (omitting defaults, preserving `?theme=`, `?mute=`, `?sound=`):
- `?view=2d|3d` (default: `3d` on desktop WebGL-capable devices, graceful `2d` fallback)
- `?variant=classic|mini-blitz|capablanca|grand-chromatic|exotic-citadel|amazon-duel|chess960|chromatic-random` (default: `classic`)
- `?size=WxH` (custom dimensions, e.g., `?size=10x8`)
- `?seed=<int>` (deterministic seed for Chess960 / Chromatic Random)
- `?opponent=ai|human|ai-vs-ai` (default: `ai`)
- `?personality=grandmaster|berserker|fortress|sniper|trickster|custom` (default: `grandmaster`)
- `?difficulty=<id>` (default: `grade-10`)
- `?lockTheme=1` · `?fen=<encoded>` (shareable board positions)

### 10.3 Cognotik Standards Compliance
- Top-left `<cognotik-game-bar>` clearance (`--cognotik-safe-left`, `--cognotik-safe-top`), strict `100dvh` layout, zero scrollbars, no persistent game title inside gameplay HUD.
- `prefers-reduced-motion: reduce`, `:focus-visible` keyboard navigation, `touch-action: none` on active board canvas.
- Deterministic test hook `window.__CHROMATIC_CHESS__` exposing board state, legal moves, view mode toggle, deterministic move execution, and AI trigger for Playwright E2E tests and narrated demo capture.

---

## 11. Repository & File Layout

```text
Games/games/chromatic-chess/
├── index.html                      # Main PWA shell, HUD, Variant/Genome drawers, <tartlet-player>
├── style.css                       # 100dvh layout, --cognotik-safe-* clearance, responsive 2D/3D stage
├── app.webmanifest                 # Standalone PWA manifest
├── sw.js                           # Offline-first Service Worker (caches JS, CSS, WASM, audio)
├── entry.json                      # Cognotik catalog metadata (tags: ["Strategy", "3D & Voxel"])
├── COGNOTIK.md                     # Player-facing guide (jargon-free, 60–180 lines)
├── README.md                       # Developer & CLI quickstart, Cargo/WASM build guide
├── plan.md                         # This document
├── idea.md                         # Original concept notes
├── catalog-display.js              # Custom 3D catalog backdrop for Cognotik Games hub
├── theme.themecad.js               # 11-palette ThemeCAD OKLab specification
├── tokens.css / themes.js / theme-paths.js / theme-boot.js
├── logo.svg / favicon.svg / favicon-32.png / apple-touch-icon.png
├── package.json                    # Web scripts, eslint, prettier, playwright, wasm build hooks
├── setup / serve / build / test / check
├── audio/
│   └── soundtrack.tartlet          # Adaptive ambient-tactical procedural soundtrack
├── vendor/
│   └── tartlet-player.mjs          # Vendored Tartlet Web Component
├── wasm/                           # Prebuilt wasm-pack output (served statically by PWA)
│   ├── chromatic_wasm.js
│   └── chromatic_wasm_bg.wasm
├── engine/                         # Rust Cargo Workspace
│   ├── Cargo.toml                  # Workspace manifest
│   ├── chromatic-core/             # Bitboard256, Topology trait, Betza MoveGen, Rules, FEN-X, PGN-X
│   │   └── src/ (lib.rs, bitboard.rs, topology.rs, piece.rs, board.rs, movegen.rs, layout.rs, fen.rs)
│   ├── chromatic-ai/               # PVS Alpha-Beta, TT, Quiescence, Tapered Eval, PersonalityGenome
│   │   └── src/ (lib.rs, search.rs, tt.rs, eval.rs, genome.rs, presets.rs)
│   ├── chromatic-lab/              # Parallel Self-Play Arena, Balance Metrics, GA & SPSA Evolution
│   │   └── src/ (lib.rs, arena.rs, metrics.rs, bradley_terry.rs, evolve.rs, spsa.rs, report.rs)
│   ├── chromatic-wasm/             # wasm-bindgen bridge for Web Worker
│   │   └── src/lib.rs
│   └── chromatic-cli/              # Native CLI + ratatui Chromatic TUI
│       └── src/ (main.rs, tui.rs, cmd_play.rs, cmd_analyze.rs, cmd_evolve.rs)
├── src/                            # Browser Frontend (Vanilla ESM)
│   ├── main.js                     # Entrypoint, input wiring, HUD, drawers, URL sync
│   ├── urlSettings.js              # Bidirectional URLSearchParams helper
│   ├── difficultySync.js / difficultyConfig.js
│   ├── ai/
│   │   ├── worker.js               # Dedicated Web Worker hosting chromatic-wasm
│   │   └── engineClient.js         # Promise-based async RPC client + cancel/ponder control
│   ├── game/
│   │   ├── controller.js           # Authoritative UI GameController, history, clocks, PGN-X export
│   │   ├── variants.js             # Frontend metadata, preset catalog, exotic piece reference
│   │   └── genomes.js              # Built-in personality presets + JSON import/export UI state
│   ├── color/
│   │   ├── oklab.js / chromaticGraph.js / themeSync.js
│   ├── audio/
│   │   ├── audioManager.js / audioSync.js / sfxEngine.js
│   └── render/
│       ├── view2d.js               # Crisp SVG/Canvas 2D board, piece glyphs, arrows, heatmaps
│       ├── view3d.js               # Three.js sculpted 3D board, animations, orbit camera, raycasting
│       └── pieceGeometry.js        # Procedural Lathe/Extrude 3D meshes for standard & exotic pieces
├── tests/                          # JS unit tests + Playwright E2E specs
└── e2e/ & demo/                    # Narrated demo series scripts & captured media
```

---

## 12. Phased Implementation Roadmap & Verification

### Phase 1 — Rust Core Engine (`chromatic-core`) & Perft Verification
- Initialize Cargo workspace under `engine/`.
- Implement `Bitboard256`, `Topology` trait (`RectGrid`), data-driven `PieceDef` / Betza movement compiler, `Board` with make/unmake + incremental Zobrist hashing, generalized castling, scalable en passant, and FEN-X/PGN-X serialization.
- Implement all standard pieces plus **Amazon**, **Chancellor**, **Archbishop**, **Archer**, **Empress**, **Marshal**, and **Jester**, along with the symmetric layout generator and curated presets.
- **Exit Criteria:** `cargo test` passes 100% of classic chess Perft benchmarks (depths 1–5 on Kiwipete and starting position) plus unit tests for every exotic piece, custom $6 \times 6$ / $10 \times 8$ / $12 \times 10$ board, generalized castling, and Jester mimic rules.

### Phase 2 — Rust AI (`chromatic-ai`), Personality Genomes & Native CLI/TUI (`chromatic-cli`)
- Implement iterative-deepening PVS Alpha-Beta, Transposition Table, Quiescence Search, move ordering (MVV-LVA, killers, history), Null-Move, and LMR.
- Implement `PersonalityGenome` (32 bounded genes), dynamic board-size-agnostic PST synthesis, tapered evaluation, and the 5 named archetypes (*Grandmaster*, *Berserker*, *Iron Fortress*, *Chromatic Sniper*, *Chaos Trickster*).
- Build `chromatic-cli` with `ratatui` truecolor TUI (`play` / `watch`) and `perft`.
- **Exit Criteria:** AI reliably solves Mate-in-2/3 tactical suites on both classic and exotic boards; distinct personalities show measurable behavioral divergence in self-play (e.g., Berserker averages higher king-attack & shorter games than Iron Fortress).

### Phase 3 — Native Variant Lab & Genetic Evolution (`chromatic-lab`)
- Implement Rayon-parallel self-play arena, Bradley-Terry Elo solver, and Browne-inspired metrics (*Balance*, *Decisiveness*, *Drama*, *Skill Gradient*, *Pacing*, *Branching Factor*, *Piece Dominance Entropy*).
- Implement multi-objective Genetic Algorithm + optional SPSA fine-tuner (`chromatic-cli evolve`) with JSON genome export and CSV/Markdown report output.
- **Exit Criteria:** Run a real baseline experiment comparing `classic`, `mini-blitz`, `capablanca`, and `exotic-citadel`, plus a 10-generation evolution run producing a verified stronger/stylized genome JSON.

### Phase 4 — WASM Bridge & Browser PWA with 2D + 3D Views
- Build `chromatic-wasm` (`wasm-pack build --target web`), wire `src/ai/worker.js` and `src/ai/engineClient.js`.
- Build `src/render/view2d.js` (crisp SVG/Canvas board, exotic glyphs, arrows, threat map, drag-and-drop) and `src/render/view3d.js` + `pieceGeometry.js` (Three.js procedural sculpted pieces, arc animations, orbit camera, raycasting) with seamless `V`-key live switching.
- Implement Variant Setup drawer (board size, symmetric layout builder, seeded randomizer, exotic piece inspector) and Personality/Genome tuner drawer (sliders + JSON import/export).
- **Exit Criteria:** Zero-frame-drop 60fps UI while WASM AI searches in the Web Worker; smooth mid-game 2D ↔ 3D toggling on both $8 \times 8$ and $12 \times 10$ boards; offline PWA loads cleanly from Service Worker cache.

### Phase 5 — ThemeCAD, Tartlet Audio, Difficulty & Cognotik Standards
- Author `theme.themecad.js` (11 OKLab palettes) and wire `ChromaticGraph` + `themeSync.js`.
- Author `audio/soundtrack.tartlet` (validated with `check` / `sanity`) and wire `audioManager.js`, `audioSync.js`, and `sfxEngine.js`.
- Wire 11-level difficulty (`difficultySync.js`, `difficultyConfig.js`), bidirectional URL settings (`urlSettings.js`), `<cognotik-game-bar>` clearance, `entry.json`, `COGNOTIK.md`, `README.md`, `logo.svg`, favicons, and `catalog-display.js`.
- **Exit Criteria:** `./check` passes (Cargo tests, WASM build, ESLint, Prettier, ThemeCAD, Tartlet, JS tests) and `npm run standards:check -- --only=chromatic-chess` passes from the `Games` root.

### Phase 6 — Playwright E2E Verification & Narrated Demo Series
- Write `tests/e2e.spec.js` testing boot, 2D/3D toggle, legal/illegal moves, exotic piece captures, custom board size & URL persistence, AI response via Web Worker, personality switching, and zero console errors.
- Record a narrated multi-episode Playwright demo series showcasing: (1) Classic Chromatic Chess in 2D & 3D, (2) Exotic Pieces & Custom Board Builder, (3) AI Personalities & Evolved Genomes, and (4) Themes, Synth Audio & Difficulty Tiers.

---

## 13. Future Revisions Roadmap (Post-v1 Architecture Hooks)

The v1 engine is explicitly structured to unlock the future expansions noted in [`idea.md`](./idea.md) without architectural rewrites:

1. **Hexagonal & 16×16 Hexadecimal Chess:**
   - **Hexagonal Chess (Gliński / McCooey / Shafran):** Implement `HexGrid` behind `chromatic-core`'s `Topology` trait using axial coordinates $(q, r)$ packed into `Bitboard256` (Gliński's 91-cell hex board fits comfortably inside 256 bits), with 3-axis orthogonal riders, 6-axis diagonal riders, and hex-tile 2D/3D renderers.
   - **16×16 Hexadecimal Boards:** Already natively supported by `Bitboard256` (`[u64; 4]`); only requires UI zoom/pan support in 2D/3D and a curated 16-file grand roster.
2. **Federation Chess (Multi-Faction / Asymmetric Armies):**
   - Generalize `Side` from a 2-value enum to a `FactionId` + coalition/diplomacy table so armies with completely different exotic rosters (e.g., *Classical FIDE* vs. *Exotic Citadel* vs. *Jester Guild*, or 3–4 player team alliances) can battle under shared or asymmetric victory conditions — balanced directly via `chromatic-cli analyze`.
3. **Online Multiplayer:**
   - Follow [`docs/multiplayer-guide.md`](../../docs/multiplayer-guide.md): lightweight WebRTC / WebSocket room codes, deterministic PGN-X move synchronization, spectator links, correspondence play, and per-variant Elo leaderboards.
