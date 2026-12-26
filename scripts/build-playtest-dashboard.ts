import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { PlaytestSummary } from "../packages/e2e-demo-kit/dist/index.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const GAMES_DIR = path.join(ROOT, "games");
const OUT_DIR = path.join(ROOT, "demo");
const OUT_HTML = path.join(OUT_DIR, "playtest-dashboard.html");
const OUT_JSON = path.join(OUT_DIR, "playtest-dashboard.json");

interface DashboardRow {
  gameId: string;
  gameTitle: string;
  archetype: string;
  hasPlaytest: boolean;
  hasVideo: boolean;
  verdict: "pass" | "needs-tuning" | "fail" | "pending";
  totalTrials: number;
  tierCount: number;
  anomalyCount: number;
  normalWinRate: number | null;
  normalMedianScore: number | null;
  reportHref: string | null;
  gameHref: string;
  generatedAt: string | null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildDashboard(): void {
  const gameDirs = readdirSync(GAMES_DIR)
    .filter((d) => statSync(path.join(GAMES_DIR, d)).isDirectory())
    .sort();

  const rows: DashboardRow[] = [];

  for (const gameId of gameDirs) {
    const dir = path.join(GAMES_DIR, gameId);
    let gameTitle = gameId;
    const entryPath = path.join(dir, "entry.json");
    if (existsSync(entryPath)) {
      try {
        const entry = JSON.parse(readFileSync(entryPath, "utf8")) as {
          title?: string;
          name?: string;
        };
        gameTitle = entry.title || entry.name || gameId;
      } catch {
        // ignore malformed entry
      }
    }

    const summaryPath = path.join(dir, "demo", "playtest", "summary.json");
    const reportPath = path.join(dir, "demo", "playtest", "index.html");
    const videoPath = path.join(dir, "demo", "playtest", "video.mp4");

    if (existsSync(summaryPath)) {
      try {
        const s = JSON.parse(readFileSync(summaryPath, "utf8")) as PlaytestSummary;
        const normalTier =
          s.tiers.find((t) => t.difficultyId === "grade-10" && t.skillProfile === "average") ??
          s.tiers.find((t) => t.difficultyId === "grade-10");
        rows.push({
          gameId,
          gameTitle: s.gameTitle || gameTitle,
          archetype: s.archetype || "Game",
          hasPlaytest: true,
          hasVideo: existsSync(videoPath),
          verdict: s.verdict,
          totalTrials: s.totalTrials,
          tierCount: s.tiers.length,
          anomalyCount: s.anomalies.length,
          normalWinRate: normalTier ? normalTier.winRate : null,
          normalMedianScore: normalTier ? normalTier.medianScore : null,
          reportHref: existsSync(reportPath)
            ? `../games/${gameId}/demo/playtest/index.html`
            : null,
          gameHref: `../games/${gameId}/index.html`,
          generatedAt: s.generatedAt || null,
        });
        continue;
      } catch {
        // fall through to pending
      }
    }

    rows.push({
      gameId,
      gameTitle,
      archetype: "—",
      hasPlaytest: false,
      hasVideo: false,
      verdict: "pending",
      totalTrials: 0,
      tierCount: 0,
      anomalyCount: 0,
      normalWinRate: null,
      normalMedianScore: null,
      reportHref: null,
      gameHref: `../games/${gameId}/index.html`,
      generatedAt: null,
    });
  }

  const tested = rows.filter((r) => r.hasPlaytest).length;
  const passed = rows.filter((r) => r.verdict === "pass").length;
  const needsTuning = rows.filter((r) => r.verdict === "needs-tuning").length;
  const failed = rows.filter((r) => r.verdict === "fail").length;
  const totalTrials = rows.reduce((sum, r) => sum + r.totalTrials, 0);
  const generatedAt = new Date().toISOString();

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(
    OUT_JSON,
    JSON.stringify(
      {
        schemaVersion: 1,
        generatedAt,
        totals: { games: rows.length, tested, passed, needsTuning, failed, totalTrials },
        games: rows,
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );

  const tableRows = rows
    .map((r) => {
      const badgeClass =
        r.verdict === "pass"
          ? "pass"
          : r.verdict === "needs-tuning"
            ? "warn"
            : r.verdict === "fail"
              ? "fail"
              : "pending";
      const badgeLabel =
        r.verdict === "pass"
          ? "PASS"
          : r.verdict === "needs-tuning"
            ? "NEEDS TUNING"
            : r.verdict === "fail"
              ? "FAIL"
              : "PENDING";
      const normalCol =
        r.normalWinRate !== null
          ? `${Math.round(r.normalWinRate * 100)}% / ${r.normalMedianScore ?? 0}`
          : "—";
      const reportCell = r.reportHref
        ? `<a href="${escapeHtml(r.reportHref)}">Analysis Report</a>${r.hasVideo ? " · 🎬 Video" : ""}`
        : "—";
      return [
        `        <tr>`,
        `          <td><a href="${escapeHtml(r.gameHref)}"><strong>${escapeHtml(r.gameTitle)}</strong></a><br/><small><code>${escapeHtml(r.gameId)}</code></small></td>`,
        `          <td>${escapeHtml(r.archetype)}</td>`,
        `          <td><span class="badge ${badgeClass}">${badgeLabel}</span></td>`,
        `          <td>${r.totalTrials}</td>`,
        `          <td>${r.anomalyCount}</td>`,
        `          <td>${normalCol}</td>`,
        `          <td>${reportCell}</td>`,
        `        </tr>`,
      ].join("\n");
    })
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Cognotik Games — Difficulty Calibration &amp; Fair Playtest Dashboard</title>
  <style>
    :root { --bg:#0f1219; --card:#161b26; --card2:#1f2636; --text:#e2e8f0; --muted:#94a3b8; --border:#2b3447; --brand:#7dd3fc; --warn:#fbbf24; --fail:#f87171; --ok:#4ade80; }
    * { box-sizing: border-box; }
    body { margin:0; background:var(--bg); color:var(--text); font:15px/1.55 Inter, system-ui, sans-serif; }
    header { background:var(--card); border-bottom:1px solid var(--border); padding:1.5rem 1.25rem; }
    .wrap { max-width:1160px; margin:0 auto; }
    h1 { margin:0 0 0.5rem; font-size:1.65rem; }
    .stats { display:flex; flex-wrap:wrap; gap:0.75rem; margin-top:0.85rem; }
    .stat { background:var(--card2); border:1px solid var(--border); border-radius:8px; padding:0.55rem 0.9rem; }
    .stat strong { font-size:1.15rem; color:#fff; }
    main { padding:1.5rem 1.25rem 3rem; }
    table { width:100%; border-collapse:collapse; background:var(--card); border:1px solid var(--border); border-radius:10px; overflow:hidden; }
    th, td { padding:0.65rem 0.8rem; border-bottom:1px solid var(--border); text-align:left; vertical-align:middle; }
    th { background:var(--card2); font-weight:600; }
    a { color:var(--brand); text-decoration:none; }
    a:hover { text-decoration:underline; }
    small { color:var(--muted); }
    .badge { display:inline-block; padding:0.16rem 0.55rem; border-radius:999px; font-size:0.75rem; font-weight:700; }
    .badge.pass { background:rgba(74,222,128,0.16); color:var(--ok); border:1px solid rgba(74,222,128,0.4); }
    .badge.warn { background:rgba(251,191,36,0.16); color:var(--warn); border:1px solid rgba(251,191,36,0.4); }
    .badge.fail { background:rgba(248,113,113,0.16); color:var(--fail); border:1px solid rgba(248,113,113,0.4); }
    .badge.pending { background:var(--card2); color:var(--muted); border:1px solid var(--border); }
  </style>
</head>
<body>
  <header>
    <div class="wrap">
      <h1>Cognotik Games — Fair Playtest &amp; Difficulty Calibration Dashboard</h1>
      <p style="margin:0;color:var(--muted)">Generated ${escapeHtml(generatedAt)} · Empirical statistics from non-cheating Playwright simulated players across all ${rows.length} games.</p>
      <div class="stats">
        <div class="stat"><strong>${tested} / ${rows.length}</strong><br/><small>Games Tested</small></div>
        <div class="stat"><strong>${passed}</strong><br/><small>Calibrated (Pass)</small></div>
        <div class="stat"><strong>${needsTuning}</strong><br/><small>Needs Tuning</small></div>
        <div class="stat"><strong>${failed}</strong><br/><small>Issues / Fail</small></div>
        <div class="stat"><strong>${totalTrials}</strong><br/><small>Total Simulated Trials</small></div>
      </div>
    </div>
  </header>
  <main class="wrap">
    <table>
      <thead>
        <tr>
          <th>Game</th>
          <th>Archetype</th>
          <th>Verdict</th>
          <th>Trials</th>
          <th>Anomalies</th>
          <th>Normal (Win% / Score)</th>
          <th>Playtest Report</th>
        </tr>
      </thead>
      <tbody>
${tableRows}
      </tbody>
    </table>
  </main>
</body>
</html>
`;

  writeFileSync(OUT_HTML, html, "utf8");
  console.log(
    `[playtest-dashboard] Wrote ${OUT_HTML} (${tested}/${rows.length} games tested, ${totalTrials} trials)`,
  );
}

buildDashboard();
