# Chromatic Chess

Colorful customizable 2D & 3D chess powered by a zero-dependency Rust engine (`engine/`) compiling to both a **native multi-threaded CLI/TUI & variant research lab** and a **static-site PWA WebAssembly worker**.

## Quick Start (Web PWA)

```bash
npm run solve:theme
npm run check:audio
npm run serve
```

## Quick Start (Rust CLI & Research Lab)

```bash
cd engine
cargo test --workspace
cargo build --release -p chromatic-cli

# Interactive truecolor terminal play
./target/release/chromatic-cli play --variant capablanca --personality berserker

# Watch AI vs AI in the terminal
./target/release/chromatic-cli watch --variant exotic-citadel --white berserker --black fortress

# Evaluate variant balance, decisiveness, drama & skill gradient
./target/release/chromatic-cli analyze --variants classic,mini-blitz,capablanca,exotic-citadel --games 20 --threads 4

# Genetically evolve AI personality genomes (exportable to the browser PWA)
./target/release/chromatic-cli evolve --variant capablanca --population 16 --generations 8 --style aggressive --out champion.json
```

## Rebuild WASM

```bash
cd engine
cargo build -p chromatic-wasm --target wasm32-unknown-unknown --release
cp target/wasm32-unknown-unknown/release/chromatic_wasm.wasm ../wasm/chromatic_wasm.wasm
```

## Verification

```bash
./check
```
