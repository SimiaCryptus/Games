# Cognotik Games — Developer Experience, Tooling & Self-Publishing Standards

> **Status:** Living Standard & Implementation Specification  
> **Scope:** All 21 standalone game repositories under `games/*` (including sister-subdomain titles `aol` / `Arcade_of_Life` and `vocal_parkour` / `SonicParkour`) plus catalog-level validation scripts in the parent `Games` repository.  
> **Complements:** [`docs/game-standards.md`](docs/game-standards.md) (site-shell integration, metadata, theming, audio sync, URL settings), [`ux-standards.md`](ux-standards.md) (player UX, mobile compatibility, Classic Mode), [`docs/theme-standardization-strategy.md`](docs/theme-standardization-strategy.md), [`docs/e2e-demo-standard.md`](docs/e2e-demo-standard.md), and [`multiplayer.md`](multiplayer.md).

---

## 1. Purpose, Novice-First Philosophy & Baseline Audit

Every game in the Cognotik Games catalog is a standalone Git repository (linked into this parent hub as a Git submodule). While the catalog now enforces strong player-facing integration standards (`npm run standards:check`), **the contributor and novice-developer experience varies dramatically across the 21 repositories**.

### Core Design Goal

A **novice developer** — someone who has just installed Git and Node.js and may never have configured a bundler, linter, or CI pipeline — should be able to:

1. **Fork** any game repository on GitHub in one click.
2. **Clone** it locally and run **one setup command** (`./setup`) and **one run command** (`./serve`) to play and edit locally in under two minutes.
3. **Experiment safely** with clear project structure, readable configs, helpful lint/format feedback, and fast tests (`./test`, `./check`).
4. **Self-publish their fork** automatically to `https://<their-username>.github.io/<repo>/` via GitHub Pages on push — turning every fork into a playable, shareable remix.
5. **Contribute back** (optionally) via a Pull Request with automated GitHub Actions validation giving immediate, friendly feedback.

### Baseline DX Audit Across All 21 Games

An automated audit of all 21 directories under `games/` (`0x800` through `xmas-cookies`) established the following baseline:

| Game                      | Build Archetype                              | `package.json` Scripts                                                             | Unit Tests / E2E                        | Lint / Format / Coverage                             | `.github/workflows` | `entry.readme` | `LICENSE` / `CONTRIBUTING` | Root Scratch Clutter                                                                                         |
| :------------------------ | :------------------------------------------- | :--------------------------------------------------------------------------------- | :-------------------------------------- | :--------------------------------------------------- | :------------------ | :------------- | :------------------------- | :----------------------------------------------------------------------------------------------------------- |
| **`0x800`**               | Static ESM                                   | `start`, `test`, `themes`, `solve:theme`                                           | `node test/run.js` / E2E                | None / None / None                                   | None                | `README.md`    | No / No                    | `0x800.notes.md`, `notes.md`, `notes copy.md`, `idea.md`, `docops.status.json`                               |
| **`3d-checkers`**         | Static ESM                                   | `start`, `test`, `themes`, `solve:theme`                                           | `node --test` / E2E                     | None / None / None                                   | None                | `README.md`    | No / No                    | `3d-checkers.notes.md`, `notes.md`, `notes copy.md`, `idea.md`, `docops.status.json`, stray `pnpm-lock.yaml` |
| **`angry-cannons`**       | Static ESM                                   | `start`, `test`, `solve:theme`, `solve:paths`, `check:audio`, `levels:check`       | `node --test` / E2E                     | None / None / None                                   | None                | `README.md`    | No / No                    | `idea.md`, `notes.md`, `plan.md`                                                                             |
| **`aol`**                 | Static + Asset Scripts                       | 30+ scripts (`serve`, `test:*`, `lint`, `format`, `validate`, `build:play`)        | Node scripts / E2E                      | ESLint + Stylelint + HTMLHint + MD / Prettier / None | None                | `INTRO.md`     | **Yes** / No               | `aol.notes.md`, `notes.md`, `notes copy.md`                                                                  |
| **`arithmatic-dynamics`** | Static ESM                                   | `test`, `lint`, `format`, `typecheck`, `check`, `solve:theme` (no `serve`/`start`) | `node --test` / E2E                     | **ESLint v9** / **Prettier** / None                  | None                | `README.md`    | No / No                    | `arithmatic-dynamics.notes.md`, `idea.md`, `notes.md`, `notes copy.md`, `plan.md`                            |
| **`bridges`**             | Static ESM                                   | `serve`, `test`, `themes`, `solve:theme`                                           | Node / E2E                              | None / None / None                                   | None                | `README.md`    | No / No                    | `bridges.notes.md`, `idea.md`, `notes.md`                                                                    |
| **`chromatic-breakout`**  | Static ESM                                   | `test` (Playwright), `solve:theme`, `solve:paths`, `check:audio` (no `serve`)      | Playwright only / E2E                   | None / None / None                                   | None                | `README.md`    | No / No                    | `idea.md`, `notes.md`, `plan.md`                                                                             |
| **`chromatic-dash`**      | Static ESM                                   | `test` (Playwright), `solve:theme`, `solve:paths`, `check:audio` (no `serve`)      | Playwright only / E2E                   | None / None / None                                   | None                | `README.md`    | No / No                    | `notes.md`                                                                                                   |
| **`chromatic-tetris`**    | Static ESM                                   | `test` (Playwright), `solve:theme`, `solve:paths`, `check:audio` (no `serve`)      | Playwright only / E2E                   | None / None / None                                   | None                | `README.md`    | No / No                    | `notes.md`                                                                                                   |
| **`labrek-space-mining`** | Static ESM                                   | `test`, `solve:theme` (no `serve`)                                                 | Node / E2E                              | None / None / None                                   | None                | `README.md`    | No / No                    | `idea.md`, `notes.md`                                                                                        |
| **`marching-orders`**     | Static ESM                                   | `start`, `levels`, `levels:check`, `solve:theme`                                   | **None** / E2E                          | None / None / None                                   | None                | `README.md`    | No / No                    | `marching-orders.notes.md`, `notes.md`, `notes copy.md`, `docops.status.json`                                |
| **`mineminer`**           | Static ESM                                   | `dev`, `test`, `solve:theme`, `check:audio`                                        | Node / E2E                              | None / None / None                                   | None                | `README.md`    | No / No                    | `notes.md`, `notes copy.md`, `docops.status.json`                                                            |
| **`number-crush`**        | Vite + ESM                                   | `dev`, `build`, `preview`, `test`, `lint`, `format`, `typecheck`, `check`          | **Vitest** / E2E                        | Config deps present (missing config files) / None    | None                | `README.md`    | No / No                    | `idea.md`, `notes.md`, `number-crush.notes.md`, `plan.md`, `pnpm-lock.yaml`                                  |
| **`squirrely`**           | Static ESM                                   | `start`, `test`, `solve:theme`, `check:audio`, `headless`                          | Node / E2E                              | None / None / None                                   | None                | `README.md`    | No / No                    | `squirrely.notes.md`, `notes.md`, `notes copy.md`                                                            |
| **`stereo-arcade`**       | Static ESM                                   | `solve:theme` only (no `serve`, no `test`)                                         | **None** / E2E                          | None / None / None                                   | None                | `README.md`    | No / No                    | `idea.md`, `notes.md`, `notes copy.md`, `stereo-tac-toe.notes.md`                                            |
| **`tic-tac-mole`**        | Static ESM                                   | `test` (Playwright), `solve:theme`, `solve:paths`, `check:audio` (no `serve`)      | Playwright only / E2E                   | None / None / None                                   | None                | `README.md`    | No / No                    | `idea.md`, `notes.md`                                                                                        |
| **`tomb-crawler`**        | Static ESM                                   | `solve:theme` only (no `serve`, no `test`)                                         | **None** / E2E                          | None / None / None                                   | None                | `README.md`    | No / No                    | `idea.md`, `notes.md`, `notes copy.md`                                                                       |
| **`troggle`**             | Static ESM                                   | `test`, `solve:theme` (no `serve`)                                                 | Node / E2E                              | None / None / None                                   | None                | `README.md`    | No / No                    | `troggle.notes.md`, `idea.md`, `notes.md`, `notes copy.md`, `docops.status.json`                             |
| **`vocal_parkour`**       | Subdir Monorepo (`web/` Vite+TS + `native/`) | **No root `package.json`** (`web/package.json` has `dev`/`build`/`test`/`check`)   | Vitest in `web/` / Playwright in `web/` | ESLint + Prettier in `web/` / None                   | None                | `INTRO.md`     | **Yes** / No               | `notes.md`                                                                                                   |
| **`wordsearch`**          | Static ESM                                   | `serve`, `test` (Mocha), `check:audio`, `solve:theme`                              | Mocha / E2E                             | None / None / None                                   | None                | `README.md`    | No / No                    | `dir.txt`, `idea.md`, `notes.md`, `notes copy.md`, `wordsearch.notes.md`                                     |
| **`xmas-cookies`**        | Static ESM                                   | `start`, `test`, `solve:theme`                                                     | `node --test` / E2E                     | None / None / None                                   | None                | `README.md`    | No / No                    | `idea.md`, `plan.md`                                                                                         |

#### Key Baseline Findings

- **0 / 21** games have standardized root lifecycle scripts (`./setup`, `./serve`, `./build`, `./test`, `./check`). Even `package.json` scripts diverge wildly (`start` vs `serve` vs `dev` vs none; 8 games have no dev server script at all; 4 games have no unit test script).
- **0 / 21** games have `.github/workflows/` CI validation or GitHub Pages self-hosting workflows.
- **0 / 21** games track or enforce test coverage.
- **18 / 21** games lack ESLint and Prettier configuration files (exemplars: `arithmatic-dynamics` for ESLint v9 flat config + Prettier; `aol` for multi-language lint; `number-crush` and `vocal_parkour/web` for Vite + Vitest).
- **19 / 21** games use `README.md` for player-facing Cognotik catalog copy, leaving GitHub visitors with zero setup, build, or contribution instructions.
- **19 / 21** games lack a `LICENSE` file; **21 / 21** lack `CONTRIBUTING.md`, `.editorconfig`, and `.nvmrc`.
- **21 / 21** games contain leftover scratchpad or agent-working files in the project root (`notes.md`, `notes copy.md`, `*.notes.md`, `idea.md`, `plan.md`, `dir.txt`, `docops.status.json`).
- **20 / 21** games already use relative paths for their own assets (great for GitHub Pages!), with the only root-absolute references being catalog-injected `/js/game-bar.js`, `/app.webmanifest`, and optional `/js/multiplayer.js` (plus `xmas-cookies` having a duplicate `/js/game-bar.js` tag).

---

## 2. Standardized Project-Root Lifecycle Scripts

Novice developers should never have to hunt through `package.json` or guess whether a project uses `npm start`, `npm run dev`, `pnpm dev`, `vitest`, `mocha`, or `node --test`. Inspired by GitHub's _Scripts to Rule Them All_, **every game repository must expose a uniform set of executable scripts directly in the project root**, backed by identically named `package.json` scripts.

### 2.1 Canonical Root Scripts

Every game repository **must** include these five executable POSIX shell scripts (`chmod +x`, `#!/usr/bin/env bash`, `set -euo pipefail`) in the project root:

| Root Script   | `package.json` Equivalent     | Required?    | Purpose & Behavior                                                                                                                                                                                                                                                                                                            |
| :------------ | :---------------------------- | :----------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`./setup`** | `npm run setup`               | **Required** | Idempotent first-time & update bootstrap. Checks Node.js (`>=20.11.0`), installs dependencies (`npm ci` if `package-lock.json` exists, else `npm install`, or skips cleanly if zero-dep), verifies vendored `.themecad`/`.tartlet` tools if present, and prints a friendly next-step message (`Run ./serve to play locally`). |
| **`./serve`** | `npm run serve` (alias `dev`) | **Required** | Launches a local development server (default port `8080`, honoring `PORT` env var) with caching disabled (`-c-1`) or Vite HMR, and prints the clickable `http://localhost:8080` URL.                                                                                                                                          |
| **`./build`** | `npm run build`               | **Required** | Produces a clean, self-contained, relative-path static deployment artifact in `dist/` ready for GitHub Pages and static hosting. Runs theme/audio generation (if applicable), bundles or copies runtime files, writes `dist/.nojekyll`, and when `STANDALONE=1` strips catalog-only `/js/game-bar.js` injections.             |
| **`./test`**  | `npm run test`                | **Required** | Runs the fast unit/logic test suite. Supports `--coverage` (forwards to `npm run test:coverage`) and `--watch` (where supported). Must exit `0` on pass, non-zero on failure, and run in **< 10 seconds** without requiring a browser.                                                                                        |
| **`./check`** | `npm run check`               | **Required** | Single-command pre-PR quality gate. Runs `lint`, `format:check`, `typecheck` (if configured), `solve:theme` / `check:audio` / `levels:check` (if present), `test:coverage`, and `./build` smoke verification. This is the exact command CI runs.                                                                              |

#### Optional Extended Root Scripts (When Applicable)

| Root Script      | `package.json` Equivalent | When to Include                                                                                                       |
| :--------------- | :------------------------ | :-------------------------------------------------------------------------------------------------------------------- |
| **`./test-e2e`** | `npm run test:e2e`        | Games with Playwright E2E smoke tests or `@cognotik/e2e-demo-kit` suites (`e2e/`). Accepts `--headed` and `--record`. |

> **Why both root scripts and `package.json` scripts?**
>
> - **Root scripts (`./setup`, `./serve`, `./build`, `./test`, `./check`)** give novices a single, unforgettable, language-agnostic interface that works identically across zero-build JS games, Vite/TS games, and subdirectory monorepos like `vocal_parkour` (where `package.json` lives in `web/`).
> - **`package.json` scripts** provide native parity for Windows PowerShell/CMD users (`npm run setup`, `npm run serve`, `npm run build`, `npm run test`, `npm run check`) and IDE task runners.

### 2.2 Canonical `package.json` Script Parity

Every game repository **must** have a root `package.json` (including `vocal_parkour`, whose root `package.json` delegates to `--prefix web`). Standardize script names across all 21 repos:

```json
{
  "name": "<game-id>",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "engines": {
    "node": ">=20.11.0"
  },
  "scripts": {
    "setup": "./setup",
    "serve": "npx --yes http-server . -p ${PORT:-8080} -c-1",
    "dev": "npm run serve",
    "build": "node scripts/build.mjs",
    "preview": "npx --yes http-server dist -p ${PORT:-8080} -c-1",
    "test": "node --test tests/**/*.test.js",
    "test:coverage": "node --test --experimental-test-coverage --test-coverage-lines=60 tests/**/*.test.js",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "typecheck": "tsc --noEmit",
    "solve:theme": "node .themecad/themecad.mjs solve theme.themecad.js --strict --json",
    "check:audio": "node .tartlet/tartlet.mjs check audio/soundtrack.tartlet --json && node .tartlet/tartlet.mjs sanity audio/soundtrack.tartlet --cycles 8",
    "check": "./check"
  }
}
```

_(Omit `typecheck`, `solve:theme`, or `check:audio` only when the game does not use TypeScript/JSDoc checking, ThemeCAD, or Tartlet. For Vite games like `number-crush`, `serve`/`dev` run `vite`, `build` runs `vite build`, `preview` runs `vite preview`, and `test` runs `vitest run`.)_

### 2.3 Cross-Platform & Novice Ergonomics Rules

1. **Line Endings (`.gitattributes`):** Every repo must include a `.gitattributes` file enforcing `LF` on shell scripts so Windows contributors using Git Bash or WSL never hit `bad interpreter: /usr/bin/env: 'bash\r'`:

   ```gitattributes
   * text=auto eol=lf
   setup text eol=lf
   serve text eol=lf
   build text eol=lf
   test text eol=lf
   check text eol=lf
   *.sh text eol=lf
   ```

2. **Actionable Error Messages:** If `node` is missing or older than `20.11.0`, `./setup` must print a friendly message with the exact version needed and a link to `https://nodejs.org/` rather than a cryptic syntax error.
3. **Zero Surprise Globals:** Never require globally installed tools (`http-server`, `eslint`, `prettier`, `vite`, `pnpm`). All tooling runs via local `devDependencies` (installed by `./setup`) or built-in Node.js APIs.
4. **Standardize on `npm`:** Standalone game repos must use `npm` + `package-lock.json` (not `pnpm-lock.yaml` or `yarn.lock`). Node.js ships with `npm` out of the box, removing an entire install step for novices.

### 2.4 Reference Root Script Templates

#### `./setup`

```bash
#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js (>=20.11.0) is required. Install it from https://nodejs.org/" >&2
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Error: Node.js 20+ is required (found $(node -v)). Install LTS from https://nodejs.org/" >&2
  exit 1
fi

if [ -f package-lock.json ]; then
  npm ci
elif [ -f package.json ]; then
  npm install
fi

echo ""
echo "Setup complete! Next steps:"
echo "  ./serve   — play and experiment locally at http://localhost:8080"
echo "  ./test    — run unit tests"
echo "  ./check   — run full lint, format, test, and build checks"
```

#### `./test`

```bash
#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [[ " $* " == *" --coverage "* ]]; then
  npm run test:coverage
else
  npm test -- "$@"
fi
```

#### `./check`

```bash
#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "==> Checking formatting..."
npm run format:check

echo "==> Linting..."
npm run lint

if node -e "const p=require('./package.json'); process.exit(p.scripts?.typecheck ? 0 : 1)"; then
  echo "==> Typechecking..."
  npm run typecheck
fi

if node -e "const p=require('./package.json'); process.exit(p.scripts?.['solve:theme'] ? 0 : 1)"; then
  echo "==> Validating ThemeCAD palette..."
  npm run solve:theme >/dev/null
fi

if node -e "const p=require('./package.json'); process.exit(p.scripts?.['check:audio'] ? 0 : 1)"; then
  echo "==> Validating Tartlet soundtrack..."
  npm run check:audio >/dev/null
fi

echo "==> Running unit tests with coverage..."
./test --coverage

echo "==> Building standalone bundle..."
STANDALONE=1 ./build

echo ""
echo "All checks passed!"
```

---

## 3. Documentation Standards & The `README.md` → `COGNOTIK.md` Split

### 3.1 Decoupling GitHub Readers from Cognotik Arcade Players

Previously, `docs/game-standards.md` required each game's `README.md` to be a purely player-facing arcade introduction with zero technical or build instructions. While that works well inside the `games.cognotik.com` hub, **it leaves GitHub visitors, students, and forkers stranded** when they land on `github.com/Simiacryptus/<game>`.

**New Standard:** Split the two audiences into two dedicated, purpose-built files:

| File              | Audience                                                     | Rendered Where                                                                                                | Tone & Contents                                                                                                                                                                                                                            |
| :---------------- | :----------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`COGNOTIK.md`** | Everyday players browsing the arcade                         | `games.cognotik.com` hub cards, `<cognotik-game-bar>`, SEO companion pages (`scripts/generate-seo-pages.cjs`) | Warm, plain-spoken, zero jargon, zero assumed math/CS/game knowledge (the exact contract previously in `README.md` under `docs/game-standards.md` Standard 2). Referenced by `"readme": "COGNOTIK.md"` in `entry.json`.                    |
| **`README.md`**   | GitHub readers, novice developers, forkers, and contributors | `github.com/Simiacryptus/<game>` repository homepage (and every fork's homepage)                              | Clear, encouraging developer guide: live playable links, screenshot, 3-command Quick Start, "First 5-Minute Tweaks" customization ideas, project map, scripts table, GitHub Pages self-hosting instructions, contributing & license links. |

#### Catalog Migration Footprint (`entry.json` → `COGNOTIK.md`)

Because the parent catalog already resolves `entry.readme` dynamically (`aol` and `vocal_parkour` already use `"INTRO.md"`), migrating from `"README.md"` to `"COGNOTIK.md"` is exceptionally clean:

- **Zero code changes needed** in `scripts/manifest_schema.ts`, `scripts/build-manifest.ts`, `scripts/sync-entries.ts`, `scripts/generate-seo-pages.cjs`, `js/home-browse.js`, `js/arcade-gateway.js`, and `js/project-view.js` — all already read `entry.readme`.
- **Small targeted updates needed** in:
  1. Each game's `entry.json`: set `"readme": "COGNOTIK.md"` and rename the existing player-facing `README.md` (or `INTRO.md`) to `COGNOTIK.md`.
  2. `scripts/check-game-standards.ts`: update the default fallback from `'README.md'` to `'COGNOTIK.md'` in `readme-standard`, enforce `entry.readme === 'COGNOTIK.md'`, and add a new check verifying the developer-facing `README.md`.
  3. `scripts/manifest_editor.js`: update the new-entry template default from `readme: 'README.md'` to `readme: 'COGNOTIK.md'`.
  4. `docs/game-standards.md` and `.agents/skills/cognotik-game-standards/`: update Standard 2 references from `README.md` to `COGNOTIK.md`.

### 3.2 Canonical GitHub `README.md` Structure

Every game's `README.md` should be concise (**80–160 lines**), scannable, and welcoming to beginners. Required sections in order:

````markdown
# <Game Title>

[![CI](https://github.com/<owner>/<repo>/actions/workflows/ci.yml/badge.svg)](https://github.com/<owner>/<repo>/actions/workflows/ci.yml)
[![Play on GitHub Pages](https://img.shields.io/badge/Play-GitHub%20Pages-brightgreen)](https://<owner>.github.io/<repo>/)
[![Cognotik Games](https://img.shields.io/badge/Arcade-Cognotik%20Games-blue)](https://games.cognotik.com/games/<id>/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> **One-sentence hook describing what the game is and what makes it fun.**

![<Game Title> screenshot](relative-path-to-curated-screenshot.png)

## Play Online

- **Play this repo (GitHub Pages):** https://<owner>.github.io/<repo>/
- **Play in the arcade:** https://games.cognotik.com/games/<id>/
- **Player guide & game overview:** See [`COGNOTIK.md`](COGNOTIK.md).

## Quick Start (Local Development)

Requires **Node.js 20+** ([download here](https://nodejs.org/)).

```bash
git clone https://github.com/<owner>/<repo>.git
cd <repo>
./setup
./serve
```

Open **http://localhost:8080** in your browser.
_(On Windows PowerShell/CMD, run `npm run setup` and `npm run serve`.)_

## Fork & Make It Yours

This repo is designed to be forked, customized, and self-hosted for free on GitHub Pages:

1. Click **Fork** at the top right of this repository.
2. In your fork, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push any change to `main` — your live playable version will automatically deploy to `https://<your-username>.github.io/<repo>/`!

### Easy First Tweaks (5-Minute Experiments)

- **Change the colors:** Edit `theme.themecad.js` and run `npm run solve:theme`.
- **Tweak game balance / rules:** Adjust constants in `src/config.js` (e.g., board size, speed, difficulty presets).
- **Customize sound effects / music:** Edit `audio/soundtrack.tartlet` and validate with `npm run check:audio`. _(omit if no audio)_
- **Add a new mode or level:** See `src/engine/` and add a matching unit test in `tests/`.

## Project Map

```text
├── index.html          # Main entry page
├── src/
│   ├── engine/         # Pure game rules & state (unit-tested, no DOM)
│   ├── ui/             # Rendering, HUD, input handling
│   └── config.js       # Tunable game constants & defaults
├── tests/              # Fast unit tests (run with ./test)
├── e2e/                # Playwright browser tests & demo scripts
├── theme.themecad.js   # ThemeCAD color palette definitions
├── COGNOTIK.md         # Player-facing arcade description
├── setup / serve / build / test / check  # Standard lifecycle scripts
└── .github/workflows/  # CI validation & GitHub Pages auto-deploy
```

## Scripts

| Command   | Windows / npm   | What it does                                            |
| :-------- | :-------------- | :------------------------------------------------------ |
| `./setup` | `npm run setup` | Checks Node version and installs dev dependencies       |
| `./serve` | `npm run serve` | Starts local dev server at `http://localhost:8080`      |
| `./test`  | `npm test`      | Runs fast unit tests (`./test --coverage` for coverage) |
| `./build` | `npm run build` | Builds standalone static bundle in `dist/`              |
| `./check` | `npm run check` | Runs format, lint, theme/audio checks, tests, and build |

## Contributing & License

Ideas, bug reports, custom levels, and pull requests are all welcome! See [`CONTRIBUTING.md`](CONTRIBUTING.md) for a beginner-friendly walkthrough.

Licensed under the [MIT License](LICENSE).

````

### 3.3 Supporting Documentation & Repository Hygiene

1. **`CONTRIBUTING.md` (Required):** Short, friendly guide covering:
   - Fork → clone → `./setup` → create a branch (`git checkout -b my-tweak`) → `./serve` → `./check` → open a Pull Request.
   - Explanation that non-coders opening issues with gameplay ideas or bug reports are equally welcome.
   - How to keep `COGNOTIK.md` jargon-free when adding new features.
2. **`LICENSE` (Required):** Every standalone repository must include a root `LICENSE` file (default: MIT or Apache-2.0 matching the parent `Games` repo; currently 19/21 repos are missing one).
3. **Clean Repository Root (No Scratch Clutter):**
   - Remove or archive internal scratchpad files from the repo root before publishing: `notes.md`, `notes copy.md`, `*.notes.md`, `idea.md`, `plan.md`, `dir.txt`, `docops.status.json`.
   - Design notes worth keeping belong in `docs/` (e.g., `docs/architecture.md`, `docs/multiplayer.md`), not cluttering the root directory where novices first look.
   - Ensure `.gitignore` ignores `node_modules/`, `dist/`, `coverage/`, `.DS_Store`, `*.log`, and `e2e/test-results/`.
4. **Novice-Friendly Code Comments:**
   - Every core module (`src/config.js`, `src/engine/*.js`) should begin with a brief JSDoc file header explaining what the file owns and what a contributor can safely tweak.
   - Keep magic numbers in a single exported `CONFIG` / `DEFAULTS` object so novices can experiment immediately without hunting through rendering code.

---

## 4. Code Tooling Standards (Lint, Format, Typecheck & Coverage)

Tooling should act as a **helpful guardrail for novices** — catching typos and formatting inconsistencies automatically with clear messages, without drowning them in bureaucratic boilerplate or slow builds.

### 4.1 Formatting: Prettier + EditorConfig

Standardize on **Prettier 3** with the exact settings already used in the parent `Games` repository:

- **`.prettierrc.json`**:

  ```json
  {
    "semi": true,
    "singleQuote": true,
    "trailingComma": "es5",
    "printWidth": 100,
    "tabWidth": 2,
    "useTabs": false,
    "endOfLine": "lf"
  }
  ```

- **`.prettierignore`**:

  ```text
  dist/
  coverage/
  node_modules/
  vendor/
  demo/
  .themecad/
  .tartlet/
  themes.js
  tokens.css
  package-lock.json
  ```

- **`.editorconfig`** (so VS Code, JetBrains, and other editors match Prettier automatically on save):

  ```ini
  root = true

  [*]
  charset = utf-8
  end_of_line = lf
  indent_style = space
  indent_size = 2
  insert_final_newline = true
  trim_trailing_whitespace = true
  ```

### 4.2 Linting: ESLint v9 Flat Config

Adopt **ESLint v9 flat config (`eslint.config.js`)** across all 21 games, following the clean pattern already established in [`games/arithmatic-dynamics/eslint.config.js`](games/arithmatic-dynamics/eslint.config.js) and the root [`eslint.config.js`](eslint.config.js):

```js
import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default [
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'coverage/**',
      'vendor/**',
      'demo/**',
      '.themecad/**',
      '.tartlet/**',
      'themes.js',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
    },
  },
  prettier,
];
```

- **Why this rule set?** It catches real novice bugs (`no-undef`, `eqeqeq`, accidental `var`, forgotten `const`) while staying calm on `console.log` debugging and unused `_param` placeholders, and delegates all style rules to Prettier via `eslint-config-prettier`.
- **TypeScript repos** (`vocal_parkour/web`) extend this with `typescript-eslint` recommended rules.
- **Optional CSS/HTML linting:** Games with large custom CSS suites (like `aol`) may additionally run `stylelint` and `htmlhint`; for smaller games, Prettier + ESLint keeps `devDependencies` minimal (~5 packages, installs in < 3 seconds).

### 4.3 Optional Static Type Checking

- **TypeScript games** (`vocal_parkour/web`): Must run `tsc --noEmit` (or `tsc --build`) in `npm run typecheck` and `./check`.
- **Plain JS games**: May optionally add a lightweight `jsconfig.json` / `tsconfig.json` with `"checkJs": true, "noEmit": true` (exemplars: `arithmatic-dynamics`, `number-crush`) for IDE autocomplete and JSDoc type safety without introducing a build step.

### 4.4 Unit Testing & Code Coverage

#### Standardized Test Runners

Eliminate ad-hoc test runners (`node test/run.js`, `mocha`) in favor of two canonical runners:

| Archetype                                                             | Canonical Runner                   | Coverage Command                                                                       | Zero Extra Test Deps?                 |
| :-------------------------------------------------------------------- | :--------------------------------- | :------------------------------------------------------------------------------------- | :------------------------------------ |
| **Archetype A — Zero-Build Static ESM** (19/21 games)                 | **Node.js built-in `node --test`** | `node --test --experimental-test-coverage --test-coverage-lines=60 tests/**/*.test.js` | **Yes** (built into Node 20.11+ / 22) |
| **Archetype B — Vite / TypeScript** (`number-crush`, `vocal_parkour`) | **Vitest** (`vitest run`)          | `vitest run --coverage` (`@vitest/coverage-v8`)                                        | Uses Vite pipeline                    |

- **Games currently missing unit tests** (`marching-orders`, `stereo-arcade`, `tomb-crawler`, plus Playwright-only `chromatic-breakout`, `chromatic-dash`, `chromatic-tetris`, `tic-tac-mole`): Extract core rules/scoring/collision helpers into pure ES modules under `src/engine/` so they can be unit-tested in milliseconds under `node --test` without launching a browser.

#### Coverage Policy (Pragmatic & Novice-Friendly)

1. **Test Pure Logic, Not Canvas Pixels:** Measure coverage against pure game logic modules (`src/engine/`, `src/rules/`, `src/state/`, `src/logic/`). Exclude generated files (`themes.js`), vendored libraries (`vendor/`, `.themecad/`, `.tartlet/`), `e2e/`, `demo/`, and thin DOM/WebGL entrypoints from strict thresholds.
2. **Tiered Floors:**
   - **Minimum CI Gate (Required):** **≥ 60% line coverage** across tested engine/logic modules (prevents untested PRs while remaining approachable for novices).
   - **Recommended Target:** **≥ 80% line / branch coverage** on core rules, win/loss detection, URL settings parsing, and Classic Mode toggles.
3. **Readable Reporting:** Print a concise coverage table directly in the terminal and in GitHub Actions `$GITHUB_STEP_SUMMARY`; write machine-readable reports (`coverage/lcov.info`) only to the gitignored `coverage/` directory.

### 4.5 Domain-Specific Asset Validators

When present in a game repository, `./check` must automatically validate:

- **ThemeCAD:** `npm run solve:theme` (verifies WCAG contrast constraints and token generation).
- **Tartlet Audio:** `npm run check:audio` (verifies `.tartlet` syntax and multi-cycle sanity).
- **Campaign / Level Data:** `npm run levels:check` (e.g., `angry-cannons`, `marching-orders`).

---

## 5. Build Conventions & Self-Hosting Process

Every game must work seamlessly in **three hosting environments** from the exact same source repository:

1. **Local dev server** (`http://localhost:8080/`) via `./serve`
2. **Cognotik Games arcade** (`https://games.cognotik.com/games/<id>/`) with `<cognotik-game-bar>` mounted
3. **Standalone GitHub Pages fork** (`https://<fork-owner>.github.io/<repo>/`) with zero parent-site dependencies

### 5.1 Two Supported Build Archetypes

#### Archetype A — Zero-Build Static ESM (Default, 19 / 21 games)

- **Development (`./serve`):** Runs directly from the repo root with native browser ES modules — zero compilation, instant refresh on edit.
- **Production Build (`./build` → `dist/`):** Runs a tiny, zero-dependency `scripts/build.mjs` (~40 lines) that:
  1. Re-validates generated assets if needed (`tokens.css`, `themes.js`).
  2. Copies only runtime web files into `dist/` (`index.html`, `src/`, `css/` or `styles/`, `audio/`, `vendor/`, `presets/`, `*.css`, `*.js`, `*.svg`, `*.png`, `*.txt`, `manifest.webmanifest`) — excluding `tests/`, `e2e/`, `demo/`, `node_modules/`, `.git/`, `.github/`, `scripts/`, and docs.
  3. Writes an empty `dist/.nojekyll` file so GitHub Pages serves files cleanly without Jekyll interference.
  4. When `STANDALONE=1` (default in GitHub Pages workflow), strips the managed `<!-- cognotik:game-bar:start --> ... <!-- cognotik:game-bar:end -->` block from `dist/index.html` so forks have **zero 404 console errors** for `/js/game-bar.js` and `/app.webmanifest`.

#### Archetype B — Bundled Vite / TypeScript (`number-crush`, `vocal_parkour`)

- **Development (`./serve`):** Runs `vite` with instant HMR.
- **Production Build (`./build` → `dist/`):** Runs `vite build` with **`base: './'`** in `vite.config.js` / `vite.config.ts` so every bundled `<script>`, `<link>`, worker, and asset URL is strictly relative!
- Writes `dist/.nojekyll` (via `public/.nojekyll` or post-build step).
- Strips the managed `cognotik:game-bar` block in standalone builds (via a 5-line Vite `transformIndexHtml` hook when `process.env.STANDALONE === '1'`).

> **Important Fix for `number-crush`:** Currently `games/number-crush` has `vite` in `package.json` but no `vite.config.js`, causing Vite to default to `base: '/'` (which breaks on `https://<user>.github.io/number-crush/`). Adding `export default { base: './' };` fixes GitHub Pages subpath hosting immediately.

### 5.2 Subpath-Safe Asset Contract (Mandatory for GitHub Pages Forks)

GitHub Pages serves project forks at a subpath (`https://<user>.github.io/<repo>/`), **not** at the domain root `/`. Every game must obey these rules:

1. **No Root-Absolute Asset URLs:** Never reference `/src/...`, `/css/...`, `/audio/...`, or `/favicon.svg`. Always use relative paths (`./src/...`, `styles.css`, `./favicon.svg`).
2. **Graceful Standalone Degradation for Catalog Scripts:**
   - `<cognotik-game-bar>` (`/js/game-bar.js`) and `/app.webmanifest` live inside the idempotent `<!-- cognotik:game-bar:start --> ... <!-- cognotik:game-bar:end -->` region managed by `scripts/apply-game-bar.ts`.
   - Optional `/js/multiplayer.js` (present in `3d-checkers`, `bridges`, `number-crush`, `tic-tac-mole`, `troggle`, `wordsearch`) must always be feature-detected (`if (window.CognotikMultiplayer) ...`) so standalone forks run cleanly in single-player mode without errors, and should be stripped or dynamically probed in `STANDALONE=1` builds.
   - Fix any duplicate tags (e.g., `games/xmas-cookies/index.html` currently has a duplicate `<script src="/js/game-bar.js">`).
3. **Zero Mandatory External CDNs:** Vendor runtime libraries (like Three.js or Tartlet runtime) locally under `vendor/` (or bundle via Vite) so forks work reliably offline and never break from third-party CDN outages.
4. **Node Version Pinning:** Include `.nvmrc` containing `22` (matching current LTS) and `"engines": { "node": ">=20.11.0" }` in `package.json`.

### 5.3 Self-Publishing Forks via GitHub Pages

Using GitHub's modern **Actions-based Pages deployment** (`actions/deploy-pages@v4`), forks require **zero branches (`gh-pages`), zero personal access tokens, and zero build artifacts committed to Git**:

1. The forker clicks **Fork** on GitHub.
2. In their fork: **Settings → Pages → Build and deployment → Source → GitHub Actions** (one dropdown click).
3. On their next push to `main` (or clicking **Run workflow** in the Actions tab), `pages.yml` builds `dist/` with `STANDALONE=1` and publishes it live to `https://<fork-owner>.github.io/<repo>/`.
4. The workflow prints the live playable URL directly in the Actions job summary.

---

## 6. Fork-Experiment-Publish Workflow & Validation GitHub Actions

### 6.1 End-to-End Novice Contributor Workflow

```mermaid
flowchart LR
    A["1. Fork on GitHub"] --> B["2. Clone & ./setup"]
    B --> C["3. ./serve & Tweak Locally"]
    C --> D["4. ./check (Lint, Test, Build)"]
    D -->|Errors| C
    D -->|All Pass| E["5. git push origin main"]
    E --> F["CI Validates (ci.yml)"]
    E --> G["Auto-Publish Fork (pages.yml)"]
    G --> H["Play Live on github.io!"]
    E -.->|Optional| I["6. Open PR to Upstream"]
    I --> J["Upstream PR Validation (ci.yml)"]
```

### 6.2 Canonical CI Validation Workflow (`.github/workflows/ci.yml`)

Every game repository must include `.github/workflows/ci.yml`, which runs on every `push` to `main` and every `pull_request`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  validate:
    name: Lint, Test & Build
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'
          cache: 'npm'

      - name: Install dependencies
        run: ./setup

      - name: Run full quality gate
        run: ./check

      - name: Verify standalone build output
        run: |
          test -f dist/index.html
          test -f dist/.nojekyll
          if grep -qE '(src|href)="/js/game-bar\.js"' dist/index.html; then
            echo "Error: Standalone dist/index.html still references /js/game-bar.js" >&2
            exit 1
          fi

      - name: Publish summary
        if: always()
        run: |
          {
            echo "### Build & Test Summary"
            echo "- **Checks:** \`./check\` completed"
            echo "- **Artifact:** \`dist/index.html\` verified subpath-safe"
          } >> "$GITHUB_STEP_SUMMARY"
```

#### Optional E2E Smoke Job (For Games with `e2e/`)

Games with Playwright tests may add a second job (`e2e-smoke`) that serves `dist/` locally, opens `index.html` in headless Chromium, and asserts zero uncaught `pageerror` exceptions and zero failed local asset requests (`status >= 400`).

### 6.3 Canonical Self-Publishing Workflow (`.github/workflows/pages.yml`)

Every game repository must include `.github/workflows/pages.yml` so both the upstream repo and **every fork** can self-publish automatically:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    name: Build Standalone Site
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'
          cache: 'npm'

      - name: Install dependencies
        run: ./setup

      - name: Run quality gate & standalone build
        run: ./check

      - name: Configure GitHub Pages
        id: pages
        continue-on-error: true
        uses: actions/configure-pages@v5

      - name: Upload Pages artifact
        if: steps.pages.outcome == 'success'
        uses: actions/upload-pages-artifact@v3
        with:
          path: dist

      - name: Hint when Pages is not yet enabled on a fork
        if: steps.pages.outcome != 'success'
        run: |
          {
            echo "### Want to play your fork live?"
            echo "Enable GitHub Pages in **Settings → Pages → Source: GitHub Actions**, then re-run this workflow!"
          } >> "$GITHUB_STEP_SUMMARY"

    outputs:
      pages_enabled: ${{ steps.pages.outcome == 'success' }}

  deploy:
    name: Deploy to GitHub Pages
    needs: build
    if: needs.build.outputs.pages_enabled == 'true'
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

> **Why the `pages_enabled` guard matters for novices:** When a novice forks a repo and pushes their very first tweak _before_ toggling **Settings → Pages → GitHub Actions**, `actions/configure-pages` would normally fail with an intimidating red X and cryptic API error. Checking `steps.pages.outcome == 'success'` keeps the run green and prints a friendly 1-line tip in the job summary explaining how to turn on live hosting!

---

## 7. Automated Enforcement & Phased Rollout

### 7.1 Proposed Automated DX Compliance Checks

Extend [`scripts/check-game-standards.ts`](scripts/check-game-standards.ts) (or add a companion `scripts/check-dev-experience.ts` wired to `npm run dx:check`) to verify every game repository statically across all 21 submodules:

| Rule ID                | Static Check                                                                                                                          | Severity        |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------ | :-------------- |
| `cognotik-doc`         | `entry.json` sets `"readme": "COGNOTIK.md"` and `COGNOTIK.md` passes player-facing checks (title match, zero jargon, 60–180 lines)    | Error           |
| `github-readme`        | Root `README.md` exists with Quick Start (`./setup`, `./serve`), Fork/Pages section, Project Map, and link to `COGNOTIK.md`           | Error           |
| `root-scripts`         | Executable `./setup`, `./serve`, `./build`, `./test`, `./check` exist in project root with `LF` line endings                          | Error           |
| `package-scripts`      | Root `package.json` exists with `engines.node`, `setup`, `serve`, `build`, `test`, `test:coverage`, `lint`, `format:check`, `check`   | Error           |
| `lint-format-config`   | `eslint.config.js` (or `.mjs`), `.prettierrc.json`, `.editorconfig`, `.gitattributes`, and `.nvmrc` exist                             | Error           |
| `unit-tests`           | At least one non-empty unit test file exists under `tests/` or `test/` (separate from Playwright `e2e/`)                              | Error           |
| `github-workflows`     | `.github/workflows/ci.yml` and `.github/workflows/pages.yml` exist and invoke `./setup` and `./check`                                 | Error           |
| `subpath-safe`         | `index.html` contains zero root-absolute asset URLs outside the managed `cognotik:game-bar` block (and Vite configs set `base: './'`) | Error           |
| `license-contributing` | Root `LICENSE` and `CONTRIBUTING.md` exist                                                                                            | Error           |
| `clean-root`           | No scratch files (`notes.md`, `notes copy.md`, `*.notes.md`, `idea.md`, `plan.md`, `dir.txt`, `docops.status.json`) in project root   | Warning → Error |

### 7.2 Phased Rollout Plan

1. **Phase 1 — Catalog Plumbing & Exemplar Pilot:**
   - Update `scripts/check-game-standards.ts`, `scripts/manifest_editor.js`, `docs/game-standards.md`, and `.agents/skills/cognotik-game-standards/` to support `"readme": "COGNOTIK.md"`.
   - Create a reusable scaffolding script or agent skill (`cognotik-dev-experience`) containing the canonical templates (`setup`, `serve`, `build`, `test`, `check`, `scripts/build.mjs`, `eslint.config.js`, `.prettierrc.json`, `.editorconfig`, `.gitattributes`, `.nvmrc`, `CONTRIBUTING.md`, `LICENSE`, `.github/workflows/ci.yml`, `.github/workflows/pages.yml`).
   - Pilot on **2 exemplars** representing both build archetypes: **`mineminer`** (Archetype A: Static ESM) and **`number-crush`** (Archetype B: Vite + Vitest). Verify fork → GitHub Pages auto-deploy end-to-end.
2. **Phase 2 — Documentation Split & Root Hygiene (All 21 Games):**
   - Move player-facing `README.md` (and `INTRO.md` in `aol`/`vocal_parkour`) → `COGNOTIK.md` and update `entry.json`.
   - Author tailored GitHub-reader `README.md` files with game-specific "First 5-Minute Tweaks" and curated screenshots.
   - Add `LICENSE` and `CONTRIBUTING.md`; clean up root scratch files (`notes.md`, `notes copy.md`, `idea.md`, `plan.md`, `docops.status.json`).
   - Run `npm run manifest:build && npm run build:seo` in the parent `Games` repo to verify zero regressions in hub cards and SEO companion pages.
3. **Phase 3 — Lifecycle Scripts, Tooling & Unit Tests (All 21 Games):**
   - Roll out `./setup`, `./serve`, `./build`, `./test`, `./check`, `eslint.config.js`, `.prettierrc.json`, `.editorconfig`, `.gitattributes`, and `.nvmrc`.
   - Standardize `npm` lockfiles (removing stray `pnpm-lock.yaml`).
   - Add pure-logic unit tests + ≥ 60% coverage gates to `marching-orders`, `stereo-arcade`, `tomb-crawler`, `chromatic-breakout`, `chromatic-dash`, `chromatic-tetris`, and `tic-tac-mole`.
   - Fix duplicate `/js/game-bar.js` in `xmas-cookies` and add `base: './'` Vite config to `number-crush`.
4. **Phase 4 — GitHub Actions & Self-Publishing Verification:**
   - Commit `.github/workflows/ci.yml` and `.github/workflows/pages.yml` across all 21 submodules.
   - Enable **Settings → Pages → Source: GitHub Actions** on upstream repos and verify every game loads cleanly at `https://simiacryptus.github.io/<repo>/` with zero console 404s.
   - Turn on `npm run dx:check --strict` in the parent `Games` repo to prevent regressions.
