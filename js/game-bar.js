/* ============================================================
   js/game-bar.js
   Unified Cognotik Games navigation bar, game switcher drawer,
   and PWA shell (<cognotik-game-bar>).

   Self-contained, zero-dependency, Shadow DOM encapsulated, and
   compatible with strict CSP (default-src 'self').
   ============================================================ */

(() => {
  'use strict';

  // Skip inside iframes (e.g., demo embeds) or when explicitly disabled.
  if (window.self !== window.top) return;
  if (document.documentElement.hasAttribute('data-no-game-bar')) return;
  if (window.__COGNOTIK_GAME_BAR_INIT__) return;
  window.__COGNOTIK_GAME_BAR_INIT__ = true;

  const THEME_KEY = 'cognotik:theme';
  const AUDIO_KEY = 'cognotik:audio';
  const DIFFICULTY_KEY = 'cognotik:difficulty';
  const RECENT_KEY = 'cognotik:recent-games';
  const INSTALL_DISMISS_KEY = 'pwa:install-dismissed';

  const DEFAULT_AUDIO = { muted: false, musicMuted: false, sfxMuted: false, volume: 1 };
  const DEFAULT_DIFFICULTY = 'grade-10';

  const FALLBACK_DIFFICULTIES = [
    {
      id: 'grade-3',
      label: 'Grade 3',
      shortLabel: 'G3',
      rank: 3,
      index: 0,
      grade: 3,
      tier: 'grade',
      norm: 0.0,
      ageRange: '8–9',
      description: 'Elementary foundations',
    },
    {
      id: 'grade-4',
      label: 'Grade 4',
      shortLabel: 'G4',
      rank: 4,
      index: 1,
      grade: 4,
      tier: 'grade',
      norm: 0.1,
      ageRange: '9–10',
      description: 'Upper elementary',
    },
    {
      id: 'grade-5',
      label: 'Grade 5',
      shortLabel: 'G5',
      rank: 5,
      index: 2,
      grade: 5,
      tier: 'grade',
      norm: 0.2,
      ageRange: '10–11',
      description: 'Late elementary',
    },
    {
      id: 'grade-6',
      label: 'Grade 6',
      shortLabel: 'G6',
      rank: 6,
      index: 3,
      grade: 6,
      tier: 'grade',
      norm: 0.3,
      ageRange: '11–12',
      description: 'Early middle school',
    },
    {
      id: 'grade-7',
      label: 'Grade 7',
      shortLabel: 'G7',
      rank: 7,
      index: 4,
      grade: 7,
      tier: 'grade',
      norm: 0.4,
      ageRange: '12–13',
      description: 'Middle school',
    },
    {
      id: 'grade-8',
      label: 'Grade 8',
      shortLabel: 'G8',
      rank: 8,
      index: 5,
      grade: 8,
      tier: 'grade',
      norm: 0.5,
      ageRange: '13–14',
      description: 'Pre-high school',
    },
    {
      id: 'grade-9',
      label: 'Grade 9',
      shortLabel: 'G9',
      rank: 9,
      index: 6,
      grade: 9,
      tier: 'grade',
      norm: 0.6,
      ageRange: '14–15',
      description: 'Early high school',
    },
    {
      id: 'grade-10',
      label: 'Grade 10 (Normal)',
      shortLabel: 'Normal',
      rank: 10,
      index: 7,
      grade: 10,
      tier: 'grade',
      norm: 0.7,
      ageRange: '15–16',
      description: 'Standard difficulty',
    },
    {
      id: 'hard',
      label: 'Hard',
      shortLabel: 'Hard',
      rank: 11,
      index: 8,
      grade: null,
      tier: 'challenge',
      norm: 0.8,
      ageRange: null,
      description: 'Above-grade challenge',
    },
    {
      id: 'very-hard',
      label: 'Very Hard',
      shortLabel: 'V. Hard',
      rank: 12,
      index: 9,
      grade: null,
      tier: 'challenge',
      norm: 0.9,
      ageRange: null,
      description: 'Expert challenge',
    },
    {
      id: 'insane',
      label: 'Insane',
      shortLabel: 'Insane',
      rank: 13,
      index: 10,
      grade: null,
      tier: 'challenge',
      norm: 1.0,
      ageRange: null,
      description: 'Maximum intensity',
    },
  ];

  function getDifficultyLevels() {
    const api = window.CognotikSettings;
    return api && api.difficulty && Array.isArray(api.difficulty.LEVELS)
      ? api.difficulty.LEVELS
      : FALLBACK_DIFFICULTIES;
  }

  function describeDifficulty(raw) {
    const api = window.CognotikSettings;
    if (api && api.difficulty && typeof api.difficulty.describe === 'function') {
      return api.difficulty.describe(raw);
    }
    const levels = getDifficultyLevels();
    const key = String(raw || '')
      .trim()
      .toLowerCase();
    const hit = levels.find((l) => l.id === key);
    return hit ? { ...hit } : { ...levels.find((l) => l.id === DEFAULT_DIFFICULTY) };
  }

  function readDifficulty() {
    const api = window.CognotikSettings;
    if (api && api.difficulty && typeof api.difficulty.get === 'function') {
      return api.difficulty.get();
    }
    try {
      const raw = localStorage.getItem(DIFFICULTY_KEY);
      if (!raw) return DEFAULT_DIFFICULTY;
      if (raw.trim().startsWith('{')) {
        const parsed = JSON.parse(raw);
        return describeDifficulty(parsed && (parsed.id || parsed.level)).id;
      }
      return describeDifficulty(raw).id;
    } catch {
      return DEFAULT_DIFFICULTY;
    }
  }

  function writeDifficulty(levelId, source = 'bar') {
    const api = window.CognotikSettings;
    if (api && api.difficulty && typeof api.difficulty.set === 'function') {
      return api.difficulty.set(levelId, source);
    }
    const info = describeDifficulty(levelId);
    try {
      localStorage.setItem(DIFFICULTY_KEY, info.id);
    } catch {
      /* storage unavailable */
    }
    document.documentElement.dataset.cognotikDifficulty = info.id;
    document.dispatchEvent(
      new CustomEvent('cognotik:difficultychange', {
        detail: { ...info, source },
      })
    );
    document.dispatchEvent(
      new CustomEvent('cognotik:settingschange', {
        detail: { section: 'difficulty', value: info, source },
      })
    );
    return info;
  }

  function readAudioPrefs() {
    const api = window.CognotikSettings;
    if (api && api.audio && typeof api.audio.get === 'function') {
      return api.audio.get();
    }
    try {
      const raw = localStorage.getItem(AUDIO_KEY);
      if (!raw) return { ...DEFAULT_AUDIO };
      const parsed = JSON.parse(raw);
      return {
        muted: Boolean(parsed && parsed.muted),
        musicMuted: Boolean(parsed && parsed.musicMuted),
        sfxMuted: Boolean(parsed && parsed.sfxMuted),
        volume:
          parsed && Number.isFinite(Number(parsed.volume))
            ? Math.min(1, Math.max(0, Number(parsed.volume)))
            : 1,
      };
    } catch {
      return { ...DEFAULT_AUDIO };
    }
  }

  function writeAudioPrefs(next, source = 'bar') {
    const api = window.CognotikSettings;
    if (api && api.audio && typeof api.audio.set === 'function') {
      return api.audio.set(next, source);
    }
    const merged = { ...readAudioPrefs(), ...(next || {}) };
    try {
      localStorage.setItem(AUDIO_KEY, JSON.stringify(merged));
    } catch {
      /* storage unavailable */
    }
    document.documentElement.dataset.cognotikMuted = merged.muted ? '1' : '0';
    document.dispatchEvent(
      new CustomEvent('cognotik:audiochange', {
        detail: { ...merged, source },
      })
    );
    document.dispatchEvent(
      new CustomEvent('cognotik:settingschange', {
        detail: { section: 'audio', value: merged, source },
      })
    );
    return merged;
  }

  const FALLBACK_THEMES = [
    { id: 'mainMenu', label: 'Main Menu', scheme: 'dark', tier: 'core' },
    { id: 'newGame', label: 'New Game', scheme: 'light', tier: 'core' },
    { id: 'hardcoreMode', label: 'Hardcore Mode', scheme: 'dark', tier: 'core' },
    { id: 'synthwave', label: 'Synthwave', scheme: 'dark', tier: 'core' },
    { id: 'hydroZone', label: 'Hydro Zone', scheme: 'dark', tier: 'core' },
    { id: 'jungleBiome', label: 'Jungle Biome', scheme: 'dark', tier: 'core' },
    { id: 'questLog', label: 'Quest Log', scheme: 'light', tier: 'core' },
    { id: 'powerUp', label: 'Power Up', scheme: 'light', tier: 'core' },
    { id: 'saveRoom', label: 'Save Room', scheme: 'dark', tier: 'extended' },
    { id: 'voidRunner', label: 'Void Runner', scheme: 'dark', tier: 'extended' },
    { id: 'finalBoss', label: 'Final Boss', scheme: 'dark', tier: 'extended' },
    { id: 'lavaLevel', label: 'Lava Level', scheme: 'dark', tier: 'extended' },
    { id: 'rainbowRoad', label: 'Rainbow Road', scheme: 'light', tier: 'extended' },
  ];

  const LIGHT_HINT_IDS = new Set([
    'newGame',
    'questLog',
    'powerUp',
    'rainbowRoad',
    'light',
    'paper',
    'ivory',
    'classic',
    'terracotta',
    'ochrePaper',
    'matcha',
    'solarpunk',
    'sakura',
  ]);

  const darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getThemes() {
    const reg = window.CognotikThemeRegistry;
    return reg && Array.isArray(reg.THEMES) ? reg.THEMES : FALLBACK_THEMES;
  }

  function getValidThemeSet() {
    return new Set(getThemes().map((t) => t.id));
  }

  function readThemeChoice() {
    const reg = window.CognotikThemeRegistry;
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (reg && reg.normalizeChoice) return reg.normalizeChoice(saved);
      return saved === 'auto' || getValidThemeSet().has(saved) ? saved : 'auto';
    } catch {
      return 'auto';
    }
  }

  function resolveTheme(choice = readThemeChoice()) {
    const reg = window.CognotikThemeRegistry;
    const dark = darkQuery ? darkQuery.matches : true;
    if (reg && reg.resolveChoice) return reg.resolveChoice(choice, dark);
    if (choice === 'auto') return dark ? 'mainMenu' : 'newGame';
    return getValidThemeSet().has(choice) ? choice : 'mainMenu';
  }

  function getSchemeForId(themeId) {
    const reg = window.CognotikThemeRegistry;
    if (reg && reg.getScheme) return reg.getScheme(themeId);
    const hit = getThemes().find((t) => t.id === themeId);
    if (hit) return hit.scheme;
    return LIGHT_HINT_IDS.has(themeId) ? 'light' : 'dark';
  }

  function decorateExternalHref(href) {
    const settings = window.CognotikSettings;
    if (settings && typeof settings.decorateExternalHref === 'function') {
      return settings.decorateExternalHref(href);
    }
    const reg = window.CognotikThemeRegistry;
    const active = resolveTheme();
    const muted = readAudioPrefs().muted;
    const diff = readDifficulty();
    let out = reg && reg.decorateExternalHref ? reg.decorateExternalHref(href, active) : href;
    try {
      const url = new URL(out, window.location.href);
      if (url.origin === window.location.origin) return out;
      if (!/(^|\.)cognotik\.com$/i.test(url.hostname)) return out;
      url.searchParams.set('theme', active);
      if (muted) url.searchParams.set('mute', '1');
      else url.searchParams.delete('mute');
      if (diff && diff !== DEFAULT_DIFFICULTY) url.searchParams.set('difficulty', diff);
      else url.searchParams.delete('difficulty');
      return url.toString();
    } catch {
      return out;
    }
  }

  function detectHostTheme() {
    const html = document.documentElement;
    const style = getComputedStyle(html);
    const hasHostTokens = Boolean(style.getPropertyValue('--color-canvas').trim());
    if (!hasHostTokens) return { themed: false, scheme: getSchemeForId(resolveTheme()) };

    const explicitScheme = html.dataset.themeScheme;
    if (explicitScheme === 'light' || explicitScheme === 'dark') {
      return { themed: true, scheme: explicitScheme };
    }
    const cs = (style.colorScheme || '').toLowerCase();
    if (cs.includes('light') && !cs.includes('dark')) {
      return { themed: true, scheme: 'light' };
    }
    const hostAttr = html.getAttribute('data-theme') || '';
    return { themed: true, scheme: LIGHT_HINT_IDS.has(hostAttr) ? 'light' : 'dark' };
  }

  function isExternal(url) {
    return /^[a-z][a-z0-9+.-]*:/i.test(String(url || '')) || String(url || '').startsWith('//');
  }

  function stripHtml(html) {
    return String(html || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function resolveEntryHref(entry) {
    if (!entry || !entry.href) return '/';
    if (isExternal(entry.href)) return entry.href;
    const dir = String(entry.dir || '').replace(/^\/+|\/+$/g, '');
    const href = String(entry.href || '').replace(/^\/+/, '');
    return dir ? `/${dir}/${href}` : `/${href}`;
  }

  function normalizePath(p) {
    return String(p || '')
      .replace(/\/index\.html?$/i, '/')
      .replace(/\/+$/, '/');
  }

  function fallbackMonogram(title) {
    const words = String(title || 'G')
      .replace(/[^a-z0-9\s]/gi, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return (words[0] || 'G').slice(0, 2).toUpperCase();
  }

  function readRecent() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }

  function recordRecent(id) {
    if (!id) return;
    try {
      const next = [id, ...readRecent().filter((x) => x !== id)].slice(0, 6);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  }

  function ensureHostStylesheet() {
    if (document.querySelector('link[data-cognotik-bar-host]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/css/game-bar-host.css';
    link.dataset.cognotikBarHost = '1';
    (document.head || document.documentElement).appendChild(link);
  }

  class CognotikGameBar extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._games = [];
      this._currentGame = null;
      this._drawerOpen = false;
      this._themeMenuOpen = false;
      this._diffMenuOpen = false;
      this._collapsed = true;
      this._pointerLocked = false;
      this._deferredInstall = null;
      this._waitingWorker = null;
      this._reloading = false;
      this._shareTimer = null;
      this._themeSyncRaf = 0;
      this._hostObserver = null;
      this._els = {};
    }

    connectedCallback() {
      this._collapsed = true;

      this._render();
      this._applyTheme();
      this._syncAudioBtn();
      this._syncDifficultyBtn();
      this._syncBarState();
      this._bindEvents();
      this._loadManifest();
      this._initPwa();
    }

    _render() {
      const sr = this.shadowRoot;
      sr.innerHTML = '';

      const themesLink = document.createElement('link');
      themesLink.rel = 'stylesheet';
      themesLink.href = '/css/themes.css';

      const barLink = document.createElement('link');
      barLink.rel = 'stylesheet';
      barLink.href = '/css/game-bar.css';

      const root = document.createElement('div');
      root.className = 'cg-root';
      root.innerHTML = `
        <header class="cg-bar" role="banner" aria-label="Cognotik Games navigation" hidden>
          <div class="cg-left">
            <a class="cg-brand" href="/" title="Back to Cognotik Games">
              <span class="cg-brand-glyph" aria-hidden="true">⚄</span>
              <span class="cg-brand-text">Cognotik Games</span>
            </a>
            <span class="cg-sep" aria-hidden="true">/</span>
            <button
              type="button"
              class="cg-btn cg-switcher-btn"
              id="cgSwitcher"
              aria-haspopup="dialog"
              aria-expanded="false"
              title="Switch game (Alt+G)"
            >
              <span class="cg-game-badge" id="cgBadge" aria-hidden="true">··</span>
              <span class="cg-game-title" id="cgTitle">Games</span>
              <span class="cg-caret" aria-hidden="true">▾</span>
            </button>
            <span class="cg-offline-pill" id="cgOffline" role="status" hidden>Offline</span>
          </div>

          <div class="cg-right">
            <button
              type="button"
              class="cg-btn cg-btn-muted cg-xr-btn"
              id="cgXR"
              aria-pressed="false"
              title="Enter WebXR"
              hidden
            >
              <span aria-hidden="true">🥽</span>
              <span class="cg-btn-label" id="cgXRLabel">Enter XR</span>
            </button>
            <button
              type="button"
              class="cg-btn cg-btn-muted cg-audio-btn"
              id="cgAudioBtn"
              aria-pressed="false"
              title="Mute site-wide game audio"
            >
              <span class="cg-audio-icon" id="cgAudioIcon" aria-hidden="true">🔊</span>
              <span class="cg-btn-label" id="cgAudioLabel">Sound</span>
            </button>
            <div class="cg-diff-wrap">
              <button
                type="button"
                class="cg-btn cg-btn-muted cg-diff-btn"
                id="cgDiffBtn"
                aria-haspopup="menu"
                aria-expanded="false"
                aria-controls="cgDiffMenu"
                title="Change site-wide difficulty level"
              >
                <span aria-hidden="true">🎓</span>
                <span class="cg-btn-label" id="cgDiffLabel">Normal</span>
              </button>
              <div
                class="cg-diff-menu"
                id="cgDiffMenu"
                role="menu"
                aria-label="Difficulty level"
                hidden
              ></div>
            </div>
            <div class="cg-theme-wrap">
              <button
                type="button"
                class="cg-btn cg-btn-muted"
                id="cgThemeBtn"
                aria-haspopup="menu"
                aria-expanded="false"
                aria-controls="cgThemeMenu"
                title="Change colour theme"
              >
                <span class="cg-theme-swatch" aria-hidden="true"></span>
                <span class="cg-btn-label">Theme</span>
              </button>
              <div
                class="cg-theme-menu"
                id="cgThemeMenu"
                role="menu"
                aria-label="Colour theme"
                hidden
              ></div>
            </div>
            <button
              type="button"
              class="cg-btn cg-btn-muted"
              id="cgRandom"
              title="Jump to a random game"
            >
              <span aria-hidden="true">⤳</span>
              <span class="cg-btn-label">Random</span>
            </button>
            <button
              type="button"
              class="cg-btn cg-btn-muted"
              id="cgShare"
              title="Share this game"
            >
              <span aria-hidden="true">⇪</span>
              <span class="cg-btn-label">Share</span>
            </button>
            <a
              class="cg-btn cg-btn-fork"
              id="cgFork"
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              title="Fork this game on GitHub"
              hidden
            >
              <svg
                class="cg-gh-icon"
                viewBox="0 0 16 16"
                width="14"
                height="14"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
                />
              </svg>
              <span class="cg-btn-label">Fork me</span>
            </a>
            <button
              type="button"
              class="cg-btn cg-btn-muted"
              id="cgFullscreen"
              title="Toggle fullscreen"
              hidden
            >
              <span aria-hidden="true">⛶</span>
            </button>
            <button
              type="button"
              class="cg-btn cg-btn-install"
              id="cgInstall"
              title="Install Cognotik Games app"
              hidden
            >
              <span aria-hidden="true">⬇</span>
              <span class="cg-btn-label">Install</span>
            </button>
            <button
              type="button"
              class="cg-btn cg-btn-muted"
              id="cgCollapse"
              aria-label="Hide game bar"
              title="Hide game bar"
            >
              <span aria-hidden="true">▴</span>
            </button>
          </div>
        </header>

        <button
          type="button"
          class="cg-pill"
          id="cgExpand"
          aria-label="Show Cognotik Games bar"
          title="Show Cognotik Games bar (Alt+G for games)"
        >
          <span class="cg-brand-glyph" aria-hidden="true">⚄</span>
          <span>Games</span>
        </button>

        <div class="cg-backdrop" id="cgBackdrop" role="dialog" aria-modal="true" aria-label="Switch game" hidden>
          <div class="cg-drawer" id="cgDrawer">
            <div class="cg-drawer-head">
              <div class="cg-search-wrap">
                <span class="cg-search-icon" aria-hidden="true">⌕</span>
                <input
                  type="search"
                  class="cg-search"
                  id="cgSearch"
                  placeholder="Switch to another game…"
                  autocomplete="off"
                  spellcheck="false"
                  aria-label="Filter games"
                />
              </div>
              <button type="button" class="cg-btn cg-btn-muted" id="cgClose" aria-label="Close">
                ✕
              </button>
            </div>
            <div class="cg-recent" id="cgRecent" hidden></div>
            <div class="cg-grid" id="cgGrid" role="list"></div>
            <div class="cg-drawer-foot">
              <div class="cg-foot-links">
                <a class="cg-foot-link" href="/">← All Games</a>
                <span aria-hidden="true">·</span>
                <button type="button" class="cg-btn cg-btn-muted" id="cgDrawerRandom">
                  Surprise me ⤳
                </button>
              </div>
              <span class="cg-kbd-hint"><kbd class="cg-kbd">Alt+G</kbd> to toggle</span>
            </div>
          </div>
        </div>

        <div class="cg-toast" id="cgUpdateToast" role="status" aria-live="polite" hidden>
          <span>A new version of Cognotik Games is ready.</span>
          <button type="button" class="cg-btn cg-btn-install" id="cgReload">Reload</button>
          <button type="button" class="cg-btn cg-btn-muted" id="cgUpdateDismiss" aria-label="Dismiss">
            ✕
          </button>
        </div>

        <div class="cg-toast cg-toast-share" id="cgShareToast" role="status" aria-live="polite" hidden>
          Link copied to clipboard
        </div>
      `;

      sr.append(themesLink, barLink, root);

      const q = (id) => sr.getElementById(id);
      this._els = {
        root,
        bar: root.querySelector('.cg-bar'),
        switcher: q('cgSwitcher'),
        badge: q('cgBadge'),
        title: q('cgTitle'),
        offline: q('cgOffline'),
        audioBtn: q('cgAudioBtn'),
        audioIcon: q('cgAudioIcon'),
        audioLabel: q('cgAudioLabel'),
        diffBtn: q('cgDiffBtn'),
        diffLabel: q('cgDiffLabel'),
        diffMenu: q('cgDiffMenu'),
        xrBtn: q('cgXR'),
        xrLabel: q('cgXRLabel'),
        themeBtn: q('cgThemeBtn'),
        themeMenu: q('cgThemeMenu'),
        random: q('cgRandom'),
        share: q('cgShare'),
        fork: q('cgFork'),
        fullscreen: q('cgFullscreen'),
        install: q('cgInstall'),
        collapse: q('cgCollapse'),
        expand: q('cgExpand'),
        backdrop: q('cgBackdrop'),
        drawer: q('cgDrawer'),
        search: q('cgSearch'),
        close: q('cgClose'),
        recent: q('cgRecent'),
        grid: q('cgGrid'),
        drawerRandom: q('cgDrawerRandom'),
        updateToast: q('cgUpdateToast'),
        reload: q('cgReload'),
        updateDismiss: q('cgUpdateDismiss'),
        shareToast: q('cgShareToast'),
      };

      // Set immediate fallback title from <title> before manifest loads.
      const cleanTitle = (document.title || 'Game').split(/[—–|]/)[0].trim();
      this._els.title.textContent = cleanTitle;
      this._els.badge.textContent = fallbackMonogram(cleanTitle);

      if (document.fullscreenEnabled) {
        this._els.fullscreen.hidden = false;
      }

      this._xrHandler = null;
      this._xrActive = false;
      this._xrCapabilities = { ar: false, vr: false, sim: false };
      this._initXR();

      this._buildThemeMenu();
      this._buildDifficultyMenu();
    }

    async _initXR() {
      const params = new URLSearchParams(window.location.search);
      const xrParam = (params.get('xr') || '').toLowerCase();
      this._xrCapabilities.sim = xrParam === 'sim';

      if (navigator.xr && typeof navigator.xr.isSessionSupported === 'function') {
        try {
          const [ar, vr] = await Promise.all([
            navigator.xr.isSessionSupported('immersive-ar').catch(() => false),
            navigator.xr.isSessionSupported('immersive-vr').catch(() => false),
          ]);
          this._xrCapabilities.ar = Boolean(ar);
          this._xrCapabilities.vr = Boolean(vr);
        } catch {
          /* WebXR capability check failed */
        }
      }
      this._syncXRButton();
    }

    registerXR(handler) {
      this._xrHandler = handler || null;
      this._syncXRButton();
    }

    _syncXRButton() {
      const btn = this._els && this._els.xrBtn;
      const label = this._els && this._els.xrLabel;
      if (!btn || !label) return;
      const meta = document.querySelector('meta[name="cognotik-xr"]');
      const gameSupportsXR = Boolean(
        this._xrHandler || (meta && meta.content && meta.content !== 'none')
      );
      const caps = this._xrCapabilities || { ar: false, vr: false, sim: false };
      const deviceSupportsXR = Boolean(caps.ar || caps.vr || caps.sim);

      btn.hidden = !(gameSupportsXR && deviceSupportsXR);
      btn.setAttribute('aria-pressed', String(this._xrActive));
      if (this._xrActive) {
        label.textContent = 'Exit XR';
        btn.title = 'Exit WebXR session';
      } else if (caps.sim && !caps.ar && !caps.vr) {
        label.textContent = 'XR Sim';
        btn.title = 'Launch WebXR Desktop Simulator';
      } else if (caps.ar) {
        label.textContent = 'Enter XR';
        btn.title = 'Enter Mixed Reality (AR / VR)';
      } else {
        label.textContent = 'Enter VR';
        btn.title = 'Enter Virtual Reality';
      }
    }

    async _toggleXR() {
      const btn = this._els.xrBtn;
      if (!btn || btn.disabled) return;
      btn.disabled = true;
      try {
        if (this._xrActive) {
          if (this._xrHandler && typeof this._xrHandler.exit === 'function') {
            await this._xrHandler.exit();
          } else {
            document.dispatchEvent(new CustomEvent('cognotik:xrexit'));
          }
        } else if (this._xrHandler && typeof this._xrHandler.enter === 'function') {
          await this._xrHandler.enter({
            capabilities: { ...this._xrCapabilities },
            simulator:
              this._xrCapabilities.sim && !this._xrCapabilities.ar && !this._xrCapabilities.vr,
          });
        } else if (typeof this._xrHandler === 'function') {
          await this._xrHandler({
            capabilities: { ...this._xrCapabilities },
            simulator:
              this._xrCapabilities.sim && !this._xrCapabilities.ar && !this._xrCapabilities.vr,
          });
        } else {
          document.dispatchEvent(
            new CustomEvent('cognotik:xrrequest', {
              detail: {
                capabilities: { ...this._xrCapabilities },
                simulator:
                  this._xrCapabilities.sim && !this._xrCapabilities.ar && !this._xrCapabilities.vr,
              },
            })
          );
        }
      } catch (err) {
        this._showShareToast((err && err.message) || 'Unable to start WebXR session');
      } finally {
        btn.disabled = false;
      }
    }

    _buildThemeMenu() {
      const menu = this._els.themeMenu;
      if (!menu) return;
      menu.innerHTML = '';

      const title = document.createElement('p');
      title.className = 'cg-theme-menu-title';
      title.textContent = 'Colour theme';
      menu.appendChild(title);

      const makeOpt = (t) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `cg-theme-opt${t.id === 'auto' ? ' is-auto' : ''}`;
        btn.setAttribute('role', 'menuitemradio');
        btn.setAttribute('aria-checked', 'false');
        btn.dataset.choice = t.id;
        if (t.id !== 'auto') btn.setAttribute('data-theme', t.id);

        const name = document.createElement('span');
        name.className = 'cg-theme-opt-name';
        name.textContent = t.label;
        btn.appendChild(name);

        if (t.id === 'auto') {
          const note = document.createElement('span');
          note.className = 'cg-theme-opt-note';
          note.textContent = 'follows device';
          btn.appendChild(note);
        } else {
          const dots = document.createElement('span');
          dots.className = 'cg-theme-dots';
          dots.setAttribute('aria-hidden', 'true');
          for (let n = 1; n <= 4; n++) {
            const d = document.createElement('span');
            d.className = `cg-theme-dot cg-theme-dot-${n}`;
            dots.appendChild(d);
          }
          btn.appendChild(dots);
        }
        return btn;
      };

      menu.appendChild(makeOpt({ id: 'auto', label: 'Auto' }));
      for (const t of getThemes()) {
        menu.appendChild(makeOpt(t));
      }
      this._markThemeChecked();
    }

    _markThemeChecked() {
      const menu = this._els.themeMenu;
      if (!menu) return;
      const choice = readThemeChoice();
      for (const btn of menu.querySelectorAll('.cg-theme-opt')) {
        btn.setAttribute('aria-checked', String(btn.dataset.choice === choice));
      }
    }

    _openThemeMenu() {
      this._themeMenuOpen = true;
      this._markThemeChecked();
      this._els.themeMenu.hidden = false;
      this._els.themeBtn.setAttribute('aria-expanded', 'true');
      const checked = this._els.themeMenu.querySelector('.cg-theme-opt[aria-checked="true"]');
      (checked || this._els.themeMenu.querySelector('.cg-theme-opt'))?.focus();
    }

    _closeThemeMenu(refocus) {
      if (!this._themeMenuOpen) return;
      this._themeMenuOpen = false;
      this._els.themeMenu.hidden = true;
      this._els.themeBtn.setAttribute('aria-expanded', 'false');
      if (refocus) this._els.themeBtn.focus();
    }

    _selectTheme(nextChoice) {
      const choice = nextChoice || 'auto';
      const theme = resolveTheme(choice);
      const scheme = getSchemeForId(theme);
      try {
        localStorage.setItem(THEME_KEY, choice);
        if (this._currentGame && this._currentGame.id) {
          localStorage.removeItem(`cognotik:theme:game:${this._currentGame.id}`);
        }
      } catch {
        /* storage unavailable */
      }

      document.dispatchEvent(
        new CustomEvent('cognotik:themechange', {
          detail: { choice, theme, scheme, source: 'bar' },
        })
      );
      document.dispatchEvent(new CustomEvent('themechange', { detail: { choice, theme, scheme } }));

      this._markThemeChecked();
      this._scheduleThemeSync();
      this._closeThemeMenu(true);
    }

    _scheduleThemeSync() {
      if (this._themeSyncRaf) return;
      this._themeSyncRaf = requestAnimationFrame(() => {
        this._themeSyncRaf = 0;
        this._applyTheme();
      });
    }

    _applyTheme() {
      const host = detectHostTheme();
      if (host.themed) {
        // Host-first inheritance: let the host game's live --color-* tokens flow into Shadow DOM.
        this._els.root.removeAttribute('data-theme');
        this._els.root.setAttribute('data-theme-scheme', host.scheme);
      } else {
        const theme = resolveTheme();
        this._els.root.setAttribute('data-theme', theme);
        this._els.root.setAttribute('data-theme-scheme', getSchemeForId(theme));
      }
      this._markThemeChecked();
    }

    _buildDifficultyMenu() {
      const menu = this._els.diffMenu;
      if (!menu) return;
      menu.innerHTML = '';

      const levels = getDifficultyLevels();
      const grades = levels.filter((l) => l.tier === 'grade');
      const challenges = levels.filter((l) => l.tier !== 'grade');

      const appendGroup = (heading, items) => {
        const title = document.createElement('p');
        title.className = 'cg-diff-menu-title';
        title.textContent = heading;
        menu.appendChild(title);

        for (const lvl of items) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `cg-diff-opt${lvl.id === DEFAULT_DIFFICULTY ? ' is-default' : ''}${lvl.tier === 'challenge' ? ' is-challenge' : ''}`;
          btn.setAttribute('role', 'menuitemradio');
          btn.setAttribute('aria-checked', 'false');
          btn.dataset.difficulty = lvl.id;

          const name = document.createElement('span');
          name.className = 'cg-diff-opt-name';
          name.textContent = lvl.label;
          btn.appendChild(name);

          const note = document.createElement('span');
          note.className = 'cg-diff-opt-note';
          note.textContent = lvl.ageRange ? `Ages ${lvl.ageRange}` : lvl.description;
          btn.appendChild(note);

          menu.appendChild(btn);
        }
      };

      appendGroup('Grade Levels (3–10)', grades);
      appendGroup('Challenge Levels', challenges);
      this._markDifficultyChecked();
    }

    _markDifficultyChecked() {
      const menu = this._els.diffMenu;
      if (!menu) return;
      const active = readDifficulty();
      for (const btn of menu.querySelectorAll('.cg-diff-opt')) {
        btn.setAttribute('aria-checked', String(btn.dataset.difficulty === active));
      }
    }

    _syncDifficultyBtn() {
      const info = describeDifficulty(readDifficulty());
      document.documentElement.dataset.cognotikDifficulty = info.id;
      if (this._els.diffLabel) this._els.diffLabel.textContent = info.shortLabel;
      if (this._els.diffBtn) {
        this._els.diffBtn.title = `Difficulty: ${info.label} (click to change)`;
      }
      this._markDifficultyChecked();
    }

    _openDifficultyMenu() {
      this._diffMenuOpen = true;
      this._markDifficultyChecked();
      this._els.diffMenu.hidden = false;
      this._els.diffBtn.setAttribute('aria-expanded', 'true');
      const checked = this._els.diffMenu.querySelector('.cg-diff-opt[aria-checked="true"]');
      (checked || this._els.diffMenu.querySelector('.cg-diff-opt'))?.focus();
    }

    _closeDifficultyMenu(refocus) {
      if (!this._diffMenuOpen) return;
      this._diffMenuOpen = false;
      this._els.diffMenu.hidden = true;
      this._els.diffBtn.setAttribute('aria-expanded', 'false');
      if (refocus) this._els.diffBtn.focus();
    }

    _selectDifficulty(levelId) {
      writeDifficulty(levelId, 'bar');
      this._syncDifficultyBtn();
      this._closeDifficultyMenu(true);
    }

    _syncAudioBtn() {
      const prefs = readAudioPrefs();
      const muted = Boolean(prefs.muted);
      document.documentElement.dataset.cognotikMuted = muted ? '1' : '0';
      if (!this._els.audioBtn) return;
      this._els.audioBtn.setAttribute('aria-pressed', String(muted));
      this._els.audioBtn.title = muted
        ? 'Sound muted site-wide (click to unmute)'
        : 'Mute site-wide game audio';
      if (this._els.audioIcon) this._els.audioIcon.textContent = muted ? '🔇' : '🔊';
      if (this._els.audioLabel) this._els.audioLabel.textContent = muted ? 'Muted' : 'Sound';
    }

    _toggleAudioMute() {
      const cur = readAudioPrefs();
      writeAudioPrefs({ muted: !cur.muted }, 'bar');
      this._syncAudioBtn();
    }

    _measurePill() {
      if (this._els.expand.hidden) return;
      requestAnimationFrame(() => {
        if (this._els.expand.hidden) return;
        const rect = this._els.expand.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          document.documentElement.style.setProperty(
            '--cognotik-pill-width',
            `${Math.ceil(rect.width)}px`
          );
          document.documentElement.style.setProperty(
            '--cognotik-pill-height',
            `${Math.ceil(rect.height)}px`
          );
        }
      });
    }

    _syncBarState() {
      const hiddenAll = this._pointerLocked;
      const collapsed = this._collapsed || Boolean(document.fullscreenElement);

      this._els.bar.hidden = hiddenAll || collapsed;
      this._els.expand.hidden = hiddenAll || !collapsed;

      const mode = hiddenAll ? 'hidden' : collapsed ? 'collapsed' : 'expanded';
      document.documentElement.setAttribute('data-cognotik-bar', mode);
      if (mode === 'collapsed') this._measurePill();
    }

    _setCollapsed(val) {
      this._collapsed = Boolean(val);
      if (this._collapsed) {
        this._closeThemeMenu(false);
        this._closeDifficultyMenu(false);
      }
      this._syncBarState();
    }

    _openDrawer() {
      this._drawerOpen = true;
      this._els.backdrop.hidden = false;
      this._els.switcher.setAttribute('aria-expanded', 'true');
      this._els.search.value = '';
      this._renderGameList('');
      requestAnimationFrame(() => this._els.search.focus());
    }

    _closeDrawer(refocus) {
      if (!this._drawerOpen) return;
      this._drawerOpen = false;
      this._els.backdrop.hidden = true;
      this._els.switcher.setAttribute('aria-expanded', 'false');
      if (refocus) {
        (this._collapsed ? this._els.expand : this._els.switcher).focus();
      }
    }

    _launchRandom() {
      const pool = this._games.filter(
        (g) =>
          !isExternal(resolveEntryHref(g)) && (!this._currentGame || g.id !== this._currentGame.id)
      );
      if (!pool.length) {
        window.location.href = '/?random=1';
        return;
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      window.location.href = resolveEntryHref(pick);
    }

    async _shareCurrent() {
      const title = this._currentGame ? this._currentGame.title : document.title;
      const url = window.location.href;
      if (navigator.share) {
        try {
          await navigator.share({ title, url });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        this._showShareToast('Link copied to clipboard');
      } catch {
        window.prompt('Copy link to this game:', url);
      }
    }

    _showShareToast(msg) {
      const t = this._els.shareToast;
      t.textContent = msg;
      t.hidden = false;
      clearTimeout(this._shareTimer);
      this._shareTimer = setTimeout(() => {
        t.hidden = true;
      }, 2000);
    }

    _toggleFullscreen() {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    }

    async _loadManifest() {
      try {
        const res = await fetch('/manifest.json');
        if (!res.ok) return;
        const data = await res.json();
        const entries = Array.isArray(data.entries) ? data.entries : [];
        this._games = entries.filter((e) => !e.category || e.category === 'game');

        const curPath = normalizePath(window.location.pathname);
        const match = this._games.find((e) => {
          if (!e.dir) return false;
          const dirPrefix = `/${String(e.dir).replace(/^\/+|\/+$/g, '')}/`;
          return curPath.startsWith(dirPrefix);
        });

        if (match) {
          this._currentGame = match;
          this._els.title.textContent = match.title;
          this._els.badge.textContent = match.icon || fallbackMonogram(match.title);
          const rawRepoUrl = match.repo && match.repo.url ? String(match.repo.url).trim() : '';
          const repoUrl = rawRepoUrl
            .replace(/^git@github\.com:/i, 'https://github.com/')
            .replace(/\.git$/i, '');
          if (repoUrl && this._els.fork) {
            this._els.fork.href = repoUrl;
            this._els.fork.title = `Fork ${match.title} on GitHub`;
            this._els.fork.hidden = false;
          }
          recordRecent(match.id);
        }

        if (this._drawerOpen) {
          this._renderGameList(this._els.search.value);
        }
      } catch {
        /* offline without cached manifest — fallback title already shown */
      }
    }

    _renderGameList(query) {
      const q = String(query || '')
        .trim()
        .toLowerCase();
      const recentIds = readRecent().filter(
        (id) => !this._currentGame || id !== this._currentGame.id
      );
      const byId = new Map(this._games.map((g) => [g.id, g]));

      // Recent strip (shown when not searching)
      const recentGames = !q
        ? recentIds
            .map((id) => byId.get(id))
            .filter(Boolean)
            .slice(0, 4)
        : [];

      if (recentGames.length) {
        this._els.recent.hidden = false;
        this._els.recent.innerHTML = '';
        const lbl = document.createElement('span');
        lbl.className = 'cg-recent-label';
        lbl.textContent = 'Recent';
        this._els.recent.appendChild(lbl);

        for (const g of recentGames) {
          const rawHref = resolveEntryHref(g);
          const ext = isExternal(rawHref);
          const a = document.createElement('a');
          a.className = `cg-recent-chip${ext ? ' is-external' : ''}`;
          a.href = ext ? decorateExternalHref(rawHref) : rawHref;
          if (ext) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.title = `${g.title} — External site (separate PWA)`;
          }
          a.textContent = ext ? `${g.title} ↗` : g.title;
          this._els.recent.appendChild(a);
        }
      } else {
        this._els.recent.hidden = true;
      }

      const filtered = this._games.filter((g) => {
        if (!q) return true;
        const hay = `${g.title || ''} ${g.subtitle || ''} ${stripHtml(g.pitch)} ${
          Array.isArray(g.tags) ? g.tags.join(' ') : ''
        }`.toLowerCase();
        return hay.includes(q);
      });

      const grid = this._els.grid;
      grid.innerHTML = '';

      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'cg-empty';
        empty.textContent = this._games.length
          ? 'No games match that search.'
          : 'Loading games catalog…';
        grid.appendChild(empty);
        return;
      }

      const internalGames = [];
      const externalGames = [];
      for (const g of filtered) {
        if (isExternal(resolveEntryHref(g))) externalGames.push(g);
        else internalGames.push(g);
      }

      const appendGameItem = (g) => {
        const isCurrent = Boolean(this._currentGame && g.id === this._currentGame.id);
        const rawHref = resolveEntryHref(g);
        const ext = isExternal(rawHref);
        const href = ext ? decorateExternalHref(rawHref) : rawHref;

        const item = document.createElement('a');
        item.className = `cg-item${isCurrent ? ' is-current' : ''}${ext ? ' is-external' : ''}`;
        item.setAttribute('role', 'listitem');
        item.dataset.gameId = g.id || '';
        if (ext) item.dataset.external = 'true';
        item.href = href;
        if (ext) {
          item.target = '_blank';
          item.rel = 'noopener noreferrer';
          item.title = 'Opens external site (separate PWA) in a new tab';
        }
        if (isCurrent) {
          item.setAttribute('aria-current', 'page');
          item.addEventListener('click', (ev) => {
            ev.preventDefault();
            this._closeDrawer(true);
          });
        }

        const icon = document.createElement('span');
        icon.className = 'cg-item-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = g.icon || fallbackMonogram(g.title);

        const meta = document.createElement('div');
        meta.className = 'cg-item-meta';

        const titleRow = document.createElement('div');
        titleRow.className = 'cg-item-title-row';

        const title = document.createElement('span');
        title.className = 'cg-item-title';
        title.textContent = g.title;
        titleRow.appendChild(title);

        if (isCurrent) {
          const tag = document.createElement('span');
          tag.className = 'cg-item-tag';
          tag.textContent = 'Now';
          titleRow.appendChild(tag);
        } else if (ext) {
          const extTag = document.createElement('span');
          extTag.className = 'cg-item-tag cg-item-tag-ext';
          extTag.textContent = 'External ↗';
          titleRow.appendChild(extTag);
        }

        const desc = document.createElement('p');
        desc.className = 'cg-item-desc';
        desc.textContent = stripHtml(g.pitch) || g.subtitle || '';

        meta.append(titleRow, desc);
        item.append(icon, meta);
        grid.appendChild(item);
      };

      for (const g of internalGames) {
        appendGameItem(g);
      }

      if (externalGames.length) {
        const heading = document.createElement('div');
        heading.className = 'cg-section-head';
        heading.setAttribute('role', 'presentation');
        heading.textContent = 'External Sites · Separate PWAs';
        grid.appendChild(heading);

        for (const g of externalGames) {
          appendGameItem(g);
        }
      }
    }

    _bindEvents() {
      const e = this._els;

      e.switcher.addEventListener('click', () => {
        this._closeThemeMenu(false);
        this._closeDifficultyMenu(false);
        this._drawerOpen ? this._closeDrawer(true) : this._openDrawer();
      });

      e.audioBtn.addEventListener('click', () => {
        this._toggleAudioMute();
      });

      e.xrBtn.addEventListener('click', () => {
        this._toggleXR();
      });

      document.addEventListener('cognotik:xrstatechange', (ev) => {
        const detail = (ev && ev.detail) || {};
        this._xrActive = Boolean(detail.active);
        this._syncXRButton();
      });

      e.themeBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this._closeDrawer(false);
        this._closeDifficultyMenu(false);
        this._themeMenuOpen ? this._closeThemeMenu(false) : this._openThemeMenu();
      });

      e.diffBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this._closeDrawer(false);
        this._closeThemeMenu(false);
        this._diffMenuOpen ? this._closeDifficultyMenu(false) : this._openDifficultyMenu();
      });

      e.diffMenu.addEventListener('click', (ev) => {
        const opt = ev.target.closest('.cg-diff-opt');
        if (!opt) return;
        this._selectDifficulty(opt.dataset.difficulty);
      });

      const stopIfDiffMenuOpen = (ev) => {
        if (!this._diffMenuOpen) return;
        ev.stopPropagation();
        if (ev.type === 'keydown' && ev.key === 'Escape') {
          ev.preventDefault();
          this._closeDifficultyMenu(true);
        }
      };
      e.diffMenu.addEventListener('keydown', stopIfDiffMenuOpen);
      e.diffMenu.addEventListener('keyup', stopIfDiffMenuOpen);
      e.diffMenu.addEventListener('keypress', stopIfDiffMenuOpen);

      e.themeMenu.addEventListener('click', (ev) => {
        const opt = ev.target.closest('.cg-theme-opt');
        if (!opt) return;
        this._selectTheme(opt.dataset.choice);
      });

      const stopIfThemeMenuOpen = (ev) => {
        if (!this._themeMenuOpen) return;
        ev.stopPropagation();
        if (ev.type === 'keydown' && ev.key === 'Escape') {
          ev.preventDefault();
          this._closeThemeMenu(true);
        }
      };
      e.themeMenu.addEventListener('keydown', stopIfThemeMenuOpen);
      e.themeMenu.addEventListener('keyup', stopIfThemeMenuOpen);
      e.themeMenu.addEventListener('keypress', stopIfThemeMenuOpen);

      document.addEventListener('click', (ev) => {
        const path = ev.composedPath ? ev.composedPath() : [];
        if (this._themeMenuOpen && !path.includes(e.themeMenu) && !path.includes(e.themeBtn)) {
          this._closeThemeMenu(false);
        }
        if (this._diffMenuOpen && !path.includes(e.diffMenu) && !path.includes(e.diffBtn)) {
          this._closeDifficultyMenu(false);
        }
      });

      e.close.addEventListener('click', () => this._closeDrawer(true));
      e.backdrop.addEventListener('click', (ev) => {
        if (ev.target === e.backdrop) this._closeDrawer(true);
      });

      e.search.addEventListener('input', () => this._renderGameList(e.search.value));

      // Keep keystrokes inside the drawer from triggering host game controls.
      const stopIfOpen = (ev) => {
        if (!this._drawerOpen) return;
        ev.stopPropagation();
        if (ev.type === 'keydown' && ev.key === 'Escape') {
          ev.preventDefault();
          this._closeDrawer(true);
        }
      };
      e.backdrop.addEventListener('keydown', stopIfOpen);
      e.backdrop.addEventListener('keyup', stopIfOpen);
      e.backdrop.addEventListener('keypress', stopIfOpen);

      e.random.addEventListener('click', () => this._launchRandom());
      e.drawerRandom.addEventListener('click', () => this._launchRandom());
      e.share.addEventListener('click', () => this._shareCurrent());
      e.fullscreen.addEventListener('click', () => this._toggleFullscreen());
      e.collapse.addEventListener('click', () => this._setCollapsed(true));
      e.expand.addEventListener('click', () => this._setCollapsed(false));

      // Alt+G toggles the Game Switcher from anywhere without conflicting with game keys.
      window.addEventListener(
        'keydown',
        (ev) => {
          if (ev.altKey && !ev.ctrlKey && !ev.metaKey && ev.key.toLowerCase() === 'g') {
            ev.preventDefault();
            this._drawerOpen ? this._closeDrawer(true) : this._openDrawer();
          }
        },
        true
      );

      document.addEventListener('fullscreenchange', () => this._syncBarState());
      document.addEventListener('pointerlockchange', () => {
        this._pointerLocked = Boolean(document.pointerLockElement);
        this._syncBarState();
      });

      // Sync theme, audio & difficulty across host mutations, events, tabs & OS preference changes.
      document.addEventListener('cognotik:themechange', () => this._scheduleThemeSync());
      document.addEventListener('themechange', () => this._scheduleThemeSync());
      document.addEventListener('cognotik:audiochange', () => this._syncAudioBtn());
      document.addEventListener('cognotik:difficultychange', () => this._syncDifficultyBtn());

      if (typeof MutationObserver !== 'undefined') {
        this._hostObserver = new MutationObserver(() => this._scheduleThemeSync());
        this._hostObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['data-theme', 'data-theme-scheme', 'class', 'style'],
        });
      }

      window.addEventListener(
        'load',
        () => {
          this._scheduleThemeSync();
          this._measurePill();
        },
        { once: true }
      );

      window.addEventListener('storage', (ev) => {
        if (ev.key === THEME_KEY) this._scheduleThemeSync();
        if (ev.key === AUDIO_KEY) this._syncAudioBtn();
        if (ev.key === DIFFICULTY_KEY) this._syncDifficultyBtn();
      });
      if (darkQuery) {
        const onScheme = () => this._scheduleThemeSync();
        if (darkQuery.addEventListener) darkQuery.addEventListener('change', onScheme);
        else if (darkQuery.addListener) darkQuery.addListener(onScheme);
      }
    }

    _initPwa() {
      const e = this._els;

      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: window-controls-overlay)').matches ||
        window.navigator.standalone === true;
      if (standalone) document.documentElement.classList.add('pwa-standalone');

      // Offline pill
      const syncOnline = () => {
        e.offline.hidden = navigator.onLine;
      };
      window.addEventListener('online', syncOnline);
      window.addEventListener('offline', syncOnline);
      syncOnline();

      // Install prompt
      window.addEventListener('beforeinstallprompt', (ev) => {
        ev.preventDefault();
        this._deferredInstall = ev;
        let dismissed = false;
        try {
          dismissed = localStorage.getItem(INSTALL_DISMISS_KEY) === '1';
        } catch {
          /* ignore */
        }
        if (!standalone && !dismissed) {
          e.install.hidden = false;
        }
      });

      e.install.addEventListener('click', async () => {
        if (!this._deferredInstall) return;
        e.install.disabled = true;
        try {
          this._deferredInstall.prompt();
          const { outcome } = await this._deferredInstall.userChoice;
          if (outcome === 'dismissed') {
            try {
              localStorage.setItem(INSTALL_DISMISS_KEY, '1');
            } catch {
              /* ignore */
            }
          }
        } catch {
          /* prompt already consumed */
        } finally {
          this._deferredInstall = null;
          e.install.hidden = true;
          e.install.disabled = false;
        }
      });

      window.addEventListener('appinstalled', () => {
        this._deferredInstall = null;
        e.install.hidden = true;
        try {
          localStorage.removeItem(INSTALL_DISMISS_KEY);
        } catch {
          /* ignore */
        }
      });

      // Service worker registration (unified scope '/')
      if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;

      const showUpdate = (worker) => {
        this._waitingWorker = worker;
        e.updateToast.hidden = false;
      };

      e.reload.addEventListener('click', () => {
        if (!this._waitingWorker) {
          location.reload();
          return;
        }
        e.reload.disabled = true;
        this._waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      });

      e.updateDismiss.addEventListener('click', () => {
        e.updateToast.hidden = true;
      });

      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || this._reloading) return;
        this._reloading = true;
        location.reload();
      });

      const registerSw = async () => {
        try {
          const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
          if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                showUpdate(installing);
              }
            });
          });
        } catch {
          /* ignore registration errors on unsupported origins */
        }
      };

      if (document.readyState === 'complete') registerSw();
      else window.addEventListener('load', registerSw, { once: true });
    }
  }

  const pendingXRHandlers = [];

  window.CognotikGameBar = {
    registerXR(handler) {
      const bar = document.querySelector('cognotik-game-bar');
      if (bar && typeof bar.registerXR === 'function') {
        bar.registerXR(handler);
      } else {
        pendingXRHandlers.push(handler);
      }
    },
  };

  function mount() {
    ensureHostStylesheet();
    if (!customElements.get('cognotik-game-bar')) {
      customElements.define('cognotik-game-bar', CognotikGameBar);
    }
    let el = document.querySelector('cognotik-game-bar');
    if (!el) {
      el = document.createElement('cognotik-game-bar');
      document.body.prepend(el);
    }
    while (pendingXRHandlers.length) {
      el.registerXR(pendingXRHandlers.shift());
    }
  }

  if (document.body) {
    mount();
  } else {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  }
})();
