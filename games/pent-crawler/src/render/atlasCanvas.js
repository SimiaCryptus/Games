// atlasCanvas.js
// 2D Canvas renderer for:
// 1. Live HUD Minimap (isMini=true): smoothly centered on the hero's live position,
//    displaying ONLY the current pentagon and its 5 immediate neighbors with their
//    exact distance-to-origin (minWalkDistance) and no Day/Night distinction.
// 2. Full-screen Multi-Sheet Atlas ([M], isMini=false): overview of all visited pents.

import {
  ORIGIN_COORD,
  parseCoordId,
  coordToXY,
  tileVerticesXY,
} from '../math/pentCoord.js';
import { neighborsOf, minWalkDistance } from '../math/pentGraph.js';
import { isOriginShrine } from '../math/overlap.js';
import { questDirectionEdge } from '../gameplay/quests.js';
import { getOpenEdges, getBoundaryEdges } from '../world/mazeGenerator.js';
import { WORLD_SCALE, threatColor } from '../config.js';

function drawMazeWalls(ctx, verts, openEdges, boundaryEdges, isMini, sameSheet = true) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    if (openEdges[k]) continue;
    const [x0, y0] = verts[k];
    const [x1, y1] = verts[(k + 1) % 5];
    const isBound = boundaryEdges[k];
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = isBound ? '#f59e0b' : '#e2e8f0';
    ctx.lineWidth = isMini ? (isBound ? 3.2 : 2.6) : isBound ? 2.6 : 2.0;
    ctx.globalAlpha = sameSheet ? 0.96 : 0.35;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawAtlas(canvas, {
  worldStore,
  currentCoord,
  hero = null,
  heroLevel = 1,
  sheetFilter = 'both', // 'both' | 'day' | 'night' (full Atlas only)
  zoom = 38,
  isMini = false,
  rotateYawDeg = 0, // non-zero in Turn-Centric & First-Person so "up" = player forward
}) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isMini ? 'rgba(10, 15, 28, 0.9)' : '#0b1020';
  ctx.fillRect(0, 0, w, h);

  if (isMini) {
    // Center strictly on the hero's live continuous position in math coordinates
    const [tileCx, tileCy] = coordToXY(currentCoord);
    const heroMathX = tileCx + (hero ? hero.x / WORLD_SCALE : 0);
    const heroMathY = tileCy - (hero ? hero.z / WORLD_SCALE : 0);

    const rotRad = (rotateYawDeg * Math.PI) / 180;
    const cosR = Math.cos(rotRad);
    const sinR = Math.sin(rotRad);
    const toScreen = ([x, y]) => {
      const dx = (x - heroMathX) * zoom;
      const dy = -(y - heroMathY) * zoom;
      // Rotate world around hero center by +rotRad so forward is always up
      const rx = dx * cosR - dy * sinR;
      const ry = dx * sinR + dy * cosR;
      return [w * 0.5 + rx, h * 0.5 + ry];
    };

    const mazeData = worldStore?.isMazeMode() ? worldStore.mazeData : null;
    const nbs = neighborsOf(currentCoord);
    const curOpen = getOpenEdges(mazeData, currentCoord.id);
    // In Maze Mode, only display neighbors reachable through OPEN edges (prevents wall-peeking)
    const visibleNbs = mazeData ? nbs.filter((_, k) => curOpen[k]) : nbs;
    const localTiles = [...visibleNbs, currentCoord];

    // Identify which neighbor/current tile leads toward any active quest objective
    const questHighlightIds = new Set();
    if (worldStore) {
      for (const q of worldStore.getActiveQuests()) {
        const goalId = q.status === 'ready' ? q.giverTileId : q.targetTileId;
        if (goalId === currentCoord.id) {
          questHighlightIds.add(currentCoord.id);
        } else {
          const edgeK = questDirectionEdge(currentCoord, goalId, mazeData);
          if (edgeK >= 0 && nbs[edgeK] && (!mazeData || curOpen[edgeK])) {
            questHighlightIds.add(nbs[edgeK].id);
          }
        }
      }
    }

    for (const coord of localTiles) {
      const isCurrent = coord.id === currentCoord.id;
      const isOrigin = coord.id === ORIGIN_COORD.id;
      const isCity = isOrigin || (worldStore ? worldStore.isCityTile(coord.id) : false);
      const mazeRec = mazeData ? mazeData.tiles.get(coord.id) : null;
      const depth = mazeRec ? mazeRec.mazeLevel : minWalkDistance(coord);
      const isExit = Boolean(mazeRec?.isExit);
      const isKeystone = Boolean(mazeRec?.isKeystone);
      const shrine = !isCity && !isExit && isOriginShrine(coord);
      const isQuestHint = questHighlightIds.has(coord.id);
      const verts = tileVerticesXY(coord).map(toScreen);

      ctx.beginPath();
      verts.forEach(([sx, sy], i) => {
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();

      const col = isExit
        ? '#34d399'
        : isKeystone
          ? '#22d3ee'
          : isCity
            ? '#fbbf24'
            : shrine
              ? '#c084fc'
              : threatColor(depth, heroLevel);

      ctx.fillStyle = col;
      ctx.globalAlpha = isCurrent ? 0.34 : isCity || isExit ? 0.28 : 0.18;
      ctx.fill();

      ctx.strokeStyle = isCurrent ? '#38bdf8' : isQuestHint ? '#fbbf24' : col;
      ctx.lineWidth = isCurrent ? 2.2 : isQuestHint || isCity || isExit ? 2.0 : 1.2;
      ctx.globalAlpha = mazeData ? 0.45 : isCurrent || isQuestHint || isCity ? 1.0 : 0.82;
      ctx.stroke();

      if (mazeData) {
        drawMazeWalls(
          ctx,
          verts,
          getOpenEdges(mazeData, coord.id),
          getBoundaryEdges(mazeData, coord.id),
          true,
          true
        );
      }

      // Distance/level label at tile centroid
      const [cx, cy] = toScreen(coordToXY(coord));
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = isExit
        ? '#6ee7b7'
        : isKeystone
          ? '#67e8f9'
          : isQuestHint
            ? '#fde047'
            : isCity
              ? '#fef08a'
              : '#f8fafc';
      ctx.font = `700 ${Math.max(10, Math.round(w * 0.075))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = isExit
        ? '★'
        : isKeystone
          ? '❖'
          : isQuestHint
            ? `◆${depth}`
            : `${depth}`;
      ctx.fillText(label, cx, cy);
    }

    // Exact Origin Point (0, 0) marker on minimap (or golden rim arrow if off-map)
    const [ox, oy] = toScreen([0, 0]);
    const margin = 12;
    const inView = ox >= margin && ox <= w - margin && oy >= margin && oy <= h - margin;
    ctx.save();
    ctx.globalAlpha = 1;
    if (inView) {
      // Glowing golden origin point + subtle crosshair
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(ox - 9, oy);
      ctx.lineTo(ox + 9, oy);
      ctx.moveTo(ox, oy - 9);
      ctx.lineTo(ox, oy + 9);
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ox, oy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Edge-clamped HUD arrow on minimap rim pointing directly at exact origin (0, 0)
      const dx = ox - w * 0.5;
      const dy = oy - h * 0.5;
      const ang = Math.atan2(dy, dx);
      const maxX = w * 0.5 - 10;
      const maxY = h * 0.5 - 10;
      const scale = Math.min(
        Math.abs(dx) > 1e-4 ? maxX / Math.abs(dx) : Infinity,
        Math.abs(dy) > 1e-4 ? maxY / Math.abs(dy) : Infinity
      );
      const ax = w * 0.5 + dx * scale;
      const ay = h * 0.5 + dy * scale;
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-5, -4.5);
      ctx.lineTo(-2.5, 0);
      ctx.lineTo(-5, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0b1020';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    // Hero marker locked at exact center of the minimap with facing pointer
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.globalAlpha = 1;
    if (hero) {
      const ang = hero.facingAngle + rotRad; // aligns straight up (-PI/2) in Turn-Centric / FP
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-4.5, -4.5);
      ctx.lineTo(-2.5, 0);
      ctx.lineTo(-4.5, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Full-screen Atlas ([M]): all visited pents centered on Origin
  const toScreen = ([x, y]) => [w * 0.5 + x * zoom, h * 0.5 - y * zoom];

  const tiles = [];
  for (const st of worldStore.pents.values()) {
    const coord = parseCoordId(st.id);
    if (sheetFilter === 'day' && coord.sigma !== 0) continue;
    if (sheetFilter === 'night' && coord.sigma !== 1) continue;
    tiles.push({ coord, state: st });
  }

  tiles.sort((a, b) => {
    const aCur = a.coord.sigma === currentCoord.sigma ? 1 : 0;
    const bCur = b.coord.sigma === currentCoord.sigma ? 1 : 0;
    if (aCur !== bCur) return aCur - bCur;
    return a.state.depth - b.state.depth;
  });

  const mazeData = worldStore?.isMazeMode() ? worldStore.mazeData : null;
  for (const { coord, state } of tiles) {
    const verts = tileVerticesXY(coord).map(toScreen);
    const sameSheet = coord.sigma === currentCoord.sigma;
    const isCurrent = coord.id === currentCoord.id;
    const isOrigin = coord.id === ORIGIN_COORD.id;
    const isCity = isOrigin || worldStore.isCityTile(coord.id);
    const mazeRec = mazeData ? mazeData.tiles.get(coord.id) : null;
    const isExit = Boolean(mazeRec?.isExit);
    const isKeystone = Boolean(mazeRec?.isKeystone);

    ctx.beginPath();
    verts.forEach(([sx, sy], i) => {
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.closePath();

    const baseCol = isExit
      ? '#34d399'
      : isKeystone
        ? '#22d3ee'
        : isCity
          ? '#f59e0b'
          : state.isShrine
            ? '#c084fc'
            : threatColor(state.depth, heroLevel);

    ctx.fillStyle = baseCol;
    ctx.globalAlpha = isCurrent ? 0.55 : isCity || isExit ? 0.42 : sameSheet ? 0.28 : 0.11;
    ctx.fill();

    ctx.strokeStyle = isCurrent ? '#38bdf8' : baseCol;
    ctx.lineWidth = isCurrent ? 2.5 : isCity || isExit ? 2.0 : sameSheet ? 1.1 : 0.6;
    ctx.globalAlpha = mazeData
      ? sameSheet
        ? 0.35
        : 0.15
      : isCurrent || isCity
        ? 1.0
        : sameSheet
          ? 0.85
          : 0.35;
    ctx.stroke();

    if (mazeData) {
      drawMazeWalls(
        ctx,
        verts,
        getOpenEdges(mazeData, coord.id),
        getBoundaryEdges(mazeData, coord.id),
        false,
        sameSheet || isCurrent
      );
    }

    const [cx, cy] = toScreen(coordToXY(coord));
    if (zoom >= 24 && (sameSheet || isCurrent || isCity || isExit || isKeystone || state.isShrine)) {
      ctx.globalAlpha = isCurrent || isCity || isExit ? 1 : 0.85;
      ctx.fillStyle = isExit ? '#6ee7b7' : isKeystone ? '#67e8f9' : '#f8fafc';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = isOrigin
        ? '★0'
        : isExit
          ? '⬟EXIT'
          : isKeystone
            ? `❖${state.depth}`
            : isCity
              ? `⚑${state.depth}`
              : state.isShrine
                ? `✦${state.depth}`
                : `${state.depth}`;
      ctx.fillText(label, cx, cy);
    }
  }

  const [tileCx, tileCy] = coordToXY(currentCoord);
  const hx = tileCx + (hero ? hero.x / WORLD_SCALE : 0);
  const hy = tileCy - (hero ? hero.z / WORLD_SCALE : 0);
  const [curX, curY] = toScreen([hx, hy]);

  // Exact Origin Point (0, 0) crosshair on full Atlas
  const [aox, aoy] = toScreen([0, 0]);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(aox, aoy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(aox - 10, aoy);
  ctx.lineTo(aox + 10, aoy);
  ctx.moveTo(aox, aoy - 10);
  ctx.lineTo(aox, aoy + 10);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(aox, aoy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(curX, curY, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
