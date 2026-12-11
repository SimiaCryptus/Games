# Cognotik Games — Player UX, Usability & Compatibility Standards

> **Status:** Living Standard & Implementation Specification  
> **Scope:** All 20 games in the Cognotik Games catalog (`games/*`, including sister-subdomain titles `aol.cognotik.com` and `vp.cognotik.com`).  
> **Complements:** [`docs/game-standards.md`](docs/game-standards.md) (site-shell integration, metadata, theming, audio sync, URL settings), [`docs/theme-standardization-strategy.md`](docs/theme-standardization-strategy.md), and [`multiplayer.md`](multiplayer.md).

---

## 1. Purpose & Baseline Audit

Every game in the catalog now passes the site-integration checks in `npm run standards:check` (20 / 20 compliant for `<cognotik-game-bar>`, `entry.json`, `README.md`, ThemeCAD, `cognotik:audio`, `100dvh`, and URL settings). However, **player-facing UX quality still varies widely across games**:

- Some games are strong exemplars in specific areas — e.g. **`0x800`** (clean mobile viewport + ARIA dialogs + keyboard/touch parity), **`chromatic-tetris`** (clear welcome overlay + dedicated touch controls + live rule pills), **`tomb-crawler`** (crisp title/pause/gameover lifecycle + daily mode + on-screen touch controls), **`3d-checkers`** (rich view-mode controls + keyboard shortcuts), and **`arcade-of-life`** (photosensitivity warning + responsive drawers + touch/pointer parity).
- Other games have noticeable usability gaps — e.g. locking pinch-zoom via `user-scalable=no`, dropping players straight into a 3D canvas with no welcome screen or control hints, lacking `Escape` pause/dismiss or touch controls for keyboard-primary mechanics, inconsistent menu placement, or exposing raw technical settings without clear difficulty tiers.

This document codifies the **canonical player-facing UX standards** so every game feels cohesive, approachable on desktop and mobile alike, and immediately playable by a first-time visitor. It also introduces a new site-wide gameplay requirement — **Classic Mode** (Section 6) — as a concrete example of how shared UX standards elevate the entire catalog.

### Baseline UX Audit Across All 20 Games

| Game                      | Renderer  | Viewport Meta        | Touch / Pointer | On-Screen Touch UI | Keyboard + `Esc`   | Welcome Overlay          | `prefers-reduced-motion` / `:focus-visible` / ARIA Dialog | Notable Strengths & Gaps                                                                                                    |
| :------------------------ | :-------- | :------------------- | :-------------- | :----------------- | :----------------- | :----------------------- | :-------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- |
| **`0x800`**               | DOM / SVG | `viewport-fit=cover` | Pointer + swipe | Yes (compact)      | Yes + `Esc`        | Compact HUD start        | Yes / Yes / Yes                                           | **Exemplar** for mobile viewport, a11y, and `?` help modal. Needs Classic 4×4 square 2048 mode.                             |
| **`3d-checkers`**         | Three.js  | Standard             | Pointer         | No                 | Yes + `Esc`        | None (drops to board)    | No / Yes / No                                             | Strong camera/view presets (`Compact`/`Exploded`/`Slice`/`X-ray`). Missing `touch-action`, mobile CSS, and welcome screen.  |
| **`angry-cannons`**       | Three.js  | Standard             | Pointer         | Partial (buttons)  | Yes (no `Esc`)     | None (drops to range)    | Yes / Yes / Yes                                           | Good ARIA + build/share flow. Missing `touch-action`, `Esc` pause/close, and mobile layout rules.                           |
| **`arcade-of-life`**      | WebGL     | Standard             | Pointer + Touch | Yes (toolbars)     | Yes + `Esc`        | Photosensitivity + Title | Yes / Yes / No                                            | **Exemplar** for photosensitivity warning & touch parity. Dense settings UI; needs Classic `B3/S23` 1-click entry.          |
| **`arithmatic-dynamics`** | DOM / SVG | `user-scalable=no` ⚠ | Pointer         | N/A (direct tap)   | Partial (no `Esc`) | None                     | Yes / Yes / No                                            | Clean tactile tile interaction. Remove `user-scalable=no`; add welcome/help & `Esc` dismiss.                                |
| **`bridges`**             | Three.js  | Standard             | Pointer         | No                 | Yes (no `Esc`)     | None (drops to board)    | Yes / Yes / No                                            | Good 3D orbit + mobile CSS. Missing welcome overlay, `Esc`, and ARIA dialog semantics.                                      |
| **`chromatic-breakout`**  | Canvas 2D | Standard             | Pointer         | Yes                | Yes + `Esc`        | Yes (overlay card)       | No / Yes / No                                             | Clean start/pause overlay. Missing `safe-area-inset` and `prefers-reduced-motion`.                                          |
| **`chromatic-dash`**      | Canvas 2D | Standard             | Pointer         | Yes                | Yes + `Esc`        | Yes (overlay card)       | Yes / Yes / No                                            | Clean one-button play & practice toggle. Missing `safe-area-inset` and mobile media queries.                                |
| **`chromatic-tetris`**    | Canvas 2D | Standard             | Pointer         | Yes (7-button bar) | Yes + `Esc`        | Yes (overlay card)       | No / Yes / No                                             | **Exemplar** for welcome card, live rule pills, and mobile touch bar. Missing `safe-area-inset` & `prefers-reduced-motion`. |
| **`labrek-space-mining`** | Three.js  | Standard             | Mouse-heavy     | No                 | Yes + `Esc`        | None (sandbox HUD)       | Yes / Yes / No                                            | Rich inspector tools. Lacks pointer/touch orbit support, `touch-action`, `safe-area-inset`, and onboarding.                 |
| **`marching-orders`**     | Three.js  | Standard             | Pointer         | No                 | Yes + `Esc`        | None (drops to level)    | No / No / No                                              | Good keyboard shortcuts (`Space`, `R`, `V`). Missing `touch-action`, mobile CSS, a11y, and welcome overlay.                 |
| **`mineminer`**           | Three.js  | `user-scalable=no` ⚠ | Pointer + Touch | No                 | Yes + `Esc`        | None (drops to vault)    | No / No / No                                              | Strong dual-camera (orbit + tunnel) & undo. Remove `user-scalable=no`; add welcome screen, mobile CSS, and a11y.            |
| **`number-crush`**        | Canvas 2D | Standard             | Pointer drag    | N/A (direct drag)  | No keyboard        | Yes (setup menu)         | Yes / Yes / No                                            | Clean pre-game setup card. Lacks keyboard navigation, `Esc`, and mobile breakpoint tuning.                                  |
| **`squirrely`**           | Three.js  | `user-scalable=no` ⚠ | Pointer + Touch | No                 | Yes (no `Esc`)     | Yes (title overlay)      | Yes / Yes / No                                            | Clean minimal title overlay. Remove `user-scalable=no`; add `Esc` pause and mobile touch/swipe hints.                       |
| **`stereo-arcade`**       | Canvas 2D | Standard             | Minimal         | No                 | Yes + `Esc`        | None (dropdowns)         | No / Yes / No                                             | Unique stereogram engine. Needs touch controls for mobile mini-games and Classic visible 2D mode.                           |
| **`tic-tac-mole`**        | Canvas 2D | Standard             | Pointer tap     | N/A (direct tap)   | Partial (no `Esc`) | Yes (mode picker)        | Yes / Yes / No                                            | Great welcome card with board-count & symbol selectors. Add `Esc` pause and keyboard grid focus.                            |
| **`tomb-crawler`**        | Three.js  | `user-scalable=no` ⚠ | Pointer + Touch | Yes (turn/item)    | Yes + `Esc`        | Yes (title + pause)      | Yes / Yes / No                                            | **Exemplar** for complete lifecycle screens (Title, Pause, Game Over, Settings, Daily). Remove `user-scalable=no`.          |
| **`troggle`**             | Three.js  | `viewport-fit=cover` | Pointer drag    | No                 | Yes + `Esc`        | Yes (title + daily)      | Yes / Yes / No                                            | Strong viewport meta, countdown, and Daily Cube. Needs mobile layout tuning and Classic 2D Boggle mode.                     |
| **`vocal_parkour`**       | WebGL     | Missing `<meta>` ⚠   | Pointer         | Partial            | Yes + `Esc`        | None                     | No / No / No                                              | External subdomain (`vp.cognotik.com`). Needs viewport meta, mobile layout, a11y, and Classic tap/key fallback.             |
| **`wordsearch`**          | Canvas 2D | Standard             | Pointer + Touch | N/A (direct drag)  | No `Esc`           | Config/play panels       | No / No / No                                              | **Exemplar** for deep URL-linkable settings & Collapse mode. Needs `Esc`, a11y, and 1-click Classic preset.                 |

---

## 2. Desktop, Browser & Mobile Compatibility Requirements

Every Cognotik game is a zero-install browser game that must work reliably across desktops, laptops, tablets, and phones without requiring users to switch browsers or rotate their device unexpectedly.

### 2.1 Supported Browser & Platform Matrix

| Platform                            | Target Browsers                                         | Support Tier      | Key Constraints                                                                                                      |
| :---------------------------------- | :------------------------------------------------------ | :---------------- | :------------------------------------------------------------------------------------------------------------------- |
| **Desktop** (Windows, macOS, Linux) | Chrome, Edge, Firefox, Safari (latest 2 major versions) | **Tier 1 (Full)** | Mouse + keyboard, trackpad pinch/scroll, ultrawide & split-screen (`≥ 640px` wide)                                   |
| **Mobile** (iOS / iPadOS)           | Safari (WebKit) & installed Home Screen PWA             | **Tier 1 (Full)** | Dynamic address bar (`100dvh`), notch/Dynamic Island (`safe-area-inset-*`), strict audio unlock, WebGL memory limits |
| **Mobile** (Android)                | Chrome, Firefox, Samsung Internet                       | **Tier 1 (Full)** | Variable DPR (`2.0–4.0`), gesture navigation bar at bottom edge, back-button history hygiene                         |
| **Tablets** (iPad, Android)         | Safari, Chrome (both portrait & landscape)              | **Tier 1 (Full)** | Hybrid touch + external keyboard; never assume `max-width` implies touch or wide screen implies mouse                |

### 2.2 Viewport & Responsive Layout Contract

1. **Canonical Viewport Meta Tag (Required):**

   ```html
   <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
   ```

   - **Never** include `user-scalable=no` or `maximum-scale=1` (currently present in `mineminer`, `arithmatic-dynamics`, `squirrely`, and `tomb-crawler`). Blocking browser zoom violates WCAG 2.1 SC 1.4.4 and is ignored by modern iOS Safari anyway.
   - Instead, prevent accidental zoom and scroll _only on the interactive game surface_ using CSS `touch-action: none; user-select: none; -webkit-user-select: none;`.

2. **Dynamic Viewport Height (`100dvh`):**
   - Always pair `100vh` fallback with `100dvh` and subtract `--cognotik-bar-height`:

     ```css
     .app-shell {
       height: calc(100vh - var(--cognotik-bar-height, 0px));
       height: calc(100dvh - var(--cognotik-bar-height, 0px));
       overflow: hidden;
     }
     ```

3. **Safe-Area Insets:**
   - Every edge-pinned HUD bar, bottom touch control strip, and floating button must respect `env(safe-area-inset-top)`, `env(safe-area-inset-right)`, `env(safe-area-inset-bottom)`, and `env(safe-area-inset-left)` — especially the bottom home-indicator bar on iOS and Android gesture nav.
4. **Canonical Responsive Breakpoints & Orientation:**
   - **Phone Portrait (`< 640px` width):** Stack HUD telemetry cleanly into 1–2 compact rows, collapse secondary top-right actions into a single `⚙` / `☰` menu button, and keep the playfield occupying at least **65% of the viewport height**.
   - **Phone Landscape (`max-height: 500px` and `pointer: coarse`):** Switch to ultra-compact HUD (or side-rail HUD) so vertical playfield space is preserved; move touch controls to left/right thumb rails instead of a bottom bar.
   - **Desktop / Split-Screen (`≥ 640px`):** Full utility cluster in the top-right; side panels (if any) must collapse gracefully below `900px` width without overlapping the canvas.
   - **Zero Forced Orientation Lock:** Every game must remain playable in both portrait and landscape. If one orientation is strongly preferred (e.g., wide breakout or side-view artillery), show a non-blocking dismissible hint rather than a hard blocking wall.

### 2.3 Rendering, High-DPI & WebGL Resilience

1. **Crisp High-DPI Canvas Scaling:**
   - Scale 2D and WebGL canvases by `Math.min(window.devicePixelRatio || 1, 2)` (capping at `2` avoids 9×–16× fill-rate penalties on 3×/4× mobile screens while remaining retina-sharp).
   - Observe container resizes with `ResizeObserver` (not just `window.resize`) so toggling `<cognotik-game-bar>` (`expanded` ↔ `collapsed`) or rotating a mobile device re-centers and re-scales the canvas immediately with zero stretching or clipping.
2. **WebGL Context Loss & Fallback (Three.js / WebGL Games):**
   - Listen to `webglcontextlost` (`e.preventDefault()`, pause simulation, show a clean recovery banner) and `webglcontextrestored` (re-upload textures/buffers and resume).
   - If WebGL initialization fails (e.g., disabled GPU or old device), render a helpful, themed error card explaining the requirement instead of a blank screen or uncaught console error.
3. **Frame Pacing & Background Tab Hygiene:**
   - Clamp simulation `dt` (e.g. `Math.min(dt, 0.05)` seconds) so switching tabs or a GC hiccup never teleports entities through walls.
   - Listen to `document.visibilitychange`: when `document.hidden === true`, automatically pause active timers/real-time gameplay and suspend the Web Audio context (or fade gain cleanly) so returning to the tab never results in an unfair instant death.

### 2.4 Mobile Browser Quirks & Audio Unlock

1. **Strict Audio Unlock (iOS Safari / Chrome Autoplay Policy):**
   - Create or `resume()` `AudioContext` strictly inside a synchronous user gesture (`pointerdown`, `keydown`, or `click` on the Welcome Screen's **Play** button).
   - Check `cognotik:audio` _before_ starting any music or SFX: if `muted === true` (or `?mute=1` / `?sound=0`), keep audio silent until the user explicitly unmutes.
2. **Prevent Accidental Browser Gestures on the Playfield:**
   - Apply `touch-action: none` and `overscroll-behavior: none` to the playfield container so swiping down doesn't trigger pull-to-refresh and swiping horizontally doesn't trigger Safari/Chrome edge-back navigation.
   - Keep `touch-action: pan-y` inside scrollable modals, settings drawers, and word lists so scrolling remains natural.
   - Disable long-press text callouts on buttons and canvases (`-webkit-touch-callout: none; user-select: none;`).
3. **No Hover-Only Mechanics:**
   - Use `@media (hover: hover)` around hover-only styling so touch devices don't get stuck in sticky `:hover` states after tapping a button.
   - Never hide critical gameplay information (tile values, valid move previews, tooltips) exclusively behind mouse hover.

### 2.5 Offline / PWA & Standalone Submodule Hygiene

- Every game is a standalone git submodule and must run cleanly offline (via the root `sw.js` service worker or local `npx serve`).
- Never require external CDN requests for core gameplay or fonts (system font stacks or locally vendored assets only).
- Never assume `/js/game-bar.js` is present; always guard with CSS variable fallbacks (`var(--cognotik-safe-left, 0px)`) and optional chaining on site globals.

---

## 3. Usability, Input & Accessibility Standards

### 3.1 Canonical Keyboard Shortcut Map

Every game that supports keyboard input must adopt the following canonical bindings so muscle memory transfers seamlessly across all 20 games.

| Key(s)                               | Canonical Action                                                    | Required?        | Notes                                                                                                                                   |
| :----------------------------------- | :------------------------------------------------------------------ | :--------------- | :-------------------------------------------------------------------------------------------------------------------------------------- |
| **`Escape`**                         | Close topmost modal/drawer; otherwise toggle **Pause**              | **Required**     | Must never do nothing when a modal is open or a timed game is running.                                                                  |
| **`P`**                              | Toggle **Pause**                                                    | Recommended      | For real-time or timed games; mirrors `Escape` during active play.                                                                      |
| **`R`**                              | **Restart** / New Round                                             | Recommended      | Require confirmation (or 2nd press / undoable) if mid-run progress > 15 seconds in long puzzle games.                                   |
| **`?`** (or **`F1`**)                | Toggle **Help & Keyboard Shortcuts** modal                          | **Required**     | Exemplar: `0x800`.                                                                                                                      |
| **`M`**                              | Toggle **Mute** (syncs to `cognotik:audio`)                         | Recommended      | For all games with sound.                                                                                                               |
| **`Z`** / **`Ctrl+Z`** / **`Cmd+Z`** | **Undo** last move                                                  | Where applicable | Board/puzzle games (`mineminer`, `3d-checkers`, `0x800`, `bridges`, `arithmatic-dynamics`, `angry-cannons`).                            |
| **`Enter`** / **`Space`**            | Primary CTA on Welcome/Game Over; primary action in-game            | **Required**     | Starting from the welcome screen via `Enter`/`Space` should always work.                                                                |
| **`Arrow` keys** & **`WASD`**        | Directional movement / grid cursor / camera pan                     | Where applicable | Always support **both** `Arrow` keys and `WASD` (never only one) unless WASD is dedicated to a second axis (e.g., 3D camera vs action). |
| **`Q` / `E`**                        | Rotate counter-clockwise / clockwise (or camera roll/layer up-down) | Where applicable | Standard for 3D games and rotation puzzles.                                                                                             |
| **`1`–`9`**                          | Quick-select tool, shell, item, or camera preset                    | Where applicable | Exemplars: `tomb-crawler` (items), `troggle` (camera presets), `angry-cannons` (ammo).                                                  |
| **`Alt+G`**                          | **Reserved by `<cognotik-game-bar>`** (Game Switcher)               | **Do not bind**  | Never intercept `Alt+G`.                                                                                                                |

#### Keyboard Hygiene Rules

1. **Input-Focus Guard:** Ignore all single-key game shortcuts when `document.activeElement` is an `<input>`, `<textarea>`, `<select>`, or `[contenteditable="true"]` (except `Escape` to blur/close).
2. **Never Swallow Browser Shortcuts:** Check `if (e.ctrlKey || e.metaKey || e.altKey) return;` before handling single-letter shortcuts like `R`, `M`, `P`, `F`, or `C` so `Ctrl/Cmd+R` (reload), `Ctrl/Cmd+T` (new tab), `Ctrl/Cmd+L` (address bar), and `Ctrl/Cmd+W` (close tab) always work natively.
3. **Prevent Arrow/Space Page Scroll:** Call `e.preventDefault()` on `Arrow*` and `Space` only while the game playfield is active (not inside scrollable modals or help text).
4. **Discoverability:** Every keyboard shortcut must be listed in the `?` Help/Controls modal and, where helpful, shown as a subtle `<kbd>` hint on desktop buttons (hidden on `@media (pointer: coarse)` touch devices).

### 3.2 Pointer, Mouse & Touch Input Contract

1. **Unified Pointer Events:**
   - Prefer `pointerdown`, `pointermove`, `pointerup`, and `pointercancel` with `element.setPointerCapture(e.pointerId)` over separate `mouse*` + `touch*` listeners. Always handle `pointercancel` (e.g., incoming notification or gesture interruption) to reset drag/press state cleanly.
2. **Minimum Touch Target Size:**
   - All interactive controls (buttons, pills, toggles, HUD icons, on-screen pad keys) must be at least **44×44 CSS px** (with at least `8px` spacing between adjacent destructive and safe actions like `Restart` vs `Resume`).
3. **3D Camera vs. Board Interaction Disambiguation:**
   - For Three.js / 3D games (`mineminer`, `3d-checkers`, `bridges`, `troggle`, `marching-orders`, `angry-cannons`, `labrek-space-mining`), standardize touch gestures:
     - **Tap (< 8px movement, < 250ms):** Select / dig / place / fire.
     - **Long-press (≥ 350ms) or explicit Flag/Secondary mode toggle:** Secondary action (e.g. flag mine in `mineminer`) — never rely solely on right-click (`contextmenu`)!
     - **1-finger drag (or 2-finger drag when 1-finger drag is used for tracing words/aiming):** Orbit camera.
     - **2-finger pinch:** Zoom camera.
     - **On-screen Camera Reset button (`⌖`):** Always provide a 1-tap camera reset on touch devices in case the user orbits into an awkward angle.
4. **Dedicated On-Screen Touch Controls for Keyboard-Primary Games:**
   - Real-time arcade or directional games (`chromatic-tetris`, `chromatic-breakout`, `chromatic-dash`, `squirrely`, `tomb-crawler`, `0x800`, `stereo-arcade`) must render a **thumb-zone touch control bar** (shown automatically on `@media (pointer: coarse)` and toggleable in Settings for hybrid devices).
   - Exemplar: `chromatic-tetris`'s bottom 7-button strip (`◀ ↺ ↻ ▶ ▼ Drop Hold`) and `0x800`'s swipe + directional pad.
   - Support **tap-and-hold auto-repeat** (DAS/ARR) on directional buttons for arcade games.
5. **Optional Haptics:**
   - Where `navigator.vibrate` is supported, light tactile pulses (`10–25ms`) on merges, captures, line clears, or collisions are encouraged — gated behind a **Haptics** toggle in Settings (default `On` on mobile) and disabled when `prefers-reduced-motion: reduce` is active.

### 3.3 Accessibility & Player Comfort

1. **Colorblind-Safe Encoding:** Never convey gameplay state (mine vs safe, team A vs team B, valid vs invalid move, brick type, portal type) by color alone. Always pair color with **shape, icon, pattern, or text label**.
2. **Visible Keyboard Focus:** Every interactive element must show a high-contrast `:focus-visible` ring (`2px solid var(--color-brand); outline-offset: 2px;`).
3. **Reduced Motion (`prefers-reduced-motion: reduce`):**
   - Disable screen shake, strobe flashes, continuous background particle drift, and long camera swoops when reduced motion is preferred.
   - Keep essential gameplay motion (falling pieces, ball movement) crisp and predictable without disorienting camera inertia.
4. **Photosensitivity Safety:** Games capable of rapid full-screen flashing or high-frequency cellular flicker (exemplar: `arcade-of-life`) must either cap flash frequency (< 3 Hz) or present a clear, dismissible photosensitivity warning before rendering high-flash states.
5. **Semantic Modals & Live Regions:**
   - Modals must use `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`, trap `Tab` focus while open, and restore focus to the triggering button when closed.
   - Score and status readouts should use `aria-live="polite"` (or `assertive` only for end-of-round announcements).

---

## 4. Canonical Welcome Screen, Game Lifecycle & Menu Placement

A major inconsistency across the current catalog is **how a game greets the player and where controls live**: roughly half the games (`tomb-crawler`, `chromatic-tetris`, `chromatic-breakout`, `chromatic-dash`, `tic-tac-mole`, `squirrely`, `troggle`) present a clean title overlay, while the other half (`mineminer`, `3d-checkers`, `bridges`, `marching-orders`, `arithmatic-dynamics`, `angry-cannons`, `labrek-space-mining`) drop the player directly onto a live canvas with no introduction.

### 4.1 Canonical Game Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Welcome : Default load
    [*] --> Playing : Deep link (?autostart=1 or ?room=...)
    Welcome --> Playing : Click Play / Enter / Space
    Welcome --> Settings : Click Settings
    Welcome --> Help : Click How to Play / ?
    Settings --> Welcome : Close (if not started)
    Playing --> Paused : Esc / P / Pause / Tab hidden
    Paused --> Playing : Resume / Esc / P
    Paused --> Settings : Settings
    Paused --> Welcome : Main Menu / Abandon
    Playing --> RoundOver : Win / Loss / Time Up
    RoundOver --> Playing : Play Again / Enter / Space
    RoundOver --> Welcome : Change Mode / Menu
```

### 4.2 Canonical Welcome Screen

Every game **must** present a lightweight, non-jarring **Welcome Overlay** on initial visit (unless bypassed by a deep-link parameter):

1. **Live Visual Backdrop:** Render an attractive live preview, idle demo, or softly dimmed/blurred initial board behind the centered welcome card — never a flat blank black/white void.
2. **Card Anatomy (Top to Bottom):**
   - **Title (`<h1>` or `<h2>`):** Allowed _only_ inside this welcome overlay (and hidden completely once gameplay begins, complying with `docs/game-standards.md` Standard 5).
   - **One-Line Hook:** A single plain-English sentence explaining what you do (no math/CS jargon).
   - **Primary Setup Controls (at most 2–3 compact rows):**
     - **Mode / Variant Switcher:** e.g. **`Signature`** vs **`Classic`** segmented pill (see Section 6), plus `Daily` if supported.
     - **Difficulty / Preset Selector:** Compact segmented pills (`Easy` / `Normal` / `Hard` or game-specific presets).
   - **Primary CTA Button:** High-contrast filled button (`Play`, `Start Match`, `Enter the Tomb`) focused by default so pressing `Enter` or `Space` starts immediately.
   - **Secondary Utility Row:** Compact subtle buttons for `How to Play (?)`, `Settings (⚙)`, and (if applicable) `Daily Challenge` or `Resume Saved Run`.
   - **Personal Best Strip (optional):** Compact readout of best score/time for the currently selected `(mode, difficulty)`.
3. **Deep-Link & Repeat-Session Bypass:**
   - If the URL contains `?autostart=1`, `?room=<CODE>` (multiplayer), or a shared level/seed payload intended for immediate play, bypass the Welcome Overlay and launch directly into `Playing` (or the multiplayer lobby).
   - Clicking **Restart / Play Again** during or after a round starts the next round immediately without returning to the Welcome Overlay.

### 4.3 Canonical HUD & Menu Placement

To eliminate visual collisions with `<cognotik-game-bar>` and give players predictable muscle memory across all 20 games, every game should follow this spatial zone contract:

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [⚄ Games]  │   Score: 1,240 · Best: 3,800 · [CLASSIC]  │  ❚❚  ↩  ↻  ⚙  🔊  ? │  ← Top Bar
│  (reserved │        Live Telemetry & Active Mode       │  Canonical Utilities│
│  112px L)  │               (Top-Center)                │     (Top-Right)     │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│                                                                            │
│                           GAME PLAYFIELD / CANVAS                          │
│                         (≥ 65% viewport height on                          │
│                          mobile, ≥ 80% on desktop)                         │
│                                                                            │
│                                                                            │
├────────────────────────────────────────────────────────────────────────────┤
│           [ ◀ ]  [ ↺ ]  [ ↻ ]  [ ▶ ]  [ ▼ ]  [ Drop ]  [ Hold ]            │  ← Bottom Thumb Zone
│        (Mobile touch controls / hotbar / contextual action strip)          │    (safe-area-inset-bottom)
└────────────────────────────────────────────────────────────────────────────┘
```

#### Zone-by-Zone Rules

1. **Top-Left (`x: 0..112px, y: 0..46px` when bar collapsed):**
   - **Strictly reserved for `<cognotik-game-bar>`'s collapsed `"⚄ Games"` pill.**
   - Apply `padding-left: max(12px, var(--cognotik-safe-left, 0px))` on flow topbars, or offset fixed top-left elements with `--cognotik-safe-left` / `--cognotik-safe-top`.
   - **Never** place a game title, logo, or home link here (`docs/game-standards.md` Standards 3, 5, and 6).
2. **Top-Center (Live Telemetry):**
   - Display **only** live round state: Score, Best, Timer/Clock, Level/Stage, Moves/Lives, and compact active-rule badges (such as a subtle **`CLASSIC`** pill when Classic Mode is active, or `DAILY` for daily challenges).
   - Keep to **2–4 metrics** on desktop and **2–3 metrics** on mobile (`< 640px`).
3. **Top-Right (Canonical Utility Cluster):**
   - Place compact icon/text buttons in this consistent left-to-right order (omitting any that don't apply to the game):
     1. **`❚❚` Pause** (real-time / timed games)
     2. **`↩` Undo** (turn-based / puzzle games)
     3. **`↻` Restart / New Game**
     4. **`⚙` Settings** (opens Settings modal; includes Difficulty, Mode/Classic, Controls, Rules)
     5. **`🔊` Sound** (and optional **`Synth`** drawer toggle for Tartlet games — synced to `cognotik:audio`)
     6. **`?` Help / Controls** (rules + keyboard/touch reference)
   - On narrow phones (`< 640px`), keep at most **3 primary buttons** visible (`❚❚`, `↩`/`↻`, `☰`/`⚙`) and tuck secondary controls (`Synth`, `Help`, `Theme`) inside the menu/settings drawer so the top bar never wraps into three lines.
4. **Modals vs. Non-Blocking Drawers:**
   - **Blocking Modals** (`Welcome`, `Paused`, `Settings`, `Help`, `Round Over`): Centered card with dimmed backdrop, `role="dialog"`, `Escape` + backdrop click to close, automatically pauses active timers/physics while open.
   - **Non-Blocking Drawers** (`Tartlet Synth`, `Camera/Slice Tools`, `Word List`, `Level Editor Palette`): Docked to the bottom or right edge with an explicit collapse toggle; never cover the primary playfield center on desktop.

### 4.4 Canonical Pause & End-of-Round Screens

- **Pause Overlay:** Displays `Paused`, current `(mode, difficulty)` summary, and vertical buttons: **`Resume`** (primary, `Enter`/`Esc`), **`Restart`**, **`Settings`**, and **`Main Menu`** (returns to Welcome Screen).
- **End-of-Round Overlay:** Displays clear outcome (`Victory!`, `New Best!`, `Time's Up`, `Game Over`), final score + personal best comparison, 2–4 concise round stats (time, accuracy, longest chain, moves), and actions: **`Play Again`** (primary, `Enter`/`Space`), **`Share Setup / Result`** (copies URL or summary), and **`Change Mode / Settings`**.

---

## 5. Difficulty Level Management & Settings Conventions

### 5.1 Difficulty Taxonomy & Transparency

1. **Canonical Tier Names:**
   - Use plain, intuitive tier names rather than internal numbers or math terms:
     - **`Relaxed`** (or **`Easy`**) — forgiving timers/AI, smaller boards, lower hazard density; ideal for learning.
     - **`Standard`** (or **`Normal`**) — **default** balanced experience.
     - **`Hard`** — faster pace, sharper AI, larger boards, or stricter constraints.
     - **`Expert`** (or **`Master`**) — optional 4th tier for puzzle/strategy veterans (e.g., `mineminer` Expert, `3d-checkers` Master AI).
     - **`Custom`** — automatically selected whenever a user edits an individual underlying parameter (width, height, mine count, timer, ruleset) away from a named preset.
2. **Transparent Parameter Disclosure:**
   - Always display a compact 1-line summary of _what_ the selected difficulty changes right beneath or inside the selector — e.g., `9×9 · 10 mines`, `AI depth 4 · Undo off`, `1.25× speed · 3 lives`. Never force players to guess the difference between "Medium" and "Hard".
3. **Separate Difficulty from Variant / Mode:**
   - **Difficulty** controls _challenge intensity_ (`Easy` / `Normal` / `Hard`).
   - **Mode / Variant** controls _structural ruleset_ (`Signature` vs `Classic`, `Endless` vs `Campaign`, `Daily`, `Collapse`).
   - Both must compose cleanly (e.g., `Classic` + `Hard`, or `Signature` + `Easy`).
4. **Mid-Game Difficulty Changes:**
   - If the player changes difficulty or board dimensions while a round is already in progress, **never silently wipe their board**. Either show a clear `"Apply & New Game"` confirmation button (exemplar: `wordsearch`) or apply the change immediately only if 0 moves have been made.
5. **High-Score & Statistics Isolation:**
   - Store personal bests and win/loss stats keyed by **`(mode, difficulty)`** (e.g. `best:classic:normal` vs `best:signature:normal`). Never compare a Classic 2D score against a 3D or Easy score.
   - Ignore `Custom` setups for canonical preset high scores (or store them under a separate `custom` bucket).

### 5.2 Settings Conventions & Persistence Contract

Organize every Settings modal into at most **three clear sections** (omitting empty sections):

| Section                   | Contents                                                                                                    | Persistence Target                                                                                               |
| :------------------------ | :---------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------- |
| **1. Gameplay & Rules**   | Variant (`Signature` / `Classic`), Difficulty tier, board dimensions, ruleset/generator, seed, timer        | **URL query/hash params** (for sharing) + `localStorage` (`cognotik:<game>:prefs`) for last-used defaults        |
| **2. Controls & Comfort** | Touch controls (`Auto` / `On` / `Off`), camera sensitivity, invert Y-axis, haptics, reduced motion override | **`localStorage` only** (`cognotik:<game>:prefs`) — never pollute shareable URLs with device-local control prefs |
| **3. Audio & Visuals**    | Mute / Music / SFX / Volume, Theme picker (plus any game-specific visual toggles like X-ray/hints)          | **Site-wide shared keys** (`cognotik:audio`, `cognotik:theme`) per `docs/game-standards.md` Standard 7           |

#### Additional Settings Rules

- **Canonical URL Keys:** Reuse consistent short query parameter names across games wherever they share a concept:
  - `?classic=1` — Classic Mode active (omitted when `0`/Signature default)
  - `?diff=easy|normal|hard|expert` — Difficulty preset (omitted when `normal` default)
  - `?mode=<id>` — Play mode (`campaign`, `endless`, `daily`, `collapse`, `sandbox`, etc.)
  - `?seed=<string>` — Deterministic RNG seed for replayable/shareable boards
  - `?w=<n>&h=<n>&d=<n>` — Board dimensions (width, height, depth)
  - `?autostart=1` — Skip Welcome Overlay on load
  - `?room=<CODE>` — Reserved for multiplayer (`multiplayer.md`)
  - `?theme=<id>&mute=1` — Reserved for site-wide shell (`docs/game-standards.md`)
- **Omit Defaults & Validate Untrusted Input:** Delete any URL param equal to its default; clamp all numeric params to safe min/max bounds; fall back silently to defaults on invalid enum values.
- **Reset to Defaults:** Every Settings modal must include a **`Reset to Defaults`** button that restores default Gameplay & Control settings (without wiping high scores or site-wide theme/audio).

---

## 6. Classic Mode Standard (New Site-Wide Requirement)

### 6.1 Concept & Player Value

Most games in Cognotik Games take a beloved, instantly recognizable genre and introduce a **signature structural or mechanical twist** — most commonly **adding a 3rd spatial dimension** (3D Minesweeper, 3D Checkers, 3D Boggle, 3D Voxel Artillery) or **replacing a square grid with a hexagonal/honeycomb grid** (Hex 2048, Hex Wordsearch, Honeycomb Dungeon, Honeycomb Match), or layering **chromatic/adaptive twists** on top of classic arcade loops.

**New Requirement:** Every game built on a recognizable genre variant **must include a first-class `"Classic"` mode** that strips away the signature twist and lets the player experience the pure, familiar baseline genre (e.g., a flat single-layer 2D square board with `depth = 1`, orthogonal square tiles, or classic arcade rules) — powered by the same polished engine, ThemeCAD themes, Tartlet audio, and offline PWA shell.

Why Classic Mode is a cornerstone UX standard:

1. **Zero-Friction Onboarding:** New visitors can start with a ruleset they already know in 2 seconds, then flip to **Signature Mode** and immediately appreciate _why_ the 3D depth, hex grid, or chromatic twist is exciting.
2. **Mobile & One-Handed Ergonomics:** A flat 2D square board (`depth = 1`) eliminates 3D camera orbiting and 6-way hex ambiguity, making complex 3D/hex games effortlessly playable one-handed on a phone.
3. **Accessibility:** Players who struggle with 3D spatial slicing, autostereogram eye-fusion (`stereo-arcade`), or microphone input (`vocal_parkour`) gain an immediately playable mode.
4. **Timeless Replayability:** Gives players a clean, ad-free, themed, offline-capable home for classic puzzle and arcade staples.

### 6.2 Classic Mode Technical & UX Contract

1. **Canonical URL Parameter:**
   - Activate Classic Mode via **`?classic=1`** (omitted when in the game's default Signature Mode).
   - Games that already expose a `?mode=` parameter may also accept `?mode=classic` as a friendly alias, normalizing internally to the same Classic state so `?classic=1&diff=hard` and `?classic=1&mode=daily` compose cleanly.
2. **UI Placement (Two Surfaces + HUD Indicator):**
   - **Welcome Screen:** Prominent 2-way segmented control (`Signature` | `Classic`) or `Classic Mode` toggle right above the `Play` button, with a short subtitle explaining the difference (e.g., _"Flat 2D square board · 8 neighbors"_ vs _"3D stone vault · 26 neighbors"_).
   - **Settings → Gameplay:** Matching toggle (`Classic Mode`) so players can switch between rounds.
   - **Active Gameplay HUD:** Display a subtle, crisp **`CLASSIC`** pill in the Top-Center telemetry strip whenever Classic Mode is active so screenshots, shared links, and players always know which ruleset is running.
3. **What Classic Mode Strips vs. Keeps:**
   - **Strips:** The signature structural/genre twist (Z-depth > 1 → `depth = 1`; Hex grid → square grid; multi-board juggling → single board; exotic portals/modifiers/Markov camouflage → standard baseline rules).
   - **Keeps:** All site-wide polish — ThemeCAD themes, Tartlet soundtrack & SFX, undo/timer/stats, URL sharing, responsive mobile controls, keyboard shortcuts, and high-score tracking (in its own `classic` bucket).
4. **Shared-Engine Implementation (No Forked Codebases):**
   - Implement Classic Mode by **parameterizing the existing engine**, not duplicating it:
     - **3D → 2D (`depth = 1`):** Set board `depth = 1`, lock camera to a crisp top-down (or slight orthographic) view with orbit disabled, map pointer/keyboard inputs directly to `(x, y)`, and use 2D neighborhood math (4-way or 8-way instead of 6-way/26-way).
     - **Hex → Square:** Abstract board topology behind a tiny `Topology` interface (`neighbors(cell)`, `cellToScreen(cell)`, `screenToCell(x, y)`, `directions`) with `'hex'` and `'square'` implementations.
     - **Modifier-Heavy → Pure Ruleset:** Gate exotic stage modifiers behind a `modifiersEnabled: !isClassic` flag.

### 6.3 Complete 20-Game Classic Mode Specification

Every game in the catalog falls into one of three tiers:

#### Tier A — Structural Twist Removal (3D → 2D Single-Layer, Hex → Square Grid, Multi-Board → Single-Board)

| Game               | Signature Twist                                                      | Classic Mode Specification (`?classic=1`)                                                                                                                                                                     |
| :----------------- | :------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`mineminer`**    | 3D voxel vault (`W×H×D`, 26 neighbors, tunnel camera)                | **Classic 2D Minesweeper:** Single-layer `depth = 1` top-down square board, 8-neighbor counts, standard Beginner (`9×9`, 10 mines), Intermediate (`16×16`, 40 mines), and Expert (`30×16`, 99 mines) presets. |
| **`3d-checkers`**  | Multi-layer 3D stack (`N×N×L`, 3D diagonal jumps, slice/X-ray views) | **Classic 2D Checkers:** Single `8×8×1` flat board, locked top-down/angled camera, standard 2D diagonal moves, forced captures, and kinging.                                                                  |
| **`troggle`**      | 3D floating letter cube (peeling layers, 26-neighbor paths)          | **Classic 2D Boggle:** Single `4×4×1` (or `5×5×1` Big Boggle) flat square letter tray, locked overhead view, standard 8-neighbor word tracing, 3-minute timer.                                                |
| **`0x800`**        | Hexagonal 6-direction board + hexadecimal (`0x1`…`0x800`) values     | **Classic 2048:** Standard `4×4` square grid, 4-direction Arrow/WASD/swipe sliding, decimal tile labels (`2, 4, 8 … 2048`) with optional hex-label preference.                                                |
| **`wordsearch`**   | Honeycomb hex lattice + Markov-chain language camouflage filler      | **Classic Wordsearch:** Square grid + uniform-random letter filler (Markov camouflage off), standard 8-direction hidden words, 1-click Classic preset.                                                        |
| **`number-crush`** | Honeycomb 6-neighbor grid + 10 experimental math rules               | **Classic Square Grid:** Orthogonal square tile grid with straightforward sum-to-target / match-chain classic ruleset.                                                                                        |
| **`tomb-crawler`** | Honeycomb 6-way movement in torch-lit tomb                           | **Classic 4-Way Square Dungeon:** Orthogonal 4-direction square-grid maze (`Arrow`/`WASD` N/S/E/W) with classic corridor walls, gold pellets, and patrolling guardians.                                       |
| **`bridges`**      | 3D arched overpasses + exotic non-hex tessellations                  | **Classic 2D Hex:** Flat `11×11` (or `7×7` / `9×9`) hexagonal connection board with zero 3D overpass bridges — pure planar Hex connection rules.                                                              |
| **`tic-tac-mole`** | 4, 9, or 16 simultaneous timed boards                                | **Classic Single-Board Tic-Tac-Toe:** Single `3×3` board (`1×1` grid) vs AI (Easy / Normal / Unbeatable) with optional relaxed/no countdown.                                                                  |

#### Tier B — Genre Modifier / Twist Removal (Pure Classic Arcade Ruleset)

| Game                     | Signature Twist                                                | Classic Mode Specification (`?classic=1`)                                                                                                                                                       |
| :----------------------- | :------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`chromatic-tetris`**   | Wrap-around portals, cascade gravity, prism tiles, rising rows | **Classic Marathon Tetris:** Standard `10×20` solid-wall well, 7-bag tetrominoes, standard line-clear gravity, progressive speed levels, no portals/prisms/rising rows.                         |
| **`chromatic-breakout`** | Curving gravity wells, wrap portals, marching brick waves      | **Classic Breakout:** Static horizontal brick rows, standard flat paddle & straight-line ball reflection physics, classic lives & speed progression.                                            |
| **`chromatic-dash`**     | Form-shifting portals, gravity flips, multi-mode obstacles     | **Classic Single-Form Runner:** Standard cube jumper on flat/stepped geometry — single-button tap/hold jumping over spikes without form-shift or gravity-flip portals.                          |
| **`angry-cannons`**      | 3D voxel fortresses + trick shells + lateral 3D aiming         | **Classic 2D Side-View Artillery:** Single-slab `depth = 1` side-on structures, locked orthographic/side camera, 2D angle + power aiming, standard cannonballs only.                            |
| **`squirrely`**          | 3D angled highway + unpredictable driver AI personalities      | **Classic Frogger-Style Crossing:** Locked top-down/fixed 2D lane view with predictable constant-speed traffic lanes and classic safe medians.                                                  |
| **`marching-orders`**    | 3D multi-level block fortresses + gear crates & guards         | **Classic 2D Pathing:** Single-plane (`depth = 1`) flat/side-view puzzle levels using core directional signposts/blockers only.                                                                 |
| **`arcade-of-life`**     | 50+ exotic CA rulesets + wave-defense missile arcade           | **Classic Conway's Game of Life:** Instant 1-click entry into pure `B3/S23` orthogonal square-grid Conway's Life (both Classic Arcade & Classic Sandbox presets).                               |
| **`stereo-arcade`**      | Autostereogram ("Magic Eye") hidden-3D depth rendering         | **Classic Visible 2D Arcade:** Direct high-contrast 2D rendering of all 8 mini-games (Pong, Maze, Tic-Tac-Toe, Wordsearch, etc.) with stereogram static turned off — a major accessibility win. |

#### Tier C — Original / Non-Derivative Genres (Baseline Accessibility Mode)

| Game                      | Original Concept                                      | Classic / Baseline Mode Specification (`?classic=1`)                                                                                                                         |
| :------------------------ | :---------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`vocal_parkour`**       | Microphone DSP voice-controlled rhythm track          | **Classic Tap/Key Rhythm Mode:** Play the scrolling rhythm track with `1–4` / `ASDF` keys or on-screen tap pads — makes the game playable without a mic or in quiet spaces.  |
| **`arithmatic-dynamics`** | Original algebraic expression-tile manipulation       | **Classic Basics Mode:** Positive integers with `+` and `×` only (hides negative numbers, fractions, and advanced algebraic transforms) for approachable onboarding.         |
| **`labrek-space-mining`** | Original 3D structural voxel-asteroid physics sandbox | **Classic 2D Cross-Section Mode** (`depth = 1` planar asteroid slice with locked top-down camera and simple thrust/impact controls) — or exempt if kept as a 3D physics lab. |

---

## 7. Verification, Automated Checks & Rollout

### 7.1 Manual & Playwright E2E Verification Checklist

Before marking any game compliant with `ux-standards.md`, verify across four viewports and interaction modes:

1. **Desktop (`1280×800`) & Split-Screen (`700×720`):**
   - Welcome Overlay renders cleanly, `Enter`/`Space` launches play, and `<cognotik-game-bar>` collapsed pill (`112×38px`) never overlaps any button or HUD metric.
   - `Escape` closes modals and pauses active gameplay; `?` opens the Help/Shortcuts modal; `Ctrl/Cmd+R` still reloads the browser.
2. **Mobile Portrait (`390×844`) & Landscape (`844×390`):**
   - No `user-scalable=no` or `maximum-scale=1`; `viewport-fit=cover` present; zero horizontal overflow (`scrollWidth <= innerWidth`).
   - All buttons meet `≥ 44×44` CSS px; playfield occupies `≥ 65%` height in portrait; on-screen touch controls work smoothly without triggering pull-to-refresh or text selection.
3. **Classic Mode Round-Trip:**
   - Toggling **Classic Mode** on the Welcome Screen or in Settings updates the URL with `?classic=1`, displays the `CLASSIC` HUD pill, switches the board/rules to the Tier A/B/C specification, and persists across page reload.
   - High scores recorded in Classic Mode do not overwrite Signature Mode high scores.
4. **Accessibility & Resilience:**
   - Tab navigation reaches every welcome/HUD/modal control with visible `:focus-visible` outlines.
   - Switching tabs (`visibilitychange`) auto-pauses timed/real-time games; `prefers-reduced-motion: reduce` disables screen shake and non-essential motion.

### 7.2 Proposed Extensions to `scripts/check-game-standards.ts`

To enforce these UX standards automatically alongside the existing 10 site-integration rules, extend `scripts/check-game-standards.ts` with static UX checks:

| New Rule ID           | Static Check                                                                                                                 | Severity                            |
| :-------------------- | :--------------------------------------------------------------------------------------------------------------------------- | :---------------------------------- |
| `viewport-accessible` | `<meta name="viewport">` exists, includes `viewport-fit=cover`, and does **not** set `user-scalable=no` or `maximum-scale=1` | Error                               |
| `safe-area-insets`    | CSS references `env(safe-area-inset-` for notched/PWA edge clearance                                                         | Warning → Error                     |
| `touch-action`        | Interactive canvas/playfield CSS sets `touch-action`                                                                         | Warning → Error                     |
| `escape-handler`      | JS handles `Escape` key for modal dismiss / pause                                                                            | Warning → Error                     |
| `reduced-motion`      | CSS or JS checks `prefers-reduced-motion`                                                                                    | Warning → Error                     |
| `focus-visible`       | CSS styles `:focus-visible`                                                                                                  | Warning → Error                     |
| `classic-mode`        | Game parses `classic` URL parameter (`?classic=1`) and exposes Classic Mode UI                                               | Warning → Error (per rollout phase) |

### 7.3 Recommended Rollout Phases

- **Phase 1 — Quick Wins & Mobile Fixes (All 20 Games):**
  - Remove `user-scalable=no` / `maximum-scale=1` (`mineminer`, `arithmatic-dynamics`, `squirrely`, `tomb-crawler`) and add missing viewport meta (`vocal_parkour`); standardize `viewport-fit=cover`, `safe-area-inset-*`, and `touch-action: none` on canvases.
  - Add `Escape` pause/dismiss, `?` shortcut modal, `:focus-visible`, and `prefers-reduced-motion` everywhere missing.
- **Phase 2 — Canonical Welcome Screen, Menu Placement & Difficulty Tiers:**
  - Add the canonical Welcome Overlay to the 7 games that currently drop straight into the canvas (`mineminer`, `3d-checkers`, `bridges`, `marching-orders`, `arithmatic-dynamics`, `angry-cannons`, `labrek-space-mining`).
  - Align Top-Right utility cluster ordering, Settings 3-group layout, and `(mode, difficulty)` high-score buckets.
- **Phase 3 — Classic Mode Rollout:**
  - Implement Tier A structural Classic Modes first (`mineminer`, `3d-checkers`, `troggle`, `0x800`, `wordsearch`, `number-crush`, `tomb-crawler`, `bridges`, `tic-tac-mole`), followed by Tier B arcade Classic Modes (`chromatic-tetris`, `chromatic-breakout`, `chromatic-dash`, `angry-cannons`, `squirrely`, `marching-orders`, `arcade-of-life`, `stereo-arcade`) and Tier C baseline modes (`vocal_parkour`, `arithmatic-dynamics`, `labrek-space-mining`).
