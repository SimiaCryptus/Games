import { SimClient } from './sim/simClient.js';
import { Globe3DRenderer } from './render/globe3d.js';
import { Map2DRenderer } from './render/map2d.js';
import { ObservatoryCharts } from './ui/charts.js';
import { SCENARIOS, TOOL_GROUPS, TOOLS, OVERLAYS, getAdvisorTip } from './game/scenarios.js';
import { getDifficultyConfig } from './difficultyConfig.js';
import { DIFFICULTY_LEVELS, createDifficultySync } from './difficultySync.js';
import { createThemeSync } from './color/themeSync.js';
import { createAudioSync } from './audio/audioSync.js';
import { AudioManager } from './audio/audioManager.js';
import { themes as THEME_LIST } from '../themes.js';
import { createUrlSettings } from './urlSettings.js';

const GRID_PRESETS = ['compact', 'standard', 'high', 'ultra', 'mega', 'colossal'];
const SPEED_TIERS = [1, 4, 16, 64, 256];

const urlSettings = createUrlSettings({
  scenario: {
    default: 'living-earth',
    parse: (v) => (SCENARIOS.some((s) => s.id === v) ? v : 'living-earth'),
  },
  view: {
    default: '3d',
    parse: (v) => (v === '2d' ? '2d' : '3d'),
  },
  overlay: {
    default: 'biome',
    parse: (v) => (OVERLAYS.some((o) => o.id === v) ? v : 'biome'),
  },
  grid: {
    default: 'standard',
    parse: (v) => (GRID_PRESETS.includes(v) ? v : 'standard'),
  },
  speed: {
    default: 1,
    parse: (v) => {
      const n = Number.parseInt(v, 10);
      return SPEED_TIERS.includes(n) ? n : 1;
    },
  },
  seed: {
    default: 42,
    parse: (v) => {
      const n = Number.parseInt(v, 10);
      return Number.isFinite(n) && n >= 1 ? Math.min(999999, n) : 42;
    },
  },
  lockTheme: {
    default: 0,
    parse: (v) => (v === '1' || v === 'true' ? 1 : 0),
  },
});

const state = {
  ...urlSettings.read(),
  playing: true,
  timeScale: 'evolutionary',
  autoScale: true,
  dayNight: true,
  activeTool: 'inspect',
  toolCategory: 'all',
  brushRadius: 3,
  difficultyId: 'grade-10',
  diffCfg: getDifficultyConfig('grade-10'),
  omega: 1200,
  telemetry: null,
  stepping: false,
  hoverBusy: false,
  lastHoverTs: 0,
  milestones: [],
  toastTimer: null,
};

const el = {
  stage: document.getElementById('stage'),
  simPulse: document.getElementById('sim-pulse'),
  vEpoch: document.getElementById('v-epoch'),
  dotTemp: document.getElementById('dot-temp'),
  vTemp: document.getElementById('v-temp'),
  vCo2: document.getElementById('v-co2'),
  vO2: document.getElementById('v-o2'),
  vBio: document.getElementById('v-bio'),
  vPop: document.getElementById('v-pop'),
  vPhase: document.getElementById('v-phase'),
  vOmega: document.getElementById('v-omega'),
  omegaFill: document.getElementById('omega-fill'),
  overlayLegend: document.getElementById('overlay-legend'),
  hoverPill: document.getElementById('hover-pill'),
  camCluster: document.getElementById('cam-cluster'),
  btnZoomIn: document.getElementById('btn-zoom-in'),
  btnZoomOut: document.getElementById('btn-zoom-out'),
  btnCamReset: document.getElementById('btn-cam-reset'),
  btnView: document.getElementById('btn-view'),
  btnObservatory: document.getElementById('btn-observatory'),
  btnSettings: document.getElementById('btn-settings'),
  btnHelp: document.getElementById('btn-help'),
  btnPlay: document.getElementById('btn-play'),
  btnBurst: document.getElementById('btn-burst'),
  overlayGroup: document.getElementById('overlay-group'),
  toolCatGroup: document.getElementById('tool-cat-group'),
  toolbelt: document.getElementById('toolbelt'),
  brushRadius: document.getElementById('brush-radius'),
  brushVal: document.getElementById('brush-val'),
  obsDrawer: document.getElementById('observatory-drawer'),
  obsCanvas: document.getElementById('observatory-canvas'),
  btnCloseObs: document.getElementById('btn-close-observatory'),
  advisorTip: document.getElementById('advisor-tip'),
  milestoneLog: document.getElementById('milestone-log'),
  milestoneToast: document.getElementById('milestone-toast'),
  inspCard: document.getElementById('inspector-card'),
  inspTitle: document.getElementById('insp-title'),
  inspGrid: document.getElementById('insp-grid'),
  btnCloseInsp: document.getElementById('btn-close-inspector'),
  helpModal: document.getElementById('help-modal'),
  btnCloseHelp: document.getElementById('btn-close-help'),
  settingsModal: document.getElementById('settings-modal'),
  btnCloseSettings: document.getElementById('btn-close-settings'),
  selScenario: document.getElementById('sel-scenario'),
  scenarioSummary: document.getElementById('scenario-summary'),
  inpSeed: document.getElementById('inp-seed'),
  selGrid: document.getElementById('sel-grid'),
  btnApplyWorld: document.getElementById('btn-apply-world'),
  btnClassicMode: document.getElementById('btn-classic-mode'),
  selDifficulty: document.getElementById('sel-difficulty'),
  selTheme: document.getElementById('sel-theme'),
  chkDayNight: document.getElementById('chk-daynight'),
  chkAutoScale: document.getElementById('chk-autoscale'),
  chkLockTheme: document.getElementById('chk-lock-theme'),
  chkMute: document.getElementById('chk-mute'),
  btnToggleSynth: document.getElementById('btn-toggle-synth'),
  synthDrawer: document.getElementById('synth-drawer'),
  tartletPlayer: document.getElementById('tartlet-player'),
};

const sim = new SimClient();
const charts = new ObservatoryCharts(el.obsCanvas);
const audio = new AudioManager();
audio.attachPlayer(el.tartletPlayer);

let globe3d = null;
try {
  globe3d = new Globe3DRenderer(el.stage, {
    onPickCell: handlePickCell,
    onHoverCell: handleHoverCell,
  });
} catch (err) {
  console.warn('WebGL unavailable, falling back to 2D Map:', err);
  state.view = '2d';
}
const map2d = new Map2DRenderer(el.stage, {
  onPickCell: handlePickCell,
  onHoverCell: handleHoverCell,
});

function syncUrl() {
  urlSettings.write({
    scenario: state.scenario,
    view: state.view,
    overlay: state.overlay,
    grid: state.grid,
    speed: state.speed,
    seed: state.seed,
    lockTheme: state.lockTheme,
  });
}

function setViewMode(mode) {
  state.view = mode === '2d' || !globe3d ? '2d' : '3d';
  if (globe3d) globe3d.setVisible(state.view === '3d');
  map2d.setVisible(state.view === '2d');
  el.camCluster.style.display = state.view === '3d' ? 'inline-flex' : 'none';
  el.btnView.textContent = state.view === '3d' ? '2D Map' : '3D Globe';
  syncUrl();
}

function renderOverlayLegend() {
  const ov = OVERLAYS.find((o) => o.id === state.overlay) || OVERLAYS[0];
  el.overlayLegend.innerHTML =
    `<span>${ov.label}:</span>` +
    ov.legend
      .map(
        (item) =>
          `<span class="legend-item"><i class="legend-swatch" style="background:${item.color}"></i>${item.label}</span>`,
      )
      .join('');
}

function showMilestone(text) {
  if (!text) return;
  const isDisaster = /Collapse|Nuclear|Extinction/i.test(text);
  state.milestones.unshift(text);
  if (state.milestones.length > 16) state.milestones.pop();
  el.milestoneLog.innerHTML = state.milestones
    .map((m) => `<div class="milestone-entry">${m}</div>`)
    .join('');

  el.milestoneToast.textContent = text;
  el.milestoneToast.classList.toggle('disaster', isDisaster);
  el.milestoneToast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    el.milestoneToast.hidden = true;
  }, 5500);
  audio.sfx.playMilestone(isDisaster);
}

function formatPop(millions) {
  if (!millions || millions < 0.05) return '0';
  if (millions >= 1000) return `${(millions / 1000).toFixed(2)}B`;
  return `${millions.toFixed(1)}M`;
}

function formatAge(myr) {
  if (myr < 0.01) return `${Math.round(myr * 1_000_000)} yr`;
  if (myr < 1.0) return `${(myr * 1000).toFixed(0)} kyr`;
  return `${myr.toFixed(1)} Myr`;
}

function updateToolAffordability() {
  const finite = Number.isFinite(state.diffCfg.omegaMax);
  document.querySelectorAll('.tool-btn').forEach((b) => {
    const cost = Number(b.dataset.cost || 0);
    b.classList.toggle('unaffordable', finite && cost > state.omega);
  });
}

function updateVitals(t) {
  if (!t) return;
  state.telemetry = t;
  const scen = SCENARIOS.find((s) => s.id === t.scenario) || SCENARIOS[0];
  el.vEpoch.textContent = `${scen.shortName} · ${formatAge(t.yearMyr)}`;

  el.vTemp.textContent = `${t.meanTempC.toFixed(1)}°C`;
  const tempColor =
    t.meanTempC < 0 ? '#3ac0f2' : t.meanTempC < 26 ? '#34d399' : t.meanTempC < 36 ? '#fbbf24' : '#f43f5e';
  el.dotTemp.style.background = tempColor;
  el.dotTemp.style.boxShadow = `0 0 8px ${tempColor}`;

  el.vCo2.textContent = t.co2.toFixed(2);
  el.vO2.textContent = `${(t.o2 * 100).toFixed(1)}%`;
  el.vBio.textContent = `${Math.round(t.biodiversity * 100)}%`;
  el.vPop.textContent = formatPop(t.popMillions);
  el.vPhase.textContent = t.civPhase.replace('-', ' ');
  el.vPhase.dataset.phase = t.civPhase;

  if (Number.isFinite(state.diffCfg.omegaMax)) {
    el.vOmega.textContent = String(Math.floor(state.omega));
    const pct = Math.max(0, Math.min(100, (state.omega / state.diffCfg.omegaMax) * 100));
    el.omegaFill.style.width = `${pct.toFixed(1)}%`;
  } else {
    el.vOmega.textContent = '∞';
    el.omegaFill.style.width = '100%';
  }
  updateToolAffordability();

  if (t.timeScale && t.timeScale !== state.timeScale) {
    state.timeScale = t.timeScale;
    updateScaleButtons();
  }
  el.advisorTip.textContent = getAdvisorTip(t);
  if (t.milestone) {
    showMilestone(t.milestone);
  }
  audio.updateFromTelemetry(t);
}

function applyFrame(frame) {
  if (!frame) return;
  if (globe3d) globe3d.updateFrame(frame);
  map2d.updateFrame(frame);
  if (frame.telemetry) {
    updateVitals(frame.telemetry);
    if (frame.telemetry.tick % 4 === 0 || frame.telemetry.tick <= 2) {
      charts.push(frame.telemetry);
    }
  }
}

async function handleHoverCell(pick) {
  if (!pick || state.hoverBusy) return;
  const now = performance.now();
  if (now - state.lastHoverTs < 65) return;
  state.lastHoverTs = now;
  state.hoverBusy = true;
  try {
    const info =
      pick.cellId != null ? await sim.inspectCellId(pick.cellId) : await sim.inspectCell(pick.x, pick.y);
    if (!info) return;
    const lifePart = info.clade !== 'None' ? ` · ${info.clade}` : '';
    const civPart = info.faction ? ` · Faction #${info.faction}` : '';
    el.hoverPill.textContent = `${info.biome} · ${info.tempC}°C · Elev ${info.elevation >= 0 ? '+' : ''}${info.elevation.toFixed(2)}${lifePart}${civPart}`;
    el.hoverPill.hidden = false;
  } finally {
    state.hoverBusy = false;
  }
}

async function handlePickCell(pick, isPaint) {
  audio.unlock();
  if (!pick) return;
  if (!isPaint || state.activeTool === 'inspect') {
    const info =
      pick.cellId != null ? await sim.inspectCellId(pick.cellId) : await sim.inspectCell(pick.x, pick.y);
    if (!info) return;
    const shape = info.sides === 5 ? 'Pentagon' : 'Hexagon';
    el.inspTitle.textContent = `${info.biome} (${info.lat}°, ${info.lon}°)`;
    el.inspGrid.innerHTML = [
      ['Cell', `#${info.cellId} (${shape})`],
      ['Elevation', info.elevation.toFixed(2)],
      ['Temperature', `${info.tempC}°C`],
      ['Moisture', `${Math.round(info.moisture * 100)}%`],
      ['Soil / Fossil', `${Math.round(info.soil * 100)}% / ${info.fossil.toFixed(2)}`],
      ['Dominant Life', info.clade],
      ['Civilization', info.faction ? `Faction #${info.faction} (Tier ${info.techTier})` : 'None'],
      ['Stress / War', `${Math.round(info.stress * 100)}% / ${Math.round(info.war * 100)}%`],
      ['Pollution / Rad', `${Math.round(info.pollution * 100)}% / ${Math.round(info.radiation * 100)}%`],
    ]
      .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`)
      .join('');
    el.inspCard.hidden = false;
    return;
  }

  const toolDef = TOOLS.find((t) => t.id === state.activeTool);
  const cost = toolDef ? toolDef.cost : 0;
  if (Number.isFinite(state.diffCfg.omegaMax) && state.omega < cost) {
    return;
  }
  if (Number.isFinite(state.diffCfg.omegaMax)) {
    state.omega = Math.max(0, state.omega - cost);
  }
  audio.sfx.playTool(state.activeTool);
  const res =
    pick.cellId != null
      ? await sim.applyToolCell(pick.cellId, state.activeTool, state.brushRadius)
      : await sim.applyTool(pick.x, pick.y, state.activeTool, state.brushRadius);
  applyFrame(res);
}

async function initWorld(opts = {}) {
  state.scenario = opts.scenario ?? state.scenario;
  state.grid = opts.grid ?? state.grid;
  state.seed = opts.seed ?? state.seed;
  const scenObj = SCENARIOS.find((s) => s.id === state.scenario) || SCENARIOS[0];
  state.timeScale = scenObj.defaultScale;
  state.omega = Number.isFinite(state.diffCfg.omegaMax) ? state.diffCfg.omegaMax : Infinity;
  state.milestones = [];
  el.milestoneLog.innerHTML = '';
  el.inspCard.hidden = true;
  charts.reset();
  updateScaleButtons();
  syncUrl();

  const res = await sim.initWorld({
    grid: state.grid,
    scenario: state.scenario,
    seed: state.seed,
    overlay: state.overlay,
    difficulty: state.diffCfg,
  });
  applyFrame(res);
}

function updateScaleButtons() {
  document.querySelectorAll('[data-scale]').forEach((b) => {
    b.classList.toggle('active', b.dataset.scale === state.timeScale);
  });
}

function renderToolbelt() {
  el.toolbelt.innerHTML = '';
  const visible = TOOLS.filter(
    (t) => t.id === 'inspect' || state.toolCategory === 'all' || t.group === state.toolCategory,
  );
  visible.forEach((t) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn tool-btn${t.id === state.activeTool ? ' active' : ''}`;
    btn.dataset.tool = t.id;
    btn.dataset.cost = String(t.cost);
    btn.title = t.tip;
    btn.innerHTML = `<span class="tool-ico">${t.icon}</span><span>${t.label}</span>${t.cost > 0 ? `<span class="tool-cost">${t.cost}Ω</span>` : ''}`;
    btn.addEventListener('click', () => setActiveTool(t.id));
    el.toolbelt.appendChild(btn);
  });
  updateToolAffordability();
}

function setActiveTool(toolId) {
  state.activeTool = toolId;
  if (globe3d) globe3d.setTool(toolId);
  map2d.setTool(toolId, state.brushRadius);
  document.querySelectorAll('.tool-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === toolId);
  });
}

async function setOverlay(overlayId) {
  state.overlay = overlayId;
  map2d.setOverlay(overlayId);
  document.querySelectorAll('[data-overlay]').forEach((b) => {
    b.classList.toggle('active', b.dataset.overlay === overlayId);
  });
  renderOverlayLegend();
  syncUrl();
  const frame = await sim.setOverlay(overlayId);
  applyFrame(frame);
}

// Build UI groups
OVERLAYS.forEach((ov) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `btn btn-sm${ov.id === state.overlay ? ' active' : ''}`;
  btn.dataset.overlay = ov.id;
  btn.textContent = ov.label;
  btn.title = `${ov.label} overlay (${ov.key})`;
  btn.addEventListener('click', () => setOverlay(ov.id));
  el.overlayGroup.appendChild(btn);
});

TOOL_GROUPS.forEach((grp) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `btn btn-sm${grp.id === state.toolCategory ? ' active' : ''}`;
  btn.dataset.cat = grp.id;
  btn.textContent = grp.label;
  btn.addEventListener('click', () => {
    state.toolCategory = grp.id;
    document.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('active', b.dataset.cat === grp.id));
    renderToolbelt();
  });
  el.toolCatGroup.appendChild(btn);
});

renderToolbelt();
renderOverlayLegend();
map2d.setOverlay(state.overlay);

// Populate Settings Modal
SCENARIOS.forEach((s) => {
  const opt = document.createElement('option');
  opt.value = s.id;
  opt.textContent = s.name;
  el.selScenario.appendChild(opt);
});
el.selScenario.value = state.scenario;
el.inpSeed.value = String(state.seed);
el.selGrid.value = state.grid;
el.chkLockTheme.checked = Boolean(state.lockTheme);
const updateScenHint = () => {
  const s = SCENARIOS.find((x) => x.id === el.selScenario.value);
  el.scenarioSummary.textContent = s ? s.summary : '';
};
updateScenHint();
el.selScenario.addEventListener('change', updateScenHint);

DIFFICULTY_LEVELS.forEach((lvl) => {
  const opt = document.createElement('option');
  opt.value = lvl.id;
  opt.textContent = lvl.label;
  el.selDifficulty.appendChild(opt);
});

THEME_LIST.forEach((th) => {
  const opt = document.createElement('option');
  opt.value = th.id;
  opt.textContent = th.label;
  el.selTheme.appendChild(opt);
});

// Wire Cognotik site-wide sync (Theme, Audio, Difficulty)
const themeSync = createThemeSync({
  gameId: 'chromatic-earth',
  themes: THEME_LIST,
  onApply: (themeId) => {
    el.selTheme.value = themeId;
  },
});
el.selTheme.addEventListener('change', () => themeSync.select(el.selTheme.value));

const audioSync = createAudioSync({
  onApply: (prefs) => {
    el.chkMute.checked = Boolean(prefs.muted);
    audio.setAudioPrefs(prefs);
  },
});
el.chkMute.addEventListener('change', () => audioSync.set({ muted: el.chkMute.checked }));

const difficultySync = createDifficultySync({
  onApply: (info) => {
    state.difficultyId = info.id;
    state.diffCfg = getDifficultyConfig(info.id);
    el.selDifficulty.value = info.id;
    if (!Number.isFinite(state.diffCfg.omegaMax)) {
      state.omega = Infinity;
    } else {
      state.omega = Math.min(state.omega, state.diffCfg.omegaMax);
    }
    sim.setDifficulty(state.diffCfg);
  },
});
el.selDifficulty.addEventListener('change', () => difficultySync.set(el.selDifficulty.value));

// Camera & UI buttons
el.btnZoomIn.addEventListener('click', () => globe3d?.zoomBy(-0.4));
el.btnZoomOut.addEventListener('click', () => globe3d?.zoomBy(0.4));
el.btnCamReset.addEventListener('click', () => globe3d?.resetCamera());
el.btnView.addEventListener('click', () => setViewMode(state.view === '3d' ? '2d' : '3d'));
el.btnObservatory.addEventListener('click', () => {
  el.obsDrawer.hidden = !el.obsDrawer.hidden;
  el.btnObservatory.classList.toggle('active', !el.obsDrawer.hidden);
  if (!el.obsDrawer.hidden) charts.draw();
});
el.btnCloseObs.addEventListener('click', () => {
  el.obsDrawer.hidden = true;
  el.btnObservatory.classList.remove('active');
});
el.btnCloseInsp.addEventListener('click', () => {
  el.inspCard.hidden = true;
});
el.btnHelp.addEventListener('click', () => {
  el.helpModal.hidden = !el.helpModal.hidden;
});
el.btnCloseHelp.addEventListener('click', () => {
  el.helpModal.hidden = true;
});
el.helpModal.addEventListener('click', (ev) => {
  if (ev.target === el.helpModal) el.helpModal.hidden = true;
});
el.btnSettings.addEventListener('click', () => {
  el.settingsModal.hidden = false;
});
el.btnCloseSettings.addEventListener('click', () => {
  el.settingsModal.hidden = true;
});
el.settingsModal.addEventListener('click', (ev) => {
  if (ev.target === el.settingsModal) el.settingsModal.hidden = true;
});
el.btnApplyWorld.addEventListener('click', () => {
  el.settingsModal.hidden = true;
  initWorld({
    scenario: el.selScenario.value,
    grid: el.selGrid.value,
    seed: Number.parseInt(el.inpSeed.value, 10) || 42,
  });
});
el.btnClassicMode.addEventListener('click', () => {
  el.selScenario.value = 'living-earth';
  updateScenHint();
  el.settingsModal.hidden = true;
  initWorld({ scenario: 'living-earth' });
});
el.chkDayNight.addEventListener('change', () => {
  state.dayNight = el.chkDayNight.checked;
  if (globe3d) globe3d.setDayNight(state.dayNight);
});
el.chkAutoScale.addEventListener('change', () => {
  state.autoScale = el.chkAutoScale.checked;
  sim.setTimeScale(state.timeScale, state.autoScale);
});
el.chkLockTheme.addEventListener('change', () => {
  state.lockTheme = el.chkLockTheme.checked ? 1 : 0;
  syncUrl();
});
el.btnToggleSynth.addEventListener('click', () => {
  audio.unlock();
  const nextHidden = !el.synthDrawer.hidden;
  el.synthDrawer.hidden = nextHidden;
  el.btnToggleSynth.textContent = nextHidden ? 'Show Synth Controls' : 'Hide Synth Controls';
});

el.btnPlay.addEventListener('click', () => {
  state.playing = !state.playing;
  el.btnPlay.textContent = state.playing ? '⏸' : '▶';
  el.simPulse.classList.toggle('paused', !state.playing);
});

function setSpeed(nextSpeed) {
  const sp = SPEED_TIERS.includes(nextSpeed) ? nextSpeed : 1;
  state.speed = sp;
  document.querySelectorAll('[data-speed]').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.speed) === sp);
  });
  syncUrl();
}

async function triggerBurst(ticks = 200) {
  if (state.stepping) return;
  state.stepping = true;
  try {
    if (Number.isFinite(state.diffCfg.omegaMax)) {
      state.omega = Math.min(state.diffCfg.omegaMax, state.omega + state.diffCfg.omegaRegen * 4);
    }
    const res = await sim.step(ticks);
    applyFrame(res);
  } finally {
    state.stepping = false;
  }
}

document.querySelectorAll('[data-speed]').forEach((btn) => {
  btn.addEventListener('click', () => setSpeed(Number(btn.dataset.speed) || 1));
});
setSpeed(state.speed);

el.btnBurst.addEventListener('click', () => triggerBurst(200));

document.querySelectorAll('[data-scale]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.timeScale = btn.dataset.scale;
    updateScaleButtons();
    sim.setTimeScale(state.timeScale, state.autoScale);
  });
});

el.brushRadius.addEventListener('input', () => {
  state.brushRadius = Number(el.brushRadius.value) || 3;
  el.brushVal.textContent = String(state.brushRadius);
  map2d.setTool(state.activeTool, state.brushRadius);
});

// Keyboard shortcuts
window.addEventListener('keydown', (ev) => {
  if (ev.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(ev.target.tagName)) return;
  const k = ev.key.toLowerCase();
  if (k === 'v') setViewMode(state.view === '3d' ? '2d' : '3d');
  else if (k === ' ') {
    ev.preventDefault();
    el.btnPlay.click();
  } else if (ev.key === '[' || ev.key === '-') {
    const idx = Math.max(0, SPEED_TIERS.indexOf(state.speed) - 1);
    setSpeed(SPEED_TIERS[idx]);
  } else if (ev.key === ']' || ev.key === '=') {
    const idx = Math.min(SPEED_TIERS.length - 1, SPEED_TIERS.indexOf(state.speed) + 1);
    setSpeed(SPEED_TIERS[idx]);
  } else if (ev.key === '.') {
    triggerBurst(200);
  } else if (k === 'g') {
    el.btnObservatory.click();
  } else if (k === 's') {
    el.settingsModal.hidden = !el.settingsModal.hidden;
  } else if (ev.key === '?') {
    el.helpModal.hidden = !el.helpModal.hidden;
  } else if (k === 'm') {
    audioSync.toggleMute();
  } else if (ev.key === 'Escape') {
    el.settingsModal.hidden = true;
    el.helpModal.hidden = true;
    el.inspCard.hidden = true;
    setActiveTool('inspect');
  } else if (k >= '1' && k <= '6') {
    const ov = OVERLAYS[Number(k) - 1];
    if (ov) setOverlay(ov.id);
  }
});

window.addEventListener('resize', () => {
  if (globe3d) globe3d.resize();
  map2d.resize();
  if (!el.obsDrawer.hidden) charts.draw();
});

window.addEventListener('pointerdown', () => audio.unlock(), { once: true });

// Simulation & Render Loop
let lastRaf = performance.now();
let simAccum = 0;

function tickLoop(now) {
  const dt = Math.min(0.1, (now - lastRaf) / 1000);
  lastRaf = now;

  if (state.playing && !state.stepping) {
    simAccum += dt;
    // Adaptive cadence: run faster worker batches at high warp multipliers while keeping 60fps UI smooth
    const stepInterval = state.speed >= 64 ? 0.045 : 0.080;
    if (simAccum >= stepInterval) {
      simAccum = 0;
      state.stepping = true;
      // Cap per-message batch size on colossal/mega grids so frame transfers stay crisp
      const gridCap =
        state.grid === 'colossal' ? 48 : state.grid === 'mega' ? 96 : state.grid === 'ultra' ? 160 : 256;
      const batchTicks = Math.min(state.speed, gridCap);
      if (Number.isFinite(state.diffCfg.omegaMax)) {
        const regenScale = Math.min(6, Math.sqrt(batchTicks)) * 0.25;
        state.omega = Math.min(state.diffCfg.omegaMax, state.omega + state.diffCfg.omegaRegen * regenScale);
      }
      sim
        .step(batchTicks)
        .then((res) => applyFrame(res))
        .catch((err) => console.error('Sim step error:', err))
        .finally(() => {
          state.stepping = false;
        });
    }
  }

  if (globe3d) globe3d.render(dt, now / 1000);
  map2d.render(now / 1000);
  requestAnimationFrame(tickLoop);
}

// Deterministic Playwright & E2E verification hook
window.__CHROMATIC_EARTH__ = {
  getState: () => ({
    scenario: state.scenario,
    view: state.view,
    overlay: state.overlay,
    grid: state.grid,
    speed: state.speed,
    timeScale: state.timeScale,
    seed: state.seed,
    difficulty: state.difficultyId,
    playing: state.playing,
    telemetry: state.telemetry,
  }),
  step: async (count = 10) => {
    const res = await sim.step(count);
    applyFrame(res);
    return res.telemetry;
  },
  loadScenario: (scenario, seed = 42) => initWorld({ scenario, seed }),
  setOverlay,
  setView: setViewMode,
  applyTool: async (x, y, tool, radius = 3) => {
    const res = await sim.applyTool(x, y, tool, radius);
    applyFrame(res);
    return res.telemetry;
  },
  inspectCell: (x, y) => sim.inspectCell(x, y),
};

// Boot!
setViewMode(state.view);
initWorld().then(() => {
  requestAnimationFrame(tickLoop);
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
