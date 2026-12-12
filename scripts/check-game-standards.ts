#!/usr/bin/env node
/**
 * scripts/check-game-standards.ts
 *
 * Audits every game under `games/` against docs/game-standards.md:
 *   1. entry-json         Valid entry.json with accurate title & pitch
 *   2. readme-standard    Player-facing README matching entry.json title & structure
 *   3. game-bar           Unified <cognotik-game-bar> injected into index.html
 *   4. no-legacy-nav      No duplicate/legacy hub navigation links
 *   5. no-gameplay-title  No persistent game title emphasized inside gameplay HUD
 *   6. menubar-clearance  CSS uses --cognotik-safe-left / --cognotik-safe-top / --cognotik-bar-height
 *   7. url-settings       Bidirectional linkable URL settings (URLSearchParams + history API)
 *   8. site-theme-sync    Integrates with cognotik:theme + cognotik:themechange
 *   9. site-audio-sync    Integrates with cognotik:audio + cognotik:audiochange (if game has audio)
 *  10. viewport-dvh       Pairs 100vh with 100dvh in CSS
 *
 * Usage:
 *   npx tsx scripts/check-game-standards.ts
 *   npx tsx scripts/check-game-standards.ts --only=mineminer,bridges
 *   npx tsx scripts/check-game-standards.ts --strict          # exit 1 on any failure
 *   npx tsx scripts/check-game-standards.ts --json            # machine-readable report
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

type RuleId =
  | 'entry-json'
  | 'readme-standard'
  | 'game-bar'
  | 'no-legacy-nav'
  | 'no-gameplay-title'
  | 'menubar-clearance'
  | 'url-settings'
  | 'site-theme-sync'
  | 'site-audio-sync'
  | 'viewport-dvh'
  | 'viewport-accessible'
  | 'safe-area-insets'
  | 'touch-action'
  | 'escape-handler'
  | 'reduced-motion'
  | 'focus-visible'
  | 'classic-mode';

type Status = 'pass' | 'fail' | 'na';

interface RuleResult {
  rule: RuleId;
  status: Status;
  messages: string[];
}

interface GameReport {
  game: string;
  external: boolean;
  passed: number;
  failed: number;
  na: number;
  rules: Record<RuleId, RuleResult>;
}

const ALL_RULES: readonly RuleId[] = [
  'entry-json',
  'readme-standard',
  'game-bar',
  'no-legacy-nav',
  'no-gameplay-title',
  'menubar-clearance',
  'url-settings',
  'site-theme-sync',
  'site-audio-sync',
  'viewport-dvh',
  'viewport-accessible',
  'safe-area-insets',
  'touch-action',
  'escape-handler',
  'reduced-motion',
  'focus-visible',
  'classic-mode',
];

const SHORT_LABELS: Record<RuleId, string> = {
  'entry-json': 'entry',
  'readme-standard': 'readme',
  'game-bar': 'bar',
  'no-legacy-nav': 'noNav',
  'no-gameplay-title': 'noH1',
  'menubar-clearance': 'clear',
  'url-settings': 'url',
  'site-theme-sync': 'theme',
  'site-audio-sync': 'audio',
  'viewport-dvh': 'dvh',
  'viewport-accessible': 'vp',
  'safe-area-insets': 'safe',
  'touch-action': 'touch',
  'escape-handler': 'esc',
  'reduced-motion': 'rmot',
  'focus-visible': 'focus',
  'classic-mode': 'cls',
};

const argv = process.argv.slice(2);
const flag = (name: string) => argv.includes(`--${name}`);
const opt = (name: string, fallback: string) => {
  const prefix = `--${name}=`;
  const hit = argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
};
const listOpt = (name: string): string[] | null => {
  const raw = opt(name, '\u0000');
  if (raw === '\u0000') return null;
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

if (flag('help')) {
  console.log(
    [
      'usage: check-game-standards [--root=<path>] [--only=game1,game2] [--strict] [--json] [--quiet]',
      '',
      'Audits games/* against docs/game-standards.md.',
      '  --only=...   Comma-separated game directory names',
      '  --strict     Exit with code 1 if any game fails any rule',
      '  --json       Output machine-readable JSON report',
      '  --quiet      Print summary table only (omit per-game detail)',
    ].join('\n')
  );
  process.exit(0);
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(opt('root', path.join(HERE, '..')));
const GAMES_DIR = path.join(ROOT, 'games');
const ONLY = listOpt('only');
const STRICT = flag('strict');
const JSON_OUT = flag('json');
const QUIET = flag('quiet');

const SKIP_DIRS = new Set([
  '.git',
  'node_modules',
  'demo',
  'e2e',
  'dist',
  'build',
  'vendor',
  '.themecad',
  '.tartlet',
  'test',
  'tests',
  'docs',
]);

async function readText(filePath: string): Promise<string | null> {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch {
    return null;
  }
}

async function collectFiles(
  dir: string,
  exts: Set<string>,
  maxDepth = 4,
  depth = 0
): Promise<string[]> {
  if (depth > maxDepth) return [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const out: string[] = [];
  for (const ent of entries) {
    if (ent.name.startsWith('.') && ent.name !== '.themecad') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (SKIP_DIRS.has(ent.name)) continue;
      out.push(...(await collectFiles(full, exts, maxDepth, depth + 1)));
    } else if (ent.isFile()) {
      const ext = path.extname(ent.name).toLowerCase();
      if (exts.has(ext)) out.push(full);
    }
  }
  return out;
}

function makeResult(rule: RuleId, status: Status, messages: string[] = []): RuleResult {
  return { rule, status, messages };
}

function isExternalHref(href: unknown): boolean {
  return typeof href === 'string' && (/^https?:\/\//i.test(href) || href.startsWith('//'));
}

const JARGON_PATTERNS: ReadonlyArray<{ re: RegExp; term: string }> = [
  { re: /\bmarkov\b/i, term: 'Markov' },
  { re: /\boklab\b/i, term: 'OKLab' },
  { re: /\btartlet\b/i, term: 'Tartlet' },
  { re: /\bthemecad\b/i, term: 'ThemeCAD' },
  { re: /\bweb worker\b/i, term: 'Web Worker' },
  { re: /\bminimax\b/i, term: 'minimax' },
  { re: /\b(?:audio-)?dsp\b/i, term: 'DSP' },
  { re: /\bclassifier\b/i, term: 'classifier' },
  { re: /\bclient-side\b/i, term: 'client-side' },
  { re: /\bno build step\b/i, term: 'no build step' },
  { re: /\bno dependencies\b/i, term: 'no dependencies' },
  { re: /\bcellular automat(?:on|a)\b/i, term: 'cellular automaton' },
  { re: /\btess?ellations?\b/i, term: 'tessellation' },
  { re: /\bautostereogram\b/i, term: 'autostereogram' },
  { re: /\bprocedural(?:ly)?\b/i, term: 'procedural' },
  { re: /\bvoxels?\b/i, term: 'voxel' },
  { re: /\blattice\b/i, term: 'lattice' },
  { re: /\bbase\s*16\b/i, term: 'base 16' },
];

function findJargon(text: string): string[] {
  return JARGON_PATTERNS.filter(({ re }) => re.test(text)).map(({ term }) => term);
}

async function auditGame(gameName: string): Promise<GameReport> {
  const gameDir = path.join(GAMES_DIR, gameName);
  const rules = {} as Record<RuleId, RuleResult>;

  // 1. entry.json
  const entryPath = path.join(gameDir, 'entry.json');
  const entryRaw = await readText(entryPath);
  let entry: Record<string, unknown> | null = null;
  const entryMsgs: string[] = [];

  if (!entryRaw) {
    entryMsgs.push('Missing entry.json sidecar');
  } else {
    try {
      entry = JSON.parse(entryRaw) as Record<string, unknown>;
      for (const field of [
        'id',
        'title',
        'category',
        'href',
        'readme',
        'icon',
        'launchLabel',
        'pitch',
      ]) {
        if (typeof entry[field] !== 'string' || !String(entry[field]).trim()) {
          entryMsgs.push(`entry.json missing non-empty "${field}"`);
        }
      }
      if (
        !Array.isArray(entry.tags) ||
        entry.tags.length === 0 ||
        entry.tags.some((t: unknown) => typeof t !== 'string' || !t.trim())
      ) {
        entryMsgs.push('entry.json missing non-empty "tags" array of strings');
      }
      if (typeof entry.title === 'string') {
        const titleJargon = findJargon(entry.title);
        if (titleJargon.length) {
          entryMsgs.push(
            `entry.json title ("${entry.title}") contains technical jargon: ${titleJargon.join(', ')}`
          );
        }
      }
      if (typeof entry.pitch === 'string') {
        const plainPitch = entry.pitch.replace(/<[^>]*>/g, '').trim();
        if (plainPitch.length < 30) {
          entryMsgs.push(`entry.json pitch too short (${plainPitch.length} chars; target 60-240)`);
        } else if (plainPitch.length > 340) {
          entryMsgs.push(`entry.json pitch too long (${plainPitch.length} chars; target 60-240)`);
        }
        const pitchJargon = findJargon(plainPitch);
        if (pitchJargon.length) {
          entryMsgs.push(
            `entry.json pitch contains jargon/assumed knowledge (${pitchJargon.join(', ')}) — rewrite in plain player-facing language`
          );
        }
      }
    } catch (err) {
      entryMsgs.push(`entry.json invalid JSON: ${(err as Error).message}`);
    }
  }
  rules['entry-json'] = makeResult('entry-json', entryMsgs.length ? 'fail' : 'pass', entryMsgs);

  const external = isExternalHref(entry?.href);

  // 2. COGNOTIK.md (or configured readme)
  const readmeRel =
    typeof entry?.readme === 'string' && entry.readme.trim() ? entry.readme : 'COGNOTIK.md';
  const readmePath = path.join(gameDir, readmeRel);
  const readmeText = await readText(readmePath);
  const readmeMsgs: string[] = [];

  if (!readmeText) {
    readmeMsgs.push(`Missing ${readmeRel}`);
  } else {
    const lines = readmeText.split(/\r?\n/);
    if (lines.length < 45) {
      readmeMsgs.push(`${readmeRel} is too brief (${lines.length} lines; target 60-180)`);
    } else if (lines.length > 260) {
      readmeMsgs.push(`${readmeRel} is overly long (${lines.length} lines; target 60-180)`);
    }

    const h1Match = /^#\s+(.+)$/m.exec(readmeText);
    if (!h1Match) {
      readmeMsgs.push(`${readmeRel} missing top-level "# <Title>" heading`);
    } else {
      const h1 = h1Match[1].trim();
      if (/!\[|<img/i.test(h1)) {
        readmeMsgs.push(`${readmeRel} H1 contains embedded image markup`);
      } else if (typeof entry?.title === 'string') {
        const norm = (s: string) =>
          s
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
        if (norm(h1) !== norm(entry.title)) {
          readmeMsgs.push(
            `${readmeRel} H1 ("${h1}") does not match entry.json title ("${entry.title}")`
          );
        }
      }
    }

    const headings = Array.from(readmeText.matchAll(/^##\s+(.+)$/gm)).map((m) =>
      m[1].trim().toLowerCase()
    );
    const hasWhat = headings.some((h) => h.includes('what is this') || h.includes('overview'));
    const hasWhy = headings.some((h) => h.includes('why it') || h.includes('interesting'));
    const hasWho = headings.some((h) => h.includes('who might') || h.includes('who is this'));
    const hasGithubSection = headings.some(
      (h) => h.includes('github') || h.includes('feedback') || h.includes('make it real')
    );
    const hasGithubLink = /https:\/\/github\.com\/[^\s)"'>]+/i.test(readmeText);
    if (!hasWhat) readmeMsgs.push(`${readmeRel} missing "## What is this?" section`);
    if (!hasWhy) readmeMsgs.push(`${readmeRel} missing "## Why it's interesting" section`);
    if (!hasWho) readmeMsgs.push(`${readmeRel} missing "## Who might enjoy this" section`);
    if (!hasGithubSection || !hasGithubLink) {
      readmeMsgs.push(
        `${readmeRel} missing GitHub feedback/ideas invitation section with https://github.com/... link`
      );
    }
  }
  rules['readme-standard'] = makeResult(
    'readme-standard',
    readmeMsgs.length ? 'fail' : 'pass',
    readmeMsgs
  );

  // Inspect index.html (local games)
  const indexPath = path.join(gameDir, 'index.html');
  const html = await readText(indexPath);

  // 3. game-bar
  if (!html) {
    rules['game-bar'] = makeResult(
      'game-bar',
      external ? 'na' : 'fail',
      external ? ['External subdomain game without root index.html'] : ['Missing index.html']
    );
  } else {
    const hasBar = /cognotik:game-bar:start/i.test(html) && /\/js\/game-bar\.js/i.test(html);
    rules['game-bar'] = makeResult(
      'game-bar',
      hasBar ? 'pass' : 'fail',
      hasBar ? [] : ['index.html missing <cognotik-game-bar> block (run npm run game-bar:apply)']
    );
  }

  // 4. no-legacy-nav
  if (!html) {
    rules['no-legacy-nav'] = makeResult('no-legacy-nav', external ? 'na' : 'fail', []);
  } else {
    const navMsgs: string[] = [];
    const navPatterns: Array<{ re: RegExp; desc: string }> = [
      {
        re: /<a\b[^>]*(?:id|class)=["'][^"']*home-link[^"']*["'][^>]*>/gi,
        desc: 'legacy .home-link / #home-link anchor',
      },
      { re: /<a\b[^>]*id=["']gm-home["'][^>]*>/gi, desc: 'legacy #gm-home anchor' },
      { re: /<a\b[^>]*href=["']\/["'][^>]*>/gi, desc: 'legacy hub link href="/"' },
      {
        re: /<a\b[^>]*href=["']\.\.\/(?:\.\.\/)?(?:index\.html)?["'][^>]*>/gi,
        desc: 'legacy relative hub link href="../..."',
      },
    ];
    for (const { re, desc } of navPatterns) {
      if (re.test(html)) navMsgs.push(`index.html contains ${desc}`);
    }
    rules['no-legacy-nav'] = makeResult('no-legacy-nav', navMsgs.length ? 'fail' : 'pass', navMsgs);
  }

  // 5. no-gameplay-title
  if (!html) {
    rules['no-gameplay-title'] = makeResult('no-gameplay-title', external ? 'na' : 'fail', []);
  } else {
    const titleMsgs: string[] = [];
    // Strip modal/title-screen overlays so start-screen H1s are allowed.
    const withoutOverlays = html.replace(
      /<(div|section)\b[^>]*(?:id|class)=["'][^"']*(?:screen-title|start-screen|title-screen|overlay|modal)[^"']*["'][^>]*>[\s\S]*?<\/\1>/gi,
      ''
    );
    const h1Hit = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(withoutOverlays);
    if (h1Hit) {
      const text = h1Hit[1].replace(/<[^>]*>/g, '').trim();
      titleMsgs.push(
        `Persistent gameplay <h1> found ("${text.slice(0, 40)}") — move to start overlay or remove`
      );
    }
    const brandTitleHit = /class=["'][^"']*\bbrand-title\b[^"']*["']/i.test(withoutOverlays);
    if (brandTitleHit) {
      titleMsgs.push('Persistent .brand-title found in gameplay HUD');
    }
    rules['no-gameplay-title'] = makeResult(
      'no-gameplay-title',
      titleMsgs.length ? 'fail' : 'pass',
      titleMsgs
    );
  }

  // Collect CSS and JS/TS files
  const cssFiles = await collectFiles(gameDir, new Set(['.css']));
  const jsFiles = await collectFiles(gameDir, new Set(['.js', '.mjs', '.ts']));

  let allCss = '';
  for (const f of cssFiles) {
    const t = await readText(f);
    if (t) allCss += `\n/* ${path.relative(gameDir, f)} */\n${t}`;
  }
  if (html) {
    for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      allCss += `\n/* inline <style> */\n${m[1]}`;
    }
  }

  let allJs = '';
  for (const f of jsFiles) {
    const t = await readText(f);
    if (t) allJs += `\n/* ${path.relative(gameDir, f)} */\n${t}`;
  }
  if (html) {
    for (const m of html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)) {
      allJs += `\n/* inline <script> */\n${m[1]}`;
    }
  }

  // 6. menubar-clearance
  if (!html) {
    rules['menubar-clearance'] = makeResult('menubar-clearance', external ? 'na' : 'fail', []);
  } else {
    const hasClearanceVar =
      /--cognotik-(?:safe-left|safe-top|bar-height|pill-width|pill-height)/.test(allCss);
    rules['menubar-clearance'] = makeResult(
      'menubar-clearance',
      hasClearanceVar ? 'pass' : 'fail',
      hasClearanceVar
        ? []
        : [
            'CSS does not reference --cognotik-safe-left, --cognotik-safe-top, or --cognotik-bar-height',
          ]
    );
  }

  // 7. url-settings
  // Must use history.replaceState or history.pushState alongside URLSearchParams (or hash state)
  const hasHistoryWrite = /\bhistory\.(?:replaceState|pushState)\s*\(/.test(allJs);
  const hasUrlRead = /\bURLSearchParams\b/.test(allJs) || /\blocation\.hash\b/.test(allJs);
  const urlMsgs: string[] = [];
  if (!hasHistoryWrite || !hasUrlRead) {
    urlMsgs.push(
      'No bidirectional URL settings persistence detected (expected URLSearchParams + history.replaceState/pushState)'
    );
  }
  rules['url-settings'] = makeResult('url-settings', urlMsgs.length ? 'fail' : 'pass', urlMsgs);

  // 8. site-theme-sync
  const hasThemeKey = /['"]cognotik:theme['"]/.test(allJs);
  const hasThemeEvent = /['"]cognotik:themechange['"]/.test(allJs);
  const themeMsgs: string[] = [];
  if (!hasThemeKey) themeMsgs.push('Missing cognotik:theme storage sync');
  if (!hasThemeEvent) themeMsgs.push('Missing cognotik:themechange event listener/dispatch');
  rules['site-theme-sync'] = makeResult(
    'site-theme-sync',
    themeMsgs.length ? 'fail' : 'pass',
    themeMsgs
  );

  // 9. site-audio-sync
  const usesAudio =
    /\b(?:AudioContext|webkitAudioContext)\b/.test(allJs) ||
    /<tartlet-player\b/i.test(html || '') ||
    /tartlet-player/i.test(allJs);

  if (!usesAudio) {
    rules['site-audio-sync'] = makeResult('site-audio-sync', 'na', [
      'Silent game (no Web Audio / Tartlet detected)',
    ]);
  } else {
    const hasAudioKey = /['"]cognotik:audio['"]/.test(allJs);
    const hasAudioEvent = /['"]cognotik:audiochange['"]/.test(allJs);
    const audioMsgs: string[] = [];
    if (!hasAudioKey) audioMsgs.push('Audio game missing cognotik:audio localStorage sync');
    if (!hasAudioEvent) audioMsgs.push('Audio game missing cognotik:audiochange event sync');
    rules['site-audio-sync'] = makeResult(
      'site-audio-sync',
      audioMsgs.length ? 'fail' : 'pass',
      audioMsgs
    );
  }

  // 10. viewport-dvh
  const uses100vh = /\b100vh\b/.test(allCss);
  const uses100dvh = /\b100dvh\b/.test(allCss);
  if (!uses100vh) {
    rules['viewport-dvh'] = makeResult('viewport-dvh', 'pass', []);
  } else if (uses100dvh) {
    rules['viewport-dvh'] = makeResult('viewport-dvh', 'pass', []);
  } else {
    rules['viewport-dvh'] = makeResult('viewport-dvh', 'fail', [
      'CSS uses 100vh without pairing 100dvh fallback',
    ]);
  }

  // Resolve primary HTML (fallback to web/index.html for external repos like vocal_parkour)
  const webHtml = html || (await readText(path.join(gameDir, 'web', 'index.html')));

  // 11. viewport-accessible
  if (!webHtml) {
    rules['viewport-accessible'] = makeResult('viewport-accessible', 'fail', [
      'Missing index.html (or web/index.html)',
    ]);
  } else {
    const vpMatch = /<meta\b[^>]*name=["']viewport["'][^>]*>/i.exec(webHtml);
    const vpMsgs: string[] = [];
    if (!vpMatch) {
      vpMsgs.push('Missing <meta name="viewport"> tag');
    } else {
      const tag = vpMatch[0];
      if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0+)?\b/i.test(tag)) {
        vpMsgs.push('Viewport meta disables pinch-zoom (remove user-scalable=no / maximum-scale=1)');
      }
      if (!/viewport-fit\s*=\s*cover/i.test(tag)) {
        vpMsgs.push('Viewport meta missing viewport-fit=cover');
      }
    }
    rules['viewport-accessible'] = makeResult(
      'viewport-accessible',
      vpMsgs.length ? 'fail' : 'pass',
      vpMsgs
    );
  }

  // 12. safe-area-insets
  const hasSafeArea = /safe-area-inset-/i.test(allCss);
  rules['safe-area-insets'] = makeResult(
    'safe-area-insets',
    hasSafeArea ? 'pass' : 'fail',
    hasSafeArea ? [] : ['CSS does not reference env(safe-area-inset-*)']
  );

  // 13. touch-action
  const hasTouchAction = /\btouch-action\s*:/i.test(allCss) || /\btouchAction\b/.test(allJs);
  rules['touch-action'] = makeResult(
    'touch-action',
    hasTouchAction ? 'pass' : 'fail',
    hasTouchAction ? [] : ['CSS/JS does not set touch-action on interactive playfield']
  );

  // 14. escape-handler
  const hasEscape = /['"]Escape['"]/.test(allJs);
  rules['escape-handler'] = makeResult(
    'escape-handler',
    hasEscape ? 'pass' : 'fail',
    hasEscape ? [] : ['JS does not handle Escape key for modal dismiss / pause']
  );

  // 15. reduced-motion
  const hasReducedMotion = /prefers-reduced-motion/i.test(allCss + '\n' + allJs);
  rules['reduced-motion'] = makeResult(
    'reduced-motion',
    hasReducedMotion ? 'pass' : 'fail',
    hasReducedMotion ? [] : ['CSS/JS does not respect prefers-reduced-motion']
  );

  // 16. focus-visible
  const hasFocusVisible = /:focus-visible\b/.test(allCss);
  rules['focus-visible'] = makeResult(
    'focus-visible',
    hasFocusVisible ? 'pass' : 'fail',
    hasFocusVisible ? [] : ['CSS missing :focus-visible keyboard focus styles']
  );

  // 17. classic-mode
  const hasClassicUrl = /['"]classic['"]/.test(allJs);
  const hasClassicUi =
    /classic/i.test(webHtml || '') &&
    (/(?:classic-mode|classicMode|isClassic|data-classic|btn-classic|toggle-classic|cfg-classic|mode-classic)/i.test(
      (webHtml || '') + '\n' + allJs
    ));
  const classicMsgs: string[] = [];
  if (!hasClassicUrl) classicMsgs.push('JS does not support ?classic=1 URL parameter');
  if (!hasClassicUi) classicMsgs.push('Missing Classic Mode UI toggle / indicator');
  rules['classic-mode'] = makeResult(
    'classic-mode',
    classicMsgs.length ? 'fail' : 'pass',
    classicMsgs
  );

  let passed = 0;
  let failed = 0;
  let na = 0;
  for (const r of ALL_RULES) {
    if (rules[r].status === 'pass') passed++;
    else if (rules[r].status === 'fail') failed++;
    else na++;
  }

  return { game: gameName, external, passed, failed, na, rules };
}

function pad(s: string, len: number): string {
  return s.length >= len ? s : s + ' '.repeat(len - s.length);
}

async function main() {
  const entries = await fs.readdir(GAMES_DIR, { withFileTypes: true });
  const dirs = entries
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .filter((name) => !ONLY || ONLY.includes(name))
    .sort();

  const reports: GameReport[] = [];
  for (const name of dirs) {
    reports.push(await auditGame(name));
  }

  const totalFailedGames = reports.filter((r) => r.failed > 0).length;
  const totalFailedChecks = reports.reduce((acc, r) => acc + r.failed, 0);

  if (JSON_OUT) {
    console.log(
      JSON.stringify(
        {
          checkedAt: new Date().toISOString(),
          gamesChecked: reports.length,
          gamesPassing: reports.length - totalFailedGames,
          gamesFailing: totalFailedGames,
          totalFailedChecks,
          reports,
        },
        null,
        2
      )
    );
  } else {
    const colW = 7;
    const header =
      pad('Game', 22) + ALL_RULES.map((r) => pad(SHORT_LABELS[r], colW)).join('') + 'Score';
    console.log(header);
    console.log('-'.repeat(header.length));

    for (const rep of reports) {
      const cells = ALL_RULES.map((r) => {
        const st = rep.rules[r].status;
        const sym = st === 'pass' ? 'PASS' : st === 'na' ? 'N/A' : 'FAIL';
        return pad(sym, colW);
      }).join('');
      const applicable = rep.passed + rep.failed;
      console.log(`${pad(rep.game, 22)}${cells}${rep.passed}/${applicable}`);
    }

    console.log('-'.repeat(header.length));
    console.log(
      `Summary: ${reports.length} games checked, ${reports.length - totalFailedGames} fully compliant, ${totalFailedGames} needing updates (${totalFailedChecks} rule failures).`
    );

    if (!QUIET) {
      const failing = reports.filter((r) => r.failed > 0);
      if (failing.length) {
        console.log('\nActionable Findings:');
        for (const rep of failing) {
          console.log(`\n  [${rep.game}] (${rep.failed} failed)`);
          for (const rule of ALL_RULES) {
            const res = rep.rules[rule];
            if (res.status !== 'fail') continue;
            for (const msg of res.messages) {
              console.log(`    - (${rule}) ${msg}`);
            }
          }
        }
      }
    }
  }

  if (STRICT && totalFailedChecks > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
