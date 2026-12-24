// settings.js
// Persisted viewport, camera, graphics, visual theme, and HUD customization settings.

const STORAGE_KEY = 'pent-crawler:settings:v1';

export const VISUAL_THEMES = Object.freeze({
  astral: {
    id: 'astral',
    label: 'Astral Ruin',
    day: {
      sky: 0x1c2638,
      fog: 0x1c2638,
      floorBase: '#5e5343',
      floorAccent: '#786a55',
      floorMortar: '#2c251d',
      floorVein: '#d4a95e',
      floorHomeBase: '#6b593a',
      floorShrineBase: '#4c3e5e',
      wallBase: '#6e6253',
      wallMortar: '#332c24',
      pillarBase: '#7d705e',
      edgeTrim: 0xe2b661,
      ambient: 0xfff0d4,
      ambientIntensity: 0.65,
      dirColor: 0xffe6b8,
      dirIntensity: 1.45,
      hemiSky: 0xffe7c2,
      hemiGround: 0x3b3126,
      particleColor: 0xfde68a,
      torchColor: 0xf59e0b,
    },
    night: {
      sky: 0x111a33,
      fog: 0x111a33,
      floorBase: '#273454',
      floorAccent: '#34456e',
      floorMortar: '#12192e',
      floorVein: '#818cf8',
      floorHomeBase: '#334169',
      floorShrineBase: '#3d2c61',
      wallBase: '#384870',
      wallMortar: '#182138',
      pillarBase: '#475a8a',
      edgeTrim: 0x818cf8,
      ambient: 0xc7d2fe,
      ambientIntensity: 0.95,
      dirColor: 0xbae6fd,
      dirIntensity: 1.55,
      hemiSky: 0xa5b4fc,
      hemiGround: 0x1e293b,
      particleColor: 0x7dd3fc,
      torchColor: 0x818cf8,
    },
  },
  obsidian: {
    id: 'obsidian',
    label: 'Solar Obsidian',
    day: {
      sky: 0x261c18,
      fog: 0x261c18,
      floorBase: '#5c4536',
      floorAccent: '#755844',
      floorMortar: '#261b14',
      floorVein: '#f59e0b',
      floorHomeBase: '#73532c',
      floorShrineBase: '#593347',
      wallBase: '#6b4f3d',
      wallMortar: '#2b1e16',
      pillarBase: '#7a5a46',
      edgeTrim: 0xf59e0b,
      ambient: 0xffdfc2,
      ambientIntensity: 0.66,
      dirColor: 0xffd199,
      dirIntensity: 1.5,
      hemiSky: 0xffd7ab,
      hemiGround: 0x33221a,
      particleColor: 0xfbbf24,
      torchColor: 0xf97316,
    },
    night: {
      sky: 0x140a17,
      fog: 0x140a17,
      floorBase: '#26182c',
      floorAccent: '#33203b',
      floorMortar: '#120a16',
      floorVein: '#e879f9',
      floorHomeBase: '#382040',
      floorShrineBase: '#451d3d',
      wallBase: '#382242',
      wallMortar: '#170d1c',
      pillarBase: '#472c54',
      edgeTrim: 0xe879f9,
      ambient: 0xd8b4fe,
      ambientIntensity: 0.52,
      dirColor: 0xf0abfc,
      dirIntensity: 1.15,
      hemiSky: 0xc084fc,
      hemiGround: 0x1a0d21,
      particleColor: 0xf472b6,
      torchColor: 0xd946ef,
    },
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald Sanctum',
    day: {
      sky: 0x142622,
      fog: 0x142622,
      floorBase: '#3f5448',
      floorAccent: '#4f695a',
      floorMortar: '#1d2922',
      floorVein: '#a3e635',
      floorHomeBase: '#4d6145',
      floorShrineBase: '#37525c',
      wallBase: '#4c6356',
      wallMortar: '#1e2b24',
      pillarBase: '#5b7566',
      edgeTrim: 0x84cc16,
      ambient: 0xdcfce7,
      ambientIntensity: 0.68,
      dirColor: 0xecfccb,
      dirIntensity: 1.4,
      hemiSky: 0xd9f99d,
      hemiGround: 0x1e2e25,
      particleColor: 0xbef264,
      torchColor: 0x22c55e,
    },
    night: {
      sky: 0x07171c,
      fog: 0x07171c,
      floorBase: '#132a33',
      floorAccent: '#1b3a47',
      floorMortar: '#08151a',
      floorVein: '#2dd4bf',
      floorHomeBase: '#1c3b47',
      floorShrineBase: '#1f3652',
      wallBase: '#1e3e4d',
      wallMortar: '#0a1921',
      pillarBase: '#274f61',
      edgeTrim: 0x2dd4bf,
      ambient: 0x99f6e4,
      ambientIntensity: 0.54,
      dirColor: 0x5eead4,
      dirIntensity: 1.18,
      hemiSky: 0x2dd4bf,
      hemiGround: 0x081a21,
      particleColor: 0x5eead4,
      torchColor: 0x14b8a6,
    },
  },
  highContrast: {
    id: 'highContrast',
    label: 'High Contrast',
    day: {
      sky: 0x1e293b,
      fog: 0x1e293b,
      floorBase: '#64748b',
      floorAccent: '#7c8ea6',
      floorMortar: '#1e293b',
      floorVein: '#fbbf24',
      floorHomeBase: '#78716c',
      floorShrineBase: '#5b4b7a',
      wallBase: '#94a3b8',
      wallMortar: '#1e293b',
      pillarBase: '#cbd5e1',
      edgeTrim: 0xfbbf24,
      ambient: 0xffffff,
      ambientIntensity: 0.85,
      dirColor: 0xffffff,
      dirIntensity: 1.45,
      hemiSky: 0xf8fafc,
      hemiGround: 0x334155,
      particleColor: 0xfef08a,
      torchColor: 0xf59e0b,
    },
    night: {
      sky: 0x020617,
      fog: 0x020617,
      floorBase: '#1e293b',
      floorAccent: '#334155',
      floorMortar: '#020617',
      floorVein: '#38bdf8',
      floorHomeBase: '#27354f',
      floorShrineBase: '#312e81',
      wallBase: '#334155',
      wallMortar: '#020617',
      pillarBase: '#475569',
      edgeTrim: 0x38bdf8,
      ambient: 0xe2e8f0,
      ambientIntensity: 0.72,
      dirColor: 0xbae6fd,
      dirIntensity: 1.25,
      hemiSky: 0x7dd3fc,
      hemiGround: 0x0f172a,
      particleColor: 0x38bdf8,
      torchColor: 0x38bdf8,
    },
  },
});

export const CAMERA_PRESETS = Object.freeze({
  isometric: {
    id: 'isometric',
    label: 'Isometric',
    pitchDeg: 52,
    zoom: 1.0,
    fov: 44,
  },
  topdown: {
    id: 'topdown',
    label: 'Tactical Top-Down',
    pitchDeg: 78,
    zoom: 1.18,
    fov: 38,
  },
  action: {
    id: 'action',
    label: 'Close Action',
    pitchDeg: 38,
    zoom: 0.78,
    fov: 52,
  },
  turncentric: {
    id: 'turncentric',
    label: 'Turn-Centric',
    pitchDeg: 46,
    zoom: 0.9,
    fov: 48,
  },
  firstperson: {
    id: 'firstperson',
    label: 'First-Person',
    pitchDeg: 38,
    zoom: 0.0,
    fov: 72,
  },
});

export const DEFAULT_SETTINGS = Object.freeze({
  // Viewport
  cameraMode: 'isometric',
  cameraZoom: 1.0, // 0.65 .. 1.55
  cameraPitch: 52, // 10 .. 84 deg
  cameraYaw: 0, // -180 .. 180 deg
  cameraFov: 44, // 32 .. 85 deg
  turnSpeed: 145, // 60 .. 240 deg/sec (used in Turn-Centric & First-Person)
  minimapSize: 'medium', // 'small' | 'medium' | 'large' | 'hidden'
  showCoords: true,
  showFloaters: true,
  screenShake: true,

  // Lighting & Display
  visualTheme: 'astral',
  exposure: 1.24, // 0.8 .. 1.8
  nightBrightness: 1.35, // 0.6 .. 2.2
  torchBrightness: 1.25, // 0.5 .. 2.5
  torchRadius: 24, // 10 .. 38 meters
  fogDensity: 0.0095, // 0 .. 0.025
  shadows: true,
  particles: true,
  neighborOpacity: 0.7, // 0.25 .. 1.0
  pixelRatioCap: 2, // 1 | 1.5 | 2

  // Gameplay
  moveSpeedMult: 1.0, // 0.7 .. 1.6
  stasisHealRate: 0.04, // 0 .. 0.12 (fraction of maxHp / sec)
  sanctuaryHealMult: 1.0, // 0.5 .. 2.5
  torchMode: 'night', // 'night' | 'always' | 'off'

  // World Generation
  worldMode: 'open', // 'open' | 'maze'
  worldSeed: 'pent-crawler-v1',
  questGiverChance: 0.2, // 0 .. 0.6
  biomeAdjacencyWeight: 5.5, // 0 .. 12
  dungeonWildWeight: 0.85, // 0 .. 2.0
  initialCities: 5, // 1 .. 10
  propDensityMult: 1.0, // 0.4 .. 1.6

  // Bounded Maze Mode Configuration
  mazeSize: 'medium', // 'small' | 'medium' | 'large' | 'grand'
  mazeFullShell: false, // true = use full B_G(R) shell
  mazeAlgorithm: 'backtracker', // 'backtracker' | 'growing-tree' | 'prims'
  mazeLoopChance: 0.0, // 0 .. 0.35 (braid factor)
  mazeGoalType: 'exit', // 'exit' | 'shrines-and-exit'
  mazeWayfinder: true, // show maze-BFS compass/quest hints
});

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function numOr(val, fallback) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function sanitizeSettings(raw = {}) {
  const s = { ...DEFAULT_SETTINGS, ...raw };
  if (!CAMERA_PRESETS[s.cameraMode]) s.cameraMode = DEFAULT_SETTINGS.cameraMode;
  if (!VISUAL_THEMES[s.visualTheme]) s.visualTheme = DEFAULT_SETTINGS.visualTheme;

  // Viewport (First-Person allows zooming all the way to 0.0 eye perspective;
  // Close and other 3rd-person modes enforce minimum zoom 0.65)
  const minZoom = s.cameraMode === 'firstperson' ? 0.0 : 0.65;
  const maxZoom = s.cameraMode === 'firstperson' ? 1.15 : 1.55;
  s.cameraZoom = clamp(numOr(s.cameraZoom, DEFAULT_SETTINGS.cameraZoom), minZoom, maxZoom);
  s.cameraPitch = clamp(numOr(s.cameraPitch, DEFAULT_SETTINGS.cameraPitch), 10, 84);
  s.cameraYaw = clamp(numOr(s.cameraYaw, DEFAULT_SETTINGS.cameraYaw), -180, 180);
  s.cameraFov = clamp(numOr(s.cameraFov, DEFAULT_SETTINGS.cameraFov), 32, 85);
  s.turnSpeed = clamp(numOr(s.turnSpeed, DEFAULT_SETTINGS.turnSpeed), 60, 240);
  if (!['small', 'medium', 'large', 'hidden'].includes(s.minimapSize)) {
    s.minimapSize = 'medium';
  }
  s.showCoords = Boolean(s.showCoords);
  s.showFloaters = Boolean(s.showFloaters);
  s.screenShake = Boolean(s.screenShake);

  // Lighting & Display
  s.exposure = clamp(numOr(s.exposure, DEFAULT_SETTINGS.exposure), 0.8, 1.8);
  s.nightBrightness = clamp(numOr(s.nightBrightness, DEFAULT_SETTINGS.nightBrightness), 0.6, 2.2);
  s.torchBrightness = clamp(numOr(s.torchBrightness, DEFAULT_SETTINGS.torchBrightness), 0.5, 2.5);
  s.torchRadius = clamp(numOr(s.torchRadius, DEFAULT_SETTINGS.torchRadius), 10, 38);
  s.fogDensity = clamp(numOr(s.fogDensity, DEFAULT_SETTINGS.fogDensity), 0, 0.025);
  s.neighborOpacity = clamp(numOr(s.neighborOpacity, DEFAULT_SETTINGS.neighborOpacity), 0.25, 1.0);
  s.pixelRatioCap = [1, 1.5, 2].includes(Number(s.pixelRatioCap)) ? Number(s.pixelRatioCap) : 2;
  s.shadows = Boolean(s.shadows);
  s.particles = Boolean(s.particles);

  // Gameplay
  s.moveSpeedMult = clamp(numOr(s.moveSpeedMult, DEFAULT_SETTINGS.moveSpeedMult), 0.7, 1.6);
  s.stasisHealRate = clamp(numOr(s.stasisHealRate, DEFAULT_SETTINGS.stasisHealRate), 0, 0.12);
  s.sanctuaryHealMult = clamp(
    numOr(s.sanctuaryHealMult, DEFAULT_SETTINGS.sanctuaryHealMult),
    0.5,
    2.5
  );
  if (!['night', 'always', 'off'].includes(s.torchMode)) s.torchMode = 'night';

  // World Generation
  if (!['open', 'maze'].includes(s.worldMode)) s.worldMode = 'open';
  s.worldSeed =
    typeof s.worldSeed === 'string' && s.worldSeed.trim()
      ? s.worldSeed.trim().slice(0, 48)
      : DEFAULT_SETTINGS.worldSeed;
  s.questGiverChance = clamp(numOr(s.questGiverChance, DEFAULT_SETTINGS.questGiverChance), 0, 0.6);
  s.biomeAdjacencyWeight = clamp(
    numOr(s.biomeAdjacencyWeight, DEFAULT_SETTINGS.biomeAdjacencyWeight),
    0,
    12
  );
  s.dungeonWildWeight = clamp(
    numOr(s.dungeonWildWeight, DEFAULT_SETTINGS.dungeonWildWeight),
    0,
    2.0
  );
  s.initialCities = Math.round(clamp(numOr(s.initialCities, DEFAULT_SETTINGS.initialCities), 1, 10));
  s.propDensityMult = clamp(numOr(s.propDensityMult, DEFAULT_SETTINGS.propDensityMult), 0.4, 1.6);

  // Bounded Maze Mode Configuration
  if (!['small', 'medium', 'large', 'grand'].includes(s.mazeSize)) {
    s.mazeSize = DEFAULT_SETTINGS.mazeSize;
  }
  s.mazeFullShell = Boolean(s.mazeFullShell);
  if (!['backtracker', 'growing-tree', 'prims'].includes(s.mazeAlgorithm)) {
    s.mazeAlgorithm = DEFAULT_SETTINGS.mazeAlgorithm;
  }
  s.mazeLoopChance = Math.round(clamp(numOr(s.mazeLoopChance, 0), 0, 0.35) * 100) / 100;
  if (!['exit', 'shrines-and-exit'].includes(s.mazeGoalType)) {
    s.mazeGoalType = DEFAULT_SETTINGS.mazeGoalType;
  }
  s.mazeWayfinder = Boolean(s.mazeWayfinder);

  return s;
}

export function loadSettings() {
  let saved = {};
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    }
  } catch (_) {
    saved = {};
  }
  // Allow URL query overrides (?cam=topdown&theme=obsidian)
  try {
    if (typeof location !== 'undefined' && location.search) {
      const p = new URLSearchParams(location.search);
      if (p.has('cam') && CAMERA_PRESETS[p.get('cam')]) {
        saved.cameraMode = p.get('cam');
        const preset = CAMERA_PRESETS[saved.cameraMode];
        saved.cameraPitch = preset.pitchDeg;
        saved.cameraZoom = preset.zoom;
        saved.cameraFov = preset.fov;
      }
      if (p.has('theme') && VISUAL_THEMES[p.get('theme')]) {
        saved.visualTheme = p.get('theme');
      }
      if (p.has('mode') && ['open', 'maze'].includes(p.get('mode'))) {
        saved.worldMode = p.get('mode');
      }
      if (p.has('mazeSize') && ['small', 'medium', 'large', 'grand'].includes(p.get('mazeSize'))) {
        saved.mazeSize = p.get('mazeSize');
      }
      if (
        p.has('mazeAlgo') &&
        ['backtracker', 'growing-tree', 'prims'].includes(p.get('mazeAlgo'))
      ) {
        saved.mazeAlgorithm = p.get('mazeAlgo');
      }
      if (p.has('seed') && p.get('seed').trim()) {
        saved.worldSeed = p.get('seed').trim().slice(0, 48);
      }
    }
  } catch (_) {
    // ignore
  }
  return sanitizeSettings(saved);
}

export function saveSettings(settings) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeSettings(settings)));
    }
  } catch (_) {
    // ignore
  }
}

export function getActivePalette(themeId, sigma) {
  const theme = VISUAL_THEMES[themeId] || VISUAL_THEMES.astral;
  return sigma === 0 ? theme.day : theme.night;
}
