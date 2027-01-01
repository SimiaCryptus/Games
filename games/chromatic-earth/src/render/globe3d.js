import * as THREE from '../../../../lib/three/three.module.js';

const CELL_TEX_W = 256;

const HEX_PLANET_VERT = /* glsl */ `
  precision highp float;
  attribute vec3 aCellMeta; // x = cellId, y = rimDist (0..1), z = isSkirtBase (0 or 1)
  uniform sampler2D uCellAux;
  uniform float uTexW;
  uniform float uTexH;
  uniform float uDisplace;

  varying float vCellId;
  varying float vRim;
  varying float vIsSkirt;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  varying vec3 vObjPos;

  vec2 cellUv(float id) {
    float x = mod(id, uTexW) + 0.5;
    float y = floor(id / uTexW) + 0.5;
    return vec2(x / uTexW, y / uTexH);
  }

  void main() {
    vCellId = aCellMeta.x;
    vRim = aCellMeta.y;
    vIsSkirt = aCellMeta.z;
    vObjPos = position;

    vec4 aux = texture2D(uCellAux, cellUv(aCellMeta.x));
    float landLift = max(0.0, aux.r - 0.495) * uDisplace;
    // Slight dome bevel at hex center so elevated tiles feel tactile and sculpted
    float bevel = (1.0 - aCellMeta.y * 0.14);
    float h = (aCellMeta.z > 0.5) ? 0.0 : (landLift * bevel);

    vec3 displaced = position * (1.0 + h);
    vec4 wp = modelMatrix * vec4(displaced, 1.0);
    vPosW = wp.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const HEX_PLANET_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uCellColor;
  uniform sampler2D uCellAux;
  uniform float uTexW;
  uniform float uTexH;
  uniform vec3 uSunDir;
  uniform float uDayNight;
  uniform float uTime;
  uniform vec3 uAtmoTint;
  uniform float uHoverCellId;

  varying float vCellId;
  varying float vRim;
  varying float vIsSkirt;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  varying vec3 vObjPos;

  vec2 cellUv(float id) {
    float x = mod(id, uTexW) + 0.5;
    float y = floor(id / uTexW) + 0.5;
    return vec2(x / uTexW, y / uTexH);
  }

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vPosW);
    vec3 L = normalize(uSunDir);

    float cid = floor(vCellId + 0.5);
    vec2 cuv = cellUv(cid);
    vec3 baseCol = texture2D(uCellColor, cuv).rgb;
    vec4 aux = texture2D(uCellAux, cuv);
    float elev = aux.r;
    float cityGlow = aux.g;
    float flash = aux.a;

    float isOcean = 1.0 - smoothstep(0.485, 0.508, elev);

    // Subtle procedural wave normal perturbation on oceans & micro-grain on continents
    float wave = sin(vObjPos.x * 46.0 + uTime * 1.6) * cos(vObjPos.y * 46.0 - uTime * 1.2) * sin(vObjPos.z * 46.0);
    vec3 N_perturbed = normalize(N + vec3(wave, -wave * 0.7, wave * 0.5) * (isOcean * 0.032 + 0.008));

    float ndl = dot(N_perturbed, L);
    float lit = mix(1.0, smoothstep(-0.18, 0.30, ndl), uDayNight);
    // Warm twilight band along the solar terminator
    float twilight = smoothstep(-0.22, 0.04, ndl) * (1.0 - smoothstep(0.04, 0.30, ndl)) * uDayNight;
    vec3 twilightTint = vec3(1.0, 0.48, 0.24) * twilight * 0.14;
    float ambient = mix(0.94, 0.15, uDayNight);

    // Tactile hex tile bevel & cliff skirt shading
    float rimEdge = smoothstep(0.84, 1.0, vRim);
    float rimBevel = smoothstep(0.70, 0.86, vRim) * (1.0 - rimEdge);
    float hexShade = 1.0 - rimEdge * (isOcean > 0.5 ? 0.055 : 0.13) + rimBevel * (1.0 - isOcean) * 0.05;
    if (vIsSkirt > 0.02) {
      hexShade *= 0.68;
    }

    // Dual-lobe ocean specular highlight (tight sun glint + broad sky sheen)
    vec3 H = normalize(L + V);
    float ndh = max(dot(N_perturbed, H), 0.0);
    float spec = (pow(ndh, 52.0) * 0.52 + pow(ndh, 12.0) * 0.14) * isOcean * lit;

    // Night-side golden city lights & volcanic embers
    float nightMask = mix(0.20, smoothstep(0.20, -0.22, ndl), uDayNight);
    float twinkle = 0.86 + 0.14 * sin(uTime * 3.2 + cid * 0.73);
    vec3 cityCol = vec3(1.0, 0.76, 0.32) * cityGlow * (0.32 + 1.55 * nightMask) * twinkle * (1.0 - rimEdge * 0.5);

    // Warfare / nuclear detonation flash
    vec3 warCol = vec3(1.0, 0.30, 0.14) * flash * (0.62 + 0.38 * sin(uTime * 9.5));

    // Atmospheric Rayleigh Fresnel rim
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    vec3 rim = uAtmoTint * fresnel * (0.30 + 0.48 * lit);

    vec3 col = baseCol * hexShade * (ambient + (1.0 - ambient) * lit)
             + twilightTint
             + vec3(spec) * vec3(0.92, 0.97, 1.0)
             + cityCol
             + warCol
             + rim;

    // Interactive hovered hex highlight ring
    if (uHoverCellId >= 0.0 && abs(cid - uHoverCellId) < 0.5 && vIsSkirt < 0.05) {
      float hoverRing = smoothstep(0.62, 0.94, vRim);
      col = mix(col + vec3(0.08, 0.14, 0.18), vec3(0.42, 0.92, 1.0), hoverRing * 0.82);
    }

    // Subtle filmic shoulder so highlights stay crisp without harsh clipping
    col = col / (1.0 + col * 0.12) * 1.10;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const CLOUD_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vPosW = wp.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CLOUD_FRAG = /* glsl */ `
  uniform sampler2D uMapAux;
  uniform vec3 uSunDir;
  uniform float uDayNight;
  uniform float uCloudShift;
  uniform float uAerosols;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;

  void main() {
    vec2 uv1 = vec2(fract(vUv.x + uCloudShift), vUv.y);
    vec2 uv2 = vec2(fract(vUv.x * 2.0 - uCloudShift * 0.6), fract(vUv.y * 2.0));
    float c1 = texture2D(uMapAux, uv1).b;
    float c2 = texture2D(uMapAux, uv2).b;
    float c = c1 * 0.75 + c2 * 0.25;

    float alpha = smoothstep(0.30, 0.88, c) * (0.36 + uAerosols * 0.44);
    if (alpha < 0.015) discard;

    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vPosW);
    float limbFade = smoothstep(0.05, 0.35, max(dot(N, V), 0.0));
    alpha *= limbFade;

    float ndl = dot(N, normalize(uSunDir));
    float lit = mix(1.0, smoothstep(-0.22, 0.35, ndl), uDayNight);
    vec3 cleanCloud = vec3(0.96, 0.98, 1.0);
    vec3 sootCloud = vec3(0.54, 0.44, 0.36);
    vec3 col = mix(cleanCloud, sootCloud, clamp(uAerosols * 1.4, 0.0, 1.0)) * (0.18 + 0.82 * lit);
    gl_FragColor = vec4(col, alpha);
  }
`;

const HALO_VERT = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vPosW = wp.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const HALO_FRAG = /* glsl */ `
  uniform vec3 uAtmoTint;
  uniform vec3 uSunDir;
  uniform float uDayNight;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vPosW);
    float sunFacing = mix(1.0, smoothstep(-0.45, 0.55, dot(-N, normalize(uSunDir))), uDayNight * 0.65);
    float intensity = pow(clamp(0.64 - dot(N, V), 0.0, 1.0), 3.0) * sunFacing;
    gl_FragColor = vec4(uAtmoTint, intensity * 0.78);
  }
`;

export class Globe3DRenderer {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onPickCell = callbacks.onPickCell || (() => {});
    this.onHoverCell = callbacks.onHoverCell || (() => {});

    this.cellCount = 0;
    this.texH = 1;
    this.mapW = 512;
    this.mapH = 256;
    this.meshMeta = null;

    this.dayNight = true;
    this.autoSpin = true;
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;

    this.yaw = 0.45;
    this.pitch = 0.24;
    this.distance = 2.75;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.targetDistance = this.distance;
    this.sunAngle = 0.65;

    this.isDragging = false;
    this.isPainting = false;
    this.dragMoved = false;
    this.lastPtr = { x: 0, y: 0 };
    this.activeTool = 'inspect';

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.domElement.className = 'stage-canvas stage-canvas-3d';
    this.container.appendChild(this.renderer.domElement);

    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();

    this.cellColorTex = this._makeCellTex(CELL_TEX_W, 64);
    this.cellAuxTex = this._makeCellTex(CELL_TEX_W, 64);
    this.mapAuxTex = this._makeMapTex(this.mapW, this.mapH);

    this.planetMat = new THREE.ShaderMaterial({
      vertexShader: HEX_PLANET_VERT,
      fragmentShader: HEX_PLANET_FRAG,
      uniforms: {
        uCellColor: { value: this.cellColorTex },
        uCellAux: { value: this.cellAuxTex },
        uTexW: { value: CELL_TEX_W },
        uTexH: { value: 64 },
        uDisplace: { value: 0.068 },
        uSunDir: { value: new THREE.Vector3(1, 0.25, 0.6).normalize() },
        uDayNight: { value: 1.0 },
        uTime: { value: 0.0 },
        uAtmoTint: { value: new THREE.Vector3(0.30, 0.66, 1.0) },
        uHoverCellId: { value: -1.0 },
      },
    });
    this.planetMesh = null;

    // Cloud/aerosol shell
    const cloudGeo = new THREE.SphereGeometry(1.045, 64, 32);
    this.cloudMat = new THREE.ShaderMaterial({
      vertexShader: CLOUD_VERT,
      fragmentShader: CLOUD_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMapAux: { value: this.mapAuxTex },
        uSunDir: { value: this.planetMat.uniforms.uSunDir.value },
        uDayNight: { value: 1.0 },
        uCloudShift: { value: 0.0 },
        uAerosols: { value: 0.02 },
      },
    });
    this.cloudMesh = new THREE.Mesh(cloudGeo, this.cloudMat);
    this.scene.add(this.cloudMesh);

    // Atmospheric scattering halo
    const haloGeo = new THREE.SphereGeometry(1.105, 56, 36);
    this.haloMat = new THREE.ShaderMaterial({
      vertexShader: HALO_VERT,
      fragmentShader: HALO_FRAG,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uAtmoTint: { value: new THREE.Vector3(0.30, 0.66, 1.0) },
        uSunDir: { value: this.planetMat.uniforms.uSunDir.value },
        uDayNight: { value: 1.0 },
      },
    });
    this.haloMesh = new THREE.Mesh(haloGeo, this.haloMat);
    this.scene.add(this.haloMesh);

    this._buildStars();
    this._bindEvents();
    this.resize();
  }

  _makeCellTex(w, h) {
    const data = new Uint8Array(w * h * 4);
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.flipY = false;
    tex.needsUpdate = true;
    return tex;
  }

  _makeMapTex(w, h) {
    const data = new Uint8Array(w * h * 4);
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.flipY = true;
    tex.needsUpdate = true;
    return tex;
  }

  _buildStars() {
    const count = 1400;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      [0.82, 0.90, 1.0],
      [1.0, 0.96, 0.90],
      [0.70, 0.84, 1.0],
      [1.0, 0.86, 0.72],
    ];
    for (let i = 0; i < count; i++) {
      const r = 18 + Math.random() * 28;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const c = palette[i % palette.length];
      const bright = 0.55 + Math.random() * 0.45;
      col[i * 3] = c[0] * bright;
      col[i * 3 + 1] = c[1] * bright;
      col[i * 3 + 2] = c[2] * bright;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: 0.09,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
    });
    this.stars = new THREE.Points(g, m);
    this.scene.add(this.stars);
  }

  setGoldbergMesh(mesh) {
    if (!mesh) return;
    if (this.planetMesh) {
      this.scene.remove(this.planetMesh);
      this.planetMesh.geometry.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(mesh.meshPos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(mesh.meshNorm, 3));
    geo.setAttribute('aCellMeta', new THREE.BufferAttribute(mesh.meshMeta, 3));
    if (mesh.meshIdx && mesh.meshIdx.length > 0) {
      geo.setIndex(new THREE.BufferAttribute(mesh.meshIdx, 1));
      this.meshIdx = mesh.meshIdx;
    } else {
      this.meshIdx = null;
    }
    geo.computeBoundingSphere();
    this.meshMeta = mesh.meshMeta;
    this.planetMesh = new THREE.Mesh(geo, this.planetMat);
    this.scene.add(this.planetMesh);
  }

  setTool(tool) {
    this.activeTool = tool;
  }

  setDayNight(enabled) {
    this.dayNight = Boolean(enabled);
    const v = this.dayNight ? 1.0 : 0.0;
    this.planetMat.uniforms.uDayNight.value = v;
    this.cloudMat.uniforms.uDayNight.value = v;
    this.haloMat.uniforms.uDayNight.value = v;
  }

  resetCamera() {
    this.targetPitch = 0.24;
    this.targetDistance = 2.75;
    this.autoSpin = true;
  }

  zoomBy(delta) {
    this.targetDistance = Math.max(1.5, Math.min(5.0, this.targetDistance + delta));
  }

  updateFrame(frame) {
    if (!frame) return;
    if (frame.mesh) {
      this.setGoldbergMesh(frame.mesh);
    }

    const n = frame.cellCount;
    const neededH = Math.max(1, Math.ceil(n / CELL_TEX_W));
    if (neededH !== this.texH || n !== this.cellCount) {
      this.cellCount = n;
      this.texH = neededH;
      this.cellColorTex.dispose();
      this.cellAuxTex.dispose();
      this.cellColorTex = this._makeCellTex(CELL_TEX_W, neededH);
      this.cellAuxTex = this._makeCellTex(CELL_TEX_W, neededH);
      this.planetMat.uniforms.uCellColor.value = this.cellColorTex;
      this.planetMat.uniforms.uCellAux.value = this.cellAuxTex;
      this.planetMat.uniforms.uTexH.value = neededH;
    }

    this.cellColorTex.image.data.set(frame.cellRgba);
    this.cellColorTex.needsUpdate = true;
    this.cellAuxTex.image.data.set(frame.cellAux);
    this.cellAuxTex.needsUpdate = true;

    if (frame.mapAux) {
      if (frame.mapWidth !== this.mapW || frame.mapHeight !== this.mapH) {
        this.mapW = frame.mapWidth;
        this.mapH = frame.mapHeight;
        this.mapAuxTex.dispose();
        this.mapAuxTex = this._makeMapTex(this.mapW, this.mapH);
        this.cloudMat.uniforms.uMapAux.value = this.mapAuxTex;
      }
      this.mapAuxTex.image.data.set(frame.mapAux);
      this.mapAuxTex.needsUpdate = true;
    }

    const telemetry = frame.telemetry;
    if (telemetry) {
      const aero = Number(telemetry.aerosols || 0);
      const co2 = Number(telemetry.co2 || 0.3);
      const o2 = Number(telemetry.o2 || 0.1);
      this.cloudMat.uniforms.uAerosols.value = aero;

      let r = 0.24 + Math.min(0.55, aero * 0.8 + Math.max(0, co2 - 0.6) * 0.25);
      let g = 0.56 + Math.min(0.22, o2 * 0.8) - Math.min(0.22, aero * 0.35);
      let b = 0.98 - Math.min(0.65, aero * 0.85 + Math.max(0, co2 - 0.7) * 0.2);
      if (telemetry.scenario === 'red-frontier' && o2 < 0.05) {
        r = 0.88;
        g = 0.44;
        b = 0.28;
      }
      this.planetMat.uniforms.uAtmoTint.value.set(r, g, b);
      this.haloMat.uniforms.uAtmoTint.value.set(r, g, b);
    }
  }

  _pickFromEvent(ev) {
    if (!this.planetMesh || !this.meshMeta) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.planetMesh, false);
    if (!hits.length || hits[0].faceIndex == null) return null;
    const triSlot = hits[0].faceIndex * 3;
    const vertIdx = this.meshIdx ? this.meshIdx[triSlot] : triSlot;
    const cellId = Math.round(this.meshMeta[vertIdx * 3]);
    return { cellId };
  }

  _bindEvents() {
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', (ev) => {
      el.setPointerCapture(ev.pointerId);
      this.lastPtr = { x: ev.clientX, y: ev.clientY };
      this.dragMoved = false;
      const shouldPaint = this.activeTool !== 'inspect' && ev.button === 0 && !ev.shiftKey;
      if (shouldPaint) {
        this.isPainting = true;
        const pick = this._pickFromEvent(ev);
        if (pick) this.onPickCell(pick, true);
      } else {
        this.isDragging = true;
        this.autoSpin = false;
      }
    });

    el.addEventListener('pointermove', (ev) => {
      if (this.isPainting) {
        const pick = this._pickFromEvent(ev);
        if (pick) {
          this.planetMat.uniforms.uHoverCellId.value = pick.cellId;
          this.onPickCell(pick, true);
        }
        return;
      }
      if (this.isDragging) {
        const dx = ev.clientX - this.lastPtr.x;
        const dy = ev.clientY - this.lastPtr.y;
        if (Math.abs(dx) + Math.abs(dy) > 2) this.dragMoved = true;
        this.targetYaw -= dx * 0.0065;
        this.targetPitch = Math.max(-1.45, Math.min(1.45, this.targetPitch + dy * 0.0065));
        this.lastPtr = { x: ev.clientX, y: ev.clientY };
        return;
      }
      const pick = this._pickFromEvent(ev);
      if (pick) {
        this.planetMat.uniforms.uHoverCellId.value = pick.cellId;
        this.onHoverCell(pick);
      } else {
        this.planetMat.uniforms.uHoverCellId.value = -1.0;
      }
    });

    const endPtr = (ev) => {
      if (!this.dragMoved && !this.isPainting && this.activeTool === 'inspect') {
        const pick = this._pickFromEvent(ev);
        if (pick) this.onPickCell(pick, false);
      }
      this.isDragging = false;
      this.isPainting = false;
    };
    el.addEventListener('pointerup', endPtr);
    el.addEventListener('pointercancel', endPtr);
    el.addEventListener('pointerleave', () => {
      this.planetMat.uniforms.uHoverCellId.value = -1.0;
    });

    el.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        this.targetDistance = Math.max(1.5, Math.min(5.0, this.targetDistance + ev.deltaY * 0.0018));
      },
      { passive: false },
    );
  }

  setVisible(visible) {
    this.renderer.domElement.style.display = visible ? 'block' : 'none';
    if (visible) this.resize();
  }

  resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  render(dtSec, timeSec) {
    if (this.renderer.domElement.style.display === 'none') return;
    if (this.autoSpin && !this.reducedMotion) {
      this.targetYaw += dtSec * 0.065;
    }
    this.yaw += (this.targetYaw - this.yaw) * 0.14;
    this.pitch += (this.targetPitch - this.pitch) * 0.14;
    this.distance += (this.targetDistance - this.distance) * 0.14;

    const cp = Math.cos(this.pitch);
    this.camera.position.set(
      this.distance * cp * Math.sin(this.yaw),
      this.distance * Math.sin(this.pitch),
      this.distance * cp * Math.cos(this.yaw),
    );
    this.camera.lookAt(0, 0, 0);

    if (!this.reducedMotion) {
      this.sunAngle += dtSec * 0.05;
      this.cloudMat.uniforms.uCloudShift.value = (timeSec * 0.005) % 1.0;
    }
    this.planetMat.uniforms.uSunDir.value
      .set(Math.cos(this.sunAngle), 0.24, Math.sin(this.sunAngle))
      .normalize();
    this.planetMat.uniforms.uTime.value = timeSec;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this.planetMesh) this.planetMesh.geometry.dispose();
    this.cellColorTex.dispose();
    this.cellAuxTex.dispose();
    this.mapAuxTex.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
