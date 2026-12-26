import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  DEFAULT_CALIBRATION_TIERS,
  DemoNarrator,
  DemoReport,
  DemoTimeline,
  SKILL_PROFILES,
  buildPlaytestConfigUrl,
  createSeededRng,
  createStagnationWatchdog,
  getDifficultyMeta,
  installDemoCursor,
  startStaticServer,
  summarizePlaytestTrials,
  writePlaytestArtifacts,
  type PlaytestConfigSnapshot,
  type PlaytestLiveMetrics,
  type PlaytestTrialRecord,
  type SkillProfileName,
  type TrialOutcome,
} from "@cognotik/e2e-demo-kit";
import {
  DEMO_ROOT,
  harness,
  showIntroSplash,
  showOutroSplash,
} from "../fixtures/demoHarness.ts";

const PLAYTEST_DIR = path.join(DEMO_ROOT, "playtest");
const TRIALS_PER_TIER = Math.max(
  1,
  Number.parseInt(process.env.PLAYTEST_TRIALS ?? "3", 10) || 3,
);
const TIERS = (process.env.PLAYTEST_TIERS ?? DEFAULT_CALIBRATION_TIERS.join(","))
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const MAX_TRIAL_MS = Math.max(
  6_000,
  Number.parseInt(process.env.PLAYTEST_MAX_TRIAL_MS ?? "14000", 10) || 14_000,
);

const NARRATION = {
  intro:
    "Welcome to the Pent-Crawler difficulty calibration report. A fair Playwright bot explores pentagonal rooms and battles frontier guardians using real WASD movement, melee cleave, arcane bolts, and dodge dashes.",
  grade3:
    "At Grade 3, gentler enemy damage, longer attack telegraphs, and boosted mana regen let an average player clear frontier pents steadily.",
  normal:
    "At Grade 10 Normal, enemy durability and attack cadence reach the standard non-adaptive action-RPG baseline.",
  insane:
    "At Insane difficulty, hard-hitting guardians, faster projectiles, and tight invulnerability windows punish reckless melee trades.",
  outro:
    "All trial statistics, difficulty curves, and clickable configuration links are captured in the companion HTML report.",
} as const;

interface PentVisibleState {
  tileId: string;
  isHome: boolean;
  depth: number;
  cameraBasis: { fwdX: number; fwdZ: number; rightX: number; rightZ: number };
  hero: {
    x: number;
    z: number;
    hp: number;
    maxHp: number;
    mana: number;
    facingAngle: number;
    dashCd: number;
    novaCd: number;
  };
  enemies: Array<{ x: number; z: number; hp: number; maxHp: number; state: string }>;
  openArchways: Array<{ edge: number; x: number; z: number }>;
}

const MOVE_KEYS = ["KeyW", "KeyS", "KeyA", "KeyD"] as const;

/**
 * Fair human-like Pent-Crawler player:
 * - Reads ONLY visible room state (hero, visible enemies, open archways, camera basis).
 * - Buffers observations by SKILL_PROFILES[skill].reactionMs with directional jitter.
 * - Uses real WASD movement, KeyJ (melee), KeyK (bolt), KeyQ (Pent-Nova), and ShiftLeft (dash).
 */
async function runPentTrial(
  page: Page,
  appUrl: string,
  difficultyId: string,
  seed: string,
  skill: SkillProfileName,
  options?: { maxMs?: number; captureMid?: (label: string) => Promise<void> },
): Promise<PlaytestTrialRecord> {
  const profile = SKILL_PROFILES[skill];
  const rng = createSeededRng(`${difficultyId}:${seed}:${skill}`);
  const maxMs = options?.maxMs ?? MAX_TRIAL_MS;
  const queryUrl = buildPlaytestConfigUrl(appUrl, {
    difficultyId,
    seed,
  });

  await page.goto(queryUrl, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean((window as any).__cognotikPlaytest), {
    timeout: 20_000,
  });
  await page.waitForTimeout(220);

  const watchdog = createStagnationWatchdog({
    maxStagnantMs: 8_000,
    maxTotalMs: maxMs,
  });

  const history: Array<{ at: number; state: PentVisibleState }> = [];
  const held = new Set<string>();
  let outcome: TrialOutcome = "timeout";
  let capturedMid = false;
  let lastTileId = "";
  let chosenArchIdx = 0;

  const setHeld = async (next: Set<string>) => {
    for (const k of MOVE_KEYS) {
      if (held.has(k) && !next.has(k)) {
        await page.keyboard.up(k);
        held.delete(k);
      } else if (!held.has(k) && next.has(k)) {
        await page.keyboard.down(k);
        held.add(k);
      }
    }
  };

  try {
    while (true) {
      const snap = await page.evaluate(() => {
        const pt = (window as any).__cognotikPlaytest;
        if (!pt) return null;
        return {
          phase: pt.getPhase() as string,
          metrics: pt.getMetrics() as PlaytestLiveMetrics,
          visible: pt.getVisibleState() as PentVisibleState,
        };
      });
      if (!snap) break;

      if (snap.phase === "won") {
        outcome = "won";
        break;
      }
      if (snap.phase === "lost") {
        outcome = "lost";
        break;
      }

      const now = Date.now();
      history.push({ at: now, state: snap.visible });
      while (history.length > 24 && now - history[0].at > profile.reactionMs + 400) {
        history.shift();
      }

      let perceived = history[0].state;
      for (let i = history.length - 1; i >= 0; i -= 1) {
        if (now - history[i].at >= profile.reactionMs) {
          perceived = history[i].state;
          break;
        }
      }

      if (perceived.tileId !== lastTileId) {
        lastTileId = perceived.tileId;
        // Prefer an archway on the hero's side of the room (avoids center sanctuary obstacle)
        if (perceived.openArchways.length > 0) {
          const ranked = perceived.openArchways
            .map((a, idx) => ({
              idx,
              dist: Math.hypot(a.x - perceived.hero.x, a.z - perceived.hero.z),
            }))
            .sort((a, b) => a.dist - b.dist);
          const pickPool = ranked.slice(0, Math.min(2, ranked.length));
          chosenArchIdx = pickPool[Math.floor(rng() * pickPool.length)].idx;
        } else {
          chosenArchIdx = 0;
        }
      }

      const h = perceived.hero;
      const b = perceived.cameraBasis;
      let targetX = h.x;
      let targetZ = h.z;
      let inCombat = false;
      let nearestDist = Infinity;

      if (perceived.enemies.length > 0) {
        inCombat = true;
        const sorted = [...perceived.enemies].sort(
          (a, c) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(c.x - h.x, c.z - h.z),
        );
        const foe = sorted[0];
        nearestDist = Math.hypot(foe.x - h.x, foe.z - h.z);
        // Add human aim/steering jitter
        const jitter = (rng() - 0.5) * 2.2 * profile.jitter;
        targetX = foe.x + jitter;
        targetZ = foe.z - jitter;
      } else if (perceived.openArchways.length > 0) {
        const arch = perceived.openArchways[chosenArchIdx % perceived.openArchways.length];
        targetX = arch.x * 1.25;
        targetZ = arch.z * 1.25;
      }

      // Project world delta onto camera basis (fwd = W, right = D)
      const dx = targetX - h.x;
      const dz = targetZ - h.z;
      const fwdDot = dx * b.fwdX + dz * b.fwdZ;
      const rightDot = dx * b.rightX + dz * b.rightZ;

      const desired = new Set<string>();
      const deadzone = inCombat ? 1.2 : 0.4;
      if (fwdDot > deadzone) desired.add("KeyW");
      else if (fwdDot < -deadzone) desired.add("KeyS");
      if (rightDot > deadzone) desired.add("KeyD");
      else if (rightDot < -deadzone) desired.add("KeyA");
      await setHeld(desired);

      if (inCombat) {
        if (nearestDist < 3.8) {
          if (h.mana >= 32 && h.novaCd <= 0 && rng() < 0.45) {
            await page.keyboard.press("KeyQ");
          } else {
            await page.keyboard.press("KeyJ");
          }
        } else if (nearestDist < 12 && h.mana >= 14) {
          await page.keyboard.press("KeyK");
        }
        if (h.hp < h.maxHp * 0.45 && h.dashCd <= 0 && rng() < 0.35) {
          await page.keyboard.press("ShiftLeft");
        }
      } else if (h.dashCd <= 0 && Math.hypot(dx, dz) > 4.0) {
        // Dash across empty rooms toward the next archway
        await page.keyboard.press("ShiftLeft");
      }

      if (
        !capturedMid &&
        options?.captureMid &&
        watchdog.elapsedMs() >= Math.min(3500, maxMs * 0.45)
      ) {
        capturedMid = true;
        await options.captureMid(`${difficultyId} (${seed})`);
      }

      const fp = `${snap.metrics.score}:${snap.metrics.mistakes}:${snap.visible.tileId}:${Math.round(h.x)}:${Math.round(h.z)}`;
      const status = watchdog.tick(fp);
      if (status !== "ok") {
        outcome = status;
        break;
      }

      await page.waitForTimeout(70);
    }
  } finally {
    await setHeld(new Set());
  }

  const finalSnap = await page.evaluate(() => {
    const pt = (window as any).__cognotikPlaytest;
    return {
      cfg: pt.getConfig() as PlaytestConfigSnapshot,
      metrics: pt.getMetrics() as PlaytestLiveMetrics,
    };
  });

  return {
    gameId: "pent-crawler",
    difficultyId,
    difficultyRank: getDifficultyMeta(difficultyId).rank,
    levelOrMode: finalSnap.cfg.levelOrMode ?? "open",
    seed,
    skillProfile: skill,
    outcome,
    score: finalSnap.metrics.score,
    elapsedMs: Math.max(finalSnap.metrics.elapsedMs, watchdog.elapsedMs()),
    moves: finalSnap.metrics.moves ?? 0,
    progress: finalSnap.metrics.progress ?? 0,
    mistakes: finalSnap.metrics.mistakes ?? 0,
    configUrl: buildPlaytestConfigUrl("../../index.html", {
      difficultyId,
      seed,
    }),
    params: finalSnap.cfg.params,
    custom: finalSnap.metrics.custom,
    timestamp: new Date().toISOString(),
  };
}

test.describe("Pent-Crawler — Fair Playtest & Difficulty Calibration", () => {
  test("runs multi-seed difficulty benchmark and builds narrated HTML analysis report", async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const server = await (harness.config.startServer
      ? harness.config.startServer()
      : startStaticServer({
          rootDir: harness.config.repoRoot,
          ...(harness.config.server ?? {}),
        }));

    const timeline = new DemoTimeline({
      slug: "playtest",
      title: "Pent-Crawler — Difficulty Playtest & Calibration",
    });
    const report = new DemoReport({
      demoDir: PLAYTEST_DIR,
      demoRoot: DEMO_ROOT,
      slug: "playtest",
      title: "Pent-Crawler — Difficulty Playtest & Calibration Report",
      projectName: "Pent-Crawler",
      tokensCssPath: harness.config.tokensCssPath,
      timeline,
    });
    const narrator = new DemoNarrator({
      demoDir: PLAYTEST_DIR,
      ...(harness.config.narrator ?? {}),
    });

    report.init();
    await installDemoCursor(page);
    await narrator.prerender(Object.values(NARRATION));
    narrator.start();

    const trials: PlaytestTrialRecord[] = [];

    try {
      await showIntroSplash(page, narrator, {
        badge: "Playtest Analysis",
        title: "Pent-Crawler",
        subtitle: "Fair Simulated Player · Empirical Difficulty Calibration",
        commands: ["playtest:bench", "playtest:report"],
      });

      report.startSection("Empirical Benchmark Sweep");
      report.logNarration(NARRATION.intro);

      const showcaseTiers = new Set(["grade-3", "grade-10", "insane"]);
      for (const tier of TIERS) {
        for (let i = 0; i < TRIALS_PER_TIER; i += 1) {
          const seed = `cal-${String(i + 1).padStart(2, "0")}`;
          const isShowcase = i === 0 && showcaseTiers.has(tier);
          const rec = await runPentTrial(page, server.url, tier, seed, "average", {
            captureMid: isShowcase
              ? async (label) => {
                  await report.capture(
                    page,
                    `mid-${tier}`,
                    `Live fair-bot pentagonal dungeon run at ${label}.`,
                  );
                }
              : undefined,
          });
          trials.push(rec);
        }
      }
      report.endSection("passed");

      report.startSection("Difficulty Contrast Showcase");
      for (const [tier, line] of [
        ["grade-3", NARRATION.grade3],
        ["grade-10", NARRATION.normal],
        ["insane", NARRATION.insane],
      ] as const) {
        report.logNarration(line);
        await narrator.speakDuring(page, line, async () => {
          await runPentTrial(page, server.url, tier, "showcase-01", "average", {
            maxMs: narrator.enabled ? 7000 : 2500,
          });
        });
        await report.capture(
          page,
          `showcase-${tier}`,
          `End-of-clip state at ${getDifficultyMeta(tier).label}.`,
        );
      }
      report.endSection("passed");

      const summary = summarizePlaytestTrials(trials, {
        gameId: "pent-crawler",
        gameTitle: "Pent-Crawler",
        archetype: "3D Pentagonal Action RPG",
        scoringMode: "endless-score",
        notes: [
          `Fair keyboard-driven action-RPG bot (average profile: ${SKILL_PROFILES.average.reactionMs}ms reaction latency, ${Math.round(SKILL_PROFILES.average.jitter * 100)}% steering jitter).`,
          `Tested ${TRIALS_PER_TIER} seeded trials across ${TIERS.length} difficulty tiers.`,
        ],
      });
      writePlaytestArtifacts(PLAYTEST_DIR, trials, summary);
      report.attachPlaytestSummary(summary);

      report.startSection("Calibration Summary");
      report.logNarration(NARRATION.outro);
      await narrator.say(page, NARRATION.outro);
      await showOutroSplash(page, narrator);
      report.endSection("passed");

      expect(trials.length).toBeGreaterThan(0);
    } finally {
      const video = page.video();
      await page.close().catch(() => {});
      const rawVideoPath = video ? await video.path().catch(() => undefined) : undefined;
      if (narrator.enabled && rawVideoPath) {
        const composed = narrator.composeVideo(rawVideoPath);
        if (composed) {
          report.setVideo(composed);
        }
      }
      report.write();
      await server.stop();
    }
  });
});
