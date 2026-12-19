import * as THREE from 'three';
import { TANK_BOUNDS } from '../render/aquariumScene.js';

/**
 * 3D Aquarium Boids & Organic Swimming AI.
 * Drives realistic schooling, smooth glass-wall avoidance, food pellet pursuit,
 * glass-tap curiosity/startle response, and smooth body yaw/pitch/turn-curvature.
 */

const _tmpVec = new THREE.Vector3();
const _steer = new THREE.Vector3();

export class FishSwimmer {
  constructor(fish, phenotype, mesh, index = 0) {
    this.fish = fish;
    this.phenotype = phenotype;
    this.mesh = mesh;

    const angle = index * 2.15 + 0.4;
    this.pos = new THREE.Vector3(
      Math.cos(angle) * (1.2 + (index % 3) * 0.85),
      ((index % 5) - 2) * 0.42,
      Math.sin(angle) * 0.95
    );
    this.vel = new THREE.Vector3(Math.cos(angle + 1.5), 0, Math.sin(angle + 1.5)).multiplyScalar(
      phenotype.behavior.swimSpeed
    );
    this.heading = this.vel.clone().normalize();
    this.wanderPhase = index * 1.7 + Math.random() * 6.28;
    this.swimPhase = Math.random() * 6.28;
    this.turnCurvature = 0;
    this.startleTimer = 0;
    this.mesh.position.copy(this.pos);
  }

  triggerGlassTap(tapPos) {
    const away = this.pos.clone().sub(tapPos);
    if (away.lengthSq() < 0.01) away.set(1, 0, 0);
    away.normalize();
    // Curious fish dart slightly then circle back; shy fish dart away
    const sign = this.phenotype.behavior.curiosity > 0.65 ? -0.35 : 1.0;
    this.vel.addScaledVector(away, sign * 1.8);
    this.startleTimer = 0.85;
  }

  update(dt, elapsed, allSwimmers, foodPellets, { reducedMotion = false } = {}) {
    const beh = this.phenotype.behavior;
    const speedScale = reducedMotion ? 0.35 : 1.0;
    const baseSpeed = beh.swimSpeed * speedScale;
    const maxSpeed = baseSpeed * (this.startleTimer > 0 ? 1.85 : 1.32);
    if (this.startleTimer > 0) this.startleTimer = Math.max(0, this.startleTimer - dt);

    _steer.set(0, 0, 0);

    // 1. Soft glass-tank boundary repulsion (keeps fish gracefully inside tank)
    const padX = TANK_BOUNDS.halfX - 0.75;
    const padY = TANK_BOUNDS.halfY - 0.55;
    const padZ = TANK_BOUNDS.halfZ - 0.55;
    if (this.pos.x > padX) _steer.x -= (this.pos.x - padX) * 2.8;
    if (this.pos.x < -padX) _steer.x += (-padX - this.pos.x) * 2.8;
    if (this.pos.y > padY) _steer.y -= (this.pos.y - padY) * 3.2;
    if (this.pos.y < -padY + 0.25) _steer.y += (-padY + 0.25 - this.pos.y) * 3.2;
    if (this.pos.z > padZ) _steer.z -= (this.pos.z - padZ) * 2.8;
    if (this.pos.z < -padZ) _steer.z += (-padZ - this.pos.z) * 2.8;

    // 2. Organic 3D wander
    this.wanderPhase += dt * (0.45 + beh.curiosity * 0.4);
    _steer.x += Math.cos(this.wanderPhase * 0.9) * 0.42;
    _steer.y += Math.sin(this.wanderPhase * 0.65) * 0.16;
    _steer.z += Math.sin(this.wanderPhase * 1.1) * 0.36;

    // 3. Boids separation, alignment & cohesion (weighted by SCHOOL_B gene)
    const sep = new THREE.Vector3();
    const ali = new THREE.Vector3();
    const coh = new THREE.Vector3();
    let neighbors = 0;

    for (const other of allSwimmers) {
      if (other === this) continue;
      _tmpVec.subVectors(this.pos, other.pos);
      const dSq = _tmpVec.lengthSq();
      if (dSq < 0.85 && dSq > 0.0001) {
        sep.addScaledVector(_tmpVec, 1 / (dSq + 0.1));
      }
      if (dSq < 4.8) {
        ali.add(other.vel);
        coh.add(other.pos);
        neighbors++;
      }
    }

    _steer.addScaledVector(sep, 0.95);
    if (neighbors > 0) {
      const schoolW = 0.12 + beh.schooling * 0.55;
      ali.divideScalar(neighbors).normalize().multiplyScalar(baseSpeed);
      _steer.addScaledVector(ali.sub(this.vel), schoolW * 0.65);
      coh.divideScalar(neighbors).sub(this.pos);
      _steer.addScaledVector(coh, schoolW * 0.35);
    }

    // 4. Food pellet pursuit
    if (foodPellets && foodPellets.length > 0) {
      let nearest = null;
      let bestDist = Infinity;
      for (const p of foodPellets) {
        if (p.eaten) continue;
        const d = this.pos.distanceToSquared(p.mesh.position);
        if (d < bestDist) {
          bestDist = d;
          nearest = p;
        }
      }
      if (nearest && bestDist < 18) {
        _tmpVec.subVectors(nearest.mesh.position, this.pos);
        if (bestDist < 0.16) {
          nearest.eaten = true;
        } else {
          _steer.addScaledVector(_tmpVec.normalize(), 2.6);
        }
      }
    }

    // Integrate velocity & clamp speed
    const prevHeadingX = this.heading.x;
    const prevHeadingZ = this.heading.z;

    this.vel.addScaledVector(_steer, dt * 1.8);
    // Keep vertical swimming gentle and natural
    this.vel.y = THREE.MathUtils.clamp(this.vel.y, -baseSpeed * 0.55, baseSpeed * 0.55);

    const speed = this.vel.length();
    const clampedSpeed = THREE.MathUtils.clamp(speed, baseSpeed * 0.55, maxSpeed);
    if (speed > 0.001) {
      this.vel.multiplyScalar(clampedSpeed / speed);
      this.heading.lerp(_tmpVec.copy(this.vel).normalize(), Math.min(1, dt * 4.5)).normalize();
    }

    this.pos.addScaledVector(this.vel, dt);
    this.mesh.position.copy(this.pos);

    // Compute smooth yaw & pitch (local fish nose is +X)
    const yaw = Math.atan2(-this.heading.z, this.heading.x);
    const pitch = Math.asin(THREE.MathUtils.clamp(this.heading.y, -0.55, 0.55));

    // Turn curvature = signed cross product of prevHeading -> heading
    const crossY = prevHeadingX * this.heading.z - prevHeadingZ * this.heading.x;
    const targetCurv = THREE.MathUtils.clamp(crossY * 18.0, -1.0, 1.0);
    this.turnCurvature = THREE.MathUtils.lerp(
      this.turnCurvature,
      targetCurv,
      Math.min(1, dt * 6.0)
    );

    this.mesh.rotation.set(0, yaw, pitch, 'YXZ');

    // Advance vertex shader swimming wave phase proportional to swim speed
    const freq =
      beh.undulationFreq * (0.75 + 0.45 * (clampedSpeed / Math.max(0.2, baseSpeed))) * speedScale;
    this.swimPhase += dt * freq;

    if (this.mesh.material?.uniforms) {
      this.mesh.material.uniforms.uSwimPhase.value = this.swimPhase;
      this.mesh.material.uniforms.uTurnCurvature.value = this.turnCurvature;
    }
  }
}
