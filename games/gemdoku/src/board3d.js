/**
 * Gemdoku 3D Board Renderer (Three.js)
 *
 * Renders an ornate 3D beveled jewel box with recessed sockets, golden sub-box
 * dividers, true 3D faceted crystal gemstones, dynamic Prism clues / notes /
 * remaining-candidate overlays, 3D sparkle particles, OrbitControls (orbit, pan,
 * zoom), and pixel-accurate raycasting + screen projection for the cell popout.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BOARD_CONFIGS } from './sudoku.js';
import { drawGem, drawPartialClue, getGemDef, getOuterPoints } from './gems.js';

const BOARD_WORLD_SPAN = 10.0; // Total inner grid span in world units

/**
 * Build a true 3D faceted crystal BufferGeometry (crown table + bevel girdle + pavilion)
 * from the normalized 2D polygon vertices of a gem cut.
 */
function buildFacetedGemGeometry(shape) {
  const outer = getOuterPoints(shape);
  const n = outer.length;
  const innerScale = shape === 'triangle' ? 0.5 : 0.56;
  const baseScale = 0.34;

  const yTop = 0.34;
  const yGirdle = 0.14;
  const yBottom = -0.06;

  // Use Three.js Shape / Triangulation for the crown table and bottom cap,
  // and explicit quads (2 triangles each) for every bevel & pavilion facet.
  const positions = [];

  const pushTri = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  // Crown table (fan from center (0, yTop, 0) - works cleanly for all star-shaped gem cuts)
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const p1 = outer[i];
    const p2 = outer[next];
    pushTri(
      0,
      yTop,
      0,
      p2[0] * innerScale,
      yTop,
      p2[1] * innerScale,
      p1[0] * innerScale,
      yTop,
      p1[1] * innerScale
    );
  }

  // Crown bevel facets (outer girdle <-> inner crown table)
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const o1 = outer[i];
    const o2 = outer[next];
    const i1x = o1[0] * innerScale;
    const i1z = o1[1] * innerScale;
    const i2x = o2[0] * innerScale;
    const i2z = o2[1] * innerScale;

    pushTri(o1[0], yGirdle, o1[1], i1x, yTop, i1z, i2x, yTop, i2z);
    pushTri(o1[0], yGirdle, o1[1], i2x, yTop, i2z, o2[0], yGirdle, o2[1]);
  }

  // Pavilion facets (outer girdle <-> lower base)
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const o1 = outer[i];
    const o2 = outer[next];
    const b1x = o1[0] * baseScale;
    const b1z = o1[1] * baseScale;
    const b2x = o2[0] * baseScale;
    const b2z = o2[1] * baseScale;

    pushTri(o1[0], yGirdle, o1[1], o2[0], yGirdle, o2[1], b2x, yBottom, b2z);
    pushTri(o1[0], yGirdle, o1[1], b2x, yBottom, b2z, b1x, yBottom, b1z);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Create a soft star sparkle sprite texture for 3D particle bursts. */
function createSparkleTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const cx = 32;
  const cy = 32;
  const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.2)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  // Crisp 4-point star core
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 26 : 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Create a crisp floating number label texture for accessibility mode. */
const numberTexCache = new Map();
function getNumberTexture(label) {
  if (numberTexCache.has(label)) return numberTexCache.get(label);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.font = '800 76px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(8, 12, 24, 0.88)';
  ctx.strokeText(label, 64, 68);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  numberTexCache.set(label, tex);
  return tex;
}

export class Board3D {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} callbacks
   * @param {(idx: number, clientX: number, clientY: number) => void} callbacks.onCellClick
   * @param {() => void} [callbacks.onCameraMove]
   */
  constructor(canvas, { onCellClick, onCameraMove } = {}) {
    this.canvas = canvas;
    this.onCellClick = onCellClick || (() => {});
    this.onCameraMove = onCameraMove || (() => {});

    this.size = 9;
    this.cellWorld = BOARD_WORLD_SPAN / 9;
    this.reducedMotion = false;
    this.viewMode = '3d'; // '3d' | 'top'
    this.defaultDistance = 14.5;
    this.zoomLevel = 1.0;

    // Scene & Renderer
    this.scene = new THREE.Scene();
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    // Camera
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
    this.camera.position.set(0, 12.2, 7.6);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.085;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 3.8;
    this.controls.maxDistance = 30.0;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minPolarAngle = 0.02;
    this.controls.target.set(0, 0, 0);

    this.controls.addEventListener('change', () => {
      const dist = this.camera.position.distanceTo(this.controls.target);
      this.zoomLevel = Math.max(0.35, Math.min(4.0, this.defaultDistance / Math.max(0.5, dist)));
      this.onCameraMove();
    });

    // Camera transition target
    this.camAnim = null;

    // Lighting — rich jewel-box lighting so every facet gleams
    const ambient = new THREE.AmbientLight(0xdbe8ff, 0.78);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xfff4d8, 0x1a2244, 0.72);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff8ea, 1.85);
    keyLight.position.set(-7, 16, 9);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x7fb4ff, 0.95);
    fillLight.position.set(10, 11, -7);
    this.scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xffd98a, 1.4, 34, 1.2);
    rimLight.position.set(0, 9, 0);
    this.scene.add(rimLight);

    // Groups
    this.boardGroup = new THREE.Group();
    this.scene.add(this.boardGroup);

    this.gemGroup = new THREE.Group();
    this.scene.add(this.gemGroup);

    this.overlayGroup = new THREE.Group();
    this.scene.add(this.overlayGroup);

    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);

    // Caches
    this.gemGeometries = new Map();
    this.gemMaterials = new Map();
    this.sparkleTex = createSparkleTexture();

    // Per-board dynamic arrays
    this.socketMeshes = [];
    this.socketMaterials = [];
    this.socketBorders = [];
    this.gemMeshes = [];
    this.numberMeshes = [];
    this.overlayMeshes = [];
    this.overlaySignatures = [];
    this.popAnims = new Map();
    this.particles = [];
    this.waves = [];
    this.glintCell = -1;
    this.glintStart = 0;
    this.nextGlintAt = 1.8;

    // Raycaster & pointer click detection (distinguishes quick click from orbit drag)
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = null;
    this.boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this._bindPointerEvents();
  }

  _bindPointerEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
      this.camAnim = null;
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0 || !this.pointerDownPos) return;
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      const dist = Math.hypot(dx, dy);
      this.pointerDownPos = null;
      if (dist <= 6) {
        const idx = this.hitTestClient(e.clientX, e.clientY);
        if (idx >= 0) {
          this.onCellClick(idx, e.clientX, e.clientY);
        }
      }
    });
  }

  setReducedMotion(val) {
    this.reducedMotion = Boolean(val);
    if (this.reducedMotion) {
      this.clearParticles();
    }
  }

  /** Resize the WebGL viewport to match its container. */
  resize(width, height) {
    const w = Math.max(200, Math.floor(width));
    const h = Math.max(200, Math.floor(height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Compute world (x, z) center of cell `idx`. */
  getCellWorldPos(idx) {
    const r = Math.floor(idx / this.size);
    const c = idx % this.size;
    const half = BOARD_WORLD_SPAN * 0.5;
    return {
      x: -half + (c + 0.5) * this.cellWorld,
      z: -half + (r + 0.5) * this.cellWorld,
    };
  }

  /** Project 3D cell center to viewport (clientX, clientY) coordinates. */
  getCellScreenPos(idx) {
    const { x, z } = this.getCellWorldPos(idx);
    const v = new THREE.Vector3(x, 0.18, z);
    v.project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
    };
  }

  /** Raycast client coordinates to a board cell index (0..size*size-1), or -1. */
  hitTestClient(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return -1;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);

    // First try direct socket mesh intersection
    const hits = this.raycaster.intersectObjects(this.socketMeshes, false);
    if (hits.length > 0 && typeof hits[0].object.userData.cellIdx === 'number') {
      return hits[0].object.userData.cellIdx;
    }

    // Fallback to mathematical y=0 plane
    const pt = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.boardPlane, pt)) {
      const half = BOARD_WORLD_SPAN * 0.5;
      const c = Math.floor((pt.x + half) / this.cellWorld);
      const r = Math.floor((pt.z + half) / this.cellWorld);
      if (r >= 0 && r < this.size && c >= 0 && c < this.size) {
        return r * this.size + c;
      }
    }
    return -1;
  }

  /** Smoothly animate camera to 3D angled or overhead top-down view. */
  setViewMode(mode, instant = false) {
    this.viewMode = mode === 'top' ? 'top' : '3d';
    const dist = this.camera.position.distanceTo(this.controls.target) || this.defaultDistance;
    const target = this.controls.target.clone();
    const desiredPos =
      this.viewMode === 'top'
        ? new THREE.Vector3(target.x, target.y + dist, target.z + dist * 0.04)
        : new THREE.Vector3(target.x, target.y + dist * 0.84, target.z + dist * 0.54);

    if (instant || this.reducedMotion) {
      this.camera.position.copy(desiredPos);
      this.controls.update();
      this.onCameraMove();
      return;
    }
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos: desiredPos,
      startTarget: this.controls.target.clone(),
      endTarget: target,
      start: performance.now(),
      duration: 380,
    };
  }

  resetView(instant = false) {
    const dist = this.defaultDistance;
    const desiredPos =
      this.viewMode === 'top'
        ? new THREE.Vector3(0, dist, dist * 0.04)
        : new THREE.Vector3(0, dist * 0.84, dist * 0.54);
    const desiredTarget = new THREE.Vector3(0, 0, 0);

    if (instant || this.reducedMotion) {
      this.camera.position.copy(desiredPos);
      this.controls.target.copy(desiredTarget);
      this.controls.update();
      this.zoomLevel = 1.0;
      this.onCameraMove();
      return;
    }
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos: desiredPos,
      startTarget: this.controls.target.clone(),
      endTarget: desiredTarget,
      start: performance.now(),
      duration: 360,
    };
  }

  /** Set normalized zoom level (1.0 = default fit, >1 = zoomed in, <1 = zoomed out). */
  setZoom(factor) {
    const clamped = Math.max(0.45, Math.min(3.4, factor));
    const targetDist = this.defaultDistance / clamped;
    const dir = this.camera.position.clone().sub(this.controls.target);
    if (dir.lengthSq() < 0.0001) dir.set(0, 0.84, 0.54);
    dir.normalize().multiplyScalar(targetDist);
    this.camera.position.copy(this.controls.target).add(dir);
    this.zoomLevel = clamped;
    this.controls.update();
    this.onCameraMove();
  }

  zoomBy(deltaFactor) {
    this.setZoom(this.zoomLevel * deltaFactor);
  }

  getZoom() {
    return this.zoomLevel;
  }

  /** Rebuild the 3D jewel-box board geometry for a given puzzle size & givens array. */
  buildBoard(size, givens) {
    this.size = size;
    this.cellWorld = BOARD_WORLD_SPAN / size;
    const cfg = BOARD_CONFIGS[size] || BOARD_CONFIGS[9];

    // Dispose old board & gem objects
    this._clearGroup(this.boardGroup, true);
    this._clearGroup(this.gemGroup, false);
    this._clearGroup(this.overlayGroup, true);

    this.socketMeshes = [];
    this.socketMaterials = [];
    this.socketBorders = [];
    this.gemMeshes = new Array(size * size).fill(null);
    this.numberMeshes = new Array(size * size).fill(null);
    this.overlayMeshes = new Array(size * size).fill(null);
    this.overlaySignatures = new Array(size * size).fill('');
    this.popAnims.clear();

    // 1. Deep obsidian velvet base slab
    const outerSpan = BOARD_WORLD_SPAN + 0.92;
    const baseGeo = new THREE.BoxGeometry(outerSpan, 0.52, outerSpan);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x101526,
      roughness: 0.72,
      metalness: 0.18,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.32;
    this.boardGroup.add(baseMesh);

    // 2. Ornate brushed-gold perimeter frame rails
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      roughness: 0.28,
      metalness: 0.82,
    });
    const railThick = 0.34;
    const railHeight = 0.28;
    const halfOut = BOARD_WORLD_SPAN * 0.5 + railThick * 0.5;
    const horizGeo = new THREE.BoxGeometry(BOARD_WORLD_SPAN + railThick * 2, railHeight, railThick);
    const vertGeo = new THREE.BoxGeometry(railThick, railHeight, BOARD_WORLD_SPAN);

    const topRail = new THREE.Mesh(horizGeo, frameMat);
    topRail.position.set(0, 0.04, -halfOut);
    const botRail = new THREE.Mesh(horizGeo, frameMat);
    botRail.position.set(0, 0.04, halfOut);
    const leftRail = new THREE.Mesh(vertGeo, frameMat);
    leftRail.position.set(-halfOut, 0.04, 0);
    const rightRail = new THREE.Mesh(vertGeo, frameMat);
    rightRail.position.set(halfOut, 0.04, 0);
    this.boardGroup.add(topRail, botRail, leftRail, rightRail);

    // 3. Recessed cell sockets
    const inset = this.cellWorld * (size === 16 ? 0.07 : 0.06);
    const cellSpan = this.cellWorld - inset * 2;
    const socketGeo = new THREE.BoxGeometry(cellSpan, 0.1, cellSpan);

    // Subtle bezel frame for given (locked) sockets
    const bezelThick = Math.max(0.025, this.cellWorld * 0.055);
    const givenBezelMat = new THREE.MeshStandardMaterial({
      color: 0xe6bc62,
      roughness: 0.32,
      metalness: 0.78,
    });

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        const { x, z } = this.getCellWorldPos(idx);
        const boxParity = (Math.floor(r / cfg.boxRows) + Math.floor(c / cfg.boxCols)) % 2;
        const baseColor = boxParity === 0 ? 0x161d34 : 0x1d2746;

        const mat = new THREE.MeshStandardMaterial({
          color: baseColor,
          roughness: 0.65,
          metalness: 0.16,
          emissive: 0x000000,
          emissiveIntensity: 0.0,
        });
        const mesh = new THREE.Mesh(socketGeo, mat);
        mesh.position.set(x, -0.02, z);
        mesh.userData = { cellIdx: idx, baseColor };
        this.boardGroup.add(mesh);
        this.socketMeshes.push(mesh);
        this.socketMaterials.push(mat);

        // Selection / given border ring
        const ringGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(cellSpan + 0.015, 0.04, cellSpan + 0.015));
        const isGiven = givens && givens[idx] >= 0;
        const ringMat = new THREE.LineBasicMaterial({
          color: isGiven ? 0xd9a84e : 0x334166,
          transparent: true,
          opacity: isGiven ? 0.58 : 0.32,
        });
        const ring = new THREE.LineSegments(ringGeo, ringMat);
        ring.position.set(x, 0.04, z);
        this.boardGroup.add(ring);
        this.socketBorders.push({ line: ring, mat: ringMat, isGiven });

        // Corner gold prongs for locked given sockets
        if (isGiven) {
          const prongLen = cellSpan * 0.22;
          const prongGeo = new THREE.BoxGeometry(prongLen, 0.05, bezelThick);
          const off = cellSpan * 0.5 - bezelThick * 0.5;
          const p1 = new THREE.Mesh(prongGeo, givenBezelMat);
          p1.position.set(x - off + prongLen * 0.5, 0.045, z - off);
          const p2 = new THREE.Mesh(prongGeo, givenBezelMat);
          p2.position.set(x + off - prongLen * 0.5, 0.045, z - off);
          const p3 = new THREE.Mesh(prongGeo, givenBezelMat);
          p3.position.set(x - off + prongLen * 0.5, 0.045, z + off);
          const p4 = new THREE.Mesh(prongGeo, givenBezelMat);
          p4.position.set(x + off - prongLen * 0.5, 0.045, z + off);
          this.boardGroup.add(p1, p2, p3, p4);
        }
      }
    }

    // 4. Raised golden sub-box divider rails
    const divThick = size === 16 ? 0.065 : 0.09;
    const divHeight = 0.14;
    const divMat = new THREE.MeshStandardMaterial({
      color: 0xf0c45e,
      roughness: 0.25,
      metalness: 0.84,
      emissive: 0x3b2806,
      emissiveIntensity: 0.35,
    });
    const half = BOARD_WORLD_SPAN * 0.5;
    for (let r = cfg.boxRows; r < size; r += cfg.boxRows) {
      const z = -half + r * this.cellWorld;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(BOARD_WORLD_SPAN + 0.06, divHeight, divThick), divMat);
      bar.position.set(0, 0.05, z);
      this.boardGroup.add(bar);
    }
    for (let c = cfg.boxCols; c < size; c += cfg.boxCols) {
      const x = -half + c * this.cellWorld;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(divThick, divHeight, BOARD_WORLD_SPAN + 0.06), divMat);
      bar.position.set(x, 0.05, 0);
      this.boardGroup.add(bar);
    }

    // Adjust camera default distance slightly for board clarity
    this.defaultDistance = size === 16 ? 15.8 : 14.5;
    this.controls.minDistance = size === 16 ? 3.2 : 4.2;
    this.resetView(true);
  }

  _getGemGeometry(shape) {
    if (!this.gemGeometries.has(shape)) {
      this.gemGeometries.set(shape, buildFacetedGemGeometry(shape));
    }
    return this.gemGeometries.get(shape);
  }

  _getGemMaterial(def) {
    const key = `${def.base}:${def.light}:${def.dark}`;
    if (!this.gemMaterials.has(key)) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(def.base),
        emissive: new THREE.Color(def.dark),
        emissiveIntensity: 0.28,
        roughness: 0.14,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        reflectivity: 0.95,
        flatShading: true,
      });
      this.gemMaterials.set(key, mat);
    }
    return this.gemMaterials.get(key);
  }

  /** Trigger pop-in animation for a newly placed gem. */
  triggerPop(idx) {
    this.popAnims.set(idx, { start: performance.now(), duration: 260 });
  }

  /** Burst 3D sparkle stars above a socket. */
  burst(idx, colorHex, count = 14) {
    if (this.reducedMotion) return;
    const { x, z } = this.getCellWorldPos(idx);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.sparkleTex,
        color: i % 3 === 0 ? 0xffffff : new THREE.Color(colorHex),
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const scale = (0.22 + Math.random() * 0.34) * (9 / Math.max(6, this.size));
      sprite.scale.set(scale, scale, 1);
      sprite.position.set(x, 0.35, z);
      this.particleGroup.add(sprite);

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 1.2 + Math.random() * 2.4;
      this.particles.push({
        sprite,
        vx: Math.cos(angle) * spd,
        vy: 2.2 + Math.random() * 2.6,
        vz: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.35,
        baseScale: scale,
      });
    }
  }

  /** Celebratory 3D sparkle fountain across the board on victory. */
  celebrate(colors) {
    if (this.reducedMotion) return;
    for (let i = 0; i < 70; i++) {
      const col = colors[i % colors.length];
      const mat = new THREE.SpriteMaterial({
        map: this.sparkleTex,
        color: new THREE.Color(col),
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const scale = 0.32 + Math.random() * 0.4;
      sprite.scale.set(scale, scale, 1);
      sprite.position.set((Math.random() - 0.5) * 9, 0.4, (Math.random() - 0.5) * 9);
      this.particleGroup.add(sprite);

      this.particles.push({
        sprite,
        vx: (Math.random() - 0.5) * 3.8,
        vy: 3.5 + Math.random() * 4.5,
        vz: (Math.random() - 0.5) * 3.8,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.8,
        baseScale: scale,
      });
    }
  }

  addUnitWave(cells) {
    if (this.reducedMotion) return;
    this.waves.push({ cells, elapsed: 0, duration: 0.78 });
  }

  clearParticles() {
    for (const p of this.particles) {
      this.particleGroup.remove(p.sprite);
      p.sprite.material.dispose();
    }
    this.particles.length = 0;
    this.waves.length = 0;
  }

  _getCellWaveGlow(cellIdx) {
    let best = 0;
    for (const w of this.waves) {
      const pos = w.cells.indexOf(cellIdx);
      if (pos === -1) continue;
      const t = w.elapsed / w.duration;
      const center = t * (w.cells.length + 2) - 1;
      const dist = Math.abs(pos - center);
      if (dist < 2.2) {
        const g = (1 - dist / 2.2) * (1 - t * 0.5);
        if (g > best) best = g;
      }
    }
    return best;
  }

  /**
   * Synchronize 3D gems, socket highlights, Prism clues, notes, crossed-off possibles,
   * and number overlays from the game state.
   */
  syncState(gameState) {
    const {
      size,
      grid,
      givens,
      notes,
      eliminated,
      conflicts,
      selectedCell,
      paintGem,
      hintCell,
      effMode,
      partialClues,
      showNumbers,
      highlightErrors,
    } = gameState;

    const cfg = BOARD_CONFIGS[size] || BOARD_CONFIGS[9];
    const total = size * size;
    const selR = selectedCell >= 0 ? Math.floor(selectedCell / size) : -1;
    const selC = selectedCell >= 0 ? selectedCell % size : -1;
    const selBoxR = selR >= 0 ? Math.floor(selR / cfg.boxRows) : -1;
    const selBoxC = selC >= 0 ? Math.floor(selC / cfg.boxCols) : -1;
    const highlightGem =
      paintGem >= 0 ? paintGem : selectedCell >= 0 ? grid[selectedCell] : -1;

    const gemScale = this.cellWorld * 0.42;

    for (let idx = 0; idx < total; idx++) {
      const r = Math.floor(idx / size);
      const c = idx % size;
      const { x, z } = this.getCellWorldPos(idx);

      const isGiven = givens[idx] >= 0;
      const isSel = idx === selectedCell;
      const isPeer =
        selR >= 0 &&
        (r === selR ||
          c === selC ||
          (Math.floor(r / cfg.boxRows) === selBoxR && Math.floor(c / cfg.boxCols) === selBoxC));
      const isSameGem = highlightGem >= 0 && grid[idx] === highlightGem;
      const isConflict = highlightErrors && conflicts.has(idx);
      const isHint = idx === hintCell;

      // Update socket highlight material
      const smat = this.socketMaterials[idx];
      const baseColor = this.socketMeshes[idx].userData.baseColor;
      if (isConflict) {
        smat.color.setHex(0x6e1427);
        smat.emissive.setHex(0xff2a55);
        smat.emissiveIntensity = 0.45;
      } else if (isSel) {
        smat.color.setHex(0x4b3c17);
        smat.emissive.setHex(0xf5c85b);
        smat.emissiveIntensity = 0.42;
      } else if (isHint) {
        smat.color.setHex(0x164a3e);
        smat.emissive.setHex(0x38e8a8);
        smat.emissiveIntensity = 0.35;
      } else if (isSameGem) {
        smat.color.setHex(0x3d331c);
        smat.emissive.setHex(0xf5c85b);
        smat.emissiveIntensity = 0.24;
      } else if (isPeer) {
        smat.color.setHex(0x23335e);
        smat.emissive.setHex(0x3b6ee8);
        smat.emissiveIntensity = 0.16;
      } else {
        smat.color.setHex(baseColor);
        smat.emissive.setHex(0x000000);
        smat.emissiveIntensity = 0.0;
      }

      const border = this.socketBorders[idx];
      if (border) {
        if (isSel) {
          border.mat.color.setHex(0xffd966);
          border.mat.opacity = 1.0;
        } else if (isConflict) {
          border.mat.color.setHex(0xff4d6d);
          border.mat.opacity = 0.95;
        } else if (isGiven) {
          border.mat.color.setHex(0xd9a84e);
          border.mat.opacity = 0.58;
        } else {
          border.mat.color.setHex(0x3a4a72);
          border.mat.opacity = 0.3;
        }
      }

      const val = grid[idx];
      const existingGem = this.gemMeshes[idx];

      if (val >= 0) {
        const def = getGemDef(val, effMode, size);
        const desiredKey = `${val}:${effMode}:${size}`;
        if (!existingGem || existingGem.userData.gemKey !== desiredKey) {
          if (existingGem) this.gemGroup.remove(existingGem);
          const geo = this._getGemGeometry(def.shape);
          const mat = this._getGemMaterial(def);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.set(x, 0.06, z);
          mesh.scale.set(gemScale, gemScale * 1.18, gemScale);
          mesh.userData = { gemKey: desiredKey, baseScale: gemScale };
          this.gemGroup.add(mesh);
          this.gemMeshes[idx] = mesh;
        }

        // Number badge overlay
        const numMesh = this.numberMeshes[idx];
        if (showNumbers) {
          const tex = getNumberTexture(def.short);
          if (!numMesh) {
            const pGeo = new THREE.PlaneGeometry(this.cellWorld * 0.62, this.cellWorld * 0.62);
            const pMat = new THREE.MeshBasicMaterial({
              map: tex,
              transparent: true,
              depthWrite: false,
            });
            const pm = new THREE.Mesh(pGeo, pMat);
            pm.rotation.x = -Math.PI / 2;
            pm.position.set(x, 0.06 + gemScale * 0.43, z);
            this.overlayGroup.add(pm);
            this.numberMeshes[idx] = pm;
          } else {
            numMesh.material.map = tex;
            numMesh.material.needsUpdate = true;
            numMesh.visible = true;
          }
        } else if (numMesh) {
          numMesh.visible = false;
        }

        // Hide empty-cell overlay
        if (this.overlayMeshes[idx]) {
          this.overlayMeshes[idx].visible = false;
        }
      } else {
        // Empty cell: remove gem & number badge
        if (existingGem) {
          this.gemGroup.remove(existingGem);
          this.gemMeshes[idx] = null;
        }
        if (this.numberMeshes[idx]) {
          this.numberMeshes[idx].visible = false;
        }

        // Render Prism clue / notes / remaining-possibles overlay if needed
        const clue = partialClues ? partialClues[idx] : null;
        const noteSet = notes[idx];
        const elimSet = eliminated[idx];
        const hasNotes = noteSet && noteSet.size > 0;
        const hasElim = elimSet && elimSet.size > 0;

        if (clue || hasNotes || hasElim) {
          const sig = `${effMode}|${size}|${clue ? clue.type + clue.value : ''}|n:${
            hasNotes ? Array.from(noteSet).sort().join(',') : ''
          }|e:${hasElim ? Array.from(elimSet).sort().join(',') : ''}`;

          if (this.overlaySignatures[idx] !== sig) {
            this.overlaySignatures[idx] = sig;
            this._updateEmptyCellOverlay(idx, x, z, size, effMode, clue, noteSet, elimSet);
          }
          if (this.overlayMeshes[idx]) {
            this.overlayMeshes[idx].visible = true;
          }
        } else if (this.overlayMeshes[idx]) {
          this.overlayMeshes[idx].visible = false;
        }
      }
    }
  }

  /** Draw a high-DPI 2D CanvasTexture onto an empty 3D socket for clues, notes, or remaining possibles. */
  _updateEmptyCellOverlay(idx, x, z, size, effMode, clue, noteSet, elimSet) {
    const px = size === 16 ? 128 : 160;
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    const ctx = c.getContext('2d');

    if (clue) {
      drawPartialClue(ctx, clue, px / 2, px / 2, px * 0.42);
    }

    // Determine which mini-gems to show:
    // - If user has explicit notes, show those notes.
    // - Else if user has crossed off possibles in this cell, show all NON-crossed-off possibles!
    const hasNotes = noteSet && noteSet.size > 0;
    const hasElim = elimSet && elimSet.size > 0;
    let displayGems = [];
    if (hasNotes) {
      displayGems = Array.from(noteSet);
    } else if (hasElim) {
      for (let g = 0; g < size; g++) {
        if (!elimSet.has(g)) displayGems.push(g);
      }
    }

    if (displayGems.length > 0) {
      const cols = size === 4 ? 2 : size === 16 ? 4 : 3;
      const rows = size === 4 ? 2 : size === 6 ? 2 : size === 16 ? 4 : 3;
      const pad = px * 0.06;
      const subW = (px - pad * 2) / cols;
      const subH = (px - pad * 2) / rows;
      const miniR = Math.min(subW, subH) * 0.4;

      for (const g of displayGems) {
        const nr = Math.floor(g / cols);
        const nc = g % cols;
        const ncx = pad + (nc + 0.5) * subW;
        const ncy = pad + (nr + 0.5) * subH;
        const def = getGemDef(g, effMode, size);
        drawGem(ctx, def, ncx, ncy, miniR, { mini: true, alpha: 0.94 });
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    const existing = this.overlayMeshes[idx];
    if (existing) {
      if (existing.material.map) existing.material.map.dispose();
      existing.material.map = tex;
      existing.material.needsUpdate = true;
    } else {
      const span = this.cellWorld * 0.86;
      const geo = new THREE.PlaneGeometry(span, span);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, 0.042, z);
      this.overlayGroup.add(mesh);
      this.overlayMeshes[idx] = mesh;
    }
  }

  /** Advance animations, particles, camera transitions, and render a frame. */
  render(now, dt) {
    // Camera transition animation
    if (this.camAnim) {
      const t = Math.min(1, (now - this.camAnim.start) / this.camAnim.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
      this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, ease);
      if (t >= 1) this.camAnim = null;
      this.onCameraMove();
    }

    this.controls.update();

    // Pop-in elastic animations on newly placed gems
    for (const [idx, anim] of this.popAnims.entries()) {
      const mesh = this.gemMeshes[idx];
      if (!mesh) {
        this.popAnims.delete(idx);
        continue;
      }
      const t = (now - anim.start) / anim.duration;
      const base = mesh.userData.baseScale;
      if (t >= 1 || this.reducedMotion) {
        mesh.scale.set(base, base * 1.18, base);
        mesh.position.y = 0.06;
        this.popAnims.delete(idx);
      } else {
        const s = 0.5 + 0.5 * (1 + Math.sin(t * Math.PI) * 0.36);
        mesh.scale.set(base * s, base * 1.18 * s, base * s);
        mesh.position.y = 0.06 + Math.sin(t * Math.PI) * 0.22;
      }
    }

    // Ambient subtle gem glint rotation / bounce
    if (!this.reducedMotion) {
      this.nextGlintAt -= dt;
      if (this.nextGlintAt <= 0) {
        const filled = [];
        for (let i = 0; i < this.gemMeshes.length; i++) {
          if (this.gemMeshes[i]) filled.push(i);
        }
        if (filled.length > 0) {
          this.glintCell = filled[Math.floor(Math.random() * filled.length)];
          this.glintStart = now;
        }
        this.nextGlintAt = 1.6 + Math.random() * 2.0;
      }
      if (this.glintCell >= 0 && this.gemMeshes[this.glintCell]) {
        const gt = (now - this.glintStart) / 650;
        const m = this.gemMeshes[this.glintCell];
        if (gt >= 0 && gt <= 1) {
          m.rotation.y = Math.sin(gt * Math.PI) * 0.28;
        } else {
          m.rotation.y = 0;
          this.glintCell = -1;
        }
      }
    }

    // Update completion wave shimmer
    for (let i = this.waves.length - 1; i >= 0; i--) {
      this.waves[i].elapsed += dt;
      if (this.waves[i].elapsed >= this.waves[i].duration) {
        this.waves.splice(i, 1);
      }
    }
    if (this.waves.length > 0) {
      for (let i = 0; i < this.socketMaterials.length; i++) {
        const glow = this._getCellWaveGlow(i);
        if (glow > 0.02) {
          this.socketMaterials[i].emissive.setHex(0xffdf80);
          this.socketMaterials[i].emissiveIntensity = Math.max(
            this.socketMaterials[i].emissiveIntensity,
            glow * 0.75
          );
        }
      }
    }

    // Update 3D sparkle particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particleGroup.remove(p.sprite);
        p.sprite.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      p.vy -= 5.8 * dt;
      p.sprite.material.opacity = Math.max(0, 1 - t * t);
      const sc = p.baseScale * (1 - t * 0.45);
      p.sprite.scale.set(sc, sc, 1);
    }

    this.renderer.render(this.scene, this.camera);
  }

  _clearGroup(group, disposeMaterials) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if (disposeMaterials) {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (child.material.map) child.material.map.dispose();
          child.material.dispose();
        }
      }
    }
  }
}
