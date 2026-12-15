# Chromatic Balls — Detailed Design & Implementation Plan

> **Game ID:** `chromatic-balls`  
> **Title:** Chromatic Balls  
> **Category:** Arcade & Sports Physics  
> **Tech Stack:** Static ESM (Zero-Build, Zero Runtime Dependencies) · HTML5 Canvas 2D · ThemeCAD (OKLab `ChromaticGraph`) · Tartlet Procedural Audio  
> **Sibling Architecture:** [`chromatic-breakout`](../chromatic-breakout/) · [`chromatic-dash`](../chromatic-dash/) · [`chromatic-tetris`](../chromatic-tetris/) · [`chromatic-invaders`](../chromatic-invaders/)  
> **Standards Alignment:** [`docs/game-standards.md`](../../docs/game-standards.md) · [`docs/difficulty-standard.md`](../../docs/difficulty-standard.md) · [`docs/ux-standards.md`](../../docs/ux-standards.md) · [`docs/dev-experience.md`](../../docs/dev-experience.md) · [`docs/theme-standardization-strategy.md`](../../docs/theme-standardization-strategy.md)

---

## 1. Vision & Core Concept

**Chromatic Balls** is a kinetic tabletop ball-physics mashup in the Cognotik **Chromatic** family that fuses six classic ball-and-table sports from [`idea.md`](./idea.md) into a single unified, deeply tactile 2D rigid-body simulation:

1. **Golf (Course Structure, Terrain & The Cup):** Every stage is a handcrafted tabletop "hole" with a **Par** stroke count, contoured **slopes**, **sand traps**, **felt fairways**, and a glowing **Golf Cup** with realistic speed-sensitive lip-out physics. Sinking the Cue Ball in the Cup closes the hole and multiplies your accumulated table score by your Par bonus (Hole-in-One, Eagle, Birdie, Par).
2. **Pool (Cue Aiming, English/Spin & Pockets):** Pull-back slingshot aiming with live **English (Spin)** control — topspin (follow), backspin (draw), and side-spin (curve on rail rebound). Pot chromatic **Object Balls** into corner and side **Pool Pockets** to rack up points and trigger Prism palette waves, while avoiding Cue Ball scratches.
3. **Billiards (Carom Chains & Cushion Banks):** Pure **Carom Billiards** rewards geometry even without pocketing: bouncing off felt cushions before impact awards **Bank** multipliers (`1-Rail`, `2-Rail`, `3-Cushion Carom!`), and striking multiple object balls in one stroke builds a **Carom Chain**.
4. **Bowling (Pin Racks, Cascading Pin Action & Strikes):** Triangular **Bowling Pin** racks (3-, 6-, and 10-pin) guard lanes and approaches. Pins physically topple and tumble as short-lived secondary projectiles, knocking down neighbors for authentic pin-action. Clearing a rack on its first contact scores a **STRIKE!** (bonus + next-shot multiplier); finishing it on the next stroke scores a **SPARE!**.
5. **Shuffleboard (Waxed Glide Decks, Scoring Zones & Hangers):** Low-friction waxed **Shuffleboard Decks** feature graded scoring zones (`10`, `20`, `30`, `50`) and risky **Hanger** edges. Any Object Ball or heavy **Shuffle Puck** that comes to rest inside a zone banks points — encouraging gentle touch shots and tactical bump-ins alongside power drives.
6. **Pinball (Live Flippers, Pop Bumpers, Slingshots, Spinners & Multiball):** The table stays **alive** after you shoot! Player-controlled **Flippers** (`A`/`D` or `←`/`→`), high-restitution **Pop Bumpers**, **Triangular Slingshots**, **Speed Spinners**, and **Drop Target Banks** let you bat balls back up the table mid-roll, save shots from gutters, chain combos, and unlock **Chromatic Multiball**.

All six disciplines share **one continuous physics world**, **11 ThemeCAD-solved OKLab palettes** gliding live across the `ChromaticGraph`, and an **adaptive Tartlet procedural soundtrack** that shifts seamlessly between poised aim-mode jazz/ambient pulses and high-energy pinball-rally synths.

---

## 2. Unified Shot Loop & Game Modes

### 2.1 The Three-Phase Shot Lifecycle

Rather than splitting the six sports into separate minigames, every stroke flows through one intuitive loop:

1. **Aim & Strike (Golf + Pool + Shuffleboard):**
   - When all live balls settle below `SLEEP_SPEED` ($8\text{ px/s}$), the table enters **Aim State**.
   - The player drags back from the Cue Ball (or uses keyboard angle + power controls) and optionally dials **Spin / English** (topspin, backspin, left/right curve) before releasing.
   - A live aim-guide visualizes initial trajectory (scaled by difficulty tier) and spin curvature.
2. **Live Rally (Billiards + Bowling + Pinball):**
   - Once launched, the 120Hz physics engine resolves ball-ball elastic collisions, spin-modified rail rebounds, terrain slopes/drag, pin cascades, and pinball mechanisms.
   - **Active Flippers:** At any moment while balls are moving, the player can fire left/right **Flippers** to extend the rally, rescue a ball heading for a gutter/pocket scratch, or bank a shot toward pins, pockets, or the Golf Cup.
   - **Live Callouts:** Cascading style badges (`3-Cushion Carom!`, `STRIKE!`, `Bumper ×5`, `Multiball!`, `Hanger!`) stack into a single **Stroke Combo** multiplier.
3. **Settle & Score (Shuffleboard + Golf Cup):**
   - **Cup Capture:** If the Cue Ball passes over the **Golf Cup** below `CUP_CAPTURE_SPEED` ($240\text{ px/s}$), it rattles and drops in, completing the hole. Above capture speed, it lips out with realistic radial deflection.
   - **Shuffleboard Tally:** When balls come to rest (or when the hole completes), every Object Ball and Shuffle Puck resting inside a Shuffleboard Zone scores its zone value (`10`–`50` pts, or `2×` if perched on the **Hanger** edge).
   - **Hole Summary:** Total hole score is multiplied by the **Par Multiplier**:
     - **Hole-in-One / Albatross:** `2.5×`
     - **Eagle (`-2`):** `2.0×`
     - **Birdie (`-1`):** `1.5×`
     - **Par (`E`):** `1.2×`
     - **Over Par (`+1`+):** `1.0×`

### 2.2 Game Modes

| Mode                          | URL Param                     | Structure                                                                     | Description                                                                                                                                    |
| :---------------------------- | :---------------------------- | :---------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| **Grand Circuit** _(Default)_ | _(omitted)_ / `?mode=circuit` | 10 handcrafted tables → Endless Chromatic Tour                                | Signature 6-sport campaign: progressively introduces each discipline, then blends all six into grand pinball-golf-bowling-shuffleboard tables. |
| **Par Attack**                | `?mode=par`                   | 9-hole Golf-Pool scorecard (stroke-differential scoring + trick-shot bonuses) | Emphasizes precision under Par: Strikes, 3-Cushion Caroms, and Hangers grant `-1` bonus stroke reductions on the scorecard.                    |
| **Pinball Rush**              | `?mode=arcade`                | Timed 3-minute / 3-ball arcade score attack on high-density pinball tables    | Respawning bowling pin racks, rapid Multiball drop-target resets, active flippers, and escalating combo multipliers.                           |

---

## 3. Core Physics & 6-Sport Mechanics

The entire simulation runs in canonical 2D tabletop world coordinates ($1000 \times 640$ logical units, responsive letterboxed Canvas) at a **fixed 120Hz physics step** (`dt = 1/120`, with 2–4 collision substeps for high-velocity shots so fast pinball or break shots never tunnel through thin walls, flippers, or pins).

### 3.1 Ball Dynamics, Spin (English) & Terrain (`src/engine/physics.js`, `src/engine/terrain.js`)

Each ball/puck has state `(x, y, vx, vy, spinX, spinY, radius, mass, type)`:

- **Rolling & Sliding Friction:** Acceleration opposes velocity with terrain-specific rolling drag $\mu_{\text{zone}}$:
  $$\vec{a}_{\text{drag}} = -\mu_{\text{zone}}\,g_{\text{table}}\,\hat{v}$$
  - **Felt / Fairway:** $\mu = 0.28$ (balanced pool/golf roll)
  - **Waxed Shuffleboard Deck:** $\mu = 0.08$ (long, delicate glide)
  - **Sand / Rough Trap:** $\mu = 0.95$ (heavy deceleration; strips spin)
  - **Slope / Contour Ramp:** Adds constant vector acceleration $\vec{a}_{\text{slope}} = (g_x, g_y)$ to simulate golf elevation breaks and pinball apron gravity.
- **English / Spin Physics:**
  - **Topspin / Backspin (`spinY` $\in [-1, +1]$):** On ball-ball impact, topspin imparts forward follow impulse to the Cue Ball while backspin pulls it backward (classic pool draw shot). While rolling on felt, spin decays smoothly into linear acceleration.
  - **Side-Spin (`spinX` $\in [-1, +1]$):** Produces gentle Magnus-like swerve on high-friction felt and alters **cushion rebound angle** by $\Delta\theta_{\text{rail}} = k_{\text{english}} \cdot \text{spinX}$, enabling true billiard bank control around obstacles.

### 3.2 Pool Pockets, Billiard Caroms & Scratch Rules (`src/engine/collisions.js`)

- **Elastic Ball-Ball Collisions:** Mass-weighted impulse resolution (Cue Ball `m = 1.0`, Object Ball `m = 1.0`, Heavy Shuffle Puck `m = 1.8`, Silver Multiball `m = 0.85`) with restitution $e_{\text{ball}} = 0.94$.
- **Carom & Cushion Tracking (per stroke):**
  - Each ball tracks `railHits`, `ballsHitSet`, and `caromCount` since launch.
  - **Bank Shot:** Potting an Object Ball or sinking the Cup after $\ge 1$ cushion hit awards **`Bank Shot (+150 × rails)`**.
  - **3-Cushion Carom:** Cue Ball contacts $\ge 3$ rails and $\ge 2$ distinct Object Balls in one stroke → **`3-Cushion Carom! (+400)`** + harmonic synth chord.
- **Pool Pockets:** Circular capture wells along rails with tapered jaw cushions.
  - Potting an **Object Ball** awards `150 × combo` pts (and triggers a `ChromaticGraph` wave-leap if it is a **Prism Ball**).
  - Potting the **Cue Ball** in a Pool Pocket (or falling into a **Water / Gutter Hazard**) is a **Scratch**: `+1` penalty stroke, resets the Cue Ball to the tee or last safe lie, and pauses combo escalation.

### 3.3 Bowling Pins & Cascading Topple Physics (`src/engine/pins.js`)

- **Pin Entities:** Positioned in standard triangular racks (3-pin, 6-pin, or 10-pin) or guard formations. Each pin has `state: 'standing' | 'tumbling' | 'down'`, position, radius ($9\text{px}$), and knock-over impulse threshold $J_{\text{tip}}$.
- **Pin-Action Cascade:** When struck by a ball or another tumbling pin with impulse $\ge J_{\text{tip}}$:
  1. The pin transitions to `tumbling`, receives a realistic deflected velocity vector (with slight organic jitter), and slides/spins across the lane for `0.45s`–`0.75s` with high friction.
  2. While `tumbling`, its bounding circle collides with neighboring standing pins — transmitting momentum so a clean pocket hit sends pins flying into a satisfying **STRIKE!** cascade.
  3. Once settled, pins transition to `down` (ghosted/cleared off the lane before the next stroke).
- **Bowling Scoring:**
  - Every pin knocked down: `+40 pts`.
  - **STRIKE!** (all pins in a rack downed on the first stroke that touches that rack): **`+300 pts` + `1.5×` next-stroke multiplier**.
  - **SPARE!** (remaining pins cleared on the following stroke): **`+150 pts`**.

### 3.4 Shuffleboard Decks, Pucks & Hanger Zones (`src/game/scoringZones.js`)

- **Waxed Zones:** Rectangular or radial painted zones (`10`, `20`, `30`, `50` pts) on low-friction ice/wax surfaces, often ending in a **Gutter / Pit Drop-Off**.
- **Shuffle Pucks:** Heavy, flat-bottomed chromatic discs (`m = 1.8`, low restitution $e = 0.72$) that sit on waxed lanes. Players can nudge them gently into high-value zones or use the Cue Ball to knock opponent/hazard **Blocker Pucks** off the edge.
- **Hanger Bonus:** A ball or puck resting with its center inside the top scoring zone and its outer edge overhanging the pit boundary (`distanceToEdge < radius * 0.65`) earns a **`HANGER! (2× Zone)`** badge with a shimmering rim highlight.

### 3.5 Pinball Mechanisms & Active Flippers (`src/engine/flippers.js`)

- **Swept-Capsule Flippers:**
  - Mounted in symmetric pairs (or asymmetric upper-table mini-flippers) with rest angle $\theta_{\text{rest}}$ and active angle $\theta_{\text{up}}$.
  - Pressing Left (`A` / `←` / `Z` / Left Tap) or Right (`D` / `→` / `/` / Right Tap) swings the flipper rapidly upward at angular velocity $\omega_{\text{flip}} = 24\text{ rad/s}$.
  - Collision uses exact **moving capsule-circle contact** so the ball receives the true tangential tip velocity $\vec{v}_{\text{tip}} = \omega_{\text{flip}} \times \vec{r}_{\text{contact}}$ — letting players aim shots cleanly across the table by timing early vs. late flipper hits!
  - **Anti-Cheese Balance:** Pinball bumper/spinner points within a single stroke scale smoothly with a soft fatigue curve after 12 consecutive flipper-sustained hits, keeping Par and tactical placement rewarding while still making thrilling flipper saves feel heroic.
- **Pinball Playfield Toys:**
  - **Pop Bumpers:** Circular neon mushrooms that fire an active radial kick ($v_{\text{kick}} = 380\text{ px/s}$), flash brightly, and award `+60 × combo` pts.
  - **Triangular Slingshots:** Angled elastic kicker rails that bounce balls laterally across lanes.
  - **Speed Spinners:** Pass-through rotating gates that spin proportionally to ball speed (`+15 pts` per half-revolution with rapid clicking SFX).
  - **Drop Target Banks:** Sets of 3–4 rectangular targets along a rail; knocking all down in a table triggers **Chromatic Multiball** (launches 2 silver bonus balls from a side plunger, which stay active until they drain into a pocket/gutter or settle).
  - **One-Way Gates & Boost Pads:** Pinball-style launch chutes and neon speed arrows that accelerate balls up slopes or into bowling lanes.

### 3.6 Special Chromatic Balls & Power Modifiers

| Ball / Object           | Token / Visual     | Behavior                                                                                                     |
| :---------------------- | :----------------- | :----------------------------------------------------------------------------------------------------------- |
| **Cue Ball**            | `--color-cue`      | Player-controlled striker; must enter the **Golf Cup** to finish the hole; scratches in Pool Pockets/Gutters |
| **Object Ball (Solid)** | `--color-obj-1..3` | Pot in Pool Pockets, bounce for Billiard Caroms, or park in Shuffleboard Zones                               |
| **Prism Ball**          | `--color-portal`   | Hitting or potting triggers a `ChromaticGraph` palette wave-leap and doubles active combo for 1 stroke       |
| **Heavy Shuffle Puck**  | `--color-puck`     | $1.8\times$ mass, low bounce; built for Shuffleboard decks and plowing straight through Bowling Pin racks    |
| **Nova Ball**           | `--color-warning`  | First high-speed impact unleashes a radial shockwave that scatters nearby bowling pins and object balls      |
| **Multiball Orb**       | `--color-silver`   | Spawned by Pinball Drop Targets; cannot scratch, interacts with bumpers/pins/pockets, vanishes on drain      |

---

## 4. 10-Table Grand Circuit & Endless Chromatic Tour

Clearing Table 10 transitions seamlessly into the **Endless Chromatic Tour** (Table 11+), remixing layouts with tighter Pars, faster slopes, and higher score multipliers.

| Table  | Name                    | Par | Featured Sports Blend                  | Biome Palettes                        | Signature Layout & Twist                                                                      |
| :----: | :---------------------- | :-: | :------------------------------------- | :------------------------------------ | :-------------------------------------------------------------------------------------------- |
| **1**  | **The Velvet Tee**      |  3  | Golf + Pool                            | `mainMenu` → `jungleBiome`            | Clean felt fairway, 3 Object Balls, corner pockets, gentle dogleg to the Golf Cup.            |
| **2**  | **Three-Rail Lounge**   |  3  | Pool + Billiards                       | `jungleBiome` → `rosewood`            | Diamond billiard table with central bumper island; rewards 2- and 3-cushion bank caroms.      |
| **3**  | **Alley Approach**      |  4  | Golf + Bowling                         | `rosewood` → `amberCrt`               | Waxed bowling lane with a 6-pin rack and flanking gutters guarding the elevated green.        |
| **4**  | **Wax & Hanger**        |  3  | Golf + Shuffleboard                    | `amberCrt` → `hydroZone`              | Glassy low-friction deck with `10/20/30/50` zones, Heavy Shuffle Pucks, and a cliffside Cup.  |
| **5**  | **Bumper Parlor**       |  4  | Pool + Pinball                         | `hydroZone` → `synthwave`             | Introduces **Live Flippers**, 3 neon Pop Bumpers, slingshots, and a speed spinner chute.      |
| **6**  | **Split-Pin Arcade**    |  4  | Bowling + Pinball + Billiards          | `synthwave` → `solstice`              | Two 6-pin racks fed by pinball pop bumpers; use flippers to sweep spares across the split.    |
| **7**  | **Sand & Slingshot**    |  4  | Golf + Shuffleboard + Pinball          | `solstice` → `jungleBiome`            | Contoured slopes, sand bunkers, one-way boost ramps, and a high-value shuffleboard island.    |
| **8**  | **Prism Multiball**     |  5  | Pool + Pinball + Bowling               | `jungleBiome` → `synthwave`           | 3-target Drop Bank triggers **Chromatic Multiball** right in front of a full 10-pin rack!     |
| **9**  | **The Grand Carom**     |  5  | Billiards + Shuffleboard + Golf + Pool | `synthwave` → `rosewood`              | Twin interconnected decks with bank corridors, Prism Balls, Nova Ball, and guarded Cup.       |
| **10** | **Chromatic Cathedral** |  6  | **All 6 Sports Unified**               | `solstice` → `synthwave` → `rosewood` | Full 10-pin rack, upper bumper nest, twin flipper aprons, shuffleboard bridge, pockets & Cup. |

---

## 5. Chromatic Color System (ThemeCAD + OKLab)

Following [`chromatic-breakout`](../chromatic-breakout/theme.themecad.js) and [`docs/theme-standardization-strategy.md`](../../docs/theme-standardization-strategy.md):

- **11 ThemeCAD-Solved Palettes (`theme.themecad.js`):** `mainMenu`, `synthwave`, `hydroZone`, `jungleBiome`, `rosewood`, `amberCrt`, `solstice`, `newGame`, `questLog`, `powerUp`, and `hardcoreMode` — compiled via `npm run solve:theme` and `npm run solve:paths` into `tokens.css`, `themes.js`, and `theme-paths.js`.
- **Semantic Tabletop Tokens:**
  - Core UI: `--color-canvas`, `--color-surface-1`, `--color-surface-2`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-brand`, `--color-accent`, `--color-danger`, `--color-warning`, `--color-success`.
  - Playfield Tokens: `--color-felt`, `--color-wax`, `--color-sand`, `--color-rail`, `--color-gutter`, `--color-cup`, `--color-cue`, `--color-obj-1..3`, `--color-puck`, `--color-pin`, `--color-bumper`, `--color-flipper`, `--color-zone-1..3`, `--color-portal`.
- **Live `ChromaticGraph` Modulation (`src/color/chromaticGraph.js`):**
  - Strictly same-polarity edges (preserving WCAG contrast at every frame; zero muddy mid-gray crossings).
  - **Kinetic Combo Glow:** High stroke combos (5×+) boost chroma and drift smoothly toward energetic adjacent palettes.
  - **Prism Wave-Leap:** Contacting a Prism Ball or completing a Drop Target bank triggers a smooth chromatic wave across the table.
  - **Par Pressure Warming:** Playing over Par shifts table accents subtly toward `rosewood` / `--color-warning`.
  - **User Controls:** **Spectrum** dropdown in the top bar with palette picker, **Lock Theme** toggle (`?lockTheme=1`), and high-contrast **Hardcore Mode**, synchronized with `cognotik:theme` via `src/color/themeSync.js`.

---

## 6. Adaptive Procedural Audio (Tartlet + Web Audio SFX)

Following [`chromatic-breakout/src/audio/audioManager.js`](../chromatic-breakout/src/audio/audioManager.js):

- **Deferred Gesture Unlock:** Zero Web Audio initialization until the first user click, drag, keypress, or tap.
- **Adaptive Tartlet Soundtrack (`audio/soundtrack.tartlet` + `<tartlet-player>`):**
  - **Dual-Mood Groove:** Transitions smoothly between a poised, rhythmic lounge-golf bass/rhodes pulse during **Aim State** and a bright, arpeggiated arcade-pinball groove during **Live Rally** and **Multiball**.
  - **Batched Parameter IPC:** `setParams()` batched at 5Hz (200ms) with a 60ms urgent debounce for discrete events (Strike, Hole-in-One, Multiball trigger, Prism leap), quantized and diffed to skip redundant worker messages.
  - **Gameplay → Synth Mapping:**
    - `energy` / `cutoff` ← total live ball kinetic energy + current Stroke Combo.
    - `tension` ← strokes used relative to Par + active Multiball count.
    - `space` ← opens up during delicate Shuffleboard glides and Aim mode.
    - `arpMix` ← surges when Flippers or Pop Bumpers are actively firing.
- **Procedural `SfxEngine` (`src/audio/sfxEngine.js`):**
  - **Pool/Billiards:** Crisp velocity-scaled ivory clack (bandpass impulse + resonant woody body) and muffled felt-rail thud.
  - **Golf:** Soft putter click vs. snappy driver strike; realistic hollow plastic/metal cup rattle + descending chime on sink (and tense rim-clink on lip-out).
  - **Bowling:** Multi-voice wooden pin clatter with staggered micro-delays during cascades + triumphant Strike/Spare brass chord.
  - **Shuffleboard:** Subtle filtered-noise glide shimmer on wax decks + rising bell ping when a puck locks into a scoring zone or Hanger.
  - **Pinball:** Mechanical solenoid flipper snap, electric pitched Pop Bumper thump (ascending pentatonic scale with combo), rapid spinner clicks, and Drop Target sweep fanfare.
- **Site-Wide Audio Sync:** Respects `cognotik:audio` mute/volume state (`src/audio/audioSync.js`) and exposes the **Synth** drawer button in the top bar.

---

## 7. 11-Level Difficulty Calibration

Fully compliant with [`docs/difficulty-standard.md`](../../docs/difficulty-standard.md) using standalone-safe `src/difficultySync.js` + `src/difficultyConfig.js` anchored at **`grade-10` (Normal)**:

| Parameter                         |  `grade-3` (G3)  |    `grade-6` (G6)    |    `grade-10` (Normal)    |   `hard`    |  `insane`   |
| :-------------------------------- | :--------------: | :------------------: | :-----------------------: | :---------: | :---------: |
| **Par Allowance Modifier**        |       `+2`       |         `+1`         |          **`0`**          |     `0`     |    `-1`     |
| **Aim Trajectory Preview**        | `full` (2-rail)  |   `full` (1-rail)    | **`short`** (cue + ghost) |  `minimal`  |   `none`    |
| **Cup Capture Speed Threshold**   |    `340 px/s`    |      `290 px/s`      |      **`240 px/s`**       | `200 px/s`  | `165 px/s`  |
| **Pocket & Cup Effective Radius** |     `1.25×`      |       `1.12×`        |        **`1.00×`**        |   `0.92×`   |   `0.85×`   |
| **Scratch Penalty Strokes**       |   `0` (re-tee)   | `+1` (no combo loss) | **`+1` (+ reset combo)**  |    `+1`     |    `+2`     |
| **Flipper Gap / Forgiveness**     | `0.80×` (narrow) |       `0.90×`        |        **`1.00×`**        |   `1.10×`   |   `1.20×`   |
| **Pop Bumper Kick Multiplier**    |     `0.85×`      |       `0.92×`        |        **`1.00×`**        |   `1.12×`   |   `1.25×`   |
| **Slope Gravity Strength**        |     `0.65×`      |       `0.82×`        |        **`1.00×`**        |   `1.15×`   |   `1.30×`   |
| **Bowling Pin Tip Threshold**     |     `0.75×`      |       `0.88×`        |        **`1.00×`**        |   `1.10×`   |   `1.22×`   |
| **Spin (English) Control**        | Auto-stabilized  |       Optional       |      **Full Manual**      | Full Manual | Full Manual |

> **Pedagogical Clarity:** Younger players (`grade-3`..`grade-6`) get a full **multi-bounce reflection guide** (visualizing angles of incidence/reflection and ghost-ball billiard contact points) plus generous cup capture, turning geometry and momentum conservation into an intuitive visual sandbox before tightening precision at `grade-10` (Normal).

---

## 8. UX, Controls, URL Settings & Platform Standards

### 8.1 Controls Matrix

| Action                          | Mouse / Trackpad                                | Keyboard                                        | Touch / Mobile                         |
| :------------------------------ | :---------------------------------------------- | :---------------------------------------------- | :------------------------------------- |
| **Aim & Power (Slingshot)**     | Click-drag back from Cue Ball; release to shoot | `←`/`→` aim (`Shift` fine), hold `Space` power  | Touch-drag back from Cue Ball; release |
| **Cancel Shot**                 | Right-click or drag back onto Cue Ball center   | `Esc` while charging                            | Drag back to Cue Ball center           |
| **Adjust Spin / English**       | Drag dot on compact Cue-Ball Spin Widget (HUD)  | `W`/`S` (top/backspin), `Q`/`E` (left/right)    | Drag Spin Widget dot                   |
| **Left Flipper (Live Rally)**   | Left-click (left half) or on-screen bumper pill | `A` / `←` / `Z`                                 | Left-edge Flipper touch zone           |
| **Right Flipper (Live Rally)**  | Right-click / Left-click (right half)           | `D` / `→` / `/`                                 | Right-edge Flipper touch zone          |
| **Fast-Forward Settle**         | Hold `F` / click Speed-Up icon when ball crawls | Hold `F` (`2.5×` sim speed when rolling slowly) | Hold Speed-Up pill                     |
| **Restart Hole / Pause / Help** | Toolbar buttons                                 | `R` / `P` or `Esc` / `M` (mute) / `?`           | Toolbar buttons                        |

### 8.2 Linkable URL Settings (`src/urlSettings.js`)

All configurable parameters serialize cleanly via `history.replaceState` (omitting defaults, preserving `?theme=`, `?mute=`, `?sound=`):

- `?mode=par` or `?mode=arcade` (default: `circuit`)
- `?table=1..10` (default: `1`)
- `?difficulty=<id>` (default: `grade-10`)
- `?lockTheme=1` (default: `0`)
- `?aimGuide=1` (accessibility override to force extended reflection preview at any difficulty)

### 8.3 Cognotik Standards Compliance Checklist

- **Top-Left `<cognotik-game-bar>` Clearance:** Header respects `--cognotik-safe-left` / `--cognotik-safe-top` so the collapsed `⚄ Games` pill never overlaps HUD badges; strict `100dvh` layout with zero scrollbars.
- **Compact HUD (No Persistent Title):** Top bar shows table badge (`1 · The Velvet Tee`), `Par / Stroke` counter, `Score / Combo` stats, difficulty pill, and `Restart` / `Pause` / `Sound` / `Synth` / `Spectrum` / `?` controls.
- **Reduced Motion:** Honors `prefers-reduced-motion: reduce` by disabling screen shake, bumper flash pulses, and high-frequency particle bursts.
- **Deterministic Test Hook:** Exposes `window.__CHROMATIC_BALLS__` with read-only state inspection and deterministic shot/flipper triggers for Playwright E2E tests and narrated demo capture.

---

## 9. Software Architecture & File Layout

Mirrors [`chromatic-breakout`](../chromatic-breakout/) and [`chromatic-invaders`](../chromatic-invaders/) for zero-friction maintenance, standalone GitHub Pages deployment, and Cognotik hub integration:

```text
Games/games/chromatic-balls/
├── index.html                    # Main HUD shell, <canvas>, Spin widget, <tartlet-player>, modals
├── style.css                     # 100dvh layout, --cognotik-safe-* clearance, responsive HUD
├── entry.json                    # Arcade catalog metadata (tags: ["Arcade", "Physics"])
├── COGNOTIK.md                   # Player-facing arcade guide (jargon-free, 60–180 lines)
├── README.md                     # Developer quick start, fork guide, scripts table
├── catalog-display.js            # Custom 3D catalog background decoration for hub
├── theme.themecad.js             # 11-palette ThemeCAD OKLab specification
├── tokens.css / themes.js / theme-paths.js / theme-boot.js
├── logo.svg / favicon.svg / favicon-32.png / apple-touch-icon.png
├── package.json                  # Zero runtime deps; devDeps: eslint, prettier, playwright
├── setup / serve / build / test / check
├── audio/
│   └── soundtrack.tartlet        # Adaptive lounge-to-arcade procedural soundtrack
├── vendor/
│   └── tartlet-player.mjs        # Vendored Tartlet Web Component
├── src/
│   ├── main.js                   # Entrypoint: drag-aim, flipper input, HUD, modals, URL sync
│   ├── urlSettings.js            # Declarative URL query state helper
│   ├── difficultySync.js         # Standalone-safe cognotik:difficulty protocol
│   ├── difficultyConfig.js       # 11-level calibration curves
│   ├── engine/
│   │   ├── loop.js               # Fixed-timestep (120Hz physics / rAF render) + fast-forward
│   │   ├── physics.js            # Rigid-body integration, spin/English, sleep detection
│   │   ├── collisions.js         # Sub-stepped circle-circle, circle-segment, rail English rebound
│   │   ├── flippers.js           # Swept moving-capsule flipper kinematics & impulse transfer
│   │   ├── pins.js               # Bowling pin standing/tumbling state machine & cascade physics
│   │   └── terrain.js            # Felt, wax, sand, slopes, boost pads, gutters & cup lip-out
│   ├── game/
│   │   ├── entities.js           # Ball, ShufflePuck, BowlingPin, Bumper, Flipper, Pocket, Cup
│   │   ├── scoringZones.js       # Shuffleboard zone evaluation, Hanger detection, Par scorecard
│   │   ├── tables.js             # 10 handcrafted Grand Circuit tables + Endless Tour generator
│   │   └── state.js              # Authoritative GameState machine, combos, Strikes, Multiball
│   ├── color/
│   │   ├── oklab.js              # OKLCH/OKLab conversion & interpolation
│   │   ├── chromaticGraph.js     # Live 11-palette perceptual color graph
│   │   └── themeSync.js          # Site-wide cognotik:theme synchronization
│   ├── audio/
│   │   ├── audioManager.js       # Batched <tartlet-player> controller + gesture unlock
│   │   ├── audioSync.js          # Site-wide cognotik:audio mute/volume sync
│   │   └── sfxEngine.js          # Procedural Web Audio SFX (clack, pins, bumper, flipper, cup)
│   └── render/
│       ├── renderer.js           # Tabletop terrain, rails, zones, shadows & entity draw pipeline
│       ├── aimOverlay.js         # Slingshot cue stick, ghost-ball preview, spin-curve indicator
│       └── effects.js            # Motion trails, bumper shockwaves, Strike/Carom callouts
├── tests/
│   ├── physics.test.js           # Elastic collisions, rail English spin, terrain friction/slopes
│   ├── flippers.test.js          # Moving-capsule flipper tip impulse & anti-tunneling
│   ├── pins.test.js              # Pin topple threshold, cascade propagation, Strike/Spare logic
│   ├── scoring.test.js           # Shuffleboard zones, Hanger bonus, Cup lip-out, Par multipliers
│   ├── difficulty.test.js        # All 11 difficulty tiers monotonicity & grade-10 anchor
│   └── e2e.spec.js               # Playwright smoke, aim/shoot, flipper rally, URL persistence
└── e2e/ & demo/                  # Narrated demo series scripts & captured screenshots/video
```

---

## 10. Phased Implementation Roadmap & Verification

### Phase 1 — Scaffold, ThemeCAD & Core 2D Tabletop Physics Engine

- Scaffold project structure, `package.json`, lifecycle scripts (`setup`, `serve`, `build`, `test`, `check`), `theme.themecad.js` (compiled to `tokens.css`, `themes.js`, `theme-paths.js`), and `ChromaticGraph`.
- Implement `src/engine/loop.js`, `physics.js`, `collisions.js`, and `terrain.js` as pure, DOM-free ES modules with sub-stepped collision handling and English/spin rebound math.
- **Exit Criteria:** Unit tests pass for conservation of momentum, spin-modified rail rebounds, zero tunneling at max speed, terrain drag/slopes, and golf cup capture vs. lip-out.

### Phase 2 — Bowling Pins, Pinball Mechanisms & Shuffleboard Scoring

- Implement `src/engine/pins.js` (cascading pin topples, Strike/Spare detection), `src/engine/flippers.js` (swept-capsule active flippers, Pop Bumpers, Slingshots, Spinners, Drop Target Multiball), and `src/game/scoringZones.js` (Shuffleboard zones + Hanger detection).
- Build `src/game/state.js` unifying the Aim → Live Rally → Settle lifecycle, Billiard Carom/Bank tracking, Pool pocket scratches, and Par scoring.
- **Exit Criteria:** Deterministic unit tests verify pin cascades, flipper impulse transfer, 3-Cushion Carom detection, Shuffleboard Hanger scoring, and Multiball lifecycle.

### Phase 3 — 10-Table Grand Circuit, Modes & Canvas Renderer

- Author all 10 handcrafted tables in `src/game/tables.js` plus the Endless Tour generator, supporting `circuit`, `par`, and `arcade` modes.
- Build `src/render/renderer.js`, `aimOverlay.js` (slingshot cue, ghost-ball contact preview, spin indicator), and `effects.js` (ball trails, bumper rings, tumbling pins, floating style callouts).
- **Exit Criteria:** Crisp 60fps Canvas rendering across all 11 ThemeCAD palettes with clear visual differentiation between felt, wax, sand, slopes, pockets, gutters, and the Golf Cup.

### Phase 4 — Adaptive Tartlet Soundtrack & Procedural SFX

- Author `audio/soundtrack.tartlet` (validated with `npm run check:audio`) and wire `audioManager.js`, `audioSync.js`, and `sfxEngine.js`.
- Connect Aim-to-Rally groove transitions, kinetic energy cutoff, and distinct tactile SFX for all 6 sports (ivory clack, cup rattle, pin clatter, wax slide, bumper pop, flipper solenoid).
- **Exit Criteria:** Zero audio initialization before first user gesture, clean 5Hz batched IPC, and responsive **Synth** drawer.

### Phase 5 — Difficulty Calibration, Controls, URL Settings & Platform Integration

- Wire `difficultySync.js`, `difficultyConfig.js` (11 tiers), `urlSettings.js`, mouse/keyboard/touch controls (including Spin widget and mobile Flipper pads), `<cognotik-game-bar>` top-left clearance, and reduced-motion support.
- Author `entry.json`, `COGNOTIK.md`, `README.md`, `logo.svg`, favicons, and `catalog-display.js`.
- **Exit Criteria:** `./check` passes (Prettier, ESLint, ThemeCAD, Tartlet, unit tests, static build) and `npm run standards:check` passes from the `Games` root.

### Phase 6 — Playwright E2E Tests & Narrated Demo Series

- Write `tests/e2e.spec.js` covering boot, slingshot shooting, live flipper activation, Bowling Strike / Pool Pocket / Golf Cup completion, mode switching, URL reload persistence, and zero console/page errors.
- Record a multi-episode narrated demo series in `e2e/` → `demo/` showcasing the 6-sport fusion (Golf-Pool basics, Billiard Caroms & Bowling Strikes, Shuffleboard Hangers, and Pinball Multiball Cathedral) and register curated screenshots in `entry.json`.
