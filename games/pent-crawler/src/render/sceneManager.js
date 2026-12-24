// sceneManager.js
// Manages Three.js WebGLRenderer (ACESFilmic tone mapping), configurable camera modes
// (Isometric / Tactical Top-Down / Close Action + Zoom/Pitch/Yaw/FOV + screen shake),
// Day/Night theme lighting crossfade, ambient particles, and Active Pent + 5 Neighbor streaming.

import * as THREE from 'three';
import { neighborsOf } from '../math/pentGraph.js';
import { getActivePalette } from '../settings.js';
import { buildPentMesh, neighborOffsetXZ } from './pentMeshBuilder.js';

export class SceneManager {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.settings = settings;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, settings.pixelRatioCap));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = settings.exposure ?? 1.24;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const initPal = getActivePalette(settings.visualTheme, 0);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(initPal.sky);
    this.scene.fog = new THREE.FogExp2(initPal.fog, settings.fogDensity ?? 0.0095);

    this.camera = new THREE.PerspectiveCamera(
      settings.cameraFov,
      window.innerWidth / window.innerHeight,
      0.15,
      220
    );
    this.camera.position.set(0, 26, 20);
    this.camera.lookAt(0, 0, 0);

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight(initPal.hemiSky, initPal.hemiGround, 0.72);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight(initPal.ambient, initPal.ambientIntensity);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight(initPal.dirColor, initPal.dirIntensity);
    this.dirLight.position.set(18, 36, 20);
    this.dirLight.castShadow = settings.shadows;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.bias = -0.0004;
    this.dirLight.shadow.camera.near = 6;
    this.dirLight.shadow.camera.far = 95;
    const d = 28;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);

    // Dynamic rim light (Day) / physically-calibrated warm flickering torchlight (Night)
    // Three.js r155+ uses physical candela intensity, so decay=1.2 with intensity ~40-60
    // casts a rich, luminous warm pool across the arena!
    this.heroLight = new THREE.PointLight(0xffb454, 42, settings.torchRadius ?? 24, 1.2);
    this.heroLight.position.set(0, 3.2, 0);
    this.scene.add(this.heroLight);
    this._torchTime = 0;

    this.targetPalette = initPal;
    this.currentSigma = 0;
    this.shakeIntensity = 0;

    // Ambient floating dust motes / Night fireflies
    this._initParticles(initPal.particleColor);

    // Container for Active Pent + 5 Neighbor previews
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.activePentGroup = null;

    this.raycaster = new THREE.Raycaster();
    this.floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    window.addEventListener('resize', () => this.onResize());
  }

  _initParticles(colorHex) {
    const count = 150;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 42;
      positions[i * 3 + 1] = 0.4 + Math.random() * 8.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 42;
      speeds[i] = 0.25 + Math.random() * 0.55;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: colorHex,
      size: 0.22,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.particles = new THREE.Points(geo, mat);
    this.particleSpeeds = speeds;
    this.particles.visible = this.settings.particles;
    this.scene.add(this.particles);
  }

  applySettings(settings) {
    this.settings = settings;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, settings.pixelRatioCap));
    this.renderer.toneMappingExposure = settings.exposure ?? 1.24;
    this.renderer.shadowMap.enabled = settings.shadows;
    this.dirLight.castShadow = settings.shadows;
    this.scene.fog.density = settings.fogDensity ?? 0.0095;
    if (this.camera.fov !== settings.cameraFov) {
      this.camera.fov = settings.cameraFov;
      this.camera.updateProjectionMatrix();
    }
    if (this.particles) {
      this.particles.visible = settings.particles;
    }
    this.targetPalette = getActivePalette(settings.visualTheme, this.currentSigma);
  }

  addScreenShake(amount) {
    if (!this.settings.screenShake) return;
    this.shakeIntensity = Math.min(1.1, Math.max(this.shakeIntensity, amount));
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  /**
   * Compute right & forward unit vectors on the XZ plane aligned with current camera yaw,
   * so WASD always feels natural even when the user rotates the viewport.
   */
  getCameraBasisXZ() {
    const yawRad = (this.settings.cameraYaw * Math.PI) / 180;
    // Forward into screen (north when yaw=0 -> (0, -1))
    const fwdX = -Math.sin(yawRad);
    const fwdZ = -Math.cos(yawRad);
    // Right on screen (east when yaw=0 -> (1, 0))
    const rightX = Math.cos(yawRad);
    const rightZ = -Math.sin(yawRad);
    return { fwdX, fwdZ, rightX, rightZ };
  }

  mountNeighborhood(
    activeLayout,
    activeState,
    getLayoutFn,
    getStateFn,
    heroLevel,
    mazeVisual = null
  ) {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }

    this.currentSigma = activeLayout.coord.sigma;
    this.targetPalette = getActivePalette(this.settings.visualTheme, this.currentSigma);

    // Active pent at (0, 0, 0)
    this.activePentGroup = buildPentMesh(
      activeLayout,
      activeState,
      heroLevel,
      false,
      this.settings,
      mazeVisual
    );
    this.worldGroup.add(this.activePentGroup);

    // Direct edge neighbors across OPEN edges only (prevents wall-peeking in Maze Mode)
    const nbs = neighborsOf(activeLayout.coord);
    for (let k = 0; k < 5; k++) {
      if (activeLayout.openEdges && !activeLayout.openEdges[k]) continue;
      const nbLayout = getLayoutFn(nbs[k]);
      const nbState = getStateFn(nbs[k].id);
      const nbMesh = buildPentMesh(nbLayout, nbState, heroLevel, true, this.settings, null);
      const [ox, oz] = neighborOffsetXZ(activeLayout.coord.sigma, k);
      nbMesh.position.set(ox, -0.02, oz);
      this.worldGroup.add(nbMesh);
    }
  }

  setExitPortalUnlocked(unlocked) {
    const portal = this.activePentGroup?.userData?.exitPortalMesh;
    if (!portal) return;
    const { ringMat, coreMat, portalLight } = portal.userData;
    if (ringMat) {
      ringMat.color.setHex(unlocked ? 0x34d399 : 0xf59e0b);
      ringMat.emissive.setHex(unlocked ? 0x10b981 : 0x92400e);
      ringMat.emissiveIntensity = unlocked ? 1.25 : 0.45;
    }
    if (coreMat) {
      coreMat.color.setHex(unlocked ? 0x6ee7b7 : 0xfbbf24);
      coreMat.opacity = unlocked ? 0.52 : 0.16;
    }
    if (portalLight) {
      portalLight.color.setHex(unlocked ? 0x34d399 : 0xf59e0b);
      portalLight.intensity = unlocked ? 42 : 18;
    }
  }

  markKeystoneActivated() {
    const ks = this.activePentGroup?.userData?.keystoneMesh;
    if (!ks) return;
    const { crystalMat, keyLight } = ks.userData;
    if (crystalMat) {
      crystalMat.color.setHex(0x22d3ee);
      crystalMat.emissive.setHex(0x06b6d4);
      crystalMat.emissiveIntensity = 1.35;
    }
    if (keyLight) {
      keyLight.color.setHex(0x22d3ee);
      keyLight.intensity = 32;
    }
  }

  markChestOpened() {
    const chest = this.activePentGroup?.userData?.chestMesh;
    if (!chest) return;
    const { lid, bodyMat } = chest.userData;
    if (lid) {
      lid.position.set(0, 1.15, -0.45);
      lid.rotation.x = -1.1;
    }
    if (bodyMat) {
      bodyMat.color.setHex(0x475569);
      bodyMat.emissive.setHex(0x000000);
    }
  }

  shiftCameraBy(dx, dz) {
    this.camera.position.x += dx;
    this.camera.position.z += dz;
  }

  screenToFloorXZ(ndcX, ndcY) {
    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);
    const out = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.floorPlane, out)) {
      return { x: out.x, z: out.z };
    }
    return null;
  }

  worldToScreen(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
      visible: v.z < 1,
    };
  }

  isEyeView() {
    return this.settings.cameraMode === 'firstperson' && this.settings.cameraZoom <= 0.16;
  }

  update(dt, heroX, heroZ, isMoving = false) {
    const yawRad = (this.settings.cameraYaw * Math.PI) / 180;
    const isFP = this.settings.cameraMode === 'firstperson';
    const isTC = this.settings.cameraMode === 'turncentric';

    // Optional screen shake
    let sx = 0;
    let sy = 0;
    if (this.shakeIntensity > 0.01) {
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-10.0 * dt);
    } else {
      this.shakeIntensity = 0;
    }

    if (isFP) {
      // Seamless zoom transition: 0.0 (hero eye perspective) <-> turn-centric close cam
      const z = this.settings.cameraZoom;
      const t = Math.min(1, Math.max(0, (z - 0.1) / 0.68));
      const smoothT = t * t * (3 - 2 * t);
      const fwdX = -Math.sin(yawRad);
      const fwdZ = -Math.cos(yawRad);
      const bob = isMoving ? Math.sin(this._torchTime * 10.5) * 0.06 * (1 - smoothT) : 0;

      // Eye-level position vs. Close Action spherical offset
      const eyeY = 1.68 + bob;
      const closeDist = 33.0 * Math.max(0.24, z);
      const pitchRad = (this.settings.cameraPitch * Math.PI) / 180;
      const closeHoriz = Math.cos(pitchRad) * closeDist;
      const closeX = heroX + Math.sin(yawRad) * closeHoriz;
      const closeY = Math.sin(pitchRad) * closeDist;
      const closeZ = heroZ + Math.cos(yawRad) * closeHoriz;

      const desiredX = heroX + (closeX - heroX) * smoothT;
      const desiredY = eyeY + (closeY - eyeY) * smoothT;
      const desiredZ = heroZ + (closeZ - heroZ) * smoothT;

      const alpha = smoothT < 0.02 ? 1.0 : 1 - Math.exp(-22.0 * dt);
      this.camera.position.x += (desiredX - this.camera.position.x) * alpha;
      this.camera.position.y += (desiredY - this.camera.position.y) * alpha;
      this.camera.position.z += (desiredZ - this.camera.position.z) * alpha;

      // Blend FOV smoothly between eye perspective (72 deg) and Close cam (52 deg)
      const targetFov = 72 + (52 - 72) * smoothT;
      if (Math.abs(this.camera.fov - targetFov) > 0.15) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 12);
        this.camera.updateProjectionMatrix();
      }

      const lookAhead = 14.0 * (1 - smoothT);
      const lookY = (eyeY - 0.14) * (1 - smoothT) + 0.55 * smoothT;
      this.camera.lookAt(
        heroX + fwdX * lookAhead + sx * (0.4 + 0.6 * smoothT),
        lookY + sy * (0.4 + 0.6 * smoothT),
        heroZ + fwdZ * lookAhead
      );
    } else {
      // Spherical 3rd-person camera (tighter snap in Turn-Centric so world rotates crisply)
      const dist = 33.0 * this.settings.cameraZoom;
      const pitchRad = (this.settings.cameraPitch * Math.PI) / 180;
      const horiz = Math.cos(pitchRad) * dist;
      const desiredX = heroX + Math.sin(yawRad) * horiz;
      const desiredY = Math.sin(pitchRad) * dist;
      const desiredZ = heroZ + Math.cos(yawRad) * horiz;

      const alpha = isTC ? 1 - Math.exp(-22.0 * dt) : 1 - Math.exp(-8.0 * dt);
      this.camera.position.x += (desiredX - this.camera.position.x) * alpha;
      this.camera.position.y += (desiredY - this.camera.position.y) * alpha;
      this.camera.position.z += (desiredZ - this.camera.position.z) * alpha;
      this.camera.lookAt(heroX + sx, 0.4 + sy, heroZ);
    }

    // Hero dynamic light: physically-calibrated warm flickering torchlight
    this._torchTime += dt;
    this.heroLight.position.set(heroX, 3.0, heroZ);
    const lAlpha = 1 - Math.exp(-5.0 * dt);
    const torchMode = this.settings.torchMode || 'night';
    const torchActive =
      torchMode === 'always' || (torchMode === 'night' && this.currentSigma === 1);
    const torchMult = this.settings.torchBrightness ?? 1.25;
    const torchRad = this.settings.torchRadius ?? 24;

    if (torchActive) {
      this.heroLight.color.lerp(new THREE.Color(0xffb454), lAlpha * 1.5);
      const baseInt = 44 * torchMult;
      const flick =
        baseInt *
        (1.0 + Math.sin(this._torchTime * 17.0) * 0.08 + Math.sin(this._torchTime * 29.0) * 0.05);
      this.heroLight.intensity += (flick - this.heroLight.intensity) * Math.min(1, dt * 14);
      this.heroLight.distance = torchRad;
    } else {
      this.heroLight.color.lerp(new THREE.Color(0x93c5fd), lAlpha);
      this.heroLight.intensity += (4.5 - this.heroLight.intensity) * lAlpha;
      this.heroLight.distance = 16;
    }

    // Smooth Day <-> Night & theme lighting crossfade (with Night Brightness boost)
    const pal = this.targetPalette;
    const nightBoost = this.currentSigma === 1 ? (this.settings.nightBrightness ?? 1.35) : 1.0;
    this.scene.background.lerp(new THREE.Color(pal.sky), lAlpha);
    this.scene.fog.color.lerp(new THREE.Color(pal.fog), lAlpha);
    this.ambientLight.color.lerp(new THREE.Color(pal.ambient), lAlpha);
    this.ambientLight.intensity +=
      (pal.ambientIntensity * nightBoost - this.ambientLight.intensity) * lAlpha;
    this.dirLight.color.lerp(new THREE.Color(pal.dirColor), lAlpha);
    this.dirLight.intensity +=
      (pal.dirIntensity * (0.65 + 0.35 * nightBoost) - this.dirLight.intensity) * lAlpha;
    this.hemiLight.color.lerp(new THREE.Color(pal.hemiSky), lAlpha);
    this.hemiLight.groundColor.lerp(new THREE.Color(pal.hemiGround), lAlpha);
    this.hemiLight.intensity += (0.85 * nightBoost - this.hemiLight.intensity) * lAlpha;

    // Ambient particles drift
    if (this.particles && this.particles.visible) {
      this.particles.material.color.lerp(new THREE.Color(pal.particleColor), lAlpha);
      const pos = this.particles.geometry.attributes.position;
      for (let i = 0; i < this.particleSpeeds.length; i++) {
        let y = pos.getY(i) + this.particleSpeeds[i] * dt;
        if (y > 9.0) y = 0.4;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
