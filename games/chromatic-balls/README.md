# Chromatic Balls

A zero-build, zero-runtime-dependency HTML5 Canvas 2D tabletop physics game uniting **Golf, Pool, Billiards, Bowling, Shuffleboard, and Pinball**, built in the Cognotik Chromatic series with ThemeCAD OKLab palettes and Tartlet procedural audio.

## Quick Start

```bash
./serve        # Serve locally on http://localhost:8080
./test         # Run Node native unit tests
./check        # Format, lint, ThemeCAD, Tartlet audio, unit tests + standalone build
npm run test:e2e
```

## Scripts

| Script                | Description                                                     |
| :-------------------- | :-------------------------------------------------------------- |
| `npm run serve`       | Start local static server (`http-server`)                       |
| `npm run test`        | Run deterministic physics & gameplay unit tests (`node --test`) |
| `npm run test:e2e`    | Run Playwright end-to-end tests                                 |
| `npm run solve:theme` | Validate ThemeCAD OKLab palette constraints                     |
| `npm run check:audio` | Validate `audio/soundtrack.tartlet`                             |
| `npm run build`       | Build static `dist/` bundle                                     |
| `./check`             | Full local verification suite                                   |

## Architecture

- `src/engine/` — Pure DOM-free 120Hz sub-stepped 2D physics (`physics.js`, `collisions.js`, `flippers.js`, `pins.js`, `terrain.js`, `loop.js`)
- `src/game/` — Entities, 10 Grand Circuit tables + Endless Tour, Shuffleboard/Par scoring, and `GameState`
- `src/render/` — Canvas 2D tabletop renderer, slingshot/ghost-ball aim overlay, and visual effects
- `src/color/` — ThemeCAD OKLab `ChromaticGraph` and site-wide theme sync
- `src/audio/` — `<tartlet-player>` adaptive soundtrack manager and 6-sport procedural `SfxEngine`
