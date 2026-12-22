/**
 * js/arcade-3d.js
 *
 * Interactive 3D Arcade Hall powered by Three.js (r170, vendored locally).
 * Renders each game as a glowing 3D arcade monolith on a touch-draggable,
 * momentum-driven 3D carousel ring, with:
 *   - Procedural high-DPI cabinet screens displaying each game's logo.svg
 *   - Live THREE.VideoTexture gameplay playback on the focused cabinet
 *   - Floating 3D holographic screenshot satellites orbiting the focused game
 *   - Dynamic theme-reactive lighting, reflective cyber-grid floor & particles
 *   - Celebratory "Surprise Me!" slot-spin animation
 *   - Mobile-first touch gestures, pointer raycasting, and DPR scaling
 */

import * as THREE from '../lib/three/three.module.js';

/* ── Synthesized Arcade SFX (respects window.CognotikSettings) ── */
class ArcadeSFX {
  constructor() {
    this.ctx = null;
  }

  isMuted() {
    try {
      const s = window.CognotikSettings?.audio?.get?.();
      if (s && (s.muted || s.sfxMuted || s.volume === 0)) return true;
    } catch {
      /* ignore */
    }
    return false;
  }

  ensureCtx() {
    if (this.isMuted()) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  volume() {
    try {
      const v = window.CognotikSettings?.audio?.get?.()?.volume;
      return typeof v === 'number' ? Math.max(0, Math.min(1, v)) : 1;
    } catch {
      return 1;
    }
  }

  tick(pitchScale = 1) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 * pitchScale, now);
    osc.frequency.exponentialRampToValueAtTime(220 * pitchScale, now + 0.035);
    const vol = 0.055 * this.volume();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  chime() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    const vol = 0.04 * this.volume();
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.035);
      gain.gain.setValueAtTime(0.0001, now + i * 0.035);
      gain.gain.linearRampToValueAtTime(vol, now + i * 0.035 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.035 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.035);
      osc.stop(now + i * 0.035 + 0.24);
    });
  }

  launch() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    const vol = 0.06 * this.volume();
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime(vol, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.045 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.22);
    });
  }
}

/* ── Convert CSS oklch(...) / rgb(...) / hex strings to sRGB THREE.Color ── */
function oklchStringToThreeColor(str) {
  const m =
    /^oklch\(\s*([+-]?(?:\d+\.?\d*|\.\d+)(%)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(%)?)\s+([+-]?(?:\d+\.?\d*|\.\d+))(deg|rad|grad|turn)?(?:\s*\/\s*[^)]+)?\s*\)$/i.exec(
      str.trim()
    );
  if (!m) return null;
  let L = parseFloat(m[1]);
  if (m[2] === '%') L /= 100;
  let C = parseFloat(m[3]);
  if (m[4] === '%') C *= 0.004;
  let h = parseFloat(m[5]);
  const unit = (m[6] || 'deg').toLowerCase();
  let hRad;
  if (unit === 'rad') hRad = h;
  else if (unit === 'grad') hRad = (h * Math.PI) / 200;
  else if (unit === 'turn') hRad = h * Math.PI * 2;
  else hRad = (h * Math.PI) / 180;

  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rLin = Math.max(0, Math.min(1, +4.0767416621 * l - 3.3077115913 * m3 + 0.2309699292 * s));
  const gLin = Math.max(0, Math.min(1, -1.2684380046 * l + 2.6097574011 * m3 - 0.3413193965 * s));
  const bLin = Math.max(0, Math.min(1, -0.0041960863 * l - 0.7034186147 * m3 + 1.707614701 * s));

  const toSrgb = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  const r = Math.round(toSrgb(rLin) * 255);
  const g = Math.round(toSrgb(gLin) * 255);
  const bl = Math.round(toSrgb(bLin) * 255);
  return new THREE.Color((r << 16) | (g << 8) | bl);
}

let _colorProbeCtx = null;
function cssColorToThreeColor(cssColor, fallback) {
  const raw = String(cssColor || '').trim();
  if (!raw) return new THREE.Color(fallback);
  if (/^oklch\(/i.test(raw)) {
    return oklchStringToThreeColor(raw) || new THREE.Color(fallback);
  }
  if (/^(#|rgba?\(|hsla?\()/i.test(raw)) {
    try {
      return new THREE.Color(raw);
    } catch {
      return new THREE.Color(fallback);
    }
  }
  try {
    if (!_colorProbeCtx) {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      _colorProbeCtx = c.getContext('2d', { willReadFrequently: true });
    }
    _colorProbeCtx.clearRect(0, 0, 1, 1);
    _colorProbeCtx.fillStyle = raw;
    _colorProbeCtx.fillRect(0, 0, 1, 1);
    const [r, g, b] = _colorProbeCtx.getImageData(0, 0, 1, 1).data;
    return new THREE.Color((r << 16) | (g << 8) | b);
  } catch {
    return new THREE.Color(fallback);
  }
}

/* ── CSS theme token reader (converts oklch/rgb/hex to sRGB for Three.js) ── */
function readThemePalette() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;';
  document.body.appendChild(probe);

  const sample = (varName, fallback) => {
    probe.style.color = '';
    probe.style.color = `var(${varName}, ${fallback})`;
    const computed = getComputedStyle(probe).color || fallback;
    return cssColorToThreeColor(computed, fallback);
  };

  const scheme = document.documentElement.dataset.themeScheme || 'dark';
  const palette = {
    scheme,
    isLight: scheme === 'light',
    canvas: sample('--color-canvas', '#0c1020'),
    surface1: sample('--color-surface-1', '#151b30'),
    surface2: sample('--color-surface-2', '#1d2540'),
    brand: sample('--color-brand', '#58a6ff'),
    accent: sample('--color-accent-2', '#a86bff'),
    text: sample('--color-text', '#eef2ff'),
  };

  probe.remove();
  return palette;
}

/* ── Procedural glowing grid texture for the arcade floor ── */
function createFloorGridTexture(lineColorHex, bgColorHex, isLight) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });

  ctx.fillStyle = bgColorHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle sub-grid
  ctx.strokeStyle = lineColorHex;
  ctx.globalAlpha = isLight ? 0.14 : 0.16;
  ctx.lineWidth = 1;
  const sub = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * sub;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Primary neon grid lines
  ctx.globalAlpha = isLight ? 0.34 : 0.48;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, size);
  ctx.stroke();

  // Glowing intersection dot
  ctx.globalAlpha = isLight ? 0.5 : 0.85;
  ctx.fillStyle = lineColorHex;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ── Procedural radial glow texture for spotlight floor pad ── */
function createRadialGlowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.32, 'rgba(255,255,255,0.38)');
  grad.addColorStop(0.68, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

/* ── Render a crisp high-DPI arcade screen CanvasTexture for a game ── */
function createCabinetScreenTexture(game, onReady) {
  const W = 768;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const accent = game.color || '#00e5ff';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const paint = (logoImg, bgShotImg) => {
    ctx.clearRect(0, 0, W, H);

    // 1. Rich arcade backdrop
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0d1224');
    bg.addColorStop(0.55, '#131932');
    bg.addColorStop(1, '#080b16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Optional blurred screenshot backdrop if available
    if (bgShotImg) {
      ctx.save();
      const imgAspect = bgShotImg.width / bgShotImg.height;
      const boxAspect = W / H;
      let dw = W,
        dh = H,
        dx = 0,
        dy = 0;
      if (imgAspect > boxAspect) {
        dw = H * imgAspect;
        dx = (W - dw) / 2;
      } else {
        dh = W / imgAspect;
        dy = (H - dh) / 2;
      }
      ctx.globalAlpha = 0.42;
      ctx.drawImage(bgShotImg, dx, dy, dw, dh);
      ctx.restore();

      // Darken bottom & vignette for crisp readability
      const vig = ctx.createLinearGradient(0, 0, 0, H);
      vig.addColorStop(0, 'rgba(8,11,22,0.35)');
      vig.addColorStop(0.55, 'rgba(8,11,22,0.45)');
      vig.addColorStop(1, 'rgba(8,11,22,0.92)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    // Accent radial halo behind logo
    const halo = ctx.createRadialGradient(W / 2, H * 0.41, 12, W / 2, H * 0.41, 250);
    halo.addColorStop(0, `${accent}55`);
    halo.addColorStop(0.55, `${accent}18`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    // Subtle arcade scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < H; y += 6) {
      ctx.fillRect(0, y, W, 2);
    }

    // 2. Crisp SVG Logo centerpiece
    if (logoImg) {
      const logoSize = bgShotImg ? 188 : 228;
      const lx = (W - logoSize) / 2;
      const ly = bgShotImg ? 78 : 56;
      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 28;
      ctx.drawImage(logoImg, lx, ly, logoSize, logoSize);
      ctx.restore();
    } else {
      // Fallback emblem
      ctx.save();
      ctx.fillStyle = accent;
      ctx.font = '800 84px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(game.icon || '★', W / 2, H * 0.38);
      ctx.restore();
    }

    // 3. Genre badge top-left
    if (game.genre) {
      ctx.save();
      ctx.font = '700 20px "JetBrains Mono", monospace';
      const label = game.genre.toUpperCase();
      const tw = ctx.measureText(label).width;
      const pw = tw + 28;
      const ph = 34;
      const px = 26;
      const py = 24;
      ctx.fillStyle = 'rgba(8, 12, 24, 0.78)';
      ctx.strokeStyle = `${accent}aa`;
      ctx.lineWidth = 2;
      roundRect(ctx, px, py, pw, ph, 17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px + 14, py + ph / 2 + 1);
      ctx.restore();
    }

    // 4. Media indicator pills top-right
    const pills = [];
    if (game.video) pills.push('▶ VIDEO');
    if (game.episodes?.length) pills.push(`🎞 ${game.episodes.length} EP`);
    else if (game.screenshots?.length) pills.push(`📷 ${game.screenshots.length}`);

    if (pills.length) {
      ctx.save();
      ctx.font = '700 18px "JetBrains Mono", monospace';
      let rx = W - 26;
      for (let i = pills.length - 1; i >= 0; i--) {
        const text = pills[i];
        const tw = ctx.measureText(text).width;
        const pw = tw + 22;
        const ph = 32;
        rx -= pw;
        ctx.fillStyle = 'rgba(8, 12, 24, 0.78)';
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.5;
        roundRect(ctx, rx, 24, pw, ph, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eef4ff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, rx + pw / 2, 24 + ph / 2 + 1);
        rx -= 10;
      }
      ctx.restore();
    }

    // 5. Title & Tagline at bottom
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 12;

    // Auto-fit title font size
    let fontSize = 44;
    ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    while (ctx.measureText(game.title).width > W - 64 && fontSize > 26) {
      fontSize -= 2;
      ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
    }
    ctx.fillText(game.title, W / 2, H - 72);

    if (game.tagline) {
      ctx.shadowBlur = 6;
      ctx.fillStyle = 'rgba(226, 236, 255, 0.86)';
      ctx.font = '500 22px Inter, system-ui, sans-serif';
      ctx.fillText(game.tagline, W / 2, H - 34);
    }
    ctx.restore();

    // Inner glowing rim border
    ctx.save();
    ctx.strokeStyle = `${accent}cc`;
    ctx.lineWidth = 6;
    roundRect(ctx, 4, 4, W - 8, H - 8, 18);
    ctx.stroke();
    ctx.restore();

    tex.needsUpdate = true;
    if (onReady) onReady(tex);
  };

  // Paint immediately with fallback so there's zero blank flash
  paint(null, null);

  let loadedLogo = null;
  let loadedShot = null;
  let mediaStarted = false;

  const loadMedia = () => {
    if (mediaStarted) return;
    mediaStarted = true;

    if (game.thumbnail) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        loadedLogo = img;
        paint(loadedLogo, loadedShot);
      };
      img.src = game.thumbnail;
    }

    if (game.screenshots?.length) {
      const shot = new Image();
      shot.crossOrigin = 'anonymous';
      shot.decoding = 'async';
      shot.onload = () => {
        loadedShot = shot;
        paint(loadedLogo, loadedShot);
      };
      shot.src = game.screenshots[0].src;
    }
  };

  return { texture: tex, loadMedia };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ── Build a single 3D Arcade Cabinet / Cartridge Monolith ── */
function createCabinetMesh(game, index) {
  const group = new THREE.Group();
  group.userData = { gameId: game.id, index, kind: 'cabinet' };

  const accentColor = new THREE.Color(game.color || '#00e5ff');
  const screenW = 3.6;
  const screenH = 2.4;

  // 1. Sleek obsidian cabinet body
  const bodyGeo = new THREE.BoxGeometry(screenW + 0.34, screenH + 0.56, 0.38);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x111626,
    roughness: 0.32,
    metalness: 0.72,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.set(0, 0.04, -0.21);
  body.userData = { gameId: game.id, index, kind: 'cabinet' };
  group.add(body);

  // 2. Neon side trim rails (left, right, top, bottom)
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.4,
  });

  const sideRailGeo = new THREE.BoxGeometry(0.065, screenH + 0.58, 0.42);
  const leftRail = new THREE.Mesh(sideRailGeo, trimMat);
  leftRail.position.set(-(screenW / 2 + 0.18), 0.04, -0.2);
  group.add(leftRail);

  const rightRail = new THREE.Mesh(sideRailGeo, trimMat);
  rightRail.position.set(screenW / 2 + 0.18, 0.04, -0.2);
  group.add(rightRail);

  // Top glowing marquee bar
  const marqueeGeo = new THREE.BoxGeometry(screenW + 0.36, 0.12, 0.42);
  const marquee = new THREE.Mesh(marqueeGeo, trimMat);
  marquee.position.set(0, screenH / 2 + 0.32, -0.2);
  group.add(marquee);

  // Bottom glowing bumper / control deck lip
  const deckGeo = new THREE.BoxGeometry(screenW + 0.36, 0.14, 0.54);
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x182038,
    roughness: 0.35,
    metalness: 0.65,
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, -(screenH / 2 + 0.22), -0.12);
  group.add(deck);

  // Tiny glowing arcade button accents on the front control lip
  const btnColors = [accentColor, new THREE.Color('#ffffff'), accentColor];
  btnColors.forEach((col, bi) => {
    const bGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.05, 16);
    const bMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const btn = new THREE.Mesh(bGeo, bMat);
    btn.position.set(-0.22 + bi * 0.22, -(screenH / 2 + 0.14), 0.05);
    group.add(btn);
  });

  // 3. Primary Screen Mesh
  const screenHandle = createCabinetScreenTexture(game);
  const posterTexture = screenHandle.texture;
  const screenGeo = new THREE.PlaneGeometry(screenW, screenH);
  const screenMat = new THREE.MeshBasicMaterial({
    map: posterTexture,
    toneMapped: false,
  });
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(0, 0.04, 0.01);
  screen.userData = { gameId: game.id, index, kind: 'cabinet' };
  group.add(screen);

  // 4. Subtle reflective pedestal disc under the cabinet
  const pedGeo = new THREE.CylinderGeometry(1.4, 1.65, 0.08, 32);
  const pedMat = new THREE.MeshStandardMaterial({
    color: 0x0d1222,
    roughness: 0.25,
    metalness: 0.8,
  });
  const pedestal = new THREE.Mesh(pedGeo, pedMat);
  pedestal.position.set(0, -1.62, -0.15);
  group.add(pedestal);

  const pedRingGeo = new THREE.RingGeometry(1.42, 1.54, 48);
  const pedRingMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
  });
  const pedRing = new THREE.Mesh(pedRingGeo, pedRingMat);
  pedRing.rotation.x = -Math.PI / 2;
  pedRing.position.set(0, -1.57, -0.15);
  group.add(pedRing);

  return {
    group,
    screen,
    screenMat,
    posterTexture,
    loadMedia: screenHandle.loadMedia,
    trimMat,
    pedRingMat,
    accentColor,
    game,
    baseY: 0,
  };
}

/* ── Main 3D Arcade Stage Controller ── */
export function createArcadeStage(canvas, callbacks = {}) {
  const sfx = new ArcadeSFX();
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false;

  // Test WebGL availability
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.warn('[arcade-3d] WebGL unavailable:', err);
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  let palette = readThemePalette();
  scene.background = palette.canvas.clone();
  scene.fog = new THREE.FogExp2(palette.canvas.getHex(), palette.isLight ? 0.022 : 0.032);

  const camera = new THREE.PerspectiveCamera(
    46,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    140
  );

  // Lighting rig
  const ambientLight = new THREE.AmbientLight(0xffffff, palette.isLight ? 1.1 : 0.65);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(
    palette.brand.getHex(),
    palette.canvas.getHex(),
    palette.isLight ? 0.85 : 0.55
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
  keyLight.position.set(4, 10, 12);
  scene.add(keyLight);

  // Dynamic colored hero spotlight that smoothly shifts to the focused game's accent color
  const heroColor = new THREE.Color('#00e5ff');
  const targetHeroColor = new THREE.Color('#00e5ff');
  const heroLight = new THREE.PointLight(heroColor, 4.5, 22, 1.4);
  heroLight.position.set(0, 3.4, 5.5);
  scene.add(heroLight);

  const rimLight = new THREE.PointLight(palette.accent.getHex(), 3.0, 26, 1.4);
  rimLight.position.set(-6, 4, -5);
  scene.add(rimLight);

  // Arcade Floor
  let floorTex = createFloorGridTexture(
    `#${palette.brand.getHexString()}`,
    `#${palette.canvas.getHexString()}`,
    palette.isLight
  );
  const floorGeo = new THREE.PlaneGeometry(140, 140);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.45,
    metalness: palette.isLight ? 0.1 : 0.35,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.66;
  scene.add(floor);

  // Glowing floor spotlight disc under the focused cabinet
  const glowPadMat = new THREE.MeshBasicMaterial({
    map: createRadialGlowTexture(),
    color: heroColor,
    transparent: true,
    opacity: palette.isLight ? 0.35 : 0.65,
    blending: palette.isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowPad = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), glowPadMat);
  glowPad.rotation.x = -Math.PI / 2;
  glowPad.position.set(0, -1.64, 0);
  scene.add(glowPad);

  // Ambient floating math-arcade geometric particles (polyhedra + stars)
  const floatGroup = new THREE.Group();
  scene.add(floatGroup);

  const polyGeos = [
    new THREE.IcosahedronGeometry(0.28, 0),
    new THREE.OctahedronGeometry(0.26, 0),
    new THREE.TorusGeometry(0.22, 0.06, 8, 20),
    new THREE.BoxGeometry(0.32, 0.32, 0.32),
  ];
  const floaters = [];
  for (let i = 0; i < 34; i++) {
    const geo = polyGeos[i % polyGeos.length];
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? palette.brand : palette.accent,
      wireframe: true,
      transparent: true,
      opacity: palette.isLight ? 0.28 : 0.34,
    });
    const m = new THREE.Mesh(geo, mat);
    const angle = (i / 34) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 11 + Math.random() * 18;
    m.position.set(Math.cos(angle) * dist, 0.5 + Math.random() * 9, Math.sin(angle) * dist - 4);
    m.userData = {
      baseY: m.position.y,
      speed: 0.4 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      rx: (Math.random() - 0.5) * 0.6,
      ry: (Math.random() - 0.5) * 0.8,
    };
    floatGroup.add(m);
    floaters.push(m);
  }

  // Starfield dust
  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 70;
    starPos[i * 3 + 1] = Math.random() * 24 - 1;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 70 - 10;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: palette.text,
    size: 0.11,
    transparent: true,
    opacity: palette.isLight ? 0.25 : 0.55,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Carousel Group
  const carouselGroup = new THREE.Group();
  scene.add(carouselGroup);

  // Floating 3D Screenshot Satellites Group (orbits behind/flanking the focused cabinet)
  const satelliteGroup = new THREE.Group();
  scene.add(satelliteGroup);

  // Per-game custom background decoration group (anchored to the focused cabinet's z = ringRadius)
  const customDisplayGroup = new THREE.Group();
  scene.add(customDisplayGroup);

  const displayModuleCache = new Map();
  let activeDisplay = null;
  let activeDisplayGameId = null;
  let displayLoadToken = 0;

  function disposeGroupChildren(grp) {
    const visitedGeos = new Set();
    const visitedMats = new Set();
    const visitedTex = new Set();
    grp.traverse((obj) => {
      if (obj === grp) return;
      if (obj.geometry && !visitedGeos.has(obj.geometry)) {
        visitedGeos.add(obj.geometry);
        obj.geometry.dispose?.();
      }
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const m of mats) {
        if (!m || visitedMats.has(m)) continue;
        visitedMats.add(m);
        for (const key of ['map', 'alphaMap', 'emissiveMap', 'roughnessMap', 'metalnessMap']) {
          if (m[key] && !visitedTex.has(m[key])) {
            visitedTex.add(m[key]);
            m[key].dispose?.();
          }
        }
        m.dispose?.();
      }
    });
    while (grp.children.length) {
      grp.remove(grp.children[0]);
    }
  }

  function unmountCustomDisplay() {
    displayLoadToken++;
    if (activeDisplay) {
      try {
        activeDisplay.dispose?.();
      } catch (err) {
        console.warn('[arcade-3d] Custom display dispose error:', err);
      }
      activeDisplay = null;
    }
    activeDisplayGameId = null;
    disposeGroupChildren(customDisplayGroup);
    floatGroup.visible = true;
    document.body.dataset.activeDisplay = '';
  }

  async function mountCustomDisplay(game) {
    if (!game || !game.display || destroyed) {
      unmountCustomDisplay();
      return;
    }
    if (activeDisplayGameId === game.id && activeDisplay) {
      customDisplayGroup.position.set(0, 0, ringRadius);
      return;
    }

    unmountCustomDisplay();
    const token = ++displayLoadToken;
    const moduleUrl = new URL(game.display, window.location.href).href;

    try {
      let modPromise = displayModuleCache.get(moduleUrl);
      if (!modPromise) {
        modPromise = import(moduleUrl);
        displayModuleCache.set(moduleUrl, modPromise);
      }
      const mod = await modPromise;
      if (destroyed || token !== displayLoadToken) return;

      const factory = mod?.createCatalogDisplay || mod?.default;
      if (typeof factory !== 'function') {
        console.warn(
          `[arcade-3d] Display script "${game.display}" does not export createCatalogDisplay`
        );
        return;
      }

      customDisplayGroup.position.set(0, 0, ringRadius);
      customDisplayGroup.rotation.set(0, 0, 0);
      customDisplayGroup.scale.setScalar(1);

      const accentColor = new THREE.Color(game.color || '#00e5ff');
      const instance = factory({
        THREE,
        group: customDisplayGroup,
        scene,
        game,
        accentColor,
        palette,
        ringRadius,
        reducedMotion,
      });

      activeDisplay =
        typeof instance === 'function' ? { update: instance } : instance || { update() {} };
      activeDisplayGameId = game.id;
      floatGroup.visible = false;
      document.body.dataset.activeDisplay = game.id;
    } catch (err) {
      console.warn(`[arcade-3d] Failed to load display script "${game.display}":`, err);
      if (token === displayLoadToken) {
        floatGroup.visible = true;
        document.body.dataset.activeDisplay = '';
      }
    }
  }

  // Shared muted video element for live VideoTexture playback on the focused cabinet
  const videoEl = document.createElement('video');
  videoEl.muted = true;
  videoEl.loop = true;
  videoEl.playsInline = true;
  videoEl.setAttribute('playsinline', '');
  videoEl.setAttribute('muted', '');
  videoEl.crossOrigin = 'anonymous';
  videoEl.preload = 'none';

  let videoTexture = null;
  let activeVideoGameId = null;
  let videoReady = false;
  let activeShotTimer = null;
  let activeShotIndex = 0;
  let settleTimer = null;
  const textureLoader = new THREE.TextureLoader();
  const shotTexCache = new Map();

  // State
  let games = [];
  let cabinets = [];
  let satellites = [];
  let ringRadius = 11.5;
  let currentAngle = 0; // radians
  let targetAngle = 0;
  let angularVelocity = 0;
  let focusedIndex = 0;
  let lastTickIndex = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragMoved = 0;
  let lastPointerX = 0;
  let pointerNDC = new THREE.Vector2(0, 0);
  let hoveredMesh = null;
  let isSpinningRandom = false;
  let mediaMode = 'auto'; // 'auto' | 'logo'
  let destroyed = false;

  const raycaster = new THREE.Raycaster();
  const clickNDC = new THREE.Vector2();

  /* ── Responsive Camera Framing ── */
  function updateCameraLayout() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    camera.aspect = aspect;

    // Portrait mobile needs a further pullback so the full 3D cabinet + neon
    // trim + glowing pedestal sit cleanly between the top nav and bottom Play Deck.
    if (aspect < 0.72) {
      camera.fov = 52;
      camera.position.set(0, 0.75, ringRadius + 10.8);
    } else if (aspect < 1.1) {
      camera.fov = 48;
      camera.position.set(0, 0.85, ringRadius + 8.6);
    } else {
      camera.fov = 44;
      camera.position.set(0, 0.95, ringRadius + 7.9);
    }
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  /* ── Apply Theme Changes Dynamically ── */
  function applyTheme() {
    palette = readThemePalette();
    scene.background = palette.canvas.clone();
    scene.fog.color.copy(palette.canvas);
    scene.fog.density = palette.isLight ? 0.02 : 0.032;

    ambientLight.intensity = palette.isLight ? 1.15 : 0.65;
    hemiLight.color.copy(palette.brand);
    hemiLight.groundColor.copy(palette.canvas);
    hemiLight.intensity = palette.isLight ? 0.85 : 0.55;
    rimLight.color.copy(palette.accent);

    const oldTex = floorTex;
    floorTex = createFloorGridTexture(
      `#${palette.brand.getHexString()}`,
      `#${palette.canvas.getHexString()}`,
      palette.isLight
    );
    floorMat.map = floorTex;
    floorMat.metalness = palette.isLight ? 0.1 : 0.35;
    floorMat.needsUpdate = true;
    oldTex.dispose();

    glowPadMat.opacity = palette.isLight ? 0.32 : 0.65;
    glowPadMat.blending = palette.isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    glowPadMat.needsUpdate = true;

    starMat.color.copy(palette.text);
    starMat.opacity = palette.isLight ? 0.25 : 0.55;

    floaters.forEach((m, i) => {
      m.material.color.copy(i % 2 === 0 ? palette.brand : palette.accent);
      m.material.opacity = palette.isLight ? 0.26 : 0.34;
    });

    if (activeDisplay?.onThemeChange) {
      try {
        activeDisplay.onThemeChange(palette);
      } catch (err) {
        console.warn('[arcade-3d] Custom display onThemeChange error:', err);
      }
    }
  }

  /* ── Stop Active Video & Screenshot Cycling ── */
  function clearFocusedMedia() {
    if (settleTimer) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
    if (activeShotTimer) {
      clearInterval(activeShotTimer);
      activeShotTimer = null;
    }
    // Restore poster texture on all cabinets
    for (const cab of cabinets) {
      if (cab.screenMat.map !== cab.posterTexture) {
        cab.screenMat.map = cab.posterTexture;
        cab.screenMat.needsUpdate = true;
      }
    }
    try {
      videoEl.pause();
    } catch {
      /* ignore */
    }
    activeVideoGameId = null;
    videoReady = false;
  }

  /* ── Clear & Rebuild 3D Floating Screenshot Satellites ── */
  function rebuildSatellites(game) {
    while (satelliteGroup.children.length) {
      const child = satelliteGroup.children[0];
      satelliteGroup.remove(child);
    }
    satellites = [];

    if (!game || !game.screenshots?.length) return;

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    // On narrow portrait mobile, show 2 flanking satellites; on desktop show up to 4
    const maxSats = aspect < 0.78 ? 2 : Math.min(4, game.screenshots.length);
    const shots = game.screenshots.slice(0, maxSats);
    const accent = new THREE.Color(game.color || '#00e5ff');

    const slotCoords =
      maxSats === 2
        ? [
            { x: -1.45, y: 2.28, z: 0.15, ry: 0.18 },
            { x: 1.45, y: 2.28, z: 0.15, ry: -0.18 },
          ]
        : [
            { x: -3.2, y: 1.15, z: 0.25, ry: 0.34 },
            { x: 3.2, y: 1.15, z: 0.25, ry: -0.34 },
            { x: -3.05, y: -0.15, z: 0.35, ry: 0.28 },
            { x: 3.05, y: -0.15, z: 0.35, ry: -0.28 },
          ];

    shots.forEach((shot, si) => {
      const slot = slotCoords[si];
      if (!slot) return;

      const panelGroup = new THREE.Group();
      const pw = maxSats === 2 ? 1.38 : 1.56;
      const ph = maxSats === 2 ? 0.86 : 0.96;

      // Glowing thin border backing
      const frameGeo = new THREE.PlaneGeometry(pw + 0.08, ph + 0.08);
      const frameMat = new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.75,
      });
      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.z = -0.01;
      panelGroup.add(frame);

      // Screenshot surface
      const imgGeo = new THREE.PlaneGeometry(pw, ph);
      const imgMat = new THREE.MeshBasicMaterial({
        color: 0x161c30,
        transparent: true,
        opacity: 0.96,
        toneMapped: false,
      });
      const imgMesh = new THREE.Mesh(imgGeo, imgMat);
      imgMesh.userData = {
        kind: 'satellite',
        gameId: game.id,
        shotIndex: si,
        shot,
      };
      panelGroup.add(imgMesh);

      const loadShotTex = (url) => {
        if (shotTexCache.has(url)) {
          imgMat.map = shotTexCache.get(url);
          imgMat.color.setHex(0xffffff);
          imgMat.needsUpdate = true;
          return;
        }
        textureLoader.load(url, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          shotTexCache.set(url, tex);
          imgMat.map = tex;
          imgMat.color.setHex(0xffffff);
          imgMat.needsUpdate = true;
        });
      };
      loadShotTex(shot.src);

      // Position relative to the focused cabinet (which sits at z = +ringRadius)
      panelGroup.position.set(slot.x, slot.y, ringRadius + slot.z);
      panelGroup.rotation.y = slot.ry;
      panelGroup.scale.setScalar(0.01); // blooms in smoothly in animate()
      panelGroup.userData = {
        targetPos: new THREE.Vector3(slot.x, slot.y, ringRadius + slot.z),
        phase: si * 1.4,
      };

      satelliteGroup.add(panelGroup);
      satellites.push(panelGroup);
    });
  }

  /* ── Lazily Start Live Video Playback on Hover/Interaction ── */
  function startFocusedVideo(cab) {
    if (!cab || destroyed || mediaMode === 'logo') return;
    const game = cab.game;
    if (!game?.video) return;
    if (activeVideoGameId === game.id && (videoReady || videoEl.readyState >= 1)) return;

    activeVideoGameId = game.id;
    videoReady = false;

    if (!videoTexture) {
      videoTexture = new THREE.VideoTexture(videoEl);
      videoTexture.colorSpace = THREE.SRGBColorSpace;
      videoTexture.minFilter = THREE.LinearFilter;
      videoTexture.magFilter = THREE.LinearFilter;
    }

    const onCanPlay = () => {
      if (activeVideoGameId !== game.id || destroyed) return;
      videoReady = true;
      cab.screenMat.map = videoTexture;
      cab.screenMat.needsUpdate = true;
      videoEl.play().catch(() => {
        // Autoplay blocked — keep poster cleanly
        cab.screenMat.map = cab.posterTexture;
        cab.screenMat.needsUpdate = true;
      });
    };

    videoEl.oncanplay = onCanPlay;
    videoEl.onerror = () => {
      if (activeVideoGameId === game.id) {
        cab.screenMat.map = cab.posterTexture;
        cab.screenMat.needsUpdate = true;
      }
    };

    const targetUrl = new URL(game.video, window.location.href).href;
    if (videoEl.src !== targetUrl) {
      videoEl.src = game.video;
      videoEl.load();
    } else if (videoEl.readyState >= 2) {
      onCanPlay();
    }
  }

  /* ── Activate Poster / Screenshot Reel on the Focused Cabinet ── */
  function activateFocusedMedia(cab) {
    if (!cab || destroyed) return;
    const game = cab.game;
    rebuildSatellites(game);
    mountCustomDisplay(game);

    if (mediaMode === 'logo') return;

    // Keep static poster/screenshots on initial focus; live video streams lazily on hover
    // so initial page load never eagerly downloads multi-MB MP4s or triggers WebGL ReadPixels stalls.
    if (game.screenshots?.length > 1) {
      activeShotIndex = 0;
      const showShot = (idx) => {
        const shot = game.screenshots[idx % game.screenshots.length];
        if (!shot) return;
        const applyTex = (tex) => {
          if (cabinets[focusedIndex]?.game.id !== game.id) return;
          cab.screenMat.map = tex;
          cab.screenMat.needsUpdate = true;
        };
        if (shotTexCache.has(shot.src)) {
          applyTex(shotTexCache.get(shot.src));
        } else {
          textureLoader.load(shot.src, (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            shotTexCache.set(shot.src, tex);
            applyTex(tex);
          });
        }
      };
      activeShotTimer = setInterval(() => {
        activeShotIndex = (activeShotIndex + 1) % game.screenshots.length;
        showShot(activeShotIndex);
      }, 3600);
    }
  }

  /* ── Populate / Rebuild the 3D Carousel Ring ── */
  function setGames(list, initialGameId = null) {
    clearFocusedMedia();
    while (carouselGroup.children.length) {
      carouselGroup.remove(carouselGroup.children[0]);
    }
    cabinets = [];
    games = Array.isArray(list) ? list : [];

    if (!games.length) {
      rebuildSatellites(null);
      unmountCustomDisplay();
      return;
    }

    // Compute a generous radius so cabinets never overlap even with 20 games
    const count = games.length;
    const minChord = 4.6;
    ringRadius = count <= 1 ? 0 : Math.max(7.2, (count * minChord) / (Math.PI * 2));

    games.forEach((game, idx) => {
      const cab = createCabinetMesh(game, idx);
      const theta = count === 1 ? 0 : (idx / count) * Math.PI * 2;
      cab.group.position.set(Math.sin(theta) * ringRadius, 0, Math.cos(theta) * ringRadius);
      cab.group.rotation.y = theta;
      cab.theta = theta;
      carouselGroup.add(cab.group);
      cabinets.push(cab);
    });

    // Position glow pad under front-most slot
    glowPad.position.set(0, -1.64, ringRadius);
    heroLight.position.set(0, 3.2, ringRadius + 4.4);
    customDisplayGroup.position.set(0, 0, ringRadius);
    updateCameraLayout();

    let startIdx = 0;
    if (initialGameId) {
      const found = games.findIndex((g) => g.id === initialGameId);
      if (found >= 0) startIdx = found;
    }

    focusedIndex = startIdx;
    lastTickIndex = startIdx;
    const startAngle = count <= 1 ? 0 : -(startIdx / count) * Math.PI * 2;
    currentAngle = startAngle;
    targetAngle = startAngle;
    angularVelocity = 0;

    notifyFocus(true);
  }

  function normalizeIndex(i) {
    if (!games.length) return 0;
    return ((i % games.length) + games.length) % games.length;
  }

  function angleForIndex(idx) {
    if (games.length <= 1) return 0;
    return -(idx / games.length) * Math.PI * 2;
  }

  function indexFromAngle(angle) {
    if (games.length <= 1) return 0;
    const step = (Math.PI * 2) / games.length;
    const raw = Math.round(-angle / step);
    return normalizeIndex(raw);
  }

  function loadNearbyCabinetMedia(centerIdx, radius = 2) {
    if (!cabinets.length) return;
    for (let offset = -radius; offset <= radius; offset++) {
      const idx = normalizeIndex(centerIdx + offset);
      cabinets[idx]?.loadMedia?.();
    }
  }

  function notifyFocus(immediate = false) {
    const cab = cabinets[focusedIndex];
    if (!cab) return;
    loadNearbyCabinetMedia(focusedIndex, 2);
    targetHeroColor.copy(cab.accentColor);
    if (immediate) heroColor.copy(cab.accentColor);

    callbacks.onFocusChange?.(cab.game, focusedIndex, games.length);

    clearFocusedMedia();
    settleTimer = setTimeout(
      () => {
        activateFocusedMedia(cab);
      },
      immediate ? 80 : 240
    );
  }

  function focusIndex(idx, { silent = false } = {}) {
    if (!games.length) return;
    const nextIdx = normalizeIndex(idx);
    const step = (Math.PI * 2) / games.length;
    const desired = angleForIndex(nextIdx);

    // Choose shortest angular path around the ring
    let delta = desired - targetAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;

    targetAngle += delta;
    angularVelocity = 0;

    if (nextIdx !== focusedIndex) {
      focusedIndex = nextIdx;
      lastTickIndex = nextIdx;
      if (!silent) sfx.tick();
      notifyFocus(false);
    }
  }

  function step(dir) {
    if (games.length <= 1) return;
    focusIndex(focusedIndex + dir);
  }

  function focusById(id) {
    const idx = games.findIndex((g) => g.id === id);
    if (idx >= 0) focusIndex(idx);
  }

  /* ── Fun Slot-Machine "Surprise Me!" 3D Spin ── */
  function spinRandom() {
    if (games.length <= 1 || isSpinningRandom) return null;
    isSpinningRandom = true;
    clearFocusedMedia();

    // Prefer internal (same-site) games so Surprise Me never lands on external PWAs
    const candidates = games
      .map((g, idx) => (!g.external && idx !== focusedIndex ? idx : -1))
      .filter((idx) => idx >= 0);

    let pick;
    if (candidates.length) {
      pick = candidates[Math.floor(Math.random() * candidates.length)];
    } else {
      pick = Math.floor(Math.random() * games.length);
      if (pick === focusedIndex) {
        pick = (pick + 1 + Math.floor(Math.random() * (games.length - 1))) % games.length;
      }
    }

    const desired = angleForIndex(pick);
    let delta = desired - currentAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;

    // Add 1.5–2 full celebratory revolutions!
    const extraTurns = -(Math.PI * 2 * (1 + Math.floor(Math.random() * 2)));
    targetAngle = currentAngle + delta + extraTurns;
    focusedIndex = pick;

    setTimeout(() => {
      isSpinningRandom = false;
      sfx.chime();
      notifyFocus(false);
      callbacks.onRandomLand?.(games[pick]);
    }, 1150);

    return games[pick];
  }

  /* ── Pointer & Touch Interaction ── */
  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    isDragging = true;
    isSpinningRandom = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    lastPointerX = e.clientX;
    dragMoved = 0;
    angularVelocity = 0;
    canvas.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (!isDragging) {
      // Lazily start live gameplay video when hovering over the focused cabinet screen
      const focusedCab = cabinets[focusedIndex];
      if (focusedCab?.game?.video && activeVideoGameId !== focusedCab.game.id) {
        raycaster.setFromCamera(pointerNDC, camera);
        if (raycaster.intersectObject(focusedCab.screen, false).length > 0) {
          startFocusedVideo(focusedCab);
        }
      }
      return;
    }
    const dx = e.clientX - lastPointerX;
    lastPointerX = e.clientX;
    dragMoved += Math.abs(dx) + Math.abs(e.clientY - dragStartY) * 0.1;

    if (games.length > 1) {
      const sensitivity = window.innerWidth < 700 ? 0.0052 : 0.0036;
      targetAngle += dx * sensitivity;
      currentAngle += dx * sensitivity * 0.65;
      angularVelocity = dx * sensitivity * 0.7;

      const liveIdx = indexFromAngle(targetAngle);
      if (liveIdx !== lastTickIndex) {
        lastTickIndex = liveIdx;
        sfx.tick(0.95 + Math.random() * 0.12);
      }
    }
  }

  function onPointerUp(e) {
    if (!isDragging) {
      // Lazily start live gameplay video when hovering over the focused cabinet screen
      const focusedCab = cabinets[focusedIndex];
      if (focusedCab?.game?.video && activeVideoGameId !== focusedCab.game.id) {
        raycaster.setFromCamera(pointerNDC, camera);
        if (raycaster.intersectObject(focusedCab.screen, false).length > 0) {
          startFocusedVideo(focusedCab);
        }
      }
      return;
    }
    isDragging = false;
    canvas.releasePointerCapture?.(e.pointerId);

    // Tap / Click detection
    if (dragMoved < 10) {
      const rect = canvas.getBoundingClientRect();
      clickNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      clickNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(clickNDC, camera);

      // 1. Check floating screenshot satellites first
      const satMeshes = satellites.map((g) => g.children[1]).filter(Boolean);
      const satHits = raycaster.intersectObjects(satMeshes, false);
      if (satHits.length) {
        const ud = satHits[0].object.userData;
        sfx.chime();
        callbacks.onSatelliteClick?.(ud.gameId, ud.shotIndex, ud.shot);
        return;
      }

      // 2. Check arcade cabinets
      const cabMeshes = cabinets.flatMap((c) => [c.screen, c.group.children[0]]);
      const hits = raycaster.intersectObjects(cabMeshes, false);
      if (hits.length) {
        const hitIdx = hits[0].object.userData.index;
        if (hitIdx === focusedIndex) {
          sfx.launch();
          callbacks.onSelectFocused?.(games[focusedIndex]);
        } else {
          focusIndex(hitIdx);
        }
      }
      return;
    }

    // Snap to nearest cabinet after momentum throw
    if (games.length > 1) {
      const projected = targetAngle + angularVelocity * 9;
      const snapIdx = indexFromAngle(projected);
      const stepRad = (Math.PI * 2) / games.length;
      targetAngle = Math.round(projected / stepRad) * stepRad;
      angularVelocity = 0;

      if (snapIdx !== focusedIndex) {
        focusedIndex = snapIdx;
        lastTickIndex = snapIdx;
        notifyFocus(false);
      }
    }
  }

  let wheelAccum = 0;
  let wheelTimer = null;
  function onWheel(e) {
    if (games.length <= 1) return;
    // Ignore wheel if a modal/drawer is open
    if (document.body.classList.contains('modal-open')) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    wheelAccum += delta;
    if (Math.abs(wheelAccum) >= 48) {
      step(wheelAccum > 0 ? 1 : -1);
      wheelAccum = 0;
    }
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      wheelAccum = 0;
    }, 180);
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('resize', updateCameraLayout);
  document.addEventListener('cognotik:themechange', applyTheme);

  /* ── Animation Loop ── */
  const clock = new THREE.Clock();
  let rafId = 0;

  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    // Smooth spring interpolation of carousel rotation
    const lerpSpeed = isSpinningRandom ? 3.2 : isDragging ? 14 : 7.5;
    currentAngle += (targetAngle - currentAngle) * Math.min(1, dt * lerpSpeed);
    carouselGroup.rotation.y = currentAngle;

    // Audible ticks during random slot spin
    if (isSpinningRandom && games.length > 1) {
      const liveIdx = indexFromAngle(currentAngle);
      if (liveIdx !== lastTickIndex) {
        lastTickIndex = liveIdx;
        sfx.tick(1.0 + Math.random() * 0.25);
      }
    }

    // Smooth hero spotlight & floor glow color transition
    heroColor.lerp(targetHeroColor, Math.min(1, dt * 5));
    heroLight.color.copy(heroColor);
    glowPadMat.color.copy(heroColor);
    const pulse = 1 + Math.sin(t * 2.4) * 0.06;
    glowPad.scale.set(pulse, pulse, 1);

    // Subtle pointer parallax on camera (desktop)
    const parallaxX = reducedMotion ? 0 : pointerNDC.x * 0.42;
    const parallaxY = reducedMotion ? 0 : pointerNDC.y * 0.22;
    const baseCamY = camera.aspect < 0.72 ? 0.75 : camera.aspect < 1.1 ? 0.85 : 0.95;
    const lookY = camera.aspect < 0.72 ? -0.42 : -0.32;
    camera.position.x += (parallaxX - camera.position.x) * Math.min(1, dt * 4);
    camera.position.y += (baseCamY + parallaxY - camera.position.y) * Math.min(1, dt * 4);
    camera.lookAt(0, lookY, ringRadius * 0.94);

    // Hover raycast on desktop
    if (!isDragging && window.matchMedia?.('(hover: hover)')?.matches) {
      raycaster.setFromCamera(pointerNDC, camera);
      const targets = [
        ...satellites.map((g) => g.children[1]).filter(Boolean),
        ...cabinets.map((c) => c.screen),
      ];
      const hits = raycaster.intersectObjects(targets, false);
      hoveredMesh = hits.length ? hits[0].object : null;
      canvas.style.cursor = hoveredMesh ? 'pointer' : 'grab';
    } else if (isDragging) {
      canvas.style.cursor = 'grabbing';
    }

    // Animate each cabinet (focused one floats slightly higher & scales up!)
    cabinets.forEach((cab, idx) => {
      const isFocused = idx === focusedIndex;
      const isHovered = hoveredMesh && hoveredMesh.userData.index === idx;
      const targetScale = isFocused ? 1.12 : isHovered ? 1.02 : 0.92;
      const bob = reducedMotion ? 0 : Math.sin(t * 1.9 + idx * 0.7) * (isFocused ? 0.065 : 0.03);
      const targetY = (isFocused ? 0.22 : 0) + bob;

      cab.group.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        Math.min(1, dt * 7)
      );
      cab.group.position.y += (targetY - cab.group.position.y) * Math.min(1, dt * 7);
      cab.trimMat.emissiveIntensity = isFocused
        ? 0.95 + Math.sin(t * 3.5) * 0.2
        : isHovered
          ? 0.75
          : 0.35;
      cab.pedRingMat.opacity = isFocused ? 0.85 : 0.28;
    });

    // Animate floating screenshot satellites (bloom in & gently bob)
    satellites.forEach((sat) => {
      const isSatHovered = hoveredMesh && hoveredMesh === sat.children[1];
      const sTarget = isSatHovered ? 1.12 : 1.0;
      sat.scale.lerp(new THREE.Vector3(sTarget, sTarget, sTarget), Math.min(1, dt * 7));
      if (!reducedMotion) {
        sat.position.y = sat.userData.targetPos.y + Math.sin(t * 1.7 + sat.userData.phase) * 0.08;
      }
    });

    // Drift background polyhedra (or update active per-game custom display)
    if (activeDisplay?.update) {
      try {
        activeDisplay.update(reducedMotion ? 0 : dt, t);
      } catch (err) {
        console.warn('[arcade-3d] Custom display update error:', err);
        unmountCustomDisplay();
      }
    } else if (!reducedMotion) {
      floaters.forEach((m) => {
        m.rotation.x += m.userData.rx * dt;
        m.rotation.y += m.userData.ry * dt;
        m.position.y = m.userData.baseY + Math.sin(t * m.userData.speed + m.userData.phase) * 0.35;
      });
    }
    if (!reducedMotion) {
      stars.rotation.y = t * 0.015;
    }

    renderer.render(scene, camera);
  }

  updateCameraLayout();
  animate();

  return {
    setGames,
    focusIndex,
    focusById,
    step,
    spinRandom,
    playLaunchSfx: () => sfx.launch(),
    playChimeSfx: () => sfx.chime(),
    setMediaMode(mode) {
      mediaMode = mode;
      clearFocusedMedia();
      if (cabinets[focusedIndex]) activateFocusedMedia(cabinets[focusedIndex]);
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      clearFocusedMedia();
      unmountCustomDisplay();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', updateCameraLayout);
      document.removeEventListener('cognotik:themechange', applyTheme);
      renderer.dispose();
    },
  };
}
