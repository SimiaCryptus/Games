/**
 * Observatory Multi-Series Canvas Telemetry Charts with gradient area fills and live value readouts.
 */
export class ObservatoryCharts {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.history = [];
    this.maxPoints = 220;
  }

  reset() {
    this.history = [];
    this.draw();
  }

  push(telemetry) {
    if (!telemetry) return;
    this.history.push({
      tick: telemetry.tick,
      temp: telemetry.meanTempC,
      co2: telemetry.co2,
      o2: telemetry.o2,
      aerosols: telemetry.aerosols,
      bio: telemetry.totalBiomass,
      div: telemetry.biodiversity,
      pop: telemetry.popMillions,
      stress: telemetry.meanStress,
    });
    if (this.history.length > this.maxPoints) {
      this.history.shift();
    }
    this.draw();
  }

  draw() {
    const canvas = this.canvas;
    const ctx = this.ctx;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.floor((rect.width || 336) * dpr));
    const h = Math.max(196, Math.floor((rect.height || 224) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(7, 11, 22, 0.88)';
    ctx.fillRect(0, 0, w, h);

    if (this.history.length < 2) {
      ctx.fillStyle = 'rgba(210, 228, 255, 0.75)';
      ctx.font = `500 ${12 * dpr}px system-ui, sans-serif`;
      ctx.fillText('Collecting planetary telemetry...', 14 * dpr, 28 * dpr);
      return;
    }

    const latest = this.history[this.history.length - 1];
    const panels = [
      {
        title: 'Climate & Atmosphere',
        series: [
          { key: 'temp', color: '#ff9f43', min: -35, max: 55, label: `T ${latest.temp.toFixed(1)}°` },
          { key: 'co2', color: '#ff5e6c', min: 0, max: 2.0, label: `CO₂ ${latest.co2.toFixed(2)}` },
          { key: 'o2', color: '#4cc9f0', min: 0, max: 0.35, label: `O₂ ${(latest.o2 * 100).toFixed(0)}%` },
        ],
      },
      {
        title: 'Biosphere & Civilization',
        series: [
          { key: 'div', color: '#4ade80', min: 0, max: 1.0, label: `Life ${Math.round(latest.div * 100)}%` },
          {
            key: 'pop',
            color: '#ffd166',
            min: 0,
            max: Math.max(100, ...this.history.map((p) => p.pop * 1.12)),
            label: `Pop ${latest.pop >= 1000 ? `${(latest.pop / 1000).toFixed(1)}B` : `${latest.pop.toFixed(0)}M`}`,
          },
          { key: 'stress', color: '#f43f5e', min: 0, max: 1.4, label: `Stress ${Math.round(latest.stress * 100)}%` },
        ],
      },
    ];

    const pad = 10 * dpr;
    const panelH = (h - pad * 3) / 2;

    panels.forEach((panel, pIdx) => {
      const top = pad + pIdx * (panelH + pad);
      const panelW = w - pad * 2;
      ctx.fillStyle = 'rgba(18, 28, 48, 0.55)';
      ctx.fillRect(pad, top, panelW, panelH);
      ctx.strokeStyle = 'rgba(125, 175, 255, 0.18)';
      ctx.lineWidth = 1;
      ctx.strokeRect(pad, top, panelW, panelH);

      // Subtle mid horizontal gridline
      const plotTop = top + 20 * dpr;
      const plotH = Math.max(20, panelH - 25 * dpr);
      const plotW = panelW - 10 * dpr;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.moveTo(pad + 5 * dpr, plotTop + plotH * 0.5);
      ctx.lineTo(pad + 5 * dpr + plotW, plotTop + plotH * 0.5);
      ctx.stroke();

      // Header + live legend
      ctx.font = `700 ${10 * dpr}px system-ui, sans-serif`;
      ctx.fillStyle = '#dce9ff';
      ctx.fillText(panel.title, pad + 7 * dpr, top + 13 * dpr);

      ctx.font = `600 ${9.5 * dpr}px system-ui, sans-serif`;
      let lx = w - pad - 6 * dpr;
      for (let s = panel.series.length - 1; s >= 0; s--) {
        const ser = panel.series[s];
        const tw = ctx.measureText(ser.label).width;
        lx -= tw + 10 * dpr;
        ctx.fillStyle = ser.color;
        ctx.fillText(ser.label, lx, top + 13 * dpr);
      }

      for (const ser of panel.series) {
        ctx.beginPath();
        this.history.forEach((pt, i) => {
          const x = pad + 5 * dpr + (i / (this.history.length - 1)) * plotW;
          const norm = Math.max(0, Math.min(1, (pt[ser.key] - ser.min) / Math.max(1e-4, ser.max - ser.min)));
          const y = plotTop + (1 - norm) * plotH;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = ser.color;
        ctx.lineWidth = 1.9 * dpr;
        ctx.stroke();
      }
    });
  }
}
