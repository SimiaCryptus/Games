// pentMeshBuilder.js
// Builds richly textured procedural Three.js geometry for a pentagon mini-arena:
// - Flagstone-textured beveled floor slab + high-res engraved depth medallion
// - Ashlar masonry walls + stone archway lintels framing all 5 open portals
// - Fluted corner obelisks with luminous rune collars & plinths
// - Textured interior obstacles (ruins, stepped columns, shrine obelisks)
// - Home sanctuary golden hearth, warm point light, & 5 glowing braziers
// - Origin Shrine altar, Ghost-of-Home wireframe + sigil, and one-time relic chest

import * as THREE from 'three';
import { ARCHWAY_HALF_WIDTH } from '../config.js';
import { LOCAL_VERTS, LOCAL_EDGES } from '../math/pentCoord.js';
import { mathToXZ } from '../world/pentGenerator.js';
import { getActivePalette } from '../settings.js';
import { getBiomeStyle } from '../world/biomes.js';
import {
  getFloorMaterial,
  getWallMaterial,
  getPillarMaterial,
  getMedallionTexture,
} from './textures.js';

export function buildPentMesh(
  layout,
  pentState,
  heroLevel,
  isPreview = false,
  settings = {}
) {
  const group = new THREE.Group();
  const themeId = settings.visualTheme || 'astral';
  const previewOpacity = settings.neighborOpacity ?? 0.68;
  const pal = getActivePalette(themeId, layout.coord.sigma);
  const opacity = isPreview ? previewOpacity : 1.0;

  // 1. Textured beveled flagstone floor slab
  const shape = new THREE.Shape();
  layout.localVertsXZ.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  const floorGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.75,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.16,
    bevelSegments: 2,
  });
  floorGeo.rotateX(-Math.PI / 2);
  floorGeo.translate(0, -0.75, 0);

  const biomeId = layout.biome || 'city';
  const bp = layout.biomeParams || {
    elevation: 0.5,
    density: 0.5,
    hueShift: 0,
    hueBucket: 0,
    weathering: 0.3,
    canopyHeight: 1.0,
    driftAngle: 0,
    iceClarity: 0.65,
    bannerColor: 0xb45309,
    flowerColor: 0xfacc15,
  };
  const bStyle = getBiomeStyle(biomeId, layout.coord.sigma);
  const floorKind = layout.isCity ? 'home' : layout.isShrine ? 'shrine' : 'normal';
  const floorMat = getFloorMaterial(
    pal,
    floorKind,
    themeId,
    layout.coord.sigma,
    isPreview,
    previewOpacity,
    biomeId,
    bp.hueBucket
  );
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.receiveShadow = !isPreview;
  group.add(floorMesh);

  // 2. High-res central engraved medallion
  const medTex = getMedallionTexture(
    layout.depth,
    layout.isHome,
    layout.isShrine,
    layout.coord.sigma,
    heroLevel,
    layout.isCity
  );
  const medGeo = new THREE.PlaneGeometry(8.6, 8.6);
  medGeo.rotateX(-Math.PI / 2);
  const medMat = new THREE.MeshBasicMaterial({
    map: medTex,
    transparent: true,
    opacity: isPreview ? previewOpacity * 0.72 : 0.94,
    depthWrite: false,
  });
  const medMesh = new THREE.Mesh(medGeo, medMat);
  medMesh.position.y = 0.03;
  group.add(medMesh);

  // Shared textured masonry/pillar/trim materials
  const pillarMat = getPillarMaterial(
    pal,
    themeId,
    layout.coord.sigma,
    isPreview,
    previewOpacity,
    biomeId,
    bp.hueBucket
  );
  const wallMat = getWallMaterial(
    pal,
    themeId,
    layout.coord.sigma,
    isPreview,
    previewOpacity,
    biomeId,
    bp.hueBucket
  );
  const trimMat = new THREE.MeshStandardMaterial({
    color: layout.isCity || layout.isShrine ? 0xfbbf24 : biomeId === 'city' ? pal.edgeTrim : bStyle.trimHex,
    emissive: layout.isCity
      ? 0xb45309
      : layout.isShrine
        ? 0x7e22ce
        : biomeId === 'city'
          ? pal.torchColor
          : bStyle.trimHex,
    emissiveIntensity: layout.coord.sigma === 1 ? 0.65 : 0.3,
    roughness: 0.35,
    metalness: 0.5,
    transparent: isPreview,
    opacity,
  });

  // 3. Corner sentinels (at all 5 vertices) — stone obelisks in City/Dungeon, natural forms elsewhere
  const borderFoliageMat =
    biomeId === 'forest'
      ? new THREE.MeshStandardMaterial({
          color: bStyle.foliageHex,
          roughness: 0.88,
          transparent: isPreview,
          opacity,
        })
      : null;
  const borderTrunkMat =
    biomeId === 'forest'
      ? new THREE.MeshStandardMaterial({
          color: bStyle.trunkHex,
          roughness: 0.92,
          transparent: isPreview,
          opacity,
        })
      : null;
  const borderRockMat =
    biomeId === 'plains'
      ? new THREE.MeshStandardMaterial({
          color: bStyle.rockHex,
          roughness: 0.92,
          transparent: isPreview,
          opacity,
        })
      : null;
  const borderSnowMat =
    biomeId === 'snow'
      ? new THREE.MeshStandardMaterial({
          color: bStyle.floorAccent,
          roughness: 0.62,
          transparent: isPreview,
          opacity,
        })
      : null;

  for (const p of layout.cornerPillars) {
    if (biomeId === 'city') {
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(p.r * 1.05, p.r * 1.12, 0.5, 6),
        wallMat
      );
      plinth.position.set(p.x, 0.25, p.z);
      plinth.receiveShadow = !isPreview;
      group.add(plinth);

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(p.r * 0.78, p.r * 0.96, p.h, 6),
        pillarMat
      );
      shaft.position.set(p.x, 0.5 + p.h * 0.5, p.z);
      shaft.castShadow = !isPreview;
      shaft.receiveShadow = !isPreview;
      group.add(shaft);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(p.r * 0.86, p.r * 0.86, 0.24, 6),
        trimMat
      );
      collar.position.set(p.x, 0.5 + p.h * 0.78, p.z);
      group.add(collar);

      const finial = new THREE.Mesh(
        new THREE.ConeGeometry(p.r * 0.76, 0.75, 6),
        pillarMat
      );
      finial.position.set(p.x, 0.5 + p.h + 0.37, p.z);
      finial.castShadow = !isPreview;
      group.add(finial);
    } else if (biomeId === 'forest') {
      // Ancient corner pine sentinel
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(p.r * 0.32, p.r * 0.52, p.h * 0.8, 7),
        borderTrunkMat
      );
      trunk.position.set(p.x, p.h * 0.4, p.z);
      trunk.castShadow = !isPreview;
      group.add(trunk);

      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(p.r * 1.15, p.h * 1.1, 7),
        borderFoliageMat
      );
      crown.position.set(p.x, p.h * 0.95, p.z);
      crown.castShadow = !isPreview;
      group.add(crown);
    } else if (biomeId === 'plains') {
      // Weathered corner standing boulder
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(p.r * 0.98, 1),
        borderRockMat
      );
      rock.scale.set(1, 0.95, 1);
      rock.position.set(p.x, p.r * 0.65, p.z);
      rock.castShadow = !isPreview;
      rock.receiveShadow = !isPreview;
      group.add(rock);
    } else {
      // Snow: sculpted snow-and-ice corner crag
      const crag = new THREE.Mesh(
        new THREE.ConeGeometry(p.r * 1.05, p.h * 0.95, 6),
        borderSnowMat
      );
      crag.position.set(p.x, p.h * 0.45, p.z);
      crag.castShadow = !isPreview;
      group.add(crag);
    }
  }

  // 4. Perimeter borders flanking each open archway
  //    Brick masonry walls & gateposts ONLY in City/Dungeon biome;
  //    organic hedges, fieldstone berms, or snowbanks in Forest / Plains / Snow.
  for (const e of layout.localEdgesXZ) {
    const dx = e.v1[0] - e.v0[0];
    const dz = e.v1[1] - e.v0[1];
    const edgeLen = Math.hypot(dx, dz);
    const segLen = Math.max(0.5, (edgeLen - ARCHWAY_HALF_WIDTH * 2) * 0.5);
    const angle = Math.atan2(dz, dx);
    const ux = dx / edgeLen;
    const uz = dz / edgeLen;

    for (const side of [-1, 1]) {
      const distFromMid = ARCHWAY_HALF_WIDTH + segLen * 0.5;
      const wx = e.mid[0] + side * ux * distFromMid;
      const wz = e.mid[1] + side * uz * distFromMid;
      const px = e.mid[0] + side * ux * (ARCHWAY_HALF_WIDTH + 0.35);
      const pz = e.mid[1] + side * uz * (ARCHWAY_HALF_WIDTH + 0.35);

      if (biomeId === 'city') {
        // Chiseled ashlar brick wall + coping cap + masonry gatepost + lantern crystal
        const wall = new THREE.Mesh(new THREE.BoxGeometry(segLen, 2.1, 1.05), wallMat);
        wall.position.set(wx, 1.05, wz);
        wall.rotation.y = -angle;
        wall.castShadow = !isPreview;
        wall.receiveShadow = !isPreview;
        group.add(wall);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.1, 0.22, 1.25), pillarMat);
        cap.position.set(wx, 2.2, wz);
        cap.rotation.y = -angle;
        group.add(cap);

        const post = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.2, 1.25), pillarMat);
        post.position.set(px, 1.6, pz);
        post.rotation.y = -angle;
        post.castShadow = !isPreview;
        group.add(post);

        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), trimMat);
        gem.position.set(px, 3.52, pz);
        group.add(gem);
      } else if (biomeId === 'forest') {
        // Dense mossy hedgerow & wooden trail-post (no brick walls)
        const hedge = new THREE.Mesh(
          new THREE.BoxGeometry(segLen, 1.45, 1.3),
          borderFoliageMat
        );
        hedge.position.set(wx, 0.72, wz);
        hedge.rotation.y = -angle;
        hedge.castShadow = !isPreview;
        hedge.receiveShadow = !isPreview;
        group.add(hedge);

        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.34, 2.0, 6),
          borderTrunkMat
        );
        post.position.set(px, 1.0, pz);
        group.add(post);
      } else if (biomeId === 'plains') {
        // Low natural boulder-and-earth ridge (no brick walls)
        const berm = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 0.9, segLen, 6),
          borderRockMat
        );
        berm.rotation.z = Math.PI / 2;
        berm.rotation.y = -angle;
        berm.scale.set(0.65, 1, 1);
        berm.position.set(wx, 0.42, wz);
        berm.receiveShadow = !isPreview;
        group.add(berm);

        const marker = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.62, 0),
          borderRockMat
        );
        marker.position.set(px, 0.55, pz);
        group.add(marker);
      } else {
        // Snow: wind-sculpted glacial snowbank ridge (no brick walls)
        const bank = new THREE.Mesh(
          new THREE.CylinderGeometry(0.7, 1.05, segLen, 6),
          borderSnowMat
        );
        bank.rotation.z = Math.PI / 2;
        bank.rotation.y = -angle;
        bank.scale.set(0.75, 1, 1);
        bank.position.set(wx, 0.55, wz);
        bank.receiveShadow = !isPreview;
        group.add(bank);

        const icePost = new THREE.Mesh(
          new THREE.ConeGeometry(0.42, 1.75, 5),
          trimMat
        );
        icePost.position.set(px, 0.88, pz);
        group.add(icePost);
      }
    }

    // Subtle threshold marker across the open archway/trail
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(ARCHWAY_HALF_WIDTH * 1.95, 0.06, 0.36),
      trimMat
    );
    strip.position.set(e.mid[0], 0.03, e.mid[1]);
    strip.rotation.y = -angle;
    group.add(strip);
  }

  // 5. Biome-specific parametric interior obstacles & decorative ground scatter
  const foliageColor = new THREE.Color(bStyle.foliageHex || 0x166534);
  if (biomeId === 'forest' && bp.hueShift > 0.15) {
    // Smoothly shift foliage toward warm golden-russet autumn groves
    foliageColor.lerp(new THREE.Color(layout.coord.sigma === 0 ? 0xb45309 : 0x854d0e), bp.hueShift * 0.65);
  }
  const foliageMat =
    biomeId === 'forest'
      ? new THREE.MeshStandardMaterial({
          color: foliageColor,
          roughness: 0.85,
          transparent: isPreview,
          opacity,
        })
      : null;
  const trunkMat =
    biomeId === 'forest'
      ? new THREE.MeshStandardMaterial({
          color: bStyle.trunkHex,
          roughness: 0.9,
          transparent: isPreview,
          opacity,
        })
      : null;
  const iceMat =
    biomeId === 'snow'
      ? new THREE.MeshStandardMaterial({
          color: bStyle.iceHex,
          emissive: bStyle.iceHex,
          emissiveIntensity: 0.12 + bp.iceClarity * 0.24,
          roughness: 0.45 - bp.iceClarity * 0.3,
          metalness: 0.2 + bp.iceClarity * 0.35,
          transparent: true,
          opacity: isPreview ? opacity * 0.78 : 0.72 + (1 - bp.iceClarity) * 0.24,
        })
      : null;
  const rockMat =
    biomeId === 'plains'
      ? new THREE.MeshStandardMaterial({
          color: bStyle.rockHex,
          roughness: 0.9,
          transparent: isPreview,
          opacity,
        })
      : null;

  for (const o of layout.obstacles) {
    if (biomeId === 'forest' && o.kind !== 'obelisk') {
      // Layered evergreen/autumn pine tree scaled by correlated canopyHeight
      const ch = o.h * bp.canopyHeight;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(o.r * 0.26, o.r * 0.38, ch * 0.65, 7),
        trunkMat
      );
      trunk.position.set(o.x, ch * 0.32, o.z);
      trunk.castShadow = !isPreview;
      group.add(trunk);

      for (let tier = 0; tier < 3; tier++) {
        const coneR = o.r * (1.28 - tier * 0.28);
        const coneH = ch * 0.52;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(coneR, coneH, 7), foliageMat);
        cone.position.set(o.x, ch * 0.55 + tier * (ch * 0.32), o.z);
        cone.castShadow = !isPreview;
        cone.receiveShadow = !isPreview;
        group.add(cone);
      }
    } else if (biomeId === 'plains' && o.kind !== 'obelisk') {
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(o.r * 1.05, 1), rockMat);
      boulder.scale.set(1.0, Math.max(0.75, o.h * 0.34), 0.92);
      boulder.position.set(o.x, o.r * 0.55, o.z);
      boulder.rotation.set(o.x * 0.2, o.z * 0.4, 0.15);
      boulder.castShadow = !isPreview;
      boulder.receiveShadow = !isPreview;
      group.add(boulder);
    } else if (biomeId === 'snow' && o.kind !== 'obelisk') {
      // Wind-aligned faceted glacial ice spire using correlated driftAngle
      const spire = new THREE.Mesh(new THREE.ConeGeometry(o.r * 0.95, o.h * 1.35, 5), iceMat);
      spire.position.set(o.x, o.h * 0.67, o.z);
      spire.rotation.y = bp.driftAngle;
      spire.rotation.z = 0.14 * Math.sin(bp.driftAngle);
      spire.castShadow = !isPreview;
      group.add(spire);

      const shard = new THREE.Mesh(new THREE.ConeGeometry(o.r * 0.5, o.h * 0.78, 5), iceMat);
      shard.position.set(
        o.x + Math.cos(bp.driftAngle) * o.r * 0.5,
        o.h * 0.39,
        o.z + Math.sin(bp.driftAngle) * o.r * 0.5
      );
      shard.rotation.y = bp.driftAngle;
      shard.rotation.z = -0.25;
      group.add(shard);
    } else {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(o.r * 1.05, o.r * 1.12, 0.36, o.kind === 'ruin' ? 4 : 6),
        wallMat
      );
      base.position.set(o.x, 0.18, o.z);
      if (o.kind === 'ruin') base.rotation.y = (o.x + o.z) * 0.3;
      base.receiveShadow = !isPreview;
      group.add(base);

      const obsGeo =
        o.kind === 'obelisk'
          ? new THREE.CylinderGeometry(o.r * 0.48, o.r * 0.92, o.h, 5)
          : o.kind === 'ruin'
            ? new THREE.BoxGeometry(o.r * 1.6, o.h, o.r * 1.6)
            : new THREE.CylinderGeometry(o.r * 0.8, o.r * 0.95, o.h, 8);
      const obs = new THREE.Mesh(obsGeo, pillarMat);
      obs.position.set(o.x, 0.36 + o.h * 0.5, o.z);
      if (o.kind === 'ruin') obs.rotation.y = (o.x + o.z) * 0.3;
      obs.castShadow = !isPreview;
      obs.receiveShadow = !isPreview;
      group.add(obs);

      if (o.kind !== 'ruin') {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(o.r * 0.85, o.r * 0.85, 0.16, o.kind === 'obelisk' ? 5 : 8),
          trimMat
        );
        band.position.set(o.x, 0.36 + o.h * 0.72, o.z);
        group.add(band);
      }
    }
  }

  // 5b. Non-colliding decorative ground scatter (full detail on active pent)
  if (!isPreview && layout.decorProps && layout.decorProps.length > 0) {
    const flowerMat =
      biomeId === 'plains'
        ? new THREE.MeshStandardMaterial({
            color: bp.flowerColor,
            emissive: bp.flowerColor,
            emissiveIntensity: layout.coord.sigma === 1 ? 0.35 : 0.08,
            roughness: 0.6,
          })
        : null;
    const grassMat =
      biomeId === 'plains'
        ? new THREE.MeshStandardMaterial({ color: bStyle.floorAccent, roughness: 0.9 })
        : null;
    const snowMoundMat =
      biomeId === 'snow'
        ? new THREE.MeshStandardMaterial({ color: bStyle.floorAccent, roughness: 0.65 })
        : null;
    const mushMat =
      biomeId === 'forest'
        ? new THREE.MeshStandardMaterial({
            color: layout.coord.sigma === 1 ? 0x34d399 : 0xea580c,
            emissive: layout.coord.sigma === 1 ? 0x10b981 : 0x000000,
            emissiveIntensity: layout.coord.sigma === 1 ? 0.5 : 0,
            roughness: 0.6,
          })
        : null;

    for (const d of layout.decorProps) {
      if (biomeId === 'forest') {
        if (d.variant === 0) {
          // Small fern / bush cluster
          const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 * d.scale, 0), foliageMat);
          bush.scale.set(1.2, 0.55, 1.2);
          bush.position.set(d.x, 0.22 * d.scale, d.z);
          bush.rotation.y = d.rot;
          group.add(bush);
        } else {
          // Glowing/autumn mushroom cap
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28 * d.scale, 0.22 * d.scale, 6), mushMat);
          cap.position.set(d.x, 0.24 * d.scale, d.z);
          group.add(cap);
        }
      } else if (biomeId === 'plains') {
        if (d.variant === 0) {
          // Wildflower tuft in correlated meadow flowerColor
          const bloom = new THREE.Mesh(new THREE.OctahedronGeometry(0.24 * d.scale, 0), flowerMat);
          bloom.position.set(d.x, 0.26 * d.scale, d.z);
          group.add(bloom);
        } else {
          // Low grass/reed clump
          const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.32 * d.scale, 0.55 * d.scale, 5), grassMat);
          tuft.position.set(d.x, 0.25 * d.scale, d.z);
          tuft.rotation.y = d.rot;
          group.add(tuft);
        }
      } else if (biomeId === 'snow') {
        if (d.variant === 0) {
          // Wind-swept snowdrift mound aligned to correlated driftAngle
          const drift = new THREE.Mesh(new THREE.SphereGeometry(0.65 * d.scale, 8, 6), snowMoundMat);
          drift.scale.set(1.6, 0.32, 0.8);
          drift.position.set(d.x, 0.1 * d.scale, d.z);
          drift.rotation.y = bp.driftAngle;
          group.add(drift);
        } else {
          // Small crystalline frost cluster
          const frost = new THREE.Mesh(new THREE.ConeGeometry(0.22 * d.scale, 0.62 * d.scale, 5), iceMat);
          frost.position.set(d.x, 0.3 * d.scale, d.z);
          frost.rotation.set(0.18, bp.driftAngle, 0.12);
          group.add(frost);
        }
      } else {
        // City: low stone planter / crate accent
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.55 * d.scale, 0.42 * d.scale, 0.55 * d.scale),
          pillarMat
        );
        box.position.set(d.x, 0.21 * d.scale, d.z);
        box.rotation.y = d.rot;
        group.add(box);
      }
    }
  }

  // 6. City Haven visuals (Origin Haven & Frontier Cities)
  if (layout.isCity) {
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 4.95, 36).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    aura.position.y = 0.05;
    group.add(aura);

    if (!isPreview) {
      const hearthLight = new THREE.PointLight(0xfbbf24, 34, 28, 1.25);
      hearthLight.position.set(0, 3.8, 0);
      group.add(hearthLight);
    }

    const brazierMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: bp.bannerColor || (layout.isHome ? 0xb45309 : 0x0f766e),
      roughness: 0.6,
    });
    for (let i = 0; i < layout.localEdgesXZ.length; i++) {
      const e = layout.localEdgesXZ[i];
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.95, 6), pillarMat);
      stand.position.set(e.mid[0] * 0.62, 0.48, e.mid[1] * 0.62);
      group.add(stand);

      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), brazierMat);
      flame.position.set(e.mid[0] * 0.62, 1.35, e.mid[1] * 0.62);
      group.add(flame);

      // Small civic pavilion / lantern awning nestled near alternating corners
      if (!isPreview && i % 2 === 0) {
        const vx = layout.localVertsXZ[i][0] * 0.64;
        const vz = layout.localVertsXZ[i][1] * 0.64;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.75, 5), canopyMat);
        roof.position.set(vx, 2.45, vz);
        group.add(roof);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.2, 6), pillarMat);
        post.position.set(vx, 1.1, vz);
        group.add(post);
      }
    }
  }

  // 7. Origin Shrine visuals: Ghost of Home + Healing Aura + One-Time Chest
  let chestMesh = null;
  if (layout.isShrine) {
    if (layout.originOffsetXZ && !isPreview) {
      const [ox, oz] = layout.originOffsetXZ;
      const originVerts = LOCAL_VERTS[0].map(([vx, vy]) => mathToXZ(vx, vy));
      const pts = originVerts.map(([x, z]) => new THREE.Vector3(ox + x, 0.08, oz + z));
      pts.push(pts[0].clone());
      const ghostGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const ghostMat = new THREE.LineBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.78,
      });
      group.add(new THREE.Line(ghostGeo, ghostMat));

      const gShape = new THREE.Shape();
      originVerts.forEach(([x, z], i) => {
        if (i === 0) gShape.moveTo(x, -z);
        else gShape.lineTo(x, -z);
      });
      gShape.closePath();
      const gFillGeo = new THREE.ShapeGeometry(gShape);
      gFillGeo.rotateX(-Math.PI / 2);
      const gFill = new THREE.Mesh(
        gFillGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        })
      );
      gFill.position.set(ox, 0.05, oz);
      group.add(gFill);

      // Exact Origin Point (0, 0) beacon spire on the Shrine floor
      const pinRing = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.72, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      pinRing.position.set(ox, 0.09, oz);
      group.add(pinRing);

      const pinBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.16, 4.5, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      pinBeam.position.set(ox, 2.25, oz);
      group.add(pinBeam);

      const shrineLight = new THREE.PointLight(0xc084fc, 32, 24, 1.25);
      shrineLight.position.set(0, 3.8, 0);
      group.add(shrineLight);
    }

    const sRing = new THREE.Mesh(
      new THREE.RingGeometry(5.15, 5.55, 36).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: isPreview ? 0.2 : 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    sRing.position.y = 0.05;
    group.add(sRing);

    const opened = !!pentState?.chestOpened;
    chestMesh = new THREE.Group();
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.75, 0.25, 5), wallMat);
    dais.position.y = 0.12;
    chestMesh.add(dais);

    const baseMat = new THREE.MeshStandardMaterial({
      color: opened ? 0x475569 : 0xd97706,
      emissive: opened ? 0x000000 : 0x92400e,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.55,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.85, 1.05), baseMat);
    body.position.y = 0.65;
    chestMesh.add(body);

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.36, 1.12),
      new THREE.MeshStandardMaterial({
        color: opened ? 0x334155 : 0xfbbf24,
        roughness: 0.3,
        metalness: 0.68,
      })
    );
    lid.position.set(0, opened ? 1.15 : 1.2, opened ? -0.45 : 0);
    lid.rotation.x = opened ? -1.1 : 0;
    chestMesh.add(lid);
    chestMesh.userData.lid = lid;
    chestMesh.userData.bodyMat = baseMat;
    group.add(chestMesh);
  }

  group.userData.chestMesh = chestMesh;
  return group;
}

export function neighborOffsetXZ(sigma, k) {
  const e = LOCAL_EDGES[sigma][k];
  return mathToXZ(e.mid[0] * 2, e.mid[1] * 2);
}
