# Chromatic Fishes

A real-time 3D resurrection of _El-Fish_ (1993) combining parametric anatomical 3D fish geometry, GPU WebGL2 anisotropic Turing reaction-diffusion pattern baking, physically-based optical shaders (thin-film guanine iridescence, backlit subsurface scattering, dynamic world-space caustics), and a biorealistic 6-chromosome / 30-locus diploid genetics and selective breeding engine.

## Quick Start

```bash
./setup   # install dev dependencies (or use workspace symlink)
./serve   # start local dev server at http://localhost:8080
./test    # run unit tests (genetics, pedigree, .roe codec, difficulty)
./check   # run formatting, ESLint, ThemeCAD, Tartlet, tests, and standalone build
```

## Scripts

| Command               | Description                                                      |
| :-------------------- | :--------------------------------------------------------------- |
| `npm run serve`       | Serve locally on port 8080                                       |
| `npm test`            | Run Node.js native unit test suite                               |
| `npm run test:e2e`    | Run Playwright headless WebGL E2E suite                          |
| `npm run solve:theme` | Validate ThemeCAD OKLab 11-palette constraint spec               |
| `npm run solve:paths` | Recompile `theme-paths.js` perceptual interpolation edges        |
| `npm run check:audio` | Validate `audio/soundtrack.tartlet` syntax & 8-cycle sanity      |
| `npm run build`       | Build static bundle into `dist/` (`STANDALONE=1` strips hub bar) |

## Architecture

- `src/genetics/` — Pure ES modules for 6-chromosome loci, diploid genomes, crossing-over meiosis, phenotype evaluation, Wright's pedigree inbreeding solver ($F$), and `.roe` serialization.
- `src/render/` — Parametric 3D fish `BufferGeometry` builder, WebGL2 ping-pong Turing pattern & scale-normal baker, custom GLSL optical fish shader, procedural L-system fractal flora, and 3D aquarium scene.
- `src/sim/` — 3D boid schooling AI and progressive Ichthyology Commissions.
- `src/ui/` — Glassmorphic Macro Fish Inspector (Traits / Karyotype / Pedigree SVG) and Hatchery, Wild Pond, Flora & `.roe`, and Commissions drawers.
- `audio/` & `src/audio/` — Adaptive Tartlet aquatic ambient soundtrack and procedural Web Audio SFX.
