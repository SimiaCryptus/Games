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
  const COLLAPSE_KEY = 'cognotik:bar-collapsed';
  const RECENT_KEY = 'cognotik:recent-games';
  const INSTALL_DISMISS_KEY = 'pwa:install-dismissed';
  const VALID_THEMES = new Set([
    'mainMenu',
    'newGame',
    'saveRoom',
    'voidRunner',
    'hardcoreMode',
    'questLog',
    'finalBoss',
    'hydroZone',
    'synthwave',
    'jungleBiome',
    'rainbowRoad',
    'lavaLevel',
    'powerUp',
  ]);

  const darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function resolveTheme() {
    let choice = 'auto';
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'auto' || VALID_THEMES.has(saved)) choice = saved;
    } catch {
      /* storage unavailable */
    }
    if (choice === 'auto') {
      const dark = darkQuery ? darkQuery.matches : true;
      return dark ? 'mainMenu' : 'newGame';
    }
    return choice;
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
      this._collapsed = true;
      this._pointerLocked = false;
      this._deferredInstall = null;
      this._waitingWorker = null;
      this._reloading = false;
      this._shareTimer = null;
      this._els = {};
    }

    connectedCallback() {
      try {
        this._collapsed = localStorage.getItem(COLLAPSE_KEY) !== '0';
      } catch {
        this._collapsed = true;
      }

      this._render();
      this._applyTheme();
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
        <header class="cg-bar" role="banner" aria-label="Cognotik Games navigation">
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
          hidden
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
        random: q('cgRandom'),
        share: q('cgShare'),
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
    }

    _applyTheme() {
      this._els.root.setAttribute('data-theme', resolveTheme());
    }

    _syncBarState() {
      const hiddenAll = this._pointerLocked;
      const collapsed = this._collapsed || Boolean(document.fullscreenElement);

      this._els.bar.hidden = hiddenAll || collapsed;
      this._els.expand.hidden = hiddenAll || !collapsed;

      const mode = hiddenAll ? 'hidden' : collapsed ? 'collapsed' : 'expanded';
      document.documentElement.setAttribute('data-cognotik-bar', mode);
    }

    _setCollapsed(val) {
      this._collapsed = Boolean(val);
      try {
        localStorage.setItem(COLLAPSE_KEY, this._collapsed ? '1' : '0');
      } catch {
        /* ignore */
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
      const pool = this._games.filter((g) => !this._currentGame || g.id !== this._currentGame.id);
      if (!pool.length) {
        window.location.href = '/?random=1';
        return;
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const href = resolveEntryHref(pick);
      if (isExternal(href)) {
        window.open(href, '_blank', 'noopener');
      } else {
        window.location.href = href;
      }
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
          const href = resolveEntryHref(g);
          const a = document.createElement('a');
          a.className = 'cg-recent-chip';
          a.href = href;
          if (isExternal(href)) {
            a.target = '_blank';
            a.rel = 'noopener';
          }
          a.textContent = g.title;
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

      for (const g of filtered) {
        const isCurrent = Boolean(this._currentGame && g.id === this._currentGame.id);
        const href = resolveEntryHref(g);
        const ext = isExternal(href);

        const item = document.createElement('a');
        item.className = `cg-item${isCurrent ? ' is-current' : ''}`;
        item.setAttribute('role', 'listitem');
        item.href = href;
        if (ext) {
          item.target = '_blank';
          item.rel = 'noopener';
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
          const extSpan = document.createElement('span');
          extSpan.className = 'cg-item-ext';
          extSpan.setAttribute('aria-hidden', 'true');
          extSpan.textContent = '↗';
          titleRow.appendChild(extSpan);
        }

        const desc = document.createElement('p');
        desc.className = 'cg-item-desc';
        desc.textContent = stripHtml(g.pitch) || g.subtitle || '';

        meta.append(titleRow, desc);
        item.append(icon, meta);
        grid.appendChild(item);
      }
    }

    _bindEvents() {
      const e = this._els;

      e.switcher.addEventListener('click', () => {
        this._drawerOpen ? this._closeDrawer(true) : this._openDrawer();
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

      // Sync theme across tabs & OS preference changes.
      window.addEventListener('storage', (ev) => {
        if (ev.key === THEME_KEY) this._applyTheme();
        if (ev.key === COLLAPSE_KEY) {
          this._collapsed = ev.newValue !== '0';
          this._syncBarState();
        }
      });
      if (darkQuery) {
        const onScheme = () => this._applyTheme();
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

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (this._reloading) return;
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

  function mount() {
    ensureHostStylesheet();
    if (!customElements.get('cognotik-game-bar')) {
      customElements.define('cognotik-game-bar', CognotikGameBar);
    }
    if (!document.querySelector('cognotik-game-bar')) {
      const el = document.createElement('cognotik-game-bar');
      document.body.prepend(el);
    }
  }

  if (document.body) {
    mount();
  } else {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  }
})();
