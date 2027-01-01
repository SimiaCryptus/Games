/**
 * Cohesive custom vector chess piece set for Chromatic Chess (all 13 pieces).
 *
 * Replaces inconsistent OS Unicode/emoji font glyphs (`♟` vs text dingbats) with
 * unified, resolution-independent Staunton-inspired vector illustrations in a
 * canonical 100×100 coordinate space:
 * - `drawPieceVector2D(...)` renders synchronously via cached `Path2D` onto HTML5 Canvas
 *   with zero flicker and infinite HiDPI sharpness at any board size (5×5 to 16×16).
 * - `buildPieceSvg(...)` emits matching inline `<svg>` icons for HTML modals, chips, and promotion pickers.
 */

export const PIECE_SHAPES = {
  // 1. PAWN — Classic turned Staunton pawn (wide base, collar, concave stem, round head)
  P: {
    body: [
      'M 22 88 C 22 81, 28 78, 34 77 L 66 77 C 72 78, 78 81, 78 88 Z',
      'M 33 77 C 37 66, 41 56, 41 47 L 59 47 C 59 56, 63 66, 67 77 Z',
      'M 50 18 A 14.5 14.5 0 1 1 49.99 18 Z',
    ],
    accents: [
      'M 36 47 C 36 43.5, 64 43.5, 64 47 C 64 50.5, 36 50.5, 36 47 Z',
      'M 24 84 L 76 84 L 77 87.5 L 23 87.5 Z',
    ],
    highlights: ['M 44 23 A 6 6 0 0 0 40 31'],
  },

  // 2. ROOK — Sturdy tapered stone tower with 3 crisp battlements & flared corbel neck
  R: {
    body: [
      'M 19 88 C 19 81, 25 78, 31 77 L 69 77 C 75 78, 81 81, 81 88 Z',
      'M 29 77 L 34 42 L 66 42 L 71 77 Z',
      'M 25 42 L 25 19 L 38 19 L 38 28 L 44 28 L 44 19 L 56 19 L 56 28 L 62 28 L 62 19 L 75 19 L 75 42 Z',
    ],
    accents: [
      'M 27 39 L 73 39 L 71 44 L 29 44 Z',
      'M 46.5 53 L 53.5 53 L 53.5 66 L 46.5 66 Z',
      'M 21 84 L 79 84 L 80 87.5 L 20 87.5 Z',
    ],
    highlights: ['M 35 47 L 32 73'],
  },

  // 3. KNIGHT — Classic Staunton warhorse head & arched neck facing left
  N: {
    body: [
      'M 19 88 C 19 81, 25 78, 31 77 L 69 77 C 75 78, 81 81, 81 88 Z',
      'M 30 77 C 30 63, 38 55, 44 49 C 37 51, 30 53, 24 50 C 19 47, 19 41, 24 36 C 30 30, 38 25, 44 21 L 43 11 L 53 18 C 67 19, 76 31, 76 48 C 76 61, 73 70, 70 77 Z',
    ],
    accents: [
      'M 54 18 C 68 20, 78 33, 78 49 C 78 60, 75 69, 71 77 L 65 77 C 68 68, 70 58, 69 47 C 68 34, 61 25, 52 21 Z',
      'M 41 29 A 3.3 3.3 0 1 1 40.99 29 Z',
      'M 21 84 L 79 84 L 80 87.5 L 20 87.5 Z',
    ],
    highlights: ['M 28 42 C 33 36, 40 32, 47 29'],
  },

  // 4. BISHOP — Pointed cathedral mitre dome, central cross emblem, finial orb & collar
  B: {
    body: [
      'M 20 88 C 20 81, 26 78, 32 77 L 68 77 C 74 78, 80 81, 80 88 Z',
      'M 31 77 C 34 68, 37 62, 38 57 L 62 57 C 63 62, 66 68, 69 77 Z',
      'M 50 19 C 32 27, 27 45, 36 57 L 64 57 C 73 45, 68 27, 50 19 Z',
      'M 50 10 A 5.5 5.5 0 1 1 49.99 10 Z',
    ],
    accents: [
      'M 33 57 C 33 53.5, 67 53.5, 67 57 C 67 60.5, 33 60.5, 33 57 Z',
      'M 47.5 31 L 52.5 31 L 52.5 47 L 47.5 47 Z',
      'M 42 36.5 L 58 36.5 L 58 41.5 L 42 41.5 Z',
      'M 22 84 L 78 84 L 79 87.5 L 21 87.5 Z',
    ],
    highlights: ['M 41 28 C 36 35, 35 44, 37 51'],
  },

  // 5. QUEEN — Regal 5-spired scalloped coronet with 5 chromatic pearls
  Q: {
    body: [
      'M 18 88 C 18 81, 24 78, 30 77 L 70 77 C 76 78, 82 81, 82 88 Z',
      'M 27 77 L 25 63 L 75 63 L 73 77 Z',
      'M 25 63 L 16 30 L 34 48 L 38 23 L 50 45 L 62 23 L 66 48 L 84 30 L 75 63 Z',
    ],
    accents: [
      'M 16 21 A 4.8 4.8 0 1 1 15.99 21 Z',
      'M 38 14 A 5.0 5.0 0 1 1 37.99 14 Z',
      'M 50 12 A 5.5 5.5 0 1 1 49.99 12 Z',
      'M 62 14 A 5.0 5.0 0 1 1 61.99 14 Z',
      'M 84 21 A 4.8 4.8 0 1 1 83.99 21 Z',
      'M 26 65 L 74 65 L 73 70 L 27 70 Z',
      'M 20 84 L 80 84 L 81 87.5 L 19 87.5 Z',
    ],
    highlights: ['M 23 39 L 28 59'],
  },

  // 6. KING — Royal double-lobed arch crown with bold apex cross
  K: {
    body: [
      'M 18 88 C 18 81, 24 78, 30 77 L 70 77 C 76 78, 82 81, 82 88 Z',
      'M 27 77 L 25 63 L 75 63 L 73 77 Z',
      'M 25 63 C 14 47, 20 28, 36 29 C 43 29, 48 34, 50 41 C 52 34, 57 29, 64 29 C 80 28, 86 47, 75 63 Z',
      'M 50 24 A 5.5 5.5 0 1 1 49.99 24 Z',
    ],
    accents: [
      'M 46.8 6 L 53.2 6 L 53.2 24 L 46.8 24 Z',
      'M 40.5 11.5 L 59.5 11.5 L 59.5 17.8 L 40.5 17.8 Z',
      'M 47.5 34 L 52.5 34 L 52.5 62 L 47.5 62 Z',
      'M 26 65 L 74 65 L 73 70 L 27 70 Z',
      'M 20 84 L 80 84 L 81 87.5 L 19 87.5 Z',
    ],
    highlights: ['M 25 36 C 21 43, 22 52, 27 58'],
  },

  // 7. AMAZON (Z: Queen + Knight) — Grand 3-spire Valkyrie crown framing a radiant star-knight emblem
  Z: {
    body: [
      'M 17 88 C 17 81, 23 78, 29 77 L 71 77 C 77 78, 83 81, 83 88 Z',
      'M 27 77 L 14 29 L 34 46 L 50 15 L 66 46 L 86 29 L 73 77 Z',
    ],
    accents: [
      'M 50 32 L 57 48 L 72 53 L 57 58 L 50 72 L 43 58 L 28 53 L 43 48 Z',
      'M 14 20 A 4.6 4.6 0 1 1 13.99 20 Z',
      'M 50 7 A 5.4 5.4 0 1 1 49.99 7 Z',
      'M 86 20 A 4.6 4.6 0 1 1 85.99 20 Z',
      'M 19 84 L 81 84 L 82 87.5 L 18 87.5 Z',
    ],
    highlights: ['M 21 38 L 29 68'],
  },

  // 8. CHANCELLOR (C: Rook + Knight) — Crenellated Rook fortress base crowned with a sculpted warhorse head
  C: {
    body: [
      'M 18 88 C 18 81, 24 78, 30 77 L 70 77 C 76 78, 82 81, 82 88 Z',
      'M 25 77 L 25 53 L 35 53 L 35 59 L 44 59 L 44 53 L 56 53 L 56 59 L 65 59 L 65 53 L 75 53 L 75 77 Z',
      'M 36 55 C 37 46, 42 41, 46 37 C 40 38, 33 39, 29 36 C 26 34, 26 29, 30 25 C 36 20, 43 16, 48 14 L 48 7 L 55 13 C 66 15, 73 25, 72 38 C 71 46, 68 51, 65 55 Z',
    ],
    accents: [
      'M 56 13 C 67 16, 75 26, 74 39 C 73 46, 70 51, 67 54 L 62 54 C 65 49, 67 43, 67 37 C 67 27, 62 20, 54 16 Z',
      'M 25 64 L 75 64 L 75 68.5 L 25 68.5 Z',
      'M 20 84 L 80 84 L 81 87.5 L 19 87.5 Z',
    ],
    highlights: ['M 34 30 C 39 25, 44 22, 49 20'],
  },

  // 9. ARCHBISHOP (A: Bishop + Knight) — Tall Gothic cathedral mitre arch framing an inlaid Knight crest
  A: {
    body: [
      'M 19 88 C 19 81, 25 78, 31 77 L 69 77 C 75 78, 81 81, 81 88 Z',
      'M 30 77 C 32 68, 34 62, 35 58 C 24 46, 29 26, 50 16 C 71 26, 76 46, 65 58 C 66 62, 68 68, 70 77 Z',
      'M 50 8.5 A 5.0 5.0 0 1 1 49.99 8.5 Z',
    ],
    accents: [
      'M 40 56 C 41 48, 45 44, 49 41 C 43 42, 38 42, 36 39 C 34 37, 35 33, 40 30 L 49 24 L 54 28 C 61 30, 64 38, 62 48 L 59 56 Z',
      'M 33 59 L 67 59 L 66 64 L 34 64 Z',
      'M 21 84 L 79 84 L 80 87.5 L 20 87.5 Z',
    ],
    highlights: ['M 38 26 C 32 34, 31 44, 35 53'],
  },

  // 10. ARCHER (H: Diagonal Slider + Ranged Shot) — Sculpted recurve bow & drawn diagonal arrow
  H: {
    body: [
      'M 20 88 C 20 81, 26 78, 32 77 L 68 77 C 74 78, 80 81, 80 88 Z',
      'M 32 77 L 38 56 L 62 56 L 68 77 Z',
      'M 23 53 C 21 30, 38 15, 62 16 L 65 23 C 45 23, 31 35, 31 55 Z',
    ],
    accents: [
      'M 29 57 L 70 16 L 74 20 L 33 61 Z',
      'M 80 11 L 63 14 L 77 28 Z',
      'M 35 55 L 65 55 L 64 59.5 L 36 59.5 Z',
      'M 22 84 L 78 84 L 79 87.5 L 21 87.5 Z',
    ],
    highlights: ['M 28 38 C 32 28, 41 21, 52 20'],
  },

  // 11. EMPRESS (E: Rook + Diag + Cannon) — Imperial tiered pagoda tower with flared cannon spire
  E: {
    body: [
      'M 19 88 C 19 81, 25 78, 31 77 L 69 77 C 75 78, 81 81, 81 88 Z',
      'M 28 77 L 32 60 L 21 57 L 25 51 L 75 51 L 79 57 L 68 60 L 72 77 Z',
      'M 34 51 L 36 38 L 26 35 L 30 29 L 70 29 L 74 35 L 64 38 L 66 51 Z',
      'M 41 29 L 37 14 L 63 14 L 59 29 Z',
    ],
    accents: [
      'M 35 11 L 65 11 L 64 16.5 L 36 16.5 Z',
      'M 27 33 L 73 33 L 71 37 L 29 37 Z',
      'M 23 55 L 77 55 L 75 59 L 25 59 Z',
      'M 50 63 L 56 69 L 50 75 L 44 69 Z',
      'M 21 84 L 79 84 L 80 87.5 L 20 87.5 Z',
    ],
    highlights: ['M 42 18 L 43 27'],
  },

  // 12. MARSHAL (M: Short-Queen + Knight) — Armored heraldic shield crest with 4-point command star
  M: {
    body: [
      'M 19 88 C 19 81, 25 78, 31 77 L 69 77 C 75 78, 81 81, 81 88 Z',
      'M 33 77 L 36 66 C 24 58, 21 43, 22 22 L 36 27 L 50 14 L 64 27 L 78 22 C 79 43, 76 58, 64 66 L 67 77 Z',
    ],
    accents: [
      'M 50 25 L 55.5 39 L 69 44.5 L 55.5 50 L 50 63 L 44.5 50 L 31 44.5 L 44.5 39 Z',
      'M 32 68 L 68 68 L 67 72.5 L 33 72.5 Z',
      'M 21 84 L 79 84 L 80 87.5 L 20 87.5 Z',
    ],
    highlights: ['M 28 28 C 27 42, 30 53, 38 60'],
  },

  // 13. JESTER (J: Void-Mimic) — Three-horned curved Jester's cap with 3 bells & harlequin collar
  J: {
    body: [
      'M 20 88 C 20 81, 26 78, 32 77 L 68 77 C 74 78, 80 81, 80 88 Z',
      'M 33 77 L 38 56 L 62 56 L 67 77 Z',
      'M 35 56 C 28 45, 19 39, 13 45 C 12 30, 26 21, 41 34 C 44 21, 50 14, 50 14 C 50 14, 56 21, 59 34 C 74 21, 88 30, 87 45 C 81 39, 72 45, 65 56 Z',
    ],
    accents: [
      'M 13 48 A 5.6 5.6 0 1 1 12.99 48 Z',
      'M 50 10.5 A 5.6 5.6 0 1 1 49.99 10.5 Z',
      'M 87 48 A 5.6 5.6 0 1 1 86.99 48 Z',
      'M 34 55 L 42 63 L 50 55 L 58 63 L 66 55 L 64 53 L 36 53 Z',
      'M 22 84 L 78 84 L 79 87.5 L 21 87.5 Z',
    ],
    highlights: ['M 21 34 C 27 28, 34 28, 39 34'],
  },
};

const path2DCache = new Map();

function getCompiledPaths(kind) {
  let entry = path2DCache.get(kind);
  if (entry) return entry;
  const def = PIECE_SHAPES[kind] || PIECE_SHAPES.P;
  entry = {
    body: def.body.map((d) => new Path2D(d)),
    accents: (def.accents || []).map((d) => new Path2D(d)),
    highlights: (def.highlights || []).map((d) => new Path2D(d)),
  };
  path2DCache.set(kind, entry);
  return entry;
}

/**
 * Resolves any CSS color string (including ThemeCAD `oklch(...)`) into an `rgb(r, g, b)`
 * string + numeric `[r, g, b]` tuple for fast luminance & Canvas rendering.
 */
let colorProbeCtx = null;
const colorCache = new Map();

export function resolveCssRgb(cssStr, fallback = '#64a8ff') {
  const key = (cssStr || '').trim() || fallback;
  if (colorCache.has(key)) return colorCache.get(key);
  let res = { css: fallback, r: 100, g: 168, b: 255 };
  try {
    if (!colorProbeCtx && typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      colorProbeCtx = c.getContext('2d', { willReadFrequently: true });
    }
    if (colorProbeCtx) {
      colorProbeCtx.clearRect(0, 0, 1, 1);
      colorProbeCtx.fillStyle = fallback;
      colorProbeCtx.fillStyle = key;
      colorProbeCtx.fillRect(0, 0, 1, 1);
      const [r, g, b] = colorProbeCtx.getImageData(0, 0, 1, 1).data;
      res = { css: `rgb(${r}, ${g}, ${b})`, r, g, b };
    }
  } catch {
    // fallback
  }
  colorCache.set(key, res);
  return res;
}

/**
 * Synchronously draws a crisp, shaded vector chess piece centered at `(cx, cy)` inside `tile` px.
 */
export function drawPieceVector2D(ctx, kind, color, cx, cy, tile, tokens = {}) {
  const paths = getCompiledPaths(kind);
  const isWhite = color === 'w';
  const scale = (tile * 0.86) / 100;

  const brand = resolveCssRgb(tokens.brand, '#64a8ff').css;
  const accent = resolveCssRgb(tokens.accent, '#ffb75c').css;

  ctx.save();
  ctx.translate(cx - 50 * scale, cy - 50 * scale);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Ground contact shadow ellipse
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(50, 89.5, 31, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer contrast halo so Black pieces pop on dark squares and White pieces pop on light squares
  ctx.strokeStyle = isWhite ? 'rgba(14, 18, 34, 0.30)' : 'rgba(240, 246, 255, 0.58)';
  ctx.lineWidth = 6.2;
  for (const p of paths.body) {
    ctx.stroke(p);
  }

  // Shaded body gradient (glossy alabaster ivory for White, rich obsidian slate for Black)
  const grad = ctx.createLinearGradient(24, 12, 76, 88);
  if (isWhite) {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#edf2fc');
    grad.addColorStop(1, '#cad6ee');
  } else {
    grad.addColorStop(0, '#445078');
    grad.addColorStop(0.52, '#242b45');
    grad.addColorStop(1, '#121525');
  }

  ctx.fillStyle = grad;
  ctx.strokeStyle = isWhite ? '#171c30' : '#090b14';
  ctx.lineWidth = 3.2;
  for (const p of paths.body) {
    ctx.fill(p);
    ctx.stroke(p);
  }

  // Chromatic accent details (collars, pearls, manes, stars, arrows, bells)
  ctx.fillStyle = isWhite ? brand : accent;
  ctx.strokeStyle = isWhite ? '#171c30' : '#0b0e1b';
  ctx.lineWidth = 1.9;
  for (const p of paths.accents) {
    ctx.fill(p);
    ctx.stroke(p);
  }

  // Specular rim highlight
  ctx.strokeStyle = isWhite ? 'rgba(255, 255, 255, 0.92)' : 'rgba(205, 220, 255, 0.42)';
  ctx.lineWidth = 2.4;
  for (const p of paths.highlights) {
    ctx.stroke(p);
  }

  ctx.restore();
}

/**
 * Generates an inline `<svg>` string matching the 2D board vector artwork for HTML UI badges/cards.
 */
export function buildPieceSvg(kind, color = 'w', { size = 24, brand = 'var(--color-brand, #64a8ff)', accent = 'var(--color-accent, #ffb75c)' } = {}) {
  const def = PIECE_SHAPES[kind] || PIECE_SHAPES.P;
  const isWhite = color === 'w';
  const uid = `pi_${kind}_${color}`;

  const gradTop = isWhite ? '#ffffff' : '#445078';
  const gradMid = isWhite ? '#edf2fc' : '#242b45';
  const gradBot = isWhite ? '#cad6ee' : '#121525';
  const strokeCol = isWhite ? '#171c30' : '#090b14';
  const haloCol = isWhite ? 'rgba(14,18,34,0.28)' : 'rgba(240,246,255,0.52)';
  const accentFill = isWhite ? brand : accent;
  const hiStroke = isWhite ? 'rgba(255,255,255,0.9)' : 'rgba(205,220,255,0.42)';

  const haloPaths = def.body
    .map((d) => `<path d="${d}" fill="none" stroke="${haloCol}" stroke-width="6" stroke-linejoin="round"/>`)
    .join('');
  const bodyPaths = def.body
    .map((d) => `<path d="${d}" fill="url(#${uid})" stroke="${strokeCol}" stroke-width="3.2" stroke-linejoin="round"/>`)
    .join('');
  const accentPaths = (def.accents || [])
    .map((d) => `<path d="${d}" fill="${accentFill}" stroke="${strokeCol}" stroke-width="1.9" stroke-linejoin="round"/>`)
    .join('');
  const hiPaths = (def.highlights || [])
    .map((d) => `<path d="${d}" fill="none" stroke="${hiStroke}" stroke-width="2.4" stroke-linecap="round"/>`)
    .join('');

  return `<svg class="piece-inline-svg" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${uid}" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="${gradTop}"/><stop offset="55%" stop-color="${gradMid}"/><stop offset="100%" stop-color="${gradBot}"/></linearGradient></defs>${haloPaths}${bodyPaths}${accentPaths}${hiPaths}</svg>`;
}
