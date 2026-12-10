#!/usr/bin/env node
/**
 * scripts/build-media-index.cjs
 *
 * Scans manifest.json and each game's directory to assemble a lightweight
 * `media-index.json` containing:
 *   - best gameplay video (manifest.video, demo/demo.mp4, or first episode video)
 *   - curated screenshots with captions (from demo/series episode.json, screenshot/, etc.)
 *   - demo series episode list (slug, title, duration, video, url)
 *   - inferred genre tags & accent color for the 3D arcade gateway
 *
 * Run: node scripts/build-media-index.cjs
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST_PATH = path.join(ROOT, 'manifest.json');
const OUT_PATH = path.join(ROOT, 'media-index.json');

// Signature per-game neon accent colors & genres for the 3D arcade hall.
// Any game not listed here gets a deterministic vibrant fallback color.
const GAME_META = {
  'arcade-of-life': { color: '#3ee69a', genre: 'Cellular Arcade', tagline: 'Living defenses & 50+ CA rulesets' },
  'vocal-parkour': { color: '#ff5eb8', genre: 'Voice Rhythm', tagline: 'Navigate levels with your voice' },
  'mineminer': { color: '#f5b82e', genre: '3D Puzzle', tagline: 'Voxel Minesweeper in 3D' },
  'wordsearch': { color: '#58a6ff', genre: 'Word Puzzle', tagline: 'Markov-camouflaged hidden words' },
  '3d-checkers': { color: '#ff5c5c', genre: '3D Strategy', tagline: 'Multi-level lattice checkers + AI' },
  'arithmatic-dynamics': { color: '#a86bff', genre: 'Math Puzzle', tagline: 'Split, swap & collapse expressions' },
  'bridges': { color: '#2bd4bd', genre: 'Board Strategy', tagline: 'Hex & tessellated connection game' },
  'marching-orders': { color: '#ff8a3d', genre: 'Voxel Tactics', tagline: 'Lemmings-style voxel siege' },
  'number-crush': { color: '#ff4d94', genre: 'Hex Puzzle', tagline: 'Arithmetic match & cascade combos' },
  '0x800': { color: '#ffd166', genre: 'Hex 2048', tagline: 'Six-way hexadecimal tile sliding' },
  'troggle': { color: '#4cc9f0', genre: '3D Word Game', tagline: 'Tridimensional Boggle cube' },
  'squirrely': { color: '#6ee76e', genre: 'Arcade Action', tagline: 'Dodge personality-driven traffic' },
  'tomb-crawler': { color: '#f4a261', genre: 'Hex Roguelite', tagline: 'Procedural tomb, gold & blasts' },
  'stereo-arcade': { color: '#c77dff', genre: 'Magic-Eye 3D', tagline: 'Classic arcade inside stereograms' },
  'chromatic-breakout': { color: '#00e5ff', genre: 'Synth Arcade', tagline: 'OKLab color & adaptive synth Breakout' },
  'chromatic-dash': { color: '#ff3e9d', genre: 'Rhythm Runner', tagline: 'One-button portal rhythm platformer' },
  'chromatic-tetris': { color: '#ffbe0b', genre: 'Synth Puzzle', tagline: 'Cylindrical wrap & cascade Tetris' },
  'angry-cannons': { color: '#ff6b4a', genre: '3D Artillery', tagline: 'Destructible voxel fortress physics' },
  'labrek-space-mining': { color: '#64dfdf', genre: 'Space Physics', tagline: 'Self-gravitating voxel asteroids' },
  'tic-tac-mole': { color: '#9ef01a', genre: 'Speed Strategy', tagline: '16 parallel boards vs minimax AI' },
};

const FALLBACK_COLORS = ['#00e5ff', '#ff3e9d', '#ffbe0b', '#3ee69a', '#a86bff', '#ff6b4a'];

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function fileExists(relPath) {
  if (!relPath || /^https?:\/\//i.test(relPath)) return false;
  const clean = relPath.replace(/^\/+/, '');
  return fs.existsSync(path.join(ROOT, clean));
}

function readJsonSafe(absPath) {
  try {
    return JSON.parse(fs.readFileSync(absPath, 'utf8'));
  } catch {
    return null;
  }
}

function resolveRef(dir, value) {
  if (!value) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith('//')) return value;
  if (value.startsWith('/')) return value.replace(/^\/+/, '');
  return toPosix(path.posix.normalize(`${dir}/${value}`));
}

function scanGameMedia(entry, index) {
  const dir = entry.dir || '';
  const absDir = path.join(ROOT, dir);
  const meta = GAME_META[entry.id] || {
    color: FALLBACK_COLORS[index % FALLBACK_COLORS.length],
    genre: 'Arcade',
    tagline: '',
  };

  // 1. Resolve primary video
  let video = entry.video ? resolveRef(dir, entry.video) : '';
  if (video && !fileExists(video)) {
    video = '';
  }

  // Fallback: check demo/demo.mp4
  if (!video) {
    const localDemo = resolveRef(dir, 'demo/demo.mp4');
    if (fileExists(localDemo)) {
      video = localDemo;
    }
  }

  // 2. Collect demo series episodes & screenshots
  const episodes = [];
  const screenshots = [];
  const seenShots = new Set();

  const addShot = (src, caption, episodeTitle) => {
    if (!src || seenShots.has(src) || !fileExists(src)) return;
    seenShots.add(src);
    screenshots.push({
      src,
      caption: caption || '',
      episode: episodeTitle || '',
    });
  };

  const seriesJsonPath = path.join(absDir, 'demo', 'series', 'series.json');
  const seriesData = readJsonSafe(seriesJsonPath);
  if (seriesData && Array.isArray(seriesData.episodes)) {
    for (const ep of seriesData.episodes) {
      const epDir = path.join(absDir, 'demo', 'series', ep.slug);
      const epRelDir = toPosix(path.posix.join(dir, 'demo', 'series', ep.slug));
      const epVideoRel = `${epRelDir}/video.mp4`;
      const hasVid = ep.hasVideo && fileExists(epVideoRel);

      if (!video && hasVid) {
        video = epVideoRel;
      }

      const epJson = readJsonSafe(path.join(epDir, 'episode.json'));
      const epShots = [];

      if (epJson && Array.isArray(epJson.sections)) {
        for (const sec of epJson.sections) {
          if (!Array.isArray(sec.entries)) continue;
          for (const item of sec.entries) {
            if (item.kind === 'screenshot' && item.imageRelPath) {
              const shotRel = toPosix(path.posix.join(epRelDir, item.imageRelPath));
              if (fileExists(shotRel)) {
                epShots.push({ src: shotRel, caption: item.text || item.alt || '' });
                addShot(shotRel, item.text || item.alt || '', ep.title);
              }
            }
          }
        }
      }

      // If episode.json didn't list screenshots, scan screenshots/ folder
      if (!epShots.length) {
        const shotsDir = path.join(epDir, 'screenshots');
        if (fs.existsSync(shotsDir)) {
          const files = fs
            .readdirSync(shotsDir)
            .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
            .sort();
          for (const f of files) {
            const shotRel = `${epRelDir}/screenshots/${f}`;
            epShots.push({ src: shotRel, caption: f.replace(/[-_]/g, ' ').replace(/\.\w+$/, '') });
            addShot(shotRel, ep.title, ep.title);
          }
        }
      }

      episodes.push({
        slug: ep.slug,
        title: ep.title,
        duration: ep.duration || '',
        video: hasVid ? epVideoRel : '',
        url: `${epRelDir}/index.html`,
        poster: epShots[0] ? epShots[0].src : '',
      });
    }
  }

  // 3. Also check legacy screenshot/ or web/public/images/ folders if we have few screenshots
  const extraDirs = [
    path.join(absDir, 'screenshot'),
    path.join(absDir, 'screenshots'),
    path.join(absDir, 'web', 'public', 'images'),
  ];
  for (const extra of extraDirs) {
    if (!fs.existsSync(extra)) continue;
    const files = fs
      .readdirSync(extra)
      .filter((f) => /\.(png|jpe?g|webp)$/i.test(f) && !/icon|favicon|apple-touch|maskable/i.test(f))
      .sort();
    for (const f of files) {
      const rel = toPosix(path.relative(ROOT, path.join(extra, f)));
      const label = f
        .replace(/\.\w+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      addShot(rel, label, 'Gameplay');
    }
  }

  // Keep a representative cap of up to 16 screenshots per game so media-index.json stays tiny
  let finalShots = screenshots.slice(0, 16);

  // If entry.json declares explicit screenshots, prefer them (falling back to autodiscovery if none resolve)
  if (Array.isArray(entry.screenshots) && entry.screenshots.length > 0) {
    const discoveredBySrc = new Map(screenshots.map((s) => [s.src, s]));
    const explicitShots = [];
    const seenExplicit = new Set();

    for (const item of entry.screenshots) {
      const rawSrc = typeof item === 'string' ? item : item && item.src;
      if (!rawSrc) continue;
      const resolvedSrc = resolveRef(dir, rawSrc);
      const isExt = /^https?:\/\//i.test(resolvedSrc) || resolvedSrc.startsWith('//');
      if (!resolvedSrc || seenExplicit.has(resolvedSrc) || (!isExt && !fileExists(resolvedSrc))) {
        continue;
      }
      seenExplicit.add(resolvedSrc);
      const discovered = discoveredBySrc.get(resolvedSrc);
      const fallbackLabel = path
        .basename(resolvedSrc)
        .replace(/\.\w+$/, '')
        .replace(/^\d+[-_]+/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      const caption =
        (typeof item === 'object' && item.caption) || (discovered && discovered.caption) || fallbackLabel;
      const episode =
        (typeof item === 'object' && item.episode) || (discovered && discovered.episode) || 'Gameplay';
      explicitShots.push({ src: resolvedSrc, caption, episode });
    }

    if (explicitShots.length > 0) {
      finalShots = explicitShots;
    }
  }

  let display = entry.display ? resolveRef(dir, entry.display) : '';
  if (display && !/^https?:\/\//i.test(display) && !fileExists(display)) {
    display = '';
  }

  return {
    color: meta.color,
    genre: meta.genre,
    tagline: meta.tagline,
    video,
    display,
    screenshots: finalShots,
    episodes,
  };
}

function main() {
  const manifest = readJsonSafe(MANIFEST_PATH);
  if (!manifest || !Array.isArray(manifest.entries)) {
    console.error('Could not read manifest.json');
    process.exit(1);
  }

  const games = {};
  manifest.entries.forEach((entry, idx) => {
    if (entry.category && entry.category !== 'game') return;
    games[entry.id] = scanGameMedia(entry, idx);
  });

  const payload = {
    version: 1,
    generatedAt: new Date().toISOString(),
    games,
  };

  fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');

  const ids = Object.keys(games);
  const withVideo = ids.filter((id) => games[id].video).length;
  const withShots = ids.filter((id) => games[id].screenshots.length > 0).length;
  const totalShots = ids.reduce((s, id) => s + games[id].screenshots.length, 0);
  console.log(
    `Wrote media-index.json: ${ids.length} games (${withVideo} with video, ${withShots} with screenshots, ${totalShots} total screenshots)`
  );
}

main();
