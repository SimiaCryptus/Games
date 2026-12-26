#!/usr/bin/env node
/* ─────────────────────────────────────────────────────────────
   scripts/generate-seo-pages.cjs

   Builds standalone SEO-optimized landing pages from manifest.json
   using the shared js/project-view.js HTML renderer so that every
   landing page is a non-embedded project view matching index.html
   (including tabbed Overview / Demo Series / Paper views and the
   site's full theme system).

   For every entry in manifest.json it produces:
     - <out>/<id>/index.html   (standalone project landing page,
                                build-time rendered README/paper,
                                tabbed Demo Series iframe, full SEO
                                metadata, OpenGraph, Twitter, JSON-LD)
     - <out>/<id>/video.html   (when a video is declared, with
                                VideoObject structured data)

   It also emits:
     - <out>/index.html        (hub linking to all project pages)
     - <out>/sitemap.xml       (all generated URLs)

   Usage:
     node scripts/generate-seo-pages.cjs
     node scripts/generate-seo-pages.cjs --out companion --base https://games.cognotik.com
   ───────────────────────────────────────────────────────────── */

'use strict';

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { marked } = require('marked');
const { mapLocalPathToPublicKey, publicKeyToUrlPath } = require('./url-routes.cjs');

/* ── CLI args ──────────────────────────────────────────────── */

function parseArgs(argv) {
  const args = {
    root: process.cwd(),
    out: 'companion',
    base: 'https://games.cognotik.com',
    siteName: 'Cognotik Games',
    brandGlyph: '⚄',
    author: 'SimiaCryptus',
    manifest: 'manifest.json',
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') args.out = argv[++i];
    else if (a === '--base') args.base = argv[++i];
    else if (a === '--root') args.root = argv[++i];
    else if (a === '--site-name') args.siteName = argv[++i];
    else if (a === '--author') args.author = argv[++i];
    else if (a === '--manifest') args.manifest = argv[++i];
    else if (a === '--help' || a === '-h') {
      printHelp();
      process.exit(0);
    }
  }
  args.base = args.base.replace(/\/+$/, '');
  return args;
}

function printHelp() {
  console.log(`generate-seo-pages.cjs

Options:
  --root <dir>        Project root (default: cwd)
  --out <dir>         Output folder, relative to root (default: companion)
  --base <url>        Canonical base URL (default: https://games.cognotik.com)
  --site-name <str>   Site name for OG / titles (default: Cognotik Games)
  --author <str>      Author meta value (default: SimiaCryptus)
  --manifest <file>   Manifest path relative to root (default: manifest.json)
  -h, --help          Show this help`);
}

/* ── Small utilities ───────────────────────────────────────── */

function readJSONIfExists(file) {
  try {
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.warn('Warning: failed to parse', file, '-', err.message);
    return null;
  }
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function plainText(html, maxLen) {
  let t = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  if (maxLen && t.length > maxLen) {
    t = t.slice(0, maxLen - 1).replace(/\s+\S*$/, '') + '…';
  }
  return t;
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/* ── Markdown rendering (build-time) ───────────────────────── */

function rewriteRelativeLinks(html, relPrefix) {
  return html.replace(/(\s(?:src|href))=("|')([^"']+)(\2)/gi, (m, attr, q, url) => {
    if (
      /^([a-z][a-z0-9+.-]*:)?\/\//i.test(url) ||
      /^[a-z][a-z0-9+.-]*:/i.test(url) ||
      url.startsWith('/') ||
      url.startsWith('#') ||
      url.startsWith('data:')
    ) {
      return m;
    }
    return `${attr}=${q}${relPrefix}${url}${q}`;
  });
}

function configureMarked() {
  marked.setOptions({
    gfm: true,
    breaks: false,
  });
  const renderer = new marked.Renderer();
  const defaultCode = renderer.code.bind(renderer);
  renderer.code = function (code, infostring, escaped) {
    // Support both marked v12 (code, infostring) and object token signatures.
    const text = typeof code === 'object' && code !== null ? code.text : code;
    const info = typeof code === 'object' && code !== null ? code.lang : infostring;
    const lang = String(info || '')
      .trim()
      .split(/\s+/)[0];
    if (lang === 'mermaid') {
      return '<div class="mermaid">' + esc(text) + '</div>';
    }
    return defaultCode(code, infostring, escaped);
  };
  marked.use({ renderer });
}

function renderMarkdown(md) {
  const body = String(md || '').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  return marked.parse(body);
}

function isMarkdownPath(p) {
  const clean = String(p || '').split(/[?#]/)[0].toLowerCase();
  return clean.endsWith('.md') || clean.endsWith('.markdown');
}

/* ── Shared page chrome (mirrors index.html) ───────────────── */

const THEME_INIT_SCRIPT = `<script>
      (() => {
        try {
          const choice = localStorage.getItem('cognotik:theme') || 'auto';
          const dark = !window.matchMedia || matchMedia('(prefers-color-scheme: dark)').matches;
          const lightSet = new Set(['newGame', 'questLog', 'rainbowRoad', 'powerUp']);
          const resolved = choice === 'auto' ? (dark ? 'mainMenu' : 'newGame') : choice;
          const root = document.documentElement;
          root.setAttribute('data-theme', resolved);
          root.dataset.themeChoice = choice;
          root.dataset.themeScheme = lightSet.has(resolved) ? 'light' : 'dark';
        } catch (_) {
          document.documentElement.setAttribute('data-theme', 'mainMenu');
          document.documentElement.dataset.themeScheme = 'dark';
        }
      })();
    </script>`;

function headBlock({
  title,
  description,
  canonical,
  image,
  type = 'article',
  siteName,
  author,
  keywords,
  jsonLd,
  rootPrefix,
  extraHead = '',
}) {
  const metaDesc = plainText(description, 155);
  const kw = Array.isArray(keywords) ? keywords.join(', ') : keywords || '';
  return `  <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <meta name="author" content="${esc(author)}" />
    ${kw ? `<meta name="keywords" content="${esc(kw)}" />` : ''}
    <meta name="description" content="${esc(metaDesc)}" />
    <title>${esc(title)}</title>
    <link rel="canonical" href="${esc(canonical)}" />
    <meta name="theme-color" content="#0a0a14" />
    <meta name="color-scheme" content="dark light" />
    <link rel="icon" type="image/svg+xml" href="${esc(rootPrefix)}favicon.svg" />
    <link rel="icon" type="image/png" sizes="32x32" href="${esc(rootPrefix)}favicon-32.png" />
    <link rel="icon" type="image/png" href="${esc(rootPrefix)}icon.png" />
    <meta property="og:type" content="${esc(type)}" />
    <meta property="og:site_name" content="${esc(siteName)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(metaDesc)}" />
    <meta property="og:url" content="${esc(canonical)}" />
    ${image ? `<meta property="og:image" content="${esc(image)}" />` : ''}
    ${image ? `<meta property="og:image:width" content="1200" />` : ''}
    ${image ? `<meta property="og:image:height" content="630" />` : ''}
    ${image ? `<meta property="og:image:alt" content="${esc(title)}" />` : ''}
    <meta property="og:locale" content="en_US" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(metaDesc)}" />
    ${image ? `<meta name="twitter:image" content="${esc(image)}" />` : ''}
    ${image ? `<meta name="twitter:image:alt" content="${esc(title)}" />` : ''}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,800;1,9..144,400&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
    ${THEME_INIT_SCRIPT}
    <link rel="stylesheet" href="${esc(rootPrefix)}css/themes.css" />
    <link rel="stylesheet" href="${esc(rootPrefix)}css/style.css" />
    <link rel="stylesheet" href="${esc(rootPrefix)}css/home.css" />
    <link rel="stylesheet" href="${esc(rootPrefix)}css/videos.css" />
    <link rel="stylesheet" href="${esc(rootPrefix)}css/browse.css" />
    <link rel="stylesheet" href="${esc(rootPrefix)}css/theme-bridge.css" />
    <link rel="stylesheet" href="${esc(rootPrefix)}css/theme-picker.css" />
    <link rel="stylesheet" href="${esc(rootPrefix)}css/detail-nav.css" />
    <link rel="stylesheet" href="${esc(rootPrefix)}css/cognotik-ring.css" />
    ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ''}
    ${extraHead}`;
}

function backdropBlock() {
  return `<div class="aurora" aria-hidden="true">
      <div class="aurora-blob aurora-blob-1"></div>
      <div class="aurora-blob aurora-blob-2"></div>
      <div class="aurora-blob aurora-blob-3"></div>
    </div>
    <div class="grid-overlay" aria-hidden="true"></div>`;
}

function navBlock(rootPrefix, ctx, hubHref) {
  const isHub = hubHref === './';
  const switchLink = isHub
    ? `<a class="nav-pill" href="${esc(rootPrefix)}" title="Open the interactive 3D Games Arcade">
        <span aria-hidden="true">⌂</span>
        <span class="hide-mobile">Arcade</span>
      </a>`
    : `<a class="nav-pill" href="${esc(hubHref)}" title="Browse static directory of all game landing pages">
        <span aria-hidden="true">☰</span>
        <span class="hide-mobile">Directory</span>
      </a>`;
  return `<nav class="detail-nav" aria-label="Primary">
      <a class="brand" href="${esc(rootPrefix)}" aria-label="${esc(ctx.siteName)} Home">
        <span class="brand-glyph" aria-hidden="true">${esc(ctx.brandGlyph)}</span>
        <span class="brand-text">${esc(ctx.siteName)}</span>
      </a>
      <span class="spacer"></span>
      ${switchLink}
      <div class="nav-popout" id="settingsPopout">
        <button
          type="button"
          class="nav-pill nav-popout-toggle"
          id="settingsToggle"
          aria-haspopup="true"
          aria-expanded="false"
          aria-controls="settingsMenu"
          title="Audio, difficulty &amp; theme settings (T)"
        >
          <span aria-hidden="true">⚙</span>
          <span class="hide-mobile">Settings</span>
          <span class="popout-arrow" aria-hidden="true">▾</span>
        </button>
        <div
          class="nav-popout-panel nav-popout-settings"
          id="settingsMenu"
          role="dialog"
          aria-label="Arcade settings"
          hidden
        >
          <div class="popout-section">
            <p class="popout-section-title">Audio</p>
            <button
              type="button"
              class="popout-action-row"
              id="audioToggle"
              aria-pressed="false"
              title="Mute site-wide game audio"
            >
              <span class="popout-row-left">
                <span class="audio-toggle-icon" aria-hidden="true">🔊</span>
                <span class="audio-toggle-label">Sound</span>
              </span>
              <span class="audio-toggle-status" aria-hidden="true">On</span>
            </button>
          </div>
          <div class="popout-divider" aria-hidden="true"></div>
          <div class="popout-section">
            <label class="popout-section-title" for="difficultySelect">Difficulty</label>
            <select
              class="popout-select"
              id="difficultySelect"
              aria-label="Site-wide difficulty level"
              aria-describedby="difficultyHint"
            ></select>
            <p class="popout-hint" id="difficultyHint">Ages 15–16 · Standard difficulty</p>
          </div>
          <div class="popout-divider" aria-hidden="true"></div>
          <div class="popout-section">
            <div
              class="theme-menu theme-menu-inline"
              id="themeMenu"
              data-inline="true"
              role="menu"
              aria-label="Colour theme"
            ></div>
          </div>
        </div>
      </div>
      <div class="nav-popout" id="aboutPopout">
        <button
          type="button"
          class="nav-pill nav-popout-toggle"
          id="aboutToggle"
          aria-haspopup="true"
          aria-expanded="false"
          aria-controls="aboutMenu"
          title="About ${esc(ctx.siteName)} &amp; links"
        >
          <span aria-hidden="true">ⓘ</span>
          <span class="hide-mobile">About</span>
          <span class="popout-arrow" aria-hidden="true">▾</span>
        </button>
        <div
          class="nav-popout-panel"
          id="aboutMenu"
          role="dialog"
          aria-label="About ${esc(ctx.siteName)}"
          hidden
        >
          <div class="popout-header">
            <p class="popout-section-title">${esc(ctx.siteName)}</p>
            <p class="popout-blurb">
              Original browser games — puzzles, strategy, and arcade toys. No installs, no accounts.
            </p>
          </div>
          <div class="popout-links">
            <button type="button" class="popout-action-row" id="shareSite" title="Share this page">
              <span class="popout-row-left">
                <span class="popout-row-icon" aria-hidden="true">⇪</span>
                <span>
                  <span class="popout-row-label">Share Page</span>
                  <span class="popout-row-sub">Copy link or share</span>
                </span>
              </span>
            </button>
            <div class="popout-divider" aria-hidden="true"></div>
            <a
              class="popout-action-row"
              href="https://math.cognotik.com/"
              target="_blank"
              rel="noopener"
            >
              <span class="popout-row-left">
                <span class="popout-row-icon" aria-hidden="true">∑</span>
                <span>
                  <span class="popout-row-label">Mathematical Explorations</span>
                  <span class="popout-row-sub">math.cognotik.com</span>
                </span>
              </span>
              <span class="popout-row-ext" aria-hidden="true">↗</span>
            </a>
            <a
              class="popout-action-row"
              href="https://tools.cognotik.com/"
              target="_blank"
              rel="noopener"
            >
              <span class="popout-row-left">
                <span class="popout-row-icon" aria-hidden="true">⬡</span>
                <span>
                  <span class="popout-row-label">Cognotik Tools</span>
                  <span class="popout-row-sub">tools.cognotik.com</span>
                </span>
              </span>
              <span class="popout-row-ext" aria-hidden="true">↗</span>
            </a>
            <a
              class="popout-action-row"
              href="https://essays.cognotik.com/"
              target="_blank"
              rel="noopener"
            >
              <span class="popout-row-left">
                <span class="popout-row-icon" aria-hidden="true">§</span>
                <span>
                  <span class="popout-row-label">Cognotik Essays</span>
                  <span class="popout-row-sub">essays.cognotik.com</span>
                </span>
              </span>
              <span class="popout-row-ext" aria-hidden="true">↗</span>
            </a>
            <div class="popout-divider" aria-hidden="true"></div>
            <a
              class="popout-action-row"
              href="https://github.com/SimiaCryptus/Games"
              target="_blank"
              rel="noopener"
            >
              <span class="popout-row-left">
                <span class="popout-row-icon" aria-hidden="true">⌘</span>
                <span>
                  <span class="popout-row-label">GitHub</span>
                  <span class="popout-row-sub">SimiaCryptus/Games</span>
                </span>
              </span>
              <span class="popout-row-ext" aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </div>
    </nav>`;
}

function footerBlock(rootPrefix, ctx) {
  return `<footer>
      <div class="footer-divider" aria-hidden="true"></div>
      <nav class="cognotik-ring-footer" aria-label="Cognotik Web Ring">
        <a class="cognotik-ring-footer-nav" href="https://essays.cognotik.com/" title="Previous: Cognotik Essays">← Essays</a>
        <span class="cognotik-ring-footer-label" aria-hidden="true">◎ Cognotik Ring</span>
        <span class="cognotik-ring-footer-nodes">
          <a class="cognotik-ring-footer-link is-current" href="https://games.cognotik.com/" aria-current="page"><span aria-hidden="true">⚄</span> Games</a>
          <a class="cognotik-ring-footer-link" href="https://math.cognotik.com/"><span aria-hidden="true">∑</span> Math</a>
          <a class="cognotik-ring-footer-link" href="https://tools.cognotik.com/"><span aria-hidden="true">⬡</span> Tools</a>
          <a class="cognotik-ring-footer-link" href="https://essays.cognotik.com/"><span aria-hidden="true">§</span> Essays</a>
        </span>
        <a class="cognotik-ring-footer-nav" href="https://math.cognotik.com/" title="Next: Mathematical Explorations">Math →</a>
      </nav>
      <p>
        Part of <a href="${esc(rootPrefix)}">${esc(ctx.siteName)}</a> — original browser games and mathematical explorations.
        <a href="https://math.cognotik.com/" target="_blank" rel="noopener">Math ↗</a>
        &middot;
        <a href="https://tools.cognotik.com/" target="_blank" rel="noopener">Tools ↗</a>
        &middot;
        <a href="https://essays.cognotik.com/" target="_blank" rel="noopener">Essays ↗</a>
        &middot;
        <a href="https://github.com/SimiaCryptus/Games" target="_blank" rel="noopener">View source on GitHub</a>.
      </p>
      <p class="footer-mark">${esc(ctx.brandGlyph)}</p>
    </footer>`;
}

function scriptsBlock(rootPrefix, includeProjectView) {
  return `${includeProjectView ? `<script src="${esc(rootPrefix)}js/project-view.js"></script>\n    ` : ''
    }<script src="${esc(rootPrefix)}js/site-settings.js"></script>\n    <script src="${esc(rootPrefix)}js/theme-registry.js"></script>\n    <script src="${esc(rootPrefix)}js/themes.js"></script>\n    <script src="${esc(rootPrefix)}js/detail-nav.js"></script>`;
}

/* ── Page builders ─────────────────────────────────────────── */

function buildLandingPage(item, ctx, related, PV) {
  const slug = item.slug;
  const canonical = `${ctx.base}/${slug}/`;
  const rootPrefix = '/';

  const readmeDir = item.readme ? path.posix.dirname(item.readme) : item.dir || '';
  const readmeLinkPrefix = rootPrefix + (readmeDir && readmeDir !== '.' ? readmeDir + '/' : '');

  let overviewHtml = '';
  let description = item.pitch ? plainText(item.pitch, 155) : '';
  if (item.readmeHtml) {
    overviewHtml = rewriteRelativeLinks(item.readmeHtml, readmeLinkPrefix);
    if (!description) description = plainText(overviewHtml, 155);
  }
  if (!description) {
    description = plainText(`Play ${item.title} in your browser — part of ${ctx.siteName}.`, 155);
  }

  let paperHtml = null;
  if (item.paperHtml) {
    const paperDir = item.paper ? path.posix.dirname(item.paper) : item.dir || '';
    const paperLinkPrefix = rootPrefix + (paperDir && paperDir !== '.' ? paperDir + '/' : '');
    paperHtml = rewriteRelativeLinks(item.paperHtml, paperLinkPrefix);
  }

  const title = `${item.title} — ${ctx.siteName}`;
  const image = `${ctx.base}/og-image.png`;
  const hasMermaid =
    /class="mermaid"/.test(overviewHtml) || (paperHtml ? /class="mermaid"/.test(paperHtml) : false);

  const schemaType =
    item.category === 'game' ? 'VideoGame' : item.category === 'essay' ? 'Article' : 'TechArticle';

  const primaryEntity = {
    '@type': schemaType,
    name: item.title,
    description,
    url: canonical,
    image,
    inLanguage: 'en',
    author: { '@type': 'Person', name: ctx.author },
    publisher: { '@type': 'Organization', name: ctx.siteName, url: ctx.base + '/' },
    mainEntityOfPage: canonical,
  };
  if (schemaType !== 'VideoGame') {
    primaryEntity.headline = item.title;
  }
  if (schemaType === 'VideoGame') {
    primaryEntity.gamePlatform = 'Web Browser';
    primaryEntity.applicationCategory = 'Game';
    primaryEntity.offers = { '@type': 'Offer', price: '0', priceCurrency: 'USD' };
    if (item.href) {
      const cleanHref = PV.isExternal(item.href)
        ? item.href
        : `${ctx.base}/${item.href.replace(/^\/+/, '').replace(/\/index\.html$/, '/')}`;
      primaryEntity.sameAs = cleanHref;
    }
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      primaryEntity,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: ctx.siteName, item: ctx.base + '/' },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'All Pages',
            item: `${ctx.base}/${ctx.out}/`,
          },
          { '@type': 'ListItem', position: 3, name: item.title, item: canonical },
        ],
      },
    ],
  };

  if (item.video) {
    jsonLd['@graph'].push({
      '@type': 'VideoObject',
      name: `${item.title} — demonstration`,
      description,
      thumbnailUrl: image,
      contentUrl: `${ctx.base}/${item.video.replace(/^\/+/, '')}`,
      uploadDate: ctx.buildDate,
    });
  }

  const videoPageHref = item.video ? `/${slug}/video/` : '';

  const projectViewHtml = PV.renderStandalone(item, {
    rootPrefix,
    mode: 'page',
    overviewHtml:
      overviewHtml ||
      '<p>Launch the project above to explore it interactively in your browser.</p>',
    paperHtml,
    videoPageHref,
  });

  const relatedBlock =
    related && related.length
      ? `<section class="pv-related">
        <h2>More from ${esc(ctx.siteName)}</h2>
        <div class="hub-grid">
          ${related
        .map(
          (r) => `<a class="hub-card" href="/${esc(r.slug)}/">
            <div class="hub-card-top">
              <span class="entry-icon${r.thumbnail ? ' has-thumbnail' : ''}" aria-hidden="true">${PV.renderEntryIconHtml(r, { rootPrefix })}</span>
              <h3>${esc(r.title)}</h3>
            </div>
            ${r.pitch ? `<p>${esc(plainText(r.pitch, 120))}</p>` : ''}
            <div class="hub-card-badges">
              ${r.video ? '<span class="entry-badge is-media">▶ demo</span>' : ''}
              ${r.demoSeries ? '<span class="entry-badge is-series">▤ series</span>' : ''}
              ${r.paper ? '<span class="entry-badge is-paper">§ paper</span>' : ''}
            </div>
          </a>`
        )
        .join('\n')}
        </div>
      </section>`
      : '';

  const head = headBlock({
    title,
    description,
    canonical,
    image,
    type: 'article',
    siteName: ctx.siteName,
    author: ctx.author,
    keywords: item.tags && item.tags.length ? item.tags : item.keywords,
    jsonLd,
    rootPrefix,
    extraHead: hasMermaid
      ? `<script type="module">import m from 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs';m.initialize({startOnLoad:true,theme:'dark'});</script>`
      : '',
  });

  return `<!doctype html>
<html lang="en">
<head>
${head}
</head>
<body>
  ${backdropBlock()}
  ${navBlock(rootPrefix, ctx, '/directory/')}
  <main class="pv-page-shell">
    <nav class="pv-crumbs" aria-label="Breadcrumb">
      <a href="${esc(rootPrefix)}">${esc(ctx.siteName)}</a>
      <span aria-hidden="true">›</span>
      <a href="/directory/">All pages</a>
      <span aria-hidden="true">›</span>
      <span>${esc(item.title)}</span>
    </nav>
    ${projectViewHtml}
    ${relatedBlock}
  </main>
  ${footerBlock(rootPrefix, ctx)}
  ${scriptsBlock(rootPrefix, true)}
</body>
</html>`;
}

function buildVideoPage(item, ctx, PV) {
  const slug = item.slug;
  const canonical = `${ctx.base}/${slug}/video/`;
  const rootPrefix = '/';
  const description = item.pitch
    ? plainText(item.pitch, 155)
    : plainText(`Demonstration video for ${item.title}.`, 155);
  const title = `${item.title} — Video Demonstration · ${ctx.siteName}`;
  const image = `${ctx.base}/og-image.png`;
  const mappedVideo = mapLocalPathToPublicKey(item.video.replace(/^\/+/, ''));
  const contentUrl = `${ctx.base}/${mappedVideo || item.video.replace(/^\/+/, '')}`;
  const playHref = PV.isExternal(item.href)
    ? item.href
    : `/${slug}/play/`;
  const playTarget = PV.isExternal(item.href) ? ' target="_blank" rel="noopener"' : '';
  const posterHref = `${rootPrefix}og-image.png`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'VideoObject',
        name: `${item.title} — Demonstration`,
        description,
        thumbnailUrl: [image],
        uploadDate: ctx.buildDate,
        contentUrl,
        embedUrl: canonical,
        publisher: { '@type': 'Organization', name: ctx.siteName, url: ctx.base + '/' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: ctx.siteName, item: ctx.base + '/' },
          {
            '@type': 'ListItem',
            position: 2,
            name: item.title,
            item: `${ctx.base}/${slug}/`,
          },
          { '@type': 'ListItem', position: 3, name: 'Video', item: canonical },
        ],
      },
    ],
  };

  const head = headBlock({
    title,
    description,
    canonical,
    image,
    type: 'video.other',
    siteName: ctx.siteName,
    author: ctx.author,
    keywords: item.tags && item.tags.length ? item.tags : item.keywords,
    jsonLd,
    rootPrefix,
    extraHead: `<meta property="og:video" content="${esc(contentUrl)}" />
    <meta property="og:video:type" content="video/mp4" />
    <meta name="twitter:player" content="${esc(canonical)}" />`,
  });

  return `<!doctype html>
<html lang="en">
<head>
${head}
</head>
<body>
  ${backdropBlock()}
  ${navBlock(rootPrefix, ctx, '/directory/')}
  <main class="pv-page-shell">
    <nav class="pv-crumbs" aria-label="Breadcrumb">
      <a href="${esc(rootPrefix)}">${esc(ctx.siteName)}</a>
      <span aria-hidden="true">›</span>
      <a href="/${esc(slug)}/">${esc(item.title)}</a>
      <span aria-hidden="true">›</span>
      <span>Video</span>
    </nav>
    <div class="pv-page-card">
      <div class="modal-header pv-page-header">
        <div class="modal-icon${item.thumbnail ? ' has-thumbnail' : ''}" aria-hidden="true">${PV.renderEntryIconHtml(item, { rootPrefix })}</div>
        <div class="modal-heads">
          <h1 class="modal-title">${esc(item.title)} — Video</h1>
          <p class="modal-subtitle">Gameplay &amp; interactive demonstration</p>
        </div>
        <a class="modal-launch" href="${esc(playHref)}"${playTarget}>
          <span class="play-glyph" aria-hidden="true">▶</span> Play
        </a>
      </div>
      <div class="modal-media pv-page-media">
        <video controls preload="metadata" playsinline muted loop
               poster="${esc(posterHref)}"
               aria-label="${esc(item.title)} demonstration video">
          <source src="${esc(PV.prefixUrl(rootPrefix, mappedVideo || item.video))}" type="video/mp4" />
        </video>
      </div>
      <div class="modal-body">
        ${item.pitch ? `<div class="modal-pitch">${item.pitch}</div>` : ''}
        <div class="modal-actions">
          <a class="entry-play is-large" href="${esc(playHref)}"${playTarget}>
            <span class="play-glyph" aria-hidden="true">▶</span> Play now
          </a>
          <a class="pv-action-link" href="/${esc(slug)}/">
            Full project page <span aria-hidden="true">→</span>
          </a>
          ${item.demoSeries
      ? `<a class="pv-action-link" href="/${esc(slug)}/demos/">
                   Demo Series <span aria-hidden="true">→</span>
                 </a>`
      : ''
    }
          ${item.playtestReport
      ? `<a class="pv-action-link" href="${esc(item.playtestReport)}">
                   Playtest Analysis <span aria-hidden="true">→</span>
                 </a>`
      : ''
    }
        </div>
      </div>
    </div>
  </main>
  ${footerBlock(rootPrefix, ctx)}
  ${scriptsBlock(rootPrefix, false)}
</body>
</html>`;
}

function buildHubPage(items, ctx, PV) {
  const canonical = `${ctx.base}/directory/`;
  const rootPrefix = '/';
  const description = plainText(
    `Standalone landing pages for every project in ${ctx.siteName} — overviews, narrated demo series, videos, and direct links to play.`,
    155
  );
  const title = `All Project Pages — ${ctx.siteName}`;

  const categories = [...new Set(items.map((i) => i.category || 'game'))];
  const singleCategory = categories.length <= 1;

  const renderCard = (i) => `<a class="hub-card" href="/${esc(i.slug)}/">
          <div class="hub-card-top">
            <span class="entry-icon${i.thumbnail ? ' has-thumbnail' : ''}" aria-hidden="true">${PV.renderEntryIconHtml(i, { rootPrefix })}</span>
            <h3>${esc(i.title)}</h3>
          </div>
          ${i.pitch ? `<p>${esc(plainText(i.pitch, 150))}</p>` : ''}
          <div class="hub-card-badges">
            <span class="entry-badge is-cat-${esc(i.category || 'game')}">${esc(
    (PV.CATEGORY_META[i.category] || PV.CATEGORY_META.game).short
  )}</span>
            ${i.video ? '<span class="entry-badge is-media">▶ demo</span>' : ''}
            ${i.demoSeries ? '<span class="entry-badge is-series">▤ series</span>' : ''}
            ${i.paper ? '<span class="entry-badge is-paper">§ paper</span>' : ''}
          </div>
        </a>`;

  const sections = singleCategory
    ? `<div class="hub-grid">${items.map(renderCard).join('\n')}</div>`
    : categories
      .map((cat) => {
        const list = items.filter((i) => (i.category || 'game') === cat);
        const label = (PV.CATEGORY_META[cat] || { label: cat }).label;
        return `<section style="margin-top:2rem">
            <header class="entry-group-head">
              <h2>${esc(label)}</h2>
              <span class="entry-group-count">${list.length}</span>
            </header>
            <div class="hub-grid">${list.map(renderCard).join('\n')}</div>
          </section>`;
      })
      .join('\n');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: canonical,
    name: title,
    description,
    isPartOf: { '@type': 'WebSite', url: ctx.base + '/', name: ctx.siteName },
  };

  const head = headBlock({
    title,
    description,
    canonical,
    image: `${ctx.base}/og-image.png`,
    type: 'website',
    siteName: ctx.siteName,
    author: ctx.author,
    jsonLd,
    rootPrefix,
  });

  return `<!doctype html>
<html lang="en">
<head>
${head}
</head>
<body>
  ${backdropBlock()}
  ${navBlock(rootPrefix, ctx, './')}
  <main class="pv-page-shell">
    <nav class="pv-crumbs" aria-label="Breadcrumb">
      <a href="${esc(rootPrefix)}">${esc(ctx.siteName)}</a>
      <span aria-hidden="true">›</span>
      <span>All pages</span>
    </nav>
    <h1 class="modal-title" style="font-size:2rem;margin-bottom:0.4rem">Project Pages</h1>
    <p class="modal-subtitle" style="margin-bottom:1.5rem">
      Standalone landing pages with full build-time rendered overviews, narrated demo series, and direct launch links.
    </p>
    ${sections}
  </main>
  ${footerBlock(rootPrefix, ctx)}
  ${scriptsBlock(rootPrefix, false)}
</body>
</html>`;
}

function buildSitemap(items, ctx) {
  const urls = [];
  urls.push({ loc: `${ctx.base}/directory/`, priority: '0.7' });
  for (const i of items) {
    urls.push({ loc: `${ctx.base}/${i.slug}/`, priority: '0.8' });
    if (i.video) {
      urls.push({ loc: `${ctx.base}/${i.slug}/video/`, priority: '0.6' });
    }
  }
  const body = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${esc(u.loc)}</loc>\n    <lastmod>${ctx.buildDate}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

/* ── Data loading + normalization ──────────────────────────── */

function loadAllItems(root, manifestFile, PV) {
  const manifest = readJSONIfExists(path.join(root, manifestFile));
  if (manifest && Array.isArray(manifest.entries) && manifest.entries.length) {
    const items = [];
    const seen = new Set();
    for (const raw of manifest.entries) {
      if (!raw || raw.hidden || !raw.title) continue;
      const dir = raw.dir || '';
      let slug = raw.id || slugify(raw.title);
      let n = 2;
      while (seen.has(slug)) slug = `${raw.id || slugify(raw.title)}-${n++}`;
      seen.add(slug);

      const rawHref = raw.href ? PV.resolveRef(dir, raw.href) : '';
      const mappedHref = rawHref && !PV.isExternal(rawHref) ? publicKeyToUrlPath(mapLocalPathToPublicKey(rawHref)) : rawHref;
      const rawDemo = raw.demoSeries ? PV.resolveRef(dir, raw.demoSeries) : '';
      const mappedDemo = rawDemo && !PV.isExternal(rawDemo) ? publicKeyToUrlPath(mapLocalPathToPublicKey(rawDemo)) : rawDemo;
      const rawVideo = raw.video ? PV.resolveRef(dir, raw.video) : '';
      const mappedVideo = rawVideo && !PV.isExternal(rawVideo) ? (mapLocalPathToPublicKey(rawVideo) || rawVideo) : rawVideo;
      const rawThumb = raw.thumbnail ? PV.resolveRef(dir, raw.thumbnail) : '';
      const mappedThumb = rawThumb && !PV.isExternal(rawThumb) ? (mapLocalPathToPublicKey(rawThumb) || rawThumb) : rawThumb;

      const playtestAbs = dir ? path.join(root, dir, 'demo', 'playtest', 'index.html') : '';
      const hasPlaytestReport = Boolean(playtestAbs && fs.existsSync(playtestAbs));
      const mappedPlaytest = hasPlaytestReport
        ? publicKeyToUrlPath(mapLocalPathToPublicKey(path.posix.join(dir, 'demo/playtest/index.html')))
        : '';

      items.push({
        ...raw,
        id: raw.id || slug,
        slug,
        category: raw.category || 'game',
        dir,
        href: mappedHref,
        readme: raw.readme ? PV.resolveRef(dir, raw.readme) : '',
        paper: raw.paper ? PV.resolveRef(dir, raw.paper) : '',
        demoSeries: mappedDemo,
        playtestReport: mappedPlaytest,
        video: mappedVideo,
        thumbnail: mappedThumb,
      });
    }
    return items;
  }

  // Legacy fallback: experiments.json / essays.json / labs.json
  const experiments = readJSONIfExists(path.join(root, 'experiments.json'));
  const essays = readJSONIfExists(path.join(root, 'essays.json'));
  const labs = readJSONIfExists(path.join(root, 'labs.json')) || {};

  const featured = (experiments && experiments.featured) || labs.featured || [];
  const demos = (experiments && experiments.demos) || labs.demos || [];
  const essayList = (essays && essays.essays) || labs.essays || [];

  const items = [];
  const seen = new Set();
  function add(entry, category) {
    if (!entry || !entry.title) return;
    let slug = entry.id || slugify(entry.title);
    let n = 2;
    while (seen.has(slug)) slug = `${entry.id || slugify(entry.title)}-${n++}`;
    seen.add(slug);
    items.push({ ...entry, id: entry.id || slug, slug, category });
  }
  featured.forEach((e) => add(e, 'lab'));
  essayList.forEach((e) => add(e, 'essay'));
  demos.forEach((e) => add({ ...e, icon: e.glyph }, 'lab'));
  return items;
}

function loadMarkdownContent(root, item) {
  if (item.readme && !/^https?:\/\//i.test(item.readme)) {
    const file = path.join(root, item.readme);
    if (fs.existsSync(file)) {
      item.readmeHtml = renderMarkdown(fs.readFileSync(file, 'utf8'));
    } else {
      console.warn('  README not found:', item.readme);
    }
  }
  if (item.paper && isMarkdownPath(item.paper) && !/^https?:\/\//i.test(item.paper)) {
    const file = path.join(root, item.paper);
    if (fs.existsSync(file)) {
      item.paperHtml = renderMarkdown(fs.readFileSync(file, 'utf8'));
    } else {
      console.warn('  Paper not found:', item.paper);
    }
  }
}

/* ── Main ──────────────────────────────────────────────────── */

async function main() {
  const args = parseArgs(process.argv);
  configureMarked();

  // Load shared HTML renderer from js/project-view.js.
  const pvPath = path.join(args.root, 'js', 'project-view.js');
  await import(pathToFileURL(pvPath).href);
  const PV = globalThis.ProjectView;
  if (!PV) {
    console.error('Failed to load shared ProjectView module from', pvPath);
    process.exit(1);
  }

  const ctx = {
    base: args.base,
    out: args.out.replace(/^\/+|\/+$/g, ''),
    siteName: args.siteName,
    brandGlyph: args.brandGlyph,
    author: args.author,
    root: args.root,
    buildDate: new Date().toISOString().slice(0, 10),
  };

  const outRoot = path.join(args.root, ctx.out);
  ensureDir(outRoot);

  console.log('Generating SEO landing pages → ' + outRoot);

  const items = loadAllItems(args.root, args.manifest, PV);
  if (!items.length) {
    console.error('No items found in', args.manifest);
    process.exit(1);
  }

  for (const item of items) {
    loadMarkdownContent(args.root, item);
  }

  const activeSlugs = new Set(items.map((i) => i.slug));
  for (const entry of fs.readdirSync(outRoot, { withFileTypes: true })) {
    if (entry.isDirectory() && !activeSlugs.has(entry.name)) {
      fs.rmSync(path.join(outRoot, entry.name), { recursive: true, force: true });
      console.log(`  pruned stale companion dir: ${entry.name}`);
    }
  }

  let pageCount = 0;
  let videoCount = 0;
  for (const item of items) {
    const related = items
      .filter((r) => r !== item && r.category === item.category)
      .slice(0, 6);

    const dir = path.join(outRoot, item.slug);
    ensureDir(dir);

    fs.writeFileSync(
      path.join(dir, 'index.html'),
      buildLandingPage(item, ctx, related, PV),
      'utf8'
    );
    pageCount++;

    const legacyVideoFile = path.join(dir, 'video.html');
    if (fs.existsSync(legacyVideoFile)) fs.unlinkSync(legacyVideoFile);
    if (item.video) {
      const videoDir = path.join(dir, 'video');
      ensureDir(videoDir);
      fs.writeFileSync(path.join(videoDir, 'index.html'), buildVideoPage(item, ctx, PV), 'utf8');
      videoCount++;
    }
  }

  fs.writeFileSync(path.join(outRoot, 'index.html'), buildHubPage(items, ctx, PV), 'utf8');
  fs.writeFileSync(path.join(outRoot, 'sitemap.xml'), buildSitemap(items, ctx), 'utf8');

  console.log(`  ${pageCount} landing pages`);
  console.log(`  ${videoCount} video pages`);
  console.log('  1 hub page + sitemap.xml');
  console.log('Done.');
}

main().catch((err) => {
  console.error('generate-seo-pages failed:', err);
  process.exit(1);
});
