# Chromatic Fishes — Detailed Design & Implementation Plan

> **Game ID:** `chromatic-fishes`  
> **Title:** Chromatic Fishes  
> **Category:** 3D Artificial Life, Selective Breeding & Aquarium Sandbox  
> **Spiritual Predecessor:** _El-Fish_ (AnimaTek / Maxis, 1993 — Vladimir Pokhilko & Alexey Pajitnov)  
> **Tech Stack:** Static ESM (Zero-Build, Zero Runtime Dependencies) · Three.js + Custom WebGL2 GLSL Shaders · GPU Turing Reaction-Diffusion Baker · ThemeCAD (OKLab `ChromaticGraph`) · Tartlet Procedural Ambient Audio  
> **Sibling Architecture:** [`chromatic-balls`](../chromatic-balls/) · [`chromatic-invaders`](../chromatic-invaders/) · [`chromatic-breakout`](../chromatic-breakout/) · [`3d-checkers`](../3d-checkers/)  
> **Standards Alignment:** [`docs/game-standards.md`](../../docs/game-standards.md) · [`docs/difficulty-standard.md`](../../docs/difficulty-standard.md) · [`docs/ux-standards.md`](../../docs/ux-standards.md) · [`docs/dev-experience.md`](../../docs/dev-experience.md) · [`docs/theme-standardization-strategy.md`](../../docs/theme-standardization-strategy.md)

---

## 1. Vision & Core Concept

**Chromatic Fishes** is a modern, high-fidelity 3D resurrection of the landmark 1993 artificial-life software toy **_El-Fish_** (co-created by Vladimir Pokhilko and Alexey Pajitnov, published by Maxis).

In 1993, _El-Fish_ captivated players with a visionary idea: catch wild fish from a pond, selectively breed them across hundreds of genetic attributes saved in `.roe` genome files, sculpt custom aquariums with fractal plants, and listen to procedurally composed ambient music. Its legendary Achilles' heel was hardware: rendering a single bred fish into 256 smooth animation frames took hours on a 386/486 CPU—so long that the manual joked players should _"alphabetize a bag of M&Ms"_ while waiting.

**Chromatic Fishes** fulfills _El-Fish_'s original dream in real time inside the browser, built around two foundational pillars:

1. **Showcase-Grade Real-Time 3D Aquatic Rendering:**
   - Zero pre-rendered sprites and zero wait times. Every bred specimen is synthesized on the fly into an **anatomically articulated parametric 3D fish mesh** (body cross-sections, operculum gills, 3D corneal eyes, and 7 ray-and-membrane fin structures).
   - A GPU-accelerated **Turing reaction-diffusion pattern baker** synthesizes high-resolution **chromatophore & scale-normal maps** in under 15 milliseconds upon hatching.
   - Custom physically-based WebGL2 shaders render **thin-film structural iridescence** (guanine crystal interference), **backlit subsurface scattering (SSS)** through translucent fins and pale bodies, **wet-epidermis clearcoat specular**, **world-space dynamic water caustics**, and **real-time traveling-wave undulatory swimming** inside a refractive 3D aquarium with volumetric god-rays and swaying fractal flora.
2. **Biorealistic Diploid Phenotype Genetics & Selective Breeding:**
   - Rather than opaque random sliders, every fish carries a **true diploid genome** (paired homologous chromosomes across 6 linkage groups and ~32 biologically grounded loci) modeled after real ornamental ichthyology (_Danio rerio_, _Betta splendens_, _Poecilia reticulata_, Koi, and Discus).
   - Phenotypes emerge from authentic **Mendelian dominance, incomplete dominance, codominance, epistasis** (e.g., _mitfa_ albinism masking melanin stripes), **cellular Turing pattern kinetics** (stripes ↔ bars ↔ spots ↔ labyrinths), **polygenic morphometrics**, **transposable marble/koi elements**, and **pedigree-tracked inbreeding depression ($F$)**—rewarding real-world breeding strategies like line-breeding, test-crossing for hidden recessive carriers, and outcrossing with wild Pond catches.

---

## 2. Core Gameplay Loop & Game Modes

### 2.1 The Four-Station Aquarium Loop

Players seamlessly orbit, zoom, and switch between four connected views within a unified 3D workspace:

1. **The Show Tank (3D Living Aquarium):**
   - Watch your prized school swim with realistic 3D boid/schooling and curiosity AI, interact by dropping food pellets or tapping the glass, customize fractal plants and hardscape, adjust lighting moods, or enter **Zen / Screensaver Mode** (pure borderless 3D aquarium).
   - Click any fish to enter **Macro Photo / Inspect Mode**—a smooth camera lock with shallow depth-of-field that tracks the fish up close so you can admire individual iridescent scales, fin rays, and genetic traits.
2. **The Wild Pond (Genetic Expedition):**
   - Cast into distinct ecological biomes (**Sunlit Stream**, **Coral Lagoon**, **Amazonian Blackwater**, **Koi Mountain Spring**, **Abyssal Trench**) to catch wild founder specimens with natural regional alleles and high genetic vigor ($F = 0$), replenishing your gene pool just like _El-Fish_'s Pond.
3. **The Hatchery (Selective Breeding & Mutagen Lab):**
   - Pair any **Sire** and **Dam** from your tanks. The engine simulates **diploid meiosis with chromosomal crossover** and optional **Mutagen exposure** (honoring _El-Fish_'s mutation tool) to spawn a live 3D clutch of **6–12 Fry**.
   - Fry are rendered instantaneously in a real-time 3D nursery tray where you can inspect them from every angle, compare karyotypes/pedigrees, keep standout individuals, release extras, or select a pair to breed the next generation ($F_1 \to F_2 \to F_n$).
4. **The Herbarium & Tank Studio:**
   - Grow procedural **L-system / fractal aquatic plants** (Vallisneria ribbons, branching Anubias, feather-leaf Cabomba, glowing abyssal kelp) with their own simple growth seeds, arrange river stones and driftwood, and tune airstone bubble columns.

### 2.2 Game Modes

| Mode                                 | URL Param                        | Structure                                               | Description                                                                                                                                                                                                     |
| :----------------------------------- | :------------------------------- | :------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Breeder's Expedition** _(Default)_ | _(omitted)_ / `?mode=expedition` | Open aquarium + progressive **Ichthyology Commissions** | Fulfill collector breeding requests (e.g., _"Metallic Turquoise Halfmoon with Leopard Spots"_, _"True-Breeding Albino Crowntail"_) to unlock new Wild Pond biomes, rare aquascape flora, and larger Show Tanks. |
| **Free Aquarium (Sandbox)**          | `?mode=sandbox`                  | Pure _El-Fish_ software-toy sandbox                     | All Pond biomes, fractal plant tools, direct Gene Editor, Mutagen Chamber, and one-click **Zen / Screensaver Mode** unlocked from the start.                                                                    |
| **Genetics Challenge**               | `?mode=challenge`                | Generation-limited breeding puzzles                     | Reach a target multi-trait phenotype in $\le N$ generations while keeping inbreeding coefficient $F$ below a vigor cap; scored with Par generation medals and seeded shareable URLs.                            |

---

## 3. Biorealistic Diploid Genetics & Phenotype System

### 3.1 Diploid Genome Architecture (`src/genetics/genome.js`, `src/genetics/meiosis.js`)

Every fish stores a deterministic diploid genotype organized into **6 homologous chromosome pairs** (12 chromatids total), enabling realistic **genetic linkage** (nearby genes on the same chromosome tend to be inherited together unless separated by crossover) alongside **independent assortment** across chromosomes:

- **Discrete Mendelian Loci:** Represented as allele pairs `(a1, a2)` with defined dominance hierarchies (Complete Dominance, Incomplete Dominance, Codominance, or Epistatic Masking).
- **Polygenic Quantitative Loci:** Continuous morphological traits (body depth, fin elongation, scale size, iridophore platelet thickness) are governed by **2–3 additive diploid loci** per trait ($\text{value} = \frac{1}{2k}\sum_{i=1}^{k}(a_{i,1} + a_{i,2}) + \epsilon_{\text{dev}}$), where $\epsilon_{\text{dev}}$ is a tiny deterministic developmental noise seeded per individual—producing smooth, natural sibling variation within every clutch.
- **Meiosis & Crossing Over:** For each chromosome pair in Sire and Dam, a recombination rate $r$ determines 0–2 chiasmata (crossover points) along the chromosome before randomly selecting one recombinant chromatid per parent.
- **Mutation & Mutagenesis:** Natural background point-mutation rate ($\mu_{\text{base}} = 0.004$ per locus) can be boosted in the **Mutagen Chamber** to trigger rare recessive discoveries, transposon jumps, or surreal _El-Fish_-style morphologies.
- **Portable `.roe` Serialization (`src/genetics/roeCodec.js`):** Honoring _El-Fish_'s iconic `.roe` files, any fish genome + pedigree metadata exports to a human-readable `.roe.json` file or a compact base64url string (`?roe=...`) so players can trade and breed each other's fish!

### 3.2 Complete Biorealistic Locus Map (6 Chromosomes, 30 Loci)

|  Chr  | Locus ID   | Biological Inspiration                                 | Inheritance                      | Phenotypic Expression                                                                                                                                                                                                    |
| :---: | :--------- | :----------------------------------------------------- | :------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | `MITFA`    | _mitfa_ (_nacre_ / albino master regulator)            | Complete Dom (`M > m_b > m_a`)   | `M/_`: Full melanophores; `m_b/m_b`: **Blond/Dilute** (golden/pale); `m_a/m_a`: **Albino** (epistatically suppresses all melanin, revealing pink translucent SSS & red eyes).                                            |
| **1** | `MEL_DENS` | Eumelanin / melanosome density                         | Polygenic (2 loci)               | Controls darkness of black stripes, dorsal saddle, and metallic backing contrast.                                                                                                                                        |
| **1** | `XAN_CAR`  | Xanthophore pteridine / carotenoid deposition          | Incomplete Dom (`X / x`)         | Controls yellow → amber → gold pigment saturation.                                                                                                                                                                       |
| **1** | `ERY_RED`  | Erythrophore red-shift pathway                         | Incomplete Dom (`R / r`)         | Shifts xanthophores toward crimson/vermilion/coral reds (`R/R` deep scarlet; `R/r` tangerine).                                                                                                                           |
| **1** | `LEUC_OPQ` | Leucophore uric-acid / pearl opacity                   | Complete Dom (`L > l_g`)         | `L/_`: Opaque/pearlescent flesh; `l_g/l_g`: **Glass / Ghost Fish** (high translucency with visible spine silhouette).                                                                                                    |
| **2** | `IRID_THK` | Guanine crystal platelet thickness ($d_{\text{film}}$) | Polygenic (2 loci)               | Physically drives thin-film interference wavelength: $120\text{ nm}$ (royal violet/blue) → $180\text{ nm}$ (electric turquoise) → $240\text{ nm}$ (emerald) → $310\text{ nm}$ (gold/copper).                             |
| **2** | `IRID_DNS` | Iridophore coverage & specular reflectance             | Polygenic                        | Intensity of structural iridescence across body and fin bases.                                                                                                                                                           |
| **2** | `DRAGON`   | _Irido-Melanophore Unit_ armor (_Betta_)               | Incomplete Dom (`D / d`)         | `D/D`: Thick, opaque metallic **Dragon Scale** armor plates over dark melanin backing.                                                                                                                                   |
| **2** | `PEARL_PB` | Multi-layer prismatic platelet scatter                 | Recessive (`p / p`)              | Adds wide-angle rainbow opalescence across scales and operculum.                                                                                                                                                         |
| **2** | `BIOLUM`   | Deep-sea luciferin-luciferase photophores              | Rare Recessive (`b / b`)         | Emissive bioluminescent lateral-line dots and fin-margin glow in dark/abyssal lighting.                                                                                                                                  |
| **3** | `CX41_PAT` | _cx41.8_ (_leopard_ connexin gap-junction)             | Codominant / Multi-allele        | Sets Turing reaction-diffusion $(F, k)$ regime: `S` (**Horizontal Stripes**), `B` (**Vertical Bars**), `L` (**Leopard Spots**), `M` (**Labyrinth Maze**). Heterozygotes produce hybrid broken-stripe / rosette patterns! |
| **3** | `PAT_FREQ` | Morphogen diffusion length scale                       | Polygenic                        | Spatial frequency (fine pinstripes/speckles vs. bold wide bands/ocelli).                                                                                                                                                 |
| **3** | `PAT_ANIS` | Directional chromatophore motility                     | Polygenic                        | Anisotropy tensor steering stripes horizontally, vertically, or diagonally.                                                                                                                                              |
| **3** | `KOI_MARB` | Transposable element (_Marble / Koi_ locus)            | Dominant + Somatic Var (`K / k`) | Overlays high-contrast calico/koi blotches (black/red/white patches) atop base pigmentation.                                                                                                                             |
| **3** | `COUNTER`  | Dorsal-ventral countershading gradient                 | Polygenic                        | Strength of dark dorsal ridge fading to silvery-white ventral belly + lateral metallic stripe.                                                                                                                           |
| **4** | `BODY_LEN` | Vertebral elongation allometry                         | Polygenic (2 loci)               | Sleek torpedo/danio (`1.4×`) vs. compact/round goldfish (`0.72×`).                                                                                                                                                       |
| **4** | `BODY_DPH` | Dorsoventral height compression                        | Polygenic (2 loci)               | Slender fusiform (`0.22`) vs. tall discoid **Discus / Angelfish** (`0.78`).                                                                                                                                              |
| **4** | `BODY_WDT` | Lateral fullness                                       | Polygenic                        | Knife-thin laterally compressed vs. plump Koi / Pearlscale body.                                                                                                                                                         |
| **4** | `HEAD_SNP` | Craniofacial / mouth orientation                       | Multi-allele                     | Terminal (generalist), Superior/Upturned (surface feeder), or Inferior/Blunt (bottom grazer).                                                                                                                            |
| **4** | `SCALE_SZ` | Dermal scale imbrication size                          | Polygenic                        | Micro-velvet scales vs. large mirror/koi scales visible in specular reflections.                                                                                                                                         |
| **5** | `KCNJ15`   | _kcnj15_ ion-channel fin-ray proliferation             | Incomplete Dom + Polygenic       | Drives fin elongation from wild short-fin (`Plakat`) → `Delta` → flowing `Veiltail` / `Halfmoon`.                                                                                                                        |
| **5** | `CAUD_FRM` | Caudal lobe bifurcation & sweep                        | Multi-allele                     | `Forked`, `Lunate` (crescent), `Spade`, `Halfmoon` (180° fan), or `Lyretail` (extended tips).                                                                                                                            |
| **5** | `ZIC_DT`   | _zic1/zic4_ enhancer deletion (**Double Tail**)        | Recessive (`dt / dt`)            | Splits caudal fin into twin symmetrical lobes and dramatically broadens the dorsal fin base.                                                                                                                             |
| **5** | `RD_CROWN` | Inter-ray webbing regression (**Crowntail**)           | Incomplete Dom (`Rd / rd`)       | Reduces membrane webbing between bony fin rays, creating spiky fringed **Combtail** (`Rd/rd`) or dramatic **Crowntail** (`Rd/Rd`).                                                                                       |
| **5** | `KCNH8_DE` | _kcnh8_ pectoral outgrowth (**Dumbo / Elephant Ear**)  | Recessive (`de / de`)            | Hyper-enlarged, fluttering fan-like pectoral fins with pearlescent sheen.                                                                                                                                                |
| **5** | `DORS_SL`  | Dorsal fin height & ray count                          | Polygenic                        | Low reef dorsal vs. soaring **Sailfin** crest.                                                                                                                                                                           |
| **6** | `EYE_IRIS` | Eye size & metallic iris tapetum                       | Polygenic                        | Subtle dark eye vs. gleaming gold/ruby/electric-blue iris ring.                                                                                                                                                          |
| **6** | `SWIM_MOD` | Axial stiffness & undulation frequency                 | Polygenic                        | Fast darting carangiform vs. sinuous ribbon-like anguilliform vs. stately veil-drift.                                                                                                                                    |
| **6** | `SCHOOL_B` | Shoaling affinity vs. territoriality                   | Polygenic                        | Tight synchronized schooling vs. independent curious tank explorer.                                                                                                                                                      |
| **6** | `VIGOR`    | Polygenic heterozygosity & immune fitness              | Computed ($1 - F$)               | Driven dynamically by **Coefficient of Inbreeding ($F$)** from pedigree & genome homozygosity.                                                                                                                           |

### 3.3 Inbreeding Depression ($F$), Heterosis & Real Breeding Strategy

- Every bred fish computes its **Coefficient of Inbreeding ($F \in [0, 1]$)** from both multi-generation pedigree path analysis and observed genome-wide homozygosity.
- **Line-Breeding Trade-Off:** Mating siblings or parent-to-offspring rapidly fixes desired recessive phenotypes (e.g., locking in `dt/dt` Double-Tail + `b/b` Bioluminescent + `m_a/m_a` Albino), but pushes $F$ upward.
- At elevated $F$ ($> 0.35$ at Normal difficulty), **Inbreeding Depression** gradually manifests as reduced clutch size, duller carotenoid vibrancy, and slightly asymmetric/bent fin rays.
- **Outcrossing & Backcrossing:** Catching a fresh wild fish from **The Pond** ($F = 0$) and outcrossing restores **Hybrid Vigor (Heterosis)**—producing large, radiant clutches of heterozygous carriers (`Het Double-Tail`) that can then be backcrossed to recover the stabilized designer strain!

---

## 4. High-Quality 3D Rendering & Procedural Graphics Pipeline

Built on **Three.js (WebGL2)** via clean ES module importmaps (`/lib/xr/vendor/three/three.module.js` with standalone fallback), every visual element is procedurally generated—zero external `.glb` models or static bitmap textures required.

### 4.1 Parametric Anatomical 3D Fish Mesh (`src/render/fishGeometry.js`)

Rather than stretching a single generic template, each fish builds a high-resolution, smooth, UV-unwrapped procedural `BufferGeometry` (~2,800–4,500 triangles per adult fish, with automatic LOD for fry nurseries):

1. **Lofted Superellipse Body:**
   - A cubic Hermite/Bezier dorsal & ventral profile curve (driven by `BODY_LEN`, `BODY_DPH`, `BODY_WDT`, `HEAD_SNP`) is lofted across 36 axial rings × 28 radial segments using superellipse cross-sections:
     $$\left|\frac{y}{a(s)}\right|^{n(s)} + \left|\frac{z}{b(s)}\right|^{n(s)} = 1$$
     where $s \in [0, 1]$ is normalized snout-to-tail spine position. Smoothly transitions from a rounded snout through a compressed or plump torso to a tapered caudal peduncle.
2. **Articulated Head, Operculum & Layered 3D Eyes:**
   - Distinct gill-cover (operculum) ridges tagged with a vertex mask (`aBodyPart = OPERCULUM`) so the vertex shader animates subtle rhythmic gill-breathing flares.
   - True 3D protruding eye sockets with a dark pupil core, metallic iris ring (`EYE_IRIS`), and glossy transmissive corneal dome.
3. **7 Parametric Ray-and-Membrane Fin Meshes:**
   - **Dorsal**, **Caudal** (single or bifurcated `ZIC_DT` double-tail), **Anal**, **Left/Right Pectorals** (scaled by `KCNH8_DE`), and **Left/Right Pelvics**.
   - Each fin is generated as a subdivided fan grid radiating from its anatomical insertion ridge along the body, carrying custom vertex attributes:
     - `aSpineS`: axial anchor along the spine (for wave phase synchronization).
     - `aFinDist`: normalized distance from fin base to trailing edge (`0..1`, driving secondary flutter lag and membrane thinning).
     - `aFinRay`: periodic ray-ridge phase (`sin(N_rays * u)`), allowing the fragment shader to render raised translucent fin bones, scalloped edges, and **Crowntail (`RD_CROWN`)** inter-ray webbing cutouts cleanly without jagged geometry!

### 4.2 GPU Cellular Turing Pattern & Chromatophore Baker (`src/render/patternBaker.js`)

When a fish hatches (or loads from `.roe`), a dedicated offscreen WebGL2 ping-pong framebuffer runs a **2-species anisotropic Gray-Scott / Kondo Cellular Turing Reaction-Diffusion** simulation for 80–120 iterations (~8–15ms on GPU):

$$\frac{\partial u}{\partial t} = \nabla \cdot (\mathbf{D}_u \nabla u) - u v^2 + F(1 - u), \qquad \frac{\partial v}{\partial t} = \nabla \cdot (\mathbf{D}_v \nabla v) + u v^2 - (F + k)v$$

- The diffusion tensor $\mathbf{D}$ is steered by `PAT_ANIS` (horizontal vs. vertical alignment), while $(F, k)$ is interpolated from `CX41_PAT` to produce biologically authentic **stripes, vertical bars, leopard spots, rosettes, or labyrinthine mazes**.
- A final composition pass combines the Turing morphogen field, `KOI_MARB` multi-octave cellular blotches, `COUNTER` dorsal-ventral gradient, and `SCALE_SZ` imbricated cycloid scale heightfield into **two 512×512 GPU textures** cached per fish:
  1. **`tChromaMap` (RGBA8):**
     - `R`: Melanophore density (modulated by `MITFA` & `MEL_DENS`)
     - `G`: Xanthophore/Erythrophore density (modulated by `XAN_CAR` & `ERY_RED`)
     - `B`: Iridophore crystalline coverage & Dragon-Scale plate mask (`IRID_DNS`, `DRAGON`)
     - `A`: Tissue thickness / translucency mask (`LEUC_OPQ`, `GHOST_GLASS`, fin membrane taper)
  2. **`tScaleNormalMap` (RGBA8):**
     - `RG`: Tangential imbricated scale & fin-ray normal perturbations
     - `B`: Micro-roughness / wet clearcoat variation
     - `A`: Bioluminescence photophore emission mask (`BIOLUM`)

### 4.3 Physically-Based Optical Fish Shader (`src/render/fishShader.js`)

The custom GLSL vertex and fragment shaders deliver signature photorealism at 60 FPS:

- **Vertex Shader — Multi-Mode Undulatory Swimming:**
  - Applies a traveling flexural wave along the spine coordinate $s \in [0, 1]$ with quadratic caudal envelope (rigid head, fluid tail):
    $$\Delta z_{\text{swim}}(s, t) = A_{\text{swim}} \cdot s^{1.85} \cdot \sin\!\left(\omega t - k_{\text{wave}} s + \phi_0\right) + \kappa_{\text{turn}} \cdot s^2$$
  - **Secondary Fin Flutter:** Trailing veil fins (`aFinDist > 0`) add a phase-delayed silk-like secondary wave proportional to `KCNJ15`, giving Halfmoon and Veiltail specimens mesmerizing slow-motion flow.
  - **Pectoral Sculling & Gill Breathing:** Pectorals row rhythmically during hovering/braking; operculum vertices gently flare at respiration frequency.
- **Fragment Shader — 5-Layer Optical Model:**
  1. **Basal Pigment & Irido-Melanophore Unit:** Composes melanin absorption (black/sepia), pteridine/carotenoid chroma (yellow/orange/crimson), and leucophore white into a base diffuse albedo.
  2. **Thin-Film Interference (Structural Iridescence):** Evaluates view-angle-dependent Fresnel interference over guanine crystal thickness $d_{\text{film}}$ (`IRID_THK`, $n_{\text{guanine}} \approx 1.83$, $n_{\text{water}} \approx 1.33$):
     $$\Delta\phi(\lambda) = \frac{4\pi\, n_{\text{guanine}}\, d_{\text{film}}\, \cos\theta_t}{\lambda}, \qquad \mathbf{I}_{\text{irid}} = \mathbf{F}(\theta_v) \cdot \left(0.5 + 0.5\cos(\Delta\phi(\lambda_{\text{RGB}}))\right)$$
     Intensified wherever underlying melanin (`R` channel) absorbs back-scattered stray light—reproducing real metallic Betta and Neon Tetra flash!
  3. **Backlit Subsurface Scattering (SSS):** Simulates warm internal light transmission through thin fins, albino flesh, and glass-fish bellies:
     $$\mathbf{I}_{\text{SSS}} = \mathbf{C}_{\text{sub}} \cdot (1 - \text{thickness}) \cdot \text{pow}\!\left(\text{saturate}(\dot{(-\mathbf{L} + \mathbf{N}\cdot\delta)}{\mathbf{V}}),\, p_{\text{sss}}\right)$$
  4. **Dual-Lobe Wet Clearcoat Specular:** Combines anisotropic scale-normal GGX specular with a sharp wet-mucus clearcoat lobe so individual imbricated scales sparkle as the fish banks.
  5. **World-Space Triplanar Caustics & Beer-Lambert Underwater Fog:** Projects animated wave-interference caustics onto the fish in world space (eliminating UV swimming) and applies depth-dependent aquatic color absorption.

### 4.4 High-Fidelity 3D Aquarium Environment (`src/render/aquariumScene.js`)

- **Refractive Glass Tank & Overhead Water Surface:** Animated Gerstner ripple mesh viewed from beneath (Snell's window + grazing total internal reflection) with subtle beveled glass tank walls and soft chrome-edge reflections.
- **Volumetric God-Rays:** Depth-faded, slowly drifting additive light shafts descending from the overhead aquarium luminaire (tinted by active ThemeCAD biome palette).
- **Procedural Fractal Plants (`src/render/fractalPlants.js`):** Honoring _El-Fish_'s fractal plant generator—stochastic L-system branching stems, serrated fronds, and swaying Vallisneria ribbons animated via gentle current-field vertex shaders.
- **Sculpted Aquascape & Micro-Atmosphere:** Smooth procedural river stones, driftwood branches, rippled sand substrate receiving live animated caustics, instanced refracting airstone bubble streams, and drifting suspended plankton motes.
- **Post-Processing:** ACES Filmic tone mapping, selective HDR bloom for bioluminescent photophores & caustic glints, and optional **Macro Photography Depth-of-Field** when inspecting a single fish.

---

## 5. Chromatic Color System (ThemeCAD + OKLab)

Following [`chromatic-breakout`](../chromatic-breakout/theme.themecad.js) and [`docs/theme-standardization-strategy.md`](../../docs/theme-standardization-strategy.md):

- **11 ThemeCAD-Solved Palettes (`theme.themecad.js`):** All 8 Canonical Core themes plus Chromatic specialty palettes (`mainMenu`, `hydroZone`, `jungleBiome`, `synthwave`, `rosewood`, `amberCrt`, `solstice`, `newGame`, `questLog`, `powerUp`, `hardcoreMode`) compiled via `npm run solve:theme` and `npm run solve:paths` into `tokens.css`, `themes.js`, and `theme-paths.js`.
- **Dual UI + Aquarium Lighting Mapping:**
  - **UI Tokens:** All 14 Core UI tokens (`--color-canvas`, `--color-surface-1`, `--color-surface-2`, `--color-text`, `--color-text-muted`, `--color-border`, `--color-brand`, `--color-accent`, etc.) guarantee WCAG AA/AAA readability on floating translucent glass HUD panels.
  - **Aquarium Atmosphere Tokens:** Each palette also drives live OKLab-interpolated 3D tank lighting—`--color-water-shallow`, `--color-water-deep`, `--color-caustic`, `--color-godray`, `--color-substrate`, and `--color-flora`—so switching palettes transforms the tank from a sunlit **Coral Reef** (`hydroZone`) to a tannin-rich **Amazonian Blackwater** (`rosewood`), a **Sunlit Koi Pond** (`solstice`), or a **Bioluminescent Abyss** (`synthwave`) without ever altering a fish's true biological genetics!
- **Live `ChromaticGraph` Modulation (`src/color/chromaticGraph.js`):**
  - Smooth same-polarity diurnal tank lighting drift (dawn → noon caustics → twilight glow), gentle shimmer on hatching a rare recessive trait, and user-controllable **Spectrum** picker + **Lock Theme** (`?lockTheme=1`) synced with `cognotik:theme`.

---

## 6. Adaptive Procedural Audio (Tartlet + Web Audio SFX)

Directly honoring _El-Fish_'s pioneering algorithmic music composer, following [`chromatic-breakout/src/audio/audioManager.js`](../chromatic-breakout/src/audio/audioManager.js):

- **Deferred Gesture Unlock:** Zero Web Audio initialization until first pointer, touch, or keyboard interaction.
- **Adaptive Tartlet Soundtrack (`audio/soundtrack.tartlet` + `<tartlet-player>`):**
  - **Generative Aquatic Ambient:** Layered warm underwater synth pads, gentle pentatonic marimba/kalimba water-droplet arpeggios, and soft harmonic swells that evolve continuously without repetitive loops.
  - **Batched Parameter IPC:** `setParams()` batched at 5Hz (200ms) with 60ms urgent debounce for discrete discoveries, quantized and diffed.
  - **Tank → Synth Mapping:**
    - `space` / `reverb` ← camera zoom depth & Zen Mode immersion.
    - `energy` / `arpMix` ← average school swimming velocity & feeding excitement.
    - `cutoff` / `shimmer` ← collective iridescent/bioluminescent trait richness in the active tank.
    - `harmony` ← shifts subtly by active Aquarium Biome (`hydroZone` Lydian, `rosewood` Dorian, `synthwave` deep minor ambient).
- **Procedural `SfxEngine` (`src/audio/sfxEngine.js`):**
  - **Water & Tank:** Resonant filtered-sine rising bubble pops, soft water-plop on food pellet drops, subtle hollow glass-tap thud when tapping the tank wall.
  - **Breeding & Discovery:** Crystalline bell harmonic triad on clutch hatch; shimmering ascending arpeggio when a **rare recessive trait** (Albino, Double-Tail, Crowntail, Bioluminescent) expresses for the first time!
- **Site-Wide Audio Sync:** Syncs with `cognotik:audio` mute/volume (`src/audio/audioSync.js`) and exposes the **Synth** drawer toggle.

---

## 7. 11-Level Difficulty Calibration

Fully compliant with [`docs/difficulty-standard.md`](../../docs/difficulty-standard.md) via standalone-safe `src/difficultySync.js` + `src/difficultyConfig.js`, anchored at **`grade-10` (Normal)**:

| Parameter                             |   `grade-3` (G3)   | `grade-6` (G6)  |   `grade-10` (Normal)    |        `hard`         |         `insane`         |
| :------------------------------------ | :----------------: | :-------------: | :----------------------: | :-------------------: | :----------------------: |
| **Punnett / Trait Preview**           |  Visual icons + %  | Trait % ranges  | **Trait % + Dominance**  | Phenotype trends only |   **Hidden** (deduce!)   |
| **Hidden Carrier Badges (`Het`)**     |   Always visible   | Always visible  | **Visible in Gene Lab**  | Hidden (test-cross!)  |        **Hidden**        |
| **Clutch Size (Fry per Spawn)**       |        `12`        |      `10`       |         **`8`**          |          `6`          |           `5`            |
| **Inbreeding Depression ($F$ Onset)** |  Disabled (`1.0`)  | Mild (`> 0.55`) | **Realistic (`> 0.35`)** |   Strict (`> 0.25`)   | **Punishing (`> 0.18`)** |
| **Commission Match Tolerance**        | `±25%` (forgiving) |     `±18%`      |        **`±12%`**        |         `±8%`         |          `±5%`           |
| **Challenge Par Generations**         |        `+3`        |      `+2`       |         **`0`**          |         `-1`          |           `-2`           |
| **Natural Mutation Rate ($\mu$)**     | `0.015` (frequent) |     `0.008`     |       **`0.004`**        |        `0.002`        |         `0.001`          |
| **Chromosomal Linkage**               |    Independent     |  Weak linkage   |   **Realistic 6-Chr**    |     Tight linkage     |    Tight + epistasis     |

> **Pedagogical Clarity:** Younger players (`grade-3`..`grade-6`) experience selective breeding as an intuitive, colorful visual Punnett-square playground where hidden recessive alleles (`Carries Albino!`) are clearly badged and inbreeding penalties stay out of the way. At `grade-10` (Normal) and above, players master authentic Mendelian genetics—using test-crosses, outcrossing with Wild Pond fish to reset $F$, and strategic backcrossing to stabilize rare multi-trait strains.

---

## 8. UX, Controls, URL Settings & Platform Standards

### 8.1 Controls Matrix

| Action                            | Mouse / Trackpad                                     | Keyboard                                 | Touch / Mobile            |
| :-------------------------------- | :--------------------------------------------------- | :--------------------------------------- | :------------------------ |
| **Orbit 3D Tank Camera**          | Left-drag on tank                                    | `←`/`→`/`↑`/`↓` or `WASD`                | Single-finger drag        |
| **Zoom / Pan**                    | Scroll wheel / Right-drag                            | `+`/`-` zoom                             | Pinch-zoom / 2-finger pan |
| **Inspect Fish (Macro Cam)**      | Click any fish                                       | `Tab` cycle fish, `Esc` exit             | Tap any fish              |
| **Feed Fish / Tap Glass**         | Click Feed tool or double-click water                | `F` drop food, `G` tap glass             | Feed pill / double-tap    |
| **Switch Stations**               | Bottom compact dock (Tank / Pond / Hatchery / Flora) | `1` / `2` / `3` / `4`                    | Bottom dock pills         |
| **Zen / Screensaver Mode**        | Zen icon in top bar                                  | `Z` toggle HUD, `Esc` exit               | Zen pill / tap to exit    |
| **Photo Snapshot / Pause / Mute** | Toolbar buttons                                      | `C` photo, `P` pause, `M` mute, `?` help | Toolbar buttons           |

### 8.2 Linkable URL Settings (`src/urlSettings.js`)

All configurable parameters serialize cleanly via `history.replaceState` (omitting defaults, preserving `?theme=`, `?mute=`, `?sound=`):

- `?mode=sandbox` or `?mode=challenge` (default: `expedition`)
- `?difficulty=<id>` (default: `grade-10`)
- `?biome=reef|blackwater|koi|abyss|stream` (default: `reef`)
- `?quality=low|med|high|ultra` (auto-detected by GPU capability; controls Turing map resolution, god-rays, and DOF)
- `?zen=1` (boots directly into borderless 3D Aquarium Screensaver mode)
- `?lockTheme=1` (default: `0`)
- `?roe=<base64url>` (imports & spotlights a shared fish genome directly into the tank!)

### 8.3 Cognotik Standards Compliance Checklist

- **Top-Left `<cognotik-game-bar>` Clearance:** Top HUD bar respects `max(12px, var(--cognotik-safe-left, 0px))` and `--cognotik-bar-height` in a strict `100dvh` viewport with zero scrollbars.
- **Compact Glassmorphic HUD (No Persistent Title):** Keeps ≥ 85% of the viewport open for the 3D aquarium; compact top bar exposes active Tank/Commission status, Station switcher, Difficulty pill, `Zen`, `Sound`, `Synth`, `Spectrum`, and `?` help.
- **Reduced Motion & Performance Scaling:** Honors `prefers-reduced-motion: reduce` (gentle swim speed, disables camera sway and caustic flicker) and gracefully scales shader quality (`low`..`ultra`) for smooth 60 FPS on laptops and mobile GPUs.
- **Deterministic Test Hook:** Exposes `window.__CHROMATIC_FISHES__` with read-only state inspection, deterministic RNG seeding, instant breeding/commission triggers, and camera preset hooks for Playwright E2E tests and narrated demo capture.

---

## 9. Software Architecture & File Layout

```text
Games/games/chromatic-fishes/
├── index.html                    # Main 3D viewport, importmap (Three.js), glassmorphic HUD, modals
├── style.css                     # 100dvh layout, --cognotik-safe-* clearance, responsive drawers
├── plan.md                       # This design & implementation specification
├── entry.json                    # Arcade catalog metadata (tags: ["3D & Voxel", "Creative & Sandbox", "Educational"])
├── COGNOTIK.md                   # Player-facing arcade guide (jargon-free, 60–180 lines)
├── README.md                     # Developer quick start, fork guide, scripts table
├── catalog-display.js            # Custom 3D swimming chromatic fish hero decoration for hub
├── theme.themecad.js             # 11-palette ThemeCAD OKLab + Aquarium lighting specification
├── tokens.css / themes.js / theme-paths.js / theme-boot.js
├── logo.svg / favicon.svg / favicon-32.png / apple-touch-icon.png
├── package.json                  # Zero runtime deps; devDeps: eslint, prettier, playwright
├── setup / serve / build / test / check
├── audio/
│   └── soundtrack.tartlet        # Adaptive generative aquatic ambient soundtrack
├── vendor/
│   └── tartlet-player.mjs        # Vendored Tartlet Web Component
├── src/
│   ├── main.js                   # Entrypoint: Three.js loop, camera controller, HUD, modals, URL sync
│   ├── urlSettings.js            # Declarative URL query state + ?roe= importer
│   ├── difficultySync.js         # Standalone-safe cognotik:difficulty protocol
│   ├── difficultyConfig.js       # 11-level breeding/genetics calibration curves
│   ├── genetics/
│   │   ├── loci.js               # 6-chromosome, 30-locus biological definition & dominance tables
│   │   ├── genome.js             # Diploid genome structure, wild biome generators, heterozygosity
│   │   ├── meiosis.js            # Chromosomal crossover, independent assortment, mutagen engine
│   │   ├── phenotype.js          # Genotype → 3D morphology, Turing params & optical chromatophores
│   │   ├── pedigree.js           # Multi-generation family tree & Inbreeding Coefficient (F) solver
│   │   └── roeCodec.js           # Portable .roe.json & compact base64url genome serializer
│   ├── sim/
│   │   ├── boids3d.js            # 3D schooling, obstacle/glass avoidance, food seeking & curiosity AI
│   │   ├── tankState.js          # Tanks, fry nursery, aquascape objects, persistence (IndexedDB/localStorage)
│   │   ├── pond.js               # 5 Wild Pond ecological biomes & casting/catching mechanics
│   │   └── commissions.js        # Ichthyology breeding goals, phenotype distance scorer & Challenge mode
│   ├── render/
│   │   ├── fishGeometry.js       # Parametric superellipse body + operculum + 3D eyes + 7 ray-membrane fins
│   │   ├── patternBaker.js       # WebGL2 GPU anisotropic Turing reaction-diffusion & scale-normal baker
│   │   ├── fishShader.js         # Custom GLSL: swimming wave, thin-film iridescence, SSS, clearcoat, caustics
│   │   ├── aquariumScene.js      # Glass tank, water surface, god-rays, substrate, bubbles, post-processing
│   │   ├── fractalPlants.js      # Procedural L-system aquatic flora with current-sway shader
│   │   └── cameraRig.js          # Orbit, Macro Fish-Follow (DOF), Hatchery Grid & Zen camera modes
│   ├── ui/
│   │   ├── hatcheryUI.js         # Sire/Dam selector, Punnett preview, Mutagen slider & 3D Fry Tray
│   │   ├── karyotypeUI.js        # Interactive chromosome viewer, allele badges & Pedigree Tree SVG
│   │   └── pondAndFloraUI.js     # Wild Pond casting drawer & Fractal Plant gardener
│   ├── color/
│   │   ├── oklab.js              # OKLCH/OKLab conversion & interpolation
│   │   ├── chromaticGraph.js     # Live 11-palette perceptual color & tank-lighting graph
│   │   └── themeSync.js          # Site-wide cognotik:theme synchronization
│   └── audio/
│       ├── audioManager.js       # Batched <tartlet-player> controller + gesture unlock
│       ├── audioSync.js          # Site-wide cognotik:audio mute/volume sync
│       └── sfxEngine.js          # Procedural Web Audio SFX (bubbles, plops, glass tap, hatch chimes)
├── tests/
│   ├── genetics.test.js          # Mendelian ratios, epistasis (MITFA), crossover & linkage statistics
│   ├── pedigree.test.js          # Inbreeding coefficient (F) calculation & heterosis outcross recovery
│   ├── roeCodec.test.js          # Round-trip .roe serialization, URL compression & fuzz validation
│   ├── phenotype.test.js         # Genotype-to-phenotype bounds & commission distance scoring
│   ├── difficulty.test.js        # All 11 difficulty tiers monotonicity & grade-10 anchor
│   └── e2e.spec.js               # Playwright WebGL boot, fish render, breeding clutch, ?roe= load
└── e2e/ & demo/                  # Narrated demo series scripts & captured screenshots/video
```

---

## 10. Phased Implementation Roadmap & Verification

### Phase 1 — Scaffold, Diploid Genetics Engine & `.roe` Codec

- Scaffold project directory, `package.json`, lifecycle scripts (`setup`, `serve`, `build`, `test`, `check`), `theme.themecad.js` (compiled to `tokens.css`, `themes.js`, `theme-paths.js`), and `ChromaticGraph`.
- Implement pure, DOM-free ES modules: `src/genetics/loci.js`, `genome.js`, `meiosis.js`, `phenotype.js`, `pedigree.js`, and `roeCodec.js`.
- **Exit Criteria:** Unit tests pass for Mendelian F1/F2 segregation ratios (3:1, 1:2:1, 9:3:3:1), _mitfa_ albino epistasis, chromosomal linkage & crossover, pedigree inbreeding $F$ accuracy, and lossless `.roe` round-trip encoding.

### Phase 2 — Parametric 3D Fish Mesh & GPU Turing Pattern Baker

- Build `src/render/fishGeometry.js` generating articulated lofted bodies, operculum ridges, 3D eyes, and 7 ray-and-membrane fin meshes across extreme morphotypes (Neon Tetra, Discus, Koi, Halfmoon Betta, Crowntail, Double-Tail, Dumbo).
- Build `src/render/patternBaker.js` running the offscreen WebGL2 anisotropic Gray-Scott / Kondo Turing solver + Koi marble + imbricated scale-normal composition into cached 512×512 maps in `< 15ms`.
- **Exit Criteria:** Interactive gallery test renders 12 wildly distinct morphotypes and Turing patterns (stripes, bars, leopard spots, mazes, koi, albino, glass) cleanly with zero mesh seams or UV artifacts.

### Phase 3 — Optical Fish Shader, Swimming Kinematics & 3D Aquarium Scene

- Implement `src/render/fishShader.js` with traveling-wave undulatory swimming, secondary veil-fin flutter, thin-film guanine iridescence, backlit SSS, wet clearcoat specular, and world-space triplanar caustics.
- Build `src/render/aquariumScene.js`, `fractalPlants.js`, `cameraRig.js`, and `src/sim/boids3d.js` (3D schooling, glass avoidance, food seeking, glass-tap reaction).
- **Exit Criteria:** 60 FPS live 3D tank with 12+ unique fish, swaying fractal plants, animated overhead water surface, god-rays, and smooth Macro Fish-Inspect camera lock.

### Phase 4 — Hatchery, Wild Pond, Pedigree Viewer & Commissions

- Build `src/sim/pond.js`, `tankState.js`, `commissions.js`, and the glassmorphic UI drawers (`hatcheryUI.js`, `karyotypeUI.js`, `pondAndFloraUI.js`).
- Wire live 3D Fry Nursery Tray, Punnett/trait probability preview, Mutagen Chamber, interactive Karyotype & Pedigree Tree SVG, `.roe` import/export, and `expedition` / `sandbox` / `challenge` modes + `Zen` screensaver mode.
- **Exit Criteria:** Full breeding loop works end-to-end: catch wild fish in Pond → pair in Hatchery → inspect 3D fry clutch → trace recessive carriers across 3 generations → complete an Ichthyology Commission.

### Phase 5 — Adaptive Tartlet Audio, Difficulty Calibration & Platform Standards

- Author `audio/soundtrack.tartlet` (validated via `npm run check:audio`) and wire `audioManager.js`, `audioSync.js`, and `sfxEngine.js`.
- Wire `difficultySync.js`, `difficultyConfig.js` (11 tiers), `urlSettings.js`, `<cognotik-game-bar>` top-left clearance, reduced-motion & GPU quality tiers, and author `entry.json`, `COGNOTIK.md`, `README.md`, `logo.svg`, favicons, and `catalog-display.js`.
- **Exit Criteria:** `./check` passes (Prettier, ESLint, ThemeCAD, Tartlet, unit tests, static build) and `npm run standards:check` passes from the `Games` root.

### Phase 6 — Playwright E2E Verification & Narrated Demo Series

- Write `tests/e2e.spec.js` covering WebGL aquarium boot, Macro Fish inspection, Wild Pond catch, Hatchery selective breeding, `?roe=` URL import, Zen mode toggle, and zero console/page errors.
- Record a multi-episode narrated demo series in `e2e/` → `demo/` showcasing: (1) The Living 3D Tank & Optical Shaders, (2) Wild Pond Catching & Turing Pattern Genetics, (3) Selective Breeding for a Rare Albino Crowntail Double-Tail, and (4) Fractal Aquascaping & Zen Mode.
