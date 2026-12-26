import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { themes } from '../themes.js';
import { createThemeSync } from './color/themeSync.js';
import { createAudioSync } from './audio/audioSync.js';
import { createDifficultySync } from './difficultySync.js';
import { getDifficultyConfig } from './difficultyConfig.js';
import { createUrlSettings, parsers } from './urlSettings.js';
import { AudioManager } from './audio/audioManager.js';
import { createStarterSchool, catchWildFish } from './genetics/genome.js';
import { breedClutch } from './genetics/meiosis.js';
import { evaluatePhenotype } from './genetics/phenotype.js';
import { PedigreeRegistry } from './genetics/pedigree.js';
import { encodeRoeCode, decodeRoeCode, exportRoeJson, importRoeJson } from './genetics/roeCodec.js';
import { COMMISSIONS } from './sim/commissions.js';
import { buildFishGeometry } from './render/fishGeometry.js';
import { PatternBaker } from './render/patternBaker.js';
import { createFishMaterial } from './render/fishShader.js';
import { AquariumScene } from './render/aquariumScene.js';
import { FishSwimmer } from './sim/boids3d.js';
import { renderFishInspector } from './ui/karyotypeUI.js';
import {
  renderHatcheryDrawer,
  renderPondDrawer,
  renderFloraAndRoeDrawer,
  renderCommissionsDrawer,
} from './ui/stationDrawers.js';

const MAX_TANK_FISH = 16;

// Map ThemeCAD palette names -> cohesive 3D underwater atmosphere lighting moods
const PALETTE_MOODS = {
  mainMenu: {
    waterShallow: '#2194ba',
    waterDeep: '#071b30',
    caustic: '#8cf2ff',
    substrate: '#9c8f78',
    flora: '#4fd17b',
  },
  hydroZone: {
    waterShallow: '#1fa9c7',
    waterDeep: '#052136',
    caustic: '#9ffaff',
    substrate: '#b4a58a',
    flora: '#3dd99e',
  },
  jungleBiome: {
    waterShallow: '#278f78',
    waterDeep: '#08211b',
    caustic: '#a7ffd4',
    substrate: '#8c8369',
    flora: '#62e068',
  },
  synthwave: {
    waterShallow: '#422d8c',
    waterDeep: '#0b0820',
    caustic: '#6cf0ff',
    substrate: '#483e66',
    flora: '#46f0d8',
  },
  rosewood: {
    waterShallow: '#8a523e',
    waterDeep: '#1f0e0a',
    caustic: '#ffcf8f',
    substrate: '#7d634d',
    flora: '#6ab862',
  },
  amberCrt: {
    waterShallow: '#9e7427',
    waterDeep: '#1d1405',
    caustic: '#ffe68c',
    substrate: '#8f7b52',
    flora: '#9ec954',
  },
  solstice: {
    waterShallow: '#2d9ab8',
    waterDeep: '#0e2c3e',
    caustic: '#fff1b8',
    substrate: '#b8a47f',
    flora: '#59cf6d',
  },
  newGame: {
    waterShallow: '#2983b8',
    waterDeep: '#091d33',
    caustic: '#9be4ff',
    substrate: '#998f7c',
    flora: '#54cc7c',
  },
  questLog: {
    waterShallow: '#4c6d99',
    waterDeep: '#101b2b',
    caustic: '#b5dfff',
    substrate: '#877d6e',
    flora: '#5bbd7a',
  },
  powerUp: {
    waterShallow: '#2a9c8f',
    waterDeep: '#072226',
    caustic: '#8efce8',
    substrate: '#8d8774',
    flora: '#5ef08e',
  },
  hardcoreMode: {
    waterShallow: '#1e3554',
    waterDeep: '#04080f',
    caustic: '#7ce8ff',
    substrate: '#5c6670',
    flora: '#45d48a',
  },
};

const urlSettings = createUrlSettings({
  schema: {
    mode: {
      default: 'expedition',
      parse: parsers.enumOf(['expedition', 'classic', 'sandbox', 'challenge'], 'expedition'),
    },
    classic: { default: false, parse: parsers.bool },
    biome: {
      default: 'reef',
      parse: parsers.enumOf(['reef', 'stream', 'koi', 'blackwater', 'abyss'], 'reef'),
    },
    quality: { default: 'high', parse: parsers.enumOf(['low', 'med', 'high'], 'high') },
    zen: { default: false, parse: parsers.bool },
    lockTheme: { default: false, parse: parsers.bool },
    roe: { default: '', parse: (v) => (typeof v === 'string' ? v.trim() : '') },
  },
});

const initialParams = urlSettings.read();

// Application state
const state = {
  mode: initialParams.classic ? 'classic' : initialParams.mode,
  isClassic: initialParams.classic || initialParams.mode === 'classic',
  activeBiome: initialParams.biome,
  quality: initialParams.quality,
  isZen: initialParams.zen,
  lockTheme: initialParams.lockTheme,
  paused: false,
  activeStation: 'tank', // tank | hatchery | pond | flora | commissions
  selectedFishId: null,
  inspectorTab: 'traits',
  fishes: [],
  swimmers: [],
  bakedCache: new Map(), // fishId -> { geometry, material, baked, phenotype }
  pedigree: new PedigreeRegistry(),
  sireId: null,
  damId: null,
  mutagen: 0,
  clutchFry: [],
  caughtFish: null,
  completedCommissions: new Set(),
  difficultyId: 'grade-10',
  difficultyConfig: getDifficultyConfig('grade-10'),
  reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false,
  toastTimer: null,
};

// DOM elements
const canvasHost = document.getElementById('viewport');
const hudTop = document.getElementById('hud-top');
const stationDock = document.getElementById('station-dock');
const stationDrawer = document.getElementById('station-drawer');
const inspectorEl = document.getElementById('fish-inspector');
const synthDrawer = document.getElementById('synth-drawer');
const helpModal = document.getElementById('help-modal');
const toastEl = document.getElementById('toast');
const zenExitBtn = document.getElementById('zen-exit-btn');
const hudStatusPill = document.getElementById('hud-status-pill');
const hudCountPill = document.getElementById('hud-count-pill');
const themeSelect = document.getElementById('theme-select');
const difficultySelect = document.getElementById('difficulty-select');
const modeSelect = document.getElementById('mode-select');
const btnMute = document.getElementById('btn-mute');
const btnSynth = document.getElementById('btn-synth');
const btnFeed = document.getElementById('btn-feed');
const btnTap = document.getElementById('btn-tap');
const btnZen = document.getElementById('btn-zen');
const btnHelp = document.getElementById('btn-help');
const tartletPlayer = document.getElementById('tartlet-player');

function showToast(msg, duration = 2600) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toastEl.classList.remove('visible'), duration);
}

// =========================================================================
// Three.js WebGL2 Aquarium Renderer Setup
// =========================================================================
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(
  canvasHost.clientWidth || window.innerWidth,
  canvasHost.clientHeight || window.innerHeight
);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
canvasHost.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x051526);

const camera = new THREE.PerspectiveCamera(
  42,
  (canvasHost.clientWidth || window.innerWidth) /
    Math.max(1, canvasHost.clientHeight || window.innerHeight),
  0.1,
  60
);
camera.position.set(0, 0.35, 8.1);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 2.1;
controls.maxDistance = 13.5;
controls.maxPolarAngle = Math.PI * 0.72;
controls.minPolarAngle = Math.PI * 0.24;
controls.target.set(0, 0, 0);

const aquarium = new AquariumScene(scene);
aquarium.setQuality(state.quality);

const patternBaker = new PatternBaker(renderer, {
  turingSize: state.quality === 'low' ? 128 : 256,
  outputSize: state.quality === 'low' ? 256 : 512,
});

// =========================================================================
// ThemeCAD, Audio, and Difficulty Sync
// =========================================================================
const audio = new AudioManager(tartletPlayer);

const audioSync = createAudioSync({
  onApply({ muted, volume }) {
    audio.setMuted(muted);
    if (typeof volume === 'number') audio.setVolume(volume);
    if (btnMute) btnMute.textContent = muted ? '🔇' : '🔊';
  },
});

const themeSync = createThemeSync({
  gameId: 'chromatic-fishes',
  themes,
  onApply(themeName) {
    if (themeSelect && themeSelect.value !== themeName) {
      themeSelect.value = themeName;
    }
    const mood = PALETTE_MOODS[themeName] || PALETTE_MOODS.mainMenu;
    aquarium.applyPaletteMood(mood);
  },
});

// Populate Spectrum dropdown
if (themeSelect) {
  for (const t of themes) {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = t.label || t.id;
    themeSelect.appendChild(opt);
  }
  themeSelect.value = themeSync.getTheme();
  themeSelect.addEventListener('change', () => {
    themeSync.select(themeSelect.value);
  });
}

const difficultySync = createDifficultySync({
  onApply(levelId) {
    state.difficultyId = levelId;
    state.difficultyConfig = getDifficultyConfig(levelId);
    if (difficultySelect && difficultySelect.value !== levelId) {
      difficultySelect.value = levelId;
    }
    refreshUI();
  },
});

if (difficultySelect) {
  difficultySync.populateSelect(difficultySelect);
  difficultySelect.value = state.difficultyId;
  difficultySelect.addEventListener('change', () => {
    difficultySync.set(difficultySelect.value);
  });
}

if (modeSelect) {
  modeSelect.value = state.mode;
  modeSelect.addEventListener('change', () => {
    state.mode = modeSelect.value;
    state.isClassic = state.mode === 'classic';
    document.documentElement.dataset.classicMode = state.isClassic ? '1' : '0';
    syncUrl();
    refreshUI();
  });
}

function syncUrl() {
  urlSettings.write({
    mode: state.mode,
    classic: state.isClassic,
    biome: state.activeBiome,
    quality: state.quality,
    zen: state.isZen,
    lockTheme: state.lockTheme,
    roe: '',
  });
}

// =========================================================================
// Fish 3D Lifecycle (Instant Synthesis & GPU Turing Baking)
// =========================================================================
function addFishToTank(fish, { selectAfter = false } = {}) {
  if (state.fishes.length >= MAX_TANK_FISH) {
    showToast(`Tank full (${MAX_TANK_FISH} fish). Release a fish first.`);
    return null;
  }
  state.pedigree.register(fish);
  const phenotype = evaluatePhenotype(fish);
  const geometry = buildFishGeometry(phenotype, { lod: state.quality === 'low' ? 'low' : 'high' });
  const baked = patternBaker.bake(phenotype, { iterations: state.quality === 'low' ? 60 : 84 });
  const material = createFishMaterial(phenotype, baked, aquarium.sharedUniforms);

  const mesh = new THREE.Mesh(geometry, material);
  mesh.userData = { fishId: fish.id };
  scene.add(mesh);

  const swimmer = new FishSwimmer(fish, phenotype, mesh, state.swimmers.length);
  state.fishes.push(fish);
  state.swimmers.push(swimmer);
  state.bakedCache.set(fish.id, { geometry, material, baked, phenotype, mesh, swimmer });

  if (!state.sireId) state.sireId = fish.id;
  else if (!state.damId && fish.id !== state.sireId) state.damId = fish.id;

  if (selectAfter) selectFish(fish.id);
  refreshUI();
  return swimmer;
}

function removeFishFromTank(fishId) {
  if (state.fishes.length <= 2) {
    showToast('Keep at least 2 fish in your tank for breeding!');
    return;
  }
  const idx = state.fishes.findIndex((f) => f.id === fishId);
  if (idx < 0) return;

  const entry = state.bakedCache.get(fishId);
  if (entry) {
    scene.remove(entry.mesh);
    entry.geometry.dispose();
    entry.material.dispose();
    entry.baked.dispose();
    state.bakedCache.delete(fishId);
  }
  state.fishes.splice(idx, 1);
  state.swimmers.splice(idx, 1);

  if (state.selectedFishId === fishId) selectFish(null);
  if (state.sireId === fishId) state.sireId = state.fishes[0]?.id || null;
  if (state.damId === fishId) state.damId = state.fishes[1]?.id || state.fishes[0]?.id || null;
  refreshUI();
}

function selectFish(fishId) {
  state.selectedFishId = fishId;
  for (const [id, entry] of state.bakedCache.entries()) {
    entry.material.uniforms.uSelected.value = id === fishId ? 1.0 : 0.0;
  }
  refreshInspector();
}

// =========================================================================
// UI Rendering & Station Handlers
// =========================================================================
function refreshHud() {
  if (hudCountPill) {
    hudCountPill.textContent = `${state.fishes.length}/${MAX_TANK_FISH} Fish`;
  }
  if (hudStatusPill) {
    if (state.mode === 'sandbox' || state.mode === 'classic') {
      hudStatusPill.textContent =
        state.mode === 'classic' ? 'Classic El-Fish Mode' : 'Sandbox · Free Aquarium';
    } else {
      const nextComm = COMMISSIONS.find((c) => !state.completedCommissions.has(c.id));
      hudStatusPill.textContent = nextComm
        ? `Goal: ${nextComm.title.split(':')[0]} (${state.completedCommissions.size}/${COMMISSIONS.length})`
        : `All ${COMMISSIONS.length} Commissions Complete!`;
    }
  }
  stationDock.querySelectorAll('[data-station]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.station === state.activeStation);
  });
}

function refreshInspector() {
  if (!state.selectedFishId) {
    inspectorEl.hidden = true;
    return;
  }
  const fish = state.fishes.find((f) => f.id === state.selectedFishId);
  const entry = state.bakedCache.get(state.selectedFishId);
  if (!fish || !entry) {
    inspectorEl.hidden = true;
    return;
  }
  renderFishInspector(inspectorEl, {
    fish,
    phenotype: entry.phenotype,
    pedigreeTree: state.pedigree.getAncestorTree(fish.id, 3),
    difficultyConfig: state.difficultyConfig,
    activeTab: state.inspectorTab,
    onAction(action, data) {
      if (action === 'close') {
        selectFish(null);
      } else if (action === 'tab') {
        state.inspectorTab = data.tab;
        refreshInspector();
      } else if (action === 'set-sire') {
        state.sireId = fish.id;
        showToast(`${fish.name} set as Sire`);
        if (state.activeStation === 'hatchery') refreshDrawer();
      } else if (action === 'set-dam') {
        state.damId = fish.id;
        showToast(`${fish.name} set as Dam`);
        if (state.activeStation === 'hatchery') refreshDrawer();
      } else if (action === 'copy-roe') {
        const code = encodeRoeCode(fish);
        const shareUrl = `${window.location.origin}${window.location.pathname}?roe=${code}`;
        navigator.clipboard?.writeText(shareUrl).catch(() => {});
        showToast(`Copied .roe share link for ${fish.name}!`);
      } else if (action === 'export-roe') {
        const blob = new Blob([exportRoeJson(fish)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${fish.name.toLowerCase().replace(/\s+/g, '-')}.roe.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        showToast(`Exported ${fish.name}.roe.json`);
      } else if (action === 'release') {
        removeFishFromTank(fish.id);
      }
    },
  });
}

function refreshDrawer() {
  if (state.activeStation === 'tank' || state.isZen) {
    stationDrawer.hidden = true;
    return;
  }
  stationDrawer.hidden = false;

  const drawerState = {
    ...state,
    plantCount: aquarium.plants.length,
  };

  if (state.activeStation === 'hatchery') {
    renderHatcheryDrawer(stationDrawer, drawerState, handleStationAction);
  } else if (state.activeStation === 'pond') {
    renderPondDrawer(stationDrawer, drawerState, handleStationAction);
  } else if (state.activeStation === 'flora') {
    renderFloraAndRoeDrawer(stationDrawer, drawerState, handleStationAction);
  } else if (state.activeStation === 'commissions') {
    renderCommissionsDrawer(stationDrawer, drawerState, handleStationAction);
  }
}

function refreshUI() {
  refreshHud();
  refreshDrawer();
  refreshInspector();
}

function setStation(station) {
  state.activeStation = state.activeStation === station && station !== 'tank' ? 'tank' : station;
  refreshUI();
}

function handleStationAction(action, data = {}) {
  audio.unlock();
  if (action === 'close-drawer') {
    state.activeStation = 'tank';
    refreshUI();
  } else if (action === 'select-sire') {
    state.sireId = data.id;
    refreshDrawer();
  } else if (action === 'select-dam') {
    state.damId = data.id;
    refreshDrawer();
  } else if (action === 'set-mutagen') {
    state.mutagen = data.val;
    refreshDrawer();
  } else if (action === 'spawn-clutch') {
    const sire = state.fishes.find((f) => f.id === state.sireId) || state.fishes[0];
    const dam = state.fishes.find((f) => f.id === state.damId) || state.fishes[1] || sire;
    if (!sire || !dam) return;
    const result = breedClutch(sire, dam, {
      clutchSize: state.difficultyConfig.clutchSize,
      seed: (Date.now() ^ (sire.seed + dam.seed)) >>> 0,
      recombinationRate: state.difficultyConfig.recombinationRate,
      mutationRate: state.difficultyConfig.mutationRate,
      mutagen: state.mutagen,
      pedigreeRegistry: state.pedigree,
      inbreedingPenaltyStart: state.difficultyConfig.inbreedingStart,
    });
    state.clutchFry = result.fry;
    const hasRare = result.fry.some((f) => evaluatePhenotype(f).rarity >= 55);
    audio.sfx.playHatch(hasRare);
    showToast(`Hatched ${result.fry.length} fry!${hasRare ? ' ★ Rare phenotype spotted!' : ''}`);
    refreshDrawer();
  } else if (action === 'keep-fry') {
    const idx = Number(data.idx);
    const fry = state.clutchFry[idx];
    if (!fry) return;
    if (addFishToTank(fry, { selectAfter: true })) {
      state.clutchFry.splice(idx, 1);
      audio.sfx.playBubble();
      showToast(`${fry.name} joined the Show Tank!`);
      refreshDrawer();
    }
  } else if (action === 'preview-fry') {
    const idx = Number(data.idx);
    const fry = state.clutchFry[idx];
    if (!fry) return;
    if (addFishToTank(fry, { selectAfter: true })) {
      state.clutchFry.splice(idx, 1);
      state.activeStation = 'tank';
      refreshUI();
    }
  } else if (action === 'clear-fry') {
    state.clutchFry = [];
    refreshDrawer();
  } else if (action === 'select-biome') {
    state.activeBiome = data.biome;
    state.caughtFish = null;
    syncUrl();
    refreshDrawer();
  } else if (action === 'cast-net') {
    state.caughtFish = catchWildFish(state.activeBiome, (Date.now() + Math.random() * 99999) >>> 0);
    audio.sfx.playFoodDrop();
    refreshDrawer();
  } else if (action === 'keep-caught') {
    if (!state.caughtFish) return;
    const wild = state.caughtFish;
    if (addFishToTank(wild, { selectAfter: true })) {
      state.caughtFish = null;
      showToast(`Wild ${wild.name} added to Show Tank!`);
      refreshDrawer();
    }
  } else if (action === 'grow-plant') {
    aquarium.addPlant(data.species, (Date.now() + Math.random() * 99999) >>> 0);
    audio.sfx.playBubble();
    refreshDrawer();
  } else if (action === 'clear-plants') {
    aquarium.clearPlants();
    refreshDrawer();
  } else if (action === 'set-quality') {
    state.quality = data.quality;
    aquarium.setQuality(state.quality);
    syncUrl();
    refreshDrawer();
  } else if (action === 'import-roe') {
    const raw = (data.roeText || '').trim();
    const imported = raw.startsWith('{') ? importRoeJson(raw) : decodeRoeCode(raw);
    if (!imported) {
      showToast('Invalid .roe code or JSON payload.');
      return;
    }
    addFishToTank(imported, { selectAfter: true });
    showToast(`Imported ${imported.name} from .roe!`);
  } else if (action === 'claim-commission') {
    const comm = COMMISSIONS.find((c) => c.id === data.cid);
    if (!comm) return;
    state.completedCommissions.add(comm.id);
    audio.sfx.playCommissionComplete();
    showToast(`Commission Complete: ${comm.title}! ${comm.reward}`);
    refreshUI();
  }
}

function setZenMode(enabled) {
  state.isZen = Boolean(enabled);
  hudTop.hidden = state.isZen;
  stationDock.hidden = state.isZen;
  if (state.isZen) {
    stationDrawer.hidden = true;
    inspectorEl.hidden = true;
    synthDrawer.hidden = true;
  }
  zenExitBtn.hidden = !state.isZen;
  syncUrl();
  if (!state.isZen) refreshUI();
}

// =========================================================================
// Raycasting, Controls & Keyboard Shortcuts
// =========================================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  audio.unlock();
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const dx = e.clientX - pointerDownPos.x;
  const dy = e.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 6) return; // orbit drag, not click

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const meshes = state.swimmers.map((s) => s.mesh);
  const hits = raycaster.intersectObjects(meshes, false);
  if (hits.length > 0) {
    const hitId = hits[0].object.userData?.fishId;
    if (hitId) {
      selectFish(hitId);
      audio.sfx.playBubble();
    }
  } else if (state.selectedFishId && !state.isZen) {
    selectFish(null);
  }
});

// Toolbar buttons
btnFeed?.addEventListener('click', () => {
  audio.unlock();
  aquarium.dropFood((Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 1.4);
  audio.sfx.playFoodDrop();
  showToast('Dropped food pellets');
});

btnTap?.addEventListener('click', () => {
  audio.unlock();
  const tapPoint = new THREE.Vector3(0, 0, 2.3);
  state.swimmers.forEach((s) => s.triggerGlassTap(tapPoint));
  audio.sfx.playGlassTap();
});

btnZen?.addEventListener('click', () => setZenMode(true));
zenExitBtn?.addEventListener('click', () => setZenMode(false));

btnMute?.addEventListener('click', () => {
  audio.unlock();
  audioSync.setMuted(!audio.muted);
});

btnSynth?.addEventListener('click', () => {
  audio.unlock();
  synthDrawer.hidden = !synthDrawer.hidden;
});

btnHelp?.addEventListener('click', () => {
  helpModal.hidden = !helpModal.hidden;
});
document.getElementById('btn-help-close')?.addEventListener('click', () => {
  helpModal.hidden = true;
});

stationDock.querySelectorAll('[data-station]').forEach((btn) => {
  btn.addEventListener('click', () => setStation(btn.dataset.station));
});

window.addEventListener('keydown', (e) => {
  if (
    e.target.tagName === 'INPUT' ||
    e.target.tagName === 'TEXTAREA' ||
    e.target.tagName === 'SELECT'
  )
    return;
  if (e.key === '1') setStation('tank');
  else if (e.key === '2') setStation('hatchery');
  else if (e.key === '3') setStation('pond');
  else if (e.key === '4') setStation('flora');
  else if (e.key === '5') setStation('commissions');
  else if (e.key.toLowerCase() === 'f') btnFeed?.click();
  else if (e.key.toLowerCase() === 'g') btnTap?.click();
  else if (e.key.toLowerCase() === 'z') setZenMode(!state.isZen);
  else if (e.key.toLowerCase() === 'm') btnMute?.click();
  else if (e.key === '?') helpModal.hidden = !helpModal.hidden;
  else if (e.key === 'Escape') {
    if (state.isZen) setZenMode(false);
    else if (!helpModal.hidden) helpModal.hidden = true;
    else if (state.selectedFishId) selectFish(null);
    else setStation('tank');
  }
});

// =========================================================================
// Resize & Main Animation Loop
// =========================================================================
function handleResize() {
  const w = canvasHost.clientWidth || window.innerWidth;
  const h = Math.max(1, canvasHost.clientHeight || window.innerHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', handleResize);

// Boot starter school (+ optional ?roe= imported fish)
for (const fish of createStarterSchool()) {
  addFishToTank(fish);
}
if (initialParams.roe) {
  const shared = decodeRoeCode(initialParams.roe);
  if (shared) {
    addFishToTank(shared, { selectAfter: true });
    showToast(`Imported shared .roe fish: ${shared.name}!`);
  }
}
if (state.isZen) setZenMode(true);

const timer = THREE.Timer ? new THREE.Timer() : null;
const clock = timer ? null : new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  if (timer) timer.update();
  const dt = Math.min(0.05, timer ? timer.getDelta() : clock.getDelta());
  if (!state.paused) {
    elapsed += dt;
    aquarium.update(dt, elapsed);

    let speedSum = 0;
    let iridSum = 0;
    for (const swimmer of state.swimmers) {
      swimmer.update(dt, elapsed, state.swimmers, aquarium.foodPellets, {
        reducedMotion: state.reducedMotion,
      });
      speedSum += swimmer.vel.length();
      iridSum += swimmer.phenotype.iridescence.coverage;
    }

    // Macro Camera Follow when a fish is selected
    if (state.selectedFishId && state.activeStation === 'tank') {
      const targetEntry = state.bakedCache.get(state.selectedFishId);
      if (targetEntry) {
        controls.target.lerp(targetEntry.swimmer.pos, Math.min(1, dt * 4.5));
      }
    } else {
      controls.target.lerp(new THREE.Vector3(0, 0, 0), Math.min(1, dt * 2.5));
    }

    if (state.swimmers.length > 0) {
      audio.update(dt, {
        avgSpeed: speedSum / state.swimmers.length,
        iridescenceAvg: iridSum / state.swimmers.length,
        isZen: state.isZen,
        feedingActive: aquarium.foodPellets.length > 0,
      });
    }
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();

// Deterministic inspection & test hook for Playwright E2E + Narrated Demo Kit
window.__CHROMATIC_FISHES__ = {
  getState: () => ({
    mode: state.mode,
    station: state.activeStation,
    fishCount: state.fishes.length,
    fishes: state.fishes.map((f) => ({
      id: f.id,
      name: f.name,
      gen: f.generation,
      roe: encodeRoeCode(f),
    })),
    selectedFishId: state.selectedFishId,
    clutchCount: state.clutchFry.length,
    completedCommissions: Array.from(state.completedCommissions),
    difficulty: state.difficultyId,
    isZen: state.isZen,
    plantCount: aquarium.plants.length,
  }),
  selectFish,
  setStation,
  setZenMode,
  dropFood: () => aquarium.dropFood(0, 0),
  spawnClutch: () => handleStationAction('spawn-clutch'),
  castNet: () => handleStationAction('cast-net'),
  setCamera: (x, y, z, tx = 0, ty = 0, tz = 0) => {
    camera.position.set(x, y, z);
    controls.target.set(tx, ty, tz);
    controls.update();
  },
};

// Standardized read-only playtest observation adapter (visible state only; no cheating)
window.__cognotikPlaytest = Object.freeze({
  version: 1,
  gameId: 'chromatic-fishes',
  getConfig() {
    const diffId = state.difficultyId || 'grade-10';
    const cfg = state.difficultyConfig || getDifficultyConfig(diffId);
    const params = new URLSearchParams();
    if (diffId && diffId !== 'grade-10') params.set('difficulty', diffId);
    if (state.mode !== 'expedition') params.set('mode', state.mode);
    const seed = new URLSearchParams(window.location.search).get('seed');
    if (seed) params.set('seed', seed);
    const qs = params.toString();
    return {
      difficultyId: diffId,
      levelOrMode: state.mode,
      seed: seed || undefined,
      params: {
        clutchSize: cfg.clutchSize,
        commissionTolerance: cfg.commissionTolerance,
        inbreedingStart: cfg.inbreedingStart,
        mutationRate: cfg.mutationRate,
        recombinationRate: cfg.recombinationRate,
      },
      shareUrl: qs ? `../../index.html?${qs}` : '../../index.html',
    };
  },
  getPhase() {
    if (state.completedCommissions.size >= COMMISSIONS.length) return 'won';
    if (state.paused) return 'paused';
    return 'playing';
  },
  getMetrics() {
    const totalCommissions = Math.max(1, COMMISSIONS.length);
    const completed = state.completedCommissions.size;
    let bestScore = 0;
    for (const c of COMMISSIONS) {
      for (const f of state.fishes) {
        const res = c.check(f, evaluatePhenotype(f), state.difficultyConfig.commissionTolerance);
        if (res && typeof res.progress === 'number' && res.progress > bestScore) {
          bestScore = res.progress;
        }
      }
    }
    const maxGen = state.fishes.reduce((m, f) => Math.max(m, f.generation || 0), 0);
    const score =
      completed * 250 + Math.round(bestScore * 100) + state.fishes.length * 10 + maxGen * 25;
    return {
      score,
      elapsedMs: Math.round(elapsed * 1000),
      lives: state.fishes.length,
      moves: maxGen + state.clutchFry.length,
      progress: Math.max(0, Math.min(1, (completed + bestScore * 0.5) / totalCommissions)),
      mistakes: 0,
      custom: {
        fishCount: state.fishes.length,
        clutchCount: state.clutchFry.length,
        completedCommissions: completed,
        bestCommissionMatch: Math.round(bestScore * 1000) / 1000,
        maxGeneration: maxGen,
      },
    };
  },
  getVisibleState() {
    const rect = renderer.domElement.getBoundingClientRect();
    return {
      canvasRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      station: state.activeStation,
      mode: state.mode,
      fishCount: state.fishes.length,
      maxTankFish: MAX_TANK_FISH,
      clutchCount: state.clutchFry.length,
      hasCaughtFish: Boolean(state.caughtFish),
      completedCommissions: state.completedCommissions.size,
      totalCommissions: COMMISSIONS.length,
    };
  },
});
