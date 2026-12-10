#!/usr/bin/env node
/**
 * export-favicons.mjs
 *
 * Exports raster PNG fallbacks (and optional PWA icons) from a finalized favicon SVG.
 *
 * Emits:
 *   <out-dir>/favicon-32.png       (32×32, transparent)
 *   <out-dir>/apple-touch-icon.png (180×180, opaque on --bg)
 *
 * With --pwa:
 *   <out-dir>/icon-192.png         (192×192, transparent)
 *   <out-dir>/icon-512.png         (512×512, transparent)
 *   <out-dir>/maskable-512.png     (512×512, 80% safe zone on --bg)
 *
 * Usage:
 *   node .agents/skills/cognotik-game-svg-icon/scripts/export-favicons.mjs \
 *     --svg games/<game>/favicon.svg \
 *     --out-dir games/<game> \
 *     [--bg "#0a0d14"] \
 *     [--pwa]
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import sharp from 'sharp';

function getArg(flag, fallback = undefined) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  return fallback;
}

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`Usage:
  node export-favicons.mjs --svg <favicon.svg> --out-dir <dir> [--bg "#0a0d14"] [--pwa]`);
  process.exit(0);
}

const svgPath = getArg('--svg');
const outDir = getArg('--out-dir');
const bgHex = getArg('--bg', '#0a0d14');
const withPwa = process.argv.includes('--pwa');

if (!svgPath || !outDir) {
  console.error('Error: --svg and --out-dir are required.');
  process.exit(1);
}
if (!fs.existsSync(svgPath)) {
  console.error(`Error: SVG not found: ${svgPath}`);
  process.exit(1);
}

function parseHex(hex) {
  const clean = hex.replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
    alpha: 1,
  };
}

const bg = parseHex(bgHex);
const rawSvg = fs.readFileSync(svgPath, 'utf8');
const vbMatch = rawSvg.match(/viewBox=["']\s*([-\d.]+)[,\s]+([-\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*["']/i);
const baseDim = vbMatch ? Math.max(Number(vbMatch[3]), Number(vbMatch[4]), 16) : 64;
const svgBuf = Buffer.from(rawSvg, 'utf8');

fs.mkdirSync(outDir, { recursive: true });

async function renderTransparent(size, filename) {
  const density = Math.min(1200, Math.max(72, Math.ceil((size * 2 * 72) / baseDim)));
  const dest = path.join(outDir, filename);
  await sharp(svgBuf, { density })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(dest);
  return dest;
}

const written = [];

// 1. 32×32 PNG fallback favicon
written.push(await renderTransparent(32, 'favicon-32.png'));

// 2. 180×180 opaque Apple Touch Icon
{
  const size = 180;
  const density = Math.min(1200, Math.max(72, Math.ceil((size * 2 * 72) / baseDim)));
  const dest = path.join(outDir, 'apple-touch-icon.png');
  await sharp(svgBuf, { density })
    .resize(size, size, { fit: 'contain', background: bg })
    .flatten({ background: bg })
    .png({ compressionLevel: 9 })
    .toFile(dest);
  written.push(dest);
}

// 3. Optional PWA icon set
if (withPwa) {
  written.push(await renderTransparent(192, 'icon-192.png'));
  written.push(await renderTransparent(512, 'icon-512.png'));

  const size = 512;
  const inner = Math.round(size * 0.8);
  const pad = Math.round((size - inner) / 2);
  const density = Math.min(1200, Math.max(72, Math.ceil((inner * 2 * 72) / baseDim)));
  const art = await sharp(svgBuf, { density })
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  const dest = path.join(outDir, 'maskable-512.png');
  await sharp({ create: { width: size, height: size, channels: 4, background: bg } })
    .composite([{ input: art, top: pad, left: pad }])
    .png({ compressionLevel: 9 })
    .toFile(dest);
  written.push(dest);
}

console.log(JSON.stringify({ ok: true, outDir, bg: bgHex, pwa: withPwa, files: written }, null, 2));
