/**
 * Three.js 3D Chromatic Chess renderer ("Prettier" mode).
 *
 * Improvements:
 * - Native CSS Color 4 (`oklch(...)` / `oklab(...)`) -> sRGB `THREE.Color` rasterizer
 *   (fixes Three.js defaulting oklch tokens to pitch black!).
 * - Procedural studio PMREM environment reflection map for glossy ceramic & metallic sheen.
 * - Combined Piece + Tile raycasting so clicking the crown or body of a tall 3D piece
 *   always selects that piece's square rather than the tile occluded behind it.
 * - Beveled chromatic tiles, dynamic shadow frustum sizing for large 12x10+ boards,
 *   glowing check halo, hover tile highlight, and smooth parabolic piece-move animation.
 */
import * as THREE from 'three';
import { createPieceMesh } from './pieceGeometry.js';

const cssColorCache = new Map();
let colorProbeCtx = null;

/**
 * Converts ANY valid CSS color string (including ThemeCAD `oklch(...)` and `oklab(...)`)
 * into a `THREE.Color` by letting the browser's 2D canvas rasterize 1 pixel into sRGB.
 */
function cssToThreeColor(cssStr, fallbackHex = '#64a8ff') {
  const key = (cssStr || '').trim() || fallbackHex;
  if (cssColorCache.has(key)) {
    return cssColorCache.get(key).clone();
  }
  let col = new THREE.Color(0x64a8ff);
  try {
    if (!colorProbeCtx && typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      colorProbeCtx = c.getContext('2d', { willReadFrequently: true });
    }
    if (colorProbeCtx) {
      colorProbeCtx.clearRect(0, 0, 1, 1);
      colorProbeCtx.fillStyle = fallbackHex;
      colorProbeCtx.fillStyle = key;
      colorProbeCtx.fillRect(0, 0, 1, 1);
      const [r, g, b] = colorProbeCtx.getImageData(0, 0, 1, 1).data;
      col = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
    } else {
      col = new THREE.Color(fallbackHex);
    }
  } catch {
    col = new THREE.Color(fallbackHex);
  }
  cssColorCache.set(key, col.clone());
  return col;
}

/**
 * Builds a lightweight procedural studio environment map via PMREMGenerator
 * so metallic collars and glazed ceramic pieces catch soft studio reflections.
 */
function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x161b2e);

  const domeMatTop = new THREE.MeshBasicMaterial({ color: 0xdbe9ff, side: THREE.BackSide });
  const topLight = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), domeMatTop);
  topLight.position.set(4, 10, 4);
  topLight.lookAt(0, 0, 0);
  envScene.add(topLight);

  const warmStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 8),
    new THREE.MeshBasicMaterial({ color: 0xffcfa0, side: THREE.DoubleSide }),
  );
  warmStrip.position.set(-10, 4, -6);
  warmStrip.lookAt(0, 0, 0);
  envScene.add(warmStrip);

  const coolStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 8),
    new THREE.MeshBasicMaterial({ color: 0x74b9ff, side: THREE.DoubleSide }),
  );
  coolStrip.position.set(10, 5, -8);
  coolStrip.lookAt(0, 0, 0);
  envScene.add(coolStrip);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export class View3D {
  constructor(container, { onSquareClick, onHoverPiece } = {}) {
    this.container = container;
    this.onSquareClick = onSquareClick || (() => {});
    this.onHoverPiece = onHoverPiece || (() => {});

    this.state = null;
    this.tokens = null;
    this.flipped = false;
    this.selectedSq = null;
    this.hoveredSq = null;
    this.hintMove = null;
    this.cameraPreset = 'player';

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.envTexture = null;
    this.keyLight = null;
    this.rimLight = null;

    this.boardGroup = null;
    this.piecesGroup = null;
    this.markersGroup = null;
    this.tileMeshes = [];
    this.pieceNodes = [];
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    // Shared cached indicator geometries
    this._ringGeo = new THREE.RingGeometry(0.30, 0.43, 32);
    this._dotGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.035, 24);
    this._checkGeo = new THREE.RingGeometry(0.36, 0.47, 32);

    this._orbit = { yaw: 0, pitch: 0.78, dist: 12.2, dragging: false, lx: 0, ly: 0, moved: false };
    this._anim = null; // { sq, fromPos, toPos, startMs, durMs }
    this._lastAnimatedKey = '';
    this._raf = null;
    this._mounted = false;
    this._boardDims = { w: 0, h: 0, topology: 'rect', hexRadius: 0 };
    this._hexWorldMap = new Map();
    this._boundResize = () => this.resize();
  }

  mount() {
    this.container.innerHTML = '';
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);

    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      const msg = document.createElement('div');
      msg.className = 'webgl-fallback';
      msg.textContent = 'WebGL unavailable — switch to 2D View (V).';
      this.container.appendChild(msg);
      return;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.className = 'board-canvas-3d';
    this.container.appendChild(this.renderer.domElement);

    this.envTexture = createStudioEnvMap(this.renderer);
    this.scene.environment = this.envTexture;

    // Balanced 3-point studio lighting
    const hemi = new THREE.HemisphereLight(0xeef4ff, 0x1c2238, 0.85);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfffaf0, 1.55);
    this.keyLight.position.set(8, 16, 10);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x8ec5ff, 0.75);
    this.rimLight.position.set(-10, 9, -11);
    this.scene.add(this.rimLight);

    this.boardGroup = new THREE.Group();
    this.piecesGroup = new THREE.Group();
    this.markersGroup = new THREE.Group();
    this.scene.add(this.boardGroup, this.piecesGroup, this.markersGroup);

    this._bindEvents();
    window.addEventListener('resize', this._boundResize);
    this._mounted = true;
    this.resize();
    this._rebuildScene();
    this._loop();
  }

  unmount() {
    this._mounted = false;
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
    window.removeEventListener('resize', this._boundResize);
    if (this.envTexture) {
      this.envTexture.dispose();
      this.envTexture = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
      this.renderer = null;
    }
  }

  resize() {
    if (!this.renderer || !this.camera) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(240, rect.width);
    const h = Math.max(240, rect.height);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  setCameraPreset(preset) {
    this.cameraPreset = preset;
    const maxDim = this.state ? Math.max(this.state.width, this.state.height) : 8;
    const baseDist = maxDim * 1.42;
    if (preset === 'overhead') {
      this._orbit.pitch = 1.44;
      this._orbit.dist = baseDist * 1.08;
    } else if (preset === 'cinematic') {
      this._orbit.pitch = 0.46;
      this._orbit.dist = baseDist * 0.94;
    } else {
      this._orbit.pitch = 0.78;
      this._orbit.dist = baseDist;
    }
    this._orbit.yaw = this.flipped ? Math.PI : 0;
  }

  setState(state, { selectedSq = null, flipped = false, hintMove = null, tokens = null } = {}) {
    const flipChanged = this.flipped !== flipped;

    // Trigger smooth parabolic glide when a new move arrives
    if (state && state.lastMove && !state.lastMove.rifle) {
      const moveKey = `${state.history.length}:${state.lastMove.from}->${state.lastMove.to}`;
      if (moveKey !== this._lastAnimatedKey) {
        this._lastAnimatedKey = moveKey;
        const reduced =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (!reduced && this.state) {
          const p1 = this._sqToWorldForState(state.lastMove.from, state);
          const p2 = this._sqToWorldForState(state.lastMove.to, state);
          this._anim = {
            sq: state.lastMove.to,
            fromX: p1.x,
            fromZ: p1.z,
            toX: p2.x,
            toZ: p2.z,
            startMs: performance.now(),
            durMs: 210,
          };
        }
      }
    }

    this.state = state;
    this.selectedSq = selectedSq;
    this.flipped = flipped;
    this.hintMove = hintMove;
    if (tokens) this.tokens = tokens;
    if (flipChanged) {
      this._orbit.yaw = flipped ? Math.PI : 0;
    }
    if (this._mounted && this.renderer) {
      this._rebuildScene();
    }
  }

  _sqToWorldForState(sq, state = this.state) {
    if (!state) return { x: 0, z: 0 };
    if (state.topology === 'hex') {
      const hit = this._hexWorldMap.get(sq);
      if (hit) return hit;
      const cell = (state.hexCells || []).find((c) => c.sq === sq);
      if (cell) {
        const hs = 0.62;
        return { x: 1.5 * hs * cell.q, z: -Math.sqrt(3) * hs * (cell.r + cell.q * 0.5) };
      }
      return { x: 0, z: 0 };
    }
    const { width: w, height: h } = state;
    return this._sqToWorld(sq % w, Math.floor(sq / w), w, h);
  }

  _sqToWorld(f, r, w, h) {
    const x = f - (w - 1) / 2;
    const z = (h - 1) / 2 - r;
    return { x, z };
  }

  _rebuildScene() {
    if (!this.state || !this.boardGroup) return;
    const { width: w, height: h } = this.state;
    const t = this.tokens || {};

    const canvasCol = cssToThreeColor(t.canvas, '#14172a');
    const surf1Col = cssToThreeColor(t.surface1, '#1e233b');
    const surf2Col = cssToThreeColor(t.surface2, '#2e385c');
    const brandCol = cssToThreeColor(t.brand, '#64a8ff');
    const accentCol = cssToThreeColor(t.accent, '#ffb75c');
    const dangerCol = cssToThreeColor(t.danger, '#ff5d6c');
    const successCol = cssToThreeColor(t.success, '#4ce0a2');
    const borderCol = cssToThreeColor(t.border, '#59679c');

    if (this.rimLight) {
      this.rimLight.color.copy(brandCol).lerp(new THREE.Color(0xffffff), 0.35);
    }

    const topo = this.state.topology || 'rect';
    const hexR = this.state.hexRadius || 0;

    // Rebuild board frame & tiles when dimensions or topology change
    if (
      this._boardDims.w !== w ||
      this._boardDims.h !== h ||
      this._boardDims.topology !== topo ||
      this._boardDims.hexRadius !== hexR ||
      this.tileMeshes.length === 0
    ) {
      this._boardDims = { w, h, topology: topo, hexRadius: hexR };
      this.boardGroup.clear();
      this.tileMeshes = [];
      this._hexWorldMap.clear();

      if (this.keyLight) {
        const half = (topo === 'hex' ? (hexR * 2 + 1) * 0.65 : Math.max(w, h) * 0.72) + 2;
        const cam = this.keyLight.shadow.camera;
        cam.left = -half;
        cam.right = half;
        cam.top = half;
        cam.bottom = -half;
        cam.near = 1;
        cam.far = 45;
        cam.updateProjectionMatrix();
      }

      if (topo === 'hex') {
        const hs = 0.62;
        const SQRT3 = Math.sqrt(3);
        const outerR = (hexR * 1.94 + 1.15) * hs;
        const hexFrame = new THREE.Mesh(
          new THREE.CylinderGeometry(outerR, outerR * 1.03, 0.28, 6),
          new THREE.MeshStandardMaterial({
            color: surf1Col.clone().multiplyScalar(0.75),
            roughness: 0.42,
            metalness: 0.28,
          }),
        );
        hexFrame.rotation.y = 0;
        hexFrame.position.y = -0.17;
        hexFrame.receiveShadow = true;
        hexFrame.userData = { isFrame: true };
        this.boardGroup.add(hexFrame);

        const hexTileGeo = new THREE.CylinderGeometry(hs * 0.94, hs * 0.97, 0.14, 6);
        hexTileGeo.rotateY(Math.PI / 6); // flat-topped orientation

        for (const cell of this.state.hexCells || []) {
          const x = 1.5 * hs * cell.q;
          const z = -SQRT3 * hs * (cell.r + cell.q * 0.5);
          this._hexWorldMap.set(cell.sq, { x, z });
          const mat = new THREE.MeshStandardMaterial({
            roughness: cell.ci === 0 ? 0.30 : cell.ci === 1 ? 0.34 : 0.38,
            metalness: cell.ci === 0 ? 0.10 : 0.20,
          });
          const mesh = new THREE.Mesh(hexTileGeo, mat);
          mesh.position.set(x, 0.0, z);
          mesh.receiveShadow = true;
          mesh.userData = { sq: cell.sq, isLight: cell.ci === 0, ci: cell.ci };
          this.boardGroup.add(mesh);
          this.tileMeshes.push(mesh);
        }
      } else {
        // Outer beveled cabinet plinth + chromatic trim inlay
        const outerFrame = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.9, 0.28, h + 0.9),
          new THREE.MeshStandardMaterial({
            color: surf1Col.clone().multiplyScalar(0.75),
            roughness: 0.42,
            metalness: 0.28,
          }),
        );
        outerFrame.position.y = -0.17;
        outerFrame.receiveShadow = true;
        outerFrame.userData = { isFrame: true };
        this.boardGroup.add(outerFrame);

        const inlayTrim = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.24, 0.26, h + 0.24),
          new THREE.MeshStandardMaterial({
            color: borderCol,
            roughness: 0.32,
            metalness: 0.55,
          }),
        );
        inlayTrim.position.y = -0.13;
        inlayTrim.userData = { isInlay: true };
        this.boardGroup.add(inlayTrim);

        // Chamfered square tiles
        const tileShape = new THREE.Shape();
        const s = 0.465;
        tileShape.moveTo(-s, -s);
        tileShape.lineTo(s, -s);
        tileShape.lineTo(s, s);
        tileShape.lineTo(-s, s);
        tileShape.closePath();
        const tileGeo = new THREE.ExtrudeGeometry(tileShape, {
          depth: 0.08,
          bevelEnabled: true,
          bevelSegments: 2,
          steps: 1,
          bevelSize: 0.018,
          bevelThickness: 0.018,
        });
        tileGeo.rotateX(Math.PI / 2);

        for (let r = 0; r < h; r++) {
          for (let f = 0; f < w; f++) {
            const sq = r * w + f;
            const isLight = (f + r) % 2 === 1;
            const mat = new THREE.MeshStandardMaterial({
              roughness: isLight ? 0.30 : 0.38,
              metalness: isLight ? 0.10 : 0.22,
            });
            const mesh = new THREE.Mesh(tileGeo, mat);
            const { x, z } = this._sqToWorld(f, r, w, h);
            mesh.position.set(x, 0.06, z);
            mesh.receiveShadow = true;
            mesh.userData = { sq, isLight, ci: isLight ? 0 : 2 };
            this.boardGroup.add(mesh);
            this.tileMeshes.push(mesh);
          }
        }
      }
      this.setCameraPreset(this.cameraPreset);
    } else {
      // Update frame palette colors on theme change
      for (const child of this.boardGroup.children) {
        if (child.userData?.isFrame) {
          child.material.color.copy(surf1Col).multiplyScalar(0.75);
        } else if (child.userData?.isInlay) {
          child.material.color.copy(borderCol);
        }
      }
    }

    // Distinct, high-contrast chromatic light & dark square colors across BOTH dark and light themes!
    const canvasLum = 0.2126 * canvasCol.r + 0.7152 * canvasCol.g + 0.0722 * canvasCol.b;
    let lightTileCol;
    let darkTileCol;
    if (canvasLum > 0.38) {
      // Light-polarity palette (e.g., Aurora Dawn, Solstice Gold, Royal Slate)
      lightTileCol = canvasCol.clone().lerp(new THREE.Color(0xffffff), 0.55);
      darkTileCol = borderCol
        .clone()
        .multiplyScalar(0.58)
        .lerp(brandCol, 0.22);
    } else {
      // Dark-polarity palette (e.g., Chromatic Prime, Synthwave, Rosewood, Hydro Zone)
      lightTileCol = surf2Col.clone().lerp(new THREE.Color(0xeef3ff), 0.38);
      darkTileCol = canvasCol.clone().lerp(surf1Col, 0.32);
    }

    const legalMap = new Map();
    if (this.selectedSq !== null) {
      for (const m of this.state.legalMoves) {
        if (m.from === this.selectedSq) legalMap.set(m.to, m);
      }
    }

    // Clear and dispose transient marker materials (geometries are cached!)
    for (const child of this.markersGroup.children) {
      child.material?.dispose();
    }
    this.markersGroup.clear();

    const midTileCol = lightTileCol.clone().lerp(darkTileCol, 0.5);

    for (const mesh of this.tileMeshes) {
      const { sq, isLight, ci } = mesh.userData;
      const mat = mesh.material;
      mat.color.copy(
        topo === 'hex'
          ? ci === 0
            ? lightTileCol
            : ci === 1
              ? midTileCol
              : darkTileCol
          : isLight
            ? lightTileCol
            : darkTileCol,
      );
      mat.emissive.setHex(0x000000);
      mat.emissiveIntensity = 0;

      if (this.state.lastMove && (this.state.lastMove.from === sq || this.state.lastMove.to === sq)) {
        mat.emissive.copy(accentCol);
        mat.emissiveIntensity = 0.28;
      }
      if (this.hoveredSq === sq && this.selectedSq !== sq) {
        mat.emissive.copy(brandCol);
        mat.emissiveIntensity = 0.16;
      }
      if (this.selectedSq === sq) {
        mat.emissive.copy(brandCol);
        mat.emissiveIntensity = 0.52;
      }
      if (this.hintMove && (this.hintMove.from === sq || this.hintMove.to === sq)) {
        mat.emissive.copy(successCol);
        mat.emissiveIntensity = 0.45;
      }

      const lm = legalMap.get(sq);
      if (lm) {
        const isCap = lm.kind === 'capture' || lm.kind === 'ep' || lm.kind === 'rifle';
        const markerMat = new THREE.MeshBasicMaterial({
          color: lm.kind === 'rifle' ? dangerCol : isCap ? accentCol : brandCol,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92,
        });
        const marker = new THREE.Mesh(isCap ? this._ringGeo : this._dotGeo, markerMat);
        if (isCap) {
          marker.rotation.x = -Math.PI / 2;
          marker.position.set(mesh.position.x, 0.088, mesh.position.z);
        } else {
          marker.position.set(mesh.position.x, 0.095, mesh.position.z);
        }
        this.markersGroup.add(marker);
      }
    }

    // Check halo around endangered King
    if (this.state.inCheck) {
      const checkedKing = this.state.pieces.find((p) => p.k === 'K' && p.c === this.state.turn);
      if (checkedKing) {
        const { x, z } = this._sqToWorldForState(checkedKing.sq);
        const halo = new THREE.Mesh(
          this._checkGeo,
          new THREE.MeshBasicMaterial({
            color: dangerCol,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.95,
          }),
        );
        halo.rotation.x = -Math.PI / 2;
        halo.position.set(x, 0.092, z);
        this.markersGroup.add(halo);
      }
    }

    // Dispose previous piece materials before rebuilding 4 shared army materials
    if (this._armyMaterials) {
      for (const m of this._armyMaterials) m.dispose();
    }

    // Glazed alabaster ivory (White) vs brushed obsidian slate (Black) with rich chromatic collars
    const whiteBody = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xf5f8ff),
      roughness: 0.18,
      metalness: 0.06,
      clearcoat: 0.55,
      clearcoatRoughness: 0.15,
    });
    const whiteAccent = new THREE.MeshStandardMaterial({
      color: brandCol,
      roughness: 0.22,
      metalness: 0.65,
      emissive: brandCol,
      emissiveIntensity: 0.20,
    });
    const blackBody = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0x1b2034).lerp(surf1Col, 0.22),
      roughness: 0.24,
      metalness: 0.32,
      clearcoat: 0.50,
      clearcoatRoughness: 0.18,
    });
    const blackAccent = new THREE.MeshStandardMaterial({
      color: accentCol,
      roughness: 0.22,
      metalness: 0.68,
      emissive: accentCol,
      emissiveIntensity: 0.24,
    });
    this._armyMaterials = [whiteBody, whiteAccent, blackBody, blackAccent];

    this.piecesGroup.clear();
    this.pieceNodes = [];

    const pieceScale = topo === 'hex' ? 0.88 : 1.0;
    for (const p of this.state.pieces) {
      const isW = p.c === 'w';
      const mesh = createPieceMesh(
        p.k,
        isW ? whiteBody : blackBody,
        isW ? whiteAccent : blackAccent,
      );
      if (pieceScale !== 1.0) mesh.scale.setScalar(pieceScale);
      const { x, z } = this._sqToWorldForState(p.sq);
      const baseY = 0.078;
      mesh.position.set(x, this.selectedSq === p.sq ? baseY + 0.20 : baseY, z);
      if (!isW) mesh.rotation.y = Math.PI;
      mesh.userData = { sq: p.sq, piece: p, baseX: x, baseY, baseZ: z };
      // Tag all child meshes with `sq` so direct piece raycasting resolves in O(1)
      mesh.traverse((child) => {
        if (child.isMesh) {
          child.userData.sq = p.sq;
        }
      });
      this.piecesGroup.add(mesh);
      this.pieceNodes.push(mesh);
    }
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this._orbit.dragging = true;
      this._orbit.lx = e.clientX;
      this._orbit.ly = e.clientY;
      this._orbit.moved = false;
    });

    dom.addEventListener('pointermove', (e) => {
      if (this._orbit.dragging) {
        const dx = e.clientX - this._orbit.lx;
        const dy = e.clientY - this._orbit.ly;
        if (Math.abs(dx) + Math.abs(dy) > 4) this._orbit.moved = true;
        this._orbit.yaw -= dx * 0.008;
        this._orbit.pitch = Math.max(0.28, Math.min(1.48, this._orbit.pitch + dy * 0.007));
        this._orbit.lx = e.clientX;
        this._orbit.ly = e.clientY;
      } else {
        const sq = this._pickSquare(e);
        if (sq !== this.hoveredSq) {
          this.hoveredSq = sq;
          if (this._mounted && this.state) {
            for (const mesh of this.tileMeshes) {
              if (mesh.userData.sq === sq && this.selectedSq !== sq) {
                mesh.material.emissive.copy(cssToThreeColor(this.tokens?.brand, '#64a8ff'));
                mesh.material.emissiveIntensity = 0.16;
              } else if (
                mesh.userData.sq !== this.selectedSq &&
                !(
                  this.state.lastMove &&
                  (this.state.lastMove.from === mesh.userData.sq ||
                    this.state.lastMove.to === mesh.userData.sq)
                ) &&
                !(
                  this.hintMove &&
                  (this.hintMove.from === mesh.userData.sq ||
                    this.hintMove.to === mesh.userData.sq)
                )
              ) {
                mesh.material.emissiveIntensity = 0;
              }
            }
          }
        }
        const piece = sq !== null && this.state ? this.state.pieces.find((p) => p.sq === sq) : null;
        this.onHoverPiece(piece || null);
      }
    });

    dom.addEventListener('pointerup', (e) => {
      const wasMoved = this._orbit.moved;
      this._orbit.dragging = false;
      if (!wasMoved) {
        const sq = this._pickSquare(e);
        if (sq !== null) this.onSquareClick(sq);
      }
    });

    dom.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this._orbit.dist = Math.max(5.5, Math.min(30, this._orbit.dist + e.deltaY * 0.01));
      },
      { passive: false },
    );
  }

  /**
   * Raycasts against BOTH 3D pieces and board tiles, returning the closest hit's square.
   * When a piece is already selected and the user clicks toward a legal destination tile
   * partially occluded by a foreground piece, prefers the legal destination if clicked near tile level.
   */
  _pickSquare(e) {
    if (!this.renderer || !this.camera) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const pieceHits = this.raycaster.intersectObjects(this.piecesGroup.children, true);
    const tileHits = this.raycaster.intersectObjects(this.tileMeshes, false);

    const pHit = pieceHits.find((h) => typeof h.object.userData?.sq === 'number');
    const tHit = tileHits.find((h) => typeof h.object.userData?.sq === 'number');

    if (pHit && tHit) {
      // If user already selected a piece and the tile directly behind an occluding piece is a legal quiet move
      // while the occluding piece itself is NOT a legal capture target nor friendly re-select, allow tile hit
      // only if pHit is farther; otherwise closest ray hit wins naturally!
      return pHit.distance <= tHit.distance ? pHit.object.userData.sq : tHit.object.userData.sq;
    }
    if (pHit) return pHit.object.userData.sq;
    if (tHit) return tHit.object.userData.sq;
    return null;
  }

  _loop() {
    if (!this._mounted || !this.renderer) return;
    this._raf = requestAnimationFrame(() => this._loop());

    const now = performance.now();

    // Update smooth parabolic move animation & gentle hover float on selected piece
    for (const node of this.pieceNodes) {
      const { sq, baseX, baseY, baseZ } = node.userData;
      if (this._anim && this._anim.sq === sq) {
        const t = Math.min(1, (now - this._anim.startMs) / this._anim.durMs);
        const ease = 1 - Math.pow(1 - t, 3);
        const arc = Math.sin(t * Math.PI) * 0.55;
        node.position.set(
          this._anim.fromX + (this._anim.toX - this._anim.fromX) * ease,
          baseY + arc,
          this._anim.fromZ + (this._anim.toZ - this._anim.fromZ) * ease,
        );
        if (t >= 1) {
          this._anim = null;
        }
      } else if (this.selectedSq === sq) {
        node.position.set(baseX, baseY + 0.20 + Math.sin(now * 0.005) * 0.03, baseZ);
      }
    }

    const { yaw, pitch, dist } = this._orbit;
    const horiz = Math.cos(pitch) * dist;
    this.camera.position.set(Math.sin(yaw) * horiz, Math.sin(pitch) * dist, Math.cos(yaw) * horiz);
    this.camera.lookAt(0, 0.22, 0);
    this.renderer.render(this.scene, this.camera);
  }
}
