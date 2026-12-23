/* ============================================================
   js/project-view.js
   Shared HTML generation & interactive tab/share wiring for a
   project's detail view — used both:
     1. Embedded in the index.html modal (js/home-browse.js)
     2. Non-embedded on standalone SEO landing pages
        (scripts/generate-seo-pages.cjs + browser runtime)

   Works as a classic browser <script> (attaching globalThis.ProjectView)
   and can also be imported in Node (ESM `await import(...)`).
   ============================================================ */

(function (root, factory) {
  const api = factory();
  root.ProjectView = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const CATEGORY_META = {
    lab: {
      label: 'Laboratories',
      short: 'Labs',
      blurb: 'Extended interactive studies — each with notes on the underlying mathematics.',
    },
    game: {
      label: 'Games',
      short: 'Games',
      blurb: 'Playable sister projects built on the same browser-native tooling.',
    },
    essay: {
      label: 'Essays',
      short: 'Essays',
      blurb: 'Long-form investigations into the foundations of computational mathematics.',
    },
  };

  function escapeHtml(s) {
    return String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  }

  function stripHtml(s) {
    return String(s ?? '').replace(/<[^>]*>/g, ' ');
  }

  function isExternal(p) {
    return /^[a-z][a-z0-9+.-]*:/i.test(String(p || '')) || String(p || '').startsWith('//');
  }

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

  const GAMES_DIR_TO_SLUG = { aol: 'arcade-of-life', vocal_parkour: 'vocal-parkour' };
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

  function prefixUrl(rootPrefix, value) {
    if (!value) return '';
    if (isExternal(value) || value.startsWith('#') || value.startsWith('data:')) return value;
    const clean = value.replace(/^\/+/, '');
    return `${rootPrefix || ''}${clean}`;
  }

  function normalizeRepoUrl(url) {
    if (!url) return '';
    let u = String(url).trim();
    const ssh = /^git@([^:]+):(.+?)(?:\.git)?$/i.exec(u);
    if (ssh) u = `https://${ssh[1]}/${ssh[2]}`;
    return u.replace(/\.git$/i, '').replace(/\/+$/, '');
  }

  function repoSlug(repo) {
    if (!repo) return '';
    if (repo.slug) return repo.slug;
    const norm = normalizeRepoUrl(repo.url);
    const m = /github\.com\/([^/]+\/[^/]+)/i.exec(norm);
    return m ? m[1] : 'source';
  }

  function repoBrowseUrl(repo, subpath) {
    if (!repo || !repo.url) return '';
    const base = normalizeRepoUrl(repo.url);
    const rel = normalizePosix(subpath || repo.subpath || '');
    if (!rel) return base;
    const ref = repo.commit || repo.branch || 'HEAD';
    const verb = /bitbucket/i.test(repo.host || '') ? 'src' : 'tree';
    return `${base}/${verb}/${ref}/${rel}`;
  }

  function canonicalDirUrl(url) {
    if (!url || isExternal(url) || url.startsWith('#') || url.startsWith('data:')) return url;
    return url.replace(/\/index\.html([?#]|$)/, '/$1');
  }

  function landingPagePath(entry, companionDir) {
    const slug = entry.slug || entry.id;
    return slug ? `/${slug}/` : '';
  }

  function isEmbedFile(pathStr) {
    const clean = String(pathStr || '')
      .split(/[?#]/)[0]
      .toLowerCase();
    return clean.endsWith('.html') || clean.endsWith('.htm') || clean.endsWith('.pdf');
  }

  /**
   * Build the ordered list of tabs available for an entry.
   * Each tab: { id, label, kind: 'markdown'|'iframe', src?, html?, emptyText? }
   */
  function buildTabs(entry, opts) {
    const o = opts || {};
    const rootPrefix = o.rootPrefix || '';
    const tabs = [];

    const hasOverview = Boolean(entry.readme || o.overviewHtml);
    const hasDemoSeries = Boolean(entry.demoSeries);
    const hasPaper = Boolean(entry.paper || o.paperHtml);

    if (hasOverview || hasDemoSeries || hasPaper) {
      tabs.push({
        id: 'overview',
        label: 'Overview',
        kind: 'markdown',
        src: entry.readme ? prefixUrl(rootPrefix, entry.readme) : '',
        html:
          o.overviewHtml != null
            ? o.overviewHtml
            : entry.readme
              ? '<p class="readme-loading">Loading overview…</p>'
              : '<p class="pv-empty">Launch the project to explore it interactively.</p>',
      });
    }

    if (hasDemoSeries) {
      const src = canonicalDirUrl(prefixUrl(rootPrefix, entry.demoSeries));
      tabs.push({
        id: 'demo-series',
        label: 'Demo Series',
        kind: 'iframe',
        src,
        title: `${entry.title} — Narrated Demo Series`,
      });
    }

    if (hasPaper) {
      const src = entry.paper ? prefixUrl(rootPrefix, entry.paper) : '';
      const embed = !o.paperHtml && isEmbedFile(entry.paper);
      tabs.push({
        id: 'paper',
        label: 'Paper',
        kind: embed ? 'iframe' : 'markdown',
        src,
        title: `${entry.title} — Paper`,
        html: o.paperHtml != null ? o.paperHtml : '<p class="readme-loading">Loading paper…</p>',
      });
    }

    return tabs;
  }

  /** Render category badge, tags, demo-series badge, and source repo link. */
  function renderMeta(entry) {
    const catMeta = CATEGORY_META[entry.category] || CATEGORY_META.game;
    const parts = [
      `<span class="entry-badge is-cat-${escapeHtml(entry.category || 'game')}">${escapeHtml(
        catMeta.label
      )}</span>`,
    ];
    if (entry.demoSeries) {
      parts.push('<span class="entry-badge is-series">▤ Demo Series</span>');
    }
    if (entry.paper) {
      parts.push('<span class="entry-badge is-paper">§ Paper</span>');
    }
    if (Array.isArray(entry.tags)) {
      for (const tag of entry.tags) {
        parts.push(`<span class="entry-badge">${escapeHtml(tag)}</span>`);
      }
    }
    const src = repoBrowseUrl(entry.repo, entry.repo && entry.repo.subpath);
    if (src) {
      const ref = entry.repo.commit ? entry.repo.commit.slice(0, 7) : entry.repo.branch || '';
      parts.push(
        `<a class="modal-source" href="${escapeHtml(src)}" target="_blank" rel="noopener">
           ${escapeHtml(repoSlug(entry.repo))}${ref ? ` @ ${escapeHtml(ref)}` : ''} ↗
         </a>`
      );
    }
    return parts.join('');
  }

  /** Render the tabbed content section (Overview / Demo Series / Paper). */
  function renderTabsSection(entry, opts) {
    const o = opts || {};
    const tabs = buildTabs(entry, o);
    if (!tabs.length) return '';

    const activeId =
      o.activeTab && tabs.some((t) => t.id === o.activeTab) ? o.activeTab : tabs[0].id;
    const showTabBar = tabs.length > 1;
    const idPrefix = `pv-${escapeHtml(entry.id || 'entry')}`;

    const tabBarHtml = showTabBar
      ? `<div class="pv-tablist" role="tablist" aria-label="${escapeHtml(entry.title)} sections">
          ${tabs
            .map((t) => {
              const selected = t.id === activeId;
              return `<button type="button" class="pv-tab" role="tab"
                        id="${idPrefix}-tab-${t.id}"
                        aria-controls="${idPrefix}-panel-${t.id}"
                        aria-selected="${selected}"
                        data-pv-tab="${t.id}">
                        ${escapeHtml(t.label)}
                      </button>`;
            })
            .join('')}
        </div>`
      : `<div class="pv-section-label">Overview</div>`;

    const panelsHtml = tabs
      .map((t) => {
        const selected = t.id === activeId;
        let inner = '';
        if (t.kind === 'iframe') {
          inner = `
            <div class="pv-embed-bar">
              <span class="pv-embed-label">${escapeHtml(t.label)}</span>
              <a class="pv-embed-external" href="${escapeHtml(t.src)}" target="_blank" rel="noopener">
                Open in new tab <span aria-hidden="true">↗</span>
              </a>
            </div>
            <iframe class="pv-embed-frame"
              title="${escapeHtml(t.title || t.label)}"
              ${selected ? `src="${escapeHtml(t.src)}"` : `data-src="${escapeHtml(t.src)}"`}
              loading="lazy"></iframe>`;
        } else {
          inner = `<div class="pv-prose" data-pv-prose="${t.id}"${
            t.src ? ` data-src="${escapeHtml(t.src)}"` : ''
          }>${t.html || ''}</div>`;
        }
        return `<div class="pv-tabpanel" role="tabpanel"
                  id="${idPrefix}-panel-${t.id}"
                  aria-labelledby="${idPrefix}-tab-${t.id}"
                  data-pv-panel="${t.id}"
                  ${selected ? '' : 'hidden'}>
                  ${inner}
                </div>`;
      })
      .join('');

    return `<section class="pv-tabs" data-pv-root="${escapeHtml(entry.id || '')}">
      ${tabBarHtml}
      <div class="pv-panels">${panelsHtml}</div>
    </section>`;
  }

  /**
   * Render the project body: pitch, action buttons, and tabbed content.
   * Shared by both the index.html modal and standalone SEO landing pages.
   */
  function renderBody(entry, opts) {
    const o = opts || {};
    const rootPrefix = o.rootPrefix || '';
    const mode = o.mode || 'modal'; // 'modal' | 'page'
    const playHref = canonicalDirUrl(prefixUrl(rootPrefix, entry.href));
    const external = isExternal(entry.href);
    const playTarget = external ? ' target="_blank" rel="noopener"' : '';
    const landingHref =
      o.landingHref !== undefined
        ? o.landingHref
        : mode === 'modal'
          ? prefixUrl(rootPrefix, landingPagePath(entry, o.companionDir))
          : '';
    const videoPageHref = o.videoPageHref || '';

    const actions = [
      `<a class="entry-play is-large" data-entry-launch href="${escapeHtml(playHref)}"${playTarget}
          aria-label="${escapeHtml(entry.launchLabel || `Play ${entry.title}`)}">
         <span class="play-glyph" aria-hidden="true">▶</span> Play now
       </a>`,
      `<button type="button" class="entry-share is-wide" data-share="${escapeHtml(entry.id)}">
         <span aria-hidden="true">⇪</span> Share
       </button>`,
    ];

    if (landingHref) {
      actions.push(
        `<a class="pv-action-link" href="${escapeHtml(landingHref)}" title="Open standalone project page">
           Standalone page <span aria-hidden="true">↗</span>
         </a>`
      );
    }

    if (videoPageHref) {
      actions.push(
        `<a class="pv-action-link" href="${escapeHtml(videoPageHref)}">
           Watch video page <span aria-hidden="true">→</span>
         </a>`
      );
    }

    return `
      ${entry.pitch ? `<div class="modal-pitch">${entry.pitch}</div>` : ''}
      <div class="modal-actions">${actions.join('')}</div>
      ${renderTabsSection(entry, o)}`;
  }

  function renderEntryIconHtml(entry, opts) {
    const rootPrefix = (opts && opts.rootPrefix) || '';
    if (entry && entry.thumbnail) {
      const src = prefixUrl(rootPrefix, entry.thumbnail);
      return `<img class="entry-icon-img" src="${escapeHtml(src)}" alt="" loading="lazy" decoding="async" />`;
    }
    return escapeHtml(entry && entry.icon ? entry.icon : '·');
  }

  /**
   * Render the full non-embedded project card/view for standalone landing pages.
   * Mirrors the structure and classes of #modalCard on index.html.
   */
  function renderStandalone(entry, opts) {
    const o = opts || {};
    const rootPrefix = o.rootPrefix || '';
    const playHref = canonicalDirUrl(prefixUrl(rootPrefix, entry.href));
    const external = isExternal(entry.href);
    const playTarget = external ? ' target="_blank" rel="noopener"' : '';
    const videoSrc = entry.video ? prefixUrl(rootPrefix, entry.video) : '';
    const posterSrc = `${rootPrefix}og-image.png`;

    const mediaHtml = videoSrc
      ? `<div class="modal-media pv-page-media">
           <video controls preload="metadata" playsinline
                  poster="${escapeHtml(posterSrc)}"
                  aria-label="${escapeHtml(entry.title)} demonstration video">
             <source src="${escapeHtml(videoSrc)}" type="video/mp4" />
           </video>
         </div>`
      : '';

    return `
      <div class="pv-page-card" data-entry-id="${escapeHtml(entry.id)}"
           data-entry-title="${escapeHtml(entry.title)}"
           data-entry-href="${escapeHtml(playHref)}">
        <div class="modal-header pv-page-header">
          <div class="modal-icon${entry.thumbnail ? ' has-thumbnail' : ''}" aria-hidden="true">${renderEntryIconHtml(entry, { rootPrefix })}</div>
          <div class="modal-heads">
            <h1 class="modal-title">${escapeHtml(entry.title)}</h1>
            ${entry.subtitle ? `<p class="modal-subtitle">${escapeHtml(entry.subtitle)}</p>` : ''}
          </div>
          <a class="modal-launch" href="${escapeHtml(playHref)}"${playTarget}
             aria-label="${escapeHtml(entry.launchLabel || `Play ${entry.title}`)}">
            <span class="play-glyph" aria-hidden="true">▶</span> Play
          </a>
          <button type="button" class="modal-share" data-share="${escapeHtml(entry.id)}"
                  aria-label="Share ${escapeHtml(entry.title)}" title="Share ${escapeHtml(entry.title)}">
            <span aria-hidden="true">⇪</span>
          </button>
        </div>
        <div class="modal-meta">${renderMeta(entry)}</div>
        ${mediaHtml}
        <div class="modal-body">
          ${renderBody(entry, Object.assign({}, o, { mode: 'page' }))}
        </div>
      </div>`;
  }

  /**
   * Wire tab switching, keyboard navigation, and lazy iframe loading inside a container.
   * `opts.onActivate(tabId, panelEl)` is called whenever a tab becomes active.
   */
  function wireTabs(container, opts) {
    if (!container) return;
    const o = opts || {};
    const tablist = container.querySelector('.pv-tablist');
    const tabs = Array.from(container.querySelectorAll('[data-pv-tab]'));
    const panels = Array.from(container.querySelectorAll('[data-pv-panel]'));

    function activate(tabId, focusTab) {
      for (const tab of tabs) {
        const isTarget = tab.dataset.pvTab === tabId;
        tab.setAttribute('aria-selected', String(isTarget));
        tab.tabIndex = isTarget ? 0 : -1;
        if (isTarget && focusTab) tab.focus();
      }
      for (const panel of panels) {
        const isTarget = panel.dataset.pvPanel === tabId;
        panel.hidden = !isTarget;
        if (isTarget) {
          const iframe = panel.querySelector('iframe[data-src]');
          if (iframe && !iframe.getAttribute('src')) {
            iframe.setAttribute('src', iframe.getAttribute('data-src'));
          }
          if (typeof o.onActivate === 'function') {
            o.onActivate(tabId, panel);
          }
        }
      }
      if (o.syncUrl && typeof history !== 'undefined' && typeof URLSearchParams !== 'undefined') {
        const params = new URLSearchParams(location.search);
        if (tabId === 'overview') params.delete('tab');
        else params.set('tab', tabId);
        const qs = params.toString();
        history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
      }
    }

    if (tablist) {
      tablist.addEventListener('click', (ev) => {
        const btn = ev.target.closest('[data-pv-tab]');
        if (!btn) return;
        activate(btn.dataset.pvTab, false);
      });
      tablist.addEventListener('keydown', (ev) => {
        if (
          ev.key !== 'ArrowLeft' &&
          ev.key !== 'ArrowRight' &&
          ev.key !== 'Home' &&
          ev.key !== 'End'
        ) {
          return;
        }
        const idx = tabs.indexOf(document.activeElement);
        if (idx < 0) return;
        ev.preventDefault();
        let next = idx;
        if (ev.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (ev.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (ev.key === 'Home') next = 0;
        else if (ev.key === 'End') next = tabs.length - 1;
        activate(tabs[next].dataset.pvTab, true);
      });
    }

    // Activate initial tab (URL ?tab= override for standalone pages, or currently selected tab).
    let initial = tabs.find((t) => t.getAttribute('aria-selected') === 'true')?.dataset.pvTab;
    if (o.syncUrl && typeof URLSearchParams !== 'undefined') {
      const fromUrl = new URLSearchParams(location.search).get('tab');
      if (fromUrl && tabs.some((t) => t.dataset.pvTab === fromUrl)) initial = fromUrl;
    }
    if (initial) {
      activate(initial, false);
    } else if (panels.length && typeof o.onActivate === 'function') {
      o.onActivate(panels[0].dataset.pvPanel, panels[0]);
    }

    return { activate };
  }

  /**
   * Auto-boot standalone landing pages: wires tabs and share buttons.
   */
  function bootStandalone() {
    if (typeof document === 'undefined') return;
    const card = document.querySelector('.pv-page-card');
    if (!card) return;

    wireTabs(card, { syncUrl: true });

    const title = card.getAttribute('data-entry-title') || document.title;
    let toastTimer = null;
    const shareButtons = card.querySelectorAll('[data-share]');
    for (const btn of shareButtons) {
      btn.addEventListener('click', async () => {
        const url = location.href;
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
          let t = document.getElementById('shareToast');
          if (!t) {
            t = document.createElement('div');
            t.id = 'shareToast';
            t.className = 'share-toast';
            t.setAttribute('role', 'status');
            t.setAttribute('aria-live', 'polite');
            document.body.appendChild(t);
          }
          t.textContent = 'Link copied to clipboard';
          t.classList.add('is-visible');
          clearTimeout(toastTimer);
          toastTimer = setTimeout(() => t.classList.remove('is-visible'), 2200);
        } catch {
          window.prompt('Copy this link', url);
        }
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootStandalone, { once: true });
    } else {
      bootStandalone();
    }
  }

  return {
    CATEGORY_META,
    escapeHtml,
    stripHtml,
    isExternal,
    normalizePosix,
    resolveRef,
    prefixUrl,
    normalizeRepoUrl,
    repoSlug,
    repoBrowseUrl,
    landingPagePath,
    buildTabs,
    renderEntryIconHtml,
    renderMeta,
    renderTabsSection,
    renderBody,
    renderStandalone,
    wireTabs,
    bootStandalone,
  };
});
