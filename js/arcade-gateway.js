/**
 * js/arcade-gateway.js
 *
 * Orchestrates the Cognotik Games 3D Arcade Gateway:
 *   - Loads manifest.json + media-index.json
 *   - Mounts the Three.js 3D Arcade Stage (js/arcade-3d.js) with WebGL fallback
 *   - Drives the Play Deck HUD, Logo Filmstrip Dock, Search/Genre Filtering,
 *     All-Games Visual Library Drawer, and Rich Media & Docs Showcase Modal
 *     (Gameplay Video, Screenshot Lightbox, Narrated Demo Series, README Docs)
 */

import { createArcadeStage } from './arcade-3d.js';

const MANIFEST_URL = 'manifest.json';
const MEDIA_INDEX_URL = 'media-index.json';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const escapeHtml = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

const isExternal = (p) =>
  /^[a-z][a-z0-9+.-]*:/i.test(String(p || '')) || String(p || '').startsWith('//');

function normalizePosix(p) {
  const abs = p.startsWith('/');
  const out = [];
  for (const part of p.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (out.length && out[out.length - 1] !== '..') out.pop();
      else if (!abs) out.push('..');
      continue;
    }
    out.push(part);
  }
  return (abs ? '/' : '') + out.join('/');
}

const GAMES_DIR_TO_SLUG = {
  aol: 'arcade-of-life',
  vocal_parkour: 'vocal-parkour',
};

function gamesCanonicalSlug(dir) {
  const raw = String(dir || '').trim();
  if (GAMES_DIR_TO_SLUG[raw]) return GAMES_DIR_TO_SLUG[raw];
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function landingPageHref(game) {
  const slug = gamesCanonicalSlug(game?.id || '');
  return slug ? `/${slug}/` : '/directory/';
}

function toCanonicalGameUrl(relPosix) {
  if (
    typeof location !== 'undefined' &&
    (location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1' ||
      location.protocol === 'file:')
  ) {
    return relPosix;
  }
  const p = String(relPosix || '').replace(/^\/+/, '');
  let m = p.match(/^games\/([^/]+)\/demo\/series\/(.+)$/);
  if (m) return `/${gamesCanonicalSlug(m[1])}/demos/${m[2]}`;
  m = p.match(/^games\/([^/]+)\/demo\/([^/]+)$/);
  if (m && m[2].toLowerCase() !== 'index.html') return `/${gamesCanonicalSlug(m[1])}/${m[2]}`;
  m = p.match(/^games\/([^/]+)\/(.+)$/);
  if (m) return `/${gamesCanonicalSlug(m[1])}/play/${m[2]}`;
  return relPosix;
}

function resolveRef(dir, value) {
  if (!value) return '';
  if (isExternal(value)) return value;
  const m = /^([^?#]*)([?#][\s\S]*)?$/.exec(value);
  const pathPart = m ? m[1] : value;
  const suffix = (m && m[2]) || '';
  if (pathPart.startsWith('/')) {
    return toCanonicalGameUrl(normalizePosix(pathPart).replace(/^\/+/, '')) + suffix;
  }
  return toCanonicalGameUrl(normalizePosix(`${dir ? `${dir}/` : ''}${pathPart}`)) + suffix;
}

function normalizeRepoUrl(url) {
  if (!url) return '';
  let u = String(url).trim();
  const ssh = /^git@([^:]+):(.+?)(?:\.git)?$/i.exec(u);
  if (ssh) u = `https://${ssh[1]}/${ssh[2]}`;
  return u.replace(/\.git$/i, '').replace(/\/+$/, '');
}

/* ── Application State ── */
let ALL_GAMES = [];
let FILTERED_GAMES = [];
let GENRE_GROUPS = [{ id: 'all', label: 'All Games' }];
let CURRENT_GAME = null;
let ACTIVE_GENRE = 'all';
let SEARCH_QUERY = '';
let stage = null;
const README_CACHE = new Map();

/* Lightbox / Showcase state */
let modalGame = null;
let modalShotIndex = 0;

/* ── DOM Elements ── */
const dom = {};

function cacheDom() {
  dom.canvas = $('#arcadeCanvas');
  dom.stageWrap = $('#arcadeStage');
  dom.prevBtn = $('#btnPrevGame');
  dom.nextBtn = $('#btnNextGame');
  dom.hudCard = $('#playDeck');
  dom.hudLogo = $('#deckLogo');
  dom.hudGenre = $('#deckGenre');
  dom.hudExternal = $('#deckExternal');
  dom.hudCounter = $('#deckCounter');
  dom.hudTitle = $('#deckTitle');
  dom.hudPitch = $('#deckPitch');
  dom.hudPlay = $('#deckPlay');
  dom.hudPage = $('#deckPage');
  dom.hudDetails = $('#deckDetails');
  dom.hudShots = $('#deckShots');
  dom.hudSeries = $('#deckSeries');
  dom.hudShare = $('#deckShare');
  dom.filmstrip = $('#filmstrip');

  // Top nav controls
  dom.searchBtn = $('#openLibraryBtn');
  dom.randomBtn = $('#randomGame');
  dom.shareSiteBtn = $('#shareSite');
  dom.settingsToggle = $('#settingsToggle');
  dom.settingsMenu = $('#settingsMenu');
  dom.aboutToggle = $('#aboutToggle');
  dom.aboutMenu = $('#aboutMenu');
  dom.genreStrip = $('#genreStrip');
  dom.gestureHint = $('#gestureHint');

  // All-Games Visual Library Drawer
  dom.drawer = $('#libraryDrawer');
  dom.drawerClose = $('#libraryClose');
  dom.drawerSearch = $('#librarySearch');
  dom.drawerGenres = $('#libraryGenres');
  dom.drawerGrid = $('#libraryGrid');
  dom.drawerCount = $('#libraryCount');

  // Showcase Modal (Video / Screenshots / Demo Series / README Docs)
  dom.modal = $('#showcaseModal');
  dom.modalClose = $('#showcaseClose');
  dom.modalLogo = $('#showcaseLogo');
  dom.modalTitle = $('#showcaseTitle');
  dom.modalGenre = $('#showcaseGenre');
  dom.modalPlay = $('#showcasePlay');
  dom.modalPage = $('#showcasePage');
  dom.modalShare = $('#showcaseShare');
  dom.modalRepo = $('#showcaseRepo');
  dom.modalTabs = $('#showcaseTabs');
  dom.modalBody = $('#showcaseBody');

  // Toast
  dom.toast = $('#arcadeToast');
}

let toastTimer = null;
function showToast(msg) {
  if (!dom.toast) return;
  dom.toast.textContent = msg;
  dom.toast.hidden = false;
  dom.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.classList.remove('is-visible');
    setTimeout(() => {
      dom.toast.hidden = true;
    }, 240);
  }, 2400);
}

/* ── Share Helper ── */
async function shareUrl(title, text, url) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    showToast('Link copied to clipboard!');
  } catch {
    /* user cancelled */
  }
}

function getLaunchHref(game) {
  if (!game || !game.href) return '#';
  if (!game.external) return game.href;
  const settings = window.CognotikSettings;
  if (settings && typeof settings.decorateExternalHref === 'function') {
    return settings.decorateExternalHref(game.href);
  }
  return game.href;
}

function launchGame(game) {
  if (!game || !game.href) return;
  const href = getLaunchHref(game);
  if (game.external) {
    window.open(href, '_blank', 'noopener,noreferrer');
  } else {
    window.location.href = href;
  }
}

/* ── Merge manifest.json + media-index.json ── */
async function loadCatalog() {
  const [manifestRes, mediaRes] = await Promise.all([
    fetch(MANIFEST_URL),
    fetch(MEDIA_INDEX_URL).catch(() => null),
  ]);
  if (!manifestRes.ok) throw new Error(`Manifest load failed: ${manifestRes.status}`);
  const manifest = await manifestRes.json();
  const mediaIndex = mediaRes && mediaRes.ok ? await mediaRes.json() : { games: {} };
  const mediaMap = mediaIndex.games || {};

  const rawEntries = (manifest.entries || []).filter((e) => !e.category || e.category === 'game');

  const fallbackColors = ['#00e5ff', '#ff3e9d', '#ffbe0b', '#3ee69a', '#a86bff', '#ff6b4a'];

  ALL_GAMES = rawEntries.map((raw, i) => {
    const dir = raw.dir || '';
    const extra = mediaMap[raw.id] || {};
    const video = extra.video || (raw.video ? resolveRef(dir, raw.video) : '');
    const thumbnail = raw.thumbnail ? resolveRef(dir, raw.thumbnail) : '';
    const readme = raw.readme ? resolveRef(dir, raw.readme) : '';
    const demoSeries = raw.demoSeries ? resolveRef(dir, raw.demoSeries) : '';
    const display = raw.display ? resolveRef(dir, raw.display) : extra.display || '';
    const href = resolveRef(dir, raw.href);

    let screenshots = Array.isArray(extra.screenshots) ? extra.screenshots : [];
    if (!screenshots.length && Array.isArray(raw.screenshots)) {
      screenshots = raw.screenshots
        .map((s) => {
          const rawSrc = typeof s === 'string' ? s : s?.src;
          if (!rawSrc) return null;
          return {
            src: resolveRef(dir, rawSrc),
            caption: (typeof s === 'object' && s.caption) || '',
            episode: (typeof s === 'object' && s.episode) || '',
          };
        })
        .filter(Boolean);
    }

    const tags = Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t).trim()).filter(Boolean)
      : [];

    return {
      id: raw.id,
      title: raw.title || raw.id,
      icon: raw.icon || '★',
      pitch: raw.pitch || '',
      tagline: extra.tagline || '',
      genre: extra.genre || tags[0] || 'Arcade',
      tags,
      color: extra.color || fallbackColors[i % fallbackColors.length],
      launchLabel: raw.launchLabel || `Play ${raw.title || raw.id}`,
      href,
      landingHref: landingPageHref(raw),
      external: isExternal(href),
      thumbnail,
      video,
      display,
      readme,
      demoSeries,
      screenshots,
      episodes: Array.isArray(extra.episodes) ? extra.episodes : [],
      repoUrl: raw.repo?.url ? normalizeRepoUrl(raw.repo.url) : '',
      order: Number.isFinite(raw.order) ? raw.order : Number.MAX_SAFE_INTEGER,
    };
  });

  GENRE_GROUPS = buildGenreGroups(ALL_GAMES);
  emitStructuredData(ALL_GAMES);
}

/* ── Emit SEO ItemList JSON-LD ── */
function emitStructuredData(games) {
  try {
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Cognotik Games Arcade',
      numberOfItems: games.length,
      itemListElement: games.map((g, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: g.title,
        description: g.pitch,
        url: new URL(g.landingHref || g.href, window.location.href).href,
      })),
    };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(ld);
    document.head.appendChild(script);
  } catch {
    /* ignore */
  }
}

/* ── Update Bottom Play Deck HUD for Focused Game ── */
function updateHUD(game, index, total) {
  if (!game) return;
  CURRENT_GAME = game;

  // Set CSS custom property for game's neon accent across the HUD
  document.documentElement.style.setProperty('--game-accent', game.color);

  if (dom.hudLogo) {
    dom.hudLogo.src = game.thumbnail || 'icon.png';
    dom.hudLogo.alt = `${game.title} logo`;
  }
  if (dom.hudGenre) dom.hudGenre.textContent = game.genre;
  if (dom.hudExternal) dom.hudExternal.hidden = !game.external;
  if (dom.hudCounter) dom.hudCounter.textContent = `${index + 1} / ${total}`;
  if (dom.hudTitle) dom.hudTitle.textContent = game.title;
  if (dom.hudPitch) dom.hudPitch.textContent = game.pitch;

  if (dom.hudPlay) {
    dom.hudPlay.href = getLaunchHref(game);
    if (game.external) {
      dom.hudPlay.target = '_blank';
      dom.hudPlay.rel = 'noopener noreferrer';
      dom.hudPlay.innerHTML = '<span aria-hidden="true">↗</span><span>OPEN EXTERNAL</span>';
      dom.hudPlay.setAttribute('aria-label', `${game.launchLabel} (external site, separate PWA)`);
    } else {
      dom.hudPlay.removeAttribute('target');
      dom.hudPlay.removeAttribute('rel');
      dom.hudPlay.innerHTML = '<span aria-hidden="true">▶</span><span>PLAY NOW</span>';
      dom.hudPlay.setAttribute('aria-label', game.launchLabel);
    }
  }

  if (dom.hudPage) {
    dom.hudPage.href = game.landingHref;
    dom.hudPage.setAttribute('aria-label', `Standalone landing page for ${game.title}`);
  }

  if (dom.hudShots) {
    const count = game.screenshots.length;
    dom.hudShots.hidden = count === 0;
    dom.hudShots.querySelector('.btn-badge').textContent = count;
  }

  if (dom.hudSeries) {
    dom.hudSeries.hidden = !game.demoSeries;
  }

  // Highlight active item in filmstrip and gently center it
  if (dom.filmstrip) {
    const items = $$('.film-item', dom.filmstrip);
    items.forEach((btn) => {
      const active = btn.dataset.gameId === game.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'true' : 'false');
      if (active) {
        btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
  }

  // Update URL query param silently so games are deep-linkable
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('game', game.id);
    url.searchParams.delete('random');
    window.history.replaceState(null, '', url.toString());
  } catch {
    /* ignore */
  }
}

/* ── Render Bottom Logo Filmstrip Dock ── */
function renderFilmstrip(games) {
  if (!dom.filmstrip) return;
  dom.filmstrip.innerHTML = games
    .map(
      (g, i) => `
      <button
        type="button"
        class="film-item${CURRENT_GAME?.id === g.id ? ' is-active' : ''}${g.external ? ' is-external' : ''}"
        data-game-id="${escapeHtml(g.id)}"
        data-index="${i}"
        ${g.external ? 'data-external="true"' : ''}
        style="--item-accent:${escapeHtml(g.color)}"
        title="${escapeHtml(g.title)} — ${escapeHtml(g.genre)}${g.external ? ' (External site · Separate PWA)' : ''}"
        aria-label="${escapeHtml(g.title)}${g.external ? ' (external site)' : ''}"
      >
        <img ${CURRENT_GAME?.id === g.id ? `src="${escapeHtml(g.thumbnail)}"` : `data-src="${escapeHtml(g.thumbnail)}"`} alt="" loading="lazy" decoding="async" />
        <span class="film-label">${escapeHtml(g.title)}</span>
        ${g.external ? '<span class="film-ext-badge" title="External site · Separate PWA" aria-hidden="true">↗</span>' : g.video ? '<span class="film-dot" title="Has gameplay video"></span>' : ''}
      </button>`
    )
    .join('');

  $$('.film-item', dom.filmstrip).forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.gameId;
      if (stage) {
        stage.focusById(id);
      } else {
        const idx = FILTERED_GAMES.findIndex((g) => g.id === id);
        if (idx >= 0) updateHUD(FILTERED_GAMES[idx], idx, FILTERED_GAMES.length);
      }
    });
  });

  // Lazily hydrate filmstrip logos only as they approach the visible horizontal scroll window
  const lazyImgs = $$('img[data-src]', dom.filmstrip);
  if (lazyImgs.length) {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const img = entry.target;
            if (img.dataset.src) {
              img.src = img.dataset.src;
              delete img.dataset.src;
            }
            io.unobserve(img);
          }
        },
        { root: dom.filmstrip, rootMargin: '120px' }
      );
      lazyImgs.forEach((img) => io.observe(img));
    } else {
      lazyImgs.forEach((img) => {
        img.src = img.dataset.src;
        delete img.dataset.src;
      });
    }
  }
}

/* ── Genre / Tag Filter Strip (derived dynamically from entry.json tags) ── */
const PREFERRED_TAG_ORDER = [
  '3D & Voxel',
  'Puzzle & Math',
  'Arcade & Rhythm',
  'Strategy',
  'Educational',
  'Word',
  'Creative & Sandbox',
];

function slugifyTag(tag) {
  return String(tag || '')
    .toLowerCase()
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildGenreGroups(games) {
  const tagMap = new Map();
  for (const g of games) {
    for (const tag of g.tags || []) {
      const id = slugifyTag(tag);
      if (!id || id === 'all') continue;
      if (!tagMap.has(id)) tagMap.set(id, tag);
    }
  }

  const preferredRank = new Map(PREFERRED_TAG_ORDER.map((label, idx) => [slugifyTag(label), idx]));
  const entries = Array.from(tagMap.entries()).sort(([idA, labelA], [idB, labelB]) => {
    const rA = preferredRank.has(idA) ? preferredRank.get(idA) : Number.MAX_SAFE_INTEGER;
    const rB = preferredRank.has(idB) ? preferredRank.get(idB) : Number.MAX_SAFE_INTEGER;
    if (rA !== rB) return rA - rB;
    return labelA.localeCompare(labelB);
  });

  return [
    { id: 'all', label: 'All Games' },
    ...entries.map(([id, label]) => ({
      id,
      label,
      match: (g) => (g.tags || []).some((t) => slugifyTag(t) === id),
    })),
  ];
}

function applyFilter(genreId = ACTIVE_GENRE, query = SEARCH_QUERY, focusId = null) {
  ACTIVE_GENRE = genreId;
  SEARCH_QUERY = query;

  const group = GENRE_GROUPS.find((x) => x.id === genreId) || GENRE_GROUPS[0];
  const q = query.trim().toLowerCase();

  FILTERED_GAMES = ALL_GAMES.filter((g) => {
    if (group.match && !group.match(g)) return false;
    if (q) {
      const hay =
        `${g.title} ${g.genre} ${(g.tags || []).join(' ')} ${g.tagline} ${g.pitch}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!FILTERED_GAMES.length) {
    FILTERED_GAMES = [...ALL_GAMES];
    showToast('No games matched — showing all games.');
  }

  renderFilmstrip(FILTERED_GAMES);
  if (dom.drawer && !dom.drawer.hidden) {
    renderLibraryGrid();
  }

  // Update active genre pills in both main bar and drawer
  $$('[data-genre-filter]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.genreFilter === ACTIVE_GENRE);
  });

  const targetId =
    focusId ||
    (CURRENT_GAME && FILTERED_GAMES.some((g) => g.id === CURRENT_GAME.id)
      ? CURRENT_GAME.id
      : FILTERED_GAMES[0].id);

  if (stage) {
    stage.setGames(FILTERED_GAMES, targetId);
  } else {
    const idx = Math.max(
      0,
      FILTERED_GAMES.findIndex((g) => g.id === targetId)
    );
    updateHUD(FILTERED_GAMES[idx], idx, FILTERED_GAMES.length);
  }
}

function renderGenreChips() {
  const html = GENRE_GROUPS.map(
    (g) => `
      <button
        type="button"
        class="genre-pill${g.id === ACTIVE_GENRE ? ' is-active' : ''}"
        data-genre-filter="${escapeHtml(g.id)}"
      >
        ${escapeHtml(g.label)}
      </button>`
  ).join('');

  if (dom.genreStrip) dom.genreStrip.innerHTML = html;
  if (dom.drawerGenres) dom.drawerGenres.innerHTML = html;

  $$('[data-genre-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFilter(btn.dataset.genreFilter, SEARCH_QUERY);
    });
  });
}

/* ── All-Games Visual Library Drawer (2D Grid + Search + Media Badges) ── */
function openLibraryDrawer(focusSearch = false) {
  if (!dom.drawer) return;
  dom.drawer.hidden = false;
  requestAnimationFrame(() => dom.drawer.classList.add('is-open'));
  document.body.classList.add('modal-open');
  renderLibraryGrid();
  if (focusSearch && dom.drawerSearch) {
    setTimeout(() => dom.drawerSearch.focus(), 60);
  }
}

function closeLibraryDrawer() {
  if (!dom.drawer) return;
  dom.drawer.classList.remove('is-open');
  document.body.classList.remove('modal-open');
  setTimeout(() => {
    if (!dom.drawer.classList.contains('is-open')) dom.drawer.hidden = true;
  }, 220);
}

function renderLibraryGrid() {
  if (!dom.drawerGrid) return;
  const q = (dom.drawerSearch?.value || '').trim().toLowerCase();
  const group = GENRE_GROUPS.find((x) => x.id === ACTIVE_GENRE) || GENRE_GROUPS[0];

  const list = ALL_GAMES.filter((g) => {
    if (group.match && !group.match(g)) return false;
    if (q) {
      const hay =
        `${g.title} ${g.genre} ${(g.tags || []).join(' ')} ${g.tagline} ${g.pitch}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (dom.drawerCount) {
    dom.drawerCount.textContent = `${list.length} of ${ALL_GAMES.length} games`;
  }

  if (!list.length) {
    dom.drawerGrid.innerHTML = `<div class="lib-empty">No games match "${escapeHtml(q)}". Try another term!</div>`;
    return;
  }

  dom.drawerGrid.innerHTML = list
    .map((g) => {
      const bgShot = g.screenshots[0]?.src || '';
      const badges = [];
      if (g.external) badges.push('<span class="lib-card-badge-ext">External · PWA ↗</span>');
      if (g.video) badges.push('<span>▶ Video</span>');
      if (g.episodes.length) badges.push(`<span>🎞 ${g.episodes.length} Ep</span>`);
      else if (g.screenshots.length) badges.push(`<span>📷 ${g.screenshots.length}</span>`);
      const launchHref = getLaunchHref(g);
      const extAttrs = g.external
        ? ' target="_blank" rel="noopener noreferrer" title="Opens external site (separate PWA) in a new tab"'
        : '';

      return `
        <article class="lib-card${g.external ? ' is-external' : ''}" style="--card-accent:${escapeHtml(g.color)}" data-game-id="${escapeHtml(g.id)}"${g.external ? ' data-external="true"' : ''}>
          <div class="lib-card-media">
            ${bgShot ? `<img class="lib-card-bg" src="${escapeHtml(bgShot)}" alt="" loading="lazy" decoding="async" />` : ''}
            <img class="lib-card-logo" src="${escapeHtml(g.thumbnail)}" alt="${escapeHtml(g.title)}" loading="lazy" decoding="async" />
            <div class="lib-card-badges">${badges.join('')}</div>
          </div>
          <div class="lib-card-body">
            <div class="lib-card-meta">${escapeHtml(g.genre)}${g.external ? ' · External Site' : ''}</div>
            <h3 class="lib-card-title"><a href="${escapeHtml(g.landingHref)}" title="Open standalone game landing page">${escapeHtml(g.title)}</a></h3>
            <p class="lib-card-pitch">${escapeHtml(g.pitch)}</p>
          </div>
          <div class="lib-card-actions">
            <a class="lib-btn-play" href="${escapeHtml(launchHref)}"${extAttrs}>${g.external ? '↗ External' : '▶ Play'}</a>
            <a class="lib-btn-page" href="${escapeHtml(g.landingHref)}" title="Open standalone game landing page">Page ↗</a>
            <button type="button" class="lib-btn-focus" data-action="focus">3D View</button>
            <button type="button" class="lib-btn-info" data-action="showcase" title="Media &amp; Docs">Docs</button>
          </div>
        </article>`;
    })
    .join('');

  $$('.lib-card', dom.drawerGrid).forEach((card) => {
    const id = card.dataset.gameId;
    card.querySelector('[data-action="focus"]')?.addEventListener('click', () => {
      closeLibraryDrawer();
      if (stage) stage.focusById(id);
    });
    card.querySelector('[data-action="showcase"]')?.addEventListener('click', () => {
      const g = ALL_GAMES.find((x) => x.id === id);
      closeLibraryDrawer();
      if (g) openShowcaseModal(g, 'overview');
    });
  });
}

/* ── Rich Media & Documentation Showcase Modal ── */
async function loadReadmeHtml(game) {
  if (!game.readme) return '<p class="showcase-empty">Launch the game to dive right in!</p>';
  if (README_CACHE.has(game.readme)) return README_CACHE.get(game.readme);

  const promise = fetch(game.readme)
    .then((r) => (r.ok ? r.text() : ''))
    .then((md) => {
      if (!md) return '<p class="showcase-empty">Documentation unavailable.</p>';
      if (window.marked?.parse) {
        return window.marked.parse(md);
      }
      return `<pre>${escapeHtml(md)}</pre>`;
    })
    .catch(() => '<p class="showcase-empty">Could not load documentation.</p>');

  README_CACHE.set(game.readme, promise);
  return promise;
}

function openShowcaseModal(game, initialTab = 'auto', startShotIdx = 0) {
  if (!game || !dom.modal) return;
  modalGame = game;
  modalShotIndex = startShotIdx;

  dom.modal.style.setProperty('--game-accent', game.color);
  dom.modalLogo.src = game.thumbnail || 'icon.png';
  dom.modalLogo.alt = game.title;
  dom.modalTitle.textContent = game.title;
  dom.modalGenre.textContent = `${game.genre}${game.tagline ? ` · ${game.tagline}` : ''}${game.external ? ' · External Site (Separate PWA)' : ''}`;
  dom.modalPlay.href = getLaunchHref(game);
  if (game.external) {
    dom.modalPlay.target = '_blank';
    dom.modalPlay.rel = 'noopener noreferrer';
    dom.modalPlay.textContent = '↗ Open External';
  } else {
    dom.modalPlay.removeAttribute('target');
    dom.modalPlay.removeAttribute('rel');
    dom.modalPlay.textContent = '▶ Play';
  }

  if (dom.modalPage) {
    dom.modalPage.href = game.landingHref;
    dom.modalPage.setAttribute('aria-label', `Standalone landing page for ${game.title}`);
  }

  if (dom.modalRepo) {
    if (game.repoUrl) {
      dom.modalRepo.href = game.repoUrl;
      dom.modalRepo.hidden = false;
    } else {
      dom.modalRepo.hidden = true;
    }
  }

  // Build available tabs dynamically from the game's prepared media
  const tabs = [];
  if (game.video) tabs.push({ id: 'video', label: '🎬 Gameplay Video' });
  if (game.screenshots.length)
    tabs.push({ id: 'screenshots', label: `📷 Screenshots (${game.screenshots.length})` });
  if (game.demoSeries)
    tabs.push({ id: 'series', label: `🎞 Demo Series (${game.episodes.length || 'Interactive'})` });
  tabs.push({ id: 'docs', label: '📖 Docs & Guide' });

  let chosen = initialTab;
  if (chosen === 'auto' || chosen === 'overview' || !tabs.some((t) => t.id === chosen)) {
    chosen = tabs[0].id;
  }

  dom.modalTabs.innerHTML = tabs
    .map(
      (t) => `
      <button type="button" class="showcase-tab${t.id === chosen ? ' is-active' : ''}" data-tab="${t.id}">
        ${escapeHtml(t.label)}
      </button>`
    )
    .join('');

  $$('.showcase-tab', dom.modalTabs).forEach((btn) => {
    btn.addEventListener('click', () => renderShowcaseTab(btn.dataset.tab));
  });

  dom.modal.hidden = false;
  requestAnimationFrame(() => dom.modal.classList.add('is-open'));
  document.body.classList.add('modal-open');
  stage?.playChimeSfx?.();

  renderShowcaseTab(chosen);
}

async function renderShowcaseTab(tabId) {
  if (!modalGame || !dom.modalBody) return;
  const game = modalGame;

  $$('.showcase-tab', dom.modalTabs).forEach((b) => {
    b.classList.toggle('is-active', b.dataset.tab === tabId);
  });

  if (tabId === 'video') {
    const poster = game.screenshots[0]?.src || '';
    dom.modalBody.innerHTML = `
      <div class="showcase-video-wrap">
        <video
          class="showcase-video"
          src="${escapeHtml(game.video)}"
          ${poster ? `poster="${escapeHtml(poster)}"` : ''}
          controls
          autoplay
          playsinline
          loop
        ></video>
        <p class="showcase-pitch-bar">${escapeHtml(game.pitch)}</p>
      </div>`;
    return;
  }

  if (tabId === 'screenshots') {
    const shots = game.screenshots;
    if (!shots.length) {
      dom.modalBody.innerHTML = '<p class="showcase-empty">No screenshots available.</p>';
      return;
    }
    modalShotIndex = Math.max(0, Math.min(modalShotIndex, shots.length - 1));
    const cur = shots[modalShotIndex];

    dom.modalBody.innerHTML = `
      <div class="showcase-gallery">
        <div class="gallery-stage">
          <button type="button" class="gallery-nav gallery-prev" id="galPrev" aria-label="Previous screenshot">‹</button>
          <img class="gallery-main" id="galMain" src="${escapeHtml(cur.src)}" alt="${escapeHtml(cur.caption || game.title)}" decoding="async" />
          <button type="button" class="gallery-nav gallery-next" id="galNext" aria-label="Next screenshot">›</button>
        </div>
        <div class="gallery-caption" id="galCaption">
          <span class="gallery-count">${modalShotIndex + 1} / ${shots.length}</span>
          <span>${escapeHtml(cur.caption || cur.episode || game.title)}</span>
        </div>
        <div class="gallery-thumbs" id="galThumbs">
          ${shots
            .map(
              (s, i) => `
            <button type="button" class="gallery-thumb${i === modalShotIndex ? ' is-active' : ''}" data-shot="${i}">
              <img src="${escapeHtml(s.src)}" alt="" loading="lazy" decoding="async" />
            </button>`
            )
            .join('')}
        </div>
      </div>`;

    const setShot = (nextIdx) => {
      modalShotIndex = ((nextIdx % shots.length) + shots.length) % shots.length;
      const item = shots[modalShotIndex];
      const mainImg = $('#galMain', dom.modalBody);
      const cap = $('#galCaption', dom.modalBody);
      if (mainImg) {
        mainImg.src = item.src;
        mainImg.alt = item.caption || game.title;
      }
      if (cap) {
        cap.innerHTML = `<span class="gallery-count">${modalShotIndex + 1} / ${shots.length}</span><span>${escapeHtml(item.caption || item.episode || game.title)}</span>`;
      }
      $$('.gallery-thumb', dom.modalBody).forEach((t, ti) => {
        t.classList.toggle('is-active', ti === modalShotIndex);
        if (ti === modalShotIndex)
          t.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      });
    };

    $('#galPrev', dom.modalBody)?.addEventListener('click', () => setShot(modalShotIndex - 1));
    $('#galNext', dom.modalBody)?.addEventListener('click', () => setShot(modalShotIndex + 1));
    $$('.gallery-thumb', dom.modalBody).forEach((t) => {
      t.addEventListener('click', () => setShot(Number(t.dataset.shot)));
    });
    return;
  }

  if (tabId === 'series') {
    dom.modalBody.innerHTML = `
      <div class="showcase-iframe-wrap">
        <div class="showcase-iframe-bar">
          <span>Narrated Demo Series &amp; Episode Walkthroughs</span>
          <a href="${escapeHtml(game.demoSeries)}" target="_blank" rel="noopener">Open full screen ↗</a>
        </div>
        <iframe
          class="showcase-iframe"
          src="${escapeHtml(game.demoSeries)}"
          title="${escapeHtml(game.title)} — Narrated Demo Series"
          loading="lazy"
        ></iframe>
      </div>`;
    return;
  }

  if (tabId === 'docs') {
    dom.modalBody.innerHTML =
      '<div class="showcase-docs"><p class="showcase-loading">Loading documentation…</p></div>';
    const html = await loadReadmeHtml(game);
    if (modalGame?.id !== game.id) return;
    dom.modalBody.innerHTML = `<div class="showcase-docs markdown-body">${html}</div>`;
  }
}

function closeShowcaseModal() {
  if (!dom.modal) return;
  // Stop any playing video inside modal
  const vid = dom.modal.querySelector('video');
  if (vid) {
    try {
      vid.pause();
    } catch {
      /* ignore */
    }
  }
  dom.modal.classList.remove('is-open');
  document.body.classList.remove('modal-open');
  setTimeout(() => {
    if (!dom.modal.classList.contains('is-open')) {
      dom.modal.hidden = true;
      dom.modalBody.innerHTML = '';
    }
  }, 220);
  modalGame = null;
}

/* ── Keyboard Arcade Controls ── */
function bindKeyboard() {
  window.addEventListener('keydown', (e) => {
    const inInput =
      document.activeElement &&
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);

    if (e.key === 'Escape') {
      if (closeActivePopout(true)) {
        return;
      }
      if (dom.modal && !dom.modal.hidden) {
        closeShowcaseModal();
        return;
      }
      if (dom.drawer && !dom.drawer.hidden) {
        closeLibraryDrawer();
        return;
      }
    }

    // Lightbox arrow navigation when Screenshots tab is open
    if (dom.modal && !dom.modal.hidden) {
      if (e.key === 'ArrowLeft') $('#galPrev')?.click();
      if (e.key === 'ArrowRight') $('#galNext')?.click();
      return;
    }

    if (inInput) return;

    if (
      e.key === 't' &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !document.body.classList.contains('modal-open')
    ) {
      e.preventDefault();
      togglePopout('settings', true);
      return;
    }

    // Do not hijack Space/Enter/Arrow navigation while a top-nav popout is open
    if (isAnyPopoutOpen()) return;

    if (e.key === '/') {
      e.preventDefault();
      openLibraryDrawer(true);
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      stage?.step(-1);
      hideGestureHint();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      stage?.step(1);
      hideGestureHint();
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (CURRENT_GAME && !dom.drawer?.classList.contains('is-open')) {
        e.preventDefault();
        stage?.playLaunchSfx?.();
        launchGame(CURRENT_GAME);
      }
    } else if (e.key === 'i' || e.key === 'I') {
      if (CURRENT_GAME) openShowcaseModal(CURRENT_GAME, 'auto');
    } else if (e.key === 'r' || e.key === 'R') {
      triggerRandomSpin();
    }
  });
}

function hideGestureHint() {
  if (dom.gestureHint && !dom.gestureHint.classList.contains('is-hidden')) {
    dom.gestureHint.classList.add('is-hidden');
  }
}

/* ── Top Nav Popouts (Settings / About) ── */
function getPopoutPair(name) {
  if (name === 'settings') return { toggle: dom.settingsToggle, menu: dom.settingsMenu };
  if (name === 'about') return { toggle: dom.aboutToggle, menu: dom.aboutMenu };
  return { toggle: null, menu: null };
}

function closePopout(name, refocus = false) {
  const { toggle, menu } = getPopoutPair(name);
  if (!toggle || !menu || menu.hidden) return false;
  menu.hidden = true;
  toggle.setAttribute('aria-expanded', 'false');
  if (refocus) toggle.focus();
  return true;
}

function closeActivePopout(refocus = false) {
  const closedSettings = closePopout('settings', refocus);
  const closedAbout = closePopout('about', refocus && !closedSettings);
  return closedSettings || closedAbout;
}

function isAnyPopoutOpen() {
  return Boolean(
    (dom.settingsMenu && !dom.settingsMenu.hidden) || (dom.aboutMenu && !dom.aboutMenu.hidden)
  );
}

function openPopout(name, focusFirst = false) {
  const other = name === 'settings' ? 'about' : 'settings';
  closePopout(other, false);
  const { toggle, menu } = getPopoutPair(name);
  if (!toggle || !menu) return;
  menu.hidden = false;
  toggle.setAttribute('aria-expanded', 'true');
  if (focusFirst) {
    const first = menu.querySelector('button:not([hidden]), a[href]');
    first?.focus();
  }
}

function togglePopout(name, focusFirst = false) {
  const { menu } = getPopoutPair(name);
  if (!menu) return;
  if (menu.hidden) openPopout(name, focusFirst);
  else closePopout(name, focusFirst);
}

function bindNavPopouts() {
  dom.settingsToggle?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    togglePopout('settings', false);
  });
  dom.aboutToggle?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    togglePopout('about', false);
  });

  // Outside click closes whichever popout is open
  document.addEventListener('click', (ev) => {
    const target = ev.target;
    if (dom.settingsMenu && !dom.settingsMenu.hidden) {
      if (!dom.settingsMenu.contains(target) && !dom.settingsToggle?.contains(target)) {
        closePopout('settings', false);
      }
    }
    if (dom.aboutMenu && !dom.aboutMenu.hidden) {
      if (!dom.aboutMenu.contains(target) && !dom.aboutToggle?.contains(target)) {
        closePopout('about', false);
      }
    }
  });
}

function triggerRandomSpin() {
  if (stage) {
    hideGestureHint();
    const landed = stage.spinRandom();
    if (landed) showToast(`Spinning the arcade…`);
  } else {
    const internal = ALL_GAMES.filter((g) => !g.external);
    if (internal.length) {
      const pick = internal[Math.floor(Math.random() * internal.length)];
      window.location.href = pick.href;
    }
  }
}

/* ── Boot Everything ── */
async function boot() {
  cacheDom();

  try {
    await loadCatalog();
  } catch (err) {
    console.error('[arcade-gateway] Failed to load catalog:', err);
    showToast('Could not load games catalog.');
    return;
  }

  renderGenreChips();

  // Check URL params (?game=<id>, ?q=<search>, ?tag=<slug>, ?random=1)
  const params = new URLSearchParams(window.location.search);
  const initialGameId = params.get('game');
  const initialQuery = params.get('q') || '';
  const initialTagParam = params.get('tag');
  const initialFilter =
    initialTagParam && GENRE_GROUPS.some((g) => g.id === slugifyTag(initialTagParam))
      ? slugifyTag(initialTagParam)
      : 'all';
  const wantRandom = params.get('random') === '1';

  // Mount Three.js 3D Stage
  stage = createArcadeStage(dom.canvas, {
    onFocusChange(game, idx, total) {
      updateHUD(game, idx, total);
    },
    onSelectFocused(game) {
      if (game) launchGame(game);
    },
    onSatelliteClick(gameId, shotIndex) {
      const g = ALL_GAMES.find((x) => x.id === gameId);
      if (g) openShowcaseModal(g, 'screenshots', shotIndex);
    },
    onRandomLand(game) {
      if (game) showToast(`🎲 Landed on ${game.title}!`);
    },
  });

  if (!stage) {
    // Graceful WebGL fallback: open the rich 2D Visual Library automatically
    document.body.classList.add('no-webgl');
    openLibraryDrawer(false);
  }

  applyFilter(initialFilter, initialQuery, initialGameId);

  if (wantRandom && ALL_GAMES.length) {
    setTimeout(() => triggerRandomSpin(), 400);
  }

  // Wire HUD buttons
  dom.prevBtn?.addEventListener('click', () => {
    hideGestureHint();
    stage?.step(-1);
  });
  dom.nextBtn?.addEventListener('click', () => {
    hideGestureHint();
    stage?.step(1);
  });
  dom.hudPlay?.addEventListener('click', () => {
    stage?.playLaunchSfx?.();
  });
  dom.hudDetails?.addEventListener('click', () => {
    if (CURRENT_GAME) openShowcaseModal(CURRENT_GAME, 'auto');
  });
  dom.hudShots?.addEventListener('click', () => {
    if (CURRENT_GAME) openShowcaseModal(CURRENT_GAME, 'screenshots', 0);
  });
  dom.hudSeries?.addEventListener('click', () => {
    if (CURRENT_GAME) openShowcaseModal(CURRENT_GAME, 'series');
  });
  dom.hudShare?.addEventListener('click', () => {
    if (!CURRENT_GAME) return;
    const url = new URL(`?game=${encodeURIComponent(CURRENT_GAME.id)}`, window.location.href).href;
    shareUrl(CURRENT_GAME.title, CURRENT_GAME.pitch, url);
  });

  // Top nav buttons
  dom.searchBtn?.addEventListener('click', () => {
    closeActivePopout(false);
    openLibraryDrawer(false);
  });
  dom.randomBtn?.addEventListener('click', () => {
    closeActivePopout(false);
    triggerRandomSpin();
  });
  dom.shareSiteBtn?.addEventListener('click', () => {
    closePopout('about', false);
    shareUrl(
      'Cognotik Games',
      'Original browser games — puzzles, strategy, and arcade toys.',
      window.location.origin + window.location.pathname
    );
  });
  bindNavPopouts();

  // Drawer events
  dom.drawerClose?.addEventListener('click', closeLibraryDrawer);
  dom.drawer?.addEventListener('click', (e) => {
    if (e.target === dom.drawer) closeLibraryDrawer();
  });
  dom.drawerSearch?.addEventListener('input', () => renderLibraryGrid());

  // Showcase Modal events
  dom.modalClose?.addEventListener('click', closeShowcaseModal);
  dom.modal?.addEventListener('click', (e) => {
    if (e.target === dom.modal) closeShowcaseModal();
  });
  dom.modalShare?.addEventListener('click', () => {
    if (!modalGame) return;
    const url = new URL(`?game=${encodeURIComponent(modalGame.id)}`, window.location.href).href;
    shareUrl(modalGame.title, modalGame.pitch, url);
  });

  // Dismiss gesture hint on first drag
  dom.canvas?.addEventListener('pointerdown', hideGestureHint, { once: true });

  bindKeyboard();
  document.body.dataset.arcadeReady = '1';
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
