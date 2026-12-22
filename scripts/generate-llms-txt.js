#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────
   llms.txt generator for Cognotik Games
   - Emits llms.txt from manifest.json following essays/llms.txt style
   - Zero runtime dependencies (Node core only)
   Usage: node scripts/generate-llms-txt.js [--base https://games.cognotik.com]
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

const baseArgIdx = process.argv.indexOf('--base');
const BASE_URL = (
  baseArgIdx !== -1 && process.argv[baseArgIdx + 1]
    ? process.argv[baseArgIdx + 1]
    : 'https://games.cognotik.com'
).replace(/\/+$/, '');

function isExternal(ref) {
  return /^[a-z][a-z0-9+.-]*:/i.test(String(ref || '')) || String(ref || '').startsWith('//');
}

function resolveRef(dir, ref) {
  if (!ref) return '';
  if (isExternal(ref)) return ref;
  const clean = String(ref).split(/[?#]/)[0];
  if (clean.startsWith('/')) {
    return path.posix.normalize(clean.slice(1)).replace(/^(\.\.(\/|$))+/, '');
  }
  return path.posix.normalize(dir ? `${dir}/${clean}` : clean);
}

function toCanonicalUrl(relOrUrl) {
  if (!relOrUrl) return '';
  if (isExternal(relOrUrl)) return relOrUrl;
  const key = mapLocalPathToPublicKey(relOrUrl);
  if (!key) return '';
  return BASE_URL + publicKeyToUrlPath(key);
}

function cleanPitch(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function main() {
  const manifestRaw = await fs.readFile(path.join(ROOT, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);
  const entries = (manifest.entries || []).filter((e) => e && !e.hidden && e.title);

  const lines = [
    '# Cognotik Games',
    '',
    '> An interactive 3D arcade of original browser games — puzzles, strategy, and arcade toys built on mathematical ideas. Free to play in your browser with no installs and no accounts.',
    '',
    '## Overview',
    '',
    `- [Home (3D Arcade)](${BASE_URL}/): Interactive 3D browser arcade showcasing all Cognotik Games.`,
    `- [All Game Pages](${BASE_URL}/directory/): Static catalog of standalone game overviews, videos, and play guides.`,
    `- [Machine-Readable Catalog](${BASE_URL}/manifest.json): Full JSON catalog of all games and metadata.`,
    `- [Media Index](${BASE_URL}/media-index.json): Index of screenshots, icons, and gameplay media.`,
    `- [Sitemap](${BASE_URL}/sitemap.xml): XML sitemap of all indexable game and demo pages.`,
    '',
  ];

  // Group games by primary tag for clean navigation
  const groups = new Map();
  for (const item of entries) {
    const primaryTag =
      Array.isArray(item.tags) && item.tags.length ? String(item.tags[0]).trim() : 'Arcade';
    if (!groups.has(primaryTag)) groups.set(primaryTag, []);
    groups.get(primaryTag).push(item);
  }

  for (const [groupName, items] of groups.entries()) {
    lines.push(`## ${groupName}`);
    lines.push('');
    for (const item of items) {
      const dir = item.dir || '';
      const playUrl = item.href ? toCanonicalUrl(resolveRef(dir, item.href)) : '';
      const companionUrl = item.id ? `${BASE_URL}/${item.id}/` : '';
      const pitch = cleanPitch(item.pitch);
      const links = [];
      if (playUrl) links.push(`Play: ${playUrl}`);
      if (item.video && item.id) links.push(`Video: ${BASE_URL}/${item.id}/video/`);
      if (item.demoSeries && !isExternal(item.demoSeries)) {
        links.push(`Demo Series: ${toCanonicalUrl(resolveRef(dir, item.demoSeries))}`);
      }
      const primaryUrl = companionUrl || playUrl || `${BASE_URL}/`;
      const metaSuffix = links.length ? ` (${links.join(' · ')})` : '';
      lines.push(`- [${item.title}](${primaryUrl}): ${pitch}${metaSuffix}`);
    }
    lines.push('');
  }

  const outPath = path.join(ROOT, 'llms.txt');
  await fs.writeFile(outPath, lines.join('\n'), 'utf8');
  console.log(`✓ llms.txt written with ${entries.length} games (base: ${BASE_URL})`);
}

main().catch((err) => {
  console.error('llms.txt generation failed:', err);
  process.exit(1);
});
