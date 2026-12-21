// textures.js
// Procedural PBR CanvasTexture generator (albedo + bump + roughness) for stone flagstones,
// chiseled ashlar walls, fluted pillars, and ornate central floor medallions.
// Zero external asset dependencies; all textures are cached by theme/phase key.

import * as THREE from 'three';
import { makeRng } from '../math/prng.js';
import { threatColor, toRoman } from '../config.js';
import { getBiomeStyle, tintHexColor } from '../world/biomes.js';

const floorMatCache = new Map();
const wallMatCache = new Map();
const pillarMatCache = new Map();
const medallionTexCache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Generate a tileable carved stone flagstone texture pair (albedo + bump)
 * with geometric mortar joints, weathered grain, and subtle glowing/gilded inlaid veins.
 */
function generateFlagstoneTextures(baseHex, accentHex, mortarHex, veinHex, seedNum) {
  const size = 512;
  const rng = makeRng(seedNum);

  const albedo = makeCanvas(size, size);
  const actx = albedo.getContext('2d');
  const bump = makeCanvas(size, size);
  const bctx = bump.getContext('2d');

  // Mortar base
  actx.fillStyle = mortarHex;
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#1a1a1a';
  bctx.fillRect(0, 0, size, size);

  // Staggered stone slabs (8 rows x 4 cols)
  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;
  const gap = 4;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset + gap * 0.5;
      const y = r * rh + gap * 0.5;
      const w = cw - gap;
      const h = rh - gap;

      // Slight per-stone tone variation
      const mix = rng();
      actx.fillStyle = mix > 0.5 ? baseHex : accentHex;
      actx.globalAlpha = 0.85 + rng() * 0.15;
      actx.fillRect(x, y, w, h);

      // Highlight bevel on top-left, shadow bevel on bottom-right
      actx.globalAlpha = 0.14;
      actx.fillStyle = '#ffffff';
      actx.fillRect(x, y, w, 3);
      actx.fillRect(x, y, 3, h);
      actx.fillStyle = '#000000';
      actx.fillRect(x, y + h - 3, w, 3);
      actx.fillRect(x + w - 3, y, 3, h);

      // Bump height
      const bVal = 175 + Math.floor(rng() * 45);
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.fillRect(x, y, w, h);
      bctx.fillStyle = '#ffffff';
      bctx.globalAlpha = 0.25;
      bctx.fillRect(x + 2, y + 2, w - 4, 2);
      bctx.globalAlpha = 1;
    }
  }

  // Subtle surface grain & speckles
  actx.globalAlpha = 0.08;
  for (let i = 0; i < 1400; i++) {
    const gx = rng() * size;
    const gy = rng() * size;
    const gs = 1 + rng() * 3;
    actx.fillStyle = rng() > 0.5 ? '#ffffff' : '#000000';
    actx.fillRect(gx, gy, gs, gs);
    bctx.fillStyle = rng() > 0.5 ? '#d0d0d0' : '#808080';
    bctx.globalAlpha = 0.12;
    bctx.fillRect(gx, gy, gs, gs);
  }

  // Subtle geometric inlaid veins along select mortar seams
  actx.globalAlpha = 0.32;
  actx.strokeStyle = veinHex;
  actx.lineWidth = 2;
  actx.beginPath();
  for (let r = 0; r <= rows; r += 2) {
    actx.moveTo(0, r * rh);
    actx.lineTo(size, r * rh);
  }
  actx.stroke();

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.085, 0.085); // matches world meter UVs on ExtrudeGeometry
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(0.085, 0.085);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/**
 * Generate chiseled ashlar masonry texture pair for walls & pillars.
 */
function generateMasonryTextures(wallHex, mortarHex, trimHex, seedNum) {
  const size = 256;
  const rng = makeRng(seedNum);
  const albedo = makeCanvas(size, size);
  const actx = albedo.getContext('2d');
  const bump = makeCanvas(size, size);
  const bctx = bump.getContext('2d');

  actx.fillStyle = mortarHex;
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, size, size);

  const rows = 6;
  const cols = 3;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off + 2;
      const y = r * rh + 2;
      const w = cw - 4;
      const h = rh - 4;

      actx.fillStyle = wallHex;
      actx.globalAlpha = 0.84 + rng() * 0.16;
      actx.fillRect(x, y, w, h);

      // Subtle bevel
      actx.globalAlpha = 0.16;
      actx.fillStyle = '#ffffff';
      actx.fillRect(x, y, w, 2);
      actx.fillStyle = '#000000';
      actx.fillRect(x, y + h - 3, w, 3);

      const bv = 170 + Math.floor(rng() * 55);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, w, h);
    }
  }

  // Carved horizontal ornamental band
  actx.globalAlpha = 0.45;
  actx.fillStyle = trimHex;
  actx.fillRect(0, size * 0.46, size, 6);
  bctx.fillStyle = '#ffffff';
  bctx.fillRect(0, size * 0.46, size, 6);

  // Grain
  actx.globalAlpha = 0.08;
  for (let i = 0; i < 600; i++) {
    actx.fillStyle = rng() > 0.5 ? '#fff' : '#000';
    actx.fillRect(rng() * size, rng() * size, 2, 2);
  }

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/**
 * Generate organic woodland moss/soil (forest), windswept grass (plains),
 * or sculpted snowdrift/ice (snow) procedural PBR floor textures.
 */
function generateNaturalFloorTextures(biomeId, baseHex, accentHex, mortarHex, veinHex, seedNum) {
  const size = 512;
  const rng = makeRng(seedNum);
  const albedo = makeCanvas(size, size);
  const actx = albedo.getContext('2d');
  const bump = makeCanvas(size, size);
  const bctx = bump.getContext('2d');

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, size, size);

  if (biomeId === 'forest') {
    // Organic moss & leaf-litter patches
    for (let i = 0; i < 160; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 14 + rng() * 44;
      actx.fillStyle = rng() > 0.35 ? accentHex : mortarHex;
      actx.globalAlpha = 0.25 + rng() * 0.25;
      actx.beginPath();
      actx.arc(x, y, r, 0, Math.PI * 2);
      actx.fill();

      const bv = 135 + Math.floor(rng() * 75);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.globalAlpha = 0.25;
      bctx.beginPath();
      bctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
      bctx.fill();
    }
    // Small leaf/clover flecks
    for (let i = 0; i < 900; i++) {
      actx.fillStyle = rng() > 0.85 ? veinHex : rng() > 0.5 ? accentHex : mortarHex;
      actx.globalAlpha = 0.35;
      actx.fillRect(rng() * size, rng() * size, 3 + rng() * 4, 2 + rng() * 3);
    }
  } else if (biomeId === 'plains') {
    // Soft rolling meadow patches
    for (let i = 0; i < 95; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const rx = 24 + rng() * 60;
      const ry = 12 + rng() * 28;
      actx.fillStyle = rng() > 0.45 ? accentHex : mortarHex;
      actx.globalAlpha = 0.22;
      actx.beginPath();
      actx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      actx.fill();
    }
    // Woven grass blade strokes & occasional wildflower dots
    for (let i = 0; i < 1500; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const len = 6 + rng() * 10;
      actx.strokeStyle = rng() > 0.94 ? veinHex : rng() > 0.45 ? accentHex : mortarHex;
      actx.globalAlpha = 0.45;
      actx.lineWidth = 1.5;
      actx.beginPath();
      actx.moveTo(x, y);
      actx.lineTo(x + (rng() - 0.5) * 4, y - len);
      actx.stroke();

      bctx.fillStyle = '#cfcfcf';
      bctx.globalAlpha = 0.16;
      bctx.fillRect(x, y - len * 0.5, 2, len);
    }
  } else {
    // Snow: wind-swept snowdrifts & crystalline ice veins
    for (let i = 0; i < 70; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const rx = 40 + rng() * 90;
      const ry = 12 + rng() * 24;
      actx.fillStyle = rng() > 0.4 ? accentHex : mortarHex;
      actx.globalAlpha = 0.26;
      actx.beginPath();
      actx.ellipse(x, y, rx, ry, -0.22 + (rng() - 0.5) * 0.15, 0, Math.PI * 2);
      actx.fill();

      bctx.fillStyle = rng() > 0.4 ? '#e5e5e5' : '#9a9a9a';
      bctx.globalAlpha = 0.28;
      bctx.beginPath();
      bctx.ellipse(x, y, rx, ry, -0.22, 0, Math.PI * 2);
      bctx.fill();
    }
    // Crystalline frost sparkles & subtle ice fractures
    actx.strokeStyle = veinHex;
    actx.globalAlpha = 0.24;
    actx.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) {
      let x = rng() * size;
      let y = rng() * size;
      actx.beginPath();
      actx.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (rng() - 0.5) * 45;
        y += (rng() - 0.5) * 45;
        actx.lineTo(x, y);
      }
      actx.stroke();
    }
    for (let i = 0; i < 800; i++) {
      actx.fillStyle = '#ffffff';
      actx.globalAlpha = 0.42;
      actx.fillRect(rng() * size, rng() * size, 2, 2);
    }
  }

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.085, 0.085);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(0.085, 0.085);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

export function getFloorMaterial(
  pal,
  kind,
  themeId,
  sigma,
  isPreview,
  previewOpacity,
  biomeId = 'city',
  hueBucket = 0
) {
  const key = `${themeId}|${biomeId}|${hueBucket}|${sigma}|${kind}|${isPreview ? previewOpacity.toFixed(2) : '1'}`;
  if (floorMatCache.has(key)) return floorMatCache.get(key);

  const bStyle = biomeId === 'city' ? pal : getBiomeStyle(biomeId, sigma);
  const rawBase =
    biomeId === 'city'
      ? kind === 'home'
        ? pal.floorHomeBase
        : kind === 'shrine'
          ? pal.floorShrineBase
          : pal.floorBase
      : bStyle.floorBase;
  const base = tintHexColor(rawBase, biomeId, hueBucket);
  const accent = tintHexColor(bStyle.floorAccent, biomeId, hueBucket);
  const seed =
    (themeId.length * 997) ^
    (biomeId.length * 313) ^
    (sigma * 131) ^
    (kind.length * 37) ^
    Math.round((hueBucket + 2) * 19);

  const { map, bumpMap } =
    biomeId === 'city'
      ? generateFlagstoneTextures(base, accent, bStyle.floorMortar, bStyle.floorVein, seed)
      : generateNaturalFloorTextures(
          biomeId,
          base,
          accent,
          bStyle.floorMortar,
          bStyle.floorVein,
          seed
        );

  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: biomeId === 'snow' ? 0.1 : 0.16,
    roughness: biomeId === 'snow' ? 0.55 : biomeId === 'city' ? 0.78 : 0.9,
    metalness: biomeId === 'snow' ? 0.18 : 0.08,
    transparent: isPreview,
    opacity: isPreview ? previewOpacity : 1.0,
  });
  floorMatCache.set(key, mat);
  return mat;
}

export function getWallMaterial(
  pal,
  themeId,
  sigma,
  isPreview,
  previewOpacity,
  biomeId = 'city',
  hueBucket = 0
) {
  const key = `${themeId}|${biomeId}|${hueBucket}|${sigma}|w|${isPreview ? previewOpacity.toFixed(2) : '1'}`;
  if (wallMatCache.has(key)) return wallMatCache.get(key);

  const bStyle = biomeId === 'city' ? pal : getBiomeStyle(biomeId, sigma);
  const { map, bumpMap } = generateMasonryTextures(
    tintHexColor(bStyle.wallBase, biomeId, hueBucket * 0.6),
    bStyle.wallMortar,
    bStyle.floorVein,
    (themeId.length * 571) ^ (biomeId.length * 101) ^ (sigma * 73)
  );

  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.18,
    roughness: biomeId === 'snow' ? 0.58 : 0.84,
    metalness: biomeId === 'snow' ? 0.18 : 0.08,
    transparent: isPreview,
    opacity: isPreview ? previewOpacity : 1.0,
  });
  wallMatCache.set(key, mat);
  return mat;
}

export function getPillarMaterial(
  pal,
  themeId,
  sigma,
  isPreview,
  previewOpacity,
  biomeId = 'city',
  hueBucket = 0
) {
  const key = `${themeId}|${biomeId}|${hueBucket}|${sigma}|p|${isPreview ? previewOpacity.toFixed(2) : '1'}`;
  if (pillarMatCache.has(key)) return pillarMatCache.get(key);

  const bStyle = biomeId === 'city' ? pal : getBiomeStyle(biomeId, sigma);
  const { map, bumpMap } = generateMasonryTextures(
    tintHexColor(bStyle.pillarBase, biomeId, hueBucket * 0.6),
    bStyle.wallMortar,
    bStyle.floorVein,
    (themeId.length * 829) ^ (biomeId.length * 149) ^ (sigma * 197)
  );

  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.2,
    roughness: biomeId === 'snow' ? 0.52 : 0.74,
    metalness: biomeId === 'snow' ? 0.22 : 0.14,
    transparent: isPreview,
    opacity: isPreview ? previewOpacity : 1.0,
  });
  pillarMatCache.set(key, mat);
  return mat;
}

/**
 * High-res (512x512) ornate engraved floor medallion with sacred pentagram geometry,
 * compass ticks, Roman numeral depth, and threat halo.
 */
export function getMedallionTexture(depth, isHome, isShrine, sigma, heroLevel, isCity = false) {
  const col = isHome || isCity ? '#fbbf24' : isShrine ? '#c084fc' : threatColor(depth, heroLevel);
  const key = `${depth}|${isHome}|${isCity}|${isShrine}|${sigma}|${col}`;
  if (medallionTexCache.has(key)) return medallionTexCache.get(key);

  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle recessed dark radial backdrop
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 238);
  grad.addColorStop(0, 'rgba(9, 13, 27, 0.58)');
  grad.addColorStop(0.72, 'rgba(9, 13, 27, 0.26)');
  grad.addColorStop(1, 'rgba(9, 13, 27, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 238, 0, Math.PI * 2);
  ctx.fill();

  // Concentric engraved rings
  ctx.strokeStyle = col;
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.arc(cx, cy, 220, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.arc(cx, cy, 198, 0, Math.PI * 2);
  ctx.stroke();

  // 20 compass tick marks
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI * 2) / 20;
    const r0 = i % 4 === 0 ? 198 : 208;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * 220, cy + Math.sin(a) * 220);
    ctx.stroke();
  }

  // Inscribed pentagon + star
  const baseA = sigma === 0 ? -Math.PI / 2 : Math.PI / 2;
  const pts = [];
  for (let k = 0; k < 5; k++) {
    const a = baseA + (k * 2 * Math.PI) / 5;
    pts.push([cx + Math.cos(a) * 184, cy + Math.sin(a) * 184]);
  }
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.stroke();

  // Subtle pentagram star diagonals
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const [x1, y1] = pts[k];
    const [x2, y2] = pts[(k + 2) % 5];
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();

  // Center plaque
  ctx.globalAlpha = 0.96;
  ctx.fillStyle = col;
  ctx.shadowColor = col;
  ctx.shadowBlur = 14;
  ctx.font = '800 94px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isHome ? 'ORIGIN' : isCity ? 'CITY' : toRoman(depth), cx, cy - 16);
  ctx.shadowBlur = 0;

  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.globalAlpha = 0.85;
  const sub = isHome
    ? 'CITY · SANCTUARY'
    : isCity
      ? `HAVEN · DEPTH ${depth}`
      : isShrine
        ? `ORIGIN SHRINE · LVL ${depth}`
        : `${sigma === 0 ? 'DAY' : 'NIGHT'} PENT · LVL ${depth}`;
  ctx.fillText(sub, cx, cy + 62);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  medallionTexCache.set(key, tex);
  return tex;
}
