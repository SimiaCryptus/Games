/* ============================================================
   js/site-settings.js
   Site-wide shared preferences for Cognotik Games:
     - Audio preferences (`cognotik:audio` + `cognotik:audiochange`)
     - Theme preferences (`cognotik:theme` + `cognotik:themechange`)
     - Cross-origin subdomain link decoration (`?theme=&mute=`)

   Zero-dependency, strict-CSP safe classic script.
   Public API: window.CognotikSettings
   ============================================================ */

(() => {
  'use strict';

  const AUDIO_KEY = 'cognotik:audio';
  const THEME_KEY = 'cognotik:theme';
  const XR_KEY = 'cognotik:xr';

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
  let xrState = applyUrlXROverride();
  const audioListeners = new Set();
  const themeListeners = new Set();
  const xrListeners = new Set();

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

  // Cross-tab localStorage sync
  window.addEventListener('storage', (ev) => {
    if (ev.key === AUDIO_KEY) {
      audioState = readAudio();
      emitAudio('storage');
    } else if (ev.key === XR_KEY) {
      xrState = readXR();
      emitXR('storage');
    }
  });

  // Sync initial attribute on <html>
  document.documentElement.dataset.cognotikMuted = audioState.muted ? '1' : '0';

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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindShellAudioToggle, { once: true });
  } else {
    bindShellAudioToggle();
  }

  window.CognotikSettings = {
    AUDIO_KEY,
    THEME_KEY,
    XR_KEY,
    DEFAULT_AUDIO,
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
