# Gravitic Portals

**What happens to gravity when a floor portal connects to a ceiling portal without breaking conservation of energy?**

## What is this?

Gravitic Portals is an interactive 3D physics sandbox where you experiment with pairs of circular portals embedded in a uniform gravitational field. Instead of letting falling particles gain free energy in an infinite loop, every portal pair generates a real-time **Correcting Field (CF)** that keeps the gravitational potential consistent across the seam.

You can orbit freely around the 3D scene, watch hundreds of particles stream through portals and surf near their rims, and inspect the live field with 3D arrow grids, color-mapped slice planes, and rim streamlines. Every portal in the scene can be moved, tilted, or resized in real time while the field and particle trajectories respond immediately.

A live telemetry readout at the bottom of the controls tracks frame rate, particle count, portal crossings, effective gravity (`|g_eff|`) at the pair midpoint, the potential difference (`ΔΦ`), and maximum energy drift (`max ΔE`) across sampled particles — letting you verify conservation of energy with your own eyes.

## The idea in brief

In most portal games, placing one portal on the floor and another on the ceiling creates a perpetual-motion machine: an object falls forever and gains speed on every pass. Gravitic Portals solves that paradox by treating gravity as a single-valued scalar potential rather than an unconstrained force vector.

Declaring that two portal disks must share the same gravitational potential turns the problem into a classic boundary-value problem identical to two conducting disks in electrostatics. Because the total field is the gradient of a single-valued potential, the resulting Correcting Field automatically cancels gravity between opposing portals, concentrates sharp gradients around each portal's rim, and guarantees that no closed loop through any number of portals can ever create net energy.

## Why it's interesting

- **Zero-gravity pockets emerge naturally.**
  Place a floor portal directly beneath a ceiling portal and the counter-field between them nearly cancels background gravity, creating a suspended zero-g column where particles hover, drift, and oscillate instead of accelerating forever.

- **Sharp rim forces and asymmetric lenses.**
  Near a portal's edge, the correcting field spikes sharply, bending trajectories around the rim. Giving paired portals unequal radii or tilting them at 45 degrees produces lopsided fields, curved streams, and surprising deflections.

- **Inspect the invisible physics live.**
  Toggle the 3D arrow grid, sweep a cross-section slice plane through effective gravity (`geff`), the correcting field (`ecf`), or scalar potential (`phi`), and switch between the fast tabulated `runtime` solver and the high-resolution `reference` solver to compare them directly.

- **Toggle individual physical terms.**
  Turn the tabulated `Physical CF` or the `Gap (0-g)` term on and off independently to see how each contribution shapes the surrounding vector field and particle motion.

- **Five built-in presets to explore:**
  - `floor-ceiling` — the classic vertical pair creating a suspended zero-gravity column between floor and ceiling.
  - `wall-wall` — opposing vertical portals on parallel walls with lateral particle trajectories.
  - `tilt-45` — a floor portal paired with a 45-degree angled portal that redirects falling streams sideways.
  - `unequal-radii` — a wide floor portal linked to a smaller ceiling portal, producing asymmetric rim lensing.
  - `rain` — a wide shower of up to 1,500 particles falling over a vertical pair so you can watch the full flow field at once.

## Who might enjoy this

- Curious players who have always wondered what real physics would do to a floor-and-ceiling portal loop.
- Fans of interactive physics sandboxes, vector-field visualizers, and spatial experimentation.
- Puzzle-minded explorers who enjoy tweaking live simulation parameters and watching emergent trajectories unfold in 3D.
- Anyone fascinated by electrostatics, potential theory, or seeing textbook equations come alive as an interactive toy.

## Playing a game

### Camera controls
- **Left-drag** anywhere on the 3D viewport to orbit around the portals.
- **Scroll wheel / pinch** to zoom in on a portal rim or pull back to inspect the far field.
- **Right-drag** (or two-finger drag) to pan the camera target.

### Sandbox controls
- **Scene & Field terms** — pick a preset, switch between `runtime` and `reference` field solvers, and toggle `Physical CF` or `Gap (0-g)`.
- **Visualization** — toggle the arrow grid, slice plane, slice metric (`geff`, `ecf`, `phi`), slice `z` offset, and rim streamlines.
- **Portal** — select any portal to move its 3D center, adjust yaw and pitch, or resize its radius in real time.
- **Particles** — switch emitter modes (`fountain`, `rain`, `jet`, `shell`), tune spawn rate, lifetime, and spread, or trigger **Burst ×100**, **Clear**, and **Pause / Run**.
- **Themes** — switch color palettes at any time from the HUD or the top game bar.

Every scene preset, field option, visualization setting, and emitter mode is synced to the page URL, so you can bookmark or share any exact experiment with a link. Gravitic Portals runs directly in your browser with no installs required.
