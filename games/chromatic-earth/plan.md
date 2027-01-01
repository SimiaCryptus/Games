# Chromatic Earth — Detailed Design, Simulation Engine & Research Plan

> **Game ID:** `chromatic-earth`  
> **Title:** Chromatic Earth  
> **Category:** Simulation · Planetary Sandbox · Earth-System Lab  
> **Stack:** Rust Core Engine (`earth-core`) → WebAssembly (Web Worker) + Native Verification CLI (`earth-cli`) · Static-Site PWA (Vanilla ESM, Zero-Bundler) · Dual 3D Globe (Three.js) & 2D World Map (Canvas) Renderers · ThemeCAD (OKLab `ChromaticGraph`) · Tartlet Procedural Audio  
> **Sibling Architecture:** [`chromatic-chess`](../chromatic-chess/) · [`chromatic-breakout`](../chromatic-breakout/) · [`chromatic-tetris`](../chromatic-tetris/) · [`chromatic-fishes`](../chromatic-fishes/)  
> **Standards Alignment:** [`docs/game-standards.md`](../../docs/game-standards.md) · [`docs/difficulty-standard.md`](../../docs/difficulty-standard.md) · [`docs/ux-standards.md`](../../docs/ux-standards.md) · [`docs/dev-experience.md`](../../docs/dev-experience.md) · [`docs/theme-standardization-strategy.md`](../../docs/theme-standardization-strategy.md)

---

## 1. Vision & Design Pillars

**Chromatic Earth** is a modernized browser reboot of Maxis's 1990 classic *SimEarth: The Living Planet*. Built as a real-time, coupled, multi-layer planetary Cellular Automaton (CA) running inside a WebAssembly Web Worker and rendered on a lush interactive **3D Globe** and crisp **2D World Map**, it invites players to act as cosmic gardeners—shaping continents, balancing planetary climate, nurturing an evolving biosphere, and witnessing the dramatic rise and ecological reckoning of intelligent life.

### Core Design Pillars

1. **Three Tightly Coupled Cellular Automaton Layers:**
   - **Geosphere & Hydrosphere:** Plate tectonics, volcanism, erosion, river networks, sea-level change, silicate weathering, and fossil-carbon burial.
   - **Atmosphere, Climate & Biomes:** Radiative energy balance, albedo feedback, greenhouse gases, 3-cell prevailing winds, orographic rainfall, and emergent Whittaker/Köppen biomes.
   - **Biosphere & Antagonistic Intelligent Life:** Data-driven evolutionary clades that actively terraform the atmosphere (Gaia / Daisyworld feedback) and can give rise to sapient civilizations.
2. **The Emotional Arc of Intelligence — *"At First an Achievement, Then a Disaster"*:**
   - Reaching sapience feels like a hard-won triumph: glowing river-valley settlements, cultural milestones, and warm nocturnal city lights spreading across continents.
   - Yet intelligent life is **innately antagonistic with its environment**. Driven by population maximization, resource extraction, territorial competition, and delayed ecological feedback (modeled on spatially explicit **HANDY** / *Limits to Growth* overshoot dynamics), civilizations clear biomes, burn buried fossil carbon, pollute water/air, and wage resource wars—escalating into ecological collapse unless dramatically curbed, or leaving a scarred biosphere to slowly recover over deep time.
   - **Explicit Scope Boundary:** Artificial Intelligence singularities and escaping to the stars are **out of scope for v1**. Every civilization must live—and reckon—with the single planet it inhabits.
3. **Expandable, Data-Driven Life (Historical Earth → Sci-Fi Xenobiology):**
   - Clades, metabolisms, solvents, and environmental tolerances are defined in declarative `BiospherePack` schemas rather than hardcoded rules.
   - v1 ships with **Historical Earth** (microbes, cyanobacteria, flora, marine/terrestrial fauna, plus Lovelock's Daisyworld), while the exact same simulation kernel is architected to drop in **Sci-Fi Xenobiology** packs (cryo-ammonia, sulfur-thermophile, silicon-lithotroph, and exotic hive/symbiotic biospheres) without rewriting engine code.
4. **Dual 3D Globe & 2D Map Views:**
   - **3D Globe ("Spectacle & Immersion"):** Three.js displaced sphere with atmospheric Rayleigh glow, animated cloud/aerosol shell, day/night terminator with glowing city lights and volcanic/war flashes, and direct-on-globe terraforming brushes.
   - **2D World Map ("Clarity & Precision"):** Classic *SimEarth*-style equirectangular map with crisp data-layer overlays, animated wind/ocean streamlines, faction borders, and rapid region painting.
   - Hot-swap seamlessly mid-simulation (`V` key) over the exact same authoritative WASM state.
5. **High-Performance Rust + WASM Simulation Core:**
   - Multi-layer planetary CA stepping over $8{,}192\text{–}32{,}768$ cells at 20–60 ticks/sec (and up to $100\times$ geological fast-forward) is offloaded to a zero-GC, Structure-of-Arrays (SoA) Rust engine compiled to `wasm32-unknown-unknown` inside a standard Web Worker—zero `SharedArrayBuffer` / COOP-COEP constraints, 100% static-site PWA compatible.
   - A companion native CLI (`earth-cli`) runs headless multi-epoch simulations to mathematically verify Daisyworld homeostasis, Great Oxidation transitions, and Anthropocene overshoot-and-collapse curves across random seeds.

---

## 2. System Architecture Overview

```mermaid
flowchart TB
    subgraph RustWorkspace["Rust Cargo Workspace (engine/)"]
        Core["earth-core<br/>Spherical-Metric CA Grid (SoA)<br/>Layer 1: Geo/Hydro · Layer 2: Climate/Biome<br/>Layer 3: Data-Driven Biosphere & Civilization"]
        Packs["Biosphere Packs (JSON)<br/>earth-historical · daisyworld<br/>(extensible to xeno-*)"]
        WASM["earth-wasm<br/>wasm-bindgen API + Packed<br/>Render Buffer Exports"]
        CLI["earth-cli<br/>Headless Batch Runner,<br/>Telemetry Export & Arc Verification"]
    end

    Packs --> Core
    Core --> WASM
    Core --> CLI

    subgraph WebPWA["Browser Static-Site PWA (src/ + index.html)"]
        Worker["Web Worker (src/sim/worker.js)<br/>Runs earth_wasm.wasm · Fixed-Timestep Loop<br/>Transfers Packed RGBA/Float Snapshots"]
        Controller["SimController (src/game/controller.js)<br/>Time Scales, Omega Budget, Tools,<br/>Scenarios, Milestones, URL Sync"]
        Globe3D["3D Globe Renderer (src/render/globe3d.js)<br/>Three.js Displaced Sphere, Shaders,<br/>Clouds, Night Lights, Raycast Brush"]
        Map2D["2D Map Renderer (src/render/map2d.js)<br/>Canvas Equirectangular Map,<br/>Wind Streamlines, Faction Borders"]
        Charts["Observatory HUD (src/ui/charts.js)<br/>Live Multi-Series Telemetry Graphs<br/>& Cell Inspector"]
        Color["ThemeCAD + ChromaticGraph<br/>11 OKLab Palettes + Planetary State Drift"]
        Audio["Tartlet Soundtrack + Web Audio SFX"]
    end

    WASM -. "wasm-pack build --target web" .-> Worker
    Worker <--> Controller
    Controller --> Globe3D
    Controller --> Map2D
    Controller --> Charts
    Controller --> Color
    Controller --> Audio
```

### Static-Site PWA & Zero-Copy Transfer Strategy
- **No `SharedArrayBuffer` required:** The simulation runs in a dedicated Web Worker (`src/sim/worker.js`). At render cadence (capped at 30 Hz texture refresh while UI runs at 60 FPS), the worker packs compact visualization buffers (`Uint8ClampedArray` RGBA albedo/overlay texture, elevation/emissive texture, and a small JSON telemetry frame) and transfers them via `postMessage(..., [buf.buffer])` using transferable `ArrayBuffer` ping-ponging—eliminating main-thread jank and GC churn.
- **Offline-First PWA:** Prebuilt `wasm/earth_wasm.js` + `wasm/earth_wasm_bg.wasm`, Three.js (`../../lib/three/three.module.js`), ThemeCAD tokens, and Tartlet audio are cached by `sw.js` for instant offline play.

---

## 3. Spatial Grid Topology & Performance Budget

### 3.1 Goldberg Polyhedron (Hexagonally-Subdivided Icosahedron) CA Grid

To eliminate polar singularities and equirectangular anisotropy, the planetary surface is modeled as a **Goldberg polyhedron**—the dual of a Class-I frequency-$f$ subdivided icosahedron (`HexSphereGrid`):

$$N(f) = 10f^2 + 2 \quad \text{(exactly 12 pentagons + } 10f^2 - 10 \text{ hexagons)}$$

- **Zero Polar Anomalies:** Geometric curvature is evenly distributed across the 12 icosahedral pentagons rather than pinched at the North and South Poles, giving smooth, isotropic hexagonal CA rules everywhere on the sphere.
- **Native 3D Geodesic Mesh & 2D LUT Projection:**
  - In **3D Globe** view, `earth-wasm` exports the exact Goldberg hex/pentagon triangle-fan `BufferGeometry` once per world init, and each frame uploads only compact `N × 4` RGBA & Aux `DataTexture`s sampled via `aCellId` on the GPU.
  - In **2D Map** view, a precomputed `256 × 128` nearest-hex LUT projects cell colors with crisp subtle hex boundaries and exact click-to-cell mapping.
- **Isotropic Hex Physics:** All Layer 1–3 rules (tectonics, D6 river routing, true 3D tangent-vector upwind wind/moisture advection, biosphere dispersal, civilization warfare, and BFS hex-ring tool brushes) operate directly on each cell's 5 or 6 CCW-ordered equidistant geodesic neighbors.

### 3.2 Configurable Grid Presets & Target Budgets

| Preset | Icosahedron Frequency ($f$) | Total Cells ($10f^2 + 2$) | Composition | Best Use Case |
| :--- | :---: | :---: | :---: | :--- |
| **`compact`** | $f = 12$ | 1,442 | 1,430 hexes + 12 pents | Mobile, low-power laptops, Grade 3–5 clarity |
| **`standard`** _(Default)_ | $f = 24$ | 5,762 | 5,750 hexes + 12 pents | Default desktop/tablet; smooth 60 FPS + fast epochs |
| **`high`** | $f = 36$ | 12,962 | 12,950 hexes + 12 pents | High-detail desktop exploration & screenshots |
| **`ultra`** | $f = 48$ | 23,042 | 23,030 hexes + 12 pents | Fine-grained archipelagos & river networks |
| **`mega`** | $f = 64$ | 40,962 | 40,950 hexes + 12 pents | Expansive continental tectonic & empire fronts |
| **`colossal`** | $f = 80$ | 64,002 | 63,990 hexes + 12 pents | Maximum planetary resolution (indexed 3D hex mesh) |

---

## 4. The Three Coupled Cellular Automaton Layers

Every simulation tick advances the three layers in a deterministic coupled pipeline, scaled cleanly by the active **Time Scale** (`Geologic`, `Evolutionary`, `Civilized`).

```mermaid
flowchart LR
    L1["Layer 1: Geosphere & Water<br/>Tectonics · Volcanism · Erosion<br/>Sea Level · Fossil Carbon"]
    L2["Layer 2: Climate & Biomes<br/>Radiative Balance · Albedo · Winds<br/>Moisture · Greenhouse · Biomes"]
    L3["Layer 3: Biosphere & Civilization<br/>Clade Ecology · Speciation · O₂/CO₂<br/>Cities · Extraction · Wars · Collapse"]

    L1 -- "Elevation, Volcanism (CO₂/Ash),<br/>Weathering Sink, Land Area" --> L2
    L2 -- "Rainfall, Runoff, Glaciation,<br/>Sea Level Thermal Expansion" --> L1
    L2 -- "Temp, Moisture, Radiation,<br/>Biome Habitability" --> L3
    L3 -- "Albedo (Forest/Daisies/Urban),<br/>O₂/CO₂/CH₄, Pollution, Soot" --> L2
    L3 -- "Deforestation Erosion,<br/>Fossil Depletion, Craters" --> L1
    L1 -- "Soil Fertility, Minerals,<br/>Fossil Deposits, Barriers" --> L3
```

---

### 4.1 Layer 1 — Geosphere & Hydrosphere (Geology, Tectonics & Water)

#### Per-Cell State (SoA)
- `elevation: f32` ($[-1.0, +1.0]$, ocean floor to Himalayan peaks; sea level is dynamic `global.sea_level`)
- `plate_id: u8`, `crust_age: f32`, `volcanism: f32`
- `water_depth: f32` (derived from `max(0, sea_level - elevation)` plus inland lakes), `river_flux: f32`
- `soil_fertility: f32` ($[0, 1]$, replenished by volcanic ash, silt, and biomass decay; depleted by erosion & intensive farming)
- `fossil_carbon: f32` (long-term sequestered organic carbon buried during lush evolutionary epochs—becomes the finite coal/oil reserves discovered by industrial civilizations!)

#### Cellular Automaton Rules
1. **Plate Tectonics (Euler-Pole Kinematics):**
   - World generation seeds $N \in [6, 14]$ plates via multi-source spherical Voronoi BFS, each assigned a crust type (oceanic/continental) and an Euler rotation pole $\vec{\omega}_p$.
   - During `Geologic` time (and very slowly in later eras), plate boundary cells evaluate relative convergence $c_{ij} = (\vec{v}_i - \vec{v}_j) \cdot \hat{n}_{ij}$:
     - **Convergent ($c_{ij} > 0$):** Orogeny uplifts `elevation` into mountain ranges and raises `volcanism`.
     - **Divergent ($c_{ij} < 0$):** Crust rifts and subsides into ocean basins/mid-ocean ridges.
   - **Volcanism & Outgassing:** High-volcanism cells periodically erupt, injecting `CO2` (long-term warming), stratospheric `aerosols` (short-term volcanic winter), and fresh mineral `soil_fertility`.
2. **Thermal & Hydraulic Erosion + River Routing:**
   - **Thermal Diffusion:** Steep slopes exceeding the talus threshold slide sediment to lower neighbors.
   - **D8 Steepest-Descent Hydrology:** Net precipitation (`precip - evap`) routes downhill across land cells, accumulating `river_flux`, carving valleys, depositing fertile alluvial deltas at coastlines, and filling local basins into inland lakes.
3. **Dynamic Sea Level & Silicate Weathering:**
   - Global `sea_level` rises and falls with polar/glacial `ice_mass` and ocean thermal expansion—meaning runaway warming floods coastal lowlands and megacities.
   - **Carbonate–Silicate Thermostat:** Exposed warm, wet silicate rock absorbs atmospheric `CO2` at a rate proportional to `land_area * precip * exp((T - T0) / 13.7)`, providing a slow geological negative feedback against runaway greenhouse states.

---

### 4.2 Layer 2 — Atmosphere, Climate & Biomes

#### Global Atmospheric Composition (`AtmosphereState`)
Tracks partial pressures / normalized concentrations of:
- `co2` (greenhouse forcing + photosynthesis substrate)
- `o2` (enables aerobic complex life + ozone UV shielding; too high triggers wildfire risk!)
- `ch4` (potent short-lived greenhouse gas from wetlands, methanogens, permafrost thaw, and agriculture)
- `aerosols` (volcanic ash + industrial haze + **nuclear winter soot**—blocks incoming solar radiation)
- `toxins` (persistent industrial/chemical pollution degrading fertility & health)
- `radiation` (local + global fallout from solar flares or nuclear war)

#### Per-Cell Climate CA
1. **Radiative Energy Balance:**
   Each cell updates temperature $T_i$ using solar insolation $S(\phi_i, L_\odot)$ (with optional Faint-Young-Sun luminosity ramp $L_\odot(t)$), surface albedo $\alpha_i$, optical aerosol dimming $\tau_{\text{aero}}$, greenhouse emissivity $\epsilon$, elevation lapse rate $\gamma \max(0, h_i)$, and lateral heat diffusion/advection:
   $$T_i^{t+1} = T_i^t + \Delta t \left[ (1 - \alpha_i)(1 - \tau_{\text{aero}})\, S(\phi_i, L_\odot) - \epsilon(\text{CO}_2, \text{CH}_4, \text{H}_2\text{O})\,\sigma T_i^4 + D_T \nabla^2 T_i - \vec{v}_i \cdot \nabla T_i - \gamma \max(0, h_i) \right]$$
   - **Albedo $\alpha_i$** is dynamically composed from ice cover ($\sim 0.80$), ocean ($\sim 0.06$), bare rock/desert ($\sim 0.35$), forest ($\sim 0.12$), urban concrete ($\sim 0.22$), and active flora clades (including Black/White Daisies!).
   - **Tipping Points (Emergent, Not Scripted):**
     - *Ice-Albedo Runaway (Snowball Earth):* Cooling expands ice → raises $\alpha$ → accelerates cooling.
     - *Permafrost Methane Feedback:* Warming above threshold thaws tundra → releases `ch4` → accelerates warming.
     - *Moist Greenhouse:* Extreme heat evaporates oceans → raises water-vapor greenhouse forcing.
2. **3-Cell Atmospheric Circulation & Moisture Cycle:**
   - Prevailing wind field $\vec{v}_i$ follows idealized Hadley ($0^\circ\text{–}30^\circ$ trade winds), Ferrel ($30^\circ\text{–}60^\circ$ westerlies), and Polar ($60^\circ\text{–}90^\circ$ easterlies) belts perturbed by thermal land-sea pressure gradients.
   - Water vapor evaporates from warm ocean/wetland cells, advects along $\vec{v}_i$, and precipitates when cooled by latitude or forced upward over mountains (**orographic lift & rain shadows**).
3. **Emergent Biome Classification:**
   - Derived every climate pass from `(water_depth, temp, moisture, elevation, ice, toxins, radiation, urban_density)`:
   - *Deep Ocean, Shallow Shelf, Polar Ice, Tundra, Boreal Forest, Temperate Forest, Grassland, Savanna, Tropical Rainforest, Hot Desert, Cold Desert, Wetland, Alpine Peak, Industrial Sprawl, Barren Wasteland, Irradiated Scar.*

---

### 4.3 Layer 3 — Expandable Biosphere & Evolutionary Ecology

#### Data-Driven `BiospherePack` Architecture
To satisfy *"life should be expandable; we will start with historical earth, but eventually expand to sci-fi xenobiology"*, the simulation kernel has **no hardcoded species logic**. Instead, every world loads a declarative `BiospherePack` (JSON compiled into compact Rust lookup tables):

```rust
pub struct CladeDef {
    pub id: CladeId,
    pub code: String,                    // e.g., "cyanobacteria", "angiosperm", "mammals", "cryo_grazer"
    pub domain: Domain,                  // Producer | Grazer | Predator | Decomposer | Symbiont
    pub habitat: Habitat,                // Benthic | Pelagic | Intertidal | Terrestrial | Aerial
    pub solvent: SolventKind,            // Water (v1) | Ammonia | Methane | Sulfuric (v2 xeno)
    pub temp_opt_c: f32,                 // Optimal temperature & Gaussian tolerance width
    pub temp_sigma_c: f32,
    pub moisture_min: f32,
    pub gas_requirements: GasProfile,    // Min/max O2, CO2, CH4, H2S, radiation tolerance
    pub gas_flux: GasFlux,               // Per-biomass O2/CO2/CH4 production & consumption
    pub albedo: f32,                     // Surface reflectivity contribution (critical for Daisyworld!)
    pub carbon_burial_rate: f32,         // Converts dead biomass into Layer 1 fossil_carbon
    pub evolves_from: Vec<CladeId>,      // Ancestor clades for mutation/speciation
    pub sapience_potential: f32,         // 0.0 for flora/microbes; >0 for encephalized fauna
}
```

#### v1 Pack 1: `earth-historical` (Default)
| Evolutionary Tier | Clades | Ecological & Planetary Role |
| :--- | :--- | :--- |
| **1. Primordial Ocean** | *Hydrothermal Archaea*, *Cyanobacteria* | First life; Cyanobacteria consume `CO2` and emit `O2`, triggering the **Great Oxidation Event** (poisoning anaerobes while building an ozone shield for land life). |
| **2. Marine Radiation** | *Marine Algae*, *Invertebrates / Trilobites*, *Fish* | Build marine food webs and bury early organic carbon (`fossil_carbon`) on ocean shelves. |
| **3. Terrestrial Flora** | *Mosses & Ferns*, *Conifer Forests*, *Flowering Forests & Grasslands* | Colonize land, dramatically lower land albedo, accelerate soil formation, sequester vast carbon (forming coal seams), and pump transpiration moisture inland. |
| **4. Terrestrial Fauna** | *Arthropods/Insects*, *Amphibians*, *Reptiles/Megafauna*, *Birds*, *Mammals* | Diversify across biomes; mass extinctions (impacts, flood basalts, glaciations) clear niches and trigger adaptive radiations. |
| **5. Sapient Spark** | *Emergent Sapient Clade* (Mammalian, Avian, Reptilian, or Arthropod!) | Any high-`sapience_potential` clade surviving environmental bottlenecks (or touched by a player Monolith) can cross the tool-use threshold into **Civilization**. |

#### v1 Pack 2: `daisyworld` (Tutorial & Gaia Lab)
- Two clades (*Black Daisies*, $\alpha = 0.25$; *White Daisies*, $\alpha = 0.75$) on a land-heavy planet orbiting a steadily brightening star—demonstrating emergent planetary temperature homeostasis without centralized control.

#### Future Expansion Packs (`xeno-*`, Zero Engine Rewrite)
Because `SolventKind`, `GasProfile`, and `GasFlux` are parameterized vectors:
- **`xeno-titan` (Cryo-Ammonia / Methane):** Liquid `NH3`/`CH4` seas at $-90^\circ\text{C}\text{ to }-30^\circ\text{C}$, azolipid aero-plankton, ultra-slow silicon-nitrogen lithotrophs.
- **`xeno-sulfurous` (Volcanic / Venusian Cloud):** `H2S`/elemental-sulfur redox mats near volcanic vents, buoyant upper-atmosphere photosynthetic floaters.
- **`xeno-mycelial` (SimEarth Tribute):** Carniferns, continental fungal networks, and hive-mind insectoids with distinct ecological footprints.

---

### 4.4 Intelligent Life — The "Achievement → Disaster" Antagonistic Model

This is the signature thematic twist of **Chromatic Earth**: intelligent life is **not** a benign tech-tree victory lap, nor does it escape to space. It is modeled as a **spatially explicit socio-ecological overshoot system** inspired by the **HANDY** (*Human And Nature Dynamics*) model and *The Limits to Growth*—running directly on the planetary CA grid.

#### Per-Cell Civilization State
- `faction_id: u8` (up to 16 rival polities/cultures with distinct chromatic map colors)
- `pop_density: f32` (scales from thousands in agrarian villages to tens of millions in megacities)
- `tech_tier: u8` (`0: None`, `1: Forager`, `2: Agrarian`, `3: Bronze/Iron`, `4: Industrial`, `5: Atomic`, `6: Late-Anthropocene`)
- `wealth_surplus: f32`, `scarcity_stress: f32`, `war_intensity: f32`, `local_pollution: f32`

#### The Four-Act Trajectory

1. **Act I — The Achievement (Tiers 1–3: Forager → Agrarian → Classical):**
   - When a clade crosses the sapience threshold, the game celebrates with a milestone notification, a warm musical bloom, and golden hearth-lights on the 3D globe's night side.
   - Tribes settle along fertile river deltas (`river_flux` + `soil_fertility`), expand into rival kingdoms, clear modest cropland, and develop trade. At this stage, planetary health still looks resilient; the player feels pride in having nurtured intelligence from primordial ooze.
2. **Act II — The Great Acceleration (Tiers 4–5: Industrial → Atomic):**
   - Driven by an innate **growth & consumption imperative** (every faction tries to maximize population, wealth, and military security relative to rivals—a planetary Prisoner's Dilemma):
     - Civilizations tap buried Layer-1 **`fossil_carbon`** reserves, unlocking explosive carrying capacity far beyond natural renewable limits.
     - Exponential growth drives rapid **deforestation** (raising regional heat/erosion), **soil exhaustion**, **ocean depletion**, and massive **`CO2` + `toxins`** emissions.
     - **Feedback Delay:** Climate warming, sea-level rise, and soil collapse lag behind emissions by decades—so civilizations keep expanding deep into **overshoot** before feeling the full penalty.
3. **Act III — Resource Wars & The Disaster (Overshoot → Collapse):**
   - As `fossil_carbon` depletes, coastlines flood, droughts strike breadbaskets, and `scarcity_stress` spikes across neighboring factions:
     - **Territorial & Resource Warfare:** High-stress factions attack neighbors holding fertile land, freshwater rivers, or remaining fossil reserves. War destroys infrastructure, torches biomes, and spikes mortality.
     - **Nuclear Escalation (Tier 5–6):** Desperate Atomic/Late-Anthropocene factions under existential stress can trigger thermonuclear exchanges—creating localized `radiation` scars and lofting stratospheric `aerosols` (**Nuclear Winter**) that crash global temperatures and collapse agriculture worldwide.
   - **Population Crash:** Simultaneous famine, climate extremes, toxic pollution, and warfare trigger a dramatic collapse (typically losing 75–98% of peak population, with possible total sapient extinction). Night-side city lights visibly dim and flicker out across the spinning 3D globe.
4. **Act IV — Deep-Time Aftermath (Gaia's Reckoning):**
   - The simulation does **not** abruptly end on collapse. If the planet avoided an irreversible Venusian runaway greenhouse, players can fast-forward millennia to watch forests reclaim ruined megacities, silicate weathering slowly draw down `CO2`, biodiversity rebound from surviving hardy clades—and perhaps a second sapient species eventually emerge among the ruins.

#### Player Agency vs. Inevitability
- The player cannot simply click "make humans peaceful and green." Instead, the player exercises **macro-planetary stewardship** (reforestation, carbon scrubbing, orbital sunshades, cooling poles, or drastic ecological interventions like targeted disasters/plagues to break overshoot early).
- Balancing a civilization without letting it either starve or wreck the biosphere is a tense, morally provocative puzzle—and watching an unmanaged civilization inevitably overshoot and crash delivers the exact *"at first an achievement, then a disaster"* arc.

---

## 5. Player Tools, Time Scales, Scenarios & Observatory

### 5.1 Seamless Time Scales
| Scale | Sim Pace | Active Emphasis |
| :--- | :--- | :--- |
| **Eon (Deep Time)** | ~40 Myr / sec | Rapid supercontinent cycles, silicate recovery, fast Hadean-to-Sapience runs |
| **Geologic** | ~5 Myr / sec | Continental drift, volcanism, ocean formation, silicate thermostat |
| **Evolutionary** | ~50 kyr / sec | Speciation, Great Oxidation, flora colonization, mass extinctions |
| **Civilized** | ~5 yr / sec | Settlements, empires, industrialization, climate crisis, wars, collapse |

Players can switch time scales manually or enable **Auto-Scale** (automatically slows down from Eon/Geologic → Evolutionary when life diversifies, and Evolutionary → Civilized when sapience dawns). Speed controls: `Space` (Pause), `1×`, `4×`, `16×`, `64×` (Turbo), `256×` (Hyper-Warp), `[` / `]` speed stepping, plus `⏭` (`.`) instant `+200`-tick epoch burst.

### 5.2 Player Terraforming & Stewardship Tools (Omega $\Omega$ Budget)
- **Geosphere:** Raise Land, Lower Land, Trigger Volcano, Tectonic Push, **Asteroid Impact** (clears dominant clades & triggers impact winter).
- **Climate & Water:** Inject $\text{CO}_2$, Scrub $\text{CO}_2$, Seed Rain/Moisture, Freeze/Ice Brush, **Orbital Sunshade** (temporary solar dimming).
- **Biosphere:** Seed Clade (paint any unlocked taxon), Mutagen Pulse (accelerate local speciation), **Monolith** (spark sapience in an eligible fauna cell).
- **Crisis / Reset:** Pandemic Pulse, Solar Flare (radiation burst).
- **Omega ($\Omega$) Energy:** Unlimited in Sandbox & `grade-3`..`grade-5`; finite & regenerating (from planetary insolation + biodiversity) in `grade-6`..`insane`.

### 5.3 Curated Playable Scenarios
| Scenario ID | Title | Starting State & Goal |
| :--- | :--- | :--- |
| **`living-earth`** _(Default / Classic Mode)_ | **Living Earth** | Early oceanic planet with primitive microbes. Guide life through oxygenation, terrestrial forests, and sapience—then confront the Anthropocene crisis. |
| **`daisyworld`** | **Daisyworld** | Lovelock & Watson's classic 2-species albedo world orbiting a brightening sun. Interactive 2-minute introduction to Gaian feedback loops. |
| **`cambrian-bloom`** | **Cambrian Bloom** | Warm shallow seas poised for explosive multicellular radiation and land colonization. |
| **`anthropocene-brink`** | **Anthropocene Brink** | Starts directly in the Industrial/Atomic era with rival factions, soaring $\text{CO}_2$, and shrinking fossil reserves. Immediate high-stakes crisis stewardship. |
| **`snowball-earth`** | **Snowball Earth** | Frozen high-albedo ice planet. Use volcanism and greenhouse gases to thaw the oceans without overshooting into a hothouse. |
| **`red-frontier`** | **Red Frontier (Mars-like)** | Cold, arid, low-pressure desert world. Melt polar volatiles, thicken the atmosphere, and seed extremophiles. |

### 5.4 Map Data Overlays & Planetary Observatory
Toggleable instantaneously in both **3D Globe** and **2D Map** (`1`–`6` keys):
1. **Natural / Biome** — Lush chromatic terrain, polar ice, clouds, and glowing nocturnal city lights / volcanic vents.
2. **Elevation & Plates** — Topographic contours, tectonic plate boundaries, and drift arrows.
3. **Temperature & Winds** — Thermal heatmap + animated 3-cell wind streamlines.
4. **Moisture & Hydrology** — Rainfall intensity, aridity, and carved river networks.
5. **Biosphere & Clades** — Dominant clade map + biodiversity hotspots.
6. **Civilization & Stress** — Faction territories, fossil reserves, pollution plumes, and active warzones.

**Observatory Drawer (`G` key):** Collapsible multi-series sparkline & full-history charts tracking Global Mean Temperature, Sea Level, Atmospheric Gases ($\text{CO}_2$/$\text{O}_2$/$\text{CH}_4$/Aerosols), Clade Biomass Stack, and Civilization Population vs. Ecological Stress. Clicking any cell opens a compact **Cell Inspector** card.

---

## 6. Dual 3D Globe & 2D Map Rendering & Chromatic Visuals

### 6.1 3D Globe Renderer (`src/render/globe3d.js`)
- Built with the repo's shared Three.js module (`../../lib/three/three.module.js`, zero external CDN fetches).
- **Multi-Pass Procedural Planet:**
  - **Surface Mesh:** High-segment `SphereGeometry` with vertex displacement from the live elevation texture, custom `ShaderMaterial` blending biome albedo, specular ocean glint, polar ice roughness, and night-side emissive city lights / lava / nuclear flashes.
  - **Cloud & Aerosol Shell:** Slightly larger concentric transparent sphere scrolling with wind vectors; turns thick and dusty/sooty during volcanic or nuclear winters!
  - **Atmospheric Halo:** Fresnel Rayleigh/Mie scattering rim shader whose tint shifts dynamically with atmospheric composition (thin rust on Mars-like worlds, clear azure on oxygenated Earth, hazy amber-brown under heavy industrial smog).
- **Controls:** Smooth damped OrbitControls (drag to rotate, scroll/pinch to zoom), toggleable Day/Night sun rotation vs. Full-Lit inspection, and accurate raycast brush painting directly on the 3D sphere.

### 6.2 2D World Map Renderer (`src/render/map2d.js`)
- High-DPI HTML5 Canvas equirectangular projection with smooth zoom/pan, horizontal wrap-around painting, animated wind/ocean streamlines, crisp faction borders, and direct click-drag brush application—honoring *SimEarth*'s iconic map ergonomics.

### 6.3 Chromatic Color System (ThemeCAD + OKLab)
Following [`chromatic-breakout/theme.themecad.js`](../chromatic-breakout/theme.themecad.js) and [`docs/theme-standardization-strategy.md`](../../docs/theme-standardization-strategy.md):
- **11 ThemeCAD-Solved Palettes (`theme.themecad.js`):** `mainMenu`, `synthwave`, `hydroZone`, `jungleBiome`, `rosewood`, `amberCrt`, `solstice`, `newGame`, `questLog`, `powerUp`, and `hardcoreMode`, compiled via `npm run solve:theme` and `npm run solve:paths` into `tokens.css`, `themes.js`, and `theme-paths.js`.
- **Planetary Semantic Tokens:** High-contrast OKLab tokens for HUD panels, chart series (`--series-temp`, `--series-co2`, `--series-o2`, `--series-biomass`, `--series-pop`, `--series-stress`), and overlay legends so telemetry remains WCAG-readable across every theme.
- **Live `ChromaticGraph` Modulation (`src/color/chromaticGraph.js`):** Subtly shifts UI accent hues along same-polarity OKLab edges to mirror planetary state (glacial cyan during Snowball, verdant teal at peak Gaia biodiversity, industrial ochre during Great Acceleration, ember crimson during Collapse). Respects **Lock Theme** (`?lockTheme=1`) and `cognotik:theme` site sync.

---

## 7. Adaptive Procedural Audio (Tartlet + Web Audio SFX)

Following [`chromatic-breakout/src/audio/audioManager.js`](../chromatic-breakout/src/audio/audioManager.js):
- **Deferred Gesture Unlock:** Zero Web Audio initialization until first pointer/key interaction.
- **Adaptive Tartlet Soundtrack (`audio/soundtrack.tartlet` + `<tartlet-player>`):**
  - Batched 5 Hz parameter updates driven by planetary telemetry (`era`, `biodiversity`, `civ_intensity`, `ecological_stress`, `collapse_aftermath`):
    - *Geologic:* Deep resonant sub-drones and mineral chimes.
    - *Biosphere Bloom:* Lush, evolving harmonic arpeggios scaling with clade diversity.
    - *Civilization Rise:* Warm, hopeful rhythmic pulse celebrating the achievement of intelligence.
    - *Overshoot & Collapse:* Rising industrial dissonance and low brass tension → stark, sparse ambient elegy after population crash.
- **Procedural `SfxEngine` (`src/audio/sfxEngine.js`):**
  - Tectonic rumble for land raising/volcanoes, crisp water wash for rain, crystalline harmonic chime for speciation, warm triad for first settlement, muffled distant concussions for resource wars/nuclear strikes, subtle alert ping for climate tipping points.
- **Working Synth Drawer & Site Sync:** Fully wired to `cognotik:audio` mute/volume events and `<cognotik-game-bar>`, with a live, functional Synth control drawer inside the Game Settings modal (avoiding dead/no-op toolbar buttons).

---

## 8. 11-Level Difficulty Calibration

Fully compliant with [`docs/difficulty-standard.md`](../../docs/difficulty-standard.md) via standalone-safe `src/difficultySync.js` + `src/difficultyConfig.js`, anchored at **`grade-10` (Normal)**:

| Parameter | `grade-3` (G3) | `grade-6` (G6) | `grade-10` (Normal) | `hard` | `very-hard` | `insane` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Omega ($\Omega$) Energy** | Unlimited | Generous (2.0×) | **Standard (1.0×)** | Tight (0.65×) | Scarce (0.4×) | Minimal (0.2×) |
| **Climate Tipping Sensitivity** | Forgiving (0.6×) | Mild (0.8×) | **Realistic (1.0×)** | Sharp (1.25×) | Volatile (1.5×) | Hair-Trigger (1.8×) |
| **Civilization Consumption Rate** | Gentle (0.5×) | Moderate (0.75×) | **Relentless (1.0×)** | Aggressive (1.3×) | Voracious (1.6×) | Extreme (2.0×) |
| **Resource War Escalation** | Low / No Nukes | Moderate | **Standard (Atomic)** | High | Very High | Immediate |
| **Natural Disasters** | Rare | Occasional | **Standard** | Frequent | Severe | Relentless |
| **Gaia Advisor Tips** | Auto-shown | Optional | **Optional** | Off by default | Off | Disabled |

> **Pedagogical Clarity:** Younger players (`grade-3`..`grade-6`) can experiment freely with Daisyworld, oceans, forests, and continents with unlimited or generous energy and clear plain-English cause-and-effect explanations, while `grade-10` through `insane` deliver the full, unforgiving *SimEarth* + Anthropocene overshoot challenge.

---

## 9. UX, Consolidated Settings, URL Sync & Platform Standards

### 9.1 Clean HUD & Consolidated Settings Modal
Applying lessons from sibling games:
- **Zero Clutter:** Full-bleed `100dvh` stage with zero scrollbars, no persistent game title in gameplay HUD, and exact `<cognotik-game-bar>` top-left clearance (`--cognotik-safe-left`, `--cognotik-safe-top`).
- **Consolidated Game Settings Popup (`S` key or gear button):** Collects **Scenario / Classic Mode**, **Difficulty (11-level)**, **Theme / Spectrum + Lock Theme**, **Audio / Mute / Synth controls**, **Grid Resolution**, and **Observer Mode** in one clean modal—fully synchronized bidirectionally with `<cognotik-game-bar>` (`cognotik:theme`, `cognotik:audio`, `cognotik:difficulty`).
- **Jargon-Free Player Copy:** Keep technical terms ("Rust", "WASM", "Cellular Automaton", "OKLab") out of gameplay buttons and `COGNOTIK.md`; use inviting planetary terms (*Living Earth*, *3D Globe / 2D Map*, *Time Scale*, *Observatory*).

### 9.2 Controls & Keyboard Shortcuts
- **Mouse / Touch:** Drag to orbit (3D) or pan (2D); scroll/pinch to zoom; left-click/drag with active tool to terraform; hover/tap in Inspect mode for cell readouts.
- **Shortcuts:**
  - `V` — Toggle 3D Globe / 2D Map
  - `Space` — Pause / Resume · `[` / `]` — Slower / Faster
  - `1`–`6` — Switch Data Overlays (Biome, Elevation, Temp/Wind, Moisture, Biosphere, Civilization)
  - `G` — Toggle Observatory Telemetry Graphs
  - `S` — Open Game Settings modal · `M` — Mute audio · `?` — Help & Feedback Guide · `Esc` — Close modal / return to Inspect tool

### 9.3 Linkable URL Settings (`src/urlSettings.js`)
Bidirectionally synced via `history.replaceState` (omitting defaults, preserving `?theme=`, `?mute=`, `?sound=`):
- `?scenario=living-earth|daisyworld|cambrian-bloom|anthropocene-brink|snowball-earth|red-frontier` (default: `living-earth`)
- `?view=3d|2d` (default: `3d` on WebGL-capable devices, graceful `2d` fallback)
- `?overlay=biome|elevation|temp|moisture|biosphere|civ` (default: `biome`)
- `?grid=compact|standard|high` (default: `standard`)
- `?seed=<int>` (deterministic planet seed)
- `?scale=geologic|evolutionary|civilized` (default: scenario-defined)
- `?difficulty=<id>` (default: `grade-10`)
- `?lockTheme=1`

### 9.4 Deterministic Verification Hook
Expose `window.__CHROMATIC_EARTH__` for Playwright E2E tests and narrated demo capture: deterministic `step(ticks)`, `getTelemetry()`, `setOverlay()`, `setView()`, `applyTool(x, y, tool)`, and `loadScenario(id, seed)`.

---

## 10. Native Verification CLI (`earth-cli`)

Because complex coupled CA systems can easily suffer from subtle runaway instabilities (e.g., every planet freezing into Snowball Earth, or civilizations collapsing in 2 ticks instead of exhibiting a dramatic rise-and-fall arc), `engine/earth-cli` runs headless multi-seed experiments natively at 100× browser speed:

```bash
# 1. Verify Daisyworld self-regulation across rising solar luminosity
earth-cli verify-daisyworld --ticks 4000 --out reports/daisyworld.csv

# 2. Run 20 seeded Living Earth worlds from Hadean → Anthropocene and check arc metrics
earth-cli bench --scenario living-earth --seeds 1..20 --ticks 12000 --out reports/earth_arc.json

# 3. Inspect a single seed's full civilization overshoot & collapse curve
earth-cli run --scenario anthropocene-brink --seed 42 --ticks 3000 --csv reports/collapse_42.csv
```

**Automated Ecological Invariants Checked in CI:**
- **Daisyworld Homeostasis:** With daisies enabled, mean temperature stays within $\pm 4^\circ\text{C}$ of optimal across a $+25\%$ luminosity ramp where a dead control planet swings $> 35^\circ\text{C}$.
- **Great Oxidation Emergence:** Cyanobacteria reliably raise $\text{O}_2$ from $< 0.5\%$ to $> 15\%$ within the Evolutionary epoch on standard Earth seeds.
- **Anthropocene Arc:** On `anthropocene-brink` and unmanaged `living-earth` seeds, civilizations reliably achieve a clear growth peak ($\ge 3\times$ initial population, Industrial/Atomic tier) followed by measurable ecological degradation ($\text{CO}_2$ + stress surge) and a dramatic population collapse ($> 60\%$ drop from peak) without NaNs or numerical blowups.

---

## 11. Repository & File Layout

```text
Games/games/chromatic-earth/
├── index.html                      # Main PWA shell, HUD, Toolbelt, Observatory, Settings modal, <tartlet-player>
├── style.css                       # 100dvh layout, --cognotik-safe-* clearance, responsive 3D/2D stage
├── app.webmanifest                 # Standalone PWA manifest
├── sw.js                           # Offline-first Service Worker (caches JS, CSS, WASM, packs, audio)
├── entry.json                      # Cognotik catalog metadata (tags: ["Strategy", "3D & Voxel", "Creative & Sandbox", "Educational"])
├── COGNOTIK.md                     # Player-facing guide (jargon-free, 60–180 lines)
├── README.md                       # Developer & Cargo/WASM build quickstart
├── plan.md                         # This document
├── idea.md                         # Original concept notes
├── catalog-display.js              # Custom 3D spinning chromatic globe backdrop for Cognotik Games hub
├── theme.themecad.js               # 11-palette ThemeCAD OKLab specification
├── tokens.css / themes.js / theme-paths.js / theme-boot.js
├── logo.svg / favicon.svg / favicon-32.png / apple-touch-icon.png
├── package.json                    # Web scripts, eslint, prettier, playwright, wasm build hooks
├── setup / serve / build / test / check
├── audio/
│   └── soundtrack.tartlet          # Adaptive planetary-era procedural soundtrack
├── vendor/
│   └── tartlet-player.mjs          # Vendored Tartlet Web Component
├── packs/                          # Data-driven biosphere definitions (expandable to xenobiology)
│   ├── earth-historical.json
│   └── daisyworld.json
├── wasm/                           # Prebuilt wasm-pack output (served statically by PWA)
│   ├── earth_wasm.js
│   └── earth_wasm_bg.wasm
├── engine/                         # Rust Cargo Workspace
│   ├── Cargo.toml                  # Workspace manifest
│   ├── earth-core/                 # SoA Spherical-Metric CA Engine
│   │   └── src/ (lib.rs, grid.rs, worldgen.rs, geo.rs, hydro.rs, climate.rs, biome.rs,
│   │             biosphere.rs, pack.rs, civ.rs, scenarios.rs, render_pack.rs)
│   ├── earth-wasm/                 # wasm-bindgen bridge for Web Worker
│   │   └── src/lib.rs
│   └── earth-cli/                  # Native headless runner & ecological invariant verifier
│       └── src/ (main.rs, verify.rs, bench.rs)
├── src/                            # Browser Frontend (Vanilla ESM)
│   ├── main.js                     # Entrypoint, input wiring, HUD, consolidated Settings modal
│   ├── urlSettings.js              # Bidirectional URLSearchParams helper
│   ├── difficultySync.js / difficultyConfig.js
│   ├── sim/
│   │   ├── worker.js               # Dedicated Web Worker hosting earth-wasm
│   │   └── simClient.js            # Promise/event RPC client + transferable buffer manager
│   ├── game/
│   │   ├── controller.js           # Time scales, Omega budget, tool state, milestones, scenarios
│   │   └── advisor.js              # Optional plain-English Gaia cause-and-effect tips
│   ├── color/
│   │   ├── oklab.js / chromaticGraph.js / themeSync.js
│   ├── audio/
│   │   ├── audioManager.js / audioSync.js / sfxEngine.js
│   ├── ui/
│   │   ├── charts.js               # Multi-series Canvas telemetry graphs (Observatory)
│   │   └── inspector.js            # Cell readout card & milestone feed
│   └── render/
│       ├── globe3d.js              # Three.js displaced 3D globe, atmosphere halo, clouds, night lights
│       └── map2d.js                # Crisp 2D equirectangular map, streamlines, faction borders
├── tests/                          # JS unit tests + Playwright E2E specs
└── e2e/ & demo/                    # Narrated demo series scripts & captured media
```

---

## 12. Phased Implementation Roadmap & Verification

### Phase 1 — Rust Core CA Engine (`earth-core`) & Ecological Invariants (`earth-cli`)
- Initialize Cargo workspace under `engine/`.
- Implement spherical-metric SoA `Grid`, deterministic seeded `worldgen` (Voronoi plates + fBm elevation), Layer 1 (`geo.rs` tectonics/volcanism + `hydro.rs` D8 rivers/erosion/sea level/weathering), and Layer 2 (`climate.rs` radiative balance, 3-cell winds, moisture, greenhouse/aerosol forcing + `biome.rs`).
- Implement declarative `BiospherePack` loader (`pack.rs`), Layer 3 ecology/speciation (`biosphere.rs`), and the spatially explicit antagonistic civilization engine (`civ.rs`: growth, fossil extraction, pollution, resource wars, nuclear winter, overshoot & collapse).
- Build `earth-cli` and run automated multi-seed verification for `daisyworld`, `living-earth`, and `anthropocene-brink`.
- **Exit Criteria:** `cargo test` passes unit & conservation tests (zero NaNs, bounded energy/mass, polar symmetry), and `earth-cli` confirms Daisyworld homeostasis, Great Oxidation emergence, and a compelling Civilization Achievement → Collapse curve across 20 seeds.

### Phase 2 — WASM Bridge & Web Worker Runtime (`earth-wasm` + `src/sim/`)
- Build `earth-wasm` (`wasm-pack build --target web`) exposing packed RGBA/emissive/elevation visualization buffers and compact telemetry structs.
- Wire `src/sim/worker.js` and `src/sim/simClient.js` with transferable `ArrayBuffer` ping-ponging and fixed-timestep scheduling.
- **Exit Criteria:** Standard `128 × 64` world ticks smoothly at $\ge 30$ sim ticks/sec in the worker with $< 1\text{ ms}$ main-thread messaging overhead.

### Phase 3 — Dual 3D Globe & 2D Map Renderers (`src/render/`)
- Build `src/render/globe3d.js` using shared Three.js: displaced sphere, custom biome/ocean/emissive shader, animated cloud/aerosol shell, Fresnel atmosphere rim, day/night terminator, OrbitControls, and raycast brush painting.
- Build `src/render/map2d.js`: equirectangular Canvas map with zoom/pan, horizontal wrap, wind streamlines, faction borders, and fast brush painting.
- Wire seamless `V`-key view toggling and all 6 data overlays (`1`–`6`).
- **Exit Criteria:** Locked 60 FPS orbiting/panning in both 3D and 2D views; live terraforming brush paints visibly on both the 3D globe and 2D map; nocturnal city lights visibly bloom during civilization growth and dim during collapse.

### Phase 4 — Gameplay Loop, Observatory Graphs & Consolidated UI
- Implement `src/game/controller.js` (Time Scales + Auto-Scale, Omega $\Omega$ energy budget, all terraforming/biotic/disaster tools, all 6 curated scenarios, and narrative milestone banners for key planetary transitions).
- Implement `src/ui/charts.js` (Observatory multi-series graphs) and `src/ui/inspector.js` (Cell Inspector).
- Build the consolidated **Game Settings** popup modal (Scenario/Classic Mode, Difficulty, Theme, Audio/Synth, Grid Resolution) with full `<cognotik-game-bar>` sync.
- **Exit Criteria:** Full playable loop from Hadean ocean to Anthropocene collapse (and Daisyworld tutorial) with clear visual/graph feedback and zero UI clutter.

### Phase 5 — ThemeCAD, Tartlet Audio, 11-Level Difficulty & Cognotik Standards
- Author `theme.themecad.js` (11 OKLab palettes) and wire `ChromaticGraph` + `themeSync.js`.
- Author `audio/soundtrack.tartlet` (validated with `check` / `sanity`) and wire `audioManager.js`, `audioSync.js`, `sfxEngine.js`, and the live Synth drawer.
- Wire 11-level difficulty (`difficultySync.js`, `difficultyConfig.js`), bidirectional URL settings (`urlSettings.js`), `<cognotik-game-bar>` clearance, `entry.json`, `COGNOTIK.md`, `README.md`, `logo.svg`, favicons, `sw.js`, and `catalog-display.js`.
- **Exit Criteria:** `./check` passes (Cargo tests, WASM build, ESLint, Prettier, ThemeCAD, Tartlet, JS tests) and `npm run standards:check -- --only=chromatic-earth` passes from the `Games` root.

### Phase 6 — Playwright E2E Verification & Narrated Demo Series
- Write `tests/e2e.spec.js` testing boot, 3D Globe ↔ 2D Map toggle, data overlay switching, terraforming tool application, Daisyworld & Anthropocene scenario loading, Observatory charts, Settings/Difficulty/Theme sync, URL persistence, and zero console errors.
- Record a narrated multi-episode Playwright demo series showcasing: (1) Shaping a Living Planet (3D Globe & 2D Map), (2) Daisyworld & Gaian Feedback Loops, (3) From Microbes to Megacities — The Achievement & The Disaster, and (4) Observatory Graphs, Themes & Difficulty Tiers.

---

## 13. Future Revisions Roadmap (Post-v1 Architecture Hooks)

The v1 engine is explicitly structured to unlock post-v1 expansions cleanly:

1. **Sci-Fi Xenobiology Packs (`packs/xeno-*.json`):**
   - Add selectable planetary chemistry presets (*Cryo-Ammonia Titan*, *Sulfurous Cloud World*, *Silicon-Lithotroph Super-Earth*, *Mycelial Hive World*) using v1's existing `BiospherePack` schema, plus custom JSON pack import/export so players can author their own alien ecosystems.
2. **Geodesic Hex/Pentagon Grid (`GridTopology`):**
   - Optional Goldberg polyhedron grid eliminating all polar anisotropy for ultra-high-fidelity atmospheric and tectonic fluid dynamics.
3. **Deep Cultural & Ideological Divergence:**
   - Expand civilization factions with emergent cultural traits (agrarian conservatism vs. hyper-industrialism) while keeping the core ecological-overshoot tension intact.
4. **Planetary Time-Lapse Exporter:**
   - Export a compressed WebM/GIF time-lapse of your planet's 4-billion-year history directly from the browser for sharing alongside the seed URL.
