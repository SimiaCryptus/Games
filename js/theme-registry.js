/* ============================================================
   js/theme-registry.js
   Single source of truth for Cognotik Games canonical themes,
   polarity metadata, legacy alias resolution, and cross-origin
   subdomain theme handoff.

   Loaded as a classic script before js/themes.js (and optionally
   referenced by js/game-bar.js). Zero dependencies.
   ============================================================ */

(() => {
  'use strict';

  const STORAGE_KEY = 'cognotik:theme';
  const AUTO = { dark: 'mainMenu', light: 'newGame' };

  /** Must stay in sync with the [data-theme="…"] blocks in css/themes.css. */
  const THEMES = [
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

  const BY_ID = new Map(THEMES.map((t) => [t.id, t]));
  const LIGHT_IDS = new Set(THEMES.filter((t) => t.scheme === 'light').map((t) => t.id));

  /** Maps legacy game/starter theme IDs to canonical Cognotik theme IDs. */
  const ALIASES = {
    dark: 'mainMenu',
    slate: 'mainMenu',
    midnight: 'mainMenu',
    cosmic: 'mainMenu',
    light: 'newGame',
    paper: 'newGame',
    ivory: 'newGame',
    classic: 'newGame',
    highContrast: 'hardcoreMode',
    contrast: 'hardcoreMode',
    blueprint: 'hydroZone',
    aegean: 'hydroZone',
    nile: 'hydroZone',
    forest: 'jungleBiome',
    emeraldCavern: 'jungleBiome',
    amazonia: 'jungleBiome',
    terracotta: 'questLog',
    ochrePaper: 'questLog',
    matcha: 'powerUp',
    solarpunk: 'powerUp',
    neon: 'synthwave',
    vaporwave: 'synthwave',
    amberCrt: 'lavaLevel',
    rosewood: 'finalBoss',
    crimsonForge: 'lavaLevel',
    solstice: 'lavaLevel',
    sakura: 'rainbowRoad',
  };

  function normalizeChoice(raw) {
    if (!raw || raw === 'auto') return 'auto';
    if (BY_ID.has(raw)) return raw;
    if (ALIASES[raw] && BY_ID.has(ALIASES[raw])) return ALIASES[raw];
    return 'auto';
  }

  function resolveChoice(choice, prefersDark) {
    const normalized = normalizeChoice(choice);
    if (normalized === 'auto') {
      return prefersDark ? AUTO.dark : AUTO.light;
    }
    return normalized;
  }

  function getScheme(themeId) {
    const entry = BY_ID.get(themeId);
    if (entry) return entry.scheme;
    return LIGHT_IDS.has(themeId) ? 'light' : 'dark';
  }

  /**
   * Append `?theme=<themeId>` to outbound *.cognotik.com links so external
   * subdomain games (e.g. aol.cognotik.com, vp.cognotik.com) inherit the
   * user's active theme across origins.
   */
  function decorateExternalHref(href, themeId) {
    if (!href || !themeId) return href;
    try {
      const url = new URL(href, window.location.href);
      if (url.origin === window.location.origin) return href;
      if (!/(^|\.)cognotik\.com$/i.test(url.hostname)) return href;
      url.searchParams.set('theme', themeId);
      return url.toString();
    } catch {
      return href;
    }
  }

  window.CognotikThemeRegistry = {
    STORAGE_KEY,
    AUTO,
    THEMES,
    BY_ID,
    LIGHT_IDS,
    ALIASES,
    normalizeChoice,
    resolveChoice,
    getScheme,
    decorateExternalHref,
  };
})();
