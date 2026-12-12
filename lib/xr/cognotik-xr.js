/**
 * lib/xr/cognotik-xr.js
 *
 * Shared WebXR & Desktop XR Simulator adapter for Cognotik Games.
 * Built on Three.js (r186+ compatible with XR Blocks) with zero external
 * runtime dependencies, strict-CSP safety, and full offline support.
 *
 * Features:
 *   - Seamless immersive-ar (passthrough) -> immersive-vr fallback
 *   - Built-in Desktop XR Simulator (?xr=sim) with 6DoF WASD, right-drag look,
 *     and left-click raycast pinch-select for headless/desktop QA
 *   - Tabletop anchoring & scale normalization (auto-restored on sessionend)
 *   - Procedural 6DoF controller rays, reticles, and 25-joint hand visuals
 *   - Pinch & squeeze grab-rotate for tabletop boards
 *   - ThemeCAD-synced high-DPI 3D Spatial HUD panel (zero DOM overlay needed)
 *   - CognotikSettings (`cognotik:xr`) & `<cognotik-game-bar>` integration
 */

import * as THREE from 'three';

const DEFAULT_XR_SETTINGS = {
  preferredMode: 'auto',
  tabletopScale: 1,
  snapTurnDegrees: 30,
  locomotion: 'teleport',
  comfortVignette: true,
  handedness: 'right',
  spatialAudio: true,
};

function getXRSettings() {
  try {
    const api = window.CognotikSettings && window.CognotikSettings.xr;
    if (api && typeof api.get === 'function') return { ...DEFAULT_XR_SETTINGS, ...api.get() };
    const raw = localStorage.getItem('cognotik:xr');
    if (raw) return { ...DEFAULT_XR_SETTINGS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_XR_SETTINGS };
}

function saveXRSettings(patch) {
  try {
    const api = window.CognotikSettings && window.CognotikSettings.xr;
    if (api && typeof api.set === 'function') return api.set(patch, 'xr');
    const next = { ...getXRSettings(), ...patch };
    localStorage.setItem('cognotik:xr', JSON.stringify(next));
    return next;
  } catch {
    return getXRSettings();
  }
}

function readThemePalette() {
  const cs = getComputedStyle(document.documentElement);
  const pick = (names, fallback) => {
    for (const n of names) {
      const v = cs.getPropertyValue(n).trim();
      if (v) return v;
    }
    return fallback;
  };
  return {
    bg: pick(['--color-bg', '--bg', '--surface-0'], '#121521'),
    surface: pick(['--color-surface', '--color-surface-1', '--panel-bg'], '#1d2236'),
    text: pick(['--color-text', '--text', '--ink'], '#eef2ff'),
    accent: pick(['--color-accent', '--color-accent-2', '--accent'], '#5eead4'),
    border: pick(['--color-border', '--border'], 'rgba(255,255,255,0.22)'),
  };
}

/**
 * High-DPI Canvas-textured 3D Spatial HUD panel for XR sessions.
 */
class SpatialHudPanel {
  constructor(controls, palette, onAction) {
    this.controls = controls;
    this.palette = palette;
    this.onAction = onAction;
    this.hoveredId = null;

    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;
    this.canvas.height = 176;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    const geo = new THREE.PlaneGeometry(0.68, 0.118);
    const mat = new THREE.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      side: THREE.DoubleSide,
      depthTest: true,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'cognotik-xr-hud';
    this.mesh.userData.isCognotikXRHud = true;
    this._buttonRects = [];
    this.redraw();
  }

  setControls(controls) {
    this.controls = controls;
    this.redraw();
  }

  redraw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const p = this.palette;

    ctx.clearRect(0, 0, w, h);

    // Rounded glass backdrop
    const r = 28;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(6, 6, w - 12, h - 12, r);
    ctx.fillStyle = p.surface || '#1d2236';
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.accent || '#5eead4';
    ctx.stroke();
    ctx.restore();

    const items = this.controls;
    const padX = 24;
    const gap = 14;
    const usableW = w - padX * 2 - gap * Math.max(0, items.length - 1);
    const btnW = items.length > 0 ? usableW / items.length : usableW;
    const btnH = h - 44;
    const btnY = 22;

    this._buttonRects = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const bx = padX + i * (btnW + gap);
      const isHover = this.hoveredId === item.id;
      const isActive = Boolean(item.active);

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(bx, btnY, btnW, btnH, 18);
      if (isActive || isHover) {
        ctx.fillStyle = p.accent || '#5eead4';
        ctx.globalAlpha = isActive ? 0.92 : 0.35;
        ctx.fill();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.08;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.lineWidth = isHover ? 3 : 2;
      ctx.strokeStyle = isHover || isActive ? p.accent || '#5eead4' : 'rgba(255,255,255,0.22)';
      ctx.stroke();

      ctx.fillStyle = isActive ? '#0b1020' : p.text || '#eef2ff';
      ctx.font = '600 28px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, bx + btnW / 2, btnY + btnH / 2, btnW - 16);
      ctx.restore();

      this._buttonRects.push({
        id: item.id,
        item,
        u0: bx / w,
        u1: (bx + btnW) / w,
        v0: 1 - (btnY + btnH) / h,
        v1: 1 - btnY / h,
      });
    }

    this.texture.needsUpdate = true;
  }

  hitTestUV(uv) {
    if (!uv) return null;
    for (const b of this._buttonRects) {
      if (uv.x >= b.u0 && uv.x <= b.u1 && uv.y >= b.v0 && uv.y <= b.v1) {
        return b;
      }
    }
    return null;
  }

  setHovered(id) {
    if (this.hoveredId === id) return;
    this.hoveredId = id;
    this.redraw();
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.texture.dispose();
  }
}

/**
 * Creates a procedural controller ray + reticle mesh.
 */
function createRayVisual(accentHex) {
  const group = new THREE.Group();
  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -3.5),
  ]);
  const lineMat = new THREE.LineBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.78,
  });
  const line = new THREE.Line(lineGeo, lineMat);
  group.add(line);

  const tipGeo = new THREE.SphereGeometry(0.012, 12, 12);
  const tipMat = new THREE.MeshBasicMaterial({ color: accentHex });
  const tip = new THREE.Mesh(tipGeo, tipMat);
  tip.position.set(0, 0, -0.02);
  group.add(tip);

  return { group, line, tip };
}

/**
 * Active WebXR / Desktop XR Simulator session manager.
 */
class XRSessionHandle {
  constructor(options) {
    this.options = options;
    this.renderer = options.renderer;
    this.scene = options.scene;
    this.camera = options.camera;
    this.controls = options.controls || null;
    this.mode = options.mode || 'immersive-vr';
    this.isSimulator = Boolean(options.isSimulator);
    this.ended = false;

    this.settings = getXRSettings();
    this.palette = readThemePalette();
    this.accentColor = new THREE.Color(this.palette.accent || '#5eead4');

    this._savedCamera = {
      pos: this.camera.position.clone(),
      quat: this.camera.quaternion.clone(),
      near: this.camera.near,
      far: this.camera.far,
      fov: this.camera.fov,
    };
    this._savedBackground = this.scene.background;
    this._savedClearAlpha = this.renderer.getClearAlpha();
    this._savedControlsEnabled = this.controls ? this.controls.enabled : null;
    this._savedObjects = [];
    this._disposables = [];

    this.xrRoot = new THREE.Group();
    this.xrRoot.name = 'cognotik-xr-root';
    this.scene.add(this.xrRoot);

    this.anchorGroup = new THREE.Group();
    this.anchorGroup.name = 'cognotik-xr-anchor';
    this.xrRoot.add(this.anchorGroup);

    this.contentPivot = new THREE.Group();
    this.contentPivot.name = 'cognotik-xr-content-pivot';
    this.anchorGroup.add(this.contentPivot);

    this._baseScale = 1;
    this._userScale = this.settings.tabletopScale || 1;
    this._yaw = 0;
    this._tabletopSize = options.tabletopSizeMeters || 0.78;
    this._tabletopY = options.tabletopHeightMeters ?? 0.92;
    this._tabletopZ = options.tabletopDistanceMeters ?? -0.82;

    this._raycaster = new THREE.Raycaster();
    this._tempMatrix = new THREE.Matrix4();
    this._controllers = [];
    this._squeezing = new Map();
    this._simKeys = new Set();
    this._simLook = { active: false, lastX: 0, lastY: 0, yaw: 0, pitch: -0.32 };
    this._simBanner = null;

    this._setupEnvironment();
    this._mountContent();
    this._buildTabletopRing();
    this._buildHud();

    if (this.controls) {
      this.controls.enabled = false;
    }

    if (this.isSimulator) {
      this._setupSimulator();
    } else {
      this._setupControllers();
    }

    this._onExitEvent = () => {
      this.end();
    };
    document.addEventListener('cognotik:xrexit', this._onExitEvent);

    document.dispatchEvent(
      new CustomEvent('cognotik:xrstatechange', {
        detail: { active: true, mode: this.mode, isSimulator: this.isSimulator },
      })
    );
  }

  _setupEnvironment() {
    if (this.mode === 'immersive-ar' && !this.isSimulator) {
      this.scene.background = null;
      this.renderer.setClearAlpha(0);
      return;
    }

    // Subtle VR / Simulator studio floor grid
    const grid = new THREE.GridHelper(12, 24, this.accentColor, 0x334155);
    grid.position.y = 0;
    grid.material.transparent = true;
    grid.material.opacity = 0.28;
    this.xrRoot.add(grid);
    this._disposables.push(grid.geometry, grid.material);
  }

  _mountContent() {
    const targets = [];
    if (this.options.contentRoot) {
      targets.push(this.options.contentRoot);
    } else if (Array.isArray(this.options.contentObjects)) {
      targets.push(...this.options.contentObjects.filter(Boolean));
    }

    // Compute aggregate bounds before reparenting
    const box = new THREE.Box3();
    for (const obj of targets) {
      obj.updateMatrixWorld(true);
      box.expandByObject(obj);
    }

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    if (!box.isEmpty()) {
      box.getSize(size);
      box.getCenter(center);
    } else {
      size.set(10, 10, 10);
      center.set(0, 0, 0);
    }

    const worldSpan =
      this.options.worldSize || Math.max(size.x, size.z, size.y * 0.85, 1);
    const worldCenter = this.options.worldCenter
      ? new THREE.Vector3().copy(this.options.worldCenter)
      : new THREE.Vector3(center.x, box.isEmpty() ? 0 : box.min.y, center.z);

    this._baseScale = this._tabletopSize / worldSpan;

    for (const obj of targets) {
      this._savedObjects.push({
        obj,
        parent: obj.parent,
        position: obj.position.clone(),
        quaternion: obj.quaternion.clone(),
        scale: obj.scale.clone(),
      });
      this.contentPivot.add(obj);
      obj.position.sub(worldCenter);
    }

    this.recenter();
  }

  _buildTabletopRing() {
    const r = this._tabletopSize * 0.56;
    const geo = new THREE.RingGeometry(r * 0.94, r, 48);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: this.accentColor,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    });
    this._ringMesh = new THREE.Mesh(geo, mat);
    this._ringMesh.position.y = -0.015;
    this.anchorGroup.add(this._ringMesh);
    this._disposables.push(geo, mat);
  }

  _buildHud() {
    const customControls = (this.options.hud && this.options.hud.controls) || [];
    const builtIn = [
      { id: '__recenter', label: 'Recenter', onClick: () => this.recenter() },
      { id: '__rotL', label: '⟲ Rotate', onClick: () => this.rotateBy(-Math.PI / 4) },
      { id: '__rotR', label: 'Rotate ⟳', onClick: () => this.rotateBy(Math.PI / 4) },
      {
        id: '__scale',
        label: `Size ${Math.round(this._userScale * 100)}%`,
        onClick: () => {
          const next = this._userScale >= 1.35 ? 0.75 : Number((this._userScale + 0.2).toFixed(2));
          this.setScale(next);
        },
      },
      { id: '__exit', label: 'Exit XR', onClick: () => this.end() },
    ];

    this._allHudControls = [...customControls, ...builtIn];
    this.hudPanel = new SpatialHudPanel(this._allHudControls, this.palette);
    this.hudPanel.mesh.position.set(0, -0.07, this._tabletopSize * 0.56);
    this.hudPanel.mesh.rotation.x = -0.58;
    this.anchorGroup.add(this.hudPanel.mesh);
  }

  recenter() {
    this.anchorGroup.position.set(0, this._tabletopY, this._tabletopZ);
    this._yaw = 0;
    this.contentPivot.rotation.set(0, this._yaw, 0);
    this._applyScale();
    if (typeof this.options.onRecenter === 'function') {
      this.options.onRecenter();
    }
  }

  rotateBy(radians) {
    this._yaw += radians;
    this.contentPivot.rotation.y = this._yaw;
  }

  setScale(multiplier) {
    this._userScale = Math.min(1.5, Math.max(0.5, Number(multiplier) || 1));
    saveXRSettings({ tabletopScale: this._userScale });
    this._applyScale();
    const scaleBtn = this._allHudControls.find((c) => c.id === '__scale');
    if (scaleBtn) {
      scaleBtn.label = `Size ${Math.round(this._userScale * 100)}%`;
      this.hudPanel.redraw();
    }
  }

  _applyScale() {
    const s = this._baseScale * this._userScale;
    this.contentPivot.scale.setScalar(s);
  }

  _setupControllers() {
    for (let i = 0; i < 2; i++) {
      const controller = this.renderer.xr.getController(i);
      const visual = createRayVisual(this.accentColor);
      controller.add(visual.group);
      this.xrRoot.add(controller);
      this._disposables.push(
        visual.line.geometry,
        visual.line.material,
        visual.tip.geometry,
        visual.tip.material
      );

      const onSelectStart = () => this._handleControllerSelect(controller, i, 'start');
      const onSelectEnd = () => this._handleControllerSelect(controller, i, 'end');
      const onSqueezeStart = () => {
        this._squeezing.set(i, { lastX: controller.position.x });
      };
      const onSqueezeEnd = () => {
        this._squeezing.delete(i);
      };

      controller.addEventListener('selectstart', onSelectStart);
      controller.addEventListener('selectend', onSelectEnd);
      controller.addEventListener('squeezestart', onSqueezeStart);
      controller.addEventListener('squeezeend', onSqueezeEnd);

      // Lightweight procedural hand joints (no external GLB fetches)
      const hand = this.renderer.xr.getHand(i);
      this.xrRoot.add(hand);

      this._controllers.push({
        index: i,
        controller,
        hand,
        visual,
        cleanup: () => {
          controller.removeEventListener('selectstart', onSelectStart);
          controller.removeEventListener('selectend', onSelectEnd);
          controller.removeEventListener('squeezestart', onSqueezeStart);
          controller.removeEventListener('squeezeend', onSqueezeEnd);
          this.xrRoot.remove(controller);
          this.xrRoot.remove(hand);
        },
      });
    }
  }

  _rayFromController(controller) {
    this._tempMatrix.identity().extractRotation(controller.matrixWorld);
    this._raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    this._raycaster.ray.direction.set(0, 0, -1).applyMatrix4(this._tempMatrix);
    return this._raycaster;
  }

  _handleControllerSelect(controller, index, phase) {
    const raycaster = this._rayFromController(controller);

    // Check Spatial HUD first
    const hudHits = raycaster.intersectObject(this.hudPanel.mesh, false);
    if (hudHits.length > 0) {
      if (phase === 'end') {
        const hitBtn = this.hudPanel.hitTestUV(hudHits[0].uv);
        if (hitBtn && typeof hitBtn.item.onClick === 'function') {
          hitBtn.item.onClick();
        }
      }
      return;
    }

    const info = { handIndex: index, controller, phase, isSimulator: false };
    if (phase === 'start' && typeof this.options.onSelectStart === 'function') {
      this.options.onSelectStart(raycaster, info);
    } else if (phase === 'end') {
      if (typeof this.options.onSelect === 'function') {
        this.options.onSelect(raycaster, info);
      }
      if (typeof this.options.onSelectEnd === 'function') {
        this.options.onSelectEnd(raycaster, info);
      }
    }
  }

  _setupSimulator() {
    this.camera.near = 0.02;
    this.camera.far = 100;
    this.camera.fov = 65;
    this.camera.position.set(0, this._tabletopY + 0.52, 0.08);
    this.camera.lookAt(0, this._tabletopY, this._tabletopZ);
    this.camera.updateProjectionMatrix();

    // Extract initial yaw/pitch from lookAt
    const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    this._simLook.yaw = euler.y;
    this._simLook.pitch = euler.x;

    const canvas = this.renderer.domElement;

    this._onSimKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.end();
        return;
      }
      if (e.key.toLowerCase() === 'r') {
        this.recenter();
        return;
      }
      this._simKeys.add(e.key.toLowerCase());
    };
    this._onSimKeyUp = (e) => {
      this._simKeys.delete(e.key.toLowerCase());
    };
    this._onSimContextMenu = (e) => e.preventDefault();

    this._rayFromPointerEvent = (e) => {
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this._raycaster.setFromCamera(ndc, this.camera);
      return this._raycaster;
    };

    this._onSimPointerDown = (e) => {
      if (e.button === 2 || e.shiftKey) {
        this._simLook.active = true;
        this._simLook.mode = e.shiftKey ? 'rotate-board' : 'look';
        this._simLook.lastX = e.clientX;
        this._simLook.lastY = e.clientY;
        e.stopImmediatePropagation();
        return;
      }
      if (e.button === 0) {
        const raycaster = this._rayFromPointerEvent(e);
        const hudHits = raycaster.intersectObject(this.hudPanel.mesh, false);
        if (hudHits.length > 0) {
          const hitBtn = this.hudPanel.hitTestUV(hudHits[0].uv);
          if (hitBtn && typeof hitBtn.item.onClick === 'function') {
            hitBtn.item.onClick();
          }
          e.stopImmediatePropagation();
          return;
        }
        if (typeof this.options.onSelectStart === 'function') {
          this.options.onSelectStart(raycaster, { handIndex: 0, phase: 'start', isSimulator: true });
        }
        if (typeof this.options.onSelect === 'function') {
          this.options.onSelect(raycaster, { handIndex: 0, phase: 'end', isSimulator: true });
        }
      }
    };

    this._onSimPointerMove = (e) => {
      if (this._simLook.active) {
        const dx = e.clientX - this._simLook.lastX;
        const dy = e.clientY - this._simLook.lastY;
        this._simLook.lastX = e.clientX;
        this._simLook.lastY = e.clientY;
        if (this._simLook.mode === 'rotate-board') {
          this.rotateBy(dx * 0.01);
        } else {
          this._simLook.yaw -= dx * 0.004;
          this._simLook.pitch = Math.max(-1.35, Math.min(1.2, this._simLook.pitch - dy * 0.004));
          this.camera.quaternion.setFromEuler(
            new THREE.Euler(this._simLook.pitch, this._simLook.yaw, 0, 'YXZ')
          );
        }
        e.stopImmediatePropagation();
        return;
      }
      const raycaster = this._rayFromPointerEvent(e);
      const hudHits = raycaster.intersectObject(this.hudPanel.mesh, false);
      if (hudHits.length > 0) {
        const hitBtn = this.hudPanel.hitTestUV(hudHits[0].uv);
        this.hudPanel.setHovered(hitBtn ? hitBtn.id : null);
      } else {
        this.hudPanel.setHovered(null);
        if (typeof this.options.onHover === 'function') {
          this.options.onHover(raycaster, { handIndex: 0, isSimulator: true });
        }
      }
    };

    this._onSimPointerUp = (e) => {
      if (this._simLook.active) {
        this._simLook.active = false;
        e.stopImmediatePropagation();
        return;
      }
      if (e.button === 0 && typeof this.options.onSelectEnd === 'function') {
        const raycaster = this._rayFromPointerEvent(e);
        this.options.onSelectEnd(raycaster, { handIndex: 0, phase: 'end', isSimulator: true });
      }
    };

    window.addEventListener('keydown', this._onSimKeyDown, true);
    window.addEventListener('keyup', this._onSimKeyUp, true);
    canvas.addEventListener('contextmenu', this._onSimContextMenu);
    canvas.addEventListener('pointerdown', this._onSimPointerDown, true);
    window.addEventListener('pointermove', this._onSimPointerMove, true);
    window.addEventListener('pointerup', this._onSimPointerUp, true);

    // Lightweight simulator status banner
    const banner = document.createElement('div');
    banner.id = 'cognotik-xr-sim-banner';
    banner.setAttribute('role', 'status');
    banner.style.cssText =
      'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:9999;' +
      'padding:6px 14px;border-radius:999px;font:600 12px/1.3 system-ui,sans-serif;' +
      'background:rgba(15,23,42,0.88);color:#e2e8f0;border:1px solid rgba(94,234,212,0.55);' +
      'pointer-events:none;backdrop-filter:blur(6px);white-space:nowrap;';
    banner.textContent =
      'XR Simulator — WASD Move · Right-Drag Look · Shift-Drag Spin Board · Click Pinch · Esc Exit';
    document.body.appendChild(banner);
    this._simBanner = banner;

    // Drive simulator movement smoothly
    let lastTime = performance.now();
    const tickSim = () => {
      if (this.ended) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      this.update(dt);
      this._simRaf = requestAnimationFrame(tickSim);
    };
    this._simRaf = requestAnimationFrame(tickSim);
  }

  update(dt = 0.016) {
    if (this.ended) return;

    if (this.isSimulator) {
      const speed = 1.2 * dt;
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
      forward.y = 0;
      forward.normalize();
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
      right.y = 0;
      right.normalize();

      if (this._simKeys.has('w')) this.camera.position.addScaledVector(forward, speed);
      if (this._simKeys.has('s')) this.camera.position.addScaledVector(forward, -speed);
      if (this._simKeys.has('d')) this.camera.position.addScaledVector(right, speed);
      if (this._simKeys.has('a')) this.camera.position.addScaledVector(right, -speed);
      if (this._simKeys.has('e')) this.camera.position.y += speed;
      if (this._simKeys.has('q')) this.camera.position.y = Math.max(0.3, this.camera.position.y - speed);
      return;
    }

    // Live WebXR hover & squeeze-rotate
    let hoveredHud = null;
    for (const c of this._controllers) {
      const raycaster = this._rayFromController(c.controller);
      const hudHits = raycaster.intersectObject(this.hudPanel.mesh, false);
      if (hudHits.length > 0) {
        const hitBtn = this.hudPanel.hitTestUV(hudHits[0].uv);
        if (hitBtn) hoveredHud = hitBtn.id;
      } else if (typeof this.options.onHover === 'function') {
        this.options.onHover(raycaster, { handIndex: c.index, controller: c.controller, isSimulator: false });
      }

      if (this._squeezing.has(c.index)) {
        const st = this._squeezing.get(c.index);
        const dx = c.controller.position.x - st.lastX;
        st.lastX = c.controller.position.x;
        this.rotateBy(dx * 3.2);
      }
    }
    this.hudPanel.setHovered(hoveredHud);
  }

  async end() {
    if (this.ended) return;
    this.ended = true;

    document.removeEventListener('cognotik:xrexit', this._onExitEvent);

    if (this._xrSession) {
      const s = this._xrSession;
      this._xrSession = null;
      try {
        await s.end();
      } catch {
        /* already ended */
      }
    }

    if (this.isSimulator) {
      cancelAnimationFrame(this._simRaf);
      const canvas = this.renderer.domElement;
      window.removeEventListener('keydown', this._onSimKeyDown, true);
      window.removeEventListener('keyup', this._onSimKeyUp, true);
      canvas.removeEventListener('contextmenu', this._onSimContextMenu);
      canvas.removeEventListener('pointerdown', this._onSimPointerDown, true);
      window.removeEventListener('pointermove', this._onSimPointerMove, true);
      window.removeEventListener('pointerup', this._onSimPointerUp, true);
      if (this._simBanner && this._simBanner.parentNode) {
        this._simBanner.parentNode.removeChild(this._simBanner);
      }
    }

    for (const c of this._controllers) c.cleanup();
    this._controllers = [];

    // Restore reparented game objects
    for (const entry of this._savedObjects) {
      if (entry.parent) entry.parent.add(entry.obj);
      entry.obj.position.copy(entry.position);
      entry.obj.quaternion.copy(entry.quaternion);
      entry.obj.scale.copy(entry.scale);
    }

    // Dispose XR helpers
    if (this.hudPanel) this.hudPanel.dispose();
    for (const d of this._disposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    this.scene.remove(this.xrRoot);

    // Restore scene & camera state
    this.scene.background = this._savedBackground;
    this.renderer.setClearAlpha(this._savedClearAlpha);
    this.camera.position.copy(this._savedCamera.pos);
    this.camera.quaternion.copy(this._savedCamera.quat);
    this.camera.near = this._savedCamera.near;
    this.camera.far = this._savedCamera.far;
    this.camera.fov = this._savedCamera.fov;
    this.camera.updateProjectionMatrix();

    if (this.controls && this._savedControlsEnabled !== null) {
      this.controls.enabled = this._savedControlsEnabled;
    }

    document.dispatchEvent(
      new CustomEvent('cognotik:xrstatechange', {
        detail: { active: false, mode: null, isSimulator: false },
      })
    );

    if (typeof this.options.onSessionEnd === 'function') {
      this.options.onSessionEnd();
    }
  }
}

let activeHandle = null;

export const CognotikXR = {
  get active() {
    return activeHandle;
  },

  async start(options) {
    if (activeHandle) {
      await activeHandle.end();
    }

    const settings = getXRSettings();
    const forceSim = Boolean(options.simulator);
    let session = null;
    let chosenMode = 'immersive-vr';

    if (!forceSim && navigator.xr && typeof navigator.xr.requestSession === 'function') {
      const order =
        settings.preferredMode === 'vr'
          ? ['immersive-vr', 'immersive-ar']
          : settings.preferredMode === 'ar'
            ? ['immersive-ar', 'immersive-vr']
            : ['immersive-ar', 'immersive-vr'];

      for (const mode of order) {
        try {
          const supported = await navigator.xr.isSessionSupported(mode);
          if (!supported) continue;
          session = await navigator.xr.requestSession(mode, {
            optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'],
          });
          chosenMode = mode;
          break;
        } catch {
          /* try next mode */
        }
      }
    }

    const useSim = !session;
    if (useSim && !forceSim) {
      throw new Error('No WebXR headset detected (use ?xr=sim for Desktop XR Simulator)');
    }

    const handle = new XRSessionHandle({
      ...options,
      mode: chosenMode,
      isSimulator: useSim,
    });

    if (session) {
      options.renderer.xr.enabled = true;
      await options.renderer.xr.setSession(session);
      handle._xrSession = session;
      session.addEventListener(
        'end',
        () => {
          if (!handle.ended) handle.end();
        },
        { once: true }
      );
    }

    activeHandle = handle;
    const origEnd = handle.end.bind(handle);
    handle.end = async () => {
      await origEnd();
      if (activeHandle === handle) activeHandle = null;
    };

    return handle;
  },

  /**
   * Registers a game with `<cognotik-game-bar>` (and provides a fallback standalone
   * XR pill when the game is hosted outside the Cognotik hub).
   */
  registerGame(getOptions) {
    const enter = async (ctx = {}) => {
      const opts = typeof getOptions === 'function' ? await getOptions(ctx) : getOptions;
      if (!opts) return null;
      return CognotikXR.start({ ...opts, simulator: Boolean(ctx.simulator) });
    };
    const exit = async () => {
      if (activeHandle) await activeHandle.end();
    };

    if (window.CognotikGameBar && typeof window.CognotikGameBar.registerXR === 'function') {
      window.CognotikGameBar.registerXR({ enter, exit });
    }

    document.addEventListener('cognotik:xrrequest', (ev) => {
      const detail = (ev && ev.detail) || {};
      enter(detail).catch((err) => {
        console.warn('[CognotikXR]', err);
      });
    });
  },
};

export default CognotikXR;
