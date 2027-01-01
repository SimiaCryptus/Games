import { defineConfig } from "@playwright/test";
import { createPlaywrightConfig } from "@cognotik/e2e-demo-kit";
import fs from "node:fs";

const base = createPlaywrightConfig({
  webgl: true,
});

// Prefer locally cached headless shell / Chromium 1259 when present (offline sandbox compatibility)
const candidates = [
  "/home/andrew/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell",
  "/home/andrew/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome",
];
const localChrome = candidates.find((p) => fs.existsSync(p));
if (localChrome && base.use?.launchOptions) {
  (base.use.launchOptions as Record<string, unknown>).executablePath = localChrome;
}

export default defineConfig(base);
