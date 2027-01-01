# Chromatic Earth

A modern browser reboot of *SimEarth* built with a zero-dependency Rust + WebAssembly coupled 3-layer Cellular Automaton engine, Three.js 3D Globe + Canvas 2D Map renderers, ThemeCAD OKLab palettes, and Tartlet procedural audio.

## Quickstart

```bash
# Run all checks (Rust tests, ThemeCAD, Tartlet, Node WASM bridge tests)
./check

# Rebuild the WebAssembly simulation core
npm run build:wasm

# Run the native headless verification CLI (Daisyworld, Anthropocene, Living Earth)
cargo run --manifest-path engine/Cargo.toml -p earth-cli --release --offline

# Serve locally
npm run serve
```

## Architecture

- `engine/earth-core/`: Spherical-metric SoA CA grid implementing Layer 1 (Geosphere/Hydrology), Layer 2 (Climate/Biomes), and Layer 3 (Data-Driven Biosphere + Antagonistic Civilization).
- `engine/earth-wasm/`: Zero-dep `extern "C"` WASM bridge exporting packed RGBA & auxiliary textures directly from linear memory.
- `engine/earth-cli/`: Native headless benchmark and ecological invariant verifier.
- `src/`: Vanilla ESM static-site PWA frontend (Web Worker, Three.js 3D Globe, Canvas 2D Map, Observatory charts, ThemeCAD + Tartlet + 11-level difficulty sync).
