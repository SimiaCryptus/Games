# WebXR & XR Blocks Implementation Strategy

**Status:** Proposed Architecture & Rollout Plan  
**Scope:** Cognotik Games hub (`index.html`, `js/arcade-3d.js`), shared game navigation bar (`<cognotik-game-bar>`), site-wide settings (`js/site-settings.js`), manifest schema (`entry.json`), infrastructure (`terraform/`), and all 22 hosted games (`games/*`).

---

## 1. Executive Summary

Cognotik Games already has an unusually strong foundation for spatial computing: **9 of our 22 games** (plus the hub's 3D Arcade Hall in `js/arcade-3d.js`) are zero-bundler ES-module **Three.js** applications, and **10 more** are clean 2D Canvas games with well-isolated input and rendering loops.

This document evaluates **Google's XR Blocks (`xrblocks`)** alongside the raw **WebXR Device API** and Three.js's built-in `WebXRManager`, and defines a phased, zero-regression strategy to bring WebXR (`immersive-ar` passthrough and `immersive-vr`) to the catalog without compromising desktop/mobile gameplay, standalone submodule portability, strict CSPs, or PWA offline support.

### Key Strategic Decisions

1. **Adopt a Dual-Layer Architecture (`@cognotik/xr-kit` adapter + XR Blocks):**
   - Use **XR Blocks (`xrblocks`)** as our primary spatial framework for **native 3D XR games** and the **3D Arcade Hall**, leveraging its unified input pipeline (hand tracking, pinch/gestures, controllers, gaze, mouse), tabletop/passthrough world understanding, Android XR-aligned Spatial UI (`uiblocks`), and built-in desktop simulator.
   - Wrap XR Blocks behind a thin, game-facing contract (`lib/xr/cognotik-xr.js` or per-submodule vendored helper) so games never hard-couple to internal `xrblocks` APIs during its pre-1.0 evolution (`v0.24–0.25+`), and so flat-screen play incurs **zero runtime overhead** when XR is not entered.
2. **Resolve the Three.js Version Gap First:**
   - Our 9 Three.js games currently pin `three@0.160.0`–`0.170` (hub is `r170`), whereas `xrblocks` requires modern Three.js (`>=0.184` / `r186`). Upgrading and standardizing our vendored Three.js version is an explicit prerequisite before adopting `xrblocks`.
3. **Classify All 22 Games into 4 Explicit XR Tiers:**
   - **Tier 1 (Tabletop / Diorama 3D — 6 games):** Native `immersive-ar` + `immersive-vr` via XR Blocks (`3d-checkers` and `troggle` as Pilots #1 and #2).
   - **Tier 2 (First/Third-Person 3D — 3 games):** Comfort-first diorama or teleport/snap-turn XR (`mineminer`, `tomb-crawler`, `squirrely`).
   - **Tier 3 (2D Canvas & Autostereogram — 11 games):** Reusable **Spatial Arcade Slate** wrapper (`XRQuadLayer` / `CanvasTexture` + laser-to-PointerEvent bridge), plus an optional true-stereoscopic depth mode for `stereo-arcade`.
   - **Tier 4 (External Subdomains — 2 games):** Opt-in via shared contract and `entry.json` metadata (`aol`, `vocal_parkour`).
4. **Progressive Enhancement Only:** Desktop and mobile players never see XR clutter. The `<cognotik-game-bar>` surfaces an **Enter XR** action only when `navigator.xr.isSessionSupported(...)` resolves `true` (or when `?xr=sim` is explicitly passed for development/testing).

---

## 2. Technology Evaluation: XR Blocks vs. Raw Three.js WebXR

### 2.1 What is XR Blocks (`google/xrblocks`)?

**XR Blocks** (`xrblocks` on npm; [github.com/google/xrblocks](https://github.com/google/xrblocks); [xrblocks.github.io](https://xrblocks.github.io/)) is Google XR Labs' open-source, lightweight WebXR + AI framework built on top of **Three.js**. It abstracts low-level WebXR session management, input normalization, world perception, and spatial UI into modular primitives:

| Subsystem                                  | Capabilities Relevant to Cognotik Games                                                                                                                                                                                                     |
| :----------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Core & Lifecycle (`xb.Script`)**         | Component lifecycle (`init`, `update`, `onSelectStart`/`End`, `onSqueeze`) integrated directly with Three.js `Object3D` scene graphs; handles `immersive-ar` with automatic `immersive-vr` fallback (`fallbackToVR`).                       |
| **Unified Input (`src/input/`)**           | Single target/capture pipeline normalizing mouse, gaze, hand rays, 25-joint WebXR hand tracking, gestures (`pinch`, `open-palm`, `fist`, `thumbs-up`, `point`, `spread`), head gestures (nod/shake), spatial controllers, and direct touch. |
| **Spatial UI (`uiblocks`)**                | World-space and view-space flexbox panels, cards (`UICard`), buttons, sliders, toggles, and scroll views built on `@pmndrs/uikit` and native 3D shaders — avoiding per-frame DOM-to-`CanvasTexture` bottlenecks.                            |
| **World Understanding**                    | Depth sensing, real-world occlusion, plane/tabletop detection, scene meshes, and geometry-aware physics (Rapier) so virtual boards sit cleanly on a real desk or table.                                                                     |
| **Desktop Simulator & Replay**             | Built-in browser simulator (`src/simulator/`) with 6DoF WASD + mouse look, declarative room manifests, and `session-replay` (`SessionRecorder`/`SessionPlayer`) for deterministic desktop testing and CI playback.                          |
| **AI & Addons (`src/ai/`, `src/addons/`)** | Optional Gemini / LiteRT multimodal hooks and WebRTC `phone-companion` controller. **Not required** for our core games — keep tree-shaken / excluded from game bundles to preserve zero-backend privacy and small offline payloads.         |

### 2.2 Target Hardware & Browser Support Matrix

| Platform                               | Browser                 | `immersive-ar` (Passthrough) | `immersive-vr`             | Hand Tracking & Gestures    | Notes                                                                                                                          |
| :------------------------------------- | :---------------------- | :--------------------------- | :------------------------- | :-------------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| **Android XR** (Galaxy XR, XREAL Aura) | Chrome v136+            | Full                         | Full                       | Full                        | Primary design target for XR Blocks; native depth/plane/mesh support.                                                          |
| **Meta Quest** (Quest 3, 3S, Pro)      | Meta Quest Browser      | Full                         | Full                       | Full                        | Strong WebXR + passthrough + `XRQuadLayer` support.                                                                            |
| **Apple Vision Pro**                   | Safari (visionOS)       | Experimental / Flagged       | Supported                  | Gaze + Pinch only (default) | Must treat `immersive-ar` and full hand joints as optional features and fall back cleanly to `immersive-vr` + `select` events. |
| **Desktop / Mobile**                   | Chrome, Firefox, Safari | Simulator only (`?xr=sim`)   | Simulator only (`?xr=sim`) | Mouse/Touch                 | Standard flat-screen mode remains the default; simulator is opt-in for dev/QA.                                                 |

### 2.3 Trade-Offs & Mitigations

| Risk / Constraint                                                                                      | Impact on Cognotik Games                                                                                                      | Mitigation                                                                                                                                                                                   |
| :----------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Three.js version lockstep** (`xrblocks` requires `three >= 0.184` / `r186`, games use `0.160–0.170`) | Direct drop-in will fail with duplicate/incompatible Three.js internals.                                                      | Vendor a single tested Three.js `r186+` + `xrblocks` ESM bundle under `/lib/xr/` (and per-game `vendor/` for standalone submodules); upgrade games per pilot wave.                           |
| **Pre-1.0 API churn** (`xrblocks` is `v0.24–0.25+`)                                                    | Breaking changes between minor versions.                                                                                      | Isolate `xrblocks` behind a thin `CognotikXR` adapter contract; pin exact versions in vendored bundles.                                                                                      |
| **3D-only runtime**                                                                                    | Cannot directly render our 10 2D Canvas games.                                                                                | Build one shared **Spatial Arcade Slate** host (`CognotikXRSlate`) that projects any `<canvas>` onto a spatial quad (`XRQuadLayer` or `CanvasTexture`) with ray-to-PointerEvent translation. |
| **Bundle size & offline PWA**                                                                          | Pulling AI/LiteRT or unbundled CDN imports breaks offline play and bloats `sw.js` cache.                                      | Lazy-load XR modules _only_ when the user clicks **Enter XR** (or `?xr=sim`); exclude AI/LiteRT addons; vendor ESM locally for offline reliability.                                          |
| **Strict per-game CSPs**                                                                               | Several games enforce `script-src 'self' ...` and `connect-src 'self' ...` (e.g., `angry-cannons`, `mineminer`, `squirrely`). | Serve vendored `/lib/xr/` from `'self'`; avoid `eval`/`unsafe-inline` in XR boot scripts; allow `blob:` workers if Rapier/simulator is enabled.                                              |

### 2.4 Why XR Blocks Over Raw `THREE.WebXRManager` Alone?

Using raw Three.js `renderer.xr` is sufficient for a minimal stereo camera, but every game would then have to hand-roll:

- Controller ray visuals, reticles, and hand-pinch-to-click normalization across Quest, Android XR, and Vision Pro.
- Spatial UI panels (since HTML DOM HUDs disappear in `immersive-vr` and are limited in `immersive-ar`).
- Tabletop placement, scale/recenter handles, and desktop simulation without a headset.

XR Blocks gives us all four out of the box in zero-bundler ESM (`<script type="importmap">`), matching our existing architecture. Where a game only needs a minimal 2D-canvas theater wrapper, `CognotikXRSlate` can still use XR Blocks' input + UI shell so every game shares one consistent spatial UX.

---

## 3. Repository Baseline Audit

### 3.1 Hub & Shared Infrastructure

- **3D Arcade Hall (`js/arcade-3d.js`):** Already built on vendored Three.js `r170` (`lib/three/three.module.js`), rendering each game as a glowing 3D monolith on a carousel ring with `THREE.VideoTexture` previews, orbiting screenshot satellites, pointer raycasting, and synthesized Web Audio SFX. It is a natural **WebXR Arcade Lobby**.
- **Shared Game Bar (`js/game-bar.js`, `css/game-bar.css`):** Shadow DOM bar injected into every game via `scripts/apply-game-bar.ts`. Already hosts theme, audio, and navigation controls — the ideal place for a capability-gated **Enter XR** button.
- **Shared Settings (`js/site-settings.js`):** Zero-dependency `window.CognotikSettings` managing `cognotik:audio` and `cognotik:theme` via `localStorage` + custom DOM events. Can be cleanly extended with `cognotik:xr`.
- **Hosting (`terraform/cloudfront.tf`):** CloudFront enforces HTTPS (`redirect-to-https`), satisfying WebXR's Secure Context requirement. We only need to ensure `Permissions-Policy` permits `xr-spatial-tracking=(self)` if security headers are tightened.

### 3.2 Game Inventory & XR Readiness (22 Games)

#### A. Native Three.js 3D Games (9 Games)

| Game                  | Current Three.js     | Loop                   | Camera / Input                              | Strict CSP | Recommended XR Tier & Mode                                                                                                        |
| :-------------------- | :------------------- | :--------------------- | :------------------------------------------ | :--------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| `3d-checkers`         | `0.165.0` (unpkg)    | `setAnimationLoop`     | `OrbitControls`, `Raycaster`, Keys          | No         | **Tier 1 (Pilot #1)** — Tabletop AR/VR board; pinch-grab/ray-select pieces, walk around or spin stack.                            |
| `troggle`             | `0.166.1` (unpkg)    | `setAnimationLoop`     | Custom orbit, Physics, Keys                 | No         | **Tier 1 (Pilot #2)** — Floating 3D letter cube at chest height; two-hand rotate/peel + pinch-trace words.                        |
| `bridges`             | `0.160.0` (jsDelivr) | `rAF` (needs refactor) | Custom 3D camera, `Raycaster`               | No         | **Tier 1** — Tabletop rotatable board; ray/pinch to claim tiles and inspect 3D arching bridges.                                   |
| `angry-cannons`       | `0.160.0` (unpkg)    | `rAF` (needs refactor) | `OrbitControls`, `Raycaster`, Physics       | Yes        | **Tier 1** — Tabletop voxel fortress siege; aim cannon directly with hand ray/controller, watch blocks scatter on your desk.      |
| `marching-orders`     | `0.160.0` (unpkg)    | `rAF` (needs refactor) | `OrbitControls`, `Raycaster`, Physics       | No         | **Tier 1** — Tabletop diorama fortress; pinch-place directional signs and gear crates from above.                                 |
| `labrek-space-mining` | `r170` (vendored)    | `rAF` (needs refactor) | `OrbitControls`, Physics, Keys              | No         | **Tier 1** — Floating zero-G asteroid sandbox; pinch-attach rockets/blocks and hurl boulders in 3D space.                         |
| `mineminer`           | `0.160.0` (jsDelivr) | `rAF` (needs refactor) | `OrbitControls`, `PointerLock`, `Raycaster` | Yes        | **Tier 2** — Dual mode: **Tabletop Vault** (default, comfortable) + optional **Inside-Tunnel VR** with snap-turn & teleport.      |
| `tomb-crawler`        | `0.160.0` (unpkg)    | `rAF` (needs refactor) | Custom 3D camera, Keys                      | No         | **Tier 2** — **Tabletop Honeycomb Diorama** with thumbstick/D-pad/pinch-direction movement (avoids first-person corridor nausea). |
| `squirrely`           | `0.160.0` (unpkg)    | `rAF` (needs refactor) | Custom 3D camera, Keys                      | Yes        | **Tier 2** — **Tabletop Highway Playmat** viewed from an elevated isometric angle; controller thumbstick or pinch-flick to hop.   |

> **Key Technical Finding:** Only **2 of 9** Three.js games (`3d-checkers`, `troggle`) currently use `renderer.setAnimationLoop()`. The remaining 7 use `window.requestAnimationFrame()`, which pauses during active WebXR sessions and **must** be refactored to `renderer.setAnimationLoop()` as Step 1 of their XR migration.

#### B. Special Stereoscopic & 2D Canvas Games (11 Games)

| Game                                                                                                         | Tech Stack                             | Recommended XR Tier & Mode                                                                                                                                                                                                             |
| :----------------------------------------------------------------------------------------------------------- | :------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stereo-arcade`                                                                                              | 2D Canvas autostereogram               | **Tier 3+ (Special)** — Standard Spatial Slate **plus** a dedicated WebXR stereo depth mode that renders its internal heightmap as true stereoscopic 3D relief (no eye-crossing required!).                                            |
| `0x800`, `arithmatic-dynamics`, `number-crush`, `tic-tac-mole`, `wheres-wordy`, `wordsearch`, `xmas-cookies` | 2D Canvas (pointer/drag driven)        | **Tier 3 (Spatial Slate)** — Floating curved/flat tabletop slate via `CognotikXRSlate`; hand-ray/pinch translates directly to `pointerdown`/`pointermove`/`pointerup` coordinates on the 2D canvas.                                    |
| `chromatic-breakout`, `chromatic-dash`, `chromatic-tetris`                                                   | 2D Canvas (keyboard/paddle/tap driven) | **Tier 3 (Spatial Slate)** — Theater-scale floating arcade screen with controller thumbstick/trigger & hand-pinch/palm mappings (`chromatic-breakout` paddle tracks horizontal hand ray; `chromatic-dash` maps pinch/trigger to jump). |

#### C. External Subdomain Games (2 Games)

| Game                         | Origin                     | Strategy                                                                                                               |
| :--------------------------- | :------------------------- | :--------------------------------------------------------------------------------------------------------------------- |
| `aol` (`The Arcade of Life`) | `https://aol.cognotik.com` | **Tier 4** — Maintain separately; opt in via URL query propagation (`?xr=...`) and `entry.json` `xr` capability field. |
| `vocal_parkour`              | `https://vp.cognotik.com`  | **Tier 4** — Voice-driven; natural fit for an audio-reactive spatial track in a future standalone release.             |

---

## 4. Architectural Principles

1. **Zero Flat-Screen Regression:** Desktop and mobile load times, frame rates, input ergonomics, and visual polish must remain untouched. All XR runtime code (`xrblocks`, `uiblocks`, simulator) is **lazy-loaded** only when XR is invoked.
2. **Standalone Submodule Portability:** Consistent with `docs/theme-standardization-strategy.md` and `docs/game-standards.md`, every game under `games/*` must still run cleanly when hosted standalone or offline. Alignment happens through a **shared contract** (storage key, DOM events, manifest schema, adapter interface), not hard runtime coupling to the hub.
3. **Passthrough-First (`immersive-ar`) with Seamless `immersive-vr` Fallback:** Tabletop and slate games feel most comfortable and grounded in mixed reality passthrough (with real-world desk anchoring when available), automatically falling back to a ThemeCAD-tinted virtual studio environment in VR-only headsets (e.g., Vision Pro or VR mode).
4. **Comfort by Default:** Default every game to stationary tabletop/diorama scale (`0.6m–1.2m` wide at arm's reach, `~0.8m` away) with **zero forced camera motion**. Any first-person locomotion (`mineminer`) must default to teleportation and configurable snap-turning (`30°`/`45°`).
5. **Input Parity Across All XR Modalities:** Every core action must work with (a) **hand-ray + pinch**, (b) **6DoF spatial controllers**, and (c) **gaze + pinch** (Vision Pro). Never require a specific vendor's controller button layout without a pinch/UI fallback.
6. **Theme & Audio Continuity:** Spatial UI panels (`uiblocks`) and VR fallback environments must read the active `cognotik:theme` palette tokens, and Web Audio / Tartlet soundtracks must honor `cognotik:audio` mute/volume settings (with optional HRTF `PannerNode` spatialization for 3D SFX).

---

## 5. Proposed Architecture

### 5.1 System Overview

```mermaid
flowchart TB
  subgraph Hub["Cognotik Hub & Shell"]
    GB["&lt;cognotik-game-bar&gt;<br/>Enter XR Button (capability-gated)"]
    SS["window.CognotikSettings<br/>cognotik:xr + theme + audio"]
    A3D["js/arcade-3d.js<br/>3D Arcade Hall (XR Lobby)"]
  end

  subgraph SharedXR["Shared XR Layer (Lazy-Loaded)"]
    XRA["lib/xr/cognotik-xr.js<br/>Session, Rig, Comfort, Input Adapter"]
    XRS["lib/xr/cognotik-xr-slate.js<br/>2D Canvas Spatial Slate Host"]
    XB["lib/xr/vendor/xrblocks.module.js<br/>XR Blocks + Three.js r186+"]
  end

  subgraph Games["Games (Standalone-Portable)"]
    T1["Tier 1 & 2: Native 3D Games<br/>(3d-checkers, troggle, bridges, ...)"]
    T3["Tier 3: 2D Canvas Games<br/>(0x800, chromatic-*, wordsearch, ...)"]
  end

  GB -->|dispatches cognotik:xrrequest| XRA
  SS <-->|persists cognotik:xr| XRA
  A3D --> XRA
  T1 --> XRA
  T3 --> XRS
  XRS --> XRA
  XRA --> XB
```

### 5.2 Shared Settings Contract (`cognotik:xr`)

Extend `js/site-settings.js` (`window.CognotikSettings.xr`) following the exact pattern of `cognotik:audio` and `cognotik:theme`:

- **Storage key:** `localStorage['cognotik:xr']`
- **Event:** `window.dispatchEvent(new CustomEvent('cognotik:xrchange', { detail }))`
- **Schema:**

  ```json
  {
    "preferredMode": "auto",
    "tabletopScale": 1.0,
    "snapTurnDegrees": 30,
    "locomotion": "teleport",
    "comfortVignette": true,
    "handedness": "right",
    "spatialAudio": true
  }
  ```

  - `preferredMode`: `'auto'` (prefer `immersive-ar`, fall back to `immersive-vr`) | `'ar'` | `'vr'`.
  - `tabletopScale`: `0.5`–`1.5` multiplier for diorama/slate sizing.
  - `locomotion`: `'teleport'` | `'smooth'`.

- **URL Override (Standard 1 compliance):** Support `?xr=ar`, `?xr=vr`, and `?xr=sim` (desktop simulator) so links and E2E tests can deterministically configure XR state.

### 5.3 `<cognotik-game-bar>` Integration

To keep the top-left game bar clean and compliant with `docs/game-standards.md`:

1. **Opt-in Registration:** A game signals XR readiness by setting `<meta name="cognotik-xr" content="native" />` or `<meta name="cognotik-xr" content="slate" />` (or calling `window.CognotikGameBar?.registerXR(handler)`).
2. **Capability Detection:** On boot, `<cognotik-game-bar>` asynchronously checks `navigator.xr?.isSessionSupported('immersive-ar')` and `'immersive-vr'` (or checks for `?xr=sim`).
3. **Conditional UI:** Only when both the game supports XR **and** the device/simulator supports a session does the bar display a compact **Enter XR** button inside the bar's action cluster (and an **XR Comfort** section inside the settings drawer).
4. **Zero-FOUC / Zero-Bundle Cost:** Clicking **Enter XR** dynamically `import()`s the game's XR module (or `cognotik-xr-slate.js`), requests the `XRSession` inside the user gesture handler, and hides the DOM game bar (or moves its essential Exit/Mute/Recenter controls into a compact `uiblocks` spatial wrist/bottom pill).

### 5.4 The `CognotikXR` Adapter (`lib/xr/cognotik-xr.js`)

Rather than scattering raw `xrblocks` calls across 9+ codebases, games integrate via a small, version-insulated adapter:

```js
// Example integration inside a Tier 1 game (e.g., games/3d-checkers/xr.js)
export async function enterXR({ renderer, scene, camera, boardRoot, onSelectRay, onEnd }) {
  const { CognotikXR } = await import('/lib/xr/cognotik-xr.js');
  return CognotikXR.start({
    renderer,
    scene,
    camera,
    contentRoot: boardRoot, // Scaled & anchored to tabletop / comfortable height
    tabletopSizeMeters: 0.75, // Maps game-world board units -> 0.75m physical width
    preferredMode: 'auto', // immersive-ar -> immersive-vr fallback
    theme: document.documentElement.dataset.theme,
    onSelect: (raycaster, hand) => onSelectRay(raycaster, hand),
    onRecenter: () => {
      /* optional hook */
    },
    hud: {
      // Declarative uiblocks Spatial UI controls (rendered only in XR)
      controls: [
        { id: 'undo', label: 'Undo', onClick: () => undoMove() },
        { id: 'slice', label: 'Slice View', onClick: () => toggleSlice() },
        { id: 'exit', label: 'Exit XR', onClick: () => session.end() },
      ],
    },
    onSessionEnd: onEnd,
  });
}
```

**What `CognotikXR` handles centrally:**

- **Coordinate & Scale Normalization:** Wraps `contentRoot` in an `xrAnchorGroup` that converts arbitrary game units (e.g., a 10-unit checkers board or 40-unit voxel fortress) into real-world meters (`tabletopSizeMeters * settings.tabletopScale`), placed at `y = xb.user.height - 0.35`, `z = -0.85` (or snapped to a detected horizontal plane in AR).
- **Camera Rig Isolation:** Disables `OrbitControls` / `PointerLock` while in XR, preserves the flat-screen camera transform, and restores it cleanly on `sessionend`.
- **Unified Raycasting & Grab-Rotate:** Maps XR Blocks' hand rays, pinch-drag, controller pointers, and gaze-pinch into standard `THREE.Raycaster` callbacks, plus a built-in **tabletop grab-ring** around `contentRoot` so players can physically rotate or reposition any 3D board with one or two hands.
- **ThemeCAD-Synced Spatial UI (`uiblocks`):** Reads active `--color-surface`, `--color-text`, and `--color-accent` CSS custom properties from `:root` and applies them to `uiblocks` HUD cards and the VR fallback studio backdrop.
- **Spatial Audio Bridge:** Optionally connects game SFX buses to Web Audio `PannerNode`s (`panningModel = 'HRTF'`) synced to `AudioListener` = XR head pose, while honoring `cognotik:audio` mute/volume.

### 5.5 The Spatial Arcade Slate (`lib/xr/cognotik-xr-slate.js`) for Tier 3 2D Games

To give all 10 2D Canvas games immediate, crisp XR support without rewriting their game logic in 3D:

1. **Surface Projection:** Captures the game's primary `<canvas>` and mounts it on a `1.1m`-wide floating spatial slate (gently curved in VR or flat tabletop/easel in AR).
   - **Fast Path:** Uses WebXR **Quad Layers (`XRQuadLayer`)** when supported by the runtime (Quest Browser, Android XR Chrome) so 2D text and pixel art render at native compositor sharpness without double-sampling.
   - **Fallback Path:** Uses a `THREE.CanvasTexture` on a Three.js plane mesh with `anisotropy = renderer.capabilities.getMaxAnisotropy()`.
2. **Ray-to-Pointer Translation:** Intersects the active hand/controller ray with the slate UV coordinates `(u, v)`, converts `(u * rect.width, v * rect.height)` into synthetic `PointerEvent`s (`pointermove`, `pointerdown`, `pointerup`) dispatched directly onto the `<canvas>`. Games like `0x800`, `number-crush`, `wordsearch`, `tic-tac-mole`, `wheres-wordy`, and `xmas-cookies` immediately become playable via laser pointer or direct pinch-drag!
3. **Action-Key Mapping Profile:** For keyboard-driven games (`chromatic-breakout`, `chromatic-dash`, `chromatic-tetris`), each game provides a tiny 10-line declarative mapping profile (e.g., `{ trigger: 'Space', thumbstickX: ['ArrowLeft', 'ArrowRight'], pinchMoveX: 'paddle' }`) translated into `KeyboardEvent` / pointer inputs.
4. **Minimal Spatial Bezel:** Uses `uiblocks` to render a slim bezel below the slate with **Resize**, **Reposition**, **Mute**, **Restart**, and **Exit XR** buttons.

### 5.6 Manifest & Discovery (`entry.json` + Hub 3D Arcade)

Extend `entry.json` (and `scripts/build-manifest.ts` / `manifest.json`) with an optional `xr` descriptor:

```json
"xr": {
  "tier": "native-xr",
  "modes": ["immersive-ar", "immersive-vr"],
  "inputs": ["hand-tracking", "controllers", "gaze-pinch"],
  "comfort": "comfortable"
}
```

- **Hub Filtering & Badges:** The browse view (`js/home-browse.js`) can offer an optional **"XR Ready"** filter pill and badge once at least 3 games ship XR support.
- **Seamless XR Lobby (`js/arcade-3d.js`):** Upgrading the 3D Arcade Hall to XR allows headset users to stand inside the glowing carousel ring, look at live video previews on the cabinets, and pinch/click a cabinet to navigate straight into the game with `?xr=auto` (leveraging WebXR Session Navigation where supported, or a one-pinch "Resume XR" banner on the target game page).

---

## 6. Phased Rollout Plan

### Phase 0 — Foundation & Three.js Standardization (1–2 Weeks)

**Goal:** Eliminate technical blockers and establish shared infrastructure with zero user-facing disruption.

- [ ] **Upgrade & vendor Three.js + XR Blocks:** Create `lib/xr/` containing a pinned `three` (`r186+`) + `xrblocks` ESM build (excluding AI/LiteRT addons) and verify offline loading and strict-CSP compatibility.
- [ ] **Extend `js/site-settings.js`:** Add `cognotik:xr` storage, `cognotik:xrchange` event, and `?xr=` URL parameter parsing.
- [ ] **Extend `<cognotik-game-bar>`:** Add capability detection (`navigator.xr.isSessionSupported`), `?xr=sim` trigger, and the conditional **Enter XR** button.
- [ ] **Implement `lib/xr/cognotik-xr.js`:** Core adapter with tabletop anchoring, grab-rotate ring, raycast bridge, ThemeCAD-styled `uiblocks` HUD, and clean `sessionend` teardown.
- [ ] **Verify CloudFront / Headers:** Confirm HTTPS and `Permissions-Policy: xr-spatial-tracking=(self)` in `terraform/cloudfront.tf` (if response headers policy is added).

### Phase 1 — Pilot Native 3D Games (2 Weeks)

**Goal:** Validate the architecture end-to-end on the two games that already use `renderer.setAnimationLoop()`.

1. **Pilot #1 — `3d-checkers`:**
   - Upgrade importmap from `three@0.165.0` to vendored `r186+`.
   - Wire `xr.js` to `CognotikXR`: tabletop board (`0.7m`), pinch/ray piece selection, floating `uiblocks` panel for **Slice / Exploded / X-Ray / Undo / New Game**.
   - Test on Desktop Simulator (`?xr=sim`), Meta Quest Browser, and Android XR Chrome (or emulator).
2. **Pilot #2 — `troggle`:**
   - Upgrade importmap from `three@0.166.1` to `r186+`.
   - Wire floating 3D letter cube (`0.45m`) with direct hand-pinch word tracing and two-hand cube rotation / peel-apart gesture.
3. **Retrospective:** Refine `CognotikXR` ergonomics, scale defaults, and spatial UI readability before scaling to the rest of the catalog.

### Phase 2 — Spatial Arcade Slate for 2D Games (1–2 Weeks)

**Goal:** Bring XR support to the 10 local 2D Canvas games via a single shared implementation.

- [ ] Build `lib/xr/cognotik-xr-slate.js` (`XRQuadLayer` + `CanvasTexture` fallback + ray-to-PointerEvent bridge + key-mapping profiles).
- [ ] Pilot on **2 pointer-driven games** (`0x800`, `wordsearch`) and **1 action game** (`chromatic-breakout`).
- [ ] Roll out to the remaining 7 2D Canvas games (`arithmatic-dynamics`, `chromatic-dash`, `chromatic-tetris`, `number-crush`, `tic-tac-mole`, `wheres-wordy`, `xmas-cookies`).
- [ ] Prototype `stereo-arcade` **True-Stereo Depth Mode** as an optional showcase toggle.

### Phase 3 — Remaining Native 3D Games & XR Arcade Lobby (3–4 Weeks)

**Goal:** Refactor `rAF` loops to `setAnimationLoop()` and complete the 3D catalog.

- [ ] **Wave 3A (Tabletop 3D):** `bridges`, `angry-cannons`, `marching-orders`, `labrek-space-mining`.
  - Refactor `requestAnimationFrame` -> `renderer.setAnimationLoop`.
  - Upgrade `three@0.160.0` -> `r186+` and audit `OrbitControls` / material / shadow compatibility.
  - Add tabletop physics anchoring and `uiblocks` HUD panels.
- [ ] **Wave 3B (Action / Exploration 3D):** `mineminer`, `tomb-crawler`, `squirrely`.
  - Default all three to comfortable tabletop diorama mode; add opt-in inside-tunnel teleport/snap-turn mode for `mineminer`.
- [ ] **Hub 3D Arcade Hall (`js/arcade-3d.js`):** Upgrade hub Three.js from `r170` -> `r186+`, enable **Enter XR Arcade** mode, and add `entry.json` `xr` metadata + hub "XR Ready" filter.

### Phase 4 — Standards, Documentation & Automated QA (Ongoing)

- [ ] Add **Standard 8 — WebXR & Spatial Compatibility** to `docs/game-standards.md` and optional checks to `scripts/check-game-standards.ts` (e.g., verify `setAnimationLoop` for `xr.tier === 'native-xr'`, validate `entry.json` `xr` schema).
- [ ] Author a reusable agent skill (`.agents/skills/cognotik-webxr/`) once the pilot patterns stabilize.

---

## 7. Verification, Testing & CI Strategy

Testing WebXR across hardware without blocking day-to-day development requires a three-tier test pyramid:

| Layer                        | Tooling                                                                                                   | What It Verifies                                                                                                                                                                                                                              | Runs In                              |
| :--------------------------- | :-------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------- |
| **1. Automated Headless CI** | Playwright + XR Blocks Desktop Simulator (`?xr=sim`) + `session-replay` (or Meta's `iwer` WebXR emulator) | Entering/exiting XR throws zero console/page errors; `setAnimationLoop` renders frames; synthetic ray/pinch selects a piece/tile; flat-screen camera & controls restore cleanly on `sessionend`; zero XR scripts load when XR is not entered. | GitHub Actions / `npm run test:e2e`  |
| **2. Local Interactive Dev** | XR Blocks Desktop Simulator (`?xr=sim`) + WebXR API Emulator extension                                    | 6DoF WASD + mouse look, tabletop scale/height, `uiblocks` HUD legibility, ThemeCAD light/dark contrast in XR, CSP & offline PWA checks.                                                                                                       | Developer browser                    |
| **3. Physical Headset QA**   | Meta Quest 3 / Android XR (Chrome v136+) / Apple Vision Pro (Safari)                                      | Real-world passthrough anchoring, hand-tracking pinch accuracy, 72–90 Hz frame pacing, comfort/motion-sickness check, HRTF audio.                                                                                                             | Pre-release checklist per pilot wave |

### Key Automated Assertions (Playwright)

1. **Zero-overhead flat-screen boot:** On a standard desktop browser without `?xr=sim`, assert that no `xrblocks` or `cognotik-xr` network requests occur and the **Enter XR** button is hidden.
2. **Simulator entry & interaction:** With `?xr=sim`, click **Enter XR**, assert WebGL canvas remains active with non-zero frame advances, replay a recorded pinch/select interaction, and assert game state mutates (e.g., piece selected in `3d-checkers`).
3. **Clean exit:** Trigger `session.end()`, assert `<cognotik-game-bar>` reappears, `OrbitControls` / pointer input still works, and zero uncaught exceptions occur.

---

## 8. Open Questions & Decisions Needed Before Phase 0

1. **Vendoring Strategy for Standalone Submodules:** Should `lib/xr/` live only at the hub root (with submodules falling back to jsDelivr CDN when hosted standalone), or should each Tier 1 game submodule vendor its own copy (like `labrek-space-mining/vendor/three`)?
   - _Recommendation:_ Hub root `/lib/xr/` for the monorepo site, with a documented CDN fallback in standalone submodule HTML importmaps so submodules stay small in Git while the main site remains 100% offline-capable.
2. **Three.js `r160` -> `r186+` Migration Scope:** Upgrading 7 games from `r160` to `r186+` may surface minor Three.js deprecations (e.g., color management, shadow bias, or addon paths). Should we upgrade Three.js per-game as each game enters its XR phase, rather than a single big-bang upgrade?
   - _Recommendation:_ Yes — upgrade per-game in each pilot wave so every upgrade is paired with visual + E2E verification.
3. **AI Features in XR Blocks:** XR Blocks includes Gemini / LiteRT hooks. Should we explicitly keep AI features **out of scope** for this rollout to maintain our zero-backend, privacy-first, offline-capable game contract?
   - _Recommendation:_ Yes — treat XR Blocks strictly as a spatial rendering, input, world-understanding, and Spatial UI SDK; evaluate AI features separately if a future game specifically calls for them.
