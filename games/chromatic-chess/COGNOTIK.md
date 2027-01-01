# Chromatic Chess

## What is this?

**Chromatic Chess** is a colorful, customizable chess and chess-variant sandbox you can play right in your browser (offline-capable PWA) or in the terminal. You can play standard 8×8 **Classic Mode** chess or explore expanded rectangular boards up to 16×16 stocked with exotic fairy pieces, all powered by a fast Rust+WebAssembly engine.

Switch effortlessly between two synchronized board views at any point during a match:

- **2D View (Usable):** High-contrast orthographic board with crisp chromatic piece medallions, drag-and-drop moves, optional legal-threat heatmap, and clear coordinate labels.
- **3D View (Prettier):** Procedural sculpted Three.js chessmen with glowing OKLab accents, beveled tiles, orbit camera controls, and one-click camera angle presets.

## Why it's interesting

Chess is timeless, yet changing board dimensions or introducing a single exotic piece dramatically transforms opening theory, tactics, and endgame geometry. Chromatic Chess turns that curiosity into an interactive playground:

- **Seven Exotic Pieces:** Meet the **Amazon (`Z`)** (Queen + Knight), **Chancellor (`C`)** (Rook + Knight), **Archbishop (`A`)** (Bishop + Knight), **Archer (`H`)** (diagonal slider with ranged 3-square Rifle Shots that capture without moving!), **Empress (`E`)** (Rook + short diagonal + orthogonal cannon-hop capture), **Marshal (`M`)** (range-3 Queen + Knight), and **Jester (`J`)** (Void-Mimic that glides into any empty square reachable by a friendly piece type).
- **Custom Symmetric Layouts & Randomizers:** Play curated presets (**Classic 8×8**, **Mini Blitz 6×6**, **Capablanca 10×8**, **Grand Chromatic 10×10**, **Exotic Citadel 12×10**, **Amazon Duel**, **Chess960**, **Chromatic Random**) or enter your own symmetric officer layout at any size from 5×5 to 16×16.
- **Tunable AI Personalities:** Choose between **Grandmaster**, **Berserker**, **Iron Fortress**, **Chromatic Sniper**, and **Chaos Trickster**, or open the **Genome Tuner** to customize evaluation weights and import evolved champions from the native CLI research lab.
- **11-Level Difficulty Calibration:** Scales smoothly from **Grade 3** up through **Grade 10 (Normal)**, **Hard**, **Very Hard**, and **Insane** independently of AI personality.
- **Perceptual Color & Adaptive Synth Audio:** 11 ThemeCAD OKLab palettes paired with a crystalline Tartlet procedural soundtrack and tactile Web Audio move/capture/check effects.

## Who might enjoy this

- **Casual & club chess players** who want a vibrant, distraction-free 2D/3D board with Classic Mode and 11 approachable difficulty tiers.
- **Fairy chess & variant enthusiasts** eager to test Capablanca, Grand Chess, Amazon duels, ranged Archers, and custom symmetric layouts without setting up physical boards.
- **Strategy tinkerers & AI researchers** curious about how personality weights shape playing style or how board geometry affects balance, drama, and decisiveness.

## Controls & Shortcuts

| Action | Control |
| :--- | :--- |
| Move Piece | Click-to-select + click destination, or drag-and-drop (2D) |
| Toggle 2D / 3D | `V` or **2D / 3D View** button |
| Classic Mode | **Classic** button (jumps directly to standard 8×8 FIDE rules) |
| Flip Board | `F` or **Flip** button |
| Undo Move | `Z` or **Undo** button |
| Request AI Hint | `H` or **Hint** button |
| Variant Studio | `N` or Variant button |
| Mute / Unmute | `M` or **Sound** button |
| Help & Piece Reference | `?` or **?** button |

## Feedback & Ideas

Have an idea for a new exotic piece, board preset, or AI personality? Open an issue or share your suggestions on GitHub at [https://github.com/SimiaCryptus/cognotik-sites](https://github.com/SimiaCryptus/cognotik-sites).
