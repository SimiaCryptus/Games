/**
 * Chromatic Chess — Main Browser PWA Controller
 * Connects WASM EngineClient, dual 2D/3D views, official Cognotik site-wide sync
 * (theme, audio, 11-level difficulty), unified tabbed Game Settings popup
 * (Board & Variant, Timed/Speed Chess Clocks, Configurable Undos, AI/Theme/Audio),
 * Tartlet adaptive synth studio, and Personality Genome tuning.
 */
import { themes as THEMES } from '../themes.js';
import { EngineClient } from './ai/engineClient.js';
import { AudioManager } from './audio/audioManager.js';
import { createAudioSync } from './audio/audioSync.js';
import { createThemeSync } from './color/themeSync.js';
import { getDifficultyConfig } from './difficultyConfig.js';
import { createDifficultySync } from './difficultySync.js';
import { GENOME_SLIDERS, PERSONALITY_PRESETS } from './game/genomes.js';
import { PIECE_CATALOG, VARIANT_PRESETS } from './game/variants.js';
import { registerMultiplayer } from './multiplayer.js';
import { buildPieceSvg } from './render/pieceIcons2d.js';
import { View2D } from './render/view2d.js';
import { View3D } from './render/view3d.js';
import { readUrlSettings, writeUrlSettings } from './urlSettings.js';

const $ = (id) => document.getElementById(id);

const CLOCK_PRESETS = Object.freeze({
  untimed: { enabled: false, wSec: 300, bSec: 300, inc: 0, delay: 0, label: 'Untimed' },
  '1+0': { enabled: true, wSec: 60, bSec: 60, inc: 0, delay: 0, label: 'Bullet 1+0' },
  '2+1': { enabled: true, wSec: 120, bSec: 120, inc: 1, delay: 0, label: 'Bullet 2+1' },
  '3+0': { enabled: true, wSec: 180, bSec: 180, inc: 0, delay: 0, label: 'Blitz 3+0' },
  '3+2': { enabled: true, wSec: 180, bSec: 180, inc: 2, delay: 0, label: 'Blitz 3+2' },
  '5+0': { enabled: true, wSec: 300, bSec: 300, inc: 0, delay: 0, label: 'Blitz 5+0' },
  '5+3': { enabled: true, wSec: 300, bSec: 300, inc: 3, delay: 0, label: 'Blitz 5+3' },
  '10+0': { enabled: true, wSec: 600, bSec: 600, inc: 0, delay: 0, label: 'Rapid 10+0' },
  '15+10': { enabled: true, wSec: 900, bSec: 900, inc: 10, delay: 0, label: 'Rapid 15+10' },
  '30+0': { enabled: true, wSec: 1800, bSec: 1800, inc: 0, delay: 0, label: 'Classical 30+0' },
});

function parseClockParam(str) {
  if (!str) return { ...CLOCK_PRESETS.untimed, preset: 'untimed', startOnFirstMove: true };
  // Format: "<wSec>[:<bSec>][+<inc>][d<delay>]"
  const m = String(str).match(/^(\d+(?:\.\d+)?)(?::(\d+(?:\.\d+)?))?(?:\+(\d+))?(?:d(\d+))?$/);
  if (!m) return { ...CLOCK_PRESETS.untimed, preset: 'untimed', startOnFirstMove: true };
  const wSec = Math.max(15, Number(m[1]));
  const bSec = m[2] ? Math.max(15, Number(m[2])) : wSec;
  const inc = m[3] ? Number(m[3]) : 0;
  const delay = m[4] ? Number(m[4]) : 0;
  const matched = Object.entries(CLOCK_PRESETS).find(
    ([, p]) => p.enabled && p.wSec === wSec && p.bSec === bSec && p.inc === inc && p.delay === delay,
  );
  return {
    enabled: true,
    preset: matched ? matched[0] : 'custom',
    wSec,
    bSec,
    inc,
    delay,
    startOnFirstMove: true,
    label: matched ? matched[1].label : formatClockBadge({ wSec, bSec, inc, delay }),
  };
}

function serializeClockParam(cfg) {
  if (!cfg.enabled) return '';
  let s = cfg.wSec === cfg.bSec ? `${Math.round(cfg.wSec)}` : `${Math.round(cfg.wSec)}:${Math.round(cfg.bSec)}`;
  if (cfg.inc > 0) s += `+${Math.round(cfg.inc)}`;
  if (cfg.delay > 0) s += `d${Math.round(cfg.delay)}`;
  return s;
}

function formatClockBadge({ wSec, bSec, inc, delay }) {
  const fmtMin = (sec) => {
    const m = sec / 60;
    return Number.isInteger(m) ? String(m) : m.toFixed(1);
  };
  const base = wSec === bSec ? fmtMin(wSec) : `${fmtMin(wSec)}/${fmtMin(bSec)}`;
  const dStr = delay > 0 ? ` d${delay}` : '';
  return `Custom ${base}+${inc}${dStr}`;
}

function formatClockTime(ms) {
  const clamped = Math.max(0, ms);
  if (clamped < 20_000) {
    const secs = Math.floor(clamped / 1000);
    const tenths = Math.floor((clamped % 1000) / 100);
    return `${String(secs).padStart(2, '0')}.${tenths}`;
  }
  const totalSec = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

class ChromaticChessApp {
  constructor() {
    this.engine = new EngineClient();
    this.audio = new AudioManager();

    this.themeSync = null;
    this.audioSync = null;
    this.difficultySync = null;

    this.state = null;
    this.selectedSq = null;
    this.hintMove = null;
    this.flipped = false;
    this.showThreatMap = false;
    this.aiThinking = false;
    this._moveEpoch = 0;

    const url = readUrlSettings();
    const parsedClock = parseClockParam(url.clock);

    this.settings = {
      view: url.view,
      variant: url.variant,
      size: url.size,
      seed: url.seed,
      opponent: url.opponent,
      personality: url.personality,
      difficulty: url.difficulty || 'grade-10',
      lockTheme: url.lockTheme,
      customLayout: '',
      undos: url.undos || 'unlimited',
      clock: url.clock || '',
    };

    // Undo tracking
    this.undoLimit = this._parseUndoLimit(this.settings.undos);
    this.undosUsed = 0;

    // Timed / Speed Chess Clock state
    this.clockConfig = parsedClock;
    this.clock = {
      wMs: parsedClock.wSec * 1000,
      bMs: parsedClock.bSec * 1000,
      delayLeftMs: parsedClock.delay * 1000,
      running: false,
      paused: false,
      flagged: null, // 'w' | 'b' | null
      lastTickMs: 0,
      intervalId: null,
    };

    this.currentGenome = null;
    this.activeView = null;
    this.view2d = null;
    this.view3d = null;
    this._aiLoopTimer = null;

    // Online multiplayer state
    this.mp = null;
    this.onlineMode = false;
    this.onlineLocalSide = null; // 'w' | 'b' | null
    this.onlineResult = null; // 'resign_w' | 'resign_b' | 'draw_agreed' | null
  }

  _parseUndoLimit(val) {
    if (!val || val === 'unlimited') return Infinity;
    const n = Number.parseInt(String(val), 10);
    return Number.isFinite(n) && n >= 0 ? n : Infinity;
  }

  readThemeTokens() {
    const cs = getComputedStyle(document.documentElement);
    const get = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
    return {
      canvas: get('--color-canvas', '#14172a'),
      surface1: get('--color-surface-1', '#1e233b'),
      surface2: get('--color-surface-2', '#2b3252'),
      text: get('--color-text', '#eef2ff'),
      textMuted: get('--color-text-muted', '#a6b1d6'),
      border: get('--color-border', '#59679c'),
      brand: get('--color-brand', '#64a8ff'),
      accent: get('--color-accent', '#ffb75c'),
      danger: get('--color-danger', '#ff5d6c'),
      warning: get('--color-warning', '#ffd166'),
      success: get('--color-success', '#4ce0a2'),
      portal: get('--color-portal', '#a78bfa'),
    };
  }

  async init() {
    this.themeSync = createThemeSync({
      gameId: 'chromatic-chess',
      themes: THEMES,
      onApply: (themeId, meta) => {
        const palSel = $('sel-palette');
        if (palSel) {
          const desired = meta?.choice === 'auto' ? 'auto' : themeId;
          if ([...palSel.options].some((o) => o.value === desired)) {
            palSel.value = desired;
          } else if ([...palSel.options].some((o) => o.value === themeId)) {
            palSel.value = themeId;
          }
        }
        this._syncView();
      },
    });

    this.audio.attachPlayer($('tartlet-player'));
    this.audioSync = createAudioSync({
      onApply: (prefs) => {
        this.audio.setAudioPrefs(prefs);
        this._syncAudioControls(prefs);
      },
    });

    this.difficultySync = createDifficultySync({
      onApply: (info) => {
        this.settings.difficulty = info.id;
        const diffSel = $('sel-difficulty');
        if (diffSel && diffSel.value !== info.id) {
          diffSel.value = info.id;
        }
        this._syncUrl();
      },
    });

    this._populateSelectors();
    this._bindControls();
    this._registerServiceWorker();

    const unlockOnce = () => {
      this.audio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    this._mountView(this.settings.view);
    await this.applyPersonality(this.settings.personality, { syncUrl: false });
    await this.startVariant({
      preset: this.settings.variant,
      size: this.settings.size,
      seed: this.settings.seed,
      customLayout: this.settings.customLayout,
    });

    this._exposeTestHook();
    this.mp = registerMultiplayer(this);
  }

  _populateSelectors() {
    this.difficultySync.populateSelect($('sel-difficulty'));

    const palSel = $('sel-palette');
    palSel.innerHTML = '';
    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = 'Auto (System)';
    palSel.appendChild(autoOpt);
    for (const t of THEMES) {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.label || t.id;
      palSel.appendChild(opt);
    }
    const curChoice = this.themeSync.getChoice();
    palSel.value = [...palSel.options].some((o) => o.value === curChoice)
      ? curChoice
      : this.themeSync.getTheme();

    const varSel = $('inp-variant');
    varSel.innerHTML = '';
    for (const v of VARIANT_PRESETS) {
      const opt = document.createElement('option');
      opt.value = v.id;
      opt.textContent = v.label;
      varSel.appendChild(opt);
    }
    varSel.value = this.settings.variant;

    for (const selId of ['sel-personality', 'inp-personality']) {
      const sel = $(selId);
      if (!sel) continue;
      sel.innerHTML = '';
      for (const p of PERSONALITY_PRESETS) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.label;
        sel.appendChild(opt);
      }
      sel.value = this.settings.personality;
    }

    $('sel-opponent').value = this.settings.opponent;
    $('sel-opponent-side').value = this.settings.opponent;
    $('chk-lock-theme').checked = Boolean(this.settings.lockTheme);
    this._syncAudioControls(this.audioSync.get());
    this._syncClockFormFromConfig();
    this._syncUndoFormFromSettings();

    const chips = $('exotic-chip-list');
    const helpGrid = $('help-piece-grid');
    chips.innerHTML = '';
    helpGrid.innerHTML = '';
    for (const info of Object.values(PIECE_CATALOG)) {
      if (info.exotic) {
        const chip = document.createElement('span');
        chip.className = 'exotic-chip';
        chip.innerHTML = `${buildPieceSvg(info.code, 'w', { size: 18 })} <span>${info.code}: ${info.name} (~${info.value})</span>`;
        chip.title = info.summary;
        chips.appendChild(chip);
      }
      const card = document.createElement('div');
      card.className = 'piece-ref-card';
      card.innerHTML = `<div class="piece-ref-head">${buildPieceSvg(info.code, 'w', { size: 26 })}${buildPieceSvg(info.code, 'b', { size: 26 })}<strong>${info.name} (${info.code})</strong> · Val ${info.value}</div><div>${info.summary}</div>`;
      helpGrid.appendChild(card);
    }

    this._renderGenomeSliders();
    this._updateVariantPreviewDesc();
  }

  _syncAudioControls(prefs) {
    if (!prefs) return;
    if ($('chk-sound')) $('chk-sound').checked = !prefs.muted;
    if ($('chk-music')) $('chk-music').checked = !prefs.musicMuted;
    if ($('chk-sfx')) $('chk-sfx').checked = !prefs.sfxMuted;
    const pct = Math.round((prefs.volume ?? 1) * 100);
    if ($('rng-volume')) $('rng-volume').value = String(pct);
    if ($('lbl-volume')) $('lbl-volume').textContent = `${pct}%`;
  }

  _syncClockFormFromConfig() {
    const c = this.clockConfig;
    $('chk-clock-enabled').checked = Boolean(c.enabled);
    $('sel-clock-preset').value = c.enabled ? c.preset || 'custom' : 'untimed';
    $('inp-clock-white').value = String(+(c.wSec / 60).toFixed(2));
    $('inp-clock-black').value = String(+(c.bSec / 60).toFixed(2));
    $('inp-clock-inc').value = String(c.inc);
    $('inp-clock-delay').value = String(c.delay);
    $('chk-clock-first-move').checked = Boolean(c.startOnFirstMove);
  }

  _syncUndoFormFromSettings() {
    const standard = ['unlimited', '0', '1', '3', '5', '10'];
    if (standard.includes(String(this.settings.undos))) {
      $('sel-undo-policy').value = String(this.settings.undos);
      $('wrap-undo-custom').classList.add('hidden');
    } else {
      $('sel-undo-policy').value = 'custom';
      $('inp-undo-custom').value = String(this.undoLimit === Infinity ? 3 : this.undoLimit);
      $('wrap-undo-custom').classList.remove('hidden');
    }
  }

  _renderGenomeSliders() {
    const wrap = $('genome-sliders');
    wrap.innerHTML = '';
    for (const s of GENOME_SLIDERS) {
      const row = document.createElement('label');
      row.className = 'slider-row';
      row.innerHTML = `
        <span class="slider-row-head">
          <span>${s.label}</span>
          <strong id="val-${s.key}">0</strong>
        </span>
        <input id="rng-${s.key}" type="range" min="${s.min}" max="${s.max}" step="${s.step}" />
      `;
      const input = row.querySelector('input');
      input.addEventListener('input', () => {
        if (!this.currentGenome) return;
        this.currentGenome[s.key] = Number(input.value);
        $(`val-${s.key}`).textContent = input.value;
        $('inp-genome-json').value = JSON.stringify(this.currentGenome, null, 2);
      });
      wrap.appendChild(row);
    }
  }

  _syncGenomeModalFields() {
    if (!this.currentGenome) return;
    for (const s of GENOME_SLIDERS) {
      const val = this.currentGenome[s.key] ?? 0;
      const inp = $(`rng-${s.key}`);
      if (inp) inp.value = String(val);
      const lbl = $(`val-${s.key}`);
      if (lbl) lbl.textContent = Number(val).toFixed(s.step < 1 ? 2 : 0);
    }
    $('inp-genome-json').value = JSON.stringify(this.currentGenome, null, 2);
  }

  _updateVariantPreviewDesc() {
    const id = $('inp-variant').value;
    const preset = VARIANT_PRESETS.find((v) => v.id === id) || VARIANT_PRESETS[0];
    $('lbl-variant-desc').textContent = `${preset.description} Back rank: ${preset.layout}`;
    $('inp-width').value = String(preset.width);
    $('inp-height').value = String(preset.height);
  }

  _setOpponentMode(mode) {
    this.settings.opponent = mode;
    if ($('sel-opponent')) $('sel-opponent').value = mode;
    if ($('sel-opponent-side')) $('sel-opponent-side').value = mode;
    this._syncUrl();
    this._maybeTriggerAi();
  }

  _switchSettingsTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const active = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('hidden', panel.id !== tabId);
    });
  }

  _bindControls() {
    // Minimal toolbar
    $('btn-view-toggle').addEventListener('click', () => this.toggleView());
    $('btn-settings').addEventListener('click', () => {
      this._syncAudioControls(this.audioSync.get());
      this._syncClockFormFromConfig();
      this._syncUndoFormFromSettings();
      $('modal-settings').classList.remove('hidden');
    });
    $('btn-flip').addEventListener('click', () => {
      this.flipped = !this.flipped;
      this._syncView();
    });
    $('btn-undo').addEventListener('click', () => this.undoMove());
    $('btn-hint').addEventListener('click', () => this.requestHint());
    $('btn-help').addEventListener('click', () => $('modal-help').classList.remove('hidden'));

    $('btn-new-game').addEventListener('click', () =>
      this.startVariant({
        preset: this.settings.variant,
        size: this.settings.size,
        seed: this.settings.seed,
        customLayout: this.settings.customLayout,
      }),
    );
    $('btn-threat-map').addEventListener('click', () => {
      this.showThreatMap = !this.showThreatMap;
      this._syncView();
    });

    // Settings Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => this._switchSettingsTab(btn.getAttribute('data-tab')));
    });

    // Tab 1: Board & Variant (including Classic Mode quick button inside Settings)
    $('btn-classic-mode').addEventListener('click', async () => {
      $('inp-variant').value = 'classic';
      $('inp-custom-layout').value = '';
      this._updateVariantPreviewDesc();
      $('modal-settings').classList.add('hidden');
      await this.startVariant({
        preset: 'classic',
        size: '',
        width: 8,
        height: 8,
        seed: 42,
        customLayout: '',
      });
    });

    $('inp-variant').addEventListener('change', () => this._updateVariantPreviewDesc());

    $('btn-open-mp')?.addEventListener('click', () => {
      $('modal-settings').classList.add('hidden');
      if (this.mp) {
        this.mp.openLobby();
      } else {
        $('lbl-engine-stats').textContent = 'Online relay available on games.cognotik.com';
      }
    });

    $('btn-mp-copy')?.addEventListener('click', async () => {
      const ok = await this.mp?.copyInviteLink();
      if (ok) $('btn-mp-copy').textContent = 'Copied!';
      setTimeout(() => {
        if ($('btn-mp-copy')) $('btn-mp-copy').textContent = 'Copy Invite';
      }, 1500);
    });
    $('btn-mp-draw')?.addEventListener('click', () => {
      this.mp?.offerDraw(this.state?.history?.length || 0);
    });
    $('btn-mp-draw-accept')?.addEventListener('click', () => this.mp?.respondDraw(true));
    $('btn-mp-draw-decline')?.addEventListener('click', () => this.mp?.respondDraw(false));
    $('btn-mp-resign')?.addEventListener('click', () => this.mp?.resign());
    $('btn-mp-rematch')?.addEventListener('click', () => this.mp?.voteRematch());

    $('btn-apply-variant').addEventListener('click', async () => {
      const preset = $('inp-variant').value;
      const w = Number.parseInt($('inp-width').value, 10) || 8;
      const h = Number.parseInt($('inp-height').value, 10) || 8;
      const seed = Number.parseInt($('inp-seed').value, 10) || 42;
      const customLayout = $('inp-custom-layout').value.trim();
      const presetObj = VARIANT_PRESETS.find((v) => v.id === preset);
      const size =
        presetObj && presetObj.width === w && presetObj.height === h && !customLayout
          ? ''
          : `${w}x${h}`;

      $('modal-settings').classList.add('hidden');
      await this.startVariant({ preset, size, width: w, height: h, seed, customLayout });
    });

    $('sel-opponent').addEventListener('change', (e) => this._setOpponentMode(e.target.value));
    $('sel-opponent-side').addEventListener('change', (e) => this._setOpponentMode(e.target.value));

    // Tab 2: Timed / Speed Chess Clock & Configurable Undos
    $('sel-clock-preset').addEventListener('change', (e) => {
      const key = e.target.value;
      if (key === 'custom') {
        $('chk-clock-enabled').checked = true;
        return;
      }
      const p = CLOCK_PRESETS[key];
      if (!p) return;
      $('chk-clock-enabled').checked = p.enabled;
      $('inp-clock-white').value = String(+(p.wSec / 60).toFixed(2));
      $('inp-clock-black').value = String(+(p.bSec / 60).toFixed(2));
      $('inp-clock-inc').value = String(p.inc);
      $('inp-clock-delay').value = String(p.delay);
    });

    for (const id of ['inp-clock-white', 'inp-clock-black', 'inp-clock-inc', 'inp-clock-delay']) {
      $(id).addEventListener('input', () => {
        $('chk-clock-enabled').checked = true;
        $('sel-clock-preset').value = 'custom';
      });
    }

    $('chk-clock-enabled').addEventListener('change', (e) => {
      if (!e.target.checked) {
        $('sel-clock-preset').value = 'untimed';
      } else if ($('sel-clock-preset').value === 'untimed') {
        $('sel-clock-preset').value = '5+0';
        $('inp-clock-white').value = '5';
        $('inp-clock-black').value = '5';
        $('inp-clock-inc').value = '0';
        $('inp-clock-delay').value = '0';
      }
    });

    $('btn-apply-clock').addEventListener('click', async () => {
      const enabled = $('chk-clock-enabled').checked;
      const presetKey = $('sel-clock-preset').value;
      const wMin = Math.max(0.25, Math.min(180, Number($('inp-clock-white').value) || 5));
      const bMin = Math.max(0.25, Math.min(180, Number($('inp-clock-black').value) || 5));
      const inc = Math.max(0, Math.min(120, Math.round(Number($('inp-clock-inc').value) || 0)));
      const delay = Math.max(0, Math.min(60, Math.round(Number($('inp-clock-delay').value) || 0)));
      const startOnFirstMove = $('chk-clock-first-move').checked;

      const wSec = Math.round(wMin * 60);
      const bSec = Math.round(bMin * 60);
      const presetObj = CLOCK_PRESETS[presetKey];
      this.clockConfig = {
        enabled,
        preset: enabled ? presetKey : 'untimed',
        wSec,
        bSec,
        inc,
        delay,
        startOnFirstMove,
        label: !enabled
          ? 'Untimed'
          : presetObj && presetKey !== 'custom'
            ? presetObj.label
            : formatClockBadge({ wSec, bSec, inc, delay }),
      };
      this.settings.clock = serializeClockParam(this.clockConfig);
      this._syncUrl();
      $('modal-settings').classList.add('hidden');
      await this.startVariant({
        preset: this.settings.variant,
        size: this.settings.size,
        seed: this.settings.seed,
        customLayout: this.settings.customLayout,
      });
    });

    $('btn-clock-pause').addEventListener('click', () => this.toggleClockPause());

    const applyUndoPolicy = (val) => {
      this.settings.undos = val;
      this.undoLimit = this._parseUndoLimit(val);
      this._syncUrl();
      this._updateHud();
    };

    $('sel-undo-policy').addEventListener('change', (e) => {
      const val = e.target.value;
      if (val === 'custom') {
        $('wrap-undo-custom').classList.remove('hidden');
        const customN = Math.max(0, Math.min(99, Number.parseInt($('inp-undo-custom').value, 10) || 0));
        applyUndoPolicy(String(customN));
      } else {
        $('wrap-undo-custom').classList.add('hidden');
        applyUndoPolicy(val);
      }
    });

    $('inp-undo-custom').addEventListener('input', (e) => {
      const customN = Math.max(0, Math.min(99, Number.parseInt(e.target.value, 10) || 0));
      applyUndoPolicy(String(customN));
    });

    // Tab 3: AI, Theme & Audio
    $('sel-difficulty').addEventListener('change', (e) => {
      this.difficultySync.set(e.target.value);
    });

    $('sel-palette').addEventListener('change', (e) => {
      this.themeSync.select(e.target.value);
    });

    $('chk-lock-theme').addEventListener('change', (e) => {
      this.settings.lockTheme = Boolean(e.target.checked);
      this._syncUrl();
    });

    $('sel-personality').addEventListener('change', async (e) => {
      await this.applyPersonality(e.target.value);
      if ($('inp-personality')) $('inp-personality').value = e.target.value;
    });

    $('chk-sound').addEventListener('change', (e) => {
      this.audio.unlock();
      this.audioSync.set({ muted: !e.target.checked });
    });
    $('chk-music').addEventListener('change', (e) => {
      this.audio.unlock();
      this.audioSync.set({ musicMuted: !e.target.checked });
    });
    $('chk-sfx').addEventListener('change', (e) => {
      this.audio.unlock();
      this.audioSync.set({ sfxMuted: !e.target.checked });
    });
    $('rng-volume').addEventListener('input', (e) => {
      const pct = Number(e.target.value);
      $('lbl-volume').textContent = `${pct}%`;
      this.audioSync.set({ volume: pct / 100 });
    });

    $('btn-open-synth').addEventListener('click', async () => {
      $('modal-settings').classList.add('hidden');
      $('synth-drawer').classList.remove('hidden');
      await this.audio.loadSoundtrack();
      this.audio.unlock();
    });

    $('btn-open-genome').addEventListener('click', () => {
      $('modal-settings').classList.add('hidden');
      this._syncGenomeModalFields();
      $('modal-genome').classList.remove('hidden');
    });

    // Modals close buttons & backdrop
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-close');
        if (id) $(id)?.classList.add('hidden');
      });
    });

    document.querySelectorAll('.modal').forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal && modal.id !== 'modal-promo') {
          modal.classList.add('hidden');
        }
      });
    });

    $('inp-personality').addEventListener('change', async (e) => {
      const pid = e.target.value;
      await this.applyPersonality(pid);
      if ($('sel-personality')) $('sel-personality').value = pid;
      this._syncGenomeModalFields();
    });

    $('btn-apply-genome').addEventListener('click', async () => {
      const raw = $('inp-genome-json').value.trim();
      try {
        const parsed = JSON.parse(raw);
        this.currentGenome = await this.engine.setGenome(parsed);
        this.settings.personality = 'custom';
        this._syncUrl();
        $('modal-genome').classList.add('hidden');
      } catch {
        $('lbl-personality-desc').textContent = 'Invalid Genome JSON — please check syntax.';
      }
    });

    $('btn-copy-genome').addEventListener('click', () => {
      navigator.clipboard?.writeText($('inp-genome-json').value).catch(() => {});
    });

    document.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.view3d?.setCameraPreset(btn.getAttribute('data-cam'));
      });
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
        if (e.key === 'Escape') this._closeAllModals();
        return;
      }
      if (e.key === 'Escape') {
        this.selectedSq = null;
        this.hintMove = null;
        this._closeAllModals();
        this._syncView();
      } else if (e.key === 'v' || e.key === 'V') {
        this.toggleView();
      } else if (e.key === 'f' || e.key === 'F') {
        this.flipped = !this.flipped;
        this._syncView();
      } else if (e.key === 'z' || e.key === 'Z') {
        this.undoMove();
      } else if (e.key === 'h' || e.key === 'H') {
        this.requestHint();
      } else if (e.key === 's' || e.key === 'S') {
        $('modal-settings').classList.toggle('hidden');
      } else if (e.key === 'm' || e.key === 'M') {
        this.audio.unlock();
        this.audioSync.toggleMute();
      } else if (e.key === '?') {
        $('modal-help').classList.remove('hidden');
      }
    });
  }

  _closeAllModals() {
    ['modal-settings', 'modal-genome', 'modal-promo', 'modal-help', 'synth-drawer'].forEach(
      (id) => {
        $(id)?.classList.add('hidden');
      },
    );
  }

  // --- Timed / Speed Chess Clock Management ---

  _resetClock() {
    this._stopClockLoop();
    this.clock.wMs = this.clockConfig.wSec * 1000;
    this.clock.bMs = this.clockConfig.bSec * 1000;
    this.clock.delayLeftMs = this.clockConfig.delay * 1000;
    this.clock.flagged = null;
    this.clock.paused = false;
    this.clock.running = this.clockConfig.enabled && !this.clockConfig.startOnFirstMove;

    const card = $('clock-card');
    if (this.clockConfig.enabled) {
      card.classList.remove('hidden');
      $('clock-mode-badge').textContent = this.clockConfig.label;
      $('btn-clock-pause').textContent = 'Pause';
      if (this.clock.running) {
        this._startClockLoop();
      }
    } else {
      card.classList.add('hidden');
    }
    this._renderClockUi();
  }

  _startClockLoop() {
    if (this.clock.intervalId || !this.clockConfig.enabled) return;
    this.clock.running = true;
    this.clock.lastTickMs = performance.now();
    this.clock.intervalId = window.setInterval(() => this._tickClock(), 100);
  }

  _stopClockLoop() {
    if (this.clock.intervalId) {
      clearInterval(this.clock.intervalId);
      this.clock.intervalId = null;
    }
    this.clock.running = false;
  }

  toggleClockPause() {
    if (!this.clockConfig.enabled || this.clock.flagged || this.state?.status !== 'ongoing') return;
    this.clock.paused = !this.clock.paused;
    $('btn-clock-pause').textContent = this.clock.paused ? 'Resume' : 'Pause';
    if (this.clock.paused) {
      this._stopClockLoop();
      this._cancelPendingAi();
    } else {
      this._startClockLoop();
      this._maybeTriggerAi();
    }
    this._renderClockUi();
  }

  _tickClock() {
    if (!this.clockConfig.enabled || this.clock.paused || this.clock.flagged) return;
    if (!this.state || this.state.status !== 'ongoing') {
      this._stopClockLoop();
      return;
    }
    const now = performance.now();
    let dt = now - this.clock.lastTickMs;
    this.clock.lastTickMs = now;
    if (dt <= 0) return;

    // Burn simple move delay first before ticking down the active clock
    if (this.clock.delayLeftMs > 0) {
      const used = Math.min(this.clock.delayLeftMs, dt);
      this.clock.delayLeftMs -= used;
      dt -= used;
    }

    if (dt > 0) {
      if (this.state.turn === 'w') {
        this.clock.wMs = Math.max(0, this.clock.wMs - dt);
        if (this.clock.wMs <= 0) {
          this._onClockFlag('w');
          return;
        }
      } else {
        this.clock.bMs = Math.max(0, this.clock.bMs - dt);
        if (this.clock.bMs <= 0) {
          this._onClockFlag('b');
          return;
        }
      }
    }
    this._renderClockUi();
  }

  _onClockFlag(flaggedSide) {
    this.clock.flagged = flaggedSide;
    this._stopClockLoop();
    this._cancelPendingAi();
    this.audio.sfx.playVictory();
    this._renderClockUi();
    this._updateHud();
  }

  _renderClockUi() {
    if (!this.clockConfig.enabled) return;
    $('clock-val-w').textContent = formatClockTime(this.clock.wMs);
    $('clock-val-b').textContent = formatClockTime(this.clock.bMs);

    const turn = this.state?.turn || 'w';
    const live = this.state?.status === 'ongoing' && !this.clock.flagged && !this.clock.paused;
    $('clock-row-w').classList.toggle('active', live && turn === 'w');
    $('clock-row-b').classList.toggle('active', live && turn === 'b');
    $('clock-row-w').classList.toggle('low-time', this.clock.wMs <= 15_000);
    $('clock-row-b').classList.toggle('low-time', this.clock.bMs <= 15_000);
  }

  // --- Core Game Flow ---

  _cancelPendingAi() {
    this._moveEpoch++;
    if (this._aiLoopTimer) {
      clearTimeout(this._aiLoopTimer);
      this._aiLoopTimer = null;
    }
    this.aiThinking = false;
  }

  _isGameActive() {
    return Boolean(
      this.state &&
        this.state.status === 'ongoing' &&
        !this.clock.flagged &&
        !this.clock.paused &&
        !this.onlineResult,
    );
  }

  _mountView(mode) {
    if (this.activeView) {
      this.activeView.unmount();
    }
    const container = $('stage-container');
    const callbacks = {
      onSquareClick: (sq) => this._handleSquareClick(sq),
      onMoveAttempt: (from, to) => this._attemptMove(from, to),
      onHoverPiece: (piece) => this._handleHoverPiece(piece),
    };

    if (mode === '3d') {
      this.view3d = this.view3d || new View3D(container, callbacks);
      this.activeView = this.view3d;
      $('btn-view-toggle').textContent = '3D View';
      $('cam-bar').classList.remove('hidden');
    } else {
      this.view2d = this.view2d || new View2D(container, callbacks);
      this.activeView = this.view2d;
      $('btn-view-toggle').textContent = '2D View';
      $('cam-bar').classList.add('hidden');
    }
    this.settings.view = mode;
    this.activeView.mount();
    this._syncView();
    this._syncUrl();
  }

  toggleView() {
    this._mountView(this.settings.view === '2d' ? '3d' : '2d');
  }

  async startVariant({
    preset = 'classic',
    size = '',
    width = 0,
    height = 0,
    seed = 42,
    customLayout = '',
  } = {}) {
    this._cancelPendingAi();
    let w = width;
    let h = height;
    if ((!w || !h) && size && size.includes('x')) {
      const [sw, sh] = size.split('x').map((n) => Number.parseInt(n, 10));
      if (sw >= 5 && sh >= 5) {
        w = sw;
        h = sh;
      }
    }

    this.settings.variant = preset;
    this.settings.size = size;
    this.settings.seed = seed;
    this.settings.customLayout = customLayout;
    this.selectedSq = null;
    this.hintMove = null;
    this.undosUsed = 0;
    this.onlineResult = null;

    this.state = await this.engine.initVariant({ preset, width: w, height: h, seed, customLayout });
    const meta = VARIANT_PRESETS.find((v) => v.id === preset);
    $('lbl-variant').textContent =
      meta && !customLayout && (!w || (w === meta.width && h === meta.height))
        ? meta.label
        : `${preset} (${this.state.width}×${this.state.height})`;

    const isClassic =
      this.state.variant === 'classic' && this.state.width === 8 && this.state.height === 8;
    $('btn-classic-mode')?.setAttribute('aria-pressed', String(isClassic));

    this._resetClock();
    this._syncUrl();
    this._updateHud();
    this._syncView();
    this._maybeTriggerAi();
  }

  async applyPersonality(id, { syncUrl = true } = {}) {
    this.settings.personality = id;
    this.currentGenome = await this.engine.setGenome(id);
    const meta = PERSONALITY_PRESETS.find((p) => p.id === id);
    if ($('lbl-personality-desc')) {
      $('lbl-personality-desc').textContent = meta ? meta.tagline : '';
    }
    if (syncUrl) this._syncUrl();
  }

  _handleHoverPiece(piece) {
    const tip = $('piece-tooltip');
    if (!piece) {
      tip.classList.add('hidden');
      return;
    }
    const info = PIECE_CATALOG[piece.k];
    if (!info || !info.exotic) {
      tip.classList.add('hidden');
      return;
    }
    tip.innerHTML = `${buildPieceSvg(piece.k, piece.c, { size: 22 })} <span><strong>${info.name} (${info.code}):</strong> ${info.summary}</span>`;
    tip.classList.remove('hidden');
  }

  _handleSquareClick(sq) {
    if (!this._isGameActive() || this.aiThinking) return;
    if (this.onlineMode) {
      if (!this.onlineLocalSide || this.state.turn !== this.onlineLocalSide) return;
    } else {
      if (this.settings.opponent === 'ai' && this.state.turn === 'b') return;
      if (this.settings.opponent === 'ai-vs-ai') return;
    }

    if (this.selectedSq !== null) {
      if (this.selectedSq === sq) {
        this.selectedSq = null;
        this._syncView();
        return;
      }
      const candidates = this.state.legalMoves.filter(
        (m) => m.from === this.selectedSq && m.to === sq,
      );
      if (candidates.length > 0) {
        this._executeCandidates(candidates);
        return;
      }
    }

    const piece = this.state.pieces.find((p) => p.sq === sq);
    if (piece && piece.c === this.state.turn) {
      this.selectedSq = sq;
      this._syncView();
    } else {
      this.selectedSq = null;
      this._syncView();
    }
  }

  _attemptMove(from, to) {
    if (!this._isGameActive() || this.aiThinking) return;
    if (this.onlineMode) {
      if (!this.onlineLocalSide || this.state.turn !== this.onlineLocalSide) return;
    } else {
      if (this.settings.opponent === 'ai' && this.state.turn === 'b') return;
      if (this.settings.opponent === 'ai-vs-ai') return;
    }
    const candidates = this.state.legalMoves.filter((m) => m.from === from && m.to === to);
    if (candidates.length > 0) {
      this._executeCandidates(candidates);
    }
  }

  _executeCandidates(candidates) {
    if (candidates.length === 1) {
      this._commitMove(candidates[0].uci, candidates[0].kind);
      return;
    }
    const modal = $('modal-promo');
    const grid = $('promo-options');
    grid.innerHTML = '';
    const pieceColor = this.state?.turn || 'w';
    for (const c of candidates) {
      const info = PIECE_CATALOG[c.promo] || PIECE_CATALOG.Q;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hud-btn promo-choice-btn';
      btn.innerHTML = `${buildPieceSvg(c.promo, pieceColor, { size: 26 })} <span>${info.name}</span>`;
      btn.addEventListener('click', () => {
        modal.classList.add('hidden');
        this._commitMove(c.uci, 'promo');
      });
      grid.appendChild(btn);
    }
    modal.classList.remove('hidden');
  }

  async _commitMove(uci, kind = 'quiet', { remote = false } = {}) {
    const moverSide = this.state?.turn;
    const prevPly = this.state?.history?.length || 0;
    this.selectedSq = null;
    this.hintMove = null;
    const next = await this.engine.makeMove(uci);
    if (next && !next.error) {
      this.state = next;

      if (this.onlineMode && !remote && this.mp) {
        this.mp.sendMove(uci, prevPly, this.state.fen);
      }

      // Apply Fischer increment to the player who just completed their move & reset delay
      if (this.clockConfig.enabled && !this.clock.flagged) {
        if (this.clockConfig.inc > 0 && moverSide) {
          if (moverSide === 'w') this.clock.wMs += this.clockConfig.inc * 1000;
          else this.clock.bMs += this.clockConfig.inc * 1000;
        }
        this.clock.delayLeftMs = this.clockConfig.delay * 1000;
        if (this.state.status === 'ongoing') {
          if (!this.clock.running && !this.clock.paused) {
            this._startClockLoop();
          } else {
            this.clock.lastTickMs = performance.now();
          }
        } else {
          this._stopClockLoop();
        }
        this._renderClockUi();
      }

      this._playMoveAudio(kind);
      this._updateHud();
      this._syncView();
      this._maybeTriggerAi();
    }
  }

  _playMoveAudio(kind) {
    if (!this.state) return;
    if (this.state.status.startsWith('checkmate')) {
      this.audio.sfx.playVictory();
    } else if (this.state.inCheck) {
      this.audio.sfx.playCheck();
    } else if (kind === 'rifle') {
      this.audio.sfx.playRifle();
    } else if (kind === 'castle') {
      this.audio.sfx.playCastle();
    } else if (kind === 'capture' || kind === 'ep') {
      this.audio.sfx.playCapture();
    } else {
      this.audio.sfx.playMove();
    }

    const pieceCount = this.state.pieces.length;
    const isEndgame = pieceCount <= Math.max(10, this.state.width + 2);
    this.audio.updateMood({
      energy: this.state.inCheck ? 0.85 : 0.45,
      tension: this.state.inCheck ? 0.82 : Math.min(0.85, Math.abs(this.state.evalCp) / 700 + 0.2),
      space: isEndgame ? 0.62 : 0.34,
      cutoff: this.state.inCheck ? 2600 : 1400,
    });
  }

  async undoMove() {
    if (this.onlineMode) return;
    if (!this.state || this.state.history.length === 0) return;
    if (this.undosUsed >= this.undoLimit) return;

    this._cancelPendingAi();
    this.undosUsed++;
    this.selectedSq = null;
    this.hintMove = null;
    this.clock.flagged = null;

    const wasWhiteTurn = this.state.turn === 'w';
    this.state = await this.engine.undo();

    if (this.settings.opponent === 'ai' && wasWhiteTurn && this.state.history.length > 0) {
      this.state = await this.engine.undo();
    }

    if (this.clockConfig.enabled && this.state.history.length === 0 && this.clockConfig.startOnFirstMove) {
      this._stopClockLoop();
    }
    this._renderClockUi();
    $('lbl-engine-stats').textContent = 'Undone';
    this._updateHud();
    this._syncView();
  }

  async requestHint() {
    if (!this._isGameActive() || this.aiThinking) return;
    $('lbl-engine-stats').textContent = 'Analyzing...';
    const epoch = this._moveEpoch;
    const res = await this.engine.searchBest({
      maxDepth: 4,
      maxNodes: 12000,
      jitterCp: 0,
      blunderChance: 0,
    });
    if (epoch !== this._moveEpoch) return;
    if (res?.uci) {
      const m = this.state.legalMoves.find((lm) => lm.uci === res.uci);
      if (m) {
        this.hintMove = { from: m.from, to: m.to };
        $('lbl-engine-stats').textContent = `Hint: ${res.san} (d${res.depth})`;
        this._syncView();
      }
    }
  }

  _maybeTriggerAi() {
    if (this.onlineMode || !this._isGameActive()) return;
    const shouldAiMove =
      this.settings.opponent === 'ai-vs-ai' ||
      (this.settings.opponent === 'ai' && this.state.turn === 'b');
    if (!shouldAiMove || this.aiThinking) return;

    const epoch = this._moveEpoch;
    this._aiLoopTimer = window.setTimeout(async () => {
      this._aiLoopTimer = null;
      if (epoch !== this._moveEpoch || !this._isGameActive()) return;
      this.aiThinking = true;
      $('lbl-status').textContent = 'AI thinking...';

      const diff = getDifficultyConfig(this.settings.difficulty);
      let maxNodes = diff.maxNodes;
      let maxDepth = diff.maxDepth;

      // Speed chess time-trouble scaling so the AI plays faster when low on clock
      if (this.clockConfig.enabled) {
        const aiMs = this.state.turn === 'w' ? this.clock.wMs : this.clock.bMs;
        if (aiMs < 15_000) {
          maxNodes = Math.min(maxNodes, 2500);
          maxDepth = Math.min(maxDepth, 3);
        } else if (aiMs < 45_000) {
          maxNodes = Math.min(maxNodes, 12000);
          maxDepth = Math.min(maxDepth, 4);
        }
      }

      const t0 = performance.now();
      const res = await this.engine.searchBest({
        maxDepth,
        maxNodes,
        jitterCp: diff.jitterCp,
        blunderChance: diff.blunderChance,
        seed: Date.now() & 0xfffffff,
      });
      const elapsed = Math.round(performance.now() - t0);

      if (epoch !== this._moveEpoch || this.clock.flagged) return;
      this.aiThinking = false;

      if (res?.uci) {
        $('lbl-engine-stats').textContent = `d${res.depth} · ${res.nodes}n · ${elapsed}ms`;
        const lm = this.state.legalMoves.find((m) => m.uci === res.uci);
        await this._commitMove(res.uci, lm?.kind || 'quiet');
      } else {
        this._updateHud();
      }
    }, 120);
  }

  _updateHud() {
    if (!this.state) return;
    const st = this.state;

    if (this.onlineResult) {
      const map = {
        resign_w: 'White Resigned — Black Wins!',
        resign_b: 'Black Resigned — White Wins!',
        draw_agreed: 'Draw Agreed',
      };
      $('lbl-status').textContent = map[this.onlineResult] || this.onlineResult;
    } else if (this.clock.flagged) {
      $('lbl-status').textContent =
        this.clock.flagged === 'w' ? 'Time Out — Black Wins!' : 'Time Out — White Wins!';
    } else {
      const statusMap = {
        ongoing: `${st.turn === 'w' ? 'White' : 'Black'} to move${st.inCheck ? ' · CHECK!' : ''}`,
        checkmate_white: 'Checkmate — White Wins!',
        checkmate_black: 'Checkmate — Black Wins!',
        stalemate: 'Draw — Stalemate',
        draw_fifty: 'Draw — 50-Move Rule',
        draw_repetition: 'Draw — Repetition',
        draw_insufficient: 'Draw — Insufficient Material',
      };
      $('lbl-status').textContent = statusMap[st.status] || st.status;
    }

    // Undo button label & availability based on configurable undo limit
    const undoBtn = $('btn-undo');
    if (this.onlineMode) {
      undoBtn.textContent = 'Undo';
      undoBtn.disabled = true;
    } else if (this.undoLimit === Infinity) {
      undoBtn.textContent = 'Undo';
      undoBtn.disabled = st.history.length === 0;
    } else {
      const left = Math.max(0, this.undoLimit - this.undosUsed);
      undoBtn.textContent = this.undoLimit === 0 ? 'Undo (Off)' : `Undo (${left})`;
      undoBtn.disabled = st.history.length === 0 || left <= 0;
    }

    const score = (st.evalCp / 100).toFixed(2);
    $('lbl-eval').textContent = `${st.evalCp >= 0 ? '+' : ''}${score}`;
    const winPct = 100 / (1 + Math.exp(-st.evalCp / 260));
    $('eval-bar-white').style.height = `${Math.max(4, Math.min(96, winPct))}%`;

    const list = $('move-list');
    list.innerHTML = '';
    for (let i = 0; i < st.history.length; i += 2) {
      const li = document.createElement('li');
      const wSan = st.history[i] || '';
      const bSan = st.history[i + 1] || '';
      li.innerHTML = `<strong>${wSan}</strong><span>${bSan}</span>`;
      list.appendChild(li);
    }
    list.scrollTop = list.scrollHeight;
  }

  _syncView() {
    if (!this.activeView || !this.state) return;
    this.activeView.setState(this.state, {
      selectedSq: this.selectedSq,
      flipped: this.flipped,
      hintMove: this.hintMove,
      tokens: this.readThemeTokens(),
      showThreatMap: this.showThreatMap,
    });
  }

  _syncUrl() {
    writeUrlSettings(this.settings);
  }

  _registerServiceWorker() {
    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  // --- Online Multiplayer Adapter Hooks ---

  getOnlineRoomSettings() {
    return {
      variant: this.settings.variant,
      size: this.settings.size,
      seed: this.settings.seed,
      customLayout: this.settings.customLayout,
      clock: this.settings.clock,
      hostSide: 'w',
    };
  }

  async startOnlineRound({ variant, size, seed, customLayout, clock, localSide, assignedSide }) {
    this.onlineMode = true;
    this.onlineLocalSide = localSide;
    this.onlineResult = null;
    this.clockConfig = parseClockParam(clock || '');
    this.settings.clock = clock || '';
    this.flipped = assignedSide === 'b';
    await this.startVariant({ preset: variant || 'classic', size: size || '', seed: seed ?? 42, customLayout: customLayout || '' });
  }

  setOnlineLocalSide(side) {
    this.onlineLocalSide = side;
    this.flipped = side === 'b';
    this._syncView();
    this._updateHud();
  }

  async applyRemoteMove(uci) {
    if (!this.state || !uci) return false;
    const lm = this.state.legalMoves.find((m) => m.uci === uci);
    if (!lm) return false;
    await this._commitMove(uci, lm.kind, { remote: true });
    return true;
  }

  applyOnlineResult(resultCode) {
    this.onlineResult = resultCode;
    this._stopClockLoop();
    this.audio.sfx.playVictory();
    this._updateHud();
  }

  exitOnlineMode() {
    this.onlineMode = false;
    this.onlineLocalSide = null;
    this.onlineResult = null;
    this._updateHud();
  }

  onMultiplayerUpdate(ctx) {
    const card = $('mp-card');
    if (!card) return;
    if (!ctx) {
      card.classList.add('hidden');
      return;
    }
    card.classList.remove('hidden');
    $('mp-room-label').textContent = `Room ${ctx.roomId || ''}`;

    const sideLabel = ctx.assignedSide === 'w' ? 'White' : ctx.assignedSide === 'b' ? 'Black' : 'Spectator';
    if (ctx.waitingForOpponent) {
      $('mp-status-line').textContent = `You are ${sideLabel} — waiting for opponent…`;
    } else if (ctx.opponentOffline) {
      $('mp-status-line').textContent = `${ctx.opponentName || 'Opponent'} disconnected…`;
    } else {
      $('mp-status-line').textContent = `You (${sideLabel}) vs ${ctx.opponentName || 'Opponent'}`;
    }

    const gameEnded = Boolean(this.onlineResult || this.clock.flagged || (this.state && this.state.status !== 'ongoing'));
    $('mp-draw-prompt').classList.toggle('hidden', ctx.pendingDrawPly === null || gameEnded);
    $('btn-mp-draw').classList.toggle('hidden', gameEnded || ctx.waitingForOpponent || ctx.pendingDrawPly !== null);
    $('btn-mp-draw').disabled = Boolean(ctx.drawOfferedByMe);
    $('btn-mp-draw').textContent = ctx.drawOfferedByMe ? 'Draw Sent' : 'Offer Draw';
    $('btn-mp-resign').classList.toggle('hidden', gameEnded || ctx.waitingForOpponent);
    $('btn-mp-rematch').classList.toggle('hidden', !gameEnded);
    $('btn-mp-rematch').textContent = ctx.rematchVotedByMe
      ? `Rematch (${ctx.rematchCount}/2)`
      : 'Rematch';
  }

  _exposeTestHook() {
    window.__CHROMATIC_CHESS__ = {
      getState: () => this.state,
      getSettings: () => ({ ...this.settings }),
      getClock: () => ({ config: { ...this.clockConfig }, ...this.clock }),
      toggleView: () => this.toggleView(),
      setView: (v) => this._mountView(v),
      startVariant: (opts) => this.startVariant(opts),
      makeMove: (uci) => this._commitMove(uci),
      undoMove: () => this.undoMove(),
      applyPersonality: (id) => this.applyPersonality(id),
    };
  }
}

const app = new ChromaticChessApp();
app.init().catch((err) => {
  console.error('Chromatic Chess failed to boot:', err);
  const lbl = $('lbl-status');
  if (lbl) lbl.textContent = `Boot Error: ${err.message}`;
});
