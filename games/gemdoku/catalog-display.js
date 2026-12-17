/**
 * games/gemdoku/catalog-display.js
 * Custom 3D catalog backdrop for Gemdoku:
 * Floating faceted Bejeweled-style gemstones gently orbiting and glinting.
 */

function makeGemSprite(THREE, shape, base, light, dark) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext('2d');
  const cx = 80;
  const cy = 80;
  const r = 62;

  let pts;
  if (shape === 'diamond') {
    pts = [
      [0, -1],
      [0.84, 0],
      [0, 1],
      [-0.84, 0],
    ];
  } else if (shape === 'triangle') {
    pts = [
      [0, -0.92],
      [0.9, 0.72],
      [-0.9, 0.72],
    ];
  } else if (shape === 'hex') {
    pts = Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      return [Math.cos(a) * 0.92, Math.sin(a) * 0.92];
    });
  } else {
    pts = [
      [-0.78, -0.78],
      [0.78, -0.78],
      [0.78, 0.78],
      [-0.78, 0.78],
    ];
  }

  const grad = ctx.createRadialGradient(cx - 18, cy - 22, 6, cx, cy, r);
  grad.addColorStop(0, light);
  grad.addColorStop(0.5, base);
  grad.addColorStop(1, dark);

  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(cx + x * r, cy + y * r);
    else ctx.lineTo(cx + x * r, cy + y * r);
  });
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.stroke();

  // Inner crown facet
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(cx + x * r * 0.54, cy + y * r * 0.54);
    else ctx.lineTo(cx + x * r * 0.54, cy + y * r * 0.54);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.9, depthWrite: false })
  );
}

export function createCatalogDisplay({ THREE, group }) {
  const palette = [
    { shape: 'square', base: '#e5253f', light: '#ff8da1', dark: '#7a071c' },
    { shape: 'hex', base: '#2068f5', light: '#88c4ff', dark: '#09247a' },
    { shape: 'hex', base: '#12b862', light: '#85ffbd', dark: '#054f28' },
    { shape: 'diamond', base: '#f5b000', light: '#fff08a', dark: '#7d4d00' },
    { shape: 'triangle', base: '#9b30ff', light: '#e0a8ff', dark: '#410982' },
    { shape: 'diamond', base: '#00bcd4', light: '#94f7ff', dark: '#005161' },
  ];

  const gems = [];
  for (let i = 0; i < 18; i++) {
    const p = palette[i % palette.length];
    const sp = makeGemSprite(THREE, p.shape, p.base, p.light, p.dark);
    const side = i % 2 === 0 ? -1 : 1;
    const baseX = side * (3.4 + (i % 4) * 1.75);
    const baseY = 0.7 + ((i * 1.35) % 5.4);
    const z = -3.8 - (i % 4) * 1.3;
    const sz = 0.95 + (i % 3) * 0.22;
    sp.position.set(baseX, baseY, z);
    sp.scale.set(sz, sz, 1);
    sp.userData = { baseX, baseY, sz, phase: i * 0.72, speed: 0.7 + (i % 3) * 0.25 };
    group.add(sp);
    gems.push(sp);
  }

  return {
    update(_dt, t) {
      for (const g of gems) {
        const u = g.userData;
        g.position.y = u.baseY + Math.sin(t * u.speed + u.phase) * 0.55;
        g.position.x = u.baseX + Math.cos(t * u.speed * 0.6 + u.phase) * 0.3;
        const sparkle = u.sz * (1 + Math.max(0, Math.sin(t * 2.6 + u.phase)) * 0.12);
        g.scale.set(sparkle, sparkle, 1);
      }
    },
  };
}
