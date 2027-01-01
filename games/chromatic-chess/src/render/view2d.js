/**
 * Crisp, ultra-usable 2D Canvas tactical board renderer for arbitrary W x H boards.
 * Supports click-to-move, drag-and-drop, legal-move indicators, Archer rifle markers,
 * hint arrows, and live ThemeCAD chromatic tokens.
 */
import { PIECE_CATALOG } from '../game/variants.js';
import { drawPieceVector2D, resolveCssRgb } from './pieceIcons2d.js';

export class View2D {
  constructor(container, { onSquareClick, onMoveAttempt, onHoverPiece } = {}) {
    this.container = container;
    this.onSquareClick = onSquareClick || (() => {});
    this.onMoveAttempt = onMoveAttempt || (() => {});
    this.onHoverPiece = onHoverPiece || (() => {});

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'board-canvas-2d';
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'Chromatic Chess 2D Board');
    this.ctx = this.canvas.getContext('2d');

    this.state = null;
    this.tokens = null;
    this.flipped = false;
    this.selectedSq = null;
    this.hintMove = null;
    this.showCoords = true;
    this.showThreatMap = false;

    this._drag = null;
    this._layout = { ox: 0, oy: 0, tile: 64, w: 8, h: 8, isHex: false, hexR: 28, hexCenters: new Map() };
    this._boundResize = () => this.resize();
    this._bindPointer();
  }

  mount() {
    this.container.innerHTML = '';
    this.container.appendChild(this.canvas);
    window.addEventListener('resize', this._boundResize);
    this.resize();
  }

  unmount() {
    window.removeEventListener('resize', this._boundResize);
    if (this.canvas.parentNode === this.container) {
      this.container.removeChild(this.canvas);
    }
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(240, Math.floor(rect.width));
    const ch = Math.max(240, Math.floor(rect.height));
    this.canvas.width = Math.floor(cw * dpr);
    this.canvas.height = Math.floor(ch * dpr);
    this.canvas.style.width = `${cw}px`;
    this.canvas.style.height = `${ch}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._cw = cw;
    this._ch = ch;
    this.render();
  }

  setState(state, { selectedSq = null, flipped = false, hintMove = null, tokens = null, showThreatMap = false } = {}) {
    this.state = state;
    this.selectedSq = selectedSq;
    this.flipped = flipped;
    this.hintMove = hintMove;
    this.showThreatMap = showThreatMap;
    if (tokens) this.tokens = tokens;
    this.render();
  }

  _sqToPixel(f, r) {
    const { ox, oy, tile, w, h } = this._layout;
    const df = this.flipped ? w - 1 - f : f;
    const dr = this.flipped ? r : h - 1 - r;
    return { x: ox + df * tile, y: oy + dr * tile };
  }

  _pixelToSq(px, py) {
    if (this._layout.isHex) {
      const maxR2 = (this._layout.hexR * 0.96) ** 2;
      let bestSq = null;
      let bestD2 = maxR2;
      for (const [sq, c] of this._layout.hexCenters.entries()) {
        const d2 = (px - c.cx) ** 2 + (py - c.cy) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestSq = sq;
        }
      }
      return bestSq;
    }
    const { ox, oy, tile, w, h } = this._layout;
    const df = Math.floor((px - ox) / tile);
    const dr = Math.floor((py - oy) / tile);
    if (df < 0 || df >= w || dr < 0 || dr >= h) return null;
    const f = this.flipped ? w - 1 - df : df;
    const r = this.flipped ? dr : h - 1 - dr;
    return r * w + f;
  }

  _bindPointer() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !this.state) return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const sq = this._pixelToSq(px, py);
      if (sq === null) return;

      const piece = this.state.pieces.find((p) => p.sq === sq);
      if (piece && piece.c === this.state.turn) {
        this._drag = { from: sq, piece, px, py, moved: false };
        this.canvas.setPointerCapture(e.pointerId);
      }
      this.onSquareClick(sq);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.state) return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const sq = this._pixelToSq(px, py);
      const piece = sq !== null ? this.state.pieces.find((p) => p.sq === sq) : null;
      this.onHoverPiece(piece || null);

      if (this._drag) {
        if (Math.hypot(px - this._drag.px, py - this._drag.py) > 6) {
          this._drag.moved = true;
        }
        this._drag.px = px;
        this._drag.py = py;
        this.render();
      }
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (!this._drag) return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const toSq = this._pixelToSq(px, py);
      const drag = this._drag;
      this._drag = null;
      if (drag.moved && toSq !== null && toSq !== drag.from) {
        this.onMoveAttempt(drag.from, toSq);
      }
      this.render();
    });
  }

  render() {
    const ctx = this.ctx;
    if (!ctx || !this._cw || !this._ch) return;
    const t = this.tokens || {
      canvas: '#14172a',
      surface1: '#1e233b',
      surface2: '#2b3252',
      text: '#eef2ff',
      textMuted: '#9aa7d0',
      border: '#59679c',
      brand: '#64a8ff',
      accent: '#ffb75c',
      danger: '#ff5d6c',
      warning: '#ffd166',
      success: '#4ce0a2',
      portal: '#a78bfa',
    };

    ctx.clearRect(0, 0, this._cw, this._ch);
    if (!this.state) return;

    if (this.state.topology === 'hex') {
      this._renderHex(ctx, t);
      return;
    }

    const w = this.state.width;
    const h = this.state.height;
    const pad = 26;
    const tile = Math.floor(Math.min((this._cw - pad * 2) / w, (this._ch - pad * 2) / h));
    const boardW = tile * w;
    const boardH = tile * h;
    const ox = Math.floor((this._cw - boardW) / 2);
    const oy = Math.floor((this._ch - boardH) / 2);
    this._layout = { ox, oy, tile, w, h, isHex: false, hexR: 28, hexCenters: new Map() };

    // Frame shadow & border
    ctx.save();
    ctx.fillStyle = t.surface1;
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(ox - 8, oy - 8, boardW + 16, boardH + 16, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Legal targets for selected square
    const legalFromSelected = new Map();
    if (this.selectedSq !== null) {
      for (const m of this.state.legalMoves) {
        if (m.from === this.selectedSq) {
          legalFromSelected.set(m.to, m);
        }
      }
    }

    // Optional threat/activity heatmap (destinations reachable by current side)
    const threatCounts = new Map();
    if (this.showThreatMap) {
      for (const m of this.state.legalMoves) {
        threatCounts.set(m.to, (threatCounts.get(m.to) || 0) + 1);
      }
    }

    // Luminance-aware high-contrast board square colors across BOTH dark and light themes
    const cRgb = resolveCssRgb(t.canvas, '#14172a');
    const bRgb = resolveCssRgb(t.border, '#59679c');
    const brRgb = resolveCssRgb(t.brand, '#64a8ff');
    const s2Rgb = resolveCssRgb(t.surface2, '#2b3252');
    const canvasLum = (0.2126 * cRgb.r + 0.7152 * cRgb.g + 0.0722 * cRgb.b) / 255;

    let lightSqFill;
    let darkSqFill;
    if (canvasLum > 0.42) {
      // Light palette (Aurora Dawn, Solstice Gold, Royal Slate)
      lightSqFill = `rgb(${Math.round(cRgb.r * 0.45 + 255 * 0.55)}, ${Math.round(cRgb.g * 0.45 + 255 * 0.55)}, ${Math.round(cRgb.b * 0.45 + 255 * 0.55)})`;
      darkSqFill = `rgb(${Math.round(bRgb.r * 0.55 + brRgb.r * 0.2)}, ${Math.round(bRgb.g * 0.55 + brRgb.g * 0.2)}, ${Math.round(bRgb.b * 0.55 + brRgb.b * 0.2)})`;
    } else {
      // Dark palette (Chromatic Prime, Synthwave, Rosewood, Hydro Zone)
      lightSqFill = `rgb(${Math.min(255, Math.round(s2Rgb.r * 0.65 + 235 * 0.35))}, ${Math.min(255, Math.round(s2Rgb.g * 0.65 + 240 * 0.35))}, ${Math.min(255, Math.round(s2Rgb.b * 0.65 + 255 * 0.35))})`;
      darkSqFill = cRgb.css;
    }

    // Draw squares
    for (let r = 0; r < h; r++) {
      for (let f = 0; f < w; f++) {
        const sq = r * w + f;
        const { x, y } = this._sqToPixel(f, r);
        const isLight = (f + r) % 2 === 1;

        ctx.fillStyle = isLight ? lightSqFill : darkSqFill;
        ctx.fillRect(x, y, tile, tile);

        // Last move highlight
        if (this.state.lastMove && (this.state.lastMove.from === sq || this.state.lastMove.to === sq)) {
          ctx.fillStyle = t.accent;
          ctx.globalAlpha = 0.28;
          ctx.fillRect(x, y, tile, tile);
          ctx.globalAlpha = 1;
        }

        // Selected highlight
        if (this.selectedSq === sq) {
          ctx.fillStyle = t.brand;
          ctx.globalAlpha = 0.36;
          ctx.fillRect(x, y, tile, tile);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = t.brand;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x + 1.5, y + 1.5, tile - 3, tile - 3);
        }

        // Optional threat heatmap
        if (this.showThreatMap && threatCounts.has(sq)) {
          const cnt = Math.min(threatCounts.get(sq), 4);
          ctx.fillStyle = t.portal;
          ctx.globalAlpha = 0.08 * cnt;
          ctx.fillRect(x, y, tile, tile);
          ctx.globalAlpha = 1;
        }

        // Legal move markers
        const lm = legalFromSelected.get(sq);
        if (lm) {
          if (lm.kind === 'rifle') {
            // Archer ranged shot crosshair
            ctx.strokeStyle = t.danger;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(x + tile / 2, y + tile / 2, tile * 0.36, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x + tile * 0.22, y + tile / 2);
            ctx.lineTo(x + tile * 0.78, y + tile / 2);
            ctx.moveTo(x + tile / 2, y + tile * 0.22);
            ctx.lineTo(x + tile / 2, y + tile * 0.78);
            ctx.stroke();
          } else if (lm.kind === 'capture' || lm.kind === 'ep') {
            ctx.strokeStyle = t.accent;
            ctx.lineWidth = Math.max(3, tile * 0.08);
            ctx.beginPath();
            ctx.arc(x + tile / 2, y + tile / 2, tile * 0.42, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.fillStyle = t.brand;
            ctx.globalAlpha = 0.75;
            ctx.beginPath();
            ctx.arc(x + tile / 2, y + tile / 2, tile * 0.16, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }
    }

    // Coordinates
    if (this.showCoords) {
      ctx.font = `600 ${Math.max(10, Math.floor(tile * 0.19))}px system-ui, sans-serif`;
      ctx.fillStyle = t.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let f = 0; f < w; f++) {
        const df = this.flipped ? w - 1 - f : f;
        const ch = String.fromCharCode(97 + f);
        ctx.fillText(ch, ox + df * tile + tile / 2, oy + boardH + 15);
      }
      for (let r = 0; r < h; r++) {
        const dr = this.flipped ? r : h - 1 - r;
        ctx.fillText(String(r + 1), ox - 15, oy + dr * tile + tile / 2);
      }
    }

    // Draw pieces
    for (const p of this.state.pieces) {
      if (this._drag && this._drag.moved && this._drag.from === p.sq) continue;
      const { x, y } = this._sqToPixel(p.f, p.r);
      const isCheckedKing =
        this.state.inCheck && p.k === 'K' && p.c === this.state.turn;
      if (isCheckedKing) {
        const grad = ctx.createRadialGradient(
          x + tile / 2,
          y + tile / 2,
          tile * 0.1,
          x + tile / 2,
          y + tile / 2,
          tile * 0.5,
        );
        grad.addColorStop(0, t.danger);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, tile, tile);
      }
      this._drawPiece(ctx, p, x + tile / 2, y + tile / 2, tile, t);
    }

    // Hint arrow
    if (this.hintMove) {
      this._drawArrow(ctx, this.hintMove.from, this.hintMove.to, t.success);
    }

    // Dragged piece on top
    if (this._drag && this._drag.moved) {
      this._drawPiece(ctx, this._drag.piece, this._drag.px, this._drag.py, tile * 1.12, t);
    }
  }

  _drawPiece(ctx, p, cx, cy, tile, t) {
    drawPieceVector2D(ctx, p.k, p.c, cx, cy, tile, t);
    const info = PIECE_CATALOG[p.k];
    if (info?.exotic && tile >= 38) {
      // Subtle corner code pill for exotic pieces so players can identify unfamiliar fairy pieces at a glance
      ctx.save();
      const bx = cx + tile * 0.33;
      const by = cy - tile * 0.34;
      const br = Math.max(7, tile * 0.125);
      ctx.fillStyle = p.c === 'w' ? t.brand : t.accent;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111526';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.font = `800 ${Math.max(8, Math.floor(tile * 0.15))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0f1322';
      ctx.fillText(p.k, bx, by + 0.5);
      ctx.restore();
    }
  }

  _renderHex(ctx, t) {
    const R = this.state.hexRadius || 5;
    const cells = this.state.hexCells || [];
    const SQRT3 = Math.sqrt(3);
    const hexR = Math.min(
      (this._cw - 36) / (3 * R + 2.2),
      (this._ch - 36) / (SQRT3 * (2 * R + 1.2)),
    );
    const centers = new Map();
    const flip = this.flipped ? -1 : 1;
    const midX = this._cw / 2;
    const midY = this._ch / 2;

    for (const cell of cells) {
      const cx = midX + flip * (1.5 * cell.q * hexR);
      const cy = midY - flip * (SQRT3 * (cell.r + cell.q * 0.5) * hexR);
      centers.set(cell.sq, { cx, cy, ...cell });
    }
    this._layout = { ox: 0, oy: 0, tile: hexR * 1.72, w: 11, h: 11, isHex: true, hexR, hexCenters: centers };

    // 3-color chromatic hex palette (light, mid, dark)
    const cRgb = resolveCssRgb(t.canvas, '#14172a');
    const bRgb = resolveCssRgb(t.border, '#59679c');
    const brRgb = resolveCssRgb(t.brand, '#64a8ff');
    const s2Rgb = resolveCssRgb(t.surface2, '#2b3252');
    const canvasLum = (0.2126 * cRgb.r + 0.7152 * cRgb.g + 0.0722 * cRgb.b) / 255;

    let hexPalette;
    if (canvasLum > 0.42) {
      const c0 = `rgb(${Math.round(cRgb.r * 0.45 + 255 * 0.55)}, ${Math.round(cRgb.g * 0.45 + 255 * 0.55)}, ${Math.round(cRgb.b * 0.45 + 255 * 0.55)})`;
      const c1 = `rgb(${Math.round(bRgb.r * 0.52 + 255 * 0.48)}, ${Math.round(bRgb.g * 0.52 + 255 * 0.48)}, ${Math.round(bRgb.b * 0.52 + 255 * 0.48)})`;
      const c2 = `rgb(${Math.round(bRgb.r * 0.55 + brRgb.r * 0.22)}, ${Math.round(bRgb.g * 0.55 + brRgb.g * 0.22)}, ${Math.round(bRgb.b * 0.55 + brRgb.b * 0.22)})`;
      hexPalette = [c0, c1, c2];
    } else {
      const c0 = `rgb(${Math.min(255, Math.round(s2Rgb.r * 0.62 + 235 * 0.38))}, ${Math.min(255, Math.round(s2Rgb.g * 0.62 + 240 * 0.38))}, ${Math.min(255, Math.round(s2Rgb.b * 0.62 + 255 * 0.38))})`;
      const c1 = `rgb(${Math.round((s2Rgb.r + cRgb.r) * 0.56)}, ${Math.round((s2Rgb.g + cRgb.g) * 0.56)}, ${Math.round((s2Rgb.b + cRgb.b) * 0.56)})`;
      const c2 = cRgb.css;
      hexPalette = [c0, c1, c2];
    }

    const traceHex = (cx, cy, r) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const hx = cx + r * Math.cos(a);
        const hy = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
    };

    const legalFromSelected = new Map();
    if (this.selectedSq !== null) {
      for (const m of this.state.legalMoves) {
        if (m.from === this.selectedSq) legalFromSelected.set(m.to, m);
      }
    }

    const threatCounts = new Map();
    if (this.showThreatMap) {
      for (const m of this.state.legalMoves) {
        threatCounts.set(m.to, (threatCounts.get(m.to) || 0) + 1);
      }
    }

    for (const [sq, c] of centers.entries()) {
      traceHex(c.cx, c.cy, hexR * 0.985);
      ctx.fillStyle = hexPalette[c.ci % 3];
      ctx.fill();
      ctx.strokeStyle = t.border;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (this.state.lastMove && (this.state.lastMove.from === sq || this.state.lastMove.to === sq)) {
        traceHex(c.cx, c.cy, hexR * 0.94);
        ctx.fillStyle = t.accent;
        ctx.globalAlpha = 0.3;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (this.selectedSq === sq) {
        traceHex(c.cx, c.cy, hexR * 0.94);
        ctx.fillStyle = t.brand;
        ctx.globalAlpha = 0.38;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = t.brand;
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
      if (this.showThreatMap && threatCounts.has(sq)) {
        traceHex(c.cx, c.cy, hexR * 0.94);
        ctx.fillStyle = t.portal;
        ctx.globalAlpha = 0.09 * Math.min(threatCounts.get(sq), 4);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      const lm = legalFromSelected.get(sq);
      if (lm) {
        if (lm.kind === 'rifle') {
          ctx.strokeStyle = t.danger;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(c.cx, c.cy, hexR * 0.52, 0, Math.PI * 2);
          ctx.stroke();
        } else if (lm.kind === 'capture' || lm.kind === 'ep') {
          ctx.strokeStyle = t.accent;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(c.cx, c.cy, hexR * 0.64, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = t.brand;
          ctx.globalAlpha = 0.82;
          ctx.beginPath();
          ctx.arc(c.cx, c.cy, hexR * 0.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }

    // Draw pieces on hexes
    const pieceTile = hexR * 1.68;
    for (const p of this.state.pieces) {
      if (this._drag && this._drag.moved && this._drag.from === p.sq) continue;
      const c = centers.get(p.sq);
      if (!c) continue;
      if (this.state.inCheck && p.k === 'K' && p.c === this.state.turn) {
        traceHex(c.cx, c.cy, hexR * 0.92);
        ctx.fillStyle = t.danger;
        ctx.globalAlpha = 0.42;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      this._drawPiece(ctx, p, c.cx, c.cy, pieceTile, t);
    }

    if (this.hintMove) {
      const c1 = centers.get(this.hintMove.from);
      const c2 = centers.get(this.hintMove.to);
      if (c1 && c2) this._drawArrowPoints(ctx, c1.cx, c1.cy, c2.cx, c2.cy, pieceTile, t.success);
    }

    if (this._drag && this._drag.moved) {
      this._drawPiece(ctx, this._drag.piece, this._drag.px, this._drag.py, pieceTile * 1.12, t);
    }
  }

  _drawArrow(ctx, fromSq, toSq, color) {
    const { w, tile } = this._layout;
    const f1 = fromSq % w;
    const r1 = Math.floor(fromSq / w);
    const f2 = toSq % w;
    const r2 = Math.floor(toSq / w);
    const p1 = this._sqToPixel(f1, r1);
    const p2 = this._sqToPixel(f2, r2);
    this._drawArrowPoints(ctx, p1.x + tile / 2, p1.y + tile / 2, p2.x + tile / 2, p2.y + tile / 2, tile, color);
  }

  _drawArrowPoints(ctx, x1, y1, x2, y2, tile, color) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const head = tile * 0.28;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = Math.max(4, tile * 0.12);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(angle) * head * 0.6, y2 - Math.sin(angle) * head * 0.6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle - 0.5), y2 - head * Math.sin(angle - 0.5));
    ctx.lineTo(x2 - head * Math.cos(angle + 0.5), y2 - head * Math.sin(angle + 0.5));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
