#!/usr/bin/env node
/**
 * render-preview.mjs
 *
 * Validates an SVG and renders a multi-size dark + light contact sheet PNG
 * for visual inspection and iterative refinement.
 *
 * Usage:
 *   node .agents/skills/cognotik-game-svg-icon/scripts/render-preview.mjs \
 *     --svg games/<game>/logo.svg \
 *     --out /tmp/logo-preview.png \
 *     [--mode hero|favicon] \
 *     [--sizes 512,256,128]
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
  node render-preview.mjs --svg <file.svg> --out <preview.png> [--mode hero|favicon] [--sizes 512,256,128]

Modes:
  hero     Renders 512, 256, 128 px on dark (#0a0d14) and light (#f6f8fa) backgrounds.
  favicon  Renders 64, 32, 16 px (actual size + 4x pixel-zoom for 16px/32px) on dark and light backgrounds.`);
  process.exit(0);
}

const svgPath = getArg('--svg');
const outPath = getArg('--out');
const mode = getArg('--mode', 'hero');
const sizesArg = getArg('--sizes');

if (!svgPath || !outPath) {
  console.error('Error: --svg and --out are required.');
  process.exit(1);
}

if (!fs.existsSync(svgPath)) {
  console.error(`Error: SVG file not found: ${svgPath}`);
  process.exit(1);
}

const rawSvg = fs.readFileSync(svgPath, 'utf8');
const svgBytes = Buffer.byteLength(rawSvg, 'utf8');

// Basic static SVG validation
const warnings = [];
const errors = [];

if (!/<svg\b/i.test(rawSvg) || !/<\/svg>\s*$/i.test(rawSvg.trim())) {
  errors.push('File does not appear to be a complete <svg>...</svg> document.');
}
if (!/xmlns=["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(rawSvg)) {
  warnings.push('Missing xmlns="http://www.w3.org/2000/svg" attribute.');
}
const vbMatch = rawSvg.match(/viewBox=["']\s*([-\d.]+)[,\s]+([-\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*["']/i);
if (!vbMatch) {
  errors.push('Missing explicit viewBox="x y w h" attribute.');
}
if (/href=["']https?:\/\//i.test(rawSvg) || /@import\s+url\(/i.test(rawSvg)) {
  warnings.push('External URL reference detected; SVGs should be 100% self-contained.');
}
if (/<script\b/i.test(rawSvg)) {
  errors.push('<script> tags are not allowed in game SVGs or favicons.');
}

const primitiveCount = (rawSvg.match(/<(path|circle|ellipse|rect|polygon|polyline|line|text)\b/gi) || []).length;
const viewBoxWidth = vbMatch ? Number(vbMatch[3]) : 512;
const viewBoxHeight = vbMatch ? Number(vbMatch[4]) : 512;

if (mode === 'favicon' && svgBytes > 12 * 1024) {
  warnings.push(`Favicon SVG is ${(svgBytes / 1024).toFixed(1)} KB; aim for < 8 KB.`);
}
if (mode === 'favicon' && /<text\b/i.test(rawSvg)) {
  warnings.push('<text> found in favicon SVG; text is fragile across fonts and illegible at 16px.');
}

if (errors.length > 0) {
  console.error('SVG validation failed:');
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

const sizes = sizesArg
  ? sizesArg.split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0)
  : mode === 'favicon'
    ? [64, 32, 16]
    : [512, 256, 128];

const svgBuf = Buffer.from(rawSvg, 'utf8');

async function rasterizeSvg(targetPx) {
  // Compute density so librsvg rasterizes at >= 2x target resolution before downsampling
  const baseDim = Math.max(viewBoxWidth, viewBoxHeight, 16);
  const density = Math.min(1200, Math.max(72, Math.ceil((targetPx * 2 * 72) / baseDim)));
  return sharp(svgBuf, { density })
    .resize(targetPx, targetPx, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
}

// Build contact sheet layout
const THEMES = [
  { name: 'DARK (#0a0d14)', bg: '#0a0d14', cardBg: '#111622', border: '#273147', text: '#cdd9e5' },
  { name: 'LIGHT (#f6f8fa)', bg: '#f6f8fa', cardBg: '#ffffff', border: '#d0d7de', text: '#24292f' },
];

// Build column specs
const cols = [];
for (const sz of sizes) {
  cols.push({ label: `${sz}×${sz}`, renderPx: sz, displayPx: sz, nearest: false });
  if (mode === 'favicon' && sz <= 32) {
    const zoom = sz <= 16 ? 4 : 3;
    cols.push({
      label: `${sz}px (${zoom}× zoom)`,
      renderPx: sz,
      displayPx: sz * zoom,
      nearest: true,
    });
  }
}

const PAD = 28;
const GAP = 24;
const LABEL_H = 26;
const HEADER_H = 32;
const CELL_PAD = 14;

const maxDisplay = Math.max(...cols.map((c) => c.displayPx), 64);
const cellH = maxDisplay + CELL_PAD * 2 + LABEL_H;
const rowH = HEADER_H + cellH + PAD;
const colWidths = cols.map((c) => Math.max(c.displayPx + CELL_PAD * 2, 108));
const sheetW = PAD * 2 + colWidths.reduce((a, b) => a + b, 0) + GAP * (cols.length - 1);
const sheetH = PAD + rowH * THEMES.length;

// Render background + labels SVG layer
const bgParts = [
  `<svg xmlns="http://www.w3.org/2000/svg" width="${sheetW}" height="${sheetH}" viewBox="0 0 ${sheetW} ${sheetH}">`,
];

const composites = [];
const rasterCache = new Map();

for (const col of cols) {
  const key = `${col.renderPx}:${col.displayPx}:${col.nearest}`;
  if (!rasterCache.has(key)) {
    let buf = await rasterizeSvg(col.renderPx);
    if (col.nearest && col.displayPx !== col.renderPx) {
      buf = await sharp(buf)
        .resize(col.displayPx, col.displayPx, { kernel: sharp.kernel.nearest })
        .png()
        .toBuffer();
    }
    rasterCache.set(key, buf);
  }
}

for (let r = 0; r < THEMES.length; r++) {
  const theme = THEMES[r];
  const rowTop = r * rowH;
  bgParts.push(
    `<rect x="0" y="${rowTop}" width="${sheetW}" height="${rowH + (r === THEMES.length - 1 ? PAD : 0)}" fill="${theme.bg}"/>`,
    `<text x="${PAD}" y="${rowTop + 26}" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="700" fill="${theme.text}">${theme.name} — ${path.basename(svgPath)} (${(svgBytes / 1024).toFixed(2)} KB, ${primitiveCount} primitives)</text>`,
  );

  let x = PAD;
  for (let c = 0; c < cols.length; c++) {
    const col = cols[c];
    const cw = colWidths[c];
    const boxY = rowTop + HEADER_H + 8;
    const boxH = maxDisplay + CELL_PAD * 2;
    bgParts.push(
      `<rect x="${x}" y="${boxY}" width="${cw}" height="${boxH}" rx="10" fill="${theme.cardBg}" stroke="${theme.border}" stroke-width="1"/>`,
      `<text x="${x + cw / 2}" y="${boxY + boxH + 18}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" fill="${theme.text}">${col.label}</text>`,
    );

    const imgX = Math.round(x + (cw - col.displayPx) / 2);
    const imgY = Math.round(boxY + (boxH - col.displayPx) / 2);
    const key = `${col.renderPx}:${col.displayPx}:${col.nearest}`;
    composites.push({ input: rasterCache.get(key), left: imgX, top: imgY });

    x += cw + GAP;
  }
}

bgParts.push('</svg>');
const basePng = await sharp(Buffer.from(bgParts.join('\n'), 'utf8')).png().toBuffer();

fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
await sharp(basePng).composite(composites).png({ compressionLevel: 9 }).toFile(outPath);

console.log(
  JSON.stringify(
    {
      ok: true,
      svg: svgPath,
      out: outPath,
      mode,
      viewBox: `${vbMatch[1]} ${vbMatch[2]} ${vbMatch[3]} ${vbMatch[4]}`,
      bytes: svgBytes,
      primitives: primitiveCount,
      sizes,
      warnings,
    },
    null,
    2,
  ),
);
