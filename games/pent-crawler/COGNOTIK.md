# Pent-Crawler

**Explore an infinite, multi-sheeted pentagonal dungeon where every room is addressed by exact $\mathbb{Q}(\sqrt{5})$ coordinates, enemies never scale or respawn, and overlapping Origin Shrines hide relics directly atop Home.**

## What is this?

Pent-Crawler is a 3D Three.js action dungeon crawler built on the mathematics of [Pentagonal Lattice Geometry](../../../Math/experiments/pentagon/README.md). Regular pentagons cannot tile the flat plane without overlap; reflecting them edge-to-edge lifts the world onto an infinite $\mathbb{Z}_2$ branched covering space alternating between **Day** (upright, $\sigma = 0$) and **Night** (inverted, $\sigma = 1$) pentagons.

- **Exact 4D Coordinates:** Every pentagon is permanently identified by exact integer coordinates $(X_a, X_b, Y_c, Y_d, \sigma)$ in $\mathbb{Q}(\sqrt{5}, S)$ — zero floating-point tearing at any depth.
- **Strictly Non-Adaptive Leveling:** Each pentagon's difficulty level is fixed forever by its exact minimum walk distance $d$ from Home.
- **Permanent World State:** Fallen enemies never respawn and drop their equipped gear on the floor; opened shrine chests stay opened.
- **Origin Shrines:** Any pentagon that overlaps and occludes more than 50% of the Origin pentagon becomes an Origin Shrine (first appearing at Depth 3, then deeper at Depths 9 and 10) with a healing aura, a shimmering Ghost-of-Home floor projection, and a one-time relic chest.

## Controls

- `WASD` / Arrow Keys: Smooth Cartesian movement
- `Mouse`: Aim
- `Left Click` / `J`: Melee Cleave (restores Mana on hit)
- `Right Click` / `K` / `1`: Arcane Bolt (ranged spell)
- `Q` / `Space` / `2`: Pent-Nova (5-pointed AoE shockwave)
- `Shift`: Dash
- `E`: Equip dropped gear / Open Origin Shrine chest
- `M`: Toggle Multi-Sheet Pentagon Atlas
- `H`: Recall to Home Sanctuary
