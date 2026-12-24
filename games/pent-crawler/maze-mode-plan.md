# Pent-Crawler — Bounded Maze Mode Feature Plan

> **Target Project:** `Games/games/pent-crawler/`  
> **Status:** Design & Technical Specification  
> **Compatibility:** Additive, configurable mode — **Open World** remains the default and fully intact.

---

## 1. Overview & Design Goals

Currently, **Pent-Crawler** operates exclusively as an unbounded **Open World** where every pentagon's 5 edges are open archways leading into the infinite $\mathbb{Z}_2$ pentagonal covering space.

This feature introduces a selectable, configurable **Maze Mode** in which the world is a **bounded region** of the pentagonal lattice with **solid walls** sealing selected edges and a **carved labyrinth of passages** to discover from **Origin Haven** to a hidden **Exit Sanctum**.

### Core Design Goals
1. **Selectable & Configurable Mode:** Players can choose between **Open World** and **Maze Mode** (plus maze size, carving algorithm, loop/braid density, and victory rules) via the UI, settings, or URL parameters.
2. **Preserve Pent-Crawler's Identity:** Exact $\mathbb{Q}(\sqrt{5}, S)$ 4D coordinates, Day/Night ($\sigma \in \{0, 1\}$) bipartite alternation, permanent world state (no respawning enemies), non-adaptive leveling, biomes, and overlapping Origin Shrines all carry over naturally into Maze Mode.
3. **True Spatial Discovery:** Players cannot peek over walls in 3D or see unvisited rooms on the Atlas. Walls physically block movement, dashes, projectiles, and sightlines, creating genuine labyrinth navigation inside a non-Euclidean pentagonal topology.
4. **Separate Save Persistence:** Switching between Open World and Maze Mode preserves each mode's active run independently so trying a maze never wipes an Open World expedition.
5. **Zero Regression in Open World:** When `worldMode === 'open'`, all 5 edges remain open (`0b11111`) and existing behavior, saves, and unit tests remain unchanged.

---

## 2. Mathematical & Topological Model

### 2.1 Why Bounding Must Use Graph Depth (Not Pure Euclidean Radius)

Because regular pentagons cannot tile $\mathbb{R}^2$ without overlap, the centroid lattice $\mathbb{Z}[\zeta_5]$ embedded in $\mathbb{R}^2$ is **dense**. A pure Euclidean bound $\|c\|_2 \le R_{\text{euclid}}$ therefore contains **infinitely many** tiles at arbitrarily high graph depths.

To guarantee a finite, connected, fast-to-generate bounded domain $V_{\text{maze}}$, Maze Mode defines its playable region using **exact graph-hop shells** $B_G(R) = \{ T : d_{\text{lattice}}(T) \le R \}$, optionally capped to an exact target room count $N$ via seeded frontier growth:

| Preset | Max Lattice Depth $R$ | Full Shell $|B_G(R)|$ | Target Room Count $N$ | Origin Shrines Available | Typical Run Length |
| :--- | :---: | ---: | ---: | :--- | :--- |
| **Small** | 3 | 76 | 25–35 | Up to 5 (Depth 3) | 5–10 min |
| **Medium** | 4 | 186 | 65–85 | 5 (Depth 3) | 15–25 min |
| **Large** | 5 | 386 | 150–185 | 5 (Depth 3) | 30–45 min |
| **Grand** | 6 | 726 | 300–380 | 5 (Depth 3) | 60+ min |

> **Contiguous Sub-Region Shaping:** When $N < |B_G(R)|$, the bounded domain $V_{\text{maze}}$ is grown outward from `ORIGIN_COORD` via seeded randomized BFS (respecting $d_{\text{lattice}}(T) \le R$) until $|V_{\text{maze}}| = N$. Optionally, a **Full Shell** toggle uses the entire symmetric ball $B_G(R)$.

### 2.2 Per-Tile Wall Representation & Invariants

Recall from `src/math/pentGraph.js` that in canonical `orient = 0` indexing, **crossing edge $k \in \{0..4\}$ of tile $T$ always enters edge $k$ of neighbor $T' = \text{neighborOf}(T, k)$**.

This makes maze connectivity extraordinarily compact:
- Each tile $T \in V_{\text{maze}}$ stores a 5-bit integer **`openEdgesMask`** (`0..31`), where bit $k$ (`(mask >> k) & 1`) is `1` for an open archway and `0` for a solid wall.
- Each tile also distinguishes **boundary walls** (`neighborOf(T, k) ∉ V_maze`) from **interior walls** (`neighborOf(T, k) ∈ V_maze` with bit $k = 0$), allowing distinct visual treatments in 3D and on the Atlas.

#### Strict Graph Invariants
1. **Symmetry:** For every $T \in V_{\text{maze}}$ and $k \in \{0..4\}$, edge $k$ is open on $T$ **iff** edge $k$ is open on $\text{neighborOf}(T, k)$.
2. **Boundedness:** If $\text{neighborOf}(T, k) \notin V_{\text{maze}}$, bit $k$ is **strictly `0`** (impassable outer perimeter).
3. **Full Connectivity:** Every tile $T \in V_{\text{maze}}$ is reachable from `ORIGIN_COORD` via open edges only.
4. **Perfect Tree Baseline:** When `mazeLoopChance === 0`, the carved maze graph $G_{\text{maze}} = (V_{\text{maze}}, E_{\text{open}})$ is a spanning tree with $|E_{\text{open}}| = |V_{\text{maze}}| - 1$.

---

## 3. Maze Generation Algorithms & Objectives

### 3.1 Carving Algorithms (`src/world/mazeGenerator.js`)

All generation is 100% deterministic from `(worldSeed, mazeConfig)` using `makeRng(hashString(...))` from `src/math/prng.js`:

1. **`backtracker` (Randomized DFS — Default):**
   - Produces long, winding corridors with dramatic turns and deep dead ends.
   - Highlights the disorienting Day/Night alternation and 10-step vertex loops of the pentagonal cover.
2. **`growing-tree` (Hybrid 70% newest / 30% random):**
   - Balanced mix of medium corridors and branching junctions; fewer extreme dead-end backtracks.
3. **`prims` (Randomized Prim's):**
   - High branching factor with many short dead ends and wide decision trees; great for tactical exploration.

#### Optional Braiding (`mazeLoopChance`, default `0.0`, range `0.0..0.35`)
- After carving the spanning tree, collect all internal closed edges `(u, v, k)` where both `u, v ∈ V_maze`.
- Prioritize edges touching dead-end tiles (`popcount(openEdgesMask) === 1`), opening a fraction `mazeLoopChance` of them symmetrically.
- `0%` = pure perfect maze (unique simple path from Start to Exit); `15–25%` = braided labyrinth with flanking loops and shortcuts.

### 3.2 Goal & Victory Loop ("Path to Discover")

To give Maze Mode a clear, satisfying arc:
- **Start Tile:** `ORIGIN_COORD` (`0,0,0,0:0`) — remains **Origin Haven** (safe sanctuary, auto-heal hearth).
- **Exit Sanctum (`exitTileId`):**
  - After carving $G_{\text{maze}}$, run BFS from `ORIGIN_COORD` over open edges to compute exact **maze-path distance** $d_{\text{maze}}(T)$ for every tile $T \in V_{\text{maze}}$.
  - Select the tile maximizing $d_{\text{maze}}(T)$ (breaking ties by higher lattice depth, preferring dead-end chambers) as the **Exit Sanctum**.
  - The Exit Sanctum features a distinct **Keystone Portal / Exit Pedestal** guarded by an **Exit Warden** (a guardian-class encounter scaled to the Exit's level).
- **Configurable Goal Mode (`mazeGoalType`):**
  - **`exit` (Standard — Default):** Discover the path to the Exit Sanctum, defeat the Exit Warden, and activate the Exit Portal (`[E]`).
  - **`shrines-and-exit` (Keystone Hunt):** Activate $K$ Keystones (e.g., 1–3 depending on maze size, placed at deep dead ends or overlapping Origin Shrines) to unseal the Exit Portal.

### 3.3 Non-Adaptive Leveling in Maze Mode

In Open World mode, room level equals $d_{\text{lattice}}(T)$. In Maze Mode, walls can force a long winding path through low-lattice-depth tiles (e.g., a tile at $d_{\text{lattice}} = 2$ might be 16 maze-hops from Home).

To preserve **strictly non-adaptive leveling** while keeping the combat difficulty curve smooth along the carved path:
- Every tile $T \in V_{\text{maze}}$ is assigned a permanent, fixed **maze level** at generation time from its BFS maze-path distance $d_{\text{maze}}(T)$:
  $$
  L_{\text{maze}}(T) = \begin{cases}
    0 & \text{if } T = \text{Origin}, \\
    \max\Bigl(1,\; \text{round}\bigl(1 + (L_{\max} - 1) \cdot \frac{d_{\text{maze}}(T) - 1}{\max(1,\, d_{\max} - 1)}\bigr)\Bigr) & \text{otherwise},
  \end{cases}
  $$
  where $L_{\max}$ scales with maze size (e.g., Small: 4, Medium: 6, Large: 8, Grand: 10).
- Enemies, loot tiers, and XP rewards use $L_{\text{maze}}(T)$ (fixed forever, never adapting to hero level).
- The HUD still displays the exact $\mathbb{Q}(\sqrt{5})$ coordinate and both `Maze Step d_maze` and `Lattice Depth d_lattice` so the mathematical identity remains transparent.

### 3.4 Interaction with Existing World Systems

| System | Open World Behavior | Maze Mode Behavior |
| :--- | :--- | :--- |
| **Origin Shrines** | Any tile with `originOcclusion > 0.50` | Preserved! Shrines inside $V_{\text{maze}}$ act as high-value side-branch rewards (and optional Keystones). |
| **Frontier Cities** | 1–10 cities placed at escalating hop distances | Optional 0–2 **Waystation Havens** placed near the midpoint of $d_{\text{maze}}$ (disabled on Small mazes so tension stays tight). |
| **Quests** | Random 20% quest givers; greedy Euclidean/lattice hints | Quest targets restricted to $V_{\text{maze}}$; `questDirectionEdge()` uses **exact BFS on $G_{\text{maze}}$** so minimap hints never point into walls. |
| **Biomes** | Adjacency-clustered across all 5 neighbors | Adjacency clustering propagates only across **open passages**, creating distinct themed wings/corridors. |
| **Recall Home (`H`) & Death** | Returns to Origin Haven; world state persists | Returns to Origin Haven; all explored rooms, cleared enemies, and opened chests remain permanently tracked. |

---

## 4. Technical Architecture & Module Changes

### 4.1 New Module: `src/world/mazeGenerator.js`

Encapsulates all bounded-domain construction, maze carving, BFS pathfinding, and serialization.

```js
// Proposed exported API
export const MAZE_SIZE_PRESETS = Object.freeze({
  small:  { id: 'small',  label: 'Small',  maxDepth: 3, targetRooms: 30,  maxLevel: 4,  waystations: 0 },
  medium: { id: 'medium', label: 'Medium', maxDepth: 4, targetRooms: 75,  maxLevel: 6,  waystations: 1 },
  large:  { id: 'large',  label: 'Large',  maxDepth: 5, targetRooms: 170, maxLevel: 8,  waystations: 2 },
  grand:  { id: 'grand',  label: 'Grand',  maxDepth: 6, targetRooms: 340, maxLevel: 10, waystations: 2 },
});

export function generateMaze(worldSeed, mazeConfig) {
  // Returns MazeData:
  // {
  //   seed, config,
  //   tiles: Map<tileId, {
  //     id, openEdgesMask, boundaryMask,
  //     mazeDist, mazeLevel, isExit, isKeystone
  //   }>,
  //   exitTileId,
  //   keystoneTileIds: string[],
  //   shortestPathLength: number,
  //   totalRooms: number,
  // }
}

export function getOpenEdges(mazeData, tileId) // -> boolean[5] (all true if mazeData is null)
export function isEdgeOpen(mazeData, tileId, k) // -> boolean
export function isBoundaryEdge(mazeData, tileId, k) // -> boolean
export function mazeShortestNextEdge(mazeData, fromTileId, targetTileId) // -> edge k in 0..4 or -1
export function serializeMaze(mazeData)
export function hydrateMaze(raw)
```

### 4.2 Configuration & Settings (`src/settings.js`)

Add world mode and maze generation parameters to `DEFAULT_SETTINGS`, `sanitizeSettings()`, and `loadSettings()` (including URL query overrides):

```js
// World Mode & Maze Configuration (in DEFAULT_SETTINGS)
worldMode: 'open',           // 'open' | 'maze'
mazeSize: 'medium',          // 'small' | 'medium' | 'large' | 'grand'
mazeFullShell: false,        // true = use full B_G(R) shell instead of targetRooms subset
mazeAlgorithm: 'backtracker',// 'backtracker' | 'growing-tree' | 'prims'
mazeLoopChance: 0.0,         // 0.0 .. 0.35 (braid factor)
mazeGoalType: 'exit',        // 'exit' | 'shrines-and-exit'
mazeWayfinder: true,         // show maze-BFS compass/quest direction hints
```

URL query support: `?mode=maze&mazeSize=small&mazeAlgo=backtracker&seed=demo-1` for instant testing and shareable maze challenges.

### 4.3 Layout Generation (`src/world/pentGenerator.js`)

Extend `generatePentLayout(...)` to accept optional `mazeTileInfo` (from `mazeData.tiles.get(coord.id)`):
- Attach `openEdges: [bool, bool, bool, bool, bool]` (all `true` in Open World) and `boundaryEdges: [bool, bool, bool, bool, bool]` (all `false` in Open World).
- Attach `isExit`, `isKeystone`, `mazeDist`, and override `depth` (or `combatLevel`) with `mazeTileInfo.mazeLevel` when in Maze Mode.
- **Obstacle Clearance:** Only require the `5.2m` archway clearance in front of **open** edges (`openEdges[e.k] === true`), allowing natural props/obstacles to sit closer to solid walls.
- **Exit Sanctum Encounter:** When `isExit` is true, spawn the **Exit Warden** (`guardian` archetype + 1–2 escorts) and place the `exitPortal` interactable at `(0, 0)`.

### 4.4 Physics & Collision (`src/gameplay/hero.js`, `src/gameplay/combat.js`, `src/gameplay/enemies.js`)

- **`src/gameplay/hero.js` (`update()`):**
  In the edge-checking loop (currently lines 218–242):
  ```js
  const edgeOpen = !layout.openEdges || layout.openEdges[e.k];
  if (edgeOpen && along <= ARCHWAY_HALF_WIDTH) {
    if (proj > apothem + EDGE_CROSS_MARGIN) {
      crossedEdge = e.k;
      break;
    }
  } else {
    // Solid wall (either flanking segment or full closed maze wall): clamp inside pentagon
    const excess = proj - (apothem - HERO_RADIUS);
    this.x -= e.normal[0] * excess;
    this.z -= e.normal[1] * excess;
  }
  ```
- **`src/gameplay/combat.js` (`update()`):**
  Terminate hero and enemy projectiles when they cross `proj > apothem - proj.radius` on any closed edge (or flanking wall segment) and spawn a brief wall-impact spark VFX.
- **`src/gameplay/enemies.js`:**
  Enemies are already clamped to the active pentagon interior; ensure knockback cannot push an enemy past a closed wall.

### 4.5 3D Rendering & Sightline Fog-of-War (`src/render/pentMeshBuilder.js`, `src/render/sceneManager.js`)

- **`src/render/pentMeshBuilder.js`:**
  - In section 4 (Perimeter borders), branch on `const isOpen = !layout.openEdges || layout.openEdges[e.k]`:
    - **Open edge (`isOpen === true`):** Render existing flanking walls + gateposts + luminous threshold strip.
    - **Interior closed wall (`isOpen === false && !isBoundary`):** Render a continuous, full-edge solid wall spanning `v0 → v1` (`edgeLen` wide, taller `2.8–3.2m` height) styled to the active biome:
      - *City / Dungeon:* Full ashlar masonry wall with battlements/coping cap and recessed stone relief.
      - *Forest:* Dense, tall gnarled briar/pine wall blocking sightlines.
      - *Plains:* Steep stacked basalt/boulder ridge wall.
      - *Snow:* Sheer faceted glacial ice barrier.
    - **Outer perimeter boundary wall (`isBoundary === true`):** Render a taller (`3.8–4.4m`), visually distinct fortified boundary wall with dark obsidian/runic cresting so players immediately recognize the edge of the bounded labyrinth.
  - **Exit Portal Mesh:** For `layout.isExit`, build a luminous 5-pointed Keystone Arch / swirling portal ring at the center (locked/dimmed until Exit Warden is defeated and any required Keystones are activated; bright golden/emerald when ready).
  - **Keystone Obelisk Mesh:** For `layout.isKeystone`, build an interactive runic obelisk that lights up permanently when activated.

- **`src/render/sceneManager.js` (`mountNeighborhood()`):**
  - Currently mounts all 5 direct neighbors unconditionally (lines 176–184).
  - In Maze Mode, **only mount neighbor `k` when `activeLayout.openEdges[k] === true`**.
  - Closed edges have no neighbor mesh rendered behind them, preventing camera pitch/zoom from revealing hidden rooms behind walls and improving frame rate!

### 4.6 Minimap & Full-Screen Atlas (`src/render/atlasCanvas.js`)

- **HUD Minimap (`isMini === true`):**
  - Only draw neighbors reachable through **open edges** of `currentCoord` (preventing wall-peeking on the minimap).
  - Draw **thick, high-contrast wall strokes** along closed edges of `currentCoord` (and a distinct double/accent stroke for outer boundary walls), leaving clear open gaps at open archways.
  - Mark the Exit Sanctum (once discovered) with a distinct `★` star icon and Keystones with `◆` cyan icons.
- **Full-Screen Multi-Sheet Atlas (`isMini === false`):**
  - Render only **visited** pentagons (true fog of war).
  - Draw each visited tile's **closed edges** as bold solid walls and **open edges** as dashed/subtle passage lines so the explored maze topology is immediately legible on both Day and Night sheets.
  - Display Maze Progress stats in `#atlas-stats`: `Rooms Explored: X / N (Y%) · Shortest Path: S · Keystones: K / M`.

### 4.7 Persistence & Separate Mode Saves (`src/world/worldStore.js`)

- Use mode-scoped storage keys so Open World and Maze Mode runs do not overwrite each other:
  - Open World: `SAVE_KEY = 'active-run-v1'` (unchanged — 100% backwards-compatible with existing saves!).
  - Maze Mode: `MAZE_SAVE_KEY = 'active-run-maze-v1'` (and `pent-crawler:save:maze:v1` localStorage fallback).
- Bump serialized payload to `version: 4` with optional fields:
  - `worldMode: 'open' | 'maze'`
  - `mazeData`: serialized maze structure (or compact `{ config, exitTileId, keystoneTileIds, tiles: [[id, openMask, boundMask, dist, level], ...] }`)
  - `mazeState`: `{ activatedKeystones: [], exitUnlocked: false, completed: false, startedAt, completedAt, stepsTaken }`
- Switching modes saves the current mode's run, loads the target mode's saved run (or initializes a fresh one if none exists), clears `layoutCache`, and re-enters the appropriate tile.

### 4.8 Quests, Cities & Biomes (`src/gameplay/quests.js`, `src/world/cities.js`, `src/world/biomes.js`)

- **`src/gameplay/quests.js`:**
  - `findTargetPent(startCoord, hops, visitedIds, rng, mazeData = null)`: When `mazeData` is provided, walk only along open maze edges inside $V_{\text{maze}}$.
  - `questDirectionEdge(fromCoord, targetTileId, mazeData = null)`: When `mazeData` is provided, return `mazeShortestNextEdge(mazeData, fromCoord.id, targetTileId)` instead of greedy Euclidean steps.
- **`src/world/cities.js`:**
  - Add `generateMazeWaystations(mazeData, worldSeed)` to place 0–2 safe haven waystations along intermediate maze depths (avoiding Origin, Exit, and Shrines).
- **`src/world/biomes.js`:**
  - `resolveBiomeForTile(...)`: Accept optional `mazeData` so adjacency voting only samples neighbors connected by **open passages**, making biome regions follow corridors instead of bleeding through walls.

### 4.9 UI, HUD & Mode Controls (`index.html`, `src/ui/hud.js`, `style.css`, `src/main.js`)

1. **Top Toolbar / Quick Mode Pill:**
   - Add a compact mode badge (`Open World` / `Maze`) next to the phase/difficulty pills; clicking it opens the World Generation tab (or a clean Mode Switcher confirmation).
2. **Settings Drawer → World Generation Tab (`index.html`):**
   - **World Mode segmented control:** `Open World` | `Maze`
   - **Maze Settings panel** (shown when `Maze` is selected):
     - Maze Size (`Small` / `Medium` / `Large` / `Grand`)
     - Carving Style (`Winding (DFS)` / `Balanced` / `Branching (Prim)`)
     - Loop / Braid Factor slider (`0%` Perfect → `35%` Braided)
     - Goal Mode (`Reach Exit` / `Keystones + Exit`)
     - Full Shell toggle (`Target Room Count` vs. `Full Depth Shell`)
     - **"Start New Maze"** button (applies seed + maze settings immediately).
3. **Maze HUD Indicator:**
   - In Maze Mode, display a compact progress line under the room subtitle: `Maze · 14/75 rooms · Step 6` (and `Keystones: 1/2` when in `shrines-and-exit` mode).
4. **Maze Victory Modal:**
   - Triggered when the hero activates the unlocked Exit Portal (`[E]`):
     - Shows Maze Seed, Preset, Algorithm, Rooms Explored (`X / N`), Steps Taken vs. Optimal Path, Enemies Defeated, and Elapsed Time.
     - Actions: **New Maze (Next Seed)**, **Keep Exploring**, **Switch to Open World**.
5. **Debug / Automation Hook (`window.__PENT_CRAWLER__`):**
   - Expose `worldMode`, `mazeStats`, `openEdges`, and `isExit` in `getState()`, plus `setWorldMode(mode, mazeConfig)` for automated Playwright demos and E2E tests.

---

## 5. Implementation Phases

### Phase 1: Core Maze Engine & Unit Tests
- Create `src/world/mazeGenerator.js` with bounded shell/subset builder, `backtracker` / `growing-tree` / `prims` carvers, braiding pass, BFS maze-distance + Exit/Keystone placement, and maze BFS pathfinder.
- Add `tests/maze.test.js` covering determinism, symmetry, boundedness, 100% reachability, spanning-tree edge count (`|E| = |V| - 1` at `loopChance = 0`), Exit placement optimality, and BFS routing.

### Phase 2: Settings, Persistence & World Integration
- Extend `src/settings.js` (and `tests/settings.test.js`) with `worldMode` and `maze*` options + URL query parsing.
- Update `src/world/worldStore.js` for per-mode save slots and `mazeData`/`mazeState` serialization.
- Update `src/world/pentGenerator.js`, `src/world/biomes.js`, `src/world/cities.js`, and `src/gameplay/quests.js` to consume `mazeData` when in Maze Mode while staying no-op in Open World.

### Phase 3: Physics, Combat & 3D Wall Rendering
- Enforce closed-edge wall collision in `src/gameplay/hero.js` and projectile wall collision in `src/gameplay/combat.js`.
- Add biome-themed full-edge solid walls, outer perimeter boundary walls, Exit Portal mesh, and Keystone Obelisk mesh in `src/render/pentMeshBuilder.js`.
- Restrict neighbor streaming in `src/render/sceneManager.js` to open edges only.

### Phase 4: Minimap, Atlas & UI Polish
- Update `src/render/atlasCanvas.js` to draw closed wall strokes, hide walled-off neighbors on the minimap, and display maze exploration stats on the full Atlas.
- Wire mode switcher, Maze configuration controls, HUD progress counter, Keystone/Exit interactions, and Victory Modal across `index.html`, `style.css`, `src/ui/hud.js`, and `src/main.js`.

### Phase 5: Verification & Regression Testing
- Run full `npm test` suite (`node --test tests/*.test.js`) ensuring all existing tests + new `tests/maze.test.js` pass.
- Manual & Playwright verification across both **Open World** and **Maze Mode** (all 4 sizes, 3 algorithms, First-Person & Isometric cameras, wall collision, Atlas fog-of-war, Exit victory, and mode switching with save preservation).

---

## 6. Verification Checklist

- [ ] **Open World unchanged:** Default launch loads Open World with all 5 edges open and existing saves intact.
- [ ] **Boundedness:** No edge in Maze Mode can ever transition outside $V_{\text{maze}}$; outer boundary walls are visually distinct and impassable to hero, dashes, and projectiles.
- [ ] **Solvability:** Every generated maze has a verified open path from `ORIGIN_COORD` to `exitTileId` (and all Keystones).
- [ ] **No Wall Peeking:** Unconnected neighbors behind closed walls are not rendered in 3D or on the minimap.
- [ ] **Non-Adaptive Progression:** Room levels along the maze path are permanently fixed at generation time and increase smoothly toward the Exit.
- [ ] **Save Isolation:** Switching Open World ↔ Maze Mode preserves both runs independently across page reloads.
- [ ] **Seed Reproducibility:** Sharing `?mode=maze&mazeSize=medium&seed=<seed>` reproduces the exact same labyrinth.
