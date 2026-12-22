#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────
     Sitemap generator for Cognotik Games
     - Emits sitemap.xml from manifest.json + active companion pages
     - Excludes dev tools, offline fallbacks, build artifacts, and
       video composition fragments
     - Zero runtime dependencies (Node core only)
     Usage: node scripts/generate-sitemap.js [--base https://your.site]
     ───────────────────────────────────────────────────────────── */

import { createRequire } from 'module';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const { mapLocalPathToPublicKey, publicKeyToUrlPath } = require('./url-routes.cjs');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

// Base URL: override with `--base https://example.com`
const baseArgIdx = process.argv.indexOf('--base');
const BASE_URL = (
  baseArgIdx !== -1 && process.argv[baseArgIdx + 1]
    ? process.argv[baseArgIdx + 1]
    : 'https://games.cognotik.com'
).replace(/\/+$/, '');

function toUrl(relPosix) {
  const key = mapLocalPathToPublicKey(relPosix);
  if (!key) return null;
  return BASE_URL + publicKeyToUrlPath(key);
}

function isExternal(ref) {
  return /^[a-z][a-z0-9+.-]*:/i.test(ref) || ref.startsWith('//');
}

function resolveRef(dir, ref) {
  if (!ref) return '';
  if (isExternal(ref)) return ref;
  const clean = ref.split(/[?#]/)[0];
  if (clean.startsWith('/')) {
    return path.posix.normalize(clean.slice(1)).replace(/^(\.\.(\/|$))+/, '');
  }
  return path.posix.normalize(dir ? `${dir}/${clean}` : clean);
}

function xmlEscape(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function mtimeDate(relPosix) {
  try {
    const stat = await fs.stat(path.join(ROOT, relPosix));
    return stat.mtime.toISOString().split('T')[0];
  } catch {
    return null;
  }
}

async function main() {
  const seen = new Set();
  const entries = [];

  async function addFile(relPosix, priority, changefreq) {
    const lastmod = await mtimeDate(relPosix);
    if (!lastmod) return;
    const loc = toUrl(relPosix);
    if (!loc || seen.has(loc)) return;
    seen.add(loc);
    entries.push({ loc, lastmod, priority, changefreq });
  }

  // Homepage
  await addFile('index.html', '1.0', 'weekly');

  // Companion hub
  await addFile('companion/index.html', '0.7', 'weekly');

  // Manifest-driven local games and their active companion pages
  const manifestRaw = await fs.readFile(path.join(ROOT, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);

  for (const item of manifest.entries || []) {
    if (!item || item.hidden) continue;
    const dir = item.dir || '';

    // Game playable page (local games only)
    if (item.href && !isExternal(item.href)) {
      const gameRel = resolveRef(dir, item.href);
      await addFile(gameRel, '0.9', 'monthly');
    }

    // Companion landing page & optional video page
    if (item.id) {
      await addFile(`companion/${item.id}/index.html`, '0.8', 'monthly');
      if (item.video) {
        await addFile(`companion/${item.id}/video/index.html`, '0.6', 'monthly');
      }
    }

    // Narrated demo series index & episode pages (if present)
    if (item.demoSeries && !isExternal(item.demoSeries)) {
      const seriesRel = resolveRef(dir, item.demoSeries);
      await addFile(seriesRel, '0.7', 'monthly');
      const seriesDirRel = path.posix.dirname(seriesRel);
      const seriesDirAbs = path.join(ROOT, seriesDirRel);
      try {
        const subEntries = await fs.readdir(seriesDirAbs, { withFileTypes: true });
        for (const sub of subEntries) {
          if (!sub.isDirectory()) continue;
          const epRel = path.posix.join(seriesDirRel, sub.name, 'index.html');
          await addFile(epRel, '0.6', 'monthly');
        }
      } catch {
        // ignore missing series directory
      }
    }
  }

  // Stable, descending-priority ordering for readability.
  entries.sort(
    (a, b) => parseFloat(b.priority) - parseFloat(a.priority) || a.loc.localeCompare(b.loc)
  );

  const body = entries
    .map(
      (e) =>
        '  <url>\n' +
        `    <loc>${xmlEscape(e.loc)}</loc>\n` +
        `    <lastmod>${e.lastmod}</lastmod>\n` +
        `    <changefreq>${e.changefreq}</changefreq>\n` +
        `    <priority>${e.priority}</priority>\n` +
        '  </url>'
    )
    .join('\n');

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    body +
    '\n</urlset>\n';

  const outPath = path.join(ROOT, 'sitemap.xml');
  await fs.writeFile(outPath, xml, 'utf8');
  console.log(`✓ sitemap.xml written with ${entries.length} URLs (base: ${BASE_URL})`);
}

main().catch((err) => {
  console.error('Sitemap generation failed:', err);
  process.exit(1);
});
