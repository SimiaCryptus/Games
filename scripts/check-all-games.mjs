#!/usr/bin/env node
/**
 * scripts/check-all-games.mjs
 *
 * Loops into every game project under `games/` and runs that project's
 * format, lint, test, and build (or full `./check`) pipelines.
 *
 * Usage:
 *   node scripts/check-all-games.mjs                        # format:check, lint, test, build
 *   node scripts/check-all-games.mjs --fix                  # format + lint:fix, then verify
 *   node scripts/check-all-games.mjs --full                 # run each game's ./check script
 *   node scripts/check-all-games.mjs --steps=format,lint    # subset of: format,lint,test,build
 *   node scripts/check-all-games.mjs --only=mineminer,0x800 # specific games only
 *   node scripts/check-all-games.mjs --keep-dist            # keep generated dist/ folders
 */

import { spawnSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const GAMES_DIR = path.join(ROOT, 'games');
const ROOT_BIN = path.join(ROOT, 'node_modules', '.bin');

const argv = process.argv.slice(2);
const FIX = argv.includes('--fix');
const FULL = argv.includes('--full');
const KEEP_DIST = argv.includes('--keep-dist');
const VERBOSE = argv.includes('--verbose');

const onlyArg = argv.find((a) => a.startsWith('--only='));
const ONLY = onlyArg
  ? onlyArg
      .slice('--only='.length)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : null;

const stepsArg = argv.find((a) => a.startsWith('--steps='));
const STEPS = stepsArg
  ? stepsArg
      .slice('--steps='.length)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : ['format', 'lint', 'test', 'build'];

function runStep(cwd, command, envExtra = {}) {
  const res = spawnSync('bash', ['-c', command], {
    cwd,
    env: {
      ...process.env,
      PATH: `${path.join(cwd, 'node_modules', '.bin')}:${ROOT_BIN}:${process.env.PATH || ''}`,
      ...envExtra,
    },
    encoding: 'utf8',
    timeout: 90_000,
    maxBuffer: 10 * 1024 * 1024,
  });
  return {
    ok: res.status === 0,
    code: res.status ?? 1,
    output: `${res.stdout || ''}${res.stderr || ''}${res.error ? `\n${res.error.message}` : ''}`.trim(),
  };
}

async function main() {
  const entries = await fs.readdir(GAMES_DIR, { withFileTypes: true });
  let games = entries
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();

  if (ONLY) {
    games = games.filter((g) => ONLY.includes(g));
  }

  const activeSteps = FULL ? ['check'] : STEPS;
  const results = [];

  for (const game of games) {
    const gameDir = path.join(GAMES_DIR, game);
    const stepResults = {};
    let hadDist = false;
    try {
      await fs.access(path.join(gameDir, 'dist'));
      hadDist = true;
    } catch {
      hadDist = false;
    }

    process.stdout.write(`==> ${game} ... `);

    if (FULL) {
      stepResults.check = runStep(gameDir, './check');
    } else {
      for (const step of activeSteps) {
        if (step === 'format') {
          stepResults.format = runStep(
            gameDir,
            FIX ? 'npm run format' : 'npm run format:check'
          );
        } else if (step === 'lint') {
          stepResults.lint = runStep(gameDir, FIX ? 'npm run lint:fix' : 'npm run lint');
        } else if (step === 'test') {
          stepResults.test = runStep(gameDir, './test --coverage');
        } else if (step === 'build') {
          stepResults.build = runStep(gameDir, 'STANDALONE=1 ./build');
        } else {
          stepResults[step] = {
            ok: false,
            code: 1,
            output: `Unknown step "${step}"`,
          };
        }
      }
    }

    if (!KEEP_DIST && !hadDist) {
      await fs.rm(path.join(gameDir, 'dist'), { recursive: true, force: true });
    }

    const failedSteps = Object.entries(stepResults).filter(([, r]) => !r.ok);
    if (failedSteps.length === 0) {
      console.log('PASS');
    } else {
      console.log(`FAIL (${failedSteps.map(([k]) => k).join(', ')})`);
      for (const [k, r] of failedSteps) {
        const lines = r.output.split(/\r?\n/);
        const tail = VERBOSE ? lines : lines.slice(-25);
        console.log(`  --- ${game} [${k}] (exit ${r.code}) ---`);
        for (const line of tail) console.log(`  ${line}`);
      }
    }

    results.push({ game, stepResults, ok: failedSteps.length === 0 });
  }

  console.log('\n' + ['game'.padEnd(22), ...activeSteps.map((s) => s.padEnd(8))].join(' '));
  console.log('-'.repeat(22 + activeSteps.length * 9));
  for (const r of results) {
    const cols = activeSteps.map((s) => (r.stepResults[s]?.ok ? 'PASS' : 'FAIL').padEnd(8));
    console.log([r.game.padEnd(22), ...cols].join(' '));
  }

  const passed = results.filter((r) => r.ok).length;
  console.log(`\nSummary: ${passed}/${results.length} games passed.`);
  if (passed !== results.length) {
    process.exit(1);
  }
}

main();
