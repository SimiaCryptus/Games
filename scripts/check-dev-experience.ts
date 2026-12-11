#!/usr/bin/env node
/**
 * scripts/check-dev-experience.ts
 *
 * Audits every game under `games/` against dev-experience.md:
 *   1. cognotik-doc         entry.json sets "readme": "COGNOTIK.md" and COGNOTIK.md exists
 *   2. github-readme        README.md exists with Quick Start, Fork/Pages, Project Map, and COGNOTIK.md link
 *   3. root-scripts         Executable ./setup, ./serve, ./build, ./test, ./check exist with LF endings
 *   4. package-scripts      Root package.json has engines.node & canonical scripts
 *   5. lint-format-config   eslint.config.{js,mjs}, .prettierrc.json, .editorconfig, .gitattributes, .nvmrc
 *   6. unit-tests           Unit test file(s) exist under tests/ or test/ (or web/src for vocal_parkour)
 *   7. github-workflows     .github/workflows/ci.yml and .github/workflows/pages.yml exist
 *   8. subpath-safe         No root-absolute asset URLs outside managed cognotik:game-bar / multiplayer blocks
 *   9. license-contributing Root LICENSE and CONTRIBUTING.md exist
 *  10. clean-root           No scratch files (notes.md, notes copy.md, *.notes.md, idea.md, plan.md, dir.txt, docops.status.json)
 *
 * Usage:
 *   npx tsx scripts/check-dev-experience.ts
 *   npx tsx scripts/check-dev-experience.ts --only=mineminer,number-crush
 *   npx tsx scripts/check-dev-experience.ts --strict
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

type RuleId =
  | 'cognotik-doc'
  | 'github-readme'
  | 'root-scripts'
  | 'package-scripts'
  | 'lint-format-config'
  | 'unit-tests'
  | 'github-workflows'
  | 'subpath-safe'
  | 'license-contributing'
  | 'clean-root';

const ALL_RULES: readonly RuleId[] = [
  'cognotik-doc',
  'github-readme',
  'root-scripts',
  'package-scripts',
  'lint-format-config',
  'unit-tests',
  'github-workflows',
  'subpath-safe',
  'license-contributing',
  'clean-root',
];

const SHORT: Record<RuleId, string> = {
  'cognotik-doc': 'cogMd',
  'github-readme': 'ghMd',
  'root-scripts': 'rootSh',
  'package-scripts': 'pkg',
  'lint-format-config': 'lint',
  'unit-tests': 'tests',
  'github-workflows': 'ghWf',
  'subpath-safe': 'paths',
  'license-contributing': 'lic',
  'clean-root': 'clean',
};

const argv = process.argv.slice(2);
const STRICT = argv.includes('--strict');
const JSON_OUT = argv.includes('--json');
const onlyArg = argv.find((a) => a.startsWith('--only='));
const ONLY = onlyArg
  ? onlyArg
      .slice('--only='.length)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : null;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const GAMES_DIR = path.join(ROOT, 'games');

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function readText(p: string): Promise<string | null> {
  try {
    return await fs.readFile(p, 'utf8');
  } catch {
    return null;
  }
}

async function findTestFiles(dir: string, depth = 0): Promise<string[]> {
  if (depth > 4 || !(await exists(dir))) return [];
  const stat = await fs.stat(dir);
  if (!stat.isDirectory()) return [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const out: string[] = [];
  for (const e of entries) {
    if (e.name === 'node_modules' || e.name === 'dist' || e.name === 'e2e') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      out.push(...(await findTestFiles(full, depth + 1)));
    } else if (/\.(test|spec)\.(js|mjs|ts|tsx)$/i.test(e.name)) {
      out.push(full);
    }
  }
  return out;
}

async function auditGame(game: string) {
  const gameDir = path.join(GAMES_DIR, game);
  const results: Record<RuleId, string[]> = {
    'cognotik-doc': [],
    'github-readme': [],
    'root-scripts': [],
    'package-scripts': [],
    'lint-format-config': [],
    'unit-tests': [],
    'github-workflows': [],
    'subpath-safe': [],
    'license-contributing': [],
    'clean-root': [],
  };

  // 1. cognotik-doc
  const entryText = await readText(path.join(gameDir, 'entry.json'));
  if (!entryText) {
    results['cognotik-doc'].push('Missing entry.json');
  } else {
    try {
      const entry = JSON.parse(entryText);
      if (entry.readme !== 'COGNOTIK.md') {
        results['cognotik-doc'].push(`entry.json readme is "${entry.readme}", expected "COGNOTIK.md"`);
      }
    } catch {
      results['cognotik-doc'].push('Invalid entry.json');
    }
  }
  if (!(await exists(path.join(gameDir, 'COGNOTIK.md')))) {
    results['cognotik-doc'].push('Missing COGNOTIK.md');
  }

  // 2. github-readme
  const ghReadme = await readText(path.join(gameDir, 'README.md'));
  if (!ghReadme) {
    results['github-readme'].push('Missing README.md');
  } else {
    if (!ghReadme.includes('./setup') || !ghReadme.includes('./serve')) {
      results['github-readme'].push('README.md missing Quick Start (./setup and ./serve)');
    }
    if (!/github\s+pages/i.test(ghReadme)) {
      results['github-readme'].push('README.md missing GitHub Pages self-hosting section');
    }
    if (!ghReadme.includes('COGNOTIK.md')) {
      results['github-readme'].push('README.md missing link to COGNOTIK.md');
    }
    if (!/CONTRIBUTING\.md/i.test(ghReadme)) {
      results['github-readme'].push('README.md missing link to CONTRIBUTING.md');
    }
  }

  // 3. root-scripts
  for (const name of ['setup', 'serve', 'build', 'test', 'check']) {
    const p = path.join(gameDir, name);
    const content = await readText(p);
    if (!content) {
      results['root-scripts'].push(`Missing root script ./${name}`);
      continue;
    }
    if (content.includes('\r\n')) {
      results['root-scripts'].push(`./${name} has CRLF line endings (must be LF)`);
    }
    const st = await fs.stat(p);
    if ((st.mode & 0o111) === 0) {
      results['root-scripts'].push(`./${name} is not executable (chmod +x)`);
    }
  }

  // 4. package-scripts
  const pkgText = await readText(path.join(gameDir, 'package.json'));
  if (!pkgText) {
    results['package-scripts'].push('Missing root package.json');
  } else {
    try {
      const pkg = JSON.parse(pkgText);
      const scripts = pkg.scripts || {};
      if (!pkg.engines?.node) {
        results['package-scripts'].push('package.json missing engines.node');
      }
      for (const req of ['setup', 'serve', 'build', 'test', 'test:coverage', 'lint', 'format:check', 'check']) {
        if (!scripts[req]) {
          results['package-scripts'].push(`package.json missing script "${req}"`);
        }
      }
    } catch {
      results['package-scripts'].push('Invalid package.json');
    }
  }

  // 5. lint-format-config
  const hasEslint =
    (await exists(path.join(gameDir, 'eslint.config.js'))) ||
    (await exists(path.join(gameDir, 'eslint.config.mjs')));
  if (!hasEslint) results['lint-format-config'].push('Missing eslint.config.js');
  for (const cfg of ['.prettierrc.json', '.editorconfig', '.gitattributes', '.nvmrc']) {
    if (!(await exists(path.join(gameDir, cfg)))) {
      results['lint-format-config'].push(`Missing ${cfg}`);
    }
  }

  // 6. unit-tests
  const testDirs = [
    path.join(gameDir, 'tests'),
    path.join(gameDir, 'test'),
    path.join(gameDir, 'web', 'src'),
  ];
  let foundTests: string[] = [];
  for (const td of testDirs) {
    foundTests.push(...(await findTestFiles(td)));
  }
  if (foundTests.length === 0) {
    results['unit-tests'].push('No unit test files (*.test.js / *.test.ts) found');
  }

  // 7. github-workflows
  for (const wf of ['ci.yml', 'pages.yml']) {
    const wfPath = path.join(gameDir, '.github', 'workflows', wf);
    const content = await readText(wfPath);
    if (!content) {
      results['github-workflows'].push(`Missing .github/workflows/${wf}`);
    } else if (!content.includes('./check')) {
      results['github-workflows'].push(`.github/workflows/${wf} does not invoke ./check`);
    }
  }

  // 8. subpath-safe
  const idxPath = path.join(gameDir, 'index.html');
  const idxText = await readText(idxPath);
  if (idxText) {
    const stripped = idxText.replace(
      /<!--\s*cognotik:game-bar:start[\s\S]*?cognotik:game-bar:end\s*-->/gi,
      ''
    );
    const badRefs = [...stripped.matchAll(/(?:src|href)=["'](\/[^"'>]+)["']/g)]
      .map((m) => m[1])
      .filter((u) => u !== '/js/multiplayer.js' && u !== '/app.webmanifest');
    if (badRefs.length > 0) {
      results['subpath-safe'].push(`Root-absolute URLs in index.html: ${badRefs.join(', ')}`);
    }
  }
  if (await exists(path.join(gameDir, 'vite.config.js')) || await exists(path.join(gameDir, 'vite.config.ts'))) {
    const vc =
      (await readText(path.join(gameDir, 'vite.config.js'))) ||
      (await readText(path.join(gameDir, 'vite.config.ts'))) ||
      '';
    if (!/base\s*:\s*['"]\.\/['"]/.test(vc)) {
      results['subpath-safe'].push('vite.config missing base: "./"');
    }
  }

  // 9. license-contributing
  if (!(await exists(path.join(gameDir, 'LICENSE')))) {
    results['license-contributing'].push('Missing LICENSE');
  }
  if (!(await exists(path.join(gameDir, 'CONTRIBUTING.md')))) {
    results['license-contributing'].push('Missing CONTRIBUTING.md');
  }

  // 10. clean-root
  const top = await fs.readdir(gameDir);
  const clutter = top.filter(
    (f) =>
      f === 'notes.md' ||
      f === 'notes copy.md' ||
      f.endsWith('.notes.md') ||
      f === 'idea.md' ||
      f === 'plan.md' ||
      f === 'dir.txt' ||
      f === 'docops.status.json' ||
      f === 'pnpm-lock.yaml'
  );
  if (clutter.length > 0) {
    results['clean-root'].push(`Root clutter: ${clutter.join(', ')}`);
  }

  const failed = ALL_RULES.filter((r) => results[r].length > 0).length;
  return { game, failed, passed: ALL_RULES.length - failed, results };
}

async function main() {
  const entries = await fs.readdir(GAMES_DIR, { withFileTypes: true });
  let games = entries
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();
  if (ONLY) games = games.filter((g) => ONLY.includes(g));

  const reports = [];
  for (const g of games) {
    reports.push(await auditGame(g));
  }

  if (JSON_OUT) {
    console.log(JSON.stringify(reports, null, 2));
  } else {
    const header = ['game'.padEnd(22), ...ALL_RULES.map((r) => SHORT[r].padEnd(6))].join(' ');
    console.log(header);
    console.log('-'.repeat(header.length));
    for (const r of reports) {
      const cells = ALL_RULES.map((rule) =>
        (r.results[rule].length === 0 ? 'OK' : 'FAIL').padEnd(6)
      );
      console.log([r.game.padEnd(22), ...cells].join(' '));
      for (const rule of ALL_RULES) {
        for (const msg of r.results[rule]) {
          console.log(`  [${rule}] ${msg}`);
        }
      }
    }
    const fullyPassing = reports.filter((r) => r.failed === 0).length;
    console.log(`\nSummary: ${fullyPassing}/${reports.length} games fully DX compliant.`);
  }

  if (STRICT && reports.some((r) => r.failed > 0)) {
    process.exit(1);
  }
}

main();
