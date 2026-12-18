/**
 * Bejeweled-inspired Faceted Gem Palette & Canvas2D Renderer.
 *
 * Every gem has both a rich jewel color palette (core, highlight, shadow,
 * rim, caustic glow) AND a distinct geometric cut/silhouette so players can
 * identify gems by color or shape alike.
 *
 * Supports:
 *  - Classic Mode: 9 iconic distinct Bejeweled gems (Ruby Square, Sapphire Round,
 *    Emerald Octagon, Topaz Diamond, Amethyst Triangle, Citrine Hexagon,
 *    Diamond Star-Kite, Aquamarine Teardrop, Rose Quartz Heart).
 *  - Prism Mode: Color × Shape Cartesian product (e.g. 3 vivid colors × 3 iconic
 *    cuts on 9x9) plus Color Aura & Shape Mold partial-clue socket rendering.
 */

export const CLASSIC_GEMS = [
  {
    id: 0,
    name: 'Ruby',
    short: '1',
    shape: 'square',
    base: '#e5253f',
    light: '#ff8da1',
    dark: '#7a071c',
    glow: 'rgba(255, 58, 92, 0.55)',
    rim: '#ffd4dc',
  },
  {
    id: 1,
    name: 'Sapphire',
    short: '2',
    shape: 'round',
    base: '#2068f5',
    light: '#88c4ff',
    dark: '#09247a',
    glow: 'rgba(56, 134, 255, 0.55)',
    rim: '#d6ecff',
  },
  {
    id: 2,
    name: 'Emerald',
    short: '3',
    shape: 'emerald',
    base: '#12b862',
    light: '#85ffbd',
    dark: '#054f28',
    glow: 'rgba(28, 220, 120, 0.52)',
    rim: '#d4ffe8',
  },
  {
    id: 3,
    name: 'Topaz',
    short: '4',
    shape: 'diamond',
    base: '#f5b000',
    light: '#fff08a',
    dark: '#7d4d00',
    glow: 'rgba(255, 198, 28, 0.55)',
    rim: '#fff8cc',
  },
  {
    id: 4,
    name: 'Amethyst',
    short: '5',
    shape: 'triangle',
    base: '#9b30ff',
    light: '#e0a8ff',
    dark: '#410982',
    glow: 'rgba(176, 82, 255, 0.55)',
    rim: '#f1dbff',
  },
  {
    id: 5,
    name: 'Citrine',
    short: '6',
    shape: 'hex',
    base: '#f26419',
    light: '#ffb982',
    dark: '#7a2500',
    glow: 'rgba(255, 122, 46, 0.55)',
    rim: '#ffe2cc',
  },
  {
    id: 6,
    name: 'Diamond',
    short: '7',
    shape: 'kite',
    base: '#cde4f7',
    light: '#ffffff',
    dark: '#5e7e9e',
    glow: 'rgba(218, 240, 255, 0.65)',
    rim: '#ffffff',
  },
  {
    id: 7,
    name: 'Aqua',
    short: '8',
    shape: 'pear',
    base: '#00bcd4',
    light: '#94f7ff',
    dark: '#005161',
    glow: 'rgba(0, 214, 232, 0.52)',
    rim: '#d6fdff',
  },
  {
    id: 8,
    name: 'Rose',
    short: '9',
    shape: 'heart',
    base: '#f23d98',
    light: '#ffa6d4',
    dark: '#7a0a43',
    glow: 'rgba(255, 86, 174, 0.55)',
    rim: '#ffd9ed',
  },
  {
    id: 9,
    name: 'Peridot',
    short: 'A',
    shape: 'marquise',
    base: '#8ce014',
    light: '#dcff8a',
    dark: '#396800',
    glow: 'rgba(154, 240, 38, 0.55)',
    rim: '#eeffcc',
  },
  {
    id: 10,
    name: 'Garnet',
    short: 'B',
    shape: 'cushion',
    base: '#b81d54',
    light: '#ff82ab',
    dark: '#520622',
    glow: 'rgba(214, 48, 108, 0.55)',
    rim: '#ffc9dc',
  },
  {
    id: 11,
    name: 'Tanzanite',
    short: 'C',
    shape: 'pentagon',
    base: '#5c5cff',
    light: '#b8b8ff',
    dark: '#1f1d80',
    glow: 'rgba(108, 108, 255, 0.55)',
    rim: '#e0e0ff',
  },
  {
    id: 12,
    name: 'Jade',
    short: 'D',
    shape: 'oval',
    base: '#00a896',
    light: '#7efce9',
    dark: '#004d45',
    glow: 'rgba(18, 205, 184, 0.52)',
    rim: '#c8fff7',
  },
  {
    id: 13,
    name: 'Amber',
    short: 'E',
    shape: 'star',
    base: '#d97706',
    light: '#fde073',
    dark: '#6b3200',
    glow: 'rgba(245, 158, 11, 0.55)',
    rim: '#fff0b3',
  },
  {
    id: 14,
    name: 'Opal',
    short: 'F',
    shape: 'shield',
    base: '#d8b4fe',
    light: '#ffffff',
    dark: '#6d4b94',
    glow: 'rgba(224, 196, 255, 0.62)',
    rim: '#faf5ff',
  },
  {
    id: 15,
    name: 'Obsidian',
    short: 'G',
    shape: 'lozenge',
    base: '#475569',
    light: '#cbd5e1',
    dark: '#0f172a',
    glow: 'rgba(148, 163, 184, 0.55)',
    rim: '#e2e8f0',
  },
];

export const PRISM_COLORS = [
  {
    name: 'Ruby',
    base: '#e5253f',
    light: '#ff8da1',
    dark: '#7a071c',
    glow: 'rgba(255, 58, 92, 0.55)',
    rim: '#ffd4dc',
  },
  {
    name: 'Sapphire',
    base: '#2068f5',
    light: '#88c4ff',
    dark: '#09247a',
    glow: 'rgba(56, 134, 255, 0.55)',
    rim: '#d6ecff',
  },
  {
    name: 'Emerald',
    base: '#12b862',
    light: '#85ffbd',
    dark: '#054f28',
    glow: 'rgba(28, 220, 120, 0.52)',
    rim: '#d4ffe8',
  },
  {
    name: 'Topaz',
    base: '#f5b000',
    light: '#fff08a',
    dark: '#7d4d00',
    glow: 'rgba(255, 198, 28, 0.55)',
    rim: '#fff8cc',
  },
];

export const PRISM_SHAPES = [
  { name: 'Brilliant', shape: 'round' },
  { name: 'Princess', shape: 'square' },
  { name: 'Trillion', shape: 'triangle' },
  { name: 'Marquise', shape: 'diamond' },
];

export function getGemShortLabel(gemId) {
  return gemId < 9 ? String(gemId + 1) : String.fromCharCode(65 + (gemId - 9));
}

/**
 * Get the gem descriptor for a given gem index (0..size-1), mode, and board size.
 */
export function getGemDef(gemId, mode = 'classic', size = 9) {
  if (mode === 'prism') {
    const shapesPerColor = size === 16 ? 4 : size === 9 ? 3 : 2;
    const colorIdx = Math.floor(gemId / shapesPerColor) % PRISM_COLORS.length;
    const shapeIdx = gemId % shapesPerColor;
    const c = PRISM_COLORS[colorIdx];
    const s = PRISM_SHAPES[shapeIdx];
    return {
      id: gemId,
      name: `${c.name} ${s.name}`,
      short: getGemShortLabel(gemId),
      shape: s.shape,
      base: c.base,
      light: c.light,
      dark: c.dark,
      glow: c.glow,
      rim: c.rim,
      colorIdx,
      shapeIdx,
    };
  }
  return CLASSIC_GEMS[gemId % CLASSIC_GEMS.length];
}

/**
 * Polygon vertices (normalized to radius 1 around origin 0,0) for each gem cut.
 */
export function getOuterPoints(shape) {
  switch (shape) {
    case 'square':
      return [
        [-0.78, -0.78],
        [0.78, -0.78],
        [0.78, 0.78],
        [-0.78, 0.78],
      ];
    case 'round': {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10 - Math.PI / 2;
        pts.push([Math.cos(a) * 0.9, Math.sin(a) * 0.9]);
      }
      return pts;
    }
    case 'emerald':
      return [
        [-0.46, -0.9],
        [0.46, -0.9],
        [0.84, -0.52],
        [0.84, 0.52],
        [0.46, 0.9],
        [-0.46, 0.9],
        [-0.84, 0.52],
        [-0.84, -0.52],
      ];
    case 'diamond':
      return [
        [0, -0.96],
        [0.84, 0],
        [0, 0.96],
        [-0.84, 0],
      ];
    case 'triangle':
      return [
        [0, -0.92],
        [0.9, 0.72],
        [-0.9, 0.72],
      ];
    case 'hex': {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 2;
        pts.push([Math.cos(a) * 0.92, Math.sin(a) * 0.92]);
      }
      return pts;
    }
    case 'kite':
      return [
        [0, -0.96],
        [0.72, -0.22],
        [0.48, 0.88],
        [0, 0.64],
        [-0.48, 0.88],
        [-0.72, -0.22],
      ];
    case 'pear':
      return [
        [0, -0.96],
        [0.52, -0.18],
        [0.78, 0.34],
        [0.56, 0.82],
        [0, 0.96],
        [-0.56, 0.82],
        [-0.78, 0.34],
        [-0.52, -0.18],
      ];
    case 'heart':
      return [
        [0, -0.44],
        [0.42, -0.86],
        [0.88, -0.52],
        [0.84, 0.08],
        [0, 0.94],
        [-0.84, 0.08],
        [-0.88, -0.52],
        [-0.42, -0.86],
      ];
    case 'marquise':
      return [
        [0, -0.98],
        [0.48, -0.45],
        [0.62, 0],
        [0.48, 0.45],
        [0, 0.98],
        [-0.48, 0.45],
        [-0.62, 0],
        [-0.48, -0.45],
      ];
    case 'cushion':
      return [
        [-0.54, -0.84],
        [0.54, -0.84],
        [0.84, -0.54],
        [0.84, 0.54],
        [0.54, 0.84],
        [-0.54, 0.84],
        [-0.84, 0.54],
        [-0.84, -0.54],
      ];
    case 'pentagon': {
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        pts.push([Math.cos(a) * 0.92, Math.sin(a) * 0.92]);
      }
      return pts;
    }
    case 'oval': {
      const pts = [];
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12 - Math.PI / 2;
        pts.push([Math.cos(a) * 0.68, Math.sin(a) * 0.94]);
      }
      return pts;
    }
    case 'star': {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? 0.95 : 0.48;
        pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
      }
      return pts;
    }
    case 'shield':
      return [
        [-0.78, -0.78],
        [0.78, -0.78],
        [0.82, 0.08],
        [0, 0.96],
        [-0.82, 0.08],
      ];
    case 'lozenge':
      return [
        [0, -0.94],
        [0.34, -0.34],
        [0.94, 0],
        [0.34, 0.34],
        [0, 0.94],
        [-0.34, 0.34],
        [-0.94, 0],
        [-0.34, -0.34],
      ];
    default:
      return [
        [-0.8, -0.8],
        [0.8, -0.8],
        [0.8, 0.8],
        [-0.8, 0.8],
      ];
  }
}

function getInnerPoints(outer, scale = 0.56, yOffset = -0.03) {
  return outer.map(([x, y]) => [x * scale, y * scale + yOffset]);
}

function tracePoly(ctx, pts, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const px = cx + pts[i][0] * r;
    const py = cy + pts[i][1] * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * Draw a Bejeweled-style multi-faceted gemstone at (cx, cy) with radius `r`.
 */
export function drawGem(ctx, gemDef, cx, cy, r, opts = {}) {
  const {
    alpha = 1,
    shimmer = 0, // 0..1 glint intensity
    locked = false,
    showNumber = false,
    mini = false,
  } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;

  const outer = getOuterPoints(gemDef.shape);
  const inner = getInnerPoints(outer, gemDef.shape === 'triangle' ? 0.48 : 0.56, -0.02);

  // Subtle drop shadow + colored jewel aura
  if (!mini) {
    ctx.save();
    ctx.shadowColor = gemDef.glow;
    ctx.shadowBlur = r * 0.42;
    ctx.shadowOffsetY = r * 0.08;
    tracePoly(ctx, outer, cx, cy, r);
    ctx.fillStyle = gemDef.dark;
    ctx.fill();
    ctx.restore();
  }

  // Base deep jewel fill
  const baseGrad = ctx.createRadialGradient(
    cx - r * 0.25,
    cy - r * 0.3,
    r * 0.08,
    cx,
    cy,
    r * 1.05
  );
  baseGrad.addColorStop(0, gemDef.light);
  baseGrad.addColorStop(0.45, gemDef.base);
  baseGrad.addColorStop(1, gemDef.dark);

  tracePoly(ctx, outer, cx, cy, r);
  ctx.fillStyle = baseGrad;
  ctx.fill();

  // Bevel facets connecting outer polygon to inner crown table
  const n = outer.length;
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const o1 = outer[i];
    const o2 = outer[next];
    const in1 = inner[i];
    const in2 = inner[next];

    // Compute facet normal direction for directional top-left lighting
    const mx = (o1[0] + o2[0]) * 0.5;
    const my = (o1[1] + o2[1]) * 0.5;
    const lightDot = -mx * 0.62 - my * 0.78; // top-left light source

    ctx.beginPath();
    ctx.moveTo(cx + o1[0] * r, cy + o1[1] * r);
    ctx.lineTo(cx + o2[0] * r, cy + o2[1] * r);
    ctx.lineTo(cx + in2[0] * r, cy + in2[1] * r);
    ctx.lineTo(cx + in1[0] * r, cy + in1[1] * r);
    ctx.closePath();

    if (lightDot > 0.2) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.12 + lightDot * 0.32).toFixed(3)})`;
    } else if (lightDot < -0.15) {
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.1 + -lightDot * 0.34).toFixed(3)})`;
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    }
    ctx.fill();

    if (!mini) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = Math.max(0.6, r * 0.028);
      ctx.stroke();
    }
  }

  // Inner crown table with internal refraction gradient
  const tableGrad = ctx.createLinearGradient(cx - r * 0.4, cy - r * 0.45, cx + r * 0.4, cy + r * 0.45);
  tableGrad.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
  tableGrad.addColorStop(0.38, 'rgba(255, 255, 255, 0.08)');
  tableGrad.addColorStop(0.78, 'rgba(0, 0, 0, 0.06)');
  tableGrad.addColorStop(1, 'rgba(255, 255, 255, 0.28)');

  tracePoly(ctx, inner, cx, cy, r);
  ctx.fillStyle = tableGrad;
  ctx.fill();

  if (!mini) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = Math.max(0.8, r * 0.036);
    ctx.stroke();

    // Crisp specular outer rim
    tracePoly(ctx, outer, cx, cy, r);
    ctx.strokeStyle = locked ? 'rgba(255, 224, 140, 0.72)' : gemDef.rim;
    ctx.lineWidth = Math.max(1, r * 0.052);
    ctx.stroke();

    // Top-left glossy specular glint
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.24, cy - r * 0.28, r * 0.2, r * 0.1, -0.55, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.fill();

    // Animated star sparkle glint
    if (shimmer > 0.02) {
      drawSparkleStar(ctx, cx - r * 0.28, cy - r * 0.3, r * (0.28 + shimmer * 0.34), shimmer);
    }
  }

  // Optional subtle numeric overlay (for Classic Mode / accessibility)
  if (showNumber && !mini) {
    ctx.font = `800 ${Math.round(r * 0.78)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(2.5, r * 0.15);
    ctx.strokeStyle = 'rgba(8, 12, 22, 0.78)';
    ctx.strokeText(gemDef.short, cx, cy + r * 0.04);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(gemDef.short, cx, cy + r * 0.04);
  }

  ctx.restore();
}

/**
 * Draw a 4-point Bejeweled-style specular star sparkle.
 */
export function drawSparkleStar(ctx, x, y, radius, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  ctx.beginPath();
  const inner = radius * 0.22;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? radius : inner;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = radius * 0.7;
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a Prism partial clue inside an empty socket:
 * - 'color': a soft glowing jewel aura ring + droplet hue
 * - 'shape': an etched metallic mold silhouette of the required cut
 */
export function drawPartialClue(ctx, clue, cx, cy, r) {
  if (!clue) return;
  ctx.save();
  if (clue.type === 'color') {
    const c = PRISM_COLORS[clue.value % PRISM_COLORS.length];
    const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r * 0.92);
    grad.addColorStop(0, c.light);
    grad.addColorStop(0.42, c.glow);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    // Inner jewel color ring
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.44, 0, Math.PI * 2);
    ctx.strokeStyle = c.light;
    ctx.lineWidth = Math.max(1.8, r * 0.1);
    ctx.setLineDash([r * 0.22, r * 0.14]);
    ctx.stroke();
  } else if (clue.type === 'shape') {
    const s = PRISM_SHAPES[clue.value % PRISM_SHAPES.length];
    const outer = getOuterPoints(s.shape);
    tracePoly(ctx, outer, cx, cy, r * 0.78);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(225, 236, 255, 0.62)';
    ctx.lineWidth = Math.max(1.6, r * 0.085);
    ctx.setLineDash([r * 0.22, r * 0.14]);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Render a gem into a tiny offscreen data URL (for tray buttons & HTML UI).
 */
const trayIconCache = new Map();
export function getGemDataUrl(gemDef, sizePx = 72, showNumber = false) {
  const key = `${gemDef.id}:${gemDef.shape}:${gemDef.base}:${sizePx}:${showNumber ? 1 : 0}`;
  if (trayIconCache.has(key)) return trayIconCache.get(key);
  const c = document.createElement('canvas');
  c.width = sizePx;
  c.height = sizePx;
  const ctx = c.getContext('2d');
  drawGem(ctx, gemDef, sizePx / 2, sizePx / 2, sizePx * 0.41, {
    showNumber,
    shimmer: 0.35,
  });
  const url = c.toDataURL('image/png');
  trayIconCache.set(key, url);
  return url;
}
