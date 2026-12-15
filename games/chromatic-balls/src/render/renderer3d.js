/**
 * Three.js 3D Tabletop Renderer for Chromatic Balls.
 * Maps canonical 1000 x 640 tabletop world coordinates onto a rich 3D lit playfield
 * with real shadows, rolling ball quaternions, 3D bowling pins that tip & tumble,
 * glowing pinball bumpers/flippers/drop-targets/spinners, golf flagstick, 3D cue stick,
 * and 3 smoothly-interpolated camera presets ('table' | 'follow' | 'overhead').
 */

import * as THREE from '../../vendor/three.module.js';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../engine/terrain.js';
import { predictTrajectory } from '../engine/physics.js';
import { MAX_SHOT_SPEED } from '../game/state.js';

const SCALE = 0.01; // 100 world px = 1.0 3D unit
const HALF_W = WORLD_WIDTH * 0.5;
const HALF_H = WORLD_HEIGHT * 0.5;

export function worldTo3D(wx, wy, y = 0) {
  return new THREE.Vector3((wx - HALF_W) * SCALE, y, (wy - HALF_H) * SCALE);
}

const CAMERA_PRESETS = ['table', 'follow', 'overhead'];

/**
 * Create a small crisp canvas texture for pool ball numbers or shuffleboard zone labels.
 */
function makeNumberTexture(text, bgHex, fgHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(64, 64, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fgHex;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text), 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeZoneLabelTexture(points, hasHanger) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(points), 64, hasHanger ? 48 : 64);
  if (hasHanger) {
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('2× EDGE', 64, 92);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Convert any CSS color string (including oklch(...) from ThemeCAD) to a Three.js Color
 * via an offscreen 1x1 canvas pixel probe, cached for zero per-frame overhead.
 */
const colorCache = new Map();
let probeCtx = null;
function cssToThreeColor(cssStr, target = new THREE.Color()) {
  if (!cssStr) return target.set(0xffffff);
  let hex = colorCache.get(cssStr);
  if (hex === undefined) {
    if (!probeCtx) {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      probeCtx = c.getContext('2d', { willReadFrequently: true });
    }
    probeCtx.clearRect(0, 0, 1, 1);
    probeCtx.fillStyle = '#ffffff';
    probeCtx.fillStyle = cssStr;
    probeCtx.fillRect(0, 0, 1, 1);
    const d = probeCtx.getImageData(0, 0, 1, 1).data;
    hex = (d[0] << 16) | (d[1] << 8) | d[2];
    if (colorCache.size > 600) colorCache.clear();
    colorCache.set(cssStr, hex);
  }
  return target.setHex(hex);
}

export class TabletopRenderer3D {
  constructor(canvas, effects, overlayCanvas) {
    this.canvas = canvas;
    this.effects = effects;
    this.overlayCanvas = overlayCanvas;
    this.overlayCtx = overlayCanvas ? overlayCanvas.getContext('2d') : null;
    this.time = 0;
    this.is3D = true;

    // Camera preset state
    this.cameraMode = 'table'; // 'table' | 'follow' | 'overhead'
    this._camPos = new THREE.Vector3(0, 7.6, 5.4);
    this._camLook = new THREE.Vector3(0, -0.15, 0.2);
    this._targetCamPos = this._camPos.clone();
    this._targetCamLook = this._camLook.clone();

    // Raycaster for exact pointer -> table plane (Y = 0) mapping
    this._raycaster = new THREE.Raycaster();
    this._tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._ndc = new THREE.Vector2();
    this._hitPoint = new THREE.Vector3();

    // Three.js WebGLRenderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 60);
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camLook);

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xeef4ff, 0x1b1e34, 0.85);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
    this.dirLight.position.set(3.2, 10.5, 4.5);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 22;
    this.dirLight.shadow.camera.left = -6;
    this.dirLight.shadow.camera.right = 6;
    this.dirLight.shadow.camera.top = 4.5;
    this.dirLight.shadow.camera.bottom = -4.5;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);

    this.rimLight = new THREE.PointLight(0x818cf8, 2.2, 16);
    this.rimLight.position.set(-4.5, 4.2, -3.5);
    this.scene.add(this.rimLight);

    // Static table cabinet + felt base
    this._buildTableCabinet();

    // Dynamic table-level group (rebuilt on table change)
    this.tableGroup = new THREE.Group();
    this.scene.add(this.tableGroup);

    // Dynamic entity maps
    this._builtTableId = null;
    this._ballMeshes = new Map();
    this._pinMeshes = new Map();
    this._bumperMeshes = new Map();
    this._flipperMeshes = new Map();
    this._dropTargetMeshes = new Map();
    this._spinnerMeshes = new Map();
    this._flagMesh = null;
    this._cupBeacon = null;

    // Aim overlay 3D meshes (Cue stick, trajectory line, ghost sphere, target arrow)
    this._buildAimMeshes();

    // Scratch vectors/colors
    this._tmpColor = new THREE.Color();
    this._upVec = new THREE.Vector3(0, 1, 0);
    this._rollAxis = new THREE.Vector3();
    this._rollQuat = new THREE.Quaternion();
  }

  setCameraMode(mode) {
    if (CAMERA_PRESETS.includes(mode)) {
      this.cameraMode = mode;
    }
  }

  cycleCameraMode() {
    const idx = CAMERA_PRESETS.indexOf(this.cameraMode);
    this.cameraMode = CAMERA_PRESETS[(idx + 1) % CAMERA_PRESETS.length];
    return this.cameraMode;
  }

  _buildTableCabinet() {
    this.cabinetGroup = new THREE.Group();

    // Outer table cabinet body
    this.cabinetMat = new THREE.MeshStandardMaterial({
      color: 0x1e2235,
      roughness: 0.45,
      metalness: 0.25,
    });
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.44, 6.08), this.cabinetMat);
    cabinet.position.set(0, -0.24, 0);
    cabinet.receiveShadow = true;
    this.cabinetGroup.add(cabinet);

    // Inner felt playfield
    this.feltMat = new THREE.MeshStandardMaterial({
      color: 0x152232,
      roughness: 0.82,
      metalness: 0.04,
    });
    const felt = new THREE.Mesh(new THREE.BoxGeometry(9.04, 0.04, 5.52), this.feltMat);
    felt.position.set(0, -0.02, 0);
    felt.receiveShadow = true;
    this.cabinetGroup.add(felt);

    // Subtle geometric felt grid lines
    const gridGeo = new THREE.BufferGeometry();
    const verts = [];
    for (let x = -4.0; x <= 4.01; x += 0.5) {
      verts.push(x, 0.004, -2.74, x, 0.004, 2.74);
    }
    for (let z = -2.5; z <= 2.51; z += 0.5) {
      verts.push(-4.5, 0.004, z, 4.5, 0.004, z);
    }
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    this.gridMat = new THREE.LineBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.24,
    });
    this.cabinetGroup.add(new THREE.LineSegments(gridGeo, this.gridMat));

    // Classic billiard diamonds on the outer apron
    const diaGeo = new THREE.OctahedronGeometry(0.045, 0);
    this.diamondMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.3,
      metalness: 0.5,
    });
    const diamondXs = [-3.39, -2.26, -1.13, 1.13, 2.26, 3.39];
    for (const dx of diamondXs) {
      for (const dz of [-2.88, 2.88]) {
        const m = new THREE.Mesh(diaGeo, this.diamondMat);
        m.scale.set(1, 0.3, 1);
        m.position.set(dx, 0.01, dz);
        this.cabinetGroup.add(m);
      }
    }

    this.scene.add(this.cabinetGroup);
  }

  _buildAimMeshes() {
    this.aimGroup = new THREE.Group();
    this.aimGroup.visible = false;

    // 3D Tapered Cue Stick
    this.cueStickMat = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      roughness: 0.35,
      metalness: 0.25,
    });
    const stickGeo = new THREE.CylinderGeometry(0.022, 0.046, 1.65, 12);
    stickGeo.rotateX(Math.PI * 0.5);
    this.cueStickMesh = new THREE.Mesh(stickGeo, this.cueStickMat);
    this.cueStickMesh.castShadow = true;
    this.aimGroup.add(this.cueStickMesh);

    // Cue chalk tip
    const tipGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.08, 12);
    tipGeo.rotateX(Math.PI * 0.5);
    this.cueTipMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.5,
    });
    this.cueTipMesh = new THREE.Mesh(tipGeo, this.cueTipMat);
    this.aimGroup.add(this.cueTipMesh);

    // Trajectory line
    this.trajMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
    });
    const trajGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(0, 0, 1),
    ]);
    this.trajLine = new THREE.Line(trajGeo, this.trajMat);
    this.aimGroup.add(this.trajLine);

    // Ghost ball indicator
    this.ghostMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      wireframe: true,
    });
    this.ghostMesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), this.ghostMat);
    this.ghostMesh.visible = false;
    this.aimGroup.add(this.ghostMesh);

    // Power ring around Cue Ball
    this.powerRingMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    this.powerRingMesh = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.23, 32), this.powerRingMat);
    this.powerRingMesh.rotation.x = -Math.PI * 0.5;
    this.aimGroup.add(this.powerRingMesh);

    this.scene.add(this.aimGroup);
  }

  _clearTableGroup() {
    while (this.tableGroup.children.length > 0) {
      const child = this.tableGroup.children[0];
      this.tableGroup.remove(child);
    }
    this._ballMeshes.clear();
    this._pinMeshes.clear();
    this._bumperMeshes.clear();
    this._flipperMeshes.clear();
    this._dropTargetMeshes.clear();
    this._spinnerMeshes.clear();
    this._flagMesh = null;
    this._cupBeacon = null;
  }

  _syncTableGeometry(world, p) {
    const tableKey = `${world.tableNumber}-${world.cueBall.id}`;
    if (this._builtTableId === tableKey) {
      // Ensure any newly spawned Multiballs get 3D meshes
      for (const b of world.balls) {
        if (!this._ballMeshes.has(b.id)) {
          this._addBallMesh(b, p);
        }
      }
      return;
    }

    this._builtTableId = tableKey;
    this._clearTableGroup();

    // 1. Terrain zones
    for (const z of world.zones) {
      const zw = z.w * SCALE;
      const zh = z.h * SCALE;
      const pos = worldTo3D(z.x + z.w * 0.5, z.y + z.h * 0.5, 0.008);
      let col = p.brick3;
      let roughness = 0.2;
      let opacity = 0.32;
      let yOffset = 0.008;

      if (z.type === 'wax') {
        col = p.brick3;
        roughness = 0.08;
        opacity = 0.28;
      } else if (z.type === 'sand') {
        col = p.warning;
        roughness = 0.95;
        opacity = 0.42;
      } else if (z.type === 'gutter' || z.type === 'hazard') {
        col = p.danger;
        roughness = 0.5;
        opacity = 0.65;
        yOffset = 0.003;
      } else if (z.type === 'boost') {
        col = p.success;
        roughness = 0.2;
        opacity = 0.34;
      } else if (z.type === 'slope') {
        col = p.gravity;
        roughness = 0.35;
        opacity = 0.24;
      }

      const mat = new THREE.MeshStandardMaterial({
        color: cssToThreeColor(col),
        emissive: cssToThreeColor(col),
        emissiveIntensity: z.type === 'boost' ? 0.35 : 0.12,
        roughness,
        transparent: true,
        opacity,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(zw, 0.012, zh), mat);
      mesh.position.set(pos.x, yOffset, pos.z);
      mesh.receiveShadow = true;
      this.tableGroup.add(mesh);
    }

    // 2. Shuffleboard scoring zones
    for (const sz of world.shuffleZones) {
      const zw = sz.w * SCALE;
      const zh = sz.h * SCALE;
      const pos = worldTo3D(sz.x + sz.w * 0.5, sz.y + sz.h * 0.5, 0.014);
      const col = cssToThreeColor(p[sz.colorKey] || p.accent);
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.18,
        roughness: 0.15,
        transparent: true,
        opacity: 0.36,
      });
      const slab = new THREE.Mesh(new THREE.BoxGeometry(zw - 0.02, 0.012, zh - 0.02), mat);
      slab.position.copy(pos);
      slab.receiveShadow = true;
      this.tableGroup.add(slab);

      // Score number decal on the deck
      const lblTex = makeZoneLabelTexture(sz.points, Boolean(sz.hangerEdge));
      const lblMat = new THREE.MeshBasicMaterial({ map: lblTex, transparent: true, opacity: 0.92 });
      const lblMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(zw, 0.72), Math.min(zh, 0.72)),
        lblMat
      );
      lblMesh.rotation.x = -Math.PI * 0.5;
      lblMesh.position.set(pos.x, 0.024, pos.z);
      this.tableGroup.add(lblMesh);

      if (sz.hangerEdge === 'right') {
        const rimMat = new THREE.MeshStandardMaterial({
          color: cssToThreeColor(p.warning),
          emissive: cssToThreeColor(p.warning),
          emissiveIntensity: 0.75,
        });
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, zh), rimMat);
        rim.position.set(pos.x + zw * 0.5, 0.02, pos.z);
        this.tableGroup.add(rim);
      }
    }

    // 3. Pool Pockets
    for (const pk of world.pockets) {
      const pos = worldTo3D(pk.x, pk.y, 0.012);
      const r = pk.radius * SCALE;
      const well = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r * 0.85, 0.04, 24),
        new THREE.MeshBasicMaterial({ color: 0x05070e })
      );
      well.position.copy(pos);
      this.tableGroup.add(well);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.022, 10, 24),
        new THREE.MeshStandardMaterial({
          color: cssToThreeColor(p.border),
          roughness: 0.3,
          metalness: 0.65,
        })
      );
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(pos.x, 0.025, pos.z);
      this.tableGroup.add(rim);
    }

    // 4. Golf Cup + 3D Flagstick
    if (world.cup) {
      const cpos = worldTo3D(world.cup.x, world.cup.y, 0.012);
      const r = world.cup.radius * SCALE;
      const hole = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r * 0.9, 0.05, 28),
        new THREE.MeshBasicMaterial({ color: 0x04070d })
      );
      hole.position.copy(cpos);
      this.tableGroup.add(hole);

      const greenCol = cssToThreeColor(p.success);
      const cupRim = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.028, 12, 28),
        new THREE.MeshStandardMaterial({
          color: greenCol,
          emissive: greenCol,
          emissiveIntensity: 0.8,
        })
      );
      cupRim.rotation.x = Math.PI * 0.5;
      cupRim.position.set(cpos.x, 0.028, cpos.z);
      this.tableGroup.add(cupRim);

      // Pulsing beacon ring
      this._cupBeacon = new THREE.Mesh(
        new THREE.RingGeometry(r + 0.04, r + 0.09, 32),
        new THREE.MeshBasicMaterial({
          color: greenCol,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
        })
      );
      this._cupBeacon.rotation.x = -Math.PI * 0.5;
      this._cupBeacon.position.set(cpos.x, 0.024, cpos.z);
      this.tableGroup.add(this._cupBeacon);

      // Flagstick
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.95, 10),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.3 })
      );
      pole.position.set(cpos.x, 0.47, cpos.z);
      pole.castShadow = true;
      this.tableGroup.add(pole);

      const flagShape = new THREE.Shape();
      flagShape.moveTo(0, 0);
      flagShape.lineTo(0.36, -0.11);
      flagShape.lineTo(0, -0.22);
      flagShape.closePath();
      this._flagMesh = new THREE.Mesh(
        new THREE.ShapeGeometry(flagShape),
        new THREE.MeshStandardMaterial({
          color: greenCol,
          emissive: greenCol,
          emissiveIntensity: 0.45,
          side: THREE.DoubleSide,
        })
      );
      this._flagMesh.position.set(cpos.x, 0.94, cpos.z);
      this.tableGroup.add(this._flagMesh);
    }

    // 5. Walls & Slingshots
    for (const w of world.walls) {
      const dx = (w.x2 - w.x1) * SCALE;
      const dz = (w.y2 - w.y1) * SCALE;
      const len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      const thick = Math.max(0.08, (w.thickness || 8) * SCALE);
      const isSling = w.type === 'slingshot';
      const col = cssToThreeColor(isSling ? p.accent : p.border);
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: isSling ? cssToThreeColor(p.warning) : col,
        emissiveIntensity: isSling ? 0.55 : 0.12,
        roughness: 0.38,
        metalness: 0.35,
      });
      const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.22, thick), mat);
      const mid = worldTo3D((w.x1 + w.x2) * 0.5, (w.y1 + w.y2) * 0.5, 0.11);
      wallMesh.position.copy(mid);
      wallMesh.rotation.y = -Math.atan2(dz, dx);
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      this.tableGroup.add(wallMesh);
    }

    // 6. Drop Targets
    for (const dtgt of world.dropTargets) {
      const dx = (dtgt.x2 - dtgt.x1) * SCALE;
      const dz = (dtgt.y2 - dtgt.y1) * SCALE;
      const len = Math.hypot(dx, dz);
      const col = cssToThreeColor(p.portal);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(len, 0.26, 0.09),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.65,
          roughness: 0.25,
        })
      );
      const mid = worldTo3D((dtgt.x1 + dtgt.x2) * 0.5, (dtgt.y1 + dtgt.y2) * 0.5, 0.13);
      mesh.position.copy(mid);
      mesh.rotation.y = -Math.atan2(dz, dx);
      mesh.castShadow = true;
      this.tableGroup.add(mesh);
      this._dropTargetMeshes.set(dtgt.id, mesh);
    }

    // 7. Speed Spinners
    for (const sp of world.spinners) {
      const dx = (sp.x2 - sp.x1) * SCALE;
      const dz = (sp.y2 - sp.y1) * SCALE;
      const len = Math.hypot(dx, dz);
      const mid = worldTo3D((sp.x1 + sp.x2) * 0.5, (sp.y1 + sp.y2) * 0.5, 0.22);
      const grp = new THREE.Group();
      grp.position.copy(mid);
      grp.rotation.y = -Math.atan2(dz, dx);

      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(len * 0.72, 0.22, 0.025),
        new THREE.MeshStandardMaterial({
          color: cssToThreeColor(p.accent),
          emissive: cssToThreeColor(p.accent),
          emissiveIntensity: 0.55,
          metalness: 0.5,
          roughness: 0.2,
        })
      );
      grp.add(plate);
      this.tableGroup.add(grp);
      this._spinnerMeshes.set(sp.id, { group: grp, plate });
    }

    // 8. Pinball Pop Bumpers
    for (const b of world.bumpers) {
      const grp = new THREE.Group();
      const pos = worldTo3D(b.x, b.y, 0);
      grp.position.copy(pos);
      const r = b.radius * SCALE;
      const col = cssToThreeColor(p[b.colorKey] || p.gravity);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.8, r, 0.16, 20),
        new THREE.MeshStandardMaterial({ color: 0x1e2436, metalness: 0.5, roughness: 0.3 })
      );
      base.position.y = 0.08;
      grp.add(base);

      const capMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.6,
        roughness: 0.2,
        metalness: 0.25,
      });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.06, r * 0.92, 0.12, 24), capMat);
      cap.position.y = 0.22;
      cap.castShadow = true;
      grp.add(cap);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(r * 0.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 0.85 })
      );
      dome.position.y = 0.27;
      grp.add(dome);

      this.tableGroup.add(grp);
      this._bumperMeshes.set(b.id, { group: grp, capMat });
    }

    // 9. Pinball Flippers
    for (const fl of world.flippers) {
      const pivot = new THREE.Group();
      const pos = worldTo3D(fl.x, fl.y, 0.11);
      pivot.position.copy(pos);
      const len = fl.length * SCALE;

      const armMat = new THREE.MeshStandardMaterial({
        color: cssToThreeColor(p.paddle),
        emissive: cssToThreeColor(p.paddle),
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.4,
      });
      const arm = new THREE.Mesh(new THREE.BoxGeometry(len, 0.18, 0.15), armMat);
      arm.position.x = len * 0.5;
      arm.castShadow = true;
      pivot.add(arm);

      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.22, 16),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.2 })
      );
      pivot.add(bolt);

      this.tableGroup.add(pivot);
      this._flipperMeshes.set(fl.id, { pivot, armMat });
    }

    // 10. 3D Bowling Pins
    for (const pin of world.pins) {
      const grp = new THREE.Group();
      const r = pin.radius * SCALE;
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.25,
        metalness: 0.08,
      });
      const collarMat = new THREE.MeshStandardMaterial({
        color: cssToThreeColor(p.danger),
        emissive: cssToThreeColor(p.danger),
        emissiveIntensity: 0.3,
        roughness: 0.3,
      });

      const belly = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.75, r * 0.95, 0.22, 14),
        bodyMat
      );
      belly.position.y = 0.11;
      belly.castShadow = true;
      grp.add(belly);

      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.45, r * 0.72, 0.12, 14),
        collarMat
      );
      neck.position.y = 0.27;
      grp.add(neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(r * 0.56, 12, 10), bodyMat);
      head.position.y = 0.36;
      head.castShadow = true;
      grp.add(head);

      const pos = worldTo3D(pin.x, pin.y, 0);
      grp.position.copy(pos);
      this.tableGroup.add(grp);
      this._pinMeshes.set(pin.id, grp);
    }

    // 11. Balls & Heavy Shuffle Pucks
    for (const b of world.balls) {
      this._addBallMesh(b, p);
    }
  }

  _addBallMesh(b, p) {
    const r = b.radius * SCALE;
    const colCss = p[b.colorKey] || p.ball;
    const col = cssToThreeColor(colCss);

    let mesh;
    if (b.kind === 'puck') {
      const grp = new THREE.Group();
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, 0.12, 24),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.2 })
      );
      rim.castShadow = true;
      grp.add(rim);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.14, 24),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.25,
          roughness: 0.25,
        })
      );
      grp.add(cap);
      mesh = grp;
    } else {
      const geo = new THREE.SphereGeometry(r, 24, 18);
      let mat;
      if (b.number !== null && b.number !== undefined) {
        const tex = makeNumberTexture(b.number, colCss, '#0f172a');
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.18,
          metalness: 0.12,
          emissive: b.kind === 'prism' ? col : new THREE.Color(0x000000),
          emissiveIntensity: b.kind === 'prism' ? 0.35 : 0,
        });
      } else {
        mat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: b.kind === 'cue' ? new THREE.Color(0x1e293b) : col,
          emissiveIntensity: b.kind === 'cue' ? 0.15 : 0.32,
          roughness: 0.15,
          metalness: b.kind === 'multiball' ? 0.75 : 0.15,
        });
      }
      mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }

    const pos = worldTo3D(b.x, b.y, b.kind === 'puck' ? 0.06 : r);
    mesh.position.copy(pos);
    this.tableGroup.add(mesh);
    this._ballMeshes.set(b.id, { mesh, prevX: b.x, prevY: b.y });
  }

  resize(width, height, dpr = window.devicePixelRatio || 1) {
    const w = Math.max(300, Math.floor(width));
    const h = Math.max(200, Math.floor(height));
    this.viewW = w;
    this.viewH = h;
    this.dpr = Math.min(2, dpr);

    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    if (this.overlayCanvas) {
      this.overlayCanvas.width = Math.floor(w * this.dpr);
      this.overlayCanvas.height = Math.floor(h * this.dpr);
      this.overlayCanvas.style.width = `${w}px`;
      this.overlayCanvas.style.height = `${h}px`;
    }
  }

  /**
   * Raycast client pointer coordinates directly onto the 3D tabletop plane (Y = 0)
   * and convert back to canonical 1000 x 640 world coordinates.
   */
  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this._ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._ndc, this.camera);
    const hit = this._raycaster.ray.intersectPlane(this._tablePlane, this._hitPoint);
    if (!hit) return { x: HALF_W, y: HALF_H };
    return {
      x: this._hitPoint.x / SCALE + HALF_W,
      y: this._hitPoint.z / SCALE + HALF_H,
    };
  }

  /**
   * Project canonical world (x, y) to 2D overlay pixel coordinates for floating callouts.
   */
  _worldToScreen(wx, wy, heightY = 0.25) {
    const v = worldTo3D(wx, wy, heightY);
    v.project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.viewW,
      y: (-v.y * 0.5 + 0.5) * this.viewH,
    };
  }

  _updateCamera(dt, state, aim) {
    const cue = state.world.cueBall;
    const cue3 = worldTo3D(cue.x, cue.y, 0.13);

    if (this.cameraMode === 'overhead') {
      this._targetCamPos.set(0, 10.6, 0.95);
      this._targetCamLook.set(0, 0, 0);
    } else if (this.cameraMode === 'follow' && cue.active) {
      let backX = -1;
      let backZ = 0;
      if (state.phase === 'aim' && aim && aim.active && Math.hypot(aim.vx, aim.vy) > 15) {
        const s = Math.hypot(aim.vx, aim.vy);
        backX = -aim.vx / s;
        backZ = -aim.vy / s;
      } else if (state.world.cup) {
        const dx = state.world.cup.x - cue.x;
        const dy = state.world.cup.y - cue.y;
        const d = Math.hypot(dx, dy) || 1;
        backX = -dx / d;
        backZ = -dy / d;
      }
      this._targetCamPos.set(cue3.x + backX * 3.1, 2.55, cue3.z + backZ * 3.1);
      this._targetCamLook.set(cue3.x - backX * 1.4, 0.05, cue3.z - backZ * 1.4);
    } else {
      // Default 'table' 3D angled arcade view
      this._targetCamPos.set(0, 7.6, 5.35);
      this._targetCamLook.set(0, -0.15, 0.2);
    }

    const lerpT = 1 - Math.exp(-5.5 * dt);
    this._camPos.lerp(this._targetCamPos, lerpT);
    this._camLook.lerp(this._targetCamLook, lerpT);

    // Subtle reduced-motion-safe screen shake
    const shakeAmt = this.effects.shake * 0.015;
    const sx = shakeAmt > 0 ? Math.sin(this.time * 62) * shakeAmt : 0;
    const sy = shakeAmt > 0 ? Math.cos(this.time * 51) * shakeAmt : 0;

    this.camera.position.set(this._camPos.x + sx, this._camPos.y + sy, this._camPos.z);
    this.camera.lookAt(this._camLook);
  }

  _updateAim3D(state, aim, p, forceAimGuide) {
    const cue = state.world.cueBall;
    if (state.phase !== 'aim' || !aim || !aim.active || !cue || !cue.active) {
      this.aimGroup.visible = false;
      return;
    }

    const spd = Math.hypot(aim.vx, aim.vy);
    if (spd < 15) {
      this.aimGroup.visible = false;
      return;
    }

    this.aimGroup.visible = true;
    const ux = aim.vx / spd;
    const uy = aim.vy / spd;
    const powerNorm = Math.min(1, spd / MAX_SHOT_SPEED);
    const cue3 = worldTo3D(cue.x, cue.y, 0.14);

    // Position 3D Cue Stick behind the ball
    const pullback = 0.24 + powerNorm * 0.72;
    const stickCenterDist = pullback + 0.84;
    this.cueStickMesh.position.set(
      cue3.x - ux * stickCenterDist,
      0.18 + pullback * 0.06,
      cue3.z - uy * stickCenterDist
    );
    const yaw = Math.atan2(ux, uy);
    this.cueStickMesh.rotation.set(-0.08, yaw, 0, 'YXZ');

    this.cueTipMesh.position.set(cue3.x - ux * pullback, 0.14, cue3.z - uy * pullback);
    this.cueTipMesh.rotation.set(-0.08, yaw, 0, 'YXZ');

    this.cueStickMat.color.copy(cssToThreeColor(p.brand, this._tmpColor));
    this.powerRingMat.color.copy(
      cssToThreeColor(powerNorm > 0.8 ? p.warning : p.brand, this._tmpColor)
    );
    this.powerRingMesh.position.set(cue3.x, 0.025, cue3.z);
    this.powerRingMesh.scale.setScalar(0.85 + powerNorm * 0.65);

    // 3D Trajectory Line & Ghost Ball
    const diff = state.difficulty;
    const maxBounces = forceAimGuide ? 2 : diff.aimBounces;
    const maxLength = forceAimGuide ? 620 : diff.aimLength;

    if (maxLength > 20) {
      const pred = predictTrajectory(cue, aim.vx, aim.vy, state.aimSpinX, state.world, {
        maxBounces,
        maxLength: maxLength * (0.4 + 0.6 * aim.power),
      });
      const pts3 = pred.points.map((pt) => worldTo3D(pt.x, pt.y, 0.06));
      this.trajLine.geometry.dispose();
      this.trajLine.geometry = new THREE.BufferGeometry().setFromPoints(pts3);
      this.trajLine.visible = pts3.length >= 2;
      this.trajMat.color.copy(cssToThreeColor(p.accent, this._tmpColor));

      if (pred.ghostHit) {
        this.ghostMesh.visible = true;
        this.ghostMesh.position.copy(worldTo3D(pred.ghostHit.x, pred.ghostHit.y, 0.13));
      } else {
        this.ghostMesh.visible = false;
      }
    } else {
      this.trajLine.visible = false;
      this.ghostMesh.visible = false;
    }
  }

  _drawOverlayEffects(p) {
    if (!this.overlayCtx) return;
    const ctx = this.overlayCtx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    // Expanding shockwave rings projected to 3D screen space
    for (let i = 0; i < this.effects.rings.length; i++) {
      const r = this.effects.rings[i];
      const t = r.age / r.duration;
      const sc = this._worldToScreen(r.x, r.y, 0.12);
      const rad = (12 + (r.maxRadius - 12) * (1 - (1 - t) * (1 - t))) * 0.72;
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.8);
      ctx.strokeStyle = p[r.colorKey] || p.accent;
      ctx.lineWidth = Math.max(1.5, 4 * (1 - t));
      ctx.beginPath();
      ctx.ellipse(
        sc.x,
        sc.y,
        rad,
        rad * (this.cameraMode === 'overhead' ? 0.92 : 0.65),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    // Spark particles projected to screen space
    for (let i = 0; i < this.effects.particles.length; i++) {
      const pt = this.effects.particles[i];
      const t = pt.age / pt.duration;
      const sc = this._worldToScreen(pt.x, pt.y, 0.18 + t * 0.55);
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.fillStyle = p[pt.colorKey] || p.accent;
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, pt.size * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp floating score/style callouts
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < this.effects.callouts.length; i++) {
      const c = this.effects.callouts[i];
      const t = c.age / c.duration;
      const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
      const sc = this._worldToScreen(c.x, c.y, 0.45 + t * 0.4);
      ctx.globalAlpha = alpha;
      const size = Math.round(15 * c.scale);
      ctx.font = `800 ${size}px ui-sans-serif, system-ui, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = p.canvas;
      ctx.strokeText(c.text, sc.x, sc.y);
      ctx.fillStyle = p[c.colorKey] || p.text;
      ctx.fillText(c.text, sc.x, sc.y);
    }
    ctx.restore();
  }

  render(dt, state, aim, paletteCss, options = {}) {
    this.time += dt;
    const world = state.world;

    // Live OKLab palette tinting on scene background, felt, cabinet, and rim light
    this.scene.background = cssToThreeColor(paletteCss.canvas, this._tmpColor).clone();
    this.feltMat.color.copy(cssToThreeColor(paletteCss.surface1, this._tmpColor));
    this.cabinetMat.color.copy(cssToThreeColor(paletteCss.surface2, this._tmpColor));
    this.gridMat.color.copy(cssToThreeColor(paletteCss.border, this._tmpColor));
    this.rimLight.color.copy(cssToThreeColor(paletteCss.accent, this._tmpColor));

    this._syncTableGeometry(world, paletteCss);

    // Update animated Golf flag & cup beacon
    if (this._flagMesh) {
      this._flagMesh.rotation.y = Math.sin(this.time * 3.8) * 0.25;
    }
    if (this._cupBeacon) {
      const pulse = 1 + 0.16 * Math.sin(this.time * 4.2);
      this._cupBeacon.scale.setScalar(pulse);
    }

    // Update Pop Bumpers flash/scale
    for (const b of world.bumpers) {
      const entry = this._bumperMeshes.get(b.id);
      if (!entry) continue;
      const s = 1 + b.flash * 0.22;
      entry.group.scale.set(s, 1 + b.flash * 0.18, s);
      entry.capMat.emissiveIntensity = 0.55 + b.flash * 1.4;
    }

    // Update Flippers rotation
    for (const fl of world.flippers) {
      const entry = this._flipperMeshes.get(fl.id);
      if (!entry) continue;
      entry.pivot.rotation.y = -fl.angle;
      entry.armMat.emissiveIntensity = fl.active ? 0.95 : 0.3;
    }

    // Update Drop Targets height
    for (const dtgt of world.dropTargets) {
      const mesh = this._dropTargetMeshes.get(dtgt.id);
      if (!mesh) continue;
      const targetY = dtgt.dropped ? -0.09 : 0.13;
      mesh.position.y += (targetY - mesh.position.y) * Math.min(1, dt * 16);
    }

    // Update Speed Spinners
    for (const sp of world.spinners) {
      const entry = this._spinnerMeshes.get(sp.id);
      if (!entry) continue;
      entry.plate.rotation.x = sp.angle;
    }

    // Update 3D Bowling Pins (standing upright vs tipping 90 deg & tumbling!)
    for (const pin of world.pins) {
      const grp = this._pinMeshes.get(pin.id);
      if (!grp) continue;
      if (pin.state === 'down') {
        grp.visible = false;
        continue;
      }
      grp.visible = true;
      const pos = worldTo3D(pin.x, pin.y, pin.state === 'tumbling' ? 0.08 : 0);
      grp.position.copy(pos);
      if (pin.state === 'tumbling') {
        grp.rotation.set(Math.PI * 0.5, pin.angle, 0);
      } else {
        grp.rotation.set(0, 0, 0);
      }
    }

    // Update 3D Balls & Rolling Quaternions
    for (const b of world.balls) {
      const entry = this._ballMeshes.get(b.id);
      if (!entry) continue;
      entry.mesh.visible = b.active;
      if (!b.active) continue;

      const r = b.radius * SCALE;
      const pos = worldTo3D(b.x, b.y, b.kind === 'puck' ? 0.06 : r);
      entry.mesh.position.copy(pos);

      // True physical rolling rotation for spheres
      if (b.kind !== 'puck') {
        const dx = (b.x - entry.prevX) * SCALE;
        const dz = (b.y - entry.prevY) * SCALE;
        const dist = Math.hypot(dx, dz);
        if (dist > 1e-5) {
          this._rollAxis.set(dz / dist, 0, -dx / dist).normalize();
          this._rollQuat.setFromAxisAngle(this._rollAxis, dist / r);
          entry.mesh.quaternion.premultiply(this._rollQuat);
        }
      }
      entry.prevX = b.x;
      entry.prevY = b.y;
    }

    this._updateAim3D(state, aim, paletteCss, options.forceAimGuide);
    this._updateCamera(dt, state, aim);

    this.renderer.render(this.scene, this.camera);
    this._drawOverlayEffects(paletteCss);
  }
}
