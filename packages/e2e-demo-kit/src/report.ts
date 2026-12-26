import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { DemoPage as Page } from "./playwrightTypes.js";
import {
  readBrowserPlaytestConfig,
  renderPlaytestSvgCharts,
  type PlaytestSummary,
} from "./playtest.js";
import { getTimelineForPage, type DemoTimeline } from "./timeline.js";

export interface ScreenshotConfigMeta {
  configUrl?: string;
  configLabel?: string;
  difficultyId?: string;
  levelOrMode?: string;
  seed?: string;
  params?: Record<string, unknown>;
}

export interface ReportEntry {
  kind: "note" | "narration" | "command" | "screenshot";
  text: string;
  output?: string;
  imageRelPath?: string;
  alt?: string;
  config?: ScreenshotConfigMeta;
}

export interface ReportSection {
  title: string;
  status: "passed" | "failed" | "running";
  durationMs?: number;
  entries: ReportEntry[];
}

export interface VideoMetadata {
  videoRelPath: string;
  srtRelPath: string;
  vttRelPath: string;
  ttsProvider: string;
  ttsVoice?: string;
  ttsModel?: string;
  durationSec: number;
  cueCount: number;
}

export interface EpisodeManifest {
  schemaVersion: 1;
  slug: string;
  title: string;
  projectName: string;
  generatedAt: string;
  theme?: string;
  stats: {
    sectionsTotal: number;
    sectionsPassed: number;
    sectionsFailed: number;
    screenshots: number;
  };
  video: VideoMetadata | null;
  timelineRelPath?: string;
  playtestSummary?: PlaytestSummary;
  sections: ReportSection[];
}

export interface DemoReportOptions {
  /** Output directory for this report (e.g. `demo/` or `demo/series/01-intro`) */
  demoDir: string;
  /** Root `demo/` directory where shared `demo.css`, `themes.css`, and `theme.js` live */
  demoRoot?: string;
  /** Optional episode slug (defaults to basename of `demoDir`) */
  slug?: string;
  /** Page `<title>` and `<h1>` */
  title: string;
  /** Project name shown in the footer */
  projectName?: string;
  /** Label shown above logged commands (default: "Executed command:") */
  commandLabel?: string;
  /** Optional path to the app's tokens.css to sync into `<demoRoot>/themes.css` */
  tokensCssPath?: string;
  /** If true, do not overwrite an existing `<demoRoot>/demo.css` with the package default. */
  preserveDemoCss?: boolean;
  /** Optional episode timeline for recording screenshot timestamps & emitting timeline.json links. */
  timeline?: DemoTimeline;
  /** Output image format for captured screenshots (default: "webp", overridable via DEMO_SCREENSHOT_FORMAT). */
  screenshotFormat?: "webp" | "png";
  /** Maximum width in pixels for WebP screenshots; preserves aspect ratio without upscaling (default: 1280, overridable via DEMO_SCREENSHOT_MAX_WIDTH; 0 disables resizing). */
  screenshotMaxWidth?: number;
  /** WebP encoding quality 0-100 (default: 82, overridable via DEMO_SCREENSHOT_QUALITY). */
  screenshotQuality?: number;
}

export const DEFAULT_SCREENSHOT_MAX_WIDTH = 1280;
export const DEFAULT_SCREENSHOT_QUALITY = 82;

function parsePositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function resolveScreenshotFormat(explicit?: "webp" | "png"): "webp" | "png" {
  if (explicit) return explicit;
  const env = process.env.DEMO_SCREENSHOT_FORMAT?.trim().toLowerCase();
  if (env === "png") return "png";
  return "webp";
}

/**
 * Encode a PNG screenshot buffer to a resolution-capped WebP file using ffmpeg's libwebp encoder.
 * Never upscales images narrower than `maxWidth`.
 */
export function encodeScreenshotWebp(
  pngBuffer: Buffer,
  outPath: string,
  options?: { maxWidth?: number; quality?: number },
): void {
  const maxWidth = options?.maxWidth ?? DEFAULT_SCREENSHOT_MAX_WIDTH;
  const quality = Math.max(
    1,
    Math.min(100, options?.quality ?? DEFAULT_SCREENSHOT_QUALITY),
  );
  const args = [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-f",
    "image2pipe",
    "-vcodec",
    "png",
    "-i",
    "pipe:0",
  ];
  if (maxWidth > 0) {
    args.push("-vf", `scale='min(${maxWidth},iw)':-1:flags=lanczos`);
  }
  args.push("-c:v", "libwebp", "-quality", String(quality), "-frames:v", "1", outPath);
  execFileSync("ffmpeg", args, {
    input: pngBuffer,
    stdio: ["pipe", "ignore", "pipe"],
  });
}

export const SHARED_DEMO_CSS_PATH = path.resolve(
  import.meta.dirname,
  "..",
  "assets",
  "demo.css",
);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatInlineCode(text: string): string {
  return escapeHtml(text).replace(/`([^`]+)`/g, "<code>$1</code>");
}

function toPosixRelPath(fromDir: string, targetFile: string): string {
  return path.relative(fromDir, targetFile).split(path.sep).join("/");
}

export function syncDemoThemesCss(
  demoRoot: string,
  tokensCssPath?: string,
): void {
  if (!tokensCssPath || !existsSync(tokensCssPath)) return;
  mkdirSync(demoRoot, { recursive: true });
  copyFileSync(tokensCssPath, path.join(demoRoot, "themes.css"));
}

export function syncDemoCss(
  demoRoot: string,
  options?: { preserveExisting?: boolean },
): void {
  if (!existsSync(SHARED_DEMO_CSS_PATH)) return;
  const target = path.join(demoRoot, "demo.css");
  if (options?.preserveExisting && existsSync(target)) return;
  mkdirSync(demoRoot, { recursive: true });
  copyFileSync(SHARED_DEMO_CSS_PATH, target);
}

export class DemoReport {
  readonly demoDir: string;
  readonly demoRoot: string;
  readonly slug: string;
  readonly screenshotsDir: string;
  readonly reportPath: string;
  readonly manifestPath: string;
  readonly themesCssHref: string;
  readonly cssHref: string;
  readonly themeJsHref: string;
  readonly title: string;
  readonly projectName: string;
  readonly commandLabel: string;
  readonly tokensCssPath?: string;
  readonly preserveDemoCss: boolean;
  readonly screenshotFormat: "webp" | "png";
  readonly screenshotMaxWidth: number;
  readonly screenshotQuality: number;

  private sections: ReportSection[] = [];
  private activeSection: ReportSection | null = null;
  private screenshotIndex = 0;
  private video: VideoMetadata | null = null;
  private theme: string | undefined = undefined;
  private timelineRelPath: string | undefined = undefined;
  private timeline: DemoTimeline | null = null;
  private playtestSummary: PlaytestSummary | null = null;

  constructor(options: DemoReportOptions) {
    this.timeline = options.timeline ?? null;
    this.demoDir = path.resolve(options.demoDir);
    this.demoRoot = path.resolve(options.demoRoot ?? options.demoDir);
    this.slug = options.slug ?? path.basename(this.demoDir);
    this.screenshotsDir = path.join(this.demoDir, "screenshots");
    this.reportPath = path.join(this.demoDir, "index.html");
    this.manifestPath = path.join(this.demoDir, "episode.json");
    this.themesCssHref = toPosixRelPath(
      this.demoDir,
      path.join(this.demoRoot, "themes.css"),
    );
    this.cssHref = toPosixRelPath(
      this.demoDir,
      path.join(this.demoRoot, "demo.css"),
    );
    this.themeJsHref = toPosixRelPath(
      this.demoDir,
      path.join(this.demoRoot, "theme.js"),
    );
    this.title = options.title;
    this.projectName = options.projectName ?? "Playwright Demo";
    this.commandLabel = options.commandLabel ?? "Executed command:";
    this.tokensCssPath = options.tokensCssPath;
    this.preserveDemoCss = options.preserveDemoCss ?? false;
    this.screenshotFormat = resolveScreenshotFormat(options.screenshotFormat);
    this.screenshotMaxWidth =
      options.screenshotMaxWidth ??
      parsePositiveIntEnv(
        "DEMO_SCREENSHOT_MAX_WIDTH",
        DEFAULT_SCREENSHOT_MAX_WIDTH,
      );
    this.screenshotQuality =
      options.screenshotQuality ??
      parsePositiveIntEnv("DEMO_SCREENSHOT_QUALITY", DEFAULT_SCREENSHOT_QUALITY);
  }

  init(): void {
    rmSync(this.screenshotsDir, { recursive: true, force: true });
    mkdirSync(this.screenshotsDir, { recursive: true });
    this.video = null;
  }

  setTheme(theme?: string): void {
    this.theme = theme && theme !== "system" ? theme : undefined;
  }

  setVideo(video: VideoMetadata): void {
    this.video = video;
  }

  setTimeline(timeline: DemoTimeline | null): void {
    this.timeline = timeline;
  }

  setTimelineFile(relPath?: string): void {
    this.timelineRelPath = relPath;
  }

  attachPlaytestSummary(summary: PlaytestSummary): void {
    this.playtestSummary = summary;
  }

  startSection(title: string): ReportSection {
    if (this.activeSection && this.activeSection.status === "running") {
      this.endSection("passed");
    }
    const section: ReportSection = {
      title,
      status: "running",
      entries: [],
    };
    this.sections.push(section);
    this.activeSection = section;
    this.timeline?.startSection(title);
    return section;
  }

  endSection(status: "passed" | "failed", durationMs?: number): void {
    if (!this.activeSection) return;
    this.activeSection.status = status;
    this.activeSection.durationMs = durationMs;
    this.activeSection = null;
    this.timeline?.endSection(status, durationMs);
  }

  log(text: string): void {
    if (!this.activeSection) {
      this.startSection("General");
    }
    this.activeSection!.entries.push({ kind: "note", text });
  }

  logNarration(text: string): void {
    if (!this.activeSection) {
      this.startSection("General");
    }
    this.activeSection!.entries.push({ kind: "narration", text });
  }

  logCommand(command: string, output?: string): void {
    if (!this.activeSection) {
      this.startSection("General");
    }
    this.activeSection!.entries.push({
      kind: "command",
      text: command,
      output: output?.trim(),
    });
  }

  async capture(
    page: Page,
    slug: string,
    narrative: string,
    options?: { fullPage?: boolean; config?: ScreenshotConfigMeta },
  ): Promise<string> {
    if (!this.activeSection) {
      this.startSection("General");
    }
    this.screenshotIndex += 1;
    const prefix = String(this.screenshotIndex).padStart(2, "0");
    const safeSlug = slug
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-|-$/g, "");
    const ext = this.screenshotFormat === "png" ? "png" : "webp";
    const filename = `${prefix}-${safeSlug}.${ext}`;
    const absPath = path.join(this.screenshotsDir, filename);
    const relPath = `screenshots/${filename}`;

    // Hide the demo cursor overlay during static screenshots so captures stay clean
    await page
      .evaluate(() => {
        const el = document.getElementById("demo-cursor-layer");
        if (el) el.style.display = "none";
      })
      .catch(() => {});

    const tl = this.timeline ?? getTimelineForPage(page);
    const captureMs = tl?.nowMs() ?? 0;
    await tl?.syncViewport(page);

    try {
      if (ext === "webp") {
        const pngBuffer = await page.screenshot({
          fullPage: options?.fullPage ?? true,
        });
        encodeScreenshotWebp(pngBuffer, absPath, {
          maxWidth: this.screenshotMaxWidth,
          quality: this.screenshotQuality,
        });
      } else {
        await page.screenshot({
          path: absPath,
          fullPage: options?.fullPage ?? true,
        });
      }
    } finally {
      await page
        .evaluate(() => {
          const el = document.getElementById("demo-cursor-layer");
          if (el) el.style.display = "";
        })
        .catch(() => {});
    }

    tl?.recordEvent({
      kind: "screenshot",
      label: safeSlug,
      startMs: captureMs,
      endMs: tl.nowMs(),
      data: {
        slug: safeSlug,
        narrative,
        imageRelPath: relPath,
        index: this.screenshotIndex,
      },
    });

    let resolvedConfig: ScreenshotConfigMeta | undefined = options?.config;
    if (!resolvedConfig) {
      const liveCfg = await readBrowserPlaytestConfig(page);
      if (liveCfg) {
        resolvedConfig = {
          configUrl: liveCfg.shareUrl,
          difficultyId: liveCfg.difficultyId,
          levelOrMode: liveCfg.levelOrMode,
          seed: liveCfg.seed,
          params: liveCfg.params,
        };
      }
    }

    this.activeSection!.entries.push({
      kind: "screenshot",
      text: narrative,
      imageRelPath: relPath,
      alt: narrative,
      ...(resolvedConfig ? { config: resolvedConfig } : {}),
    });

    return absPath;
  }

  write(): string {
    mkdirSync(this.demoDir, { recursive: true });
    syncDemoCss(this.demoRoot, { preserveExisting: this.preserveDemoCss });
    syncDemoThemesCss(this.demoRoot, this.tokensCssPath);
    const hasThemesCss = existsSync(path.join(this.demoRoot, "themes.css"));
    const hasThemeJs = existsSync(path.join(this.demoRoot, "theme.js"));

    if (this.activeSection && this.activeSection.status === "running") {
      this.endSection("passed");
    }
    const now = new Date().toISOString();
    const total = this.sections.length;
    const passed = this.sections.filter((s) => s.status === "passed").length;
    const failed = this.sections.filter((s) => s.status === "failed").length;

    const manifest: EpisodeManifest = {
      schemaVersion: 1,
      slug: this.slug,
      title: this.title,
      projectName: this.projectName,
      generatedAt: now,
      theme: this.theme,
      stats: {
        sectionsTotal: total,
        sectionsPassed: passed,
        sectionsFailed: failed,
        screenshots: this.screenshotIndex,
      },
      video: this.video,
      ...(this.timelineRelPath ? { timelineRelPath: this.timelineRelPath } : {}),
      ...(this.playtestSummary ? { playtestSummary: this.playtestSummary } : {}),
      sections: this.sections,
    };
    writeFileSync(
      this.manifestPath,
      JSON.stringify(manifest, null, 2) + "\n",
      "utf8",
    );

    const isSeriesEpisode = this.demoDir.startsWith(
      path.join(this.demoRoot, "series") + path.sep,
    );
    const hasOverview = existsSync(path.join(this.demoRoot, "index.html"));
    const navHtml = isSeriesEpisode
      ? hasOverview
        ? `<nav class="breadcrumbs"><a href="../../">Suite Overview</a> / <a href="../">Demo Series</a></nav>`
        : `<nav class="breadcrumbs"><a href="../">Demo Series</a></nav>`
      : `<nav class="breadcrumbs"><a href="series/">Demo Video Series</a></nav>`;

    const metaTags: string[] = [];
    if (this.video) {
      metaTags.push(
        `  <meta name="demo-duration" content="${this.video.durationSec.toFixed(1)}s" />`,
      );
      metaTags.push(
        `  <meta name="demo-tts-provider" content="${escapeHtml(this.video.ttsProvider)}" />`,
      );
      metaTags.push(
        `  <meta name="demo-cue-count" content="${this.video.cueCount}" />`,
      );
    }
    if (this.timelineRelPath) {
      metaTags.push(
        `  <meta name="demo-timeline" content="${escapeHtml(this.timelineRelPath)}" />`,
      );
    }

    const metaItems: string[] = [
      `<li><strong>Generated:</strong> ${escapeHtml(now)}</li>`,
      `<li><strong>Tests:</strong> ${passed}/${total} passed${failed > 0 ? `, ${failed} failed` : ""}</li>`,
      `<li><strong>Screenshots:</strong> ${this.screenshotIndex}</li>`,
    ];
    if (this.timelineRelPath) {
      metaItems.push(
        `<li><strong>Timeline Metadata:</strong> <a href="${escapeHtml(this.timelineRelPath)}">${escapeHtml(this.timelineRelPath)}</a></li>`,
      );
    }
    if (this.video) {
      metaItems.push(
        `<li><strong>Video:</strong> <a href="${escapeHtml(this.video.videoRelPath)}">${escapeHtml(this.video.videoRelPath)}</a> (${this.video.durationSec.toFixed(1)}s, ${this.video.cueCount} cues via <code>${escapeHtml(this.video.ttsProvider)}</code>)</li>`,
      );
      metaItems.push(
        `<li><strong>Subtitles:</strong> <a href="${escapeHtml(this.video.srtRelPath)}">SRT</a> / <a href="${escapeHtml(this.video.vttRelPath)}">VTT</a></li>`,
      );
    }

    const videoSection = this.video
      ? [
          `    <section class="video-section">`,
          `      <h2>Narrated Video</h2>`,
          `      <video class="video-player" controls preload="metadata" src="${escapeHtml(this.video.videoRelPath)}">`,
          `        <track kind="subtitles" srclang="en" label="English" src="${escapeHtml(this.video.vttRelPath)}" />`,
          `      </video>`,
          `      <p class="video-links">Download: <a href="${escapeHtml(this.video.videoRelPath)}">${escapeHtml(this.video.videoRelPath)}</a> · Subtitles: <a href="${escapeHtml(this.video.srtRelPath)}">${escapeHtml(this.video.srtRelPath)}</a> / <a href="${escapeHtml(this.video.vttRelPath)}">${escapeHtml(this.video.vttRelPath)}</a></p>`,
          `    </section>`,
        ].join("\n")
      : "";

    const formatParamPills = (
      params?: Record<string, unknown>,
      extra?: { difficultyId?: string; levelOrMode?: string; seed?: string },
    ): string => {
      const pills: string[] = [];
      if (extra?.difficultyId) {
        pills.push(`<span class="param-pill">difficulty=${escapeHtml(extra.difficultyId)}</span>`);
      }
      if (extra?.levelOrMode && extra.levelOrMode !== "default") {
        pills.push(`<span class="param-pill">level=${escapeHtml(extra.levelOrMode)}</span>`);
      }
      if (extra?.seed) {
        pills.push(`<span class="param-pill">seed=${escapeHtml(extra.seed)}</span>`);
      }
      if (params) {
        const keys = Object.keys(params).slice(0, 6);
        for (const k of keys) {
          const v = params[k];
          if (v === undefined || v === null || typeof v === "object") continue;
          pills.push(`<span class="param-pill">${escapeHtml(k)}=${escapeHtml(String(v))}</span>`);
        }
      }
      return pills.join(" ");
    };

    const playtestSection = this.playtestSummary
      ? (() => {
          const s = this.playtestSummary!;
          const verdictLabel =
            s.verdict === "pass"
              ? "CALIBRATED (PASS)"
              : s.verdict === "needs-tuning"
                ? "NEEDS TUNING"
                : "CALIBRATION ISSUES (FAIL)";
          const anomalyHtml = s.anomalies.length
            ? [
                `      <h3>Detected Calibration Anomalies (${s.anomalies.length})</h3>`,
                `      <ul class="playtest-anomalies">`,
                ...s.anomalies.map(
                  (a) =>
                    `        <li class="playtest-anomaly ${escapeHtml(a.severity)}"><strong>[${escapeHtml(a.code)}]</strong> ${escapeHtml(a.message)}${a.metric ? ` <code>${escapeHtml(a.metric)}</code>` : ""}</li>`,
                ),
                `      </ul>`,
              ].join("\n")
            : `      <p class="report-note">No monotonicity inversions, unwinnable cliffs, or softlocks detected across ${s.totalTrials} simulated trials.</p>`;

          const tierRows = s.tiers
            .map((t) => {
              const wrPct = `${Math.round(t.winRate * 100)}%`;
              const ciPct = `${Math.round(t.winRateCiLow * 100)}–${Math.round(t.winRateCiHigh * 100)}%`;
              const playHref = t.sampleConfigUrl
                ? `<a class="play-config-btn" href="${escapeHtml(t.sampleConfigUrl)}" target="_blank" rel="noopener">Play Config</a>`
                : "—";
              return [
                `          <tr>`,
                `            <td><strong>${escapeHtml(t.difficultyLabel)}</strong></td>`,
                `            <td><code>${escapeHtml(t.skillProfile)}</code></td>`,
                `            <td>${t.trials}</td>`,
                `            <td>${wrPct} <small>(${ciPct})</small></td>`,
                `            <td>${t.medianScore}</td>`,
                `            <td>${(t.medianElapsedMs / 1000).toFixed(1)}s</td>`,
                `            <td>${Math.round(t.meanProgress * 100)}%</td>`,
                `            <td>${t.softlocks}</td>`,
                `            <td>${playHref}</td>`,
                `          </tr>`,
              ].join("\n");
            })
            .join("\n");

          const notesHtml = s.notes?.length
            ? s.notes
                .map((n) => `      <p class="report-note">${formatInlineCode(n)}</p>`)
                .join("\n")
            : "";

          return [
            `    <section class="playtest-summary">`,
            `      <h2>Empirical Difficulty Analysis</h2>`,
            `      <div class="playtest-verdict ${escapeHtml(s.verdict)}">`,
            `        <strong>Verdict:</strong> <span class="status-badge ${s.verdict === "fail" ? "failed" : "passed"}">${verdictLabel}</span> · <strong>Archetype:</strong> ${escapeHtml(s.archetype)} · <strong>Total Trials:</strong> ${s.totalTrials}`,
            `      </div>`,
            notesHtml,
            renderPlaytestSvgCharts(s),
            anomalyHtml,
            `      <h3>Difficulty Ladder Telemetry</h3>`,
            `      <table class="episode-table">`,
            `        <thead>`,
            `          <tr>`,
            `            <th>Difficulty</th>`,
            `            <th>Bot Skill</th>`,
            `            <th>Trials</th>`,
            `            <th>Win Rate (95% CI)</th>`,
            `            <th>Median Score</th>`,
            `            <th>Median Time</th>`,
            `            <th>Avg Progress</th>`,
            `            <th>Softlocks</th>`,
            `            <th>Live Config</th>`,
            `          </tr>`,
            `        </thead>`,
            `        <tbody>`,
            tierRows,
            `        </tbody>`,
            `      </table>`,
            `    </section>`,
          ]
            .filter(Boolean)
            .join("\n");
        })()
      : "";

    let hasCopyBtn = false;
    const sectionBlocks = this.sections.map((section, idx) => {
      const badge =
        section.status === "passed"
          ? "PASS"
          : section.status === "failed"
            ? "FAIL"
            : "RUNNING";
      const duration =
        section.durationMs !== undefined
          ? ` (${(section.durationMs / 1000).toFixed(1)}s)`
          : "";

      const entryHtml = section.entries.map((entry) => {
        if (entry.kind === "note") {
          return `        <p class="report-note">${formatInlineCode(entry.text)}</p>`;
        }
        if (entry.kind === "narration") {
          return `        <blockquote class="narration-quote">${formatInlineCode(entry.text)}</blockquote>`;
        }
        if (entry.kind === "command") {
          const snippet = entry.output
            ? entry.output.split("\n").slice(0, 16).join("\n")
            : "";
          return [
            `        <div class="command-block">`,
            `          <div class="command-label">${escapeHtml(this.commandLabel)} <code>${escapeHtml(entry.text)}</code></div>`,
            snippet
              ? `          <pre><code>${escapeHtml(snippet)}</code></pre>`
              : "",
            `        </div>`,
          ]
            .filter(Boolean)
            .join("\n");
        }
        if (entry.kind === "screenshot" && entry.imageRelPath) {
          const cfg = entry.config;
          let actionBar = "";
          if (cfg && (cfg.configUrl || cfg.params || cfg.difficultyId)) {
            hasCopyBtn = true;
            const payload = JSON.stringify({
              difficultyId: cfg.difficultyId,
              levelOrMode: cfg.levelOrMode,
              seed: cfg.seed,
              url: cfg.configUrl,
              params: cfg.params,
            });
            const playBtn = cfg.configUrl
              ? `<a class="play-config-btn" href="${escapeHtml(cfg.configUrl)}" target="_blank" rel="noopener">${escapeHtml(cfg.configLabel ?? "Play This Config")}</a>`
              : "";
            const pills = formatParamPills(cfg.params, {
              difficultyId: cfg.difficultyId,
              levelOrMode: cfg.levelOrMode,
              seed: cfg.seed,
            });
            const copyBtn = `<button type="button" class="copy-config-btn" data-config="${escapeHtml(payload)}">Copy Config</button>`;
            actionBar = `          <div class="config-action-bar">${playBtn} ${copyBtn} ${pills}</div>`;
          }
          return [
            `        <figure class="screenshot-card">`,
            `          <figcaption>${formatInlineCode(entry.text)}</figcaption>`,
            `          <img src="${escapeHtml(entry.imageRelPath)}" alt="${escapeHtml(entry.alt ?? entry.text)}" loading="lazy" />`,
            actionBar,
            `        </figure>`,
          ]
            .filter(Boolean)
            .join("\n");
        }
        return "";
      });

      return [
        `    <section class="report-section">`,
        `      <h2>${idx + 1}. ${escapeHtml(section.title)} <span class="status-badge ${section.status}">${badge}${escapeHtml(duration)}</span></h2>`,
        entryHtml.filter(Boolean).join("\n"),
        `    </section>`,
      ].join("\n");
    });

    const copyScriptHtml = hasCopyBtn
      ? `  <script>document.addEventListener("click",function(e){var b=e.target&&e.target.closest&&e.target.closest(".copy-config-btn");if(!b)return;var d=b.getAttribute("data-config")||"";if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(d).then(function(){var o=b.textContent;b.textContent="Copied!";setTimeout(function(){b.textContent=o;},1400);});}});</script>`
      : "";

    const themeAttr = this.theme
      ? ` data-theme="${escapeHtml(this.theme)}" data-default-theme="${escapeHtml(this.theme)}"`
      : ` data-default-theme="system"`;

    const themePickerHtml = hasThemeJs
      ? `<label class="theme-picker">Theme <select id="demo-theme-select" aria-label="Color theme"></select></label>`
      : "";

    const html = [
      `<!DOCTYPE html>`,
      `<html lang="en"${themeAttr}>`,
      `<head>`,
      `  <meta charset="utf-8" />`,
      `  <meta name="viewport" content="width=device-width, initial-scale=1" />`,
      `  <title>${escapeHtml(this.title)}</title>`,
      ...metaTags,
      hasThemesCss
        ? `  <link rel="stylesheet" href="${escapeHtml(this.themesCssHref)}" />`
        : "",
      `  <link rel="stylesheet" href="${escapeHtml(this.cssHref)}" />`,
      hasThemeJs
        ? `  <script src="${escapeHtml(this.themeJsHref)}"></script>`
        : "",
      `</head>`,
      `<body>`,
      `  <header class="site-header">`,
      `    <div class="site-header-inner">`,
      `      <div class="site-header-top">`,
      `        ${navHtml}`,
      `        ${themePickerHtml}`,
      `      </div>`,
      `      <h1>${escapeHtml(this.title)}</h1>`,
      `      <ul class="meta-list">`,
      ...metaItems.map((item) => `        ${item}`),
      `      </ul>`,
      `    </div>`,
      `  </header>`,
      `  <main>`,
      videoSection,
      playtestSection,
      ...sectionBlocks,
      `  </main>`,
      `  <footer class="site-footer">Generated by <code>${escapeHtml(this.projectName)}</code> Playwright demo suite.</footer>`,
      copyScriptHtml,
      `</body>`,
      `</html>`,
      ``,
    ]
      .filter((line) => line !== "")
      .join("\n");

    writeFileSync(this.reportPath, html + "\n", "utf8");
    return this.reportPath;
  }
}
