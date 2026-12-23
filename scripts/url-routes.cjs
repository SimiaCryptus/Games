'use strict';

/**
 * Single source of truth for canonical URL path mapping on games.cognotik.com.
 *
 * Maps repository/build paths to clean, shallow public S3 keys / URLs:
 *   companion/index.html               -> directory/index.html        (/directory/)
 *   companion/<slug>/index.html        -> <slug>/index.html           (/<slug>/)
 *   companion/<slug>/video/index.html  -> <slug>/video/index.html     (/<slug>/video/)
 *   companion/<slug>/video.html        -> <slug>/video/index.html     (/<slug>/video/)
 *   games/<dir>/demo/series/<rest>     -> <slug>/demos/<rest>         (/<slug>/demos/<rest>)
 *   games/<dir>/demo/<top-level-file>  -> <slug>/<top-level-file>     (/<slug>/<file>)
 *   games/<dir>/<rest>                 -> <slug>/play/<rest>          (/<slug>/play/<rest>)
 */

const DIR_TO_SLUG = {
  aol: 'arcade-of-life',
  vocal_parkour: 'vocal-parkour',
};

function canonicalSlug(idOrDir) {
  const raw = String(idOrDir || '').trim();
  if (DIR_TO_SLUG[raw]) return DIR_TO_SLUG[raw];
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function mapLocalPathToPublicKey(relPosix) {
  const p = String(relPosix || '').replace(/^\/+/, '');
  if (!p) return p;

  if (p === 'companion/sitemap.xml') return null;
  if (p === 'companion/index.html') return 'directory/index.html';

  const compMatch = p.match(/^companion\/([^/]+)\/(.+)$/);
  if (compMatch) {
    const slug = canonicalSlug(compMatch[1]);
    const rest = compMatch[2];
    if (rest === 'video.html') return `${slug}/video/index.html`;
    return `${slug}/${rest}`;
  }

  const demoSeriesMatch = p.match(/^games\/([^/]+)\/demo\/series\/(.+)$/);
  if (demoSeriesMatch) {
    const slug = canonicalSlug(demoSeriesMatch[1]);
    return `${slug}/demos/${demoSeriesMatch[2]}`;
  }

  const demoRootFileMatch = p.match(/^games\/([^/]+)\/demo\/([^/]+)$/);
  if (demoRootFileMatch) {
    if (demoRootFileMatch[2].toLowerCase() === 'index.html') return null;
    const slug = canonicalSlug(demoRootFileMatch[1]);
    return `${slug}/${demoRootFileMatch[2]}`;
  }

  const gameAppMatch = p.match(/^games\/([^/]+)\/(.+)$/);
  if (gameAppMatch) {
    const slug = canonicalSlug(gameAppMatch[1]);
    return `${slug}/play/${gameAppMatch[2]}`;
  }

  return p;
}

function publicKeyToUrlPath(key) {
  let k = String(key || '').replace(/^\/+/, '');
  if (!k || k === 'index.html') return '/';
  if (k.endsWith('/index.html')) {
    return '/' + k.slice(0, -'index.html'.length);
  }
  return '/' + k;
}

function localPathToUrlPath(relPosix) {
  const key = mapLocalPathToPublicKey(relPosix);
  if (!key) return null;
  return publicKeyToUrlPath(key);
}

module.exports = {
  DIR_TO_SLUG,
  canonicalSlug,
  mapLocalPathToPublicKey,
  publicKeyToUrlPath,
  localPathToUrlPath,
};
