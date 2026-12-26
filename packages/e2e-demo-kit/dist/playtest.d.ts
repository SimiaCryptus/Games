import type { DemoPage } from "./playwrightTypes.js";
export interface DifficultyLevelMeta {
    id: string;
    label: string;
    shortLabel: string;
    rank: number;
    norm: number;
}
export declare const DIFFICULTY_LADDER: readonly DifficultyLevelMeta[];
export declare const DEFAULT_CALIBRATION_TIERS: readonly string[];
export declare function getDifficultyMeta(id: string): DifficultyLevelMeta;
export type SkillProfileName = "novice" | "average" | "skilled";
export interface SkillProfile {
    name: SkillProfileName;
    reactionMs: number;
    jitter: number;
    lookahead: number;
    mistakeRate: number;
    thinkMs: number;
}
export declare const SKILL_PROFILES: Record<SkillProfileName, SkillProfile>;
/** Deterministic mulberry32 PRNG for reproducible bot jitter & tie-breaking. */
export declare function createSeededRng(seed: string | number): () => number;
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
export type PlaytestAnomalyCode = "INVERSION" | "PLATEAU" | "UNWINNABLE" | "SOFTLOCK" | "TIMEOUT" | "BASELINE_MISCALIBRATED";
export interface PlaytestAnomaly {
    code: PlaytestAnomalyCode;
    severity: "error" | "warning" | "info";
    difficultyId: string;
    levelOrMode?: string;
    message: string;
    metric?: string;
}
export type PlaytestScoringMode = "win-rate" | "endless-score" | "completion-time";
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
export declare function wilsonInterval(wins: number, total: number, z?: number): {
    low: number;
    high: number;
};
export declare function buildPlaytestConfigUrl(baseHref: string, options: {
    difficultyId?: string;
    seed?: string;
    levelOrMode?: string;
    extraParams?: Record<string, string | number | boolean | undefined>;
}): string;
export declare function readBrowserPlaytestConfig(page: DemoPage): Promise<PlaytestConfigSnapshot | null>;
export declare function createStagnationWatchdog(options?: {
    maxStagnantMs?: number;
    maxTotalMs?: number;
}): {
    tick(fingerprint: string): "ok" | "softlock" | "timeout";
    elapsedMs(): number;
};
export declare function summarizePlaytestTrials(trials: readonly PlaytestTrialRecord[], meta: {
    gameId: string;
    gameTitle: string;
    archetype: string;
    scoringMode?: PlaytestScoringMode;
    notes?: string[];
    beforeAfter?: PlaytestSummary["beforeAfter"];
}): PlaytestSummary;
export declare function writePlaytestArtifacts(outDir: string, trials: readonly PlaytestTrialRecord[], summary: PlaytestSummary): {
    resultsPath: string;
    summaryPath: string;
};
export declare function readPlaytestSummary(filePath: string): PlaytestSummary;
/**
 * Render zero-dependency inline SVG charts (Win Rate / Score & Median Time vs. Difficulty)
 * styled via demo.css / ThemeCAD custom properties.
 */
export declare function renderPlaytestSvgCharts(summary: PlaytestSummary): string;
//# sourceMappingURL=playtest.d.ts.map