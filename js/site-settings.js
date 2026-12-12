/* ============================================================
   js/site-settings.js
   Site-wide shared preferences for Cognotik Games:
     - Audio preferences (`cognotik:audio` + `cognotik:audiochange`)
     - Theme preferences (`cognotik:theme` + `cognotik:themechange`)
     - Difficulty preferences (`cognotik:difficulty` + `cognotik:difficultychange`)
     - WebXR preferences (`cognotik:xr` + `cognotik:xrchange`)
     - Cross-origin subdomain link decoration (`?theme=&mute=&difficulty=`)

   Zero-dependency, strict-CSP safe classic script.
   Public API: window.CognotikSettings
   ============================================================ */

(() => {
  'use strict';

  const AUDIO_KEY = 'cognotik:audio';
  const THEME_KEY = 'cognotik:theme';
  const DIFFICULTY_KEY = 'cognotik:difficulty';
  const XR_KEY = 'cognotik:xr';

  const DEFAULT_DIFFICULTY = 'grade-10';

  const DIFFICULTY_LEVELS = Object.freeze([
    Object.freeze({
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
    }),
    Object.freeze({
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
    }),
    Object.freeze({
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
    }),
    Object.freeze({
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
    }),
    Object.freeze({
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
    }),
    Object.freeze({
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
    }),
    Object.freeze({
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
    }),
    Object.freeze({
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
    }),
    Object.freeze({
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
    }),
    Object.freeze({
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
    }),
    Object.freeze({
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
    }),
  ]);

  const DIFFICULTY_BY_ID = new Map(DIFFICULTY_LEVELS.map((l) => [l.id, l]));
  const DIFFICULTY_BY_RANK = new Map(DIFFICULTY_LEVELS.map((l) => [l.rank, l]));

  const DIFFICULTY_ALIASES = Object.freeze({
    3: 'grade-3',
    g3: 'grade-3',
    grade3: 'grade-3',
    grade_3: 'grade-3',
    beginner: 'grade-3',
    novice: 'grade-3',
    'very-easy': 'grade-3',
    veryeasy: 'grade-3',
    4: 'grade-4',
    g4: 'grade-4',
    grade4: 'grade-4',
    grade_4: 'grade-4',
    5: 'grade-5',
    g5: 'grade-5',
    grade5: 'grade-5',
    grade_5: 'grade-5',
    6: 'grade-6',
    g6: 'grade-6',
    grade6: 'grade-6',
    grade_6: 'grade-6',
    easy: 'grade-6',
    7: 'grade-7',
    g7: 'grade-7',
    grade7: 'grade-7',
    grade_7: 'grade-7',
    8: 'grade-8',
    g8: 'grade-8',
    grade8: 'grade-8',
    grade_8: 'grade-8',
    casual: 'grade-8',
    9: 'grade-9',
    g9: 'grade-9',
    grade9: 'grade-9',
    grade_9: 'grade-9',
    10: 'grade-10',
    g10: 'grade-10',
    grade10: 'grade-10',
    grade_10: 'grade-10',
    normal: 'grade-10',
    medium: 'grade-10',
    standard: 'grade-10',
    default: 'grade-10',
    11: 'hard',
    challenging: 'hard',
    tough: 'hard',
    12: 'very-hard',
    veryhard: 'very-hard',
    very_hard: 'very-hard',
    'very hard': 'very-hard',
    expert: 'very-hard',
    brutal: 'very-hard',
    13: 'insane',
    extreme: 'insane',
    nightmare: 'insane',
    master: 'insane',
    impossible: 'insane',
  });

  function normalizeDifficulty(raw) {
    if (raw && typeof raw === 'object') {
      raw = raw.id ?? raw.level ?? raw.difficulty ?? raw.rank;
    }
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      const clamped = Math.min(13, Math.max(3, Math.round(raw)));
      return (DIFFICULTY_BY_RANK.get(clamped) || DIFFICULTY_BY_ID.get(DEFAULT_DIFFICULTY)).id;
    }
    if (typeof raw !== 'string') return DEFAULT_DIFFICULTY;
    const key = raw.trim().toLowerCase();
    if (!key) return DEFAULT_DIFFICULTY;
    if (DIFFICULTY_BY_ID.has(key)) return key;
    if (Object.prototype.hasOwnProperty.call(DIFFICULTY_ALIASES, key)) {
      return DIFFICULTY_ALIASES[key];
    }
    return DEFAULT_DIFFICULTY;
  }

  function describeDifficulty(raw) {
    const id = normalizeDifficulty(raw);
    return { ...DIFFICULTY_BY_ID.get(id) };
  }

  function interpolateDifficulty(lowVal, normalVal, insaneVal, levelOrId) {
    const info = describeDifficulty(levelOrId !== undefined ? levelOrId : difficultyState);
    if (info.rank <= 10) {
      const t = (info.rank - 3) / 7;
      return lowVal + (normalVal - lowVal) * t;
    }
    const t = (info.rank - 10) / 3;
    return normalVal + (insaneVal - normalVal) * t;
  }

  function pickDifficultyTier(tierMap, levelOrId) {
    if (!tierMap || typeof tierMap !== 'object') return undefined;
    const info = describeDifficulty(levelOrId !== undefined ? levelOrId : difficultyState);
    if (Object.prototype.hasOwnProperty.call(tierMap, info.id)) {
      return tierMap[info.id];
    }
    let bestKey = null;
    let bestDist = Infinity;
    for (const key of Object.keys(tierMap)) {
      const candidate = describeDifficulty(key);
      const dist = Math.abs(candidate.rank - info.rank);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }
    return bestKey !== null ? tierMap[bestKey] : undefined;
  }

  function readDifficulty() {
    try {
      const raw = localStorage.getItem(DIFFICULTY_KEY);
      if (!raw) return DEFAULT_DIFFICULTY;
      if (raw.trim().startsWith('{')) {
        return normalizeDifficulty(JSON.parse(raw));
      }
      return normalizeDifficulty(raw);
    } catch {
      return DEFAULT_DIFFICULTY;
    }
  }

  function writeDifficulty(id) {
    try {
      localStorage.setItem(DIFFICULTY_KEY, id);
    } catch {
      /* storage unavailable */
    }
  }

  function applyUrlDifficultyOverride() {
    try {
      const params = new URLSearchParams(window.location.search);
      const diffParam = params.get('difficulty') || params.get('diff');
      if (diffParam) {
        const normalized = normalizeDifficulty(diffParam);
        const cur = readDifficulty();
        if (cur !== normalized) {
          writeDifficulty(normalized);
          return normalized;
        }
      }
    } catch {
      /* ignore */
    }
    return readDifficulty();
  }

  const DEFAULT_AUDIO = Object.freeze({
    muted: false,
    musicMuted: false,
    sfxMuted: false,
    volume: 1,
  });

  const DEFAULT_XR = Object.freeze({
    preferredMode: 'auto',
    tabletopScale: 1,
    snapTurnDegrees: 30,
    locomotion: 'teleport',
    comfortVignette: true,
    handedness: 'right',
    spatialAudio: true,
  });

  function clampScale(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 1;
    return Math.min(1.5, Math.max(0.5, Math.round(n * 100) / 100));
  }

  function normalizeXR(raw) {
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_XR };
    const mode =
      raw.preferredMode === 'ar' || raw.preferredMode === 'vr' || raw.preferredMode === 'auto'
        ? raw.preferredMode
        : 'auto';
    const snap = [15, 30, 45, 60].includes(Number(raw.snapTurnDegrees))
      ? Number(raw.snapTurnDegrees)
      : 30;
    const loco = raw.locomotion === 'smooth' ? 'smooth' : 'teleport';
    const hand = raw.handedness === 'left' ? 'left' : 'right';
    return {
      preferredMode: mode,
      tabletopScale: raw.tabletopScale === undefined ? 1 : clampScale(raw.tabletopScale),
      snapTurnDegrees: snap,
      locomotion: loco,
      comfortVignette: raw.comfortVignette === undefined ? true : Boolean(raw.comfortVignette),
      handedness: hand,
      spatialAudio: raw.spatialAudio === undefined ? true : Boolean(raw.spatialAudio),
    };
  }

  function readXR() {
    try {
      const raw = localStorage.getItem(XR_KEY);
      if (!raw) return { ...DEFAULT_XR };
      return normalizeXR(JSON.parse(raw));
    } catch {
      return { ...DEFAULT_XR };
    }
  }

  function writeXR(next) {
    try {
      localStorage.setItem(XR_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  }

  function applyUrlXROverride() {
    try {
      const params = new URLSearchParams(window.location.search);
      const xrParam = (params.get('xr') || '').toLowerCase();
      if (xrParam === 'ar' || xrParam === 'vr' || xrParam === 'auto') {
        const cur = readXR();
        if (cur.preferredMode !== xrParam) {
          const next = { ...cur, preferredMode: xrParam };
          writeXR(next);
          return next;
        }
      }
    } catch {
      /* ignore */
    }
    return readXR();
  }

  function clampVolume(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 1;
    return Math.min(1, Math.max(0, Math.round(n * 100) / 100));
  }

  function normalizeAudio(raw) {
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_AUDIO };
    return {
      muted: Boolean(raw.muted),
      musicMuted: Boolean(raw.musicMuted),
      sfxMuted: Boolean(raw.sfxMuted),
      volume: raw.volume === undefined ? 1 : clampVolume(raw.volume),
    };
  }

  function readAudio() {
    try {
      const raw = localStorage.getItem(AUDIO_KEY);
      if (!raw) return { ...DEFAULT_AUDIO };
      return normalizeAudio(JSON.parse(raw));
    } catch {
      return { ...DEFAULT_AUDIO };
    }
  }

  function writeAudio(next) {
    try {
      localStorage.setItem(AUDIO_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  }

  function applyUrlAudioOverride() {
    try {
      const params = new URLSearchParams(window.location.search);
      const muteParam = params.get('mute');
      const soundParam = params.get('sound');
      if (
        muteParam === '1' ||
        muteParam === 'true' ||
        soundParam === '0' ||
        soundParam === 'false'
      ) {
        const cur = readAudio();
        if (!cur.muted) {
          const next = { ...cur, muted: true };
          writeAudio(next);
          return next;
        }
      } else if (
        muteParam === '0' ||
        muteParam === 'false' ||
        soundParam === '1' ||
        soundParam === 'true'
      ) {
        const cur = readAudio();
        if (cur.muted) {
          const next = { ...cur, muted: false };
          writeAudio(next);
          return next;
        }
      }
    } catch {
      /* ignore */
    }
    return readAudio();
  }

  let audioState = applyUrlAudioOverride();
  let difficultyState = applyUrlDifficultyOverride();
  let xrState = applyUrlXROverride();
  const audioListeners = new Set();
  const difficultyListeners = new Set();
  const themeListeners = new Set();
  const xrListeners = new Set();

  function emitDifficulty(source) {
    const info = describeDifficulty(difficultyState);
    document.documentElement.dataset.cognotikDifficulty = info.id;
    for (const fn of difficultyListeners) {
      try {
        fn(info, source);
      } catch {
        /* listener error isolated */
      }
    }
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
  }

  function setDifficulty(levelOrId, source = 'site') {
    const next = normalizeDifficulty(levelOrId);
    const changed = next !== difficultyState;
    difficultyState = next;
    writeDifficulty(next);
    if (changed) emitDifficulty(source);
    return describeDifficulty(difficultyState);
  }

  function emitXR(source) {
    const snapshot = { ...xrState };
    for (const fn of xrListeners) {
      try {
        fn(snapshot, source);
      } catch {
        /* listener error isolated */
      }
    }
    document.dispatchEvent(
      new CustomEvent('cognotik:xrchange', {
        detail: { ...snapshot, source },
      })
    );
    document.dispatchEvent(
      new CustomEvent('cognotik:settingschange', {
        detail: { section: 'xr', value: snapshot, source },
      })
    );
  }

  function setXR(patch, source = 'site') {
    const next = normalizeXR({ ...xrState, ...(patch || {}) });
    const changed = JSON.stringify(next) !== JSON.stringify(xrState);
    xrState = next;
    writeXR(next);
    if (changed) emitXR(source);
    return { ...xrState };
  }

  function emitAudio(source) {
    const snapshot = { ...audioState };
    document.documentElement.dataset.cognotikMuted = snapshot.muted ? '1' : '0';
    for (const fn of audioListeners) {
      try {
        fn(snapshot, source);
      } catch {
        /* listener error isolated */
      }
    }
    document.dispatchEvent(
      new CustomEvent('cognotik:audiochange', {
        detail: { ...snapshot, source },
      })
    );
    document.dispatchEvent(
      new CustomEvent('cognotik:settingschange', {
        detail: { section: 'audio', value: snapshot, source },
      })
    );
  }

  function setAudio(patch, source = 'site') {
    const next = normalizeAudio({ ...audioState, ...(patch || {}) });
    const changed =
      next.muted !== audioState.muted ||
      next.musicMuted !== audioState.musicMuted ||
      next.sfxMuted !== audioState.sfxMuted ||
      next.volume !== audioState.volume;
    audioState = next;
    writeAudio(next);
    if (changed) emitAudio(source);
    return { ...audioState };
  }

  function toggleMute(source = 'site') {
    return setAudio({ muted: !audioState.muted }, source);
  }

  function getThemeApi() {
    return window.CognotikTheme || null;
  }

  function getThemeChoice() {
    const api = getThemeApi();
    if (api && typeof api.get === 'function') return api.get();
    try {
      return localStorage.getItem(THEME_KEY) || 'auto';
    } catch {
      return 'auto';
    }
  }

  function getResolvedTheme() {
    const api = getThemeApi();
    if (api && typeof api.resolved === 'function') return api.resolved();
    const reg = window.CognotikThemeRegistry;
    const choice = getThemeChoice();
    const dark = !window.matchMedia || window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (reg && typeof reg.resolveChoice === 'function') return reg.resolveChoice(choice, dark);
    return choice === 'auto' ? (dark ? 'mainMenu' : 'newGame') : choice;
  }

  function getThemeScheme() {
    const api = getThemeApi();
    if (api && typeof api.scheme === 'function') return api.scheme();
    const reg = window.CognotikThemeRegistry;
    const resolved = getResolvedTheme();
    if (reg && typeof reg.getScheme === 'function') return reg.getScheme(resolved);
    return 'dark';
  }

  function setTheme(choice, source = 'site') {
    const api = getThemeApi();
    if (api && typeof api.set === 'function') {
      api.set(choice);
      return getResolvedTheme();
    }
    const nextChoice = choice || 'auto';
    try {
      localStorage.setItem(THEME_KEY, nextChoice);
    } catch {
      /* storage unavailable */
    }
    const theme = getResolvedTheme();
    const scheme = getThemeScheme();
    document.dispatchEvent(
      new CustomEvent('cognotik:themechange', {
        detail: { choice: nextChoice, theme, scheme, source },
      })
    );
    return theme;
  }

  function decorateExternalHref(href) {
    if (!href) return href;
    try {
      const url = new URL(href, window.location.href);
      if (url.origin === window.location.origin) return href;
      if (!/(^|\.)cognotik\.com$/i.test(url.hostname)) return href;
      const activeTheme = getResolvedTheme();
      if (activeTheme) url.searchParams.set('theme', activeTheme);
      if (audioState.muted) url.searchParams.set('mute', '1');
      else url.searchParams.delete('mute');
      if (difficultyState && difficultyState !== DEFAULT_DIFFICULTY) {
        url.searchParams.set('difficulty', difficultyState);
      } else {
        url.searchParams.delete('difficulty');
      }
      return url.toString();
    } catch {
      return href;
    }
  }

  // Keep local state in sync when another controller dispatches cognotik:audiochange
  document.addEventListener('cognotik:audiochange', (ev) => {
    const detail = ev && ev.detail;
    if (!detail || typeof detail !== 'object') return;
    const next = normalizeAudio(detail);
    if (
      next.muted === audioState.muted &&
      next.musicMuted === audioState.musicMuted &&
      next.sfxMuted === audioState.sfxMuted &&
      next.volume === audioState.volume
    ) {
      return;
    }
    audioState = next;
    document.documentElement.dataset.cognotikMuted = audioState.muted ? '1' : '0';
    for (const fn of audioListeners) {
      try {
        fn({ ...audioState }, detail.source || 'event');
      } catch {
        /* ignore */
      }
    }
  });

  // Forward theme changes to subscribers and unified settingschange event
  document.addEventListener('cognotik:themechange', (ev) => {
    const detail = (ev && ev.detail) || {
      choice: getThemeChoice(),
      theme: getResolvedTheme(),
      scheme: getThemeScheme(),
      source: 'event',
    };
    for (const fn of themeListeners) {
      try {
        fn(detail);
      } catch {
        /* ignore */
      }
    }
    document.dispatchEvent(
      new CustomEvent('cognotik:settingschange', {
        detail: { section: 'theme', value: detail, source: detail.source || 'event' },
      })
    );
  });

  // Keep local state in sync when another controller dispatches cognotik:difficultychange
  document.addEventListener('cognotik:difficultychange', (ev) => {
    const detail = ev && ev.detail;
    if (!detail || typeof detail !== 'object') return;
    const next = normalizeDifficulty(detail);
    if (next === difficultyState) return;
    difficultyState = next;
    const info = describeDifficulty(difficultyState);
    document.documentElement.dataset.cognotikDifficulty = info.id;
    for (const fn of difficultyListeners) {
      try {
        fn(info, detail.source || 'event');
      } catch {
        /* ignore */
      }
    }
  });

  // Cross-tab localStorage sync
  window.addEventListener('storage', (ev) => {
    if (ev.key === AUDIO_KEY) {
      audioState = readAudio();
      emitAudio('storage');
    } else if (ev.key === DIFFICULTY_KEY) {
      difficultyState = readDifficulty();
      emitDifficulty('storage');
    } else if (ev.key === XR_KEY) {
      xrState = readXR();
      emitXR('storage');
    }
  });

  // Sync initial attributes on <html>
  document.documentElement.dataset.cognotikMuted = audioState.muted ? '1' : '0';
  document.documentElement.dataset.cognotikDifficulty = difficultyState;

  // Wire optional site-shell audio toggle button (#audioToggle on hub pages)
  function bindShellAudioToggle() {
    const btn = document.getElementById('audioToggle');
    if (!btn) return;
    const render = () => {
      const muted = audioState.muted;
      btn.setAttribute('aria-pressed', String(muted));
      btn.title = muted ? 'Sound muted (click to unmute)' : 'Mute site-wide game audio';
      const icon = btn.querySelector('.audio-toggle-icon');
      const label = btn.querySelector('.audio-toggle-label');
      const status = btn.querySelector('.audio-toggle-status');
      if (icon) icon.textContent = muted ? '🔇' : '🔊';
      if (label) label.textContent = muted ? 'Muted' : 'Sound';
      if (status) status.textContent = muted ? 'Off' : 'On';
    };
    btn.addEventListener('click', () => {
      toggleMute('site');
    });
    audioListeners.add(render);
    render();
  }

  // Wire optional site-shell difficulty selector (#difficultySelect on hub pages)
  function bindShellDifficultyControl() {
    const select = document.getElementById('difficultySelect');
    if (!select) return;
    if (select.options.length === 0) {
      const gradeGroup = document.createElement('optgroup');
      gradeGroup.label = 'US Grade Levels (3–10)';
      const challengeGroup = document.createElement('optgroup');
      challengeGroup.label = 'Challenge Levels';
      for (const lvl of DIFFICULTY_LEVELS) {
        const opt = document.createElement('option');
        opt.value = lvl.id;
        opt.textContent = lvl.label;
        if (lvl.tier === 'grade') gradeGroup.appendChild(opt);
        else challengeGroup.appendChild(opt);
      }
      select.append(gradeGroup, challengeGroup);
    }
    const hint = document.getElementById('difficultyHint');
    const render = () => {
      const info = describeDifficulty(difficultyState);
      if (select.value !== info.id) select.value = info.id;
      if (hint) {
        hint.textContent = info.ageRange
          ? `Ages ${info.ageRange} · ${info.description}`
          : info.description;
      }
    };
    select.addEventListener('change', () => {
      setDifficulty(select.value, 'site');
    });
    difficultyListeners.add(render);
    render();
  }

  function bindShellControls() {
    bindShellAudioToggle();
    bindShellDifficultyControl();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindShellControls, { once: true });
  } else {
    bindShellControls();
  }

  window.CognotikSettings = {
    AUDIO_KEY,
    THEME_KEY,
    DIFFICULTY_KEY,
    XR_KEY,
    DEFAULT_AUDIO,
    DEFAULT_DIFFICULTY,
    DIFFICULTY_LEVELS,
    DEFAULT_XR,
    audio: {
      get: () => ({ ...audioState }),
      isMuted: () => Boolean(audioState.muted),
      set: setAudio,
      toggleMute,
      subscribe(fn) {
        if (typeof fn !== 'function') return () => {};
        audioListeners.add(fn);
        return () => audioListeners.delete(fn);
      },
    },
    difficulty: {
      KEY: DIFFICULTY_KEY,
      DEFAULT: DEFAULT_DIFFICULTY,
      LEVELS: DIFFICULTY_LEVELS,
      get: () => difficultyState,
      getInfo: () => describeDifficulty(difficultyState),
      set: setDifficulty,
      normalize: normalizeDifficulty,
      describe: describeDifficulty,
      interpolate: interpolateDifficulty,
      pickTier: pickDifficultyTier,
      subscribe(fn) {
        if (typeof fn !== 'function') return () => {};
        difficultyListeners.add(fn);
        return () => difficultyListeners.delete(fn);
      },
    },
    theme: {
      get: getThemeChoice,
      resolved: getResolvedTheme,
      scheme: getThemeScheme,
      set: setTheme,
      subscribe(fn) {
        if (typeof fn !== 'function') return () => {};
        themeListeners.add(fn);
        return () => themeListeners.delete(fn);
      },
    },
    xr: {
      get: () => ({ ...xrState }),
      set: setXR,
      subscribe(fn) {
        if (typeof fn !== 'function') return () => {};
        xrListeners.add(fn);
        return () => xrListeners.delete(fn);
      },
    },
    decorateExternalHref,
  };
})();
