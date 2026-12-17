# Templates for Dynamic HyperFrames Main Demo Pipeline

Drop-in templates for `games/<game>/demo/main-video/`. All scripts use only
Node.js built-ins + the repo's HyperFrames CLI so any game's main video can be
rebuilt and re-rendered headlessly without an agent.

---

## 1. `trailer.config.json`

```json
{
  "projectName": "Chromatic Breakout",
  "tagline": "Perceptual OKLab color graphs, adaptive synth audio, and evolving physics.",
  "repoUrl": "games.cognotik.com/games/chromatic-breakout/",
  "outputPath": "../demo.mp4",
  "width": 1920,
  "height": 1080,
  "fps": 30,
  "theme": {
    "canvas": "#0b0e14",
    "surface": "#161b26",
    "brand": "#7dd3fc",
    "accent": "#c4b5fd",
    "text": "#f8fafc",
    "textMuted": "#94a3b8"
  },
  "intro": {
    "durationSec": 3.2,
    "eyebrow": "Cognotik Games",
    "title": "Chromatic Breakout",
    "subtitle": "Perceptual OKLab color graphs, adaptive synth audio, and evolving physics.",
    "badges": ["WebGL / Canvas", "ThemeCAD", "Tartlet Audio"]
  },
  "outro": {
    "durationSec": 3.8,
    "heading": "Play Chromatic Breakout",
    "subtitle": "Free in your browser — open source on GitHub.",
    "url": "games.cognotik.com/games/chromatic-breakout/",
    "cta": "Play Now"
  },
  "defaults": {
    "trimMode": "gameplay",
    "maxDurationSec": 14,
    "playbackRate": 1.0,
    "hasAudio": true,
    "showChapterBanner": true,
    "chapterBannerDurationSec": 3.0,
    "showCallouts": true,
    "maxCalloutsPerClip": 2
  },
  "clips": "auto"
}
```

> **Tip:** Set `"clips"` to an array of objects to curate specific episodes,
> order, trims, or speeds:
>
> ```json
> "clips": [
>   { "slug": "01-first-light", "label": "First Light & Core Loop", "maxDurationSec": 12 },
>   { "slug": "03-physics-and-portals", "label": "Gravity & Portals", "offsetSec": 2, "maxDurationSec": 14, "playbackRate": 1.1 }
> ]
> ```

---

## 2. `build-composition.mjs`

```js
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

const PROJECT_DIR = import.meta.dirname;
const DEMO_DIR = path.resolve(PROJECT_DIR, '..');
const SERIES_DIR = path.join(DEMO_DIR, 'series');
const ASSETS_CLIPS_DIR = path.join(PROJECT_DIR, 'assets', 'clips');

const config = JSON.parse(readFileSync(path.join(PROJECT_DIR, 'trailer.config.json'), 'utf8'));

const W = config.width ?? 1920;
const H = config.height ?? 1080;
const defaults = {
  trimMode: 'gameplay',
  maxDurationSec: 15,
  playbackRate: 1.0,
  hasAudio: true,
  showChapterBanner: true,
  chapterBannerDurationSec: 3.0,
  showCallouts: true,
  maxCalloutsPerClip: 2,
  ...config.defaults,
};

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttrJson(obj) {
  return escapeHtml(JSON.stringify(obj));
}

function readJsonIfExists(filePath) {
  if (!existsSync(filePath)) return null;
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Maps a normalized [0..1] point from a source video's viewport into the
 * destination 1920x1080 canvas when the video is displayed with
 * `object-fit: contain`.
 */
function mapContainPoint(srcViewport, normX, normY) {
  const srcW = srcViewport?.width || 1440;
  const srcH = srcViewport?.height || 1000;
  const scale = Math.min(W / srcW, H / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const offsetX = (W - drawW) / 2;
  const offsetY = (H - drawH) / 2;
  return {
    x: Math.round(offsetX + normX * drawW),
    y: Math.round(offsetY + normY * drawH),
  };
}

function syncClipAsset(slug, sourceVideoPath) {
  mkdirSync(ASSETS_CLIPS_DIR, { recursive: true });
  const destPath = path.join(ASSETS_CLIPS_DIR, `${slug}.mp4`);
  const needsCopy =
    !existsSync(destPath) ||
    statSync(sourceVideoPath).mtimeMs > statSync(destPath).mtimeMs ||
    statSync(sourceVideoPath).size !== statSync(destPath).size;
  if (needsCopy) {
    copyFileSync(sourceVideoPath, destPath);
  }
  return `assets/clips/${slug}.mp4`;
}

/**
 * Instantiates a reusable scene template into `compositions/generated/<id>.html`
 * with matching `data-composition-id` and `window.__timelines["<id>"]` so every
 * HyperFrames host, scene root, and timeline key match exactly.
 */
function writeInstancedScene(templateFile, instanceId, templateId) {
  const genDir = path.join(PROJECT_DIR, 'compositions', 'generated');
  mkdirSync(genDir, { recursive: true });
  const raw = readFileSync(path.join(PROJECT_DIR, 'compositions', templateFile), 'utf8');
  const instanced = raw
    .replaceAll(`data-composition-id="${templateId}"`, `data-composition-id="${instanceId}"`)
    .replaceAll(`window.__timelines["${templateId}"]`, `window.__timelines["${instanceId}"]`)
    .replaceAll(`window.__timelines['${templateId}']`, `window.__timelines['${instanceId}']`);
  writeFileSync(path.join(genDir, `${instanceId}.html`), instanced, 'utf8');
  return `compositions/generated/${instanceId}.html`;
}

// 1. Discover episodes from series.json (or trailer.config.json clips array)
const seriesManifest = readJsonIfExists(path.join(SERIES_DIR, 'series.json'));
if (!seriesManifest || !Array.isArray(seriesManifest.episodes)) {
  throw new Error(
    `Missing or invalid ${path.join(SERIES_DIR, 'series.json')}. Run 'npm run demo:series' first.`
  );
}

const requestedClips =
  config.clips === 'auto' || !Array.isArray(config.clips)
    ? seriesManifest.episodes
        .filter((ep) => ep.hasVideo)
        .map((ep) => ({ slug: ep.slug, label: ep.title }))
    : config.clips;

if (requestedClips.length === 0) {
  throw new Error(
    "No recorded episode videos found. Run 'npm run demo:series' (with DEMO_VIDEO=1) first."
  );
}

// 2. Build timeline layout from each episode's timeline.json
const introDur = round3(config.intro?.durationSec ?? 3.2);
const outroDur = round3(config.outro?.durationSec ?? 3.8);

let cursor = introDur;
const videoTags = [];
const bannerTags = [];
const calloutTags = [];
let zVideo = 10;
let zBanner = 30;
let zCallout = 50;

requestedClips.forEach((clipSpec, idx) => {
  const epDir = path.join(SERIES_DIR, clipSpec.slug);
  const srcVideo = path.join(epDir, 'video.mp4');
  if (!existsSync(srcVideo)) {
    console.warn(`[main-video] Skipping ${clipSpec.slug}: missing video.mp4`);
    return;
  }

  const timeline = readJsonIfExists(path.join(epDir, 'timeline.json'));
  const episode = readJsonIfExists(path.join(epDir, 'episode.json'));
  const assetSrc = syncClipAsset(clipSpec.slug, srcVideo);

  const trimMode = clipSpec.trimMode ?? defaults.trimMode;
  const playbackRate = clipSpec.playbackRate ?? defaults.playbackRate;
  const hasAudio = clipSpec.hasAudio ?? defaults.hasAudio;

  // Determine source trim window [mediaStartSec, mediaEndSec] from timeline.json
  const totalSrcSec =
    (timeline?.video?.durationMs ?? (episode?.video?.durationSec ?? 15) * 1000) / 1000;
  let mediaStartSec = 0;
  let mediaEndSec = totalSrcSec;

  if (trimMode === 'gameplay' && timeline?.segments?.gameplay) {
    mediaStartSec = timeline.segments.gameplay.startMs / 1000;
    mediaEndSec = timeline.segments.gameplay.endMs / 1000;
  }

  if (typeof clipSpec.offsetSec === 'number' && clipSpec.offsetSec > 0) {
    mediaStartSec = Math.min(mediaEndSec, mediaStartSec + clipSpec.offsetSec);
  }

  const availableSrcSec = Math.max(0.5, mediaEndSec - mediaStartSec);
  const maxDur = clipSpec.maxDurationSec ?? defaults.maxDurationSec;
  const rawClipDurSec = availableSrcSec / playbackRate;
  const clipDurSec = round3(maxDur > 0 ? Math.min(rawClipDurSec, maxDur) : rawClipDurSec);
  const clipStartSec = round3(cursor);
  const clipId = `clip-${idx + 1}`;
  const audioAttrs = hasAudio ? `playsinline data-has-audio="true"` : `muted playsinline`;

  videoTags.push(
    `      <video id="${clipId}" class="clip" src="${escapeHtml(assetSrc)}" data-start="${clipStartSec}" data-duration="${clipDurSec}" data-media-start="${round3(mediaStartSec)}" data-playback-rate="${playbackRate}" data-track-index="1" ${audioAttrs} style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;object-fit:contain;z-index:${zVideo++};"></video>`
  );

  // Chapter lower-third banner (emit per-instance composition so host, #root, and __timelines share exact id)
  const showBanner = clipSpec.showChapterBanner ?? defaults.showChapterBanner;
  const bannerDur = round3(
    Math.min(
      clipDurSec - 0.2,
      clipSpec.chapterBannerDurationSec ?? defaults.chapterBannerDurationSec
    )
  );
  if (showBanner && bannerDur >= 1.2) {
    const bannerId = `banner-${idx + 1}`;
    const label = clipSpec.label ?? episode?.title ?? clipSpec.slug;
    const vars = {
      eyebrow: `0${idx + 1} · ${config.projectName}`,
      title: label.replace(/^Episode\s+\d+\s*[—:-]\s*/i, ''),
    };
    const bannerSrc = writeInstancedScene('chapter-banner.html', bannerId, 'chapter-banner');
    bannerTags.push(
      `      <div id="${bannerId}" class="clip" data-composition-id="${bannerId}" data-composition-src="${bannerSrc}" data-variable-values="${escapeAttrJson(vars)}" data-start="${round3(clipStartSec + 0.15)}" data-duration="${bannerDur}" data-track-index="2" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="position:absolute;inset:0;z-index:${zBanner++};"></div>`
    );
  }

  // Interaction callout overlays driven by timeline.json click/marker events
  const showCallouts = clipSpec.showCallouts ?? defaults.showCallouts;
  const maxCallouts = clipSpec.maxCalloutsPerClip ?? defaults.maxCalloutsPerClip;
  if (showCallouts && maxCallouts > 0 && Array.isArray(timeline?.events)) {
    const windowStartMs = mediaStartSec * 1000;
    const windowEndMs = windowStartMs + clipDurSec * playbackRate * 1000;
    const candidates = timeline.events
      .filter(
        (ev) =>
          (ev.kind === 'click' || ev.kind === 'marker') &&
          ev.point &&
          ev.startMs >= windowStartMs + 400 &&
          ev.startMs <= windowEndMs - 900
      )
      .slice(0, maxCallouts);

    candidates.forEach((ev, cIdx) => {
      const localSec = (ev.startMs - windowStartMs) / 1000 / playbackRate;
      const absStart = round3(clipStartSec + localSec);
      const dur = round3(Math.min(1.1, clipStartSec + clipDurSec - absStart));
      if (dur < 0.4) return;
      const mapped = mapContainPoint(timeline.viewport, ev.point.normX, ev.point.normY);
      const fxId = `fx-${idx + 1}-${cIdx + 1}`;
      const fxVars = {
        x: mapped.x,
        y: mapped.y,
        label: ev.target?.text || ev.label || '',
      };
      const fxSrc = writeInstancedScene('fx-overlay.html', fxId, 'fx-overlay');
      calloutTags.push(
        `      <div id="${fxId}" class="clip" data-composition-id="${fxId}" data-composition-src="${fxSrc}" data-variable-values="${escapeAttrJson(fxVars)}" data-start="${absStart}" data-duration="${dur}" data-track-index="3" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="position:absolute;inset:0;z-index:${zCallout++};"></div>`
      );
    });
  }

  cursor = round3(cursor + clipDurSec);
});

const outroStart = round3(cursor);
const totalDuration = round3(outroStart + outroDur);

const t = config.theme ?? {};
const rootVars = [
  { id: 'bgCanvas', type: 'color', label: 'Canvas', default: t.canvas ?? '#0b0e14' },
  { id: 'bgSurface', type: 'color', label: 'Surface', default: t.surface ?? '#161b26' },
  { id: 'brandColor', type: 'color', label: 'Brand', default: t.brand ?? '#7dd3fc' },
  { id: 'accentColor', type: 'color', label: 'Accent', default: t.accent ?? '#c4b5fd' },
  { id: 'textColor', type: 'color', label: 'Text', default: t.text ?? '#f8fafc' },
  { id: 'textMuted', type: 'color', label: 'Muted', default: t.textMuted ?? '#94a3b8' },
];

const indexHtml = `<!DOCTYPE html>
<html lang="en" data-composition-variables='${JSON.stringify(rootVars)}'>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(config.projectName)} — Main Demo Video</title>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.7/dist/gsap.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: var(--bgCanvas, #0b0e14); overflow: hidden; }
    #root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; }
    .backdrop { position: absolute; inset: 0; background: var(--bgCanvas, #0b0e14); z-index: 0; }
  </style>
</head>
<body>
  <div id="root" data-composition-id="main" data-start="0" data-duration="${totalDuration}" data-width="${W}" data-height="${H}">
    <div class="backdrop"></div>
    <div id="intro" class="clip" data-composition-id="intro" data-composition-src="compositions/intro.html" data-variable-values="${escapeAttrJson(config.intro ?? {})}" data-start="0" data-duration="${introDur}" data-track-index="1" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="position:absolute;inset:0;z-index:20;"></div>
${videoTags.join('\n')}
${bannerTags.join('\n')}
${calloutTags.join('\n')}
    <div id="outro" class="clip" data-composition-id="outro" data-composition-src="compositions/outro.html" data-variable-values="${escapeAttrJson(config.outro ?? {})}" data-start="${outroStart}" data-duration="${outroDur}" data-track-index="1" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="position:absolute;inset:0;z-index:80;"></div>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    window.__timelines["main"] = gsap.timeline({ paused: true });
  </script>
</body>
</html>
`;

writeFileSync(path.join(PROJECT_DIR, 'index.html'), indexHtml, 'utf8');
console.log(
  `[main-video] Generated index.html (${videoTags.length} clip(s), ${calloutTags.length} callout(s), total ${totalDuration}s)`
);
```

---

## 3. `render.sh` (Zero-Agent Re-Render Entrypoint)

```bash
#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$DIR/../../../.." && pwd)"
HF_CLI="$REPO_ROOT/.agents/skills/hyperframes/scripts/plugin-cli.mjs"

cd "$DIR"
node build-composition.mjs
node "$HF_CLI" check --json
OUT_PATH="$(node -e 'console.log(JSON.parse(require("fs").readFileSync("trailer.config.json","utf8")).outputPath || "../demo.mp4")')"
node "$HF_CLI" render --output "$OUT_PATH"
echo "[main-video] Rendered $OUT_PATH"
```

---

## 4. Starter Scene Compositions (`compositions/*.html`)

Each scene follows the HyperFrames `<template>` contract (`#root` with `inset: 0`, `gsap.fromTo`, paused timeline registered on `window.__timelines[compId]`, reading `window.__hyperframes.getVariables()` once at init).

### `compositions/intro.html`

```html
<template>
  <style>
    #root {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background:
        radial-gradient(
          circle at 20% 22%,
          color-mix(in oklch, var(--brandColor, #7dd3fc) 22%, transparent),
          transparent 48%
        ),
        radial-gradient(
          circle at 80% 78%,
          color-mix(in oklch, var(--accentColor, #c4b5fd) 20%, transparent),
          transparent 50%
        ),
        var(--bgCanvas, #0b0e14);
      font-family: Inter, sans-serif;
      color: var(--textColor, #f8fafc);
    }
    .intro-card {
      max-width: 1380px;
      padding: 72px 88px;
      border-radius: 28px;
      background: color-mix(in oklch, var(--bgSurface, #161b26) 90%, transparent);
      border: 1px solid color-mix(in oklch, var(--brandColor, #7dd3fc) 32%, transparent);
    }
    .intro-eyebrow {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--brandColor, #7dd3fc);
      margin-bottom: 20px;
    }
    .intro-title {
      margin: 0 0 22px;
      font-size: 88px;
      line-height: 1.04;
      font-weight: 900;
      letter-spacing: -0.03em;
    }
    .intro-sub {
      margin: 0;
      font-size: 30px;
      line-height: 1.4;
      color: var(--textMuted, #94a3b8);
      max-width: 1020px;
    }
  </style>
  <div id="root" data-composition-id="intro" data-width="1920" data-height="1080">
    <div class="intro-card">
      <div class="intro-eyebrow" id="intro-eyebrow">Cognotik Games</div>
      <h1 class="intro-title" id="intro-title">Game Title</h1>
      <p class="intro-sub" id="intro-sub"></p>
    </div>
  </div>
  <script>
    const vars = window.__hyperframes?.getVariables?.() || {};
    if (vars.eyebrow) document.getElementById('intro-eyebrow').textContent = vars.eyebrow;
    if (vars.title) document.getElementById('intro-title').textContent = vars.title;
    if (vars.subtitle) document.getElementById('intro-sub').textContent = vars.subtitle;

    const tl = gsap.timeline({ paused: true });
    tl.fromTo(
      '.intro-card',
      { opacity: 0, y: 32, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' },
      0.05
    )
      .fromTo(
        '#intro-title',
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' },
        0.2
      )
      .fromTo(
        '#intro-sub',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' },
        0.35
      )
      .to('.intro-card', { opacity: 0, y: -18, duration: 0.32, ease: 'power2.in' }, 2.75);
    window.__timelines['intro'] = tl;
  </script>
</template>
```

### `compositions/chapter-banner.html`

```html
<template>
  <style>
    #root {
      position: absolute;
      inset: 0;
      pointer-events: none;
      font-family: Inter, sans-serif;
    }
    .banner-pill {
      position: absolute;
      left: 112px;
      bottom: 96px;
      padding: 18px 28px;
      border-radius: 16px;
      background: color-mix(in oklch, var(--bgSurface, #161b26) 88%, transparent);
      border-left: 5px solid var(--brandColor, #7dd3fc);
      color: var(--textColor, #f8fafc);
    }
    .banner-eyebrow {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--brandColor, #7dd3fc);
      margin-bottom: 4px;
    }
    .banner-title {
      font-size: 28px;
      font-weight: 700;
      margin: 0;
    }
  </style>
  <div id="root" data-composition-id="chapter-banner" data-width="1920" data-height="1080">
    <div class="banner-pill">
      <div class="banner-eyebrow"></div>
      <div class="banner-title"></div>
    </div>
  </div>
  <script>
    const hostRoot = document.currentScript.parentElement.querySelector('#root');
    const compId =
      hostRoot.closest('[data-composition-id]')?.getAttribute('data-composition-id') ||
      'chapter-banner';
    const vars = window.__hyperframes?.getVariables?.() || {};
    hostRoot.querySelector('.banner-eyebrow').textContent = vars.eyebrow || '';
    hostRoot.querySelector('.banner-title').textContent = vars.title || '';

    const pill = hostRoot.querySelector('.banner-pill');
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(
      pill,
      { opacity: 0, x: -36 },
      { opacity: 1, x: 0, duration: 0.32, ease: 'power3.out' },
      0.05
    ).to(pill, { opacity: 0, x: -24, duration: 0.28, ease: 'power2.in' }, 2.55);
    window.__timelines['chapter-banner'] = tl;
  </script>
</template>
```

### `compositions/fx-overlay.html`

```html
<template>
  <style>
    #root {
      position: absolute;
      inset: 0;
      pointer-events: none;
      font-family: Inter, sans-serif;
    }
    .fx-ring {
      position: absolute;
      width: 64px;
      height: 64px;
      margin-left: -32px;
      margin-top: -32px;
      border-radius: 999px;
      border: 4px solid var(--brandColor, #7dd3fc);
      background: color-mix(in oklch, var(--brandColor, #7dd3fc) 18%, transparent);
    }
  </style>
  <div id="root" data-composition-id="fx-overlay" data-width="1920" data-height="1080">
    <div class="fx-ring" data-layout-ignore></div>
  </div>
  <script>
    const hostRoot = document.currentScript.parentElement.querySelector('#root');
    const compId =
      hostRoot.closest('[data-composition-id]')?.getAttribute('data-composition-id') ||
      'fx-overlay';
    const vars = window.__hyperframes?.getVariables?.() || {};
    const ring = hostRoot.querySelector('.fx-ring');
    ring.style.left = `${vars.x ?? 960}px`;
    ring.style.top = `${vars.y ?? 540}px`;

    const tl = gsap.timeline({ paused: true });
    tl.fromTo(
      ring,
      { opacity: 0.95, scale: 0.45 },
      { opacity: 0, scale: 2.1, duration: 0.65, ease: 'power2.out' },
      0.02
    );
    window.__timelines['fx-overlay'] = tl;
  </script>
</template>
```

### `compositions/outro.html`

```html
<template>
  <style>
    #root {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background:
        radial-gradient(
          circle at 75% 25%,
          color-mix(in oklch, var(--brandColor, #7dd3fc) 22%, transparent),
          transparent 48%
        ),
        var(--bgCanvas, #0b0e14);
      font-family: Inter, sans-serif;
      color: var(--textColor, #f8fafc);
    }
    .outro-card {
      text-align: center;
      max-width: 1200px;
      padding: 64px;
    }
    .outro-heading {
      margin: 0 0 18px;
      font-size: 76px;
      font-weight: 900;
      letter-spacing: -0.025em;
    }
    .outro-sub {
      margin: 0 0 28px;
      font-size: 28px;
      color: var(--textMuted, #94a3b8);
    }
    .outro-url {
      display: inline-block;
      padding: 16px 32px;
      border-radius: 999px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 26px;
      font-weight: 700;
      color: var(--bgCanvas, #0b0e14);
      background: var(--brandColor, #7dd3fc);
    }
  </style>
  <div id="root" data-composition-id="outro" data-width="1920" data-height="1080">
    <div class="outro-card">
      <h1 class="outro-heading" id="outro-heading">Play Today</h1>
      <p class="outro-sub" id="outro-sub"></p>
      <div class="outro-url" id="outro-url"></div>
    </div>
  </div>
  <script>
    const vars = window.__hyperframes?.getVariables?.() || {};
    if (vars.heading) document.getElementById('outro-heading').textContent = vars.heading;
    if (vars.subtitle) document.getElementById('outro-sub').textContent = vars.subtitle;
    if (vars.url) document.getElementById('outro-url').textContent = vars.url;

    const tl = gsap.timeline({ paused: true });
    tl.fromTo(
      '.outro-card',
      { opacity: 0, y: 24, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' },
      0.05
    ).fromTo(
      '#outro-url',
      { opacity: 0, scale: 0.9 },
      { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.6)' },
      0.35
    );
    window.__timelines['outro'] = tl;
  </script>
</template>
```
