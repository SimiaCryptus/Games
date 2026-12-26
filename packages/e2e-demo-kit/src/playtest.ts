import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { DemoPage } from "./playwrightTypes.js";

export interface DifficultyLevelMeta {
  id: string;
  label: string;
  shortLabel: string;
  rank: number;
  norm: number;
}

export const DIFFICULTY_LADDER: readonly DifficultyLevelMeta[] = [
  { id: "grade-3", label: "Grade 3", shortLabel: "G3", rank: 3, norm: 0.0 },
  { id: "grade-4", label: "Grade 4", shortLabel: "G4", rank: 4, norm: 0.1 },
  { id: "grade-5", label: "Grade 5", shortLabel: "G5", rank: 5, norm: 0.2 },
  { id: "grade-6", label: "Grade 6", shortLabel: "G6", rank: 6, norm: 0.3 },
  { id: "grade-7", label: "Grade 7", shortLabel: "G7", rank: 7, norm: 0.4 },
  { id: "grade-8", label: "Grade 8", shortLabel: "G8", rank: 8, norm: 0.5 },
  { id: "grade-9", label: "Grade 9", shortLabel: "G9", rank: 9, norm: 0.6 },
  {
    id: "grade-10",
    label: "Grade 10 (Normal)",
    shortLabel: "Normal",
    rank: 10,
    norm: 0.7,
  },
  { id: "hard", label: "Hard", shortLabel: "Hard", rank: 11, norm: 0.8 },
  {
    id: "very-hard",
    label: "Very Hard",
    shortLabel: "V. Hard",
    rank: 12,
    norm: 0.9,
  },
  { id: "insane", label: "Insane", shortLabel: "Insane", rank: 13, norm: 1.0 },
] as const;

export const DEFAULT_CALIBRATION_TIERS: readonly string[] = [
  "grade-3",
  "grade-5",
  "grade-7",
  "grade-10",
  "hard",
  "very-hard",
  "insane",
] as const;

export function getDifficultyMeta(id: string): DifficultyLevelMeta {
  const found = DIFFICULTY_LADDER.find((d) => d.id === id);
  if (found) return found;
  return {
    id,
    label: id,
    shortLabel: id,
    rank: 10,
    norm: 0.7,
  };
}

export type SkillProfileName = "novice" | "average" | "skilled";

export interface SkillProfile {
  name: SkillProfileName;
  reactionMs: number;
  jitter: number;
  lookahead: number;
  mistakeRate: number;
  thinkMs: number;
}

export const SKILL_PROFILES: Record<SkillProfileName, SkillProfile> = {
  novice: {
    name: "novice",
    reactionMs: 360,
    jitter: 0.22,
    lookahead: 1,
    mistakeRate: 0.18,
    thinkMs: 420,
  },
  average: {
    name: "average",
    reactionMs: 220,
    jitter: 0.1,
    lookahead: 2,
    mistakeRate: 0.08,
    thinkMs: 240,
  },
  skilled: {
    name: "skilled",
    reactionMs: 145,
    jitter: 0.04,
    lookahead: 3,
    mistakeRate: 0.02,
    thinkMs: 120,
  },
};

/** Deterministic mulberry32 PRNG for reproducible bot jitter & tie-breaking. */
export function createSeededRng(seed: string | number): () => number {
  let h = 2166136261 >>> 0;
  const str = String(seed);
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type GamePhase = "title" | "playing" | "paused" | "won" | "lost";

export interface PlaytestConfigSnapshot {
  difficultyId: string;
  levelOrMode?: string;
  seed?: string;
  params: Record<string, unknown>;
  shareUrl: string;
}

export interface PlaytestLiveMetrics {
  score: number;
  elapsedMs: number;
  lives?: number;
  moves?: number;
  progress?: number;
  mistakes?: number;
  custom?: Record<string, number | string | boolean>;
}

/**
 * Standard read-only observation adapter exposed on `window.__cognotikPlaytest`.
 * Games must only expose visible information (no hidden mines/words/future RNG)
 * and zero state-mutating methods.
 */
export interface CognotikPlaytestAdapter {
  version: 1;
  gameId: string;
  getConfig(): PlaytestConfigSnapshot;
  getPhase(): GamePhase;
  getMetrics(): PlaytestLiveMetrics;
  getVisibleState(): unknown;
}

export type TrialOutcome = "won" | "lost" | "timeout" | "softlock";

export interface PlaytestTrialRecord {
  gameId: string;
  difficultyId: string;
  difficultyRank: number;
  levelOrMode: string;
  seed: string;
  skillProfile: SkillProfileName;
  outcome: TrialOutcome;
  score: number;
  elapsedMs: number;
  moves: number;
  progress: number;
  mistakes: number;
  configUrl: string;
  params: Record<string, unknown>;
  custom?: Record<string, number | string | boolean>;
  timestamp: string;
}

export interface PlaytestTierStats {
  difficultyId: string;
  difficultyLabel: string;
  difficultyRank: number;
  levelOrMode: string;
  skillProfile: SkillProfileName;
  trials: number;
  wins: number;
  losses: number;
  timeouts: number;
  softlocks: number;
  winRate: number;
  winRateCiLow: number;
  winRateCiHigh: number;
  medianScore: number;
  p25Score: number;
  p75Score: number;
  meanScore: number;
  medianElapsedMs: number;
  p90ElapsedMs: number;
  meanMoves: number;
  meanProgress: number;
  meanMistakes: number;
  sampleConfigUrl: string;
  sampleSeed: string;
  sampleParams: Record<string, unknown>;
}

export type PlaytestAnomalyCode =
  | "INVERSION"
  | "PLATEAU"
  | "UNWINNABLE"
  | "SOFTLOCK"
  | "TIMEOUT"
  | "BASELINE_MISCALIBRATED";

export interface PlaytestAnomaly {
  code: PlaytestAnomalyCode;
  severity: "error" | "warning" | "info";
  difficultyId: string;
  levelOrMode?: string;
  message: string;
  metric?: string;
}

export type PlaytestScoringMode =
  | "win-rate"
  | "endless-score"
  | "completion-time";

export interface PlaytestSummary {
  schemaVersion: 1;
  gameId: string;
  gameTitle: string;
  archetype: string;
  scoringMode: PlaytestScoringMode;
  generatedAt: string;
  totalTrials: number;
  tiers: PlaytestTierStats[];
  anomalies: PlaytestAnomaly[];
  verdict: "pass" | "needs-tuning" | "fail";
  notes?: string[];
  beforeAfter?: {
    beforeLabel: string;
    afterLabel: string;
    beforeTiers: PlaytestTierStats[];
  };
}

/** Wilson score 95% confidence interval for a binomial proportion. */
export function wilsonInterval(
  wins: number,
  total: number,
  z = 1.96,
): { low: number; high: number } {
  if (total <= 0) return { low: 0, high: 0 };
  const p = wins / total;
  const z2 = z * z;
  const denom = 1 + z2 / total;
  const center = (p + z2 / (2 * total)) / denom;
  const margin =
    (z * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total * total))) / denom;
  return {
    low: Math.max(0, Math.round((center - margin) * 1000) / 1000),
    high: Math.min(1, Math.round((center + margin) * 1000) / 1000),
  };
}

function quantile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * q;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function round(v: number, digits = 3): number {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

export function buildPlaytestConfigUrl(
  baseHref: string,
  options: {
    difficultyId?: string;
    seed?: string;
    levelOrMode?: string;
    extraParams?: Record<string, string | number | boolean | undefined>;
  },
): string {
  const params = new URLSearchParams();
  if (options.difficultyId && options.difficultyId !== "grade-10") {
    params.set("difficulty", options.difficultyId);
  }
  if (options.levelOrMode && options.levelOrMode !== "default") {
    params.set("level", options.levelOrMode);
  }
  if (options.seed) {
    params.set("seed", options.seed);
  }
  if (options.extraParams) {
    for (const [k, v] of Object.entries(options.extraParams)) {
      if (v !== undefined && v !== "") {
        params.set(k, String(v));
      }
    }
  }
  const qs = params.toString();
  return qs ? `${baseHref}?${qs}` : baseHref;
}

export async function readBrowserPlaytestConfig(
  page: DemoPage,
): Promise<PlaytestConfigSnapshot | null> {
  try {
    const snap = await page.evaluate(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const adapter = (window as any).__cognotikPlaytest;
      if (!adapter || typeof adapter.getConfig !== "function") return null;
      return adapter.getConfig();
    });
    if (snap && typeof snap === "object" && typeof snap.difficultyId === "string") {
      return snap as PlaytestConfigSnapshot;
    }
    return null;
  } catch {
    return null;
  }
}

export function createStagnationWatchdog(options?: {
  maxStagnantMs?: number;
  maxTotalMs?: number;
}) {
  const maxStagnantMs = options?.maxStagnantMs ?? 12_000;
  const maxTotalMs = options?.maxTotalMs ?? 45_000;
  const startedAt = Date.now();
  let lastProgressAt = startedAt;
  let lastFingerprint = "";

  return {
    tick(fingerprint: string): "ok" | "softlock" | "timeout" {
      const now = Date.now();
      if (fingerprint !== lastFingerprint) {
        lastFingerprint = fingerprint;
        lastProgressAt = now;
      }
      if (now - startedAt >= maxTotalMs) return "timeout";
      if (now - lastProgressAt >= maxStagnantMs) return "softlock";
      return "ok";
    },
    elapsedMs(): number {
      return Date.now() - startedAt;
    },
  };
}

export function summarizePlaytestTrials(
  trials: readonly PlaytestTrialRecord[],
  meta: {
    gameId: string;
    gameTitle: string;
    archetype: string;
    scoringMode?: PlaytestScoringMode;
    notes?: string[];
    beforeAfter?: PlaytestSummary["beforeAfter"];
  },
): PlaytestSummary {
  const scoringMode: PlaytestScoringMode = meta.scoringMode ?? "win-rate";
  const groups = new Map<string, PlaytestTrialRecord[]>();

  for (const t of trials) {
    const key = `${t.levelOrMode}::${t.skillProfile}::${t.difficultyId}`;
    const list = groups.get(key) ?? [];
    list.push(t);
    groups.set(key, list);
  }

  const tiers: PlaytestTierStats[] = [];
  for (const list of groups.values()) {
    const sample = list[0];
    const diffMeta = getDifficultyMeta(sample.difficultyId);
    const n = list.length;
    const wins = list.filter((t) => t.outcome === "won").length;
    const losses = list.filter((t) => t.outcome === "lost").length;
    const timeouts = list.filter((t) => t.outcome === "timeout").length;
    const softlocks = list.filter((t) => t.outcome === "softlock").length;
    const winRate = n > 0 ? round(wins / n, 3) : 0;
    const ci = wilsonInterval(wins, n);

    const scores = list.map((t) => t.score).sort((a, b) => a - b);
    const times = list.map((t) => t.elapsedMs).sort((a, b) => a - b);
    const meanScore =
      scores.reduce((acc, v) => acc + v, 0) / Math.max(1, scores.length);
    const meanMoves =
      list.reduce((acc, t) => acc + t.moves, 0) / Math.max(1, n);
    const meanProgress =
      list.reduce((acc, t) => acc + t.progress, 0) / Math.max(1, n);
    const meanMistakes =
      list.reduce((acc, t) => acc + t.mistakes, 0) / Math.max(1, n);

    tiers.push({
      difficultyId: sample.difficultyId,
      difficultyLabel: diffMeta.label,
      difficultyRank: diffMeta.rank,
      levelOrMode: sample.levelOrMode,
      skillProfile: sample.skillProfile,
      trials: n,
      wins,
      losses,
      timeouts,
      softlocks,
      winRate,
      winRateCiLow: ci.low,
      winRateCiHigh: ci.high,
      medianScore: round(quantile(scores, 0.5), 1),
      p25Score: round(quantile(scores, 0.25), 1),
      p75Score: round(quantile(scores, 0.75), 1),
      meanScore: round(meanScore, 1),
      medianElapsedMs: Math.round(quantile(times, 0.5)),
      p90ElapsedMs: Math.round(quantile(times, 0.9)),
      meanMoves: round(meanMoves, 1),
      meanProgress: round(meanProgress, 3),
      meanMistakes: round(meanMistakes, 2),
      sampleConfigUrl: sample.configUrl,
      sampleSeed: sample.seed,
      sampleParams: sample.params,
    });
  }

  tiers.sort((a, b) => {
    if (a.levelOrMode !== b.levelOrMode) {
      return a.levelOrMode.localeCompare(b.levelOrMode);
    }
    if (a.skillProfile !== b.skillProfile) {
      return a.skillProfile.localeCompare(b.skillProfile);
    }
    return a.difficultyRank - b.difficultyRank;
  });

  const anomalies: PlaytestAnomaly[] = [];

  // Group tiers by (levelOrMode, skillProfile) to run ladder checks
  const ladders = new Map<string, PlaytestTierStats[]>();
  for (const t of tiers) {
    const k = `${t.levelOrMode}::${t.skillProfile}`;
    const arr = ladders.get(k) ?? [];
    arr.push(t);
    ladders.set(k, arr);

    if (t.softlocks > 0) {
      anomalies.push({
        code: "SOFTLOCK",
        severity: "error",
        difficultyId: t.difficultyId,
        levelOrMode: t.levelOrMode,
        metric: `${t.softlocks}/${t.trials} softlocks`,
        message: `${t.difficultyLabel} (${t.levelOrMode}) triggered ${t.softlocks} stagnation softlock(s).`,
      });
    }
    if (t.timeouts > Math.max(1, Math.floor(t.trials * 0.4))) {
      anomalies.push({
        code: "TIMEOUT",
        severity: "warning",
        difficultyId: t.difficultyId,
        levelOrMode: t.levelOrMode,
        metric: `${t.timeouts}/${t.trials} timeouts`,
        message: `${t.difficultyLabel} (${t.levelOrMode}) timed out in ${t.timeouts}/${t.trials} trials.`,
      });
    }
    if (
      scoringMode === "win-rate" &&
      t.skillProfile === "skilled" &&
      t.trials >= 3 &&
      t.wins === 0
    ) {
      anomalies.push({
        code: "UNWINNABLE",
        severity: "error",
        difficultyId: t.difficultyId,
        levelOrMode: t.levelOrMode,
        metric: `0/${t.trials} wins (skilled)`,
        message: `${t.difficultyLabel} appears unwinnable: skilled bot achieved 0/${t.trials} wins.`,
      });
    }
    if (
      scoringMode === "win-rate" &&
      t.skillProfile === "average" &&
      t.difficultyId === "grade-10" &&
      t.trials >= 5 &&
      (t.winRate < 0.25 || t.winRate > 0.96)
    ) {
      anomalies.push({
        code: "BASELINE_MISCALIBRATED",
        severity: "warning",
        difficultyId: t.difficultyId,
        levelOrMode: t.levelOrMode,
        metric: `${Math.round(t.winRate * 100)}% win rate`,
        message: `Grade 10 (Normal) average-bot win rate is ${Math.round(t.winRate * 100)}% (target 60–75%).`,
      });
    }
  }

  for (const ladder of ladders.values()) {
    for (let i = 1; i < ladder.length; i += 1) {
      const prev = ladder[i - 1];
      const curr = ladder[i];
      if (scoringMode === "win-rate") {
        // Higher difficulty should not have substantially higher win rate
        if (curr.winRate - prev.winRate > 0.15) {
          anomalies.push({
            code: "INVERSION",
            severity: "warning",
            difficultyId: curr.difficultyId,
            levelOrMode: curr.levelOrMode,
            metric: `${Math.round(prev.winRate * 100)}% → ${Math.round(curr.winRate * 100)}%`,
            message: `Non-monotonic win rate: ${curr.difficultyLabel} (${Math.round(curr.winRate * 100)}%) was easier than ${prev.difficultyLabel} (${Math.round(prev.winRate * 100)}%).`,
          });
        }
        // Check flat plateau if both have identical win rate and nearly identical score/time
        const timeDiff =
          Math.abs(curr.medianElapsedMs - prev.medianElapsedMs) /
          Math.max(1000, prev.medianElapsedMs);
        const scoreDiff =
          Math.abs(curr.medianScore - prev.medianScore) /
          Math.max(10, Math.abs(prev.medianScore));
        if (
          Math.abs(curr.winRate - prev.winRate) < 0.02 &&
          timeDiff < 0.06 &&
          scoreDiff < 0.06 &&
          prev.winRate > 0.05 &&
          prev.winRate < 0.95
        ) {
          anomalies.push({
            code: "PLATEAU",
            severity: "info",
            difficultyId: curr.difficultyId,
            levelOrMode: curr.levelOrMode,
            message: `${prev.difficultyLabel} and ${curr.difficultyLabel} produced nearly identical outcomes (possible flat plateau).`,
          });
        }
      } else if (scoringMode === "completion-time") {
        if (
          prev.medianElapsedMs > 0 &&
          curr.medianElapsedMs < prev.medianElapsedMs * 0.8
        ) {
          anomalies.push({
            code: "INVERSION",
            severity: "warning",
            difficultyId: curr.difficultyId,
            levelOrMode: curr.levelOrMode,
            metric: `${(prev.medianElapsedMs / 1000).toFixed(1)}s → ${(curr.medianElapsedMs / 1000).toFixed(1)}s`,
            message: `Non-monotonic clear time: ${curr.difficultyLabel} cleared faster than ${prev.difficultyLabel}.`,
          });
        }
      }
    }
  }

  const hasError = anomalies.some((a) => a.severity === "error");
  const hasWarning = anomalies.some((a) => a.severity === "warning");
  const verdict: PlaytestSummary["verdict"] = hasError
    ? "fail"
    : hasWarning
      ? "needs-tuning"
      : "pass";

  return {
    schemaVersion: 1,
    gameId: meta.gameId,
    gameTitle: meta.gameTitle,
    archetype: meta.archetype,
    scoringMode,
    generatedAt: new Date().toISOString(),
    totalTrials: trials.length,
    tiers,
    anomalies,
    verdict,
    ...(meta.notes ? { notes: meta.notes } : {}),
    ...(meta.beforeAfter ? { beforeAfter: meta.beforeAfter } : {}),
  };
}

export function writePlaytestArtifacts(
  outDir: string,
  trials: readonly PlaytestTrialRecord[],
  summary: PlaytestSummary,
): { resultsPath: string; summaryPath: string } {
  mkdirSync(outDir, { recursive: true });
  const resultsPath = path.join(outDir, "results.jsonl");
  const summaryPath = path.join(outDir, "summary.json");
  const jsonl = trials.map((t) => JSON.stringify(t)).join("\n") + (trials.length ? "\n" : "");
  writeFileSync(resultsPath, jsonl, "utf8");
  writeFileSync(summaryPath, JSON.stringify(summary, null, 2) + "\n", "utf8");
  return { resultsPath, summaryPath };
}

export function readPlaytestSummary(filePath: string): PlaytestSummary {
  return JSON.parse(readFileSync(filePath, "utf8")) as PlaytestSummary;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Render zero-dependency inline SVG charts (Win Rate / Score & Median Time vs. Difficulty)
 * styled via demo.css / ThemeCAD custom properties.
 */
export function renderPlaytestSvgCharts(summary: PlaytestSummary): string {
  // Pick primary skill profile ('average' if present, else first available)
  const primarySkill = summary.tiers.some((t) => t.skillProfile === "average")
    ? "average"
    : (summary.tiers[0]?.skillProfile ?? "average");
  const primaryMode = summary.tiers.find((t) => t.skillProfile === primarySkill)?.levelOrMode ?? "default";
  const series = summary.tiers
    .filter((t) => t.skillProfile === primarySkill && t.levelOrMode === primaryMode)
    .sort((a, b) => a.difficultyRank - b.difficultyRank);

  if (series.length === 0) return "";

  const width = 520;
  const height = 230;
  const padL = 52;
  const padR = 20;
  const padT = 28;
  const padB = 42;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xFor = (i: number) =>
    series.length === 1
      ? padL + plotW / 2
      : padL + (i / (series.length - 1)) * plotW;

  // Chart 1: Win Rate (%) or Median Score
  const isWinRate = summary.scoringMode === "win-rate";
  const maxVal1 = isWinRate
    ? 100
    : Math.max(10, ...series.map((s) => Math.max(s.p75Score, s.medianScore))) * 1.15;
  const y1For = (v: number) => padT + plotH - (Math.min(maxVal1, Math.max(0, v)) / maxVal1) * plotH;

  const pts1 = series.map((s, i) => {
    const val = isWinRate ? s.winRate * 100 : s.medianScore;
    return { x: xFor(i), y: y1For(val), val, s };
  });
  const polyline1 = pts1.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const ciBars = isWinRate
    ? pts1
        .map((p) => {
          const yLo = y1For(p.s.winRateCiLow * 100);
          const yHi = y1For(p.s.winRateCiHigh * 100);
          return `<line x1="${p.x.toFixed(1)}" y1="${yLo.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${yHi.toFixed(1)}" stroke="var(--color-brand)" stroke-opacity="0.45" stroke-width="2" />`;
        })
        .join("")
    : "";

  const beforeOverlay = summary.beforeAfter
    ? (() => {
        const beforePts = series
          .map((s, i) => {
            const match = summary.beforeAfter!.beforeTiers.find(
              (b) =>
                b.difficultyId === s.difficultyId &&
                b.skillProfile === s.skillProfile &&
                b.levelOrMode === s.levelOrMode,
            );
            if (!match) return null;
            const val = isWinRate ? match.winRate * 100 : match.medianScore;
            return `${xFor(i).toFixed(1)},${y1For(val).toFixed(1)}`;
          })
          .filter(Boolean)
          .join(" ");
        return beforePts
          ? `<polyline fill="none" stroke="var(--color-text-muted)" stroke-width="2" stroke-dasharray="5 4" points="${beforePts}" />`
          : "";
      })()
    : "";

  const chart1Svg = [
    `<svg class="playtest-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(isWinRate ? "Win rate by difficulty" : "Median score by difficulty")}">`,
    `  <text x="${padL}" y="18" fill="var(--color-text-strong)" font-size="13" font-weight="600">${escapeXml(isWinRate ? `Win Rate (%) — ${primarySkill} bot` : `Median Score — ${primarySkill} bot`)}</text>`,
    ...[0, 0.25, 0.5, 0.75, 1].map((frac) => {
      const y = padT + plotH * (1 - frac);
      const label = isWinRate ? `${Math.round(frac * 100)}%` : `${Math.round(frac * maxVal1)}`;
      return `  <line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="var(--color-border-subtle)" stroke-dasharray="2 3" /><text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--color-text-muted)" font-size="10">${label}</text>`;
    }),
    `  ${beforeOverlay}`,
    `  ${ciBars}`,
    `  <polyline fill="none" stroke="var(--color-brand)" stroke-width="2.5" points="${polyline1}" />`,
    ...pts1.map(
      (p) =>
        `  <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="var(--color-brand)" /><text x="${p.x.toFixed(1)}" y="${(height - 14).toFixed(1)}" text-anchor="middle" fill="var(--color-text-muted)" font-size="10">${escapeXml(getDifficultyMeta(p.s.difficultyId).shortLabel)}</text>`,
    ),
    `</svg>`,
  ].join("\n");

  // Chart 2: Median Elapsed Time (seconds)
  const maxTimeSec = Math.max(
    5,
    ...series.map((s) => s.medianElapsedMs / 1000),
  ) * 1.2;
  const y2For = (sec: number) =>
    padT + plotH - (Math.min(maxTimeSec, Math.max(0, sec)) / maxTimeSec) * plotH;
  const pts2 = series.map((s, i) => {
    const sec = s.medianElapsedMs / 1000;
    return { x: xFor(i), y: y2For(sec), sec, s };
  });
  const polyline2 = pts2.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const chart2Svg = [
    `<svg class="playtest-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Median round duration by difficulty">`,
    `  <text x="${padL}" y="18" fill="var(--color-text-strong)" font-size="13" font-weight="600">${escapeXml(`Median Duration (s) — ${primarySkill} bot`)}</text>`,
    ...[0, 0.25, 0.5, 0.75, 1].map((frac) => {
      const y = padT + plotH * (1 - frac);
      const label = `${(frac * maxTimeSec).toFixed(1)}s`;
      return `  <line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="var(--color-border-subtle)" stroke-dasharray="2 3" /><text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--color-text-muted)" font-size="10">${label}</text>`;
    }),
    `  <polyline fill="none" stroke="var(--color-accent)" stroke-width="2.5" points="${polyline2}" />`,
    ...pts2.map(
      (p) =>
        `  <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="var(--color-accent)" /><text x="${p.x.toFixed(1)}" y="${(height - 14).toFixed(1)}" text-anchor="middle" fill="var(--color-text-muted)" font-size="10">${escapeXml(getDifficultyMeta(p.s.difficultyId).shortLabel)}</text>`,
    ),
    `</svg>`,
  ].join("\n");

  return `<div class="playtest-charts">\n${chart1Svg}\n${chart2Svg}\n</div>`;
}
