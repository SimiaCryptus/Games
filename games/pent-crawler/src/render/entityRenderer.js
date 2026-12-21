// entityRenderer.js
// Rich procedural geometric Three.js avatars for Hero, Enemies (4 archetypes),
// Loot Drops, Projectiles, and Combat VFX (cleave arcs, Pent-Nova rings, bursts).

import * as THREE from 'three';
import { RARITIES } from '../config.js';
import { ENEMY_ARCHETYPES } from '../gameplay/enemies.js';

export class EntityRenderer {
  constructor(scene) {
    this.scene = scene;
    this.heroGroup = this._buildHeroMesh();
    this.scene.add(this.heroGroup);

    this.enemyMeshes = new Map();
    this.lootMeshes = new Map();
    this.projMeshes = [];
    this.vfxMeshes = [];
    this.npcGroup = null;
    this.npcQuestId = null;
    this.escortGroup = null;
    this.escortPos = { x: 0, z: 4.5 };
    this.artifactGroup = null;
    this.artifactQuestId = null;

    // Ground aim reticle (dual concentric ring)
    this.reticle = new THREE.Group();
    const rOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.65, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const rInner = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.22, 5).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.reticle.add(rOuter, rInner);
    this.reticle.position.y = 0.06;
    this.scene.add(this.reticle);
  }

  _buildHeroMesh() {
    const g = new THREE.Group();
    const bodyRig = new THREE.Group();
    g.add(bodyRig);

    // Layered mantle / cloak
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.42,
      metalness: 0.28,
    });
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.64, 1.35, 7), bodyMat);
    cloak.position.y = 0.68;
    cloak.castShadow = true;
    bodyRig.add(cloak);

    // Armored pauldrons + gilded collar
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.72,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x92400e,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.8,
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 12), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.24;
    bodyRig.add(collar);

    // Hooded helm + luminous visor
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 1), armorMat);
    head.position.y = 1.56;
    head.castShadow = true;
    bodyRig.add(head);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.1, 0.42),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    visor.position.set(0.24, 1.56, 0);
    bodyRig.add(visor);

    // Melee blade pivot with gilded crossguard + glowing edge
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0, 0.98, 0);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.54), goldMat);
    guard.position.set(0.48, 0, 0.44);
    weaponPivot.add(guard);

    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 0.09, 0.2),
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.48,
        metalness: 0.85,
        roughness: 0.15,
      })
    );
    blade.position.set(1.18, 0, 0.44);
    weaponPivot.add(blade);
    bodyRig.add(weaponPivot);

    // Orbiting arcane focus crystal + halo ring
    const focus = new THREE.Group();
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x7c3aed,
        emissiveIntensity: 1.0,
        roughness: 0.2,
      })
    );
    const fRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.03, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xa78bfa })
    );
    fRing.rotation.x = Math.PI / 2;
    focus.add(crystal, fRing);
    focus.position.set(-0.56, 1.48, -0.38);
    bodyRig.add(focus);

    // Auto-deployed nighttime torch (held in off-hand when sigma === 1)
    const torch = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 0.85, 6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    handle.position.y = 0.4;
    torch.add(handle);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.44, 6),
      new THREE.MeshBasicMaterial({ color: 0xffb703 })
    );
    flame.position.y = 0.96;
    torch.add(flame);

    const flameCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
    );
    flameCore.position.y = 0.9;
    torch.add(flameCore);

    torch.position.set(0.32, 0.88, -0.58);
    torch.rotation.x = -0.25;
    torch.visible = false;
    torch.userData = { flame, flameCore };
    bodyRig.add(torch);

    // Ground selection ring
    const shadowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.78, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    shadowRing.position.y = 0.04;
    g.add(shadowRing);

    g.userData = { bodyRig, bodyMat, cloak, head, visor, collar, weaponPivot, focus, torch };
    return g;
  }

  _buildEnemyMesh(enemy, sigma) {
    const arch = ENEMY_ARCHETYPES[enemy.type];
    const baseColor = sigma === 1 ? arch.colorNight : arch.colorDay;
    const g = new THREE.Group();
    const bodyRig = new THREE.Group();
    g.add(bodyRig);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.22,
      roughness: 0.38,
      metalness: 0.35,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.6,
    });

    if (enemy.type === 'skirmisher') {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(enemy.radius, 0), bodyMat);
      core.position.y = 1.05;
      core.castShadow = true;
      bodyRig.add(core);
      const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(enemy.radius * 1.15, 0.05, 6, 5),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      orbit.rotation.x = Math.PI / 3;
      orbit.position.y = 1.05;
      bodyRig.add(orbit);
    } else if (enemy.type === 'brute') {
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(enemy.radius * 0.78, enemy.radius, 1.65, 5),
        bodyMat
      );
      torso.position.y = 0.85;
      torso.castShadow = true;
      bodyRig.add(torso);
      const shoulders = new THREE.Mesh(
        new THREE.BoxGeometry(enemy.radius * 2.1, 0.38, enemy.radius * 0.9),
        trimMat
      );
      shoulders.position.y = 1.55;
      bodyRig.add(shoulders);
    } else if (enemy.type === 'caster') {
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(enemy.radius * 0.85, 2.0, 5),
        bodyMat
      );
      spire.position.y = 1.0;
      spire.castShadow = true;
      bodyRig.add(spire);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(enemy.radius * 1.2, 0.07, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.38;
      bodyRig.add(ring);
    } else {
      // Shrine Guardian
      const body = new THREE.Mesh(new THREE.DodecahedronGeometry(enemy.radius, 0), bodyMat);
      body.position.y = 1.5;
      body.castShadow = true;
      bodyRig.add(body);
      const crown = new THREE.Mesh(
        new THREE.TorusGeometry(enemy.radius * 0.95, 0.12, 6, 5),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 2.55;
      bodyRig.add(crown);
    }

    // Overhead HP bar
    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x090d1b, side: THREE.DoubleSide })
    );
    hpBg.position.y = enemy.isGuardian ? 3.25 : 2.38;
    g.add(hpBg);

    const hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.13),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
    );
    hpFill.position.set(0, hpBg.position.y, 0.01);
    g.add(hpFill);

    // Attack telegraph ring
    const tele = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1.0, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0xf87171,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    tele.position.y = 0.06;
    tele.visible = false;
    g.add(tele);

    return { group: g, bodyRig, bodyMat, baseColor, hpBg, hpFill, tele };
  }

  _buildLootMesh(drop) {
    const r = RARITIES[drop.item.rarity] || RARITIES.common;
    const g = new THREE.Group();

    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.5, 0.12, 5),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 })
    );
    ped.position.y = 0.06;
    g.add(ped);

    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      new THREE.MeshStandardMaterial({
        color: r.hex,
        emissive: r.hex,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    orb.position.y = 0.72;
    g.add(orb);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.28, 2.9, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: r.hex,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 1.45;
    g.add(beam);

    g.userData.orb = orb;
    g.position.set(drop.x, 0, drop.z);
    return g;
  }

  _buildNpcMesh(isCompanion = false) {
    const g = new THREE.Group();
    const cloak = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 1.3, 6),
      new THREE.MeshStandardMaterial({
        color: isCompanion ? 0x10b981 : 0x059669,
        roughness: 0.48,
        metalness: 0.18,
      })
    );
    cloak.position.y = 0.65;
    cloak.castShadow = true;
    g.add(cloak);

    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
    );
    hood.position.y = 1.48;
    hood.castShadow = true;
    g.add(hood);

    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 1.85, 6),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
    );
    staff.position.set(0.45, 0.95, 0.1);
    g.add(staff);

    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.1,
      })
    );
    lantern.position.set(0.45, 1.95, 0.1);
    g.add(lantern);

    // Floating quest status beacon above NPC
    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    beacon.position.y = 2.45;
    beacon.visible = !isCompanion;
    g.add(beacon);

    // Friendly ground ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.82, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.position.y = 0.05;
    g.add(ring);

    g.userData = { beacon, lantern };
    return g;
  }

  _buildArtifactMesh() {
    const g = new THREE.Group();
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.72, 0.45, 5),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6 })
    );
    ped.position.y = 0.22;
    g.add(ped);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.2,
        roughness: 0.15,
      })
    );
    crystal.position.y = 1.15;
    g.add(crystal);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.65, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.15;
    g.add(ring);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.36, 4.2, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 2.1;
    g.add(beam);

    g.userData = { crystal, ring };
    return g;
  }

  clearRoomEntities() {
    for (const rec of this.enemyMeshes.values()) this.scene.remove(rec.group);
    this.enemyMeshes.clear();
    for (const m of this.lootMeshes.values()) this.scene.remove(m);
    this.lootMeshes.clear();
    for (const m of this.projMeshes) this.scene.remove(m);
    this.projMeshes.length = 0;
    for (const m of this.vfxMeshes) this.scene.remove(m);
    this.vfxMeshes.length = 0;
    if (this.npcGroup) {
      this.scene.remove(this.npcGroup);
      this.npcGroup = null;
      this.npcQuestId = null;
    }
    if (this.artifactGroup) {
      this.scene.remove(this.artifactGroup);
      this.artifactGroup = null;
      this.artifactQuestId = null;
    }
  }

  resetEscortNearHero(hero) {
    this.escortPos.x = hero.x - Math.cos(hero.facingAngle) * 2.0;
    this.escortPos.z = hero.z - Math.sin(hero.facingAngle) * 2.0;
  }

  sync(time, hero, enemies, pentState, combat, aimWorldXZ, sigma, camera, questCtx = null) {
    // 1. Hero
    this.heroGroup.position.set(hero.x, 0, hero.z);
    this.heroGroup.rotation.y = -hero.facingAngle;
    const { bodyRig, bodyMat, cloak, head, visor, collar, weaponPivot, focus, torch } =
      this.heroGroup.userData;
    const isFP = !!questCtx?.isFirstPerson;
    // In First-Person mode, hide own head/torso so camera never clips inside them,
    // while keeping the held sword & torch visible in view!
    if (cloak) cloak.visible = !isFP;
    if (head) head.visible = !isFP;
    if (visor) visor.visible = !isFP;
    if (collar) collar.visible = !isFP;
    if (focus) focus.visible = !isFP;

    bodyRig.position.y = Math.sin(time * 5.2) * 0.04;
    bodyMat.emissive.setHex(hero.hurtFlash > 0 ? 0xef4444 : 0x0c4a6e);
    bodyMat.emissiveIntensity = hero.hurtFlash > 0 ? 0.95 : 0.28;
    if (hero.swingAnim > 0) {
      const t = 1 - hero.swingAnim / 0.22;
      weaponPivot.rotation.y = -1.1 + t * 2.2;
    } else {
      weaponPivot.rotation.y = -0.55;
    }
    weaponPivot.position.y = isFP ? 1.28 : 0.98;
    if (torch) {
      torch.position.set(isFP ? 0.52 : 0.32, isFP ? 1.05 : 0.88, isFP ? -0.42 : -0.58);
    }
    focus.position.y = 1.48 + Math.sin(time * 3.8) * 0.14;
    focus.rotation.y = time * 2.1;

    // Auto-deploy flickering torch based on torchMode ('night' | 'always' | 'off')
    if (torch) {
      const mode = questCtx?.torchMode || 'night';
      const showTorch = mode === 'always' || (mode === 'night' && sigma === 1);
      torch.visible = showTorch;
      if (showTorch) {
        const flick = 0.88 + Math.sin(time * 19.0) * 0.12 + Math.sin(time * 31.0) * 0.08;
        torch.userData.flame.scale.set(1, flick, 1);
        torch.userData.flameCore.rotation.y = time * 5.0;
      }
    }

    if (aimWorldXZ && !isFP) {
      this.reticle.visible = true;
      this.reticle.position.set(aimWorldXZ.x, 0.06, aimWorldXZ.z);
      this.reticle.rotation.y = time * 1.4;
    } else {
      this.reticle.visible = false;
    }

    // 2. Enemies
    const liveSlots = new Set();
    for (const e of enemies) {
      if (!e.alive) continue;
      liveSlots.add(e.slot);
      let rec = this.enemyMeshes.get(e.slot);
      if (!rec) {
        rec = this._buildEnemyMesh(e, sigma);
        this.enemyMeshes.set(e.slot, rec);
        this.scene.add(rec.group);
      }
      rec.group.position.set(e.x, 0, e.z);
      rec.bodyRig.position.y =
        e.type === 'skirmisher' || e.isGuardian
          ? Math.sin(time * 3.6 + e.slot) * 0.14
          : 0;
      rec.bodyRig.rotation.y = -e.facing;
      rec.bodyMat.emissive.setHex(e.hurtFlash > 0 ? 0xffffff : rec.baseColor);
      rec.bodyMat.emissiveIntensity = e.hurtFlash > 0 ? 0.95 : 0.22;

      rec.hpBg.lookAt(camera.position);
      rec.hpFill.lookAt(camera.position);
      rec.hpFill.scale.x = Math.max(0.01, e.hp / e.maxHp);

      if (e.state === 'windup' && e.telegraphPos) {
        rec.tele.visible = true;
        const r = e.telegraphPos.radius || 1.6;
        rec.tele.scale.set(r, r, 1);
      } else {
        rec.tele.visible = false;
      }
    }
    for (const [slot, rec] of this.enemyMeshes.entries()) {
      if (!liveSlots.has(slot)) {
        this.scene.remove(rec.group);
        this.enemyMeshes.delete(slot);
      }
    }

    // 3. Ground loot
    const lootList = pentState?.groundLoot || [];
    const activeDropIds = new Set();
    for (const drop of lootList) {
      activeDropIds.add(drop.dropId);
      let m = this.lootMeshes.get(drop.dropId);
      if (!m) {
        m = this._buildLootMesh(drop);
        this.lootMeshes.set(drop.dropId, m);
        this.scene.add(m);
      }
      m.userData.orb.position.y = 0.72 + Math.sin(time * 3.4 + drop.x) * 0.15;
      m.userData.orb.rotation.y = time * 2.2;
    }
    for (const [id, m] of this.lootMeshes.entries()) {
      if (!activeDropIds.has(id)) {
        this.scene.remove(m);
        this.lootMeshes.delete(id);
      }
    }

    // 4. Projectiles
    for (const m of this.projMeshes) this.scene.remove(m);
    this.projMeshes.length = 0;
    for (const p of combat.projectiles) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(p.radius * 1.15, 1),
        new THREE.MeshBasicMaterial({ color: p.color })
      );
      m.position.set(p.x, 1.0, p.z);
      m.rotation.y = time * 6;
      this.scene.add(m);
      this.projMeshes.push(m);
    }

    // 5. Combat VFX
    for (const m of this.vfxMeshes) this.scene.remove(m);
    this.vfxMeshes.length = 0;
    for (const v of combat.vfx) {
      const t = 1 - v.life / v.maxLife;
      if (v.type === 'cleave') {
        const arcGeo = new THREE.RingGeometry(v.radius * 0.4, v.radius, 18, 1, -1.08, 2.16);
        arcGeo.rotateX(-Math.PI / 2);
        const arc = new THREE.Mesh(
          arcGeo,
          new THREE.MeshBasicMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: (1 - t) * 0.72,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        arc.rotation.y = -v.angle;
        arc.position.set(v.x, 0.92, v.z);
        this.scene.add(arc);
        this.vfxMeshes.push(arc);
      } else if (v.type === 'nova') {
        const r = Math.max(0.5, v.radius * (0.2 + 0.85 * t));
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(r * 0.78, r, 5).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({
            color: 0xc084fc,
            transparent: true,
            opacity: (1 - t) * 0.88,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        ring.position.set(v.x, 0.55, v.z);
        ring.rotation.y = t * 1.6;
        this.scene.add(ring);
        this.vfxMeshes.push(ring);
      } else if (v.type === 'burst') {
        const s = 0.4 + t * 1.5;
        const sphere = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.45, 0),
          new THREE.MeshBasicMaterial({
            color: v.color || 0xf59e0b,
            transparent: true,
            opacity: (1 - t) * 0.8,
            wireframe: true,
          })
        );
        sphere.scale.setScalar(s);
        sphere.position.set(v.x, 1.0, v.z);
        this.scene.add(sphere);
        this.vfxMeshes.push(sphere);
      }
    }

    // 6. Quest Giver NPC, Escort Companion & Quest Artifact
    const roomQuest = questCtx?.roomQuest || null;
    const showNpc =
      roomQuest &&
      roomQuest.status !== 'completed' &&
      !(roomQuest.type === 'escort' && roomQuest.status === 'active');

    if (showNpc) {
      if (!this.npcGroup || this.npcQuestId !== roomQuest.id) {
        if (this.npcGroup) this.scene.remove(this.npcGroup);
        this.npcGroup = this._buildNpcMesh(false);
        this.npcQuestId = roomQuest.id;
        this.scene.add(this.npcGroup);
      }
      this.npcGroup.position.set(roomQuest.x, 0, roomQuest.z);
      this.npcGroup.rotation.y = -Math.atan2(hero.z - roomQuest.z, hero.x - roomQuest.x);
      const { beacon } = this.npcGroup.userData;
      beacon.visible = true;
      beacon.position.y = 2.45 + Math.sin(time * 4.0) * 0.16;
      beacon.rotation.y = time * 2.4;
      beacon.material.color.setHex(
        roomQuest.status === 'ready'
          ? 0x4ade80
          : roomQuest.status === 'active'
            ? 0x94a3b8
            : 0xfbbf24
      );
    } else if (this.npcGroup) {
      this.scene.remove(this.npcGroup);
      this.npcGroup = null;
      this.npcQuestId = null;
    }

    const escortQuest = questCtx?.escortQuest || null;
    if (escortQuest) {
      if (!this.escortGroup) {
        this.escortGroup = this._buildNpcMesh(true);
        this.scene.add(this.escortGroup);
        this.resetEscortNearHero(hero);
      }
      const dx = hero.x - this.escortPos.x;
      const dz = hero.z - this.escortPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 2.2) {
        const pull = Math.min(1, (dist - 2.0) * 0.14);
        this.escortPos.x += dx * pull;
        this.escortPos.z += dz * pull;
      }
      this.escortGroup.position.set(
        this.escortPos.x,
        Math.sin(time * 6.0) * 0.05,
        this.escortPos.z
      );
      this.escortGroup.rotation.y = -Math.atan2(dz, dx);
    } else if (this.escortGroup) {
      this.scene.remove(this.escortGroup);
      this.escortGroup = null;
    }

    const artifactQuest = questCtx?.artifactQuest || null;
    if (artifactQuest) {
      if (!this.artifactGroup || this.artifactQuestId !== artifactQuest.id) {
        if (this.artifactGroup) this.scene.remove(this.artifactGroup);
        this.artifactGroup = this._buildArtifactMesh();
        this.artifactQuestId = artifactQuest.id;
        this.scene.add(this.artifactGroup);
      }
      this.artifactGroup.position.set(0, 0, 0);
      this.artifactGroup.userData.crystal.position.y = 1.15 + Math.sin(time * 3.5) * 0.16;
      this.artifactGroup.userData.crystal.rotation.y = time * 2.2;
      this.artifactGroup.userData.ring.rotation.z = time * 1.8;
    } else if (this.artifactGroup) {
      this.scene.remove(this.artifactGroup);
      this.artifactGroup = null;
      this.artifactQuestId = null;
    }
  }
}
