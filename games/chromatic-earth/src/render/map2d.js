/**
 * Crisp High-DPI 512x256 Geodesic-Hex Projected 2D World Map Renderer
 * with animated wind streamlines, golden city-light bloom, lat/lon graticule,
 * and interactive brush cursor.
 */
export class Map2DRenderer {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onPickCell = callbacks.onPickCell || (() => {});
    this.onHoverCell = callbacks.onHoverCell || (() => {});

    this.width = 512;
    this.height = 256;
    this.activeTool = 'inspect';
    this.brushRadius = 3;
    this.overlay = 'biome';
    this.hoverCell = null;
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'stage-canvas stage-canvas-2d';
    this.canvas.style.display = 'none';
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    this.offscreen = document.createElement('canvas');
    this.offCtx = this.offscreen.getContext('2d');
    this.imgData = null;
    this.lastAux = null;

    this.isPainting = false;
    this.mapRect = { x: 0, y: 0, w: 1, h: 1 };

    // Pre-seed 90 wind streamline particles for Temp & Water overlays
    this.windParticles = Array.from({ length: 90 }, (_, i) => ({
      u: (i * 0.6180339) % 1,
      v: ((i + 0.5) / 90),
      len: 0.018 + (i % 5) * 0.004,
    }));

    this._bindEvents();
    this.resize();
  }

  setTool(tool, radius = 3) {
    this.activeTool = tool;
    this.brushRadius = radius;
  }

  setOverlay(overlay) {
    this.overlay = overlay;
  }

  updateFrame(frame) {
    if (!frame || !frame.mapRgba) return;
    const width = frame.mapWidth;
    const height = frame.mapHeight;
    if (width !== this.width || height !== this.height || !this.imgData) {
      this.width = width;
      this.height = height;
      this.offscreen.width = width;
      this.offscreen.height = height;
      this.imgData = this.offCtx.createImageData(width, height);
    }
    this.imgData.data.set(frame.mapRgba);
    this.offCtx.putImageData(this.imgData, 0, 0);
    this.lastAux = frame.mapAux;
  }

  _cellFromEvent(ev) {
    const rect = this.canvas.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (this.canvas.width / Math.max(1, rect.width));
    const py = (ev.clientY - rect.top) * (this.canvas.height / Math.max(1, rect.height));
    const { x, y, w, h } = this.mapRect;
    if (px < x || px > x + w || py < y || py > y + h) return null;
    const cx = Math.min(this.width - 1, Math.max(0, Math.floor(((px - x) / w) * this.width)));
    const cy = Math.min(this.height - 1, Math.max(0, Math.floor(((py - y) / h) * this.height)));
    return { x: cx, y: cy };
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (ev) => {
      this.canvas.setPointerCapture(ev.pointerId);
      const cell = this._cellFromEvent(ev);
      if (!cell) return;
      if (this.activeTool !== 'inspect') {
        this.isPainting = true;
        this.onPickCell(cell, true);
      } else {
        this.onPickCell(cell, false);
      }
    });

    this.canvas.addEventListener('pointermove', (ev) => {
      const cell = this._cellFromEvent(ev);
      this.hoverCell = cell;
      if (!cell) return;
      if (this.isPainting) {
        this.onPickCell(cell, true);
      } else {
        this.onHoverCell(cell);
      }
    });

    const endPtr = () => {
      this.isPainting = false;
    };
    this.canvas.addEventListener('pointerup', endPtr);
    this.canvas.addEventListener('pointercancel', endPtr);
    this.canvas.addEventListener('pointerleave', () => {
      this.hoverCell = null;
      this.isPainting = false;
    });
  }

  setVisible(visible) {
    this.canvas.style.display = visible ? 'block' : 'none';
    if (visible) this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
  }

  render(timeSec) {
    if (this.canvas.style.display === 'none') return;
    const ctx = this.ctx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    const padX = Math.max(24 * dpr, cw * 0.035);
    const padTop = Math.max(62 * dpr, ch * 0.09);
    const padBot = Math.max(118 * dpr, ch * 0.16);
    const availW = Math.max(120, cw - padX * 2);
    const availH = Math.max(60, ch - padTop - padBot);

    let mw = availW;
    let mh = mw * 0.5;
    if (mh > availH) {
      mh = availH;
      mw = mh * 2;
    }
    const mx = Math.floor((cw - mw) * 0.5);
    const my = Math.floor(padTop + (availH - mh) * 0.5);
    this.mapRect = { x: mx, y: my, w: mw, h: mh };

    ctx.save();

    // Outer ambient shadow & crisp bezel
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 28 * dpr;
    ctx.fillStyle = '#070c18';
    ctx.fillRect(mx - 3 * dpr, my - 3 * dpr, mw + 6 * dpr, mh + 6 * dpr);
    ctx.shadowBlur = 0;

    if (this.imgData) {
      // Nearest-neighbor keeps the 512x256 hex boundaries razor-sharp!
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.offscreen, mx, my, mw, mh);
    }

    // Subtle graticule + latitude coordinate ticks
    ctx.strokeStyle = 'rgba(210, 232, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const gx = mx + (mw * i) / 6;
      ctx.beginPath();
      ctx.moveTo(gx, my);
      ctx.lineTo(gx, my + mh);
      ctx.stroke();
    }
    const latLabels = ['60°N', '30°N', '0°', '30°S', '60°S'];
    ctx.font = `600 ${10 * dpr}px system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(210, 232, 255, 0.48)';
    for (let j = 1; j <= 5; j++) {
      const gy = my + (mh * j) / 6;
      ctx.beginPath();
      if (j === 3) {
        ctx.strokeStyle = 'rgba(110, 210, 255, 0.24)';
      } else {
        ctx.strokeStyle = 'rgba(210, 232, 255, 0.10)';
      }
      ctx.moveTo(mx, gy);
      ctx.lineTo(mx + mw, gy);
      ctx.stroke();
      ctx.fillText(latLabels[j - 1], mx + 6 * dpr, gy - 4 * dpr);
    }

    // Animated 3-cell atmospheric wind streamlines on Temp & Water overlays
    if ((this.overlay === 'temp' || this.overlay === 'moisture') && !this.reducedMotion) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = 1.4 * dpr;
      for (const p of this.windParticles) {
        const latDeg = (0.5 - p.v) * 180;
        const absLat = Math.abs(latDeg);
        const dir = absLat < 30 ? -1 : absLat < 60 ? 1 : -0.6;
        const uNow = (((p.u + timeSec * 0.035 * dir) % 1) + 1) % 1;
        const x0 = mx + uNow * mw;
        const y0 = my + p.v * mh;
        const dx = dir * p.len * mw;
        const dy = Math.sin(latDeg * 0.06) * 3 * dpr;
        if (x0 + dx >= mx && x0 + dx <= mx + mw) {
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + dx, y0 + dy);
          ctx.stroke();
        }
      }
    }

    // Golden city lights & active war/nuclear flashes
    if (this.lastAux) {
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 8.0);
      const cellW = mw / this.width;
      const cellH = mh / this.height;
      for (let i = 0; i < this.width * this.height; i += 2) {
        const city = this.lastAux[i * 4 + 1];
        const flash = this.lastAux[i * 4 + 3];
        if (city > 85 && this.overlay === 'biome') {
          const cx = i % this.width;
          const cy = Math.floor(i / this.width);
          ctx.fillStyle = `rgba(255, 212, 102, ${Math.min(0.85, city / 260).toFixed(2)})`;
          ctx.fillRect(mx + cx * cellW, my + cy * cellH, Math.max(2, cellW * 1.4), Math.max(2, cellH * 1.4));
        }
        if (flash > 90) {
          const cx = i % this.width;
          const cy = Math.floor(i / this.width);
          ctx.fillStyle = `rgba(255, 78, 42, ${(0.65 * pulse).toFixed(2)})`;
          ctx.fillRect(mx + cx * cellW, my + cy * cellH, Math.max(2.5, cellW * 2), Math.max(2.5, cellH * 2));
        }
      }
    }

    // Outer glass rim border
    ctx.strokeStyle = 'rgba(110, 195, 255, 0.38)';
    ctx.lineWidth = 1.5 * dpr;
    ctx.strokeRect(mx - 1, my - 1, mw + 2, mh + 2);

    // Interactive hover brush cursor
    if (this.hoverCell) {
      const cellW = mw / this.width;
      const cellH = mh / this.height;
      const hx = mx + (this.hoverCell.x + 0.5) * cellW;
      const hy = my + (this.hoverCell.y + 0.5) * cellH;
      const rad = this.activeTool === 'inspect' ? Math.max(7 * dpr, cellW * 2.5) : this.brushRadius * 8 * dpr;
      ctx.strokeStyle = '#6be8ff';
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.arc(hx, hy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  dispose() {
    this.canvas.remove();
  }
}
