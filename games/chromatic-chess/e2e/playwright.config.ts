import { defineConfig } from "@playwright/test";
import { createPlaywrightConfig } from "@cognotik/e2e-demo-kit";
import fs from "node:fs";

const base = createPlaywrightConfig({
  webgl: true,
});

// Prefer locally cached Chromium 1259 when present (offline sandbox compatibility)
const localChrome = "/home/andrew/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
if (fs.existsSync(localChrome) && base.use?.launchOptions) {
  (base.use.launchOptions as Record<string, unknown>).executablePath = localChrome;
}

export default defineConfig(base);
