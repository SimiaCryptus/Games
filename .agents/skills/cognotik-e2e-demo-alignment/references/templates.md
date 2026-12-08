# Templates for `@cognotik/e2e-demo-kit` Migration

## 1. `e2e/package.json`

```json
{
  "name": "<game-slug>-e2e",
  "private": true,
  "type": "module",
  "scripts": {
    "demo:series": "DEMO_VIDEO=1 playwright test --config ./playwright.config.ts demos/ && node --experimental-strip-types buildSeriesIndex.ts",
    "demo:series:fast": "DEMO_VIDEO=0 playwright test --config ./playwright.config.ts demos/ && node --experimental-strip-types buildSeriesIndex.ts",
    "demo:ep": "DEMO_VIDEO=1 playwright test --config ./playwright.config.ts",
    "demo:index": "node --experimental-strip-types buildSeriesIndex.ts"
  },
  "devDependencies": {
    "@cognotik/e2e-demo-kit": "file:../../../packages/e2e-demo-kit",
    "@playwright/test": "^1.50.0",
    "@types/node": "^22.10.2"
  }
}
```

Add `"three": "<version>"` to `devDependencies` if the game uses Three.js with `createThreeVendorConfig`.

---

## 2. `e2e/playwright.config.ts`

```ts
import { defineConfig } from "@playwright/test";
import { createPlaywrightConfig } from "@cognotik/e2e-demo-kit";

export default defineConfig(
  createPlaywrightConfig({
    webgl: false, // Set true for Three.js / WebGL games
  }),
);
```

---

## 3. `e2e/fixtures/demoHarness.ts`

```ts
import path from "node:path";
import {
  createDemoHarness,
  createThreeVendorConfig,
  demoClick,
  demoClickCanvas,
  demoClickPoint,
  demoDragCanvas,
  demoHoverPoint,
  demoPressKey,
  demoSelect,
  demoSetRange,
  demoType,
  installDemoCursor,
  type EpisodeContext,
} from "@cognotik/e2e-demo-kit";

export {
  demoClick,
  demoClickCanvas,
  demoClickPoint,
  demoDragCanvas,
  demoHoverPoint,
  demoPressKey,
  demoSelect,
  demoSetRange,
  demoType,
  installDemoCursor,
  type EpisodeContext,
};

const E2E_ROOT = path.resolve(import.meta.dirname, "..");
const REPO_ROOT = path.resolve(E2E_ROOT, "..");

export const harness = createDemoHarness({
  projectName: "<Game Display Name>",
  brandLabel: "<Game Display Name>",
  repoRoot: REPO_ROOT,
  repoUrl: "https://games.cognotik.com/games/<game-slug>/",
  installCmd: "python3 -m http.server 8766",
  tokensCssPath: path.join(REPO_ROOT, "tokens.css"), // Omit if unthemed
  defaultTheme: "midnight", // Optional default theme
  // Optional: uncomment for Three.js CDN-to-local rewrite
  // server: createThreeVendorConfig(E2E_ROOT, "https://cdn.jsdelivr.net/npm/three@0.165.0/"),
});

export const {
  DEMO_ROOT,
  SERIES_DIR,
  setupEpisode,
  defineEpisode,
  showIntroSplash,
  showOutroSplash,
  buildSeriesIndex,
} = harness;

// --- Game-specific helpers below ---
```

---

## 4. `e2e/buildSeriesIndex.ts`

```ts
import { buildSeriesIndex } from "./fixtures/demoHarness.ts";

if (import.meta.main) {
  buildSeriesIndex();
}
```

---

## 5. `e2e/demos/01-intro.spec.ts`

```ts
import { test, expect } from "@playwright/test";
import {
  defineEpisode,
  demoClick,
  showIntroSplash,
  showOutroSplash,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro: "Welcome to <Game Display Name>.",
  closing: "Thanks for watching!",
} as const;

defineEpisode(
  test,
  {
    slug: "01-intro",
    title: "Episode 1 — Introduction",
    testTitle: "Episode 1: Introduction & core loop",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: "Episode 1",
      title: "Introduction",
      subtitle: "Explore the core controls and gameplay loop.",
      commands: ["Start", "Play"],
    });

    await page.goto(appUrl);
    await narrator.say(page, NARRATION.intro);
    await demo.capture(page, "opening", "Opening screen.");

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
```
