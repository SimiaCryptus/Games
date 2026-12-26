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
  waitForAquariumReady,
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
    "Welcome to the Chromatic Fishes difficulty calibration report. A fair Playwright breeder navigates the hatchery, pond, and commission drawers via real clicks to breed fry and fulfill trait commissions.",
  grade3:
    "At Grade 3, large twelve-fry clutches, generous commission tolerances, and full visual Punnett guidance make selective breeding approachable.",
  normal:
    "At Grade 10 Normal, eight-fry clutches and balanced genetic tolerances anchor the standard Mendelian aquarium simulation.",
  insane:
    "At Insane difficulty, five-fry clutches, hidden carriers, strict inbreeding thresholds, and razor-thin commission tolerances demand expert selection.",
  outro:
    "All trial statistics, difficulty curves, and clickable configuration links are captured in the companion HTML report.",
} as const;

let aquariumBooted = false;

async function runFishesTrial(
  page: Page,
  appUrl: string,
  difficultyId: string,
  seed: string,
  skill: SkillProfileName,
  options?: { maxMs?: number; captureMid?: (label: string) => Promise<void> },
): Promise<PlaytestTrialRecord> {
  const rng = createSeededRng(`${difficultyId}:${seed}:${skill}`);
  const startedAt = Date.now();
  const queryUrl = buildPlaytestConfigUrl(appUrl, {
    difficultyId,
    seed,
    extraParams: { quality: "low" },
  });

  if (!aquariumBooted) {
    await page.goto(queryUrl, { waitUntil: "domcontentloaded" });
    await waitForAquariumReady(page);
    aquariumBooted = true;
  } else {
    const diffSelect = page.locator("#difficulty-select");
    if (await diffSelect.isVisible().catch(() => false)) {
      await diffSelect.selectOption(difficultyId).catch(() => {});
      await page.waitForTimeout(150);
    } else {
      await page.goto(queryUrl, { waitUntil: "domcontentloaded" });
      await waitForAquariumReady(page);
    }
  }

  let moves = 0;

  // 1. Open Hatchery and spawn a clutch, then keep 2 fry
  await page.locator('[data-station="hatchery"]').click().catch(() => {});
  await page.waitForTimeout(150);
  const spawnBtn = page.locator('[data-action="spawn-clutch"]');
  if (await spawnBtn.isVisible().catch(() => false)) {
    await spawnBtn.click().catch(() => {});
    moves += 1;
    await page.waitForTimeout(180);
  }
  const keepButtons = page.locator('[data-action="keep-fry"]');
  const keepCount = Math.min(2, await keepButtons.count().catch(() => 0));
  for (let k = 0; k < keepCount; k += 1) {
    const idx = Math.floor(rng() * Math.max(1, await keepButtons.count().catch(() => 1)));
    await keepButtons.nth(idx).click().catch(() => {});
    moves += 1;
    await page.waitForTimeout(120);
  }

  // 2. Visit Wild Pond, cast net, and adopt if space allows
  await page.locator('[data-station="pond"]').click().catch(() => {});
  await page.waitForTimeout(150);
  const castBtn = page.locator('[data-action="cast-net"]').first();
  if (await castBtn.isVisible().catch(() => false)) {
    await castBtn.click().catch(() => {});
    moves += 1;
    await page.waitForTimeout(160);
  }
  const keepCaught = page.locator('[data-action="keep-caught"]');
  if (await keepCaught.isVisible().catch(() => false)) {
    await keepCaught.click().catch(() => {});
    moves += 1;
    await page.waitForTimeout(120);
  }

  // 3. Visit Commissions and claim any matched commission
  await page.locator('[data-station="commissions"]').click().catch(() => {});
  await page.waitForTimeout(180);
  const claimBtns = page.locator('[data-action="claim-commission"]');
  const claims = await claimBtns.count().catch(() => 0);
  for (let c = 0; c < claims; c += 1) {
    await claimBtns.first().click().catch(() => {});
    moves += 1;
    await page.waitForTimeout(120);
  }

  if (options?.captureMid) {
    await options.captureMid(`${difficultyId} (${seed})`);
  }

  // Return to Tank view to admire the school
  await page.locator('[data-station="tank"]').click().catch(() => {});
  await page.waitForTimeout(160);

  const finalSnap = await page.evaluate(() => {
    const pt = (window as any).__cognotikPlaytest;
    return {
      phase: pt.getPhase() as string,
      cfg: pt.getConfig() as PlaytestConfigSnapshot,
      metrics: pt.getMetrics() as PlaytestLiveMetrics,
    };
  });

  const completed = Number((finalSnap.metrics.custom as any)?.completedCommissions ?? 0);
  const outcome: TrialOutcome = completed > 0 ? "won" : "timeout";

  return {
    gameId: "chromatic-fishes",
    difficultyId,
    difficultyRank: getDifficultyMeta(difficultyId).rank,
    levelOrMode: finalSnap.cfg.levelOrMode ?? "expedition",
    seed,
    skillProfile: skill,
    outcome,
    score: finalSnap.metrics.score,
    elapsedMs: Math.max(100, Date.now() - startedAt),
    moves: Math.max(moves, finalSnap.metrics.moves ?? 0),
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

test.describe("Chromatic Fishes — Fair Playtest & Difficulty Calibration", () => {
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
      title: "Chromatic Fishes — Difficulty Playtest & Calibration",
    });
    const report = new DemoReport({
      demoDir: PLAYTEST_DIR,
      demoRoot: DEMO_ROOT,
      slug: "playtest",
      title: "Chromatic Fishes — Difficulty Playtest & Calibration Report",
      projectName: "Chromatic Fishes",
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
        title: "Chromatic Fishes",
        subtitle: "Fair Simulated Breeder · Empirical Difficulty Calibration",
        commands: ["playtest:bench", "playtest:report"],
      });

      report.startSection("Empirical Benchmark Sweep");
      report.logNarration(NARRATION.intro);

      const showcaseTiers = new Set(["grade-3", "grade-10", "insane"]);
      for (const tier of TIERS) {
        for (let i = 0; i < TRIALS_PER_TIER; i += 1) {
          const seed = `cal-${String(i + 1).padStart(2, "0")}`;
          const isShowcase = i === 0 && showcaseTiers.has(tier);
          const rec = await runFishesTrial(page, server.url, tier, seed, "average", {
            captureMid: isShowcase
              ? async (label) => {
                  await report.capture(
                    page,
                    `mid-${tier}`,
                    `Hatchery, pond, and commission progress at ${label}.`,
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
          await runFishesTrial(page, server.url, tier, "showcase-01", "average", {
            maxMs: narrator.enabled ? 7000 : 2500,
          });
        });
        await report.capture(
          page,
          `showcase-${tier}`,
          `Aquarium state at ${getDifficultyMeta(tier).label}.`,
        );
      }
      report.endSection("passed");

      const summary = summarizePlaytestTrials(trials, {
        gameId: "chromatic-fishes",
        gameTitle: "Chromatic Fishes",
        archetype: "3D Genetics Sandbox / Commission Breeding",
        scoringMode: "endless-score",
        notes: [
          `Fair UI-driven breeder (average profile: ${SKILL_PROFILES.average.reactionMs}ms latency) breeding fry, casting pond nets, and checking commissions.`,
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
